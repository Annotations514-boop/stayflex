// Übung und Einheit: der Trainingsplayer.
//
// Ein Bildschirm für Vorschau und Training: Der Film der Bewegung läuft sofort als Schleife, darunter steht,
// was gerade zu tun ist. Die Anleitung folgt in fester Gliederung (wofür, Ausgangsposition, Ablauf, worauf achten,
// Dauer und Wiederholungen, Atmung, Abschluss). "Jetzt starten" schaltet auf demselben Bildschirm ins Training um.
// Im Training: Timer, Wiederholungszähler, Ansage, Stimme, Signale, Pause, Übung wiederholen, vorherige und nächste Übung.
//
// Regeln:
//  - "Tut nicht gut" beendet die Übung sofort. Sie wird pausiert und nicht mehr automatisch vorgeschlagen.
//  - Mehr Schmerz, "schlechter" oder neue Beschwerden nach der Einheit pausieren die betroffenen Übungen.
//  - "Andere Übung" zeigt Alternativen mit gleichem Ziel, die heute passen (core/alternatives.js).

import { h } from '../dom.js';
import { praiseMark, praiseWord } from '../praise.js';
import { icon } from '../icons.js';
import { button, chips, painScale, segmented, toggle, note, iconButton, tag } from '../components.js';
import { exerciseCard, minutesText } from '../cards.js';
import { createPlayer } from '../player.js';
import { posterImage, preloadPoster, preloadFilm } from '../figure.js';
import { buildLoop, buildTimeline, endPose } from '../../core/timeline.js';
import { guideFor, START_PARTS } from '../../data/guide.js';
import { bodyFigure } from '../bodyfigure.js';
import { openExercise } from '../launch.js';
import { INTENSITY_NAME, POSITION_NAME } from '../../data/exercises.js';
import { KNOWLEDGE, MUSCLES } from '../../data/knowledge.js';
import { evaluatePost, exerciseAccess, limitReasons } from '../../core/safety.js';
import { KRAFT_FAMILIES, KRAFT_EASIER, LEVEL_NAME } from '../../data/kraft.js';
import { alternativesFor } from '../../core/alternatives.js';
import { swapItem } from '../../core/composer.js';
import { categoryName } from '../../core/catalog.js';
import { recordSession, pauseExercise, resumeExercise, toggleFavorite, updateSettings, markMilestonesSeen, setKraftLevel } from '../../core/state.js';
import { kindMessage, milestones } from '../../core/progress.js';
import { BEREICH_NAME } from '../../data/texts.js';

const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const COUNTDOWN = 6;

/** Darf man diesen Bildschirm per Wischen verlassen? Nur solange noch nichts läuft. */
export function canSwipeAway(app) {
  const se = app.ui.session;
  return !!se && se.phase === 'uebung' && se.state === 'vorschau' && !se.doneIds.length;
}

export function sessionScreen(app) {
  const se = app.ui.session;
  if (!se) { queueMicrotask(() => app.go('heute')); return h('div', {}); }
  if (se.phase === 'nachher') return after(app, se);
  if (se.phase === 'fertig') return done(app, se);
  return exerciseView(app, se);
}

function leave(app) {
  app.ui.session = null;
  app.back('heute');
}

/** Einheit abschließen und speichern. post ist null, wenn nur eine einzelne Übung gemacht wurde. */
function finalize(app, se, post) {
  const today = app.today();
  const stopped = !!se.stoppedId;
  const items = se.plan.items.filter((i) => se.doneIds.includes(i.id) || i.id === se.stoppedId);
  const verdict = evaluatePost(se.pre || (post ? { pain: post.pain } : null), post, stopped);
  let culprits = [];
  if (!verdict.tolerated) {
    if (stopped) culprits = [se.stoppedId];
    else if (items.length === 1) culprits = [items[0].id];
    else culprits = post.culprits.includes('unklar') || !post.culprits.length ? items.map((i) => i.id) : post.culprits;
  }
  app.set((s) => {
    let n = recordSession(s, {
      id: `e${Date.now()}`, date: today, time: se.startedAt, program: se.plan.program.title, items,
      seconds: se.doneSeconds, pre: se.pre ? { pain: se.pre.pain, areas: se.pre.areas || [] } : null,
      post: post ? { pain: post.pain, areas: [], change: post.change, newComplaints: post.newComplaints, mobility: post.mobility || null } : null,
      completed: !stopped && se.doneIds.length > 0, tolerated: verdict.tolerated, stoppedAt: se.stoppedId,
    });
    for (const id of culprits) n = pauseExercise(n, id, today, stopped ? 'abbruch' : 'schmerz');
    return n;
  }, { silent: true });
  se.result = { tolerated: verdict.tolerated, culprits };
  se.phase = 'fertig';
  app.render({ fresh: true });
}

