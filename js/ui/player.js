// Übungs-Player: macht die Bewegung vor und sagt dazu, was gerade zu tun ist.
//
// Zwei Betriebsarten auf derselben Figur:
//   'vorschau'  ein Bewegungsdurchgang als Endlosschleife, startet von selbst, ohne Ansagen
//   'training'  die ganze Übung: Ausgangsposition, alle Wiederholungen, Abschluss, mit Timer und optionaler Stimme
//
// Die Bewegung ist ein Film (figure.js). Der Player führt die Uhr; der Film folgt ihr. Zu jedem Zeitpunkt
// stehen unter dem Bild: der Abschnitt (Ausgangsposition, Bewegung, Endposition), die Atmung, ein kurzer Satz,
// was zu tun ist, und der Ablauf einer Wiederholung mit dem aktuellen Schritt. Nichts davon liegt über der Figur.
// Läuft der Film nicht, zeichnet die Figur die Bewegung live in 3D. Geht auch das nicht, steht ein Standbild
// da und wird ausdrücklich als Vorschaubild gekennzeichnet.

import { h } from './dom.js';
import { icon } from './icons.js';
import { createFigure } from './figure.js';
import { buildTimeline, buildLoop, cycleSteps, sampleTimeline, breathLevel, ease } from '../core/timeline.js';
import { lerpPose } from '../core/rig.js';
import { halosFor, pulses } from './hints.js';

// Tempo der Vorführung. Ein Tipp schaltet weiter: normal, doppelt so schnell, dann die beiden Zeitlupen.
const SPEEDS = [1, 2, 0.5, 0.75];
const speedText = (v) => `${String(v).replace('.', ',')}×`;
const BREATH_TEXT = { ein: 'Einatmen', aus: 'Ausatmen', frei: '' };
const BLEND_SEC = 0.9;

export function prefersReducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

/**
 * @param {object} o
 * @param {object} o.exercise
 * @param {object} o.settings          { voice, speed, autoPreview }
 * @param {object} [o.voice]           Sprachdienst (js/services/voice.js)
 * @param {() => boolean} [o.voiceOn]  ist die Sprachbegleitung gerade eingeschaltet?
 * @param {boolean} [o.controls]       Ansage und Bedienleiste unter dem Bild zeigen
 * @param {() => void} [o.onLoop]      Vorschau ist einmal durchgelaufen
 * @param {() => void} [o.onEnd]       Training ist durchgelaufen
 * @param {(info: object) => void} [o.onTick]   bei jedem Bild: { mode, t, total, seg, playing }
 * @param {(on: boolean) => void} [o.onFullscreen]
 * @param {(patch: object) => void} [o.onSettings]
 * @param {number} [o.maxFps]          Obergrenze der Takte je Sekunde (kleine Vorschauen laufen sparsamer)
 * @param {(kind: string) => void} [o.onSignal]  akustisches Signal: 'phase' | 'ende'
 * @param {(text: string) => void} [o.onNotice]  kurzer Hinweis an den Nutzer
 */
