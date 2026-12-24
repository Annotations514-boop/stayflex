// Eine Figur auf dem Bildschirm.
//
// Die Bewegung jeder Übung liegt als fertig gerenderter Film vor (videos/<modell>/<übung>.mp4, erzeugt von
// tools/film.py aus dem 3D-Modell, mit Pfeilen und Hervorhebung im Bild). Der Film braucht auf dem Gerät
// kein 3D und kein WebGL. Reihenfolge:
//   1. Sofort sichtbar ist das Standbild der Ausgangsposition.
//   2. Sobald der Film geladen ist, läuft er darüber.
//   3. Lässt sich der Film nicht laden oder nicht abspielen, wird die Bewegung live in 3D gezeichnet.
//   4. Geht auch das nicht, bleibt das Standbild stehen und der Player kennzeichnet es als Vorschaubild.
// Live-3D wird außerdem geladen, wenn man die Perspektive wechselt. Sonst nie.

import { asset } from '../data/assets.js';
import { h, s } from './dom.js';
import { TILES, SHEETS } from '../data/tiles.js';
import { CAMERAS, cameraOrder, framing } from './cameras.js';

let modelName = 'mann';
/** Welches Modell gezeigt wird ('mann' oder 'frau'). Gilt für alle Figuren, die danach entstehen. */
export function setModel(name) { modelName = name === 'frau' ? 'frau' : 'mann'; }
export const currentModel = () => modelName;

/** Adresse des Vorschaubilds einer Übung. Eigene Übungen zeigen das Bild ihrer Vorlage. */
export const posterUrl = (ex, variant = '') => asset(`posters/${modelName}/${ex.template || ex.id}${variant}.webp`);
/** Adresse des Bewegungsfilms einer Übung. */
export const filmUrl = (ex) => asset(`videos/${modelName}/${ex.template || ex.id}.mp4`);

/** Adresse des Sammelbilds mit den Standbildern einer Unterkategorie der Kraftübungen. */
const sheetUrl = (sub) => asset(`posters/${modelName}/kraft-${sub}.webp`);
/** Kachel einer Kraftübung im Sammelbild, oder null. variant: '-start' | '-ende'. */
let tileCount = 0;
const tileOf = (ex, variant) => TILES[`${ex.template || ex.id}${variant || '-ende'}`] || null;

/**
 * Vorschaubild als Bildelement. Bilder außerhalb des sichtbaren Bereichs lädt der Browser erst beim Scrollen.
 * Kraftübungen: Ausschnitt aus dem Sammelbild ihrer Unterkategorie, eingepasst wie ein eigenes Bild.
 */
