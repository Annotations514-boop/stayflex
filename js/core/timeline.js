// Zeitleiste einer Übung: aus Einstieg, wiederholtem Bewegungszyklus und Abschluss
// wird eine Folge von Abschnitten mit Start- und Zielpose, Untertitel, Atemhinweis und Hervorhebung.
// Reine Daten und Funktionen, damit Dauer und Stetigkeit der Animation testbar sind.

import { TXT } from '../data/texts.js';
import { guideFor } from '../data/guide.js';

/**
 * @typedef {object} Segment
 * @property {number} t0
 * @property {number} t1
 * @property {string} from  Name der Startpose
 * @property {string} to    Name der Zielpose
 * @property {'intro'|'move'|'hold'|'outro'} kind
 * @property {string} label Ausgangsposition | Bewegung | Endposition | Abschluss
 * @property {string} caption
 * @property {string|null} voice  Text für die Sprachbegleitung beim Eintritt in den Abschnitt
 * @property {'ein'|'aus'|'frei'} breath
 * @property {string[]} active
 * @property {string[]} relaxed
 * @property {string|null} track  Gelenk, dessen Weg als Pfeil gezeigt wird
 * @property {number} rep         Wiederholung (0-basiert), -1 außerhalb des Zyklus
 */

/** @returns {{total:number, reps:number, segments:Segment[]}} */
export function buildTimeline(ex) {
  const a = ex.animation;
  const segs = [];
  let t = 0;
  const push = (seg) => { segs.push({ ...seg, t0: t, t1: t + seg.sec }); t += seg.sec; };
  const base = { active: [], relaxed: a.relaxed || [], track: null, breath: 'frei', rep: -1 };

  push({ ...base, kind: 'intro', label: 'Ausgangsposition', from: a.intro.pose, to: a.intro.pose, sec: a.intro.sec,
    caption: a.intro.caption, voice: a.intro.voice || a.intro.caption });

  let current = a.intro.pose;
  for (let rep = 0; rep < a.reps; rep++) {
    a.cycle.forEach((ph, i) => {
      const first = rep === 0;
      const caption = first ? ph.caption : (ph.cue || ph.caption);
      let voice = first ? ph.caption : (ph.cue || null);
      if (rep === 1 && i === 0) voice = TXT.erinnerung;
      const common = { ...base, breath: ph.breath || 'frei', active: ph.active || a.active || [], relaxed: ph.relaxed || a.relaxed || [], rep, phase: i };
      push({ ...common, kind: 'move', label: ph.label || 'Bewegung', from: current, to: ph.to, sec: ph.sec,
        caption: rep === 1 && i === 0 ? TXT.erinnerung : caption, voice, track: ph.track || null });
      current = ph.to;
      if (ph.hold) {
        push({ ...common, kind: 'hold', label: ph.holdLabel || (ph.end ? 'Endposition' : 'Halten'), from: current, to: current, sec: ph.hold,
          caption: ph.holdCaption || caption, voice: null });
      }
    });
  }

  // Abschluss: sagen, wie die Bewegung endet.
  const finish = a.outro.caption || guideFor(ex)?.finish || TXT.abschluss;
  push({ ...base, kind: 'outro', label: 'Abschluss', from: current, to: a.intro.pose, sec: a.outro.sec,
    caption: finish, voice: finish });

  return { total: t, reps: a.reps, segments: segs };
}

/** Sanftes Anfahren und Abbremsen. */
export function ease(k) {
  return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, k)));
}

/** Liefert den Abschnitt zum Zeitpunkt t und den Fortschritt darin (0 bis 1, geglättet). */
export function sampleTimeline(tl, t) {
  const tt = Math.max(0, Math.min(tl.total, t));
  let seg = tl.segments[tl.segments.length - 1];
  let index = tl.segments.length - 1;
  for (let i = 0; i < tl.segments.length; i++) {
    if (tt < tl.segments[i].t1) { seg = tl.segments[i]; index = i; break; }
  }
  const raw = seg.t1 > seg.t0 ? (tt - seg.t0) / (seg.t1 - seg.t0) : 1;
  return { seg, index, raw, k: seg.from === seg.to ? 1 : ease(raw) };
}

/** Atemfortschritt 0..1 (0 = ausgeatmet, 1 = eingeatmet) für den Atemring. */
export function breathLevel(seg, raw) {
  if (seg.breath === 'ein') return seg.kind === 'hold' ? 1 : ease(raw);
  if (seg.breath === 'aus') return seg.kind === 'hold' ? 0 : 1 - ease(raw);
  return 0.5 + 0.12 * Math.sin(raw * Math.PI * 2);
}