// ---------------------------------------------------------------- Körperwissen

function knowledgeBlock(app, ex) {
  const k = KNOWLEDGE[ex.template || ex.id];
  if (!k) return null;
  const figs = [];
  for (const side of ['vorn', 'hinten']) {
    const spots = k.muscles.filter((m) => MUSCLES[m].side === side).flatMap((m) => MUSCLES[m].spots.map((sp, i) => ({ id: `${m}-${i}`, name: MUSCLES[m].name, level: 5, ...sp })));
    if (!spots.length) continue;
    const fig = bodyFigure({ side, spots, label: `Beteiligte Muskelgruppen, Ansicht von ${side}: ${k.muscles.filter((m) => MUSCLES[m].side === side).map((m) => MUSCLES[m].name).join(', ')}` });
    app.onCleanup(() => fig.destroy());
    figs.push(h('figure', { class: 'wissen-bild' }, fig.el, h('figcaption', { class: 'klein' }, side === 'vorn' ? 'Von vorn' : 'Von hinten')));
  }
  return h('div', { class: 'wissen', id: 'koerperwissen' },
    h('div', { class: ['wissen-bilder', figs.length === 1 && 'einzeln'] }, figs),
    h('h3', {}, 'Beteiligte Muskelgruppen'),
    h('ul', { class: 'liste' }, k.muscles.map((m) => h('li', {}, h('strong', {}, MUSCLES[m].name + '. '), MUSCLES[m].text))),
    h('h3', {}, 'Was sich bewegt'), h('p', {}, k.joints),
    h('h3', {}, 'Wozu'), h('p', {}, k.why),
    h('p', { class: 'klein' }, 'Vereinfachte Darstellung. Die Punkte zeigen die Lage der Muskelgruppen, keine genaue Anatomie.'));
}

// ---------------------------------------------------------------- Anleitung

const secText = (sec) => (sec < 60 ? `${Math.round(sec)} Sekunden` : `${mmss(sec)} Minuten`);

/** Dauer und Wiederholungen in konkreten Zahlen, berechnet aus dem Ablauf der Übung. */
export function durationFacts(ex) {
  const a = ex.animation;
  const per = buildLoop(ex).total;
  const total = buildTimeline(ex).total;
  const hold = Math.max(0, ...a.cycle.map((c) => (c.end ? c.hold || 0 : 0)));
  const out = [`${ex.repetitions}.`];
  if (a.reps > 1) out.push(`Ein Durchgang dauert etwa ${Math.round(per)} Sekunden.`);
  if (hold >= 2) out.push(`Die Endposition hältst du etwa ${Math.round(hold)} Sekunden.`);
  out.push(`Die ganze Übung dauert etwa ${secText(total)}, mit Einstieg und Abschluss.`);
  return out;
}

/**
 * Die vollständige Anleitung in fester Reihenfolge: wofür, Ausgangsposition, Bewegungsablauf,
 * worauf achten, Dauer und Wiederholungen, Atmung, Abschluss.
 */
