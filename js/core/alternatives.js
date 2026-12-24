// Alternativen: Wenn eine Übung nicht gefällt oder nicht gut geht, schlägt die App andere vor,
// die möglichst dasselbe Ziel haben, aber anders ausgeführt werden.
//
// Vorgeschlagen wird nur, was heute zur Tagesform passt, nicht pausiert, nicht deaktiviert ist
// und zu den hinterlegten Einschränkungen passt (safety.allowedToday).

import { allowedToday } from './safety.js';

const isCalm = (ex) => ex.category === 'atmung' || ex.category === 'entspannung';
const cats = (ex) => [ex.category, ...(ex.also || [])];

/** Wie gut ersetzt b die Übung a? Höher ist besser, unter 1 heißt: kein gemeinsames Ziel. */
export function similarity(a, b) {
  let s = 0;
  if (a.category === b.category) s += 5;
  s += cats(a).filter((c) => cats(b).includes(c)).length * 1.5;
  s += (a.areas || []).filter((x) => (b.areas || []).includes(x)).length * 3;
  if (isCalm(a) && isCalm(b)) s += 4;
  if ((a.alternatives || []).includes(b.id)) s += 6;
  if (s < 1) return 0;
  if (a.position !== b.position) s += 1;          // andere Ausführung ist erwünscht
  if (b.intensity > a.intensity) s -= 3;          // nie schwerer als das Original vorschlagen
  if (b.intensity < a.intensity) s += 1;
  return s;
}

/**
 * @param {object} ex         die Übung, die ersetzt werden soll
 * @param {object[]} pool     Übungen des Katalogs
 * @param {object} state
 * @param {object} gate       Ergebnis von safety.dayGate
 * @param {object} [o]
 * @param {string[]} [o.exclude]  Übungen, die schon in der Einheit sind
 * @returns {{exercise:object, why:string}[]}
 */
export function alternativesFor(ex, pool, state, gate, { exclude = [], count = 3 } = {}) {
  const out = [];
  for (const cand of pool) {
    if (cand.id === ex.id || exclude.includes(cand.id)) continue;
    if (cand.intensity > ex.intensity && !isCalm(cand)) continue;
    if ((cand.level || 0) > (ex.level || 0)) continue;                // im Bereich Kraft nie eine höhere Stufe als Ersatz
    if (cand.family && cand.family === ex.family && cand.level !== ex.level - 1) continue;   // aus derselben Familie nur die nächstleichtere Stufe
    if (!allowedToday(cand, state, gate).allowed) continue;
    const score = similarity(ex, cand);
    if (score <= 0) continue;
    out.push({ exercise: cand, score, why: reason(ex, cand) });
  }
  return out.sort((a, b) => b.score - a.score || a.exercise.id.localeCompare(b.exercise.id)).slice(0, count);
}

function reason(a, b) {
  const pos = { sitzen: 'im Sitzen', stehen: 'im Stehen', liegen: 'im Liegen', boden: 'am Boden' };
  if (a.family && a.family === b.family) return 'Dieselbe Übung, eine Stufe leichter';
  const same = (a.areas || []).some((x) => (b.areas || []).includes(x)) || a.category === b.category;
  const parts = [same ? 'Gleiches Ziel' : 'Ähnliches Ziel'];
  if (a.position !== b.position) parts.push(pos[b.position]);
  if (b.intensity < a.intensity) parts.push('sanfter');
  return parts.join(', ');
}