/**
 * Vorschau einer Übung als ruhige Endlosschleife: Ausgangsposition, ein vollständiger Bewegungsablauf,
 * zurück in die Ausgangsposition. Ohne Wiederholungen und ohne Ansagen.
 * @returns {{total:number, reps:number, loop:true, segments:Segment[]}}
 */
export function buildPreview(ex) {
  const a = ex.animation;
  const segs = [];
  let t = 0;
  const push = (seg) => { segs.push({ ...seg, t0: t, t1: t + seg.sec }); t += seg.sec; };
  const base = { active: [], relaxed: a.relaxed || [], track: null, breath: 'frei', rep: -1, voice: null };
  const start = a.intro.pose;

  push({ ...base, kind: 'intro', label: 'Ausgangsposition', from: start, to: start, sec: 1.8, caption: ex.startPosition });
  let current = start;
  a.cycle.forEach((ph, i) => {
    const still = current === ph.to;
    const common = { ...base, breath: ph.breath || 'frei', active: ph.active || a.active || [], relaxed: ph.relaxed || a.relaxed || [], phase: i };
    push({ ...common, kind: 'move', label: ph.label || 'Bewegung', from: current, to: ph.to, sec: still ? Math.min(ph.sec, 3) : ph.sec, caption: ph.caption, track: ph.track || null });
    current = ph.to;
    if (ph.hold) push({ ...common, kind: 'hold', label: ph.holdLabel || (ph.end ? 'Endposition' : 'Halten'), from: current, to: current, sec: ph.hold, caption: ph.holdCaption || ph.caption });
  });
  if (current !== start) {
    push({ ...base, kind: 'move', label: 'Zurück', from: current, to: start, sec: 2.5, caption: 'Zurück in die Ausgangsposition.', active: a.cycle[a.cycle.length - 1].active || [] });
  }
  return { total: t, reps: 1, loop: true, segments: segs };
}

/**
 * Ein Bewegungsablauf als nahtlose Schleife: genau ein Durchgang des Zyklus im eingeschwungenen Zustand
 * (jede Bewegung beginnt dort, wo die vorige endete; die erste dort, wo die letzte endete).
 * Die Dauer entspricht genau einer Wiederholung im Training. Aus dieser Schleife werden die Filme gerendert.
 * @returns {{total:number, reps:number, loop:true, segments:Segment[]}}
 */
export function buildLoop(ex) {
  const a = ex.animation;
  const segs = [];
  let t = 0;
  const push = (seg) => { segs.push({ ...seg, t0: t, t1: t + seg.sec }); t += seg.sec; };
  const base = { relaxed: a.relaxed || [], track: null, breath: 'frei', rep: -1, voice: null };
  let current = a.cycle[a.cycle.length - 1].to;
  a.cycle.forEach((ph, i) => {
    const common = { ...base, breath: ph.breath || 'frei', active: ph.active || a.active || [], phase: i };
    const label = ph.label || (ph.to === a.intro.pose && current !== ph.to ? 'Zurück' : 'Bewegung');
    push({ ...common, kind: 'move', label, from: current, to: ph.to, sec: ph.sec, caption: ph.caption, track: ph.track || null });
    current = ph.to;
    if (ph.hold) push({ ...common, kind: 'hold', label: ph.holdLabel || (ph.end ? 'Endposition' : ph.to === a.intro.pose ? 'Ausgangsposition' : 'Halten'), from: current, to: current, sec: ph.hold, caption: ph.holdCaption || ph.caption });
  });
  return { total: t, reps: 1, loop: true, segments: segs };
}

/** Die Schritte einer Wiederholung als kurze Stichworte, für die Ablaufleiste („Heben, Halten, Senken“). */
export function cycleSteps(ex) {
  const a = ex.animation;
  const tidy = (s) => { const t = String(s).replace(/[.,!]+$/, '').replace(/^Und /, ''); return t.charAt(0).toUpperCase() + t.slice(1); };
  return a.cycle.map((ph, i) => ({ index: i, text: ph.short || tidy(ph.label || ph.cue || ph.caption), seconds: ph.sec + (ph.hold || 0) }));
}

/** Name der Haltung am weitesten Punkt der Bewegung (Endposition), oder null, wenn sich die Haltung nicht ändert. */
export function endPose(ex) {
  const a = ex.animation;
  const step = a.cycle.find((ph) => ph.end && ph.to !== a.intro.pose) || a.cycle.find((ph) => ph.to !== a.intro.pose);
  return step && step.to !== a.intro.pose ? step.to : null;
}
