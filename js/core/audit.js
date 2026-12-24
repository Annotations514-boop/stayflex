// Qualitätsprüfung jeder einzelnen Übung.
//
// Eine Übung erscheint nur dann in der App, wenn sie alle Punkte besteht: Film der Bewegung vorhanden,
// Bewegung im Film erkennbar, Ausgangsposition, Ausführung, Hinweise, Dauer und Wiederholungen, Atmung und
// Abschluss erklärt. Was nicht besteht, bleibt in der Inhaltsverwaltung sichtbar, mit der Liste dessen, was fehlt.
// Reine Funktionen, mit Node testbar.

import { FILMS } from '../data/films.js';
import { guideFor, START_PARTS } from '../data/guide.js';

export const CHECKS = [
  ['film', 'Film der Bewegung vorhanden'],
  ['bewegung', 'Bewegung im Film erkennbar'],
  ['start', 'Ausgangsposition erklärt'],
  ['ablauf', 'Ausführung Schritt für Schritt erklärt'],
  ['hinweise', 'Hinweise, worauf zu achten ist'],
  ['dauer', 'Dauer und Wiederholungen angegeben'],
  ['atmung', 'Atmung erklärt'],
  ['abschluss', 'Abschluss erklärt'],
];

/** Mindestanteil des Bildes, der sich im Film gegenüber dem ersten Bild ändern muss (in Prozent). */
export const MIN_MOTION = 1.5;
const text = (v, min) => typeof v === 'string' && v.trim().length >= min;
const memo = new WeakMap();

/** @returns {{ok:boolean, checks:Record<string,boolean>, missing:string[]}} */
export function auditExercise(ex) {
  if (memo.has(ex)) return memo.get(ex);
  const id = ex.template || ex.id;
  const a = ex.animation;
  const g = guideFor(ex);
  const films = ['mann', 'frau'].map((m) => FILMS[m]?.[id]);
  const moves = a.cycle.some((step) => step.to !== a.intro.pose);
  const checks = {
    film: films.every((f) => f && f.seconds > 0),
    bewegung: moves && films.every((f) => f && f.motion >= MIN_MOTION),
    start: text(ex.startPosition, 20) && !!g && START_PARTS.every(([key]) => text(g.start?.[key], 10)),
    ablauf: Array.isArray(ex.steps) && ex.steps.length >= 2 && a.cycle.every((step) => text(step.caption, 8)),
    hinweise: !!g && Array.isArray(g.cues) && g.cues.length >= 2,
    dauer: a.reps >= 1 && text(ex.repetitions, 2) && ex.durationSec > 0,
    atmung: text(ex.breathing, 30),
    abschluss: !!g && text(g.finish, 10),
  };
  const missing = CHECKS.filter(([key]) => !checks[key]).map(([, name]) => name);
  const out = { ok: missing.length === 0, checks, missing };
  memo.set(ex, out);
  return out;
}

/** Besteht die Übung die Prüfung? */
export const isComplete = (ex) => auditExercise(ex).ok;
