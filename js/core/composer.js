// Stellt kurze Einheiten zusammen. Reine Funktionen, deterministisch pro Tag.
//
// Die Auswahl arbeitet ausschließlich mit Übungen, die safety.js heute zulässt: nichts Pausiertes,
// nichts Deaktiviertes, nichts, was den hinterlegten Einschränkungen oder der Tagesform widerspricht.
// Sie erhöht niemals Intensität oder Dauer von sich aus.

import { KRAFT_FAMILIES, KRAFT_EASIER } from '../data/kraft.js';
import { allowedToday, dayGate, effectiveMinutes } from './safety.js';
import { addDays } from './dates.js';
import { TXT } from '../data/texts.js';
import { PROGRAM_BY_ID } from '../data/programs.js';

// Programme, die die App von sich aus wählt (nach Tageszeit und Tagesform).
const AUTO = {
  ruhepause: { id: 'ruhepause', name: 'Ruhige Atempause', prefs: { atmung: 3, entspannung: 3 }, calm: true },
  entspannung: { id: 'entspannung', name: 'Kurze Atem- und Entspannungseinheit', prefs: { atmung: 3, entspannung: 3 }, calm: true },
  morgen: { id: 'morgen', name: 'Guten-Morgen-Mobilisierung', prefs: { nacken: 3, schultern: 3, mobilitaet: 2, arme: 2, ruecken: 2, beine: 1, atmung: 1 } },
  tag: { id: 'tag', name: 'Kurze Bewegungspause', prefs: { beine: 3, huefte: 2, ruecken: 3, mobilitaet: 2, schultern: 2, ganzkoerper: 2, nacken: 1 } },
  abend: { id: 'abend', name: 'Abendliche Lockerung', prefs: { ruecken: 2, nacken: 2, schultern: 2, mobilitaet: 1, entspannung: 3, atmung: 2 } },
  verspannt: { id: 'verspannt', name: 'Sanfte Lockerung für Nacken und Schultern', prefs: { nacken: 3, schultern: 3, ruecken: 2, atmung: 1 } },
};

// Kleiner, stabiler Hash: gleiche Übung am gleichen Tag bekommt immer denselben Wert zwischen 0 und 1.
function jitter(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000;
}
const isCalm = (ex) => ex.category === 'atmung' || ex.category === 'entspannung';


/**
 * @param {object} p
 * @param {object[]} p.exercises  Übungen des Katalogs (ohne deaktivierte)
 * @param {object} p.state
 * @param {object|null} p.checkin Check-in von heute (oder null)
 * @param {string} p.date         Tagesschlüssel
 * @param {'morgen'|'tag'|'abend'} p.slot
 * @param {string} [p.programId]  ausdrücklich gewähltes Alltagsprogramm
 * @param {object} [p.routine]    eigene Routine { id, name, items }
 * @param {number} [p.minutes]    gewünschte Länge
 * @returns {{kind:'skip'|'session', ...}}
 */