export function posterImage(ex, { eager = false, variant = '' } = {}) {
  const tile = tileOf(ex, variant);
  if (tile) {
    const [sub, x, y, w, hh] = tile;
    // Der Ausschnitt wird beschnitten: Ist der Platz breiter oder höher als die Kachel, wären sonst die Nachbarkacheln zu sehen.
    const clip = `kachel-${++tileCount}`;
    return s('svg', { class: 'poster poster-kachel', viewBox: `${x} ${y} ${w} ${hh}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' },
      s('clipPath', { id: clip }, s('rect', { x, y, width: w, height: hh, fill: 'none' })),
      s('image', { href: sheetUrl(sub), width: SHEETS[sub][0], height: SHEETS[sub][1], 'clip-path': `url(#${clip})` }));
  }
  return h('img', { class: 'poster', src: posterUrl(ex, variant), alt: '', decoding: 'async', loading: eager ? 'eager' : 'lazy', draggable: 'false' });
}
/** Lädt ein Vorschaubild schon einmal in den Zwischenspeicher (für die nächste Übung). */
export function preloadPoster(ex) {
  try { const tile = tileOf(ex, '-start'); const img = new Image(); img.decoding = 'async'; img.src = tile ? sheetUrl(tile[0]) : posterUrl(ex, '-start'); } catch { /* ohne Vorladen geht es auch */ }
}

const loaders = new WeakMap();
function makeVideo(url, now = true) {
  const v = document.createElement('video');
  v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('disablepictureinpicture', '');
  v.disableRemotePlayback = true;
  v.className = 'figur-film';
  v.tabIndex = -1;
  // Der Film wird als Ganzes geholt und aus dem Speicher abgespielt. Die Dateien sind klein (rund 150 KB),
  // und so hängt das Abspielen nicht davon ab, ob der Server Teilabrufe (Range) für Videos beherrscht.
  const load = () => {
    if (!loaders.has(v) || v.dataset.weg) return;
    loaders.delete(v);
    fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.blob(); }).then((blob) => {
      if (v.dataset.weg) return;
      v.dataset.adresse = URL.createObjectURL(blob.type === 'video/mp4' ? blob : new Blob([blob], { type: 'video/mp4' }));
      v.src = v.dataset.adresse;
      v.dispatchEvent(new Event('quelle'));
    }).catch(() => { v.dataset.fehler = '1'; v.dispatchEvent(new Event('error')); });
  };
  loaders.set(v, load);
  if (now) load();
  return v;
}
function dropVideo(v) {
  v.dataset.weg = '1';
  try { v.pause(); v.removeAttribute('src'); v.load(); if (v.dataset.adresse) URL.revokeObjectURL(v.dataset.adresse); } catch { /* schon weg */ }
}
const waitingFilms = new Map();
/** Den Film der nächsten Übung schon laden. Die Figur übernimmt später genau dieses Element. */
export function preloadFilm(ex) {
  try {
    const url = filmUrl(ex);
    if (waitingFilms.has(url)) return;
    if (waitingFilms.size > 2) { const [old, v0] = waitingFilms.entries().next().value; waitingFilms.delete(old); dropVideo(v0); }
    waitingFilms.set(url, makeVideo(url));
  } catch { /* ohne Vorladen geht es auch */ }
}
function takeVideo(url) {
  const v = waitingFilms.get(url);
  if (v) { waitingFilms.delete(url); return v; }
  return makeVideo(url, false);
}

let studioModule = null;
/** Das 3D-Studio: wird beim ersten Aufruf nachgeladen, danach wiederverwendet. */
function getStudio() {
  if (!studioModule) studioModule = import('./studio.js');
  return studioModule.then((m) => m.loadStudio(modelName));
}

const ease = (k) => k * k * (3 - 2 * k);

/**
 * @param {object} o
 * @param {object} o.exercise  Übung (liefert Film, Haltungen, Position, Requisit)
 * @param {string} [o.title]   Beschreibung für Screenreader
 * @param {number} [o.zoom]    Ausschnitt in 3D, 1.04 entspricht dem Film
 * @param {(state: object) => void} [o.onState]  Quelle oder Ladezustand hat sich geändert
 */
export function createFigure({ exercise, title = '', zoom = framing(exercise).zoom, onState = null }) {
  const anim = exercise.animation, plane = anim.defaultView, data = anim.views[plane];
  const order = cameraOrder(exercise);
  const poster = posterImage(exercise, { eager: true, variant: '-start' });
  poster.classList.add('figur-poster');
  const isImg = poster instanceof HTMLImageElement;
  if (isImg) poster.addEventListener('error', () => { if (!poster.dataset.ersatz) { poster.dataset.ersatz = '1'; poster.src = posterUrl(exercise); } else poster.hidden = true; });
  const video = takeVideo(filmUrl(exercise));
  video.setAttribute('aria-label', title);
  // Erst das Standbild, dann der Film: Der Abruf des Films beginnt, wenn das Standbild da ist (spätestens nach einer Sekunde).
  const startFilm = () => loaders.get(video)?.();
  if (!isImg || poster.complete) queueMicrotask(startFilm); else { poster.addEventListener('load', startFilm, { once: true }); poster.addEventListener('error', startFilm, { once: true }); setTimeout(startFilm, 1000); }
  const canvas = h('canvas', { class: 'figur-bild', role: 'img', 'aria-label': title });
  const el = h('div', { class: 'figur', 'data-quelle': 'bild', 'data-zeigt': 'bild' }, poster, video, canvas);
  const view = { canvas, ctx: null, pose: null, plane, base: null, box: null, zoom, padBottom: 0, arrows: null, halos: null, camera: { ...CAMERAS[order[0]] } };

  // source: was gerade die Bewegung zeigt. film: 'laedt' | 'bereit' | 'fehler' | 'gesperrt'. live: 'aus' | 'laedt' | 'bereit' | 'fehler'.
  const st = { source: 'bild', film: 'laedt', live: 'aus' };
  let studio = null, dead = false, camName = order[0], tween = 0, drawn = false, arrow = null, wantFilm = false, playTry = null;
  const tell = () => { el.dataset.quelle = st.source; if (onState && !dead) onState({ ...st }); };

  // ---------------------------------------------------------------- Film
  function filmReady() {
    if (st.film !== 'laedt' || dead) return;
    st.film = 'bereit';
    if (st.source === 'bild') st.source = 'film';
    tell();
  }
  function filmFailed(reason) {
    if (dead || st.film === 'fehler' || st.film === 'gesperrt') return;
    st.film = reason;
    if (st.live === 'bereit') st.source = '3d';
    else if (st.source !== '3d') { st.source = 'bild'; el.dataset.zeigt = 'bild'; }
    tell();
    if (st.live === 'aus') startLive();   // die Bewegung trotzdem zeigen: live in 3D
  }
  // Bereit ist der Film, sobald Bilddaten da sind. Manche Geräte (iPhone) laden Filmdaten erst, wenn der Film
  // abgespielt wird: Deshalb wird er einmal angestoßen und, falls gerade ein Standbild gezeigt werden soll, gleich wieder angehalten.
  for (const ev of ['loadeddata', 'canplay', 'playing']) video.addEventListener(ev, filmReady);
  video.addEventListener('error', () => filmFailed('fehler'));
  function tryPlay() {
    if (playTry || !video.paused || !video.getAttribute('src')) return;
    let p;
    try { p = video.play(); } catch { p = null; }
    if (!p || !p.then) return;
    playTry = p;
    p.then(() => { playTry = null; if (dead) return; filmReady(); if (!wantFilm) video.pause(); },
      (err) => { playTry = null; if (!dead && err?.name === 'NotAllowedError') filmFailed('gesperrt'); });   // zum Beispiel Stromsparmodus
  }
  video.addEventListener('quelle', tryPlay);
  if (video.readyState >= 2) queueMicrotask(filmReady);
  else if (video.dataset.fehler) queueMicrotask(() => filmFailed('fehler'));
  else if (video.getAttribute('src')) queueMicrotask(tryPlay);
  /**
   * Film an die Uhr des Players binden. loopT: Zeit innerhalb eines Bewegungsdurchgangs in Sekunden,
   * oder null für das Standbild der Ausgangsposition (Einstieg, Abschluss).
   */
  function sync(loopT, playing, rate = 1) {
    if (dead || st.source === '3d' || st.film === 'fehler' || st.film === 'gesperrt') return;
    wantFilm = loopT != null && playing;
    if (st.source !== 'film') { if (wantFilm) tryPlay(); return; }   // der Film lädt noch
    if (loopT == null) { el.dataset.zeigt = 'bild'; if (!video.paused) video.pause(); return; }
    el.dataset.zeigt = 'film';
    const d = video.duration;
    if (!(d > 0)) return;
    if (video.playbackRate !== rate) video.playbackRate = rate;
    const want = loopT % d;
    let diff = video.currentTime - want;
    if (diff > d / 2) diff -= d; else if (diff < -d / 2) diff += d;
    if (playing) {
      if (video.paused) { if (Math.abs(diff) > 0.08) video.currentTime = want; tryPlay(); }
      else if (Math.abs(diff) > 0.35 && !video.seeking) video.currentTime = want;
    } else {
      if (!video.paused) video.pause();
      if (Math.abs(diff) > 0.06 && !video.seeking) video.currentTime = want;
    }
  }
  /** Nach einer Sperre (zum Beispiel Stromsparmodus) den Film auf Tippen noch einmal starten. */
  function retryFilm() {
    if (dead || st.film === 'fehler' || (st.source === '3d' && camName !== order[0])) return false;   // wer einen anderen Blickwinkel gewählt hat, bleibt in 3D
    st.film = video.readyState >= 2 ? 'bereit' : 'laedt';
    st.source = st.film === 'bereit' ? 'film' : 'bild';
    if (st.film === 'bereit') el.dataset.zeigt = 'film';
    tell();
    wantFilm = true;
    tryPlay();
    return true;
  }

  // ---------------------------------------------------------------- Live-3D (nur bei Bedarf)
  function fit() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(r.width * dpr), hh = Math.round(r.height * dpr);
    if (!w || !hh) return false;
    if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
    return true;
  }
  function draw() {
    if (!studio || dead || !view.pose) return;
    if (!canvas.width || !drawn) { if (!fit()) return; }
    if (studio.modelName !== view.model) measure();
    if (studio.render(view) && !drawn) {
      drawn = true;
      st.live = 'bereit'; st.source = '3d';
      if (!video.paused) video.pause();
      tell();
    }
  }
  function measure() {
    const poses = [data.poses[anim.intro.pose], ...Object.values(data.poses)];
    view.base = studio.baseFor(data.poses[anim.intro.pose], plane, exercise.position, data.prop);
    view.box = studio.frame(poses, plane, view.base, framing(exercise).focus);
    view.model = studio.modelName;
    trace();
  }
  function trace() {
    view.arrows = studio && arrow && arrow.track ? studio.trace(arrow.from, arrow.to, arrow.track, plane, view.base) : null;
  }
  let ro = null;
  function startLive() {
    if (st.live !== 'aus' || dead) return Promise.resolve(st.live === 'bereit');
    st.live = 'laedt';
    tell();
    view.ctx = canvas.getContext('2d');
    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => { if (fit()) draw(); }); ro.observe(canvas); }
    return getStudio().then((s) => {
      if (dead) return false;
      studio = s;
      measure();
      draw();
      return true;
    }).catch((err) => {
      st.live = 'fehler';
      console.warn('3D-Figur nicht verfügbar:', err?.message || err);
      tell();
      return false;
    });
  }

  queueMicrotask(tell);
  return {
    el, canvas, video,
    cameras: order,
    get camera() { return camName; },
    get source() { return st.source; },
    get state() { return { ...st }; },
    get live() { return st.source === '3d'; },
    /** Braucht die Figur laufend Haltungen? Nur, wenn Live-3D lädt oder läuft. */
    get wantsPose() { return st.live === 'laedt' || st.live === 'bereit'; },
    sync, retryFilm, startLive,
    /** Neue Haltung zeigen (nur in Live-3D nötig; der Film enthält die Haltungen schon). */
    update(pose) { view.pose = pose; if (studio) draw(); },
    /** Pfeil für die Bewegungsrichtung in Live-3D. Ohne track: kein Pfeil. */
    setArrow(from, to, track) { arrow = track ? { from, to, track } : null; trace(); },
    /** Hervorgehobene Körperbereiche in Live-3D. */
    setHalos(list) { view.halos = list; },
    /** Kamera wechseln. Lädt beim ersten Mal das 3D-Modell; die Kamera fährt dann ruhig um die Figur. */
    setCamera(name, animate = true) {
      const to = CAMERAS[name];
      if (!to) return;
      camName = name;
      cancelAnimationFrame(tween);
      if (!studio) { view.camera = { ...to }; startLive(); return; }
      if (!animate) { view.camera = { ...to }; draw(); return; }
      const from = { ...view.camera };
      const daz = ((to.az - from.az + 540) % 360) - 180;
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 650), e = ease(k);
        view.camera = { az: from.az + daz * e, el: from.el + (to.el - from.el) * e };
        draw();
        if (k < 1 && !dead) tween = requestAnimationFrame(step);
      };
      tween = requestAnimationFrame(step);
    },
    cameraLabel: () => CAMERAS[camName].name,
    destroy() {
      dead = true; cancelAnimationFrame(tween); ro?.disconnect();
      dropVideo(video);
    },
  };
}
