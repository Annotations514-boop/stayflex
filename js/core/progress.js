// Fortschritt ohne Druck: Kalender, einfache Zahlen, Verlauf der Beschwerden, kleine Meilensteine.
// Bewusst keine Serien ("Streaks") und nichts, was bei ausgelassenen Tagen bestraft.

import { addDays, dayKey, keyToDate, daysBetween } from './dates.js';
import { TXT } from '../data/texts.js';

export function completedSessions(state) {
  return state.sessions.filter((s) => s.completed);
}

export function stats(state, today) {
  const done = completedSessions(state);
  const days = new Set(done.map((s) => s.date));
  const weekStart = addDays(today, -6);
  const seconds = done.reduce((sum, s) => sum + (s.seconds || 0), 0);
  return {
    sessions: done.length,
    activeDays: days.size,
    minutes: Math.round(seconds / 60),
    last7Days: [...days].filter((d) => d >= weekStart && d <= today).length,
    checkins: state.checkins.length,
  };
}

/** Tage eines Monats für den Kalender. month: 0 bis 11. */
export function calendarMonth(state, year, month, today) {
  const doneDays = new Set(completedSessions(state).map((s) => s.date));
  const checkinDays = new Set(state.checkins.map((c) => c.date));
  const first = new Date(year, month, 1, 12);
  const offset = (first.getDay() + 6) % 7; // Montag = 0
  const count = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= count; d++) {
    const key = dayKey(new Date(year, month, d, 12));
    cells.push({ day: d, key, done: doneDays.has(key), checkin: checkinDays.has(key), today: key === today, future: key > today });
  }
  return cells;
}

/** Schmerzangaben der letzten n Tage aus den Check-ins. Tage ohne Angabe bleiben null. */
export function painSeries(state, today, n = 14) {
  const byDay = new Map(state.checkins.map((c) => [c.date, c]));
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const key = addDays(today, -i);
    const c = byDay.get(key);
    out.push({ key, pain: c ? Number(c.pain) : null });
  }
  return out;
}

/** Wie oft welcher Bereich in den letzten n Tagen als schmerzhaft genannt wurde. */
export function areaCounts(state, today, n = 30) {
  const from = addDays(today, -(n - 1));
  const counts = { ruecken: 0, huefte: 0, schultern: 0 };
  for (const c of state.checkins) {
    if (c.date < from || c.date > today) continue;
    const set = new Set(c.areas || []);
    for (const m of c.moods || []) {
      if (m === 'ruecken') set.add('ruecken');
      if (m === 'leiste') set.add('huefte');
      if (m === 'schulter') set.add('schultern');
    }
    for (const a of set) if (a in counts) counts[a]++;
  }
  return counts;
}

const MILESTONES = [
  { id: 'erste', title: 'Der erste Schritt', text: 'Du hast deine erste Einheit gemacht.', test: (s) => s.sessions >= 1 },
  { id: 'drei', title: 'Dreimal Zeit für dich', text: 'Drei Einheiten liegen hinter dir.', test: (s) => s.sessions >= 3 },
  { id: 'zehn', title: 'Zehn kleine Pausen', text: 'Zehn Einheiten. Jede davon war eine gute Entscheidung.', test: (s) => s.sessions >= 10 },
  { id: 'fuenf-tage', title: 'An fünf Tagen bewegt', text: 'An fünf verschiedenen Tagen hast du dir Zeit genommen.', test: (s) => s.activeDays >= 5 },
  { id: 'halbe-stunde', title: 'Eine halbe Stunde, in kleinen Stücken', text: 'Zusammen sind es schon 30 Minuten.', test: (s) => s.minutes >= 30 },
  { id: 'tagebuch', title: 'Gut beobachtet', text: 'Du hast siebenmal notiert, wie es dir geht.', test: (s) => s.checkins >= 7 },
];

export function milestones(state, today) {
  const s = stats(state, today);
  return MILESTONES.map((m) => ({ id: m.id, title: m.title, text: m.text, reached: m.test(s), seen: state.seenMilestones.includes(m.id) }));
}

/** Freundlicher Satz nach einer Einheit. Nie ein Vorwurf. */
export function kindMessage(state, today) {
  const done = completedSessions(state).filter((s) => s.date < today);
  if (!done.length) return 'Schön, dass du dir heute Zeit für dich genommen hast.';
  const last = done[done.length - 1].date;
  if (daysBetween(last, today) >= 2) return TXT.wiederDa;
  return 'Schön, dass du dir heute Zeit für dich genommen hast.';
}

export function sessionsOn(state, key) {
  return state.sessions.filter((s) => s.date === key);
}

export { keyToDate };

// ---- Woche, Monat, Verlauf

const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/** Die laufende Woche von Montag bis Sonntag. */
export function weekOverview(state, today) {
  const offset = (keyToDate(today).getDay() + 6) % 7;
  const monday = addDays(today, -offset);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const key = addDays(monday, i);
    const done = state.sessions.filter((s) => s.completed && s.date === key);
    days.push({ key, label: WD[i], sessions: done.length, minutes: Math.round(done.reduce((m, s) => m + (s.seconds || 0), 0) / 60), today: key === today, future: key > today });
  }
  return { days, sessions: days.reduce((n, d) => n + d.sessions, 0), minutes: days.reduce((n, d) => n + d.minutes, 0), activeDays: days.filter((d) => d.sessions).length };
}

/** Zahlen für einen Zeitraum (beide Tage eingeschlossen). */
export function periodSummary(state, from, to) {
  const done = completedSessions(state).filter((s) => s.date >= from && s.date <= to);
  return {
    sessions: done.length,
    minutes: Math.round(done.reduce((m, s) => m + (s.seconds || 0), 0) / 60),
    activeDays: new Set(done.map((s) => s.date)).size,
  };
}

/** Minuten und Einheiten je Woche, die letzten n Wochen (älteste zuerst). */
export function minutesByWeek(state, today, n = 8) {
  const offset = (keyToDate(today).getDay() + 6) % 7;
  const monday = addDays(today, -offset);
  const out = [];
  for (let w = n - 1; w >= 0; w--) {
    const from = addDays(monday, -7 * w), to = addDays(from, 6);
    out.push({ from, to, ...periodSummary(state, from, to) });
  }
  return out;
}

/** Selbst eingeschätzte Beweglichkeit (1 bis 5) der letzten n Tage, Mittel je Tag. */
export function mobilitySeries(state, today, n = 30) {
  const by = new Map();
  for (const s of state.sessions) {
    const v = Number(s.post?.mobility);
    if (!v) continue;
    const a = by.get(s.date) || [];
    a.push(v); by.set(s.date, a);
  }
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const key = addDays(today, -i);
    const a = by.get(key);
    out.push({ key, value: a ? a.reduce((x, y) => x + y, 0) / a.length : null });
  }
  return out;
}

/** Zuletzt gemachte Übungen, jede nur einmal, neueste zuerst. */
export function recentExerciseIds(state, n = 8) {
  const out = [];
  for (let i = state.sessions.length - 1; i >= 0 && out.length < n; i--) {
    for (const it of [...state.sessions[i].items].reverse()) if (!out.includes(it.id) && out.length < n) out.push(it.id);
  }
  return out;
}

/** Trainingshistorie, neueste zuerst. */
export function history(state, n = 40) {
  return [...state.sessions].reverse().slice(0, n);
}