export function composeSession({ exercises, state, checkin, date, slot, programId = null, routine = null, minutes = null }) {
  const gate = dayGate(state, checkin, date);
  const why = [...gate.why];
  const allowed = exercises.filter((ex) => allowedToday(ex, state, gate).allowed);
  const calm = allowed.filter(isCalm);

  if (gate.mode === 'ruhe') {
    // Keine Bewegung. Die ruhige Atempause bleibt als freiwilliges Angebot.
    const optional = calm.length ? buildSession(AUTO.ruhepause, pick(calm, AUTO.ruhepause, 120, state, date), why, gate) : null;
    return { kind: 'skip', reason: 'schmerz', title: 'Heute Pause', message: TXT.auslassen, why, gate, optional };
  }

  if (routine) {
    const byId = Object.fromEntries(exercises.map((e) => [e.id, e]));
    const wanted = routine.items.map((id) => byId[id]).filter(Boolean);
    const ok = wanted.filter((ex) => allowed.includes(ex));
    if (ok.length < wanted.length) why.push(`${wanted.length - ok.length} Übung${wanted.length - ok.length === 1 ? '' : 'en'} deiner Routine passen heute nicht und fehlen deshalb.`);
    if (!ok.length) return { kind: 'skip', reason: 'nichts-frei', title: 'Heute Pause', message: TXT.auslassen, why, gate };
    return buildSession({ id: `routine:${routine.id}`, name: routine.name }, ok, why, gate);
  }

  let program;
  const chosen = programId ? PROGRAM_BY_ID[programId] : null;
  if (gate.mode === 'entspannung') {
    program = chosen && chosen.calm ? chosen : AUTO.entspannung;
    if (chosen && !chosen.calm) why.push(`Statt „${chosen.name}“ gibt es heute nur Ruhiges.`);
  } else if (chosen) {
    program = chosen;
  } else if (checkin && (checkin.moods || []).includes('verspannt')) {
    program = AUTO.verspannt;
    why.push('Du fühlst dich verspannt. Deshalb liegt der Schwerpunkt auf Nacken und Schultern, soweit es heute passt.');
  } else {
    program = AUTO[slot] || AUTO.tag;
  }

  let pool = (program.calm ? calm : allowed).filter((ex) => ex.group !== 'kraft');   // Kraft nur in den Kraftprogrammen
  if (program.positions) pool = pool.filter((ex) => program.positions.includes(ex.position));
  if (program.maxIntensity) pool = pool.filter((ex) => isCalm(ex) || ex.intensity <= program.maxIntensity);
  if (!pool.length) {
    return { kind: 'skip', reason: 'nichts-frei', title: 'Heute Pause', message: TXT.auslassen, why: [...why, 'Im Moment passt keine Übung zu deiner Tagesform und deinen Einschränkungen.'], gate };
  }
  const target = effectiveMinutes(state, gate, minutes || (chosen ? chosen.minutes : null)) * 60;
  let items;
  if (program.items) {
    // Feste Abfolge: der Reihe nach, was heute passt, bis die Zeit voll ist.
    const fits = program.items.map((id) => pool.find((ex) => ex.id === id)).filter(Boolean);
    if (fits.length < program.items.length) why.push('Ein Teil des Programms passt heute nicht und fehlt deshalb.');
    let sum = 0;
    items = fits.filter((ex, i) => (i === 0 || sum + ex.durationSec <= target + 20) && (sum += ex.durationSec));
  } else items = pick(pool, program, target, state, date);
  if (!items.length) return { kind: 'skip', reason: 'nichts-frei', title: 'Heute Pause', message: TXT.auslassen, why, gate };
  return buildSession(program, items, why, gate);
}

/** Einheit aus einer festen Liste von Übungen. */
/** Die Stufe einer Familie, die heute passt: die gewählte oder die nächste darunter. */
export function kraftPick(familyId, byId, state, gate) {
  const wanted = Math.max(1, Math.min(3, state.kraft?.level?.[familyId] || 1));
  for (let n = wanted; n >= 1; n--) {
    const ex = byId[`${familyId}-${n}`];
    if (ex && allowedToday(ex, state, gate).allowed) return ex;
  }
  return null;
}

/**
 * Ein Kraftprogramm: feste Reihenfolge von Übungsfamilien. Je Familie kommt die gewählte Stufe, wenn sie heute passt,
 * sonst eine leichtere, sonst eine einfachere Familie, sonst fällt sie mit Begründung weg.
 * exercises: nur Übungen, die zu den Einschränkungen passen.
 */
export function composeKraft({ exercises, state, checkin, date, program }) {
  const gate = dayGate(state, checkin, date);
  const why = [...gate.why];
  const byId = Object.fromEntries(exercises.map((e) => [e.id, e]));
  const famName = (id) => KRAFT_FAMILIES.find((f) => f.id === id)?.name || id;
  if (gate.mode === 'ruhe' || gate.mode === 'entspannung' || gate.maxIntensity < 2) {
    return { kind: 'skip', reason: 'kraft-tag', title: 'Heute keine Kraftübungen', message: 'Heute passt Kraft nicht zu deiner Tagesform. Etwas Sanftes findest du unter Heute.', why, gate };
  }
  const items = [], missing = [];
  for (const fam of program.families) {
    let ex = kraftPick(fam, byId, state, gate);
    if (!ex) {
      const easier = KRAFT_EASIER[fam];
      ex = easier && !program.families.includes(easier) ? kraftPick(easier, byId, state, gate) : null;
      if (ex) why.push(`Statt „${famName(fam)}“ gibt es „${ex.name}“, weil davon heute keine Stufe zu dir passt.`);
      else missing.push(famName(fam));
    }
    if (ex && !items.includes(ex)) items.push(ex);
  }
  if (missing.length) why.push(`Nicht dabei: ${missing.join(', ')}. Das passt nicht zu deinen Einschränkungen oder zu heute.`);
  // Fehlt etwas, wird mit anderen passenden Übungen aufgefüllt: erst aus denselben Unterkategorien, dann aus den übrigen.
  if (items.length < program.families.length) {
    const subs = new Set(program.families.map((id) => KRAFT_FAMILIES.find((f) => f.id === id)?.sub));
    const rest = KRAFT_FAMILIES.filter((f) => !program.families.includes(f.id) && !items.some((e) => e.family === f.id));
    let added = 0;
    for (const f of [...rest.filter((x) => subs.has(x.sub)), ...rest.filter((x) => !subs.has(x.sub))]) {
      if (items.length >= program.families.length) break;
      const ex = kraftPick(f.id, byId, state, gate);
      if (ex) { items.push(ex); added++; }
    }
    if (added) why.push(`Aufgefüllt mit ${added === 1 ? 'einer anderen Übung' : `${added} anderen Übungen`}, die zu dir ${added === 1 ? 'passt' : 'passen'}.`);
  }
  // Ein Programm braucht mindestens die Hälfte seiner Übungen, sonst ist es kein abgestimmtes Programm mehr.
  const need = Math.ceil(program.families.length / 2);
  if (items.length < need) {
    return { kind: 'skip', reason: 'nichts-frei', title: 'Heute keine Kraftübungen', why, gate,
      message: `Von „${program.name}“ passen im Moment zu wenige Übungen zu deinen Einschränkungen oder zu heute (${items.length} von ${program.families.length}).` };
  }
  return buildSession({ id: `kraft:${program.id}`, name: program.name }, items, why, gate);
}