function guideBlock(app, ex, nextName) {
  const g = guideFor(ex);
  const data = ex.animation.views[ex.animation.defaultView];
  const list = (items) => h('ul', { class: 'liste' }, items.map((t) => h('li', {}, t)));
  const still = (variant, text) => h('figure', { class: 'haltung' }, h('div', { class: 'haltung-bild' }, posterImage(ex, { variant })), h('figcaption', { class: 'klein' }, text));
  const hasEnd = !!endPose(ex);
  // Kraft: immer sagen, wie es leichter geht.
  let easier = null;
  if (ex.family) {
    const prev = ex.level > 1 ? app.ex(`${ex.family}-${ex.level - 1}`) : null;
    const other = KRAFT_FAMILIES.find((f) => f.id === KRAFT_EASIER[ex.family]);
    easier = prev ? `Wechsle zu Stufe ${ex.level - 1} (${LEVEL_NAME[ex.level - 1]}): ${prev.levelNote}`
      : `Mach die Bewegung kleiner und langsamer oder nimm weniger Wiederholungen.${other ? ` Leichter ist auch „${other.name}“.` : ''} Unter Alternativen stehen weitere Übungen mit gleichem Ziel.`;
  }
  const sec = (id, title, ...kids) => h('section', { class: 'anleitung-teil', id: `anl-${id}` }, h('h3', {}, title), kids);
  let mistake = null;
  if (data.mistake) {
    mistake = h('figure', { class: 'fehlerbild' }, h('div', { class: 'fehlerbild-figur' }, posterImage(ex, { variant: '-fehler' })), h('figcaption', {}, h('strong', {}, 'So nicht. '), data.mistake.text));
  }
  return h('div', { id: 'anleitung', class: 'anleitung' },
    sec('wofuer', 'Wofür die Übung gedacht ist', h('p', {}, ex.goal), h('p', {}, ex.description)),
    sec('start', 'Ausgangsposition',
      h('p', {}, ex.startPosition),
      g && !ex.custom ? h('dl', { class: 'haltung-liste' }, START_PARTS.map(([key, name]) => [h('dt', {}, name), h('dd', {}, g.start[key])])) : null),
    sec('ablauf', 'Bewegungsablauf',
      h('div', { class: ['haltungen', !hasEnd && 'einzeln'] }, still('-start', 'Ausgangsposition'), hasEnd ? still('-ende', 'Endposition') : null),
      h('ol', { class: 'liste schritte' }, ex.steps.map((t) => h('li', {}, t)))),
    sec('achten', 'Worauf du achten musst',
      g ? list(g.cues) : null,
      ex.commonMistakes?.length ? [h('h4', {}, 'Häufige Fehler'), list(ex.commonMistakes)] : null, mistake,
      easier ? [h('h4', {}, 'Wenn es zu schwer ist'), h('p', { id: 'anl-leichter' }, easier)] : null),
    sec('dauer', 'Dauer und Wiederholungen', list(durationFacts(ex))),
    sec('atmung', 'Atmung', h('p', {}, ex.breathing)),
    sec('abschluss', 'Abschluss',
      h('p', {}, g ? g.finish : 'Komm ruhig in die Ausgangsposition zurück.'),
      h('p', {}, nextName ? `Danach geht es weiter mit „${nextName}“. Die Ausgangsposition wird dir zuerst gezeigt.` : 'Danach ist die Übung abgeschlossen. In einer Einheit zeigt dir Stay Flex zuerst die Ausgangsposition der nächsten Übung.')),
    h('section', { class: 'anleitung-teil anleitung-rest' },
      h('h3', {}, 'Außerdem'),
      h('dl', { class: 'haltung-liste' },
        h('dt', {}, 'Du brauchst'), h('dd', {}, ex.equipment.join(', ')),
        h('dt', {}, 'Voraussetzung'), h('dd', {}, ex.prerequisites.join(' ')),
        h('dt', {}, 'Lieber nicht'), h('dd', {}, ex.contraindications.join(' ')),
        h('dt', {}, 'Körperbereiche'), h('dd', {}, ex.regions.join(', '))),
      h('p', { class: 'klein' }, `Kategorie ${categoryName(app.state, ex.category)}. ${ex.custom ? 'Eigene Übung. Film und Haltungen stammen von der Vorlage.' : ''}`)));
}

// ---------------------------------------------------------------- Übung: Vorschau und Training