export function createPlayer({ exercise, settings, voice = null, voiceOn = () => false, controls = true, onLoop, onEnd, onTick, onFullscreen, onSettings, maxFps = 60, onSignal, autoplay = true, onNotice = null }) {
  const anim = exercise.animation;
  const preview = buildLoop(exercise);
  const training = buildTimeline(exercise);
  const cycleStart = training.segments[0].t1;
  const cycleEnd = training.segments[training.segments.length - 1].t0;
  const data = anim.views[anim.defaultView];
  const steps = cycleSteps(exercise);
  let mode = 'vorschau';
  let tl = preview;
  let t = 0, playing = false, ended = false, lastIndex = -1, lastNow = 0, raf = 0, destroyed = false;
  let speed = SPEEDS.includes(settings.speed) ? settings.speed : 1;
  let blend = null;          // { from: Pose, k: 0..1 } während des Übergangs ins Training (nur Live-3D)
  let pose = null;
  let fullscreen = false;
  let acc = 0;
  const reduce = prefersReducedMotion() || settings.autoPreview === false;

  // --- Bild
  const notice = h('span', { class: 'buehnen-hinweis', id: controls ? 'p-hinweis' : null, hidden: true });
  const bigPlay = h('button', { type: 'button', class: 'buehnen-start', id: controls ? 'p-abspielen' : null, hidden: true, 'aria-label': 'Bewegung abspielen', onClick: () => { fig.retryFilm(); play(); } }, icon('play', 30));
  const stage = h('div', { class: 'buehne' });

  // --- Ansage unter dem Bild
  const label = h('span', { class: 'phase-marke', id: controls ? 'p-phase' : null });
  const breathRing = h('span', { class: 'atem-ring', 'aria-hidden': 'true' });
  const breathText = h('span', { class: 'atem-text' });
  const breath = h('span', { class: 'atem' }, h('span', { class: 'atem-kreis' }, breathRing), breathText);
  const caption = h('p', { class: 'schritt-text', id: controls ? 'schritt' : null, 'aria-live': 'polite' });
  const stepEls = steps.map((s) => h('li', {}, h('span', { class: 'ablauf-nr', 'aria-hidden': 'true' }, String(s.index + 1)), h('span', {}, s.text)));
  const flow = steps.length > 1 ? h('ol', { class: 'ablauf', id: controls ? 'ablauf' : null, 'aria-label': 'Ablauf einer Wiederholung' }, stepEls) : null;

  const mk = (id, onClick) => h('button', { type: 'button', class: 'buehnen-knopf', id: `p-${id}`, onClick });
  const playBtn = mk('play', () => (playing ? pause() : play()));
  const restartBtn = mk('neustart', restart);
  const speedBtn = mk('tempo', cycleSpeed);
  const viewBtn = mk('ansicht', nextPerspective);
  const fullBtn = mk('vollbild', () => setFullscreen(!fullscreen));
  restartBtn.append(icon('neustart', 22));
  restartBtn.setAttribute('aria-label', 'Von vorn zeigen');
  const bar = controls ? h('div', { class: 'buehnen-leiste' }, playBtn, restartBtn, speedBtn, viewBtn, fullBtn) : null;
  const panel = controls ? h('div', { class: 'ansage' }, h('div', { class: 'ansage-kopf' }, label, breath), caption, flow, bar) : null;

  const el = h('div', { class: ['player', !controls && 'player-still'], 'data-modus': mode, 'data-quelle': 'bild' }, stage, panel);

  const fig = createFigure({ exercise, title: `${exercise.name}: die Figur macht die Bewegung vor`, onState: paintSource });
  stage.append(fig.el, notice, bigPlay);

  /** Sagt ehrlich, was das Bild gerade ist: Film, Live-3D oder nur ein Vorschaubild. */
  function paintSource(st) {
    el.dataset.quelle = st.source;
    let text = '';
    if (st.source === 'bild') {
      if (st.film === 'laedt') text = 'Vorschaubild. Der Film lädt …';
      else if (st.live === 'laedt') text = 'Vorschaubild. Die Bewegung lädt …';
      else text = 'Vorschaubild. Die Bewegung lässt sich hier gerade nicht abspielen.';
    }
    notice.textContent = text;
    notice.hidden = !text;
    // Der Film ist da, darf aber nicht von selbst starten (zum Beispiel im Stromsparmodus): Startknopf im Bild.
    bigPlay.hidden = !(st.source === 'bild' && st.film === 'gesperrt' && st.live === 'fehler');
    if (st.live === 'fehler' && wantedView) { wantedView = false; if (onNotice) onNotice('Andere Blickwinkel lassen sich auf diesem Gerät nicht laden.'); }
    renderControls();
    if (!destroyed && pose == null) frame();
  }

  function renderControls() {
    if (!controls) return;
    playBtn.replaceChildren(icon(playing ? 'pause' : 'play', 22));
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen');
    speedBtn.textContent = speedText(speed);
    const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    speedBtn.setAttribute('aria-label', `Tempo ändern. Jetzt: ${speed === 1 ? 'normal' : speed > 1 ? `${speedText(speed)}, schneller` : `${speedText(speed)}, Zeitlupe`}. Nächster Tipp: ${speedText(nextSpeed)}.`);
    speedBtn.classList.toggle('an', speed !== 1);
    viewBtn.replaceChildren(icon('ansicht', 22));
    viewBtn.setAttribute('aria-label', `Blickwinkel wechseln. Jetzt: ${fig.cameraLabel()}`);
    viewBtn.dataset.kamera = fig.camera;
    viewBtn.classList.toggle('an', fig.live && fig.camera !== fig.cameras[0]);
    fullBtn.replaceChildren(icon(fullscreen ? 'vollbildAus' : 'vollbild', 22));
    fullBtn.setAttribute('aria-label', fullscreen ? 'Vollbild beenden' : 'Vollbild');
  }

  function info() {
    const { seg, index } = sampleTimeline(tl, t);
    return { mode, t, total: tl.total, remaining: Math.max(0, tl.total - t), seg, index, reps: tl.reps, playing, ended, source: fig.source };
  }

  /** Zeit innerhalb eines Bewegungsdurchgangs, oder null, wenn die Ausgangsposition als Standbild steht. */
  function loopTime() {
    if (mode === 'vorschau') return t;
    if (t < cycleStart || t >= cycleEnd) return null;
    return (t - cycleStart) % preview.total;
  }

  function frame(dtReal = 0) {
    const { seg, index, raw, k } = sampleTimeline(tl, t);
    fig.sync(loopTime(), playing, speed);
    if (fig.wantsPose) {
      const from = data.poses[seg.from], to = data.poses[seg.to];
      let p = from === to ? from : lerpPose(from, to, k);
      if (blend) {
        blend.k = Math.min(1, blend.k + dtReal / BLEND_SEC);
        p = lerpPose(blend.from, p, ease(blend.k));
        if (blend.k >= 1) blend = null;
      }
      pose = p;
      const quiet = seg.kind === 'intro' || seg.kind === 'outro';
      fig.setHalos(quiet ? null : halosFor(exercise, seg, pulses(exercise) ? breathLevel(seg, raw) : null));
      if (index !== lastIndex) fig.setArrow(from, to, seg.kind === 'move' ? seg.track : null);
      fig.update(p);
    } else pose = pose || data.poses[seg.from];
    breathRing.style.transform = `scale(${(0.5 + 0.5 * breathLevel(seg, raw)).toFixed(3)})`;

    if (index !== lastIndex) {
      const entered = index > lastIndex;
      lastIndex = index;
      label.textContent = seg.label;
      breathText.textContent = BREATH_TEXT[seg.breath];
      breath.dataset.atem = seg.breath;
      caption.textContent = seg.caption;
      const now = seg.kind === 'move' || seg.kind === 'hold' ? seg.phase : -1;
      stepEls.forEach((li, n) => { li.classList.toggle('aktuell', n === now); if (n === now) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      if (mode === 'training' && playing && entered && onSignal && (seg.kind === 'move' || seg.kind === 'outro')) onSignal(seg.kind === 'outro' ? 'ende' : 'phase');
      if (mode === 'training' && playing && entered && voice && voiceOn() && seg.voice) {
        voice.speak(seg.voice, seg.kind === 'intro' || seg.kind === 'outro' || (seg.rep === 1 && seg.phase === 0) ? 'hoch' : seg.rep === 0 ? 'normal' : 'niedrig');
      }
    }
    if (onTick) onTick(info());
  }

  function loop(now) {
    if (!playing || destroyed) return;
    if (maxFps < 60) {
      acc += now - lastNow;
      if (acc < 1000 / maxFps) { lastNow = now; raf = requestAnimationFrame(loop); return; }
    }
    const dt = Math.min(0.25, (maxFps < 60 ? acc : now - lastNow) / 1000);
    acc = 0;
    lastNow = now;
    t += dt * speed;
    if (t >= tl.total) {
      if (mode === 'vorschau') {
        t -= tl.total; lastIndex = -1;
        frame(dt);
        if (onLoop) onLoop();
        if (destroyed || !playing) return;
      } else {
        t = tl.total; playing = false; ended = true;
        frame(dt); renderControls();
        if (onEnd) onEnd();
        return;
      }
    } else frame(dt);
    raf = requestAnimationFrame(loop);
  }

  function play() {
    if (playing || destroyed) return;
    if (ended) { t = 0; ended = false; lastIndex = -1; }
    playing = true;
    lastNow = performance.now();
    renderControls();
    frame();
    raf = requestAnimationFrame(loop);
  }
  function pause() {
    if (!playing) return;
    playing = false;
    cancelAnimationFrame(raf);
    if (voice) voice.stop();
    renderControls();
    frame();
  }
  function seek(nt) {
    t = Math.max(0, Math.min(tl.total - 0.01, nt));
    ended = false; blend = null;
    if (voice) voice.stop();
    frame();
    renderControls();
  }
  /** Von vorn: in der Vorschau der Bewegungsdurchgang, im Training die ganze Übung. */
  function restart() {
    t = 0; ended = false; lastIndex = -1; blend = pose && fig.live ? { from: pose, k: 0 } : null;
    if (voice) voice.stop();
    if (playing) frame(); else play();
  }
  function cycleSpeed() {
    speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    renderControls();
    frame();
    if (onSettings) onSettings({ speed });
  }
  let wantedView = false;
  /** Anderer Blickwinkel: lädt beim ersten Mal das 3D-Modell und zeichnet die Bewegung dann live. */
  function nextPerspective() {
    const list = fig.cameras;
    wantedView = true;
    fig.setCamera(list[(list.indexOf(fig.camera) + 1) % list.length]);
    lastIndex = -1;
    frame();
    renderControls();
  }
  function setFullscreen(on) {
    fullscreen = on;
    el.classList.toggle('vollbild', on);
    renderControls();
    if (onFullscreen) onFullscreen(on);
  }

  /** Von der Vorschau ins Training, auf demselben Bild. Muss direkt aus dem Tippen heraus aufgerufen werden, damit der Film starten darf. */
  function startTraining() {
    if (mode === 'training') return;
    mode = 'training';
    tl = training;
    el.dataset.modus = mode;
    t = 0; ended = false; lastIndex = -1;
    blend = pose && fig.live ? { from: pose, k: 0 } : null;
    if (fig.state.film === 'gesperrt') fig.retryFilm();
    if (playing) frame(); else play();
    renderControls();
  }

  const onVisibility = () => { if (document.hidden) pause(); };
  document.addEventListener('visibilitychange', onVisibility);

  renderControls();
  if (reduce) {
    // Reduzierte Bewegung: nichts läuft von selbst. Gezeigt wird die Bewegung auf halbem Weg; Abspielen startet sie.
    const move = preview.segments.find((sg) => sg.kind === 'move' && sg.from !== sg.to);
    t = move ? (move.t0 + move.t1) / 2 : 0;
    frame();
  } else {
    frame();
    if (autoplay) play();
  }

  return {
    el, figure: fig, panel,
    play, pause, seek, restart, startTraining, setFullscreen,
    toggle() { playing ? pause() : play(); },
    info,
    get mode() { return mode; },
    get time() { return t; },
    get total() { return tl.total; },
    get playing() { return playing; },
    get fullscreen() { return fullscreen; },
    get reduced() { return reduce; },
    get source() { return fig.source; },
    destroy() { destroyed = true; playing = false; cancelAnimationFrame(raf); fig.destroy(); if (voice && mode === 'training') voice.stop(); document.removeEventListener('visibilitychange', onVisibility); },
  };
}