export function buildSession(program, items, why, gate) {
  const totalSec = items.reduce((s, ex) => s + ex.durationSec, 0);
  return {
    kind: 'session',
    program: { id: program.id, title: program.name || program.title },
    items: items.map((ex) => ({ id: ex.id, seconds: ex.durationSec })),
    totalSec,
    minutes: Math.max(1, Math.round(totalSec / 60)),
    tags: {
      onChair: items.every((ex) => ex.tags.onChair),
      noChange: items.every((ex) => ex.tags.noChange),
      noMat: items.every((ex) => ex.tags.noMat),
    },
    why,
    gate,
  };
}

/** Eine Übung der Einheit gegen eine andere tauschen. */
export function swapItem(plan, index, ex) {
  const items = plan.items.map((it, i) => (i === index ? { id: ex.id, seconds: ex.durationSec } : it));
  const totalSec = items.reduce((s, it) => s + it.seconds, 0);
  return { ...plan, items, totalSec, minutes: Math.max(1, Math.round(totalSec / 60)) };
}

/** Wählt Übungen bis zur Zielzeit. Bewegung zuerst, Ruhiges zum Ausklang. */
function pick(pool, program, targetSec, state, date) {
  const yesterday = addDays(date, -1);
  const doneOn = (d) => new Set(state.sessions.filter((s) => s.date === d).flatMap((s) => s.items.map((i) => i.id)));
  const today = doneOn(date);
  const yest = doneOn(yesterday);
  const toleratedIds = new Set(state.sessions.filter((s) => s.tolerated).flatMap((s) => s.items.map((i) => i.id)));
  const pref = (ex) => Math.max(program.prefs[ex.category] || 0, ...(ex.also || []).map((c) => (program.prefs[c] || 0) - 1), 0);
  const score = (ex, chosen) => {
    let s = pref(ex) * 10;
    if (state.favorites.includes(ex.id)) s += 3;
    if (toleratedIds.has(ex.id)) s += 2;
    if (yest.has(ex.id)) s -= 4;
    if (today.has(ex.id)) s -= 8;
    if (chosen.some((c) => c.category === ex.category)) s -= 12; // Abwechslung
    return s + jitter(date + ex.id);
  };
  const chosen = [];
  let total = 0;
  const rest = [...pool];
  while (rest.length) {
    rest.sort((a, b) => score(b, chosen) - score(a, chosen));
    const idx = rest.findIndex((ex) => total + ex.durationSec <= targetSec + 20);
    if (idx < 0) break;
    const [ex] = rest.splice(idx, 1);
    if (chosen.length && pref(ex) === 0) continue; // nichts Unpassendes auffüllen
    chosen.push(ex);
    total += ex.durationSec;
    if (total >= targetSec - 20) break;
  }
  // Reihenfolge: Bewegung nach Intensität aufsteigend, Atmung und Entspannung am Ende.
  const calmLast = (ex) => (isCalm(ex) ? 1 : 0);
  return chosen.sort((a, b) => calmLast(a) - calmLast(b) || a.intensity - b.intensity);
}