function exerciseView(app, se) {
  const item = se.plan.items[se.index];
  const ex = app.ex(item.id);
  if (!ex) { queueMicrotask(() => leave(app)); return h('div', {}); }
  const total = se.plan.items.length;
  const access = exerciseAccess(ex, app.state);
  const isPaused = !!app.state.paused[ex.id];
  const limits = access.reasons.filter((r) => r.code === 'einschraenkung').map((r) => r.text);
  const blocked = isPaused || limits.length > 0;
  const nextEx = se.index + 1 < total ? app.ex(se.plan.items[se.index + 1].id) : null;
  const tab = se.tab || 'anleitung';
  se.state = 'vorschau';
  let cdTimer = 0, endTimer = 0, cdLeft = 0;
  let lastStep = '', lastTimer = '', lastRep = '', lastPlaying = null;

  // --- Elemente unter dem Bild
  const timer = h('strong', { class: 'timer', id: 'timer', role: 'timer', 'aria-label': 'Verbleibende Zeit' }, mmss(ex.durationSec));
  const rep = h('span', { class: 'wdh', id: 'wdh' });
  const fill = h('div', { class: 'balken-fuellung' });
  const pauseBtn = h('button', { type: 'button', class: 'spiel-knopf', id: 'uebung-pause', onClick: () => player.toggle() });
  const prevBtn = iconButton('vorige', se.index > 0 ? 'Vorherige Übung' : 'Übung von vorn', prevExercise, { id: 'uebung-vorige', cls: 'rund-rand', size: 26 });
  const nextBtn = iconButton('naechste', nextEx ? 'Nächste Übung' : 'Übung beenden', skip, { id: 'uebung-naechste', cls: 'rund-rand', size: 26 });
  const againBtn = h('button', { type: 'button', class: 'btn btn-leise btn-klein', id: 'uebung-wiederholen', onClick: again }, icon('neustart', 20), h('span', {}, 'Übung wiederholen'));
  const voiceBtn = iconButton('tonAus', 'Stimme einschalten', toggleVoice, { id: 'uebung-stimme', cls: 'rund-rand' });
  const signalBtn = iconButton('signal', 'Signaltöne', toggleSignals, { id: 'uebung-signal', cls: 'rund-rand' });
  const captionBtn = h('button', { type: 'button', class: 'rund rund-rand ut-knopf', id: 'uebung-untertitel', onClick: toggleCaptions }, 'UT');
  const startBtn = button('Jetzt starten', begin, { id: 'uebung-start', big: true, ic: 'play' });
  const waitBtn = h('button', { type: 'button', class: 'link', id: 'uebung-warten', hidden: true, onClick: stopCountdown }, 'Noch nicht starten');
  const favBtn = iconButton('herz', 'Favorit', () => { app.set((s) => toggleFavorite(s, ex.id), { silent: true }); paintFav(); }, { id: 'favorit', cls: 'herz' });
  const upNext = h('p', { class: 'als-naechstes', id: 'als-naechstes' },
    h('span', { class: 'ueber' }, nextEx ? 'Als Nächstes' : total > 1 ? 'Letzte Übung' : 'Danach'),
    h('span', {}, nextEx ? nextEx.name : total > 1 ? 'Danach fragt Stay Flex kurz, wie es war.' : 'Die Übung ist dann abgeschlossen.'));

  // --- Angaben zur Übung, in drei Reitern
  const alts = alternativesFor(ex, app.exercises(), app.state, app.gate(), { exclude: se.plan.items.map((i) => i.id) });
  let panel;
  if (tab === 'wissen') panel = knowledgeBlock(app, ex) || h('p', { class: 'leer' }, 'Zu dieser Übung gibt es noch kein Körperwissen.');
  else if (tab === 'alternativen') {
    panel = h('div', { id: 'alternativen' },
      h('p', {}, se.single ? 'Gleiches Ziel, andere Ausführung. Es wird nur gezeigt, was zu dir passt.' : 'Tippe auf eine Übung, um sie in dieser Einheit zu tauschen.'),
      alts.length ? h('div', { class: 'kacheln' }, alts.map((a) => exerciseCard(app, a.exercise, { id: `alt-${a.exercise.id}`, sub: a.why, onClick: () => swapTo(a.exercise) })))
        : h('p', { class: 'leer' }, 'Heute passt keine andere Übung mit diesem Ziel.'));
  } else panel = guideBlock(app, ex, nextEx?.name);
  const tabs = h('div', { class: 'reiter', role: 'tablist', 'aria-label': 'Mehr zur Übung' },
    [['anleitung', 'Anleitung'], ['wissen', 'Körperwissen'], ['alternativen', 'Alternativen']].map(([id, text]) =>
      h('button', { type: 'button', role: 'tab', id: `reiter-${id}`, class: ['reiter-knopf', tab === id && 'aktiv'], 'aria-selected': String(tab === id), onClick: () => { const changed = se.tab !== id; se.tab = id; se.keepPreview = true; app.render(); if (changed) document.querySelector('.reiter-inhalt')?.classList.add('neu'); } }, text)));

  // Kraft: die drei Stufen dieser Übung, mit dem Unterschied und dem Wechsel dazwischen.
  const fam = ex.family ? KRAFT_FAMILIES.find((f) => f.id === ex.family) : null;
  let levelBox = null;
  if (fam) {
    const offered = new Set(app.exercises().map((e) => e.id));
    levelBox = h('section', { class: 'stufen', id: 'stufen' },
      h('h2', {}, fam.levels.length === 3 ? 'Drei Stufen' : `${fam.levels.length} Stufen`),
      h('ul', { class: 'stufen-liste' }, fam.levels.map((id, i) => {
        const lx = app.ex(id), ok = offered.has(id), cur = id === ex.id, n = i + 1;
        return h('li', { class: [!ok && 'aus'], id: `stufe-zeile-${n}` },
          h('span', { class: ['stufen-punkt', ok && 'da', cur && 'gewaehlt'], 'aria-hidden': 'true' }, String(n)),
          h('div', {}, h('strong', {}, `Stufe ${n}: ${LEVEL_NAME[n]}${cur ? ' (diese Übung)' : ''}`), h('p', { class: 'klein' }, lx ? lx.levelNote : ''),
            !ok && lx ? h('p', { class: 'klein' }, `Wird dir nicht angeboten: ${limitReasons(lx, app.state)[0] || 'Die Übung ist noch nicht vollständig aufbereitet.'}`) : null,
            ok && !cur ? h('button', { type: 'button', class: 'link', id: `stufe-${n}`, onClick: () => switchLevel(lx, n) }, `Zu Stufe ${n} wechseln`) : null));
      })));
  }
  function switchLevel(lx, n) {
    app.set((s) => setKraftLevel(s, fam.id, n), { silent: true });
    if (se.single) { app.ui.session = null; openExercise(app, lx); return; }
    se.plan = swapItem(se.plan, se.index, lx);
    se.tab = null;
    app.render({ fresh: true });
  }
  const showAlternatives = () => { se.tab = 'alternativen'; se.keepPreview = true; app.render(); requestAnimationFrame(() => document.getElementById('reiter-alternativen')?.scrollIntoView({ block: 'start', behavior: 'smooth' })); };
  const status = isPaused ? tag('Pausiert', 'marke-warn') : limits.length ? tag('Passt nicht zu dir', 'marke-warn') : null;
  const previewBox = h('div', { class: 'uebung-vorschau' },
    isPaused ? note('ruhe', 'Pausiert', 'Diese Übung hat dir zuletzt nicht gutgetan. Stay Flex schlägt sie nicht mehr vor.') : null,
    limits.length ? note('ruhe', 'Passt nicht zu deinen Einschränkungen', `${limits.join(' ')} Stay Flex bietet dir diese Übung deshalb nicht an.`) : null,
    limits.length ? button('Einschränkungen ansehen', () => app.go('grenzen'), { id: 'zu-grenzen', kind: 'leise' }) : null,
    isPaused && !limits.length
      ? button('Wieder aufnehmen', () => app.ask({ title: 'Übung wieder aufnehmen?', text: 'Stay Flex schlägt sie dir danach wieder vor.', actions: [
          { text: 'Abbrechen', kind: 'leise', onClick: () => app.closeDialog() },
          { text: 'Ja, wieder aufnehmen', onClick: () => { app.closeDialog(); app.set((s) => resumeExercise(s, ex.id)); } }] }), { id: 'wieder-frei', kind: 'leise' })
      : null,
    !blocked ? [startBtn, waitBtn] : null,
    h('div', { class: 'uebung-meta', id: 'uebung-meta' },
      tag(`${mmss(ex.durationSec)} Min`), tag(ex.repetitions), tag(ex.level ? `Stufe ${ex.level} · ${LEVEL_NAME[ex.level]}` : INTENSITY_NAME[ex.intensity]), tag(POSITION_NAME[ex.position]),
      ...(ex.areas || []).map((a) => tag(BEREICH_NAME[a] || a)), status),
    levelBox,
    h('button', { type: 'button', class: 'btn btn-leise', id: 'andere-uebung', onClick: showAlternatives }, icon('tausch', 22), h('span', {}, 'Andere Übung')),
    tabs, h('div', { class: 'reiter-inhalt', role: 'tabpanel' }, panel));

  const trainingBox = h('div', { class: 'uebung-training', hidden: true },
    h('div', { class: 'timer-zeile' }, timer, rep),
    h('div', { class: 'balken', role: 'progressbar', 'aria-label': 'Fortschritt der Übung', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill),
    h('div', { class: 'training-knoepfe' }, prevBtn, pauseBtn, nextBtn),
    h('div', { class: 'training-extras' }, againBtn, voiceBtn, signalBtn, captionBtn),
    upNext,
    h('button', { type: 'button', class: 'link abbrechen', id: 'uebung-abbrechen', onClick: cancel }, 'Abbrechen'));
  const endBox = h('div', { class: 'uebung-ende', hidden: true }, praiseMark(34), h('strong', { id: 'uebung-lob' }, praiseWord(app.state.sessions.length + se.index)),
    nextEx ? h('span', { class: 'klein' }, `Weiter mit: ${nextEx.name}`) : null);

  const player = createPlayer({
    exercise: ex, settings: app.state.settings, voice: app.voice, voiceOn: () => app.state.settings.voice, controls: true,
    onSettings: (patch) => app.set((s) => updateSettings(s, patch), { silent: true }),
    onNotice: (text) => app.toast(text),
    onFullscreen: (on) => root.classList.toggle('vollbild', on),
    onSignal: (kind) => app.signals.play(kind),
    onTick: (i) => {
      lastStep = i.seg.caption;
      if (i.mode !== 'training') return;
      const tm = mmss(Math.ceil(i.remaining));
      if (tm !== lastTimer) { lastTimer = tm; timer.textContent = tm; }
      const rp = i.seg.rep >= 0 && i.reps > 1 ? `Wiederholung ${i.seg.rep + 1} von ${i.reps}` : i.seg.label;
      if (rp !== lastRep) { lastRep = rp; rep.textContent = rp; }
      const pct = (i.t / i.total) * 100;
      fill.style.width = `${pct.toFixed(1)}%`;
      fill.parentElement.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (i.playing !== lastPlaying) { lastPlaying = i.playing; paintPause(i.playing, i.ended); }
    },
    onEnd: () => {
      account();
      if (!se.doneIds.includes(ex.id)) se.doneIds.push(ex.id);
      trainingBox.hidden = true; endBox.hidden = false;
      endTimer = setTimeout(next, 1500);
    },
  });
  const step = player.panel.querySelector('#schritt');
  app.ui.stage = player; // für Tests
  // Die nächste Übung schon vorbereiten: Ihr Standbild liegt dann im Zwischenspeicher, ihr Film wird beim Start des Trainings geladen.
  if (nextEx) preloadPoster(nextEx);
  const onKey = (e) => { if (e.key === 'Escape' && player.fullscreen) player.setFullscreen(false); };
  document.addEventListener('keydown', onKey);
  app.onCleanup(() => { clearInterval(cdTimer); clearTimeout(endTimer); player.destroy(); document.removeEventListener('keydown', onKey); app.ui.stage = null; });

  // Fortschritt durch die Einheit: ein Abschnitt je Übung.
  const unit = total > 1 ? h('div', { class: 'einheit-balken', id: 'einheit-fortschritt', role: 'img', 'aria-label': `Übung ${se.index + 1} von ${total}` },
    se.plan.items.map((it, n) => h('span', { class: [se.doneIds.includes(it.id) && n !== se.index && 'fertig', n === se.index && 'aktuell'] }))) : h('span', {});

  const root = h('div', { class: 'uebung', 'data-zustand': 'vorschau' },
    h('div', { class: 'uebung-kopf' },
      iconButton('kreuz', se.single ? 'Schließen' : 'Einheit schließen', close, { id: 'einheit-schliessen' }),
      h('div', { class: 'uebung-kopf-mitte' }, total > 1 ? h('span', { class: 'ueber', id: 'uebung-zaehler' }, `Übung ${se.index + 1} von ${total}`) : null, unit),
      favBtn),
    h('h1', { class: 'uebung-name', id: 'uebung-name' }, ex.name),
    player.el,
    h('div', { class: 'uebung-info' }, previewBox, trainingBox, endBox));

  // --- Verhalten
  function paintFav() {
    const on = app.state.favorites.includes(ex.id);
    favBtn.classList.toggle('an', on);
    favBtn.setAttribute('aria-pressed', String(on));
    favBtn.setAttribute('aria-label', on ? 'Aus den Favoriten entfernen' : 'Zu den Favoriten');
  }
  function paintExtras() {
    const st = app.state.settings;
    voiceBtn.replaceChildren(icon(st.voice ? 'ton' : 'tonAus', 24));
    voiceBtn.setAttribute('aria-label', st.voice ? 'Stimme ausschalten' : 'Stimme einschalten');
    voiceBtn.setAttribute('aria-pressed', String(!!st.voice));
    voiceBtn.classList.toggle('an', !!st.voice);
    signalBtn.setAttribute('aria-label', st.signals ? 'Signaltöne ausschalten' : 'Signaltöne einschalten');
    signalBtn.setAttribute('aria-pressed', String(!!st.signals));
    signalBtn.classList.toggle('an', !!st.signals);
    const cap = st.captions !== false;
    captionBtn.setAttribute('aria-label', cap ? 'Text unter dem Bild ausblenden' : 'Text unter dem Bild einblenden');
    captionBtn.setAttribute('aria-pressed', String(cap));
    captionBtn.classList.toggle('an', cap);
    // Ohne Stimme bleibt der Text immer sichtbar: Die Übung muss ohne Ton verständlich sein.
    step.hidden = !cap && !!st.voice;
  }
  function paintPause(playing, ended) {
    pauseBtn.replaceChildren(icon(playing ? 'pause' : 'play', 30));
    pauseBtn.setAttribute('aria-label', playing ? 'Pause' : ended ? 'Fertig' : 'Weiter');
  }
  function toggleVoice() {
    const on = !app.state.settings.voice;
    app.set((s) => updateSettings(s, { voice: on }), { silent: true });
    paintExtras();
    if (on) { if (!app.voice.speak(lastStep || ex.goal, 'hoch', true)) app.toast('Die Sprachausgabe ließ sich nicht starten.'); } else app.voice.stop();
  }
  function toggleSignals() {
    const on = !app.state.settings.signals;
    app.set((s) => updateSettings(s, { signals: on }), { silent: true });
    paintExtras();
    if (on) { app.signals.unlock(); if (!app.signals.play('phase', true)) app.toast('Der Signalton ließ sich nicht abspielen.'); }
  }
  function toggleCaptions() {
    if (!app.state.settings.voice && app.state.settings.captions !== false) { app.toast('Ohne Stimme bleibt der Text sichtbar.'); return; }
    app.set((s) => updateSettings(s, { captions: s.settings.captions === false }), { silent: true });
    paintExtras();
  }
  function account() { if (player.mode === 'training') se.doneSeconds += Math.round(player.time); }
  function stopCountdown() {
    clearInterval(cdTimer); cdLeft = 0;
    startBtn.querySelector('span').textContent = 'Jetzt starten';
    waitBtn.hidden = true;
  }
  function begin() {
    if (se.state === 'training' || blocked) return;
    stopCountdown();
    app.signals.unlock();
    se.state = 'training';
    root.dataset.zustand = 'training';
    previewBox.hidden = true; trainingBox.hidden = false;
    player.startTraining(); // dasselbe Bild läuft weiter
    paintPause(true, false);
    if (nextEx) preloadFilm(nextEx); // die nächste Übung lädt, während diese läuft
    root.scrollIntoView({ block: 'start' });
  }
  /** Diese Übung noch einmal von vorn. */
  function again() {
    account();
    clearTimeout(endTimer);
    player.restart();
    paintPause(true, false);
  }
  function goTo(index, autostart) {
    se.index = index; se.tab = null; se.autostart = autostart;
    app.render({ fresh: true });
  }
  function next() {
    if (se.index + 1 < total) goTo(se.index + 1, false);
    else if (se.single) finalize(app, se, null);
    else { se.phase = 'nachher'; app.render({ fresh: true }); }
  }
  /** Nächste Übung, ohne die laufende zu Ende zu machen. */
  function skip() {
    account();
    clearTimeout(endTimer);
    if (se.index + 1 < total) goTo(se.index + 1, true);
    else if (se.doneIds.length && !se.single) { se.phase = 'nachher'; app.render({ fresh: true }); }
    else if (se.single && se.doneIds.length) finalize(app, se, null);
    else leave(app);
  }
  /** Vorherige Übung. Bei der ersten Übung beginnt sie von vorn. */
  function prevExercise() {
    if (se.index > 0) { account(); goTo(se.index - 1, true); } else again();
  }
  function swapTo(other) {
    if (se.single) { app.ui.session = null; openExercise(app, other); return; }
    se.plan = swapItem(se.plan, se.index, other);
    se.tab = null;
    app.render({ fresh: true });
    app.toast(`Getauscht: ${other.name}`);
  }
  function close() {
    if (se.state === 'vorschau' && !se.doneIds.length) { leave(app); return; }
    cancel();
  }
  function cancel() {
    const wasPlaying = player.playing;
    player.pause();
    stopCountdown();
    const more = !se.single && se.index + 1 < total;
    app.ask({ title: 'Übung abbrechen?', stacked: true, actions: [
      { text: 'Weitermachen', onClick: () => { app.closeDialog(); if (wasPlaying) player.play(); } },
      more ? { text: 'Nur diese Übung überspringen', kind: 'leise', onClick: () => { app.closeDialog(); account(); next(); } } : null,
      { text: 'Sie tut mir nicht gut', kind: 'warn', onClick: () => {
        app.closeDialog(); account();
        se.stoppedId = ex.id;
        app.set((s) => pauseExercise(s, ex.id, app.today(), 'abbruch'), { silent: true });
        if (se.single) finalize(app, se, null); else { se.phase = 'nachher'; app.render({ fresh: true }); }
      } },
      { text: se.single ? 'Beenden' : 'Einheit beenden', kind: 'leise', onClick: () => {
        app.closeDialog(); account();
        if (se.doneIds.length && !se.single) { se.phase = 'nachher'; app.render({ fresh: true }); } else leave(app);
      } },
    ].filter(Boolean) });
  }

  paintFav(); paintExtras();
  const keep = se.keepPreview; se.keepPreview = false;
  if (se.autostart && !blocked) {
    // Über "Nächste" oder "Vorherige" gekommen: Das Training läuft gleich weiter.
    se.autostart = false;
    queueMicrotask(begin);
  } else if (!se.single && se.index > 0 && !blocked && !keep) {
    // Ab der zweiten Übung startet das Training nach einem kurzen Countdown von selbst,
    // damit man zwischen den Übungen nicht zum Handy greifen muss.
    cdLeft = COUNTDOWN;
    waitBtn.hidden = false;
    const paint = () => { startBtn.querySelector('span').textContent = `Startet in ${cdLeft}`; };
    paint();
    cdTimer = setInterval(() => { cdLeft--; if (cdLeft <= 0) begin(); else paint(); }, 1000);
  }
  return root;
}

// ---------------------------------------------------------------- Rückmeldung nach der Einheit

function after(app, se) {
  const p = se.post;
  const stopped = !!se.stoppedId;
  const rerender = () => app.render();
  const ready = p.pain != null && p.change != null;
  const verdict = ready ? evaluatePost(se.pre || { pain: p.pain }, p, stopped) : { tolerated: true };
  const items = se.plan.items.filter((i) => se.doneIds.includes(i.id) || i.id === se.stoppedId);
  const needCulprit = ready && !verdict.tolerated && !stopped && items.length > 1;
  const nameOf = (id) => app.ex(id)?.name || 'Übung';
  return h('div', { class: 'vollseite' },
    h('div', { class: 'vollseite-inhalt' },
      h('h1', {}, stopped ? 'Gut, dass du gestoppt hast' : 'Wie war das?'),
      stopped ? h('p', {}, `„${nameOf(se.stoppedId)}“ schlägt dir Stay Flex nicht mehr vor.`) : null,
      painScale({ id: 'nach-pain', value: p.pain, label: 'Wie stark sind die Schmerzen jetzt?', onChange: (v) => { p.pain = v; rerender(); } }),
      h('h2', { class: 'frage-titel' }, 'Im Vergleich zu vorher'),
      segmented({ id: 'nach-aenderung', label: 'Veränderung', value: p.change, options: [['besser', 'Besser'], ['gleich', 'Gleich'], ['schlechter', 'Schlechter']], onChange: (v) => { p.change = v; rerender(); } }),
      h('h2', { class: 'frage-titel' }, 'Wie beweglich fühlst du dich? (freiwillig)'),
      chips({ id: 'nach-bew', label: 'Beweglichkeit, eigene Einschätzung', value: p.mobility, options: [[1, 'Steif'], [2, 'Eher steif'], [3, 'Mittel'], [4, 'Eher frei'], [5, 'Frei']], onChange: (v) => { p.mobility = p.mobility === v ? null : v; rerender(); } }),
      h('div', { class: 'schalter-liste' }, toggle({ id: 'nach-neu', label: 'Es gibt neue Beschwerden', checked: p.newComplaints, onChange: (v) => { p.newComplaints = v; rerender(); } })),
      needCulprit ? h('div', {}, h('h2', { class: 'frage-titel' }, 'Bei welcher Übung?'),
        chips({ id: 'nach-welche', multi: true, value: p.culprits, label: 'Betroffene Übung', options: [...items.map((i) => [i.id, nameOf(i.id)]), ['unklar', 'Weiß ich nicht']], onChange: (v) => { p.culprits = v; rerender(); } })) : null),
    h('div', { class: 'vollseite-fuss' }, button('Fertig', () => finalize(app, se, p), { id: 'nach-fertig', big: true, disabled: !ready })));
}

// ---------------------------------------------------------------- Abschluss

function done(app, se) {
  const r = se.result;
  const today = app.today();
  const home = () => leave(app);
  if (!r.tolerated) {
    return h('div', { class: 'vollseite abschluss' },
      h('div', { class: 'vollseite-inhalt' },
        h('h1', {}, 'Danke, notiert'),
        h('p', {}, r.culprits.length === 1
          ? `„${app.ex(r.culprits[0])?.name || 'Die Übung'}“ schlägt dir Stay Flex nicht mehr vor.`
          : 'Die Übungen dieser Einheit schlägt dir Stay Flex nicht mehr vor.'),
        h('p', {}, 'Die nächste Einheit bleibt besonders sanft und kurz.')),
      h('div', { class: 'vollseite-fuss' }, button('Fertig', home, { id: 'abschluss-start', big: true })));
  }
  const fresh = milestones(app.state, today).filter((m) => m.reached && !m.seen);
  if (fresh.length) app.set((s) => markMilestonesSeen(s, fresh.map((m) => m.id)), { silent: true });
  const min = Math.max(1, Math.round(se.doneSeconds / 60));
  return h('div', { class: 'vollseite abschluss' },
    h('div', { class: 'vollseite-inhalt' },
      praiseMark(44),
      h('h1', { id: 'abschluss-lob' }, praiseWord(app.state.sessions.length)),
      h('p', { class: 'vorspann', id: 'abschluss-satz' }, kindMessage(app.state, today)),
      h('p', { class: 'abschluss-zahl' }, h('strong', {}, String(min)), ` ${min === 1 ? 'Minute' : 'Minuten'} für dich`),
      fresh.map((m) => note('gut', m.title, m.text))),
    h('div', { class: 'vollseite-fuss' }, button('Fertig', home, { id: 'abschluss-start', big: true })));
}

export { minutesText };
