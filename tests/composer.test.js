// Zusammenstellung der Einheit und Fortschritt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISE_BY_ID } from '../js/data/exercises.js';
import { defaultState, pauseExercise, recordSession, saveCheckin } from '../js/core/state.js';
import { composeSession } from '../js/core/composer.js';
import { allowedToday } from '../js/core/safety.js';
import { stats, calendarMonth, painSeries, milestones, kindMessage } from '../js/core/progress.js';
import { TXT } from '../js/data/texts.js';
import { addDays } from '../js/core/dates.js';

const frei = () => defaultState();
const compose = (state, checkin = null, slot = 'tag', date = '2026-01-12') => composeSession({ exercises: EXERCISES, state, checkin, date, slot });
const DATES = Array.from({ length: 40 }, (_, i) => addDays('2026-01-01', i));

test('Ohne Check-in gibt es sofort eine Bewegungseinheit', () => {
  const s = compose(defaultState(), null, 'morgen');
  assert.equal(s.kind, 'session');
  assert.equal(s.program.id, 'morgen');
  assert.ok(s.items.some((i) => EXERCISE_BY_ID[i.id].areas.length > 0));
});

test('Starke Schmerzen: ehrliche Pause, nur die Atempause als Angebot', () => {
  const s = compose(frei(), { pain: 8, moods: ['ruecken'], areas: [] });
  assert.equal(s.kind, 'skip');
  assert.equal(s.message, TXT.auslassen);
  assert.ok(s.optional);
  for (const item of s.optional.items) assert.ok(['atmung', 'entspannung'].includes(EXERCISE_BY_ID[item.id].category));
});

test('Jede zusammengestellte Einheit enthält nur heute zulässige Übungen', () => {
  const variants = [
    [frei(), null],
    [frei(), { pain: 5, moods: ['ruecken'], areas: [] }],
    [frei(), { pain: 2, moods: ['leiste', 'schulter'], areas: [] }],
    [frei(), { pain: 0, moods: ['verspannt'], areas: [] }],
    [frei(), { pain: 1, moods: ['muede'], areas: [] }],
    [pauseExercise(frei(), 'nacken-neigen', '2026-01-01', 'abbruch'), null],
  ];
  for (const [state, checkin] of variants) for (const date of DATES) for (const slot of ['morgen', 'tag', 'abend']) {
    const s = compose(state, checkin, slot, date);
    if (s.kind !== 'session') continue;
    assert.ok(s.items.length > 0);
    for (const item of s.items) {
      const ok = allowedToday(EXERCISE_BY_ID[item.id], state, s.gate);
      assert.ok(ok.allowed, `${item.id} am ${date} (${slot}): ${ok.reasons.map((r) => r.text).join(' ')}`);
    }
  }
});

test('Dauer: die Einheit hält sich an die gewählten Minuten', () => {
  for (const minutes of [2, 3, 5, 7, 10]) {
    const state = { ...frei(), settings: { ...frei().settings, minutes } };
    for (const date of DATES) {
      const s = compose(state, null, 'tag', date);
      assert.equal(s.kind, 'session');
      assert.ok(s.totalSec <= minutes * 60 + 20, `${minutes} min: ${s.totalSec}s`);
      assert.ok(s.totalSec >= 50);
    }
  }
});

test('Die Einheit ist am selben Tag stabil und wechselt über die Tage', () => {
  const a = compose(frei(), null, 'tag', '2026-01-12');
  const b = compose(frei(), null, 'tag', '2026-01-12');
  assert.deepEqual(a.items, b.items);
  const seen = new Set(DATES.map((d) => compose(frei(), null, 'tag', d).items.map((i) => i.id).join('+')));
  assert.ok(seen.size > 3, 'über 40 Tage gibt es Abwechslung');
});

test('Pausierte Übungen werden nie automatisch wieder vorgeschlagen', () => {
  const state = pauseExercise(frei(), 'fuesse-wippen-sitz', '2026-01-01', 'schmerz');
  for (const date of DATES) for (const slot of ['morgen', 'tag', 'abend']) {
    const s = compose(state, null, slot, date);
    assert.ok(!s.items.some((i) => i.id === 'fuesse-wippen-sitz'));
  }
});

test('Fortschritt ändert nichts von allein: viele gut vertragene Einheiten verlängern oder verschärfen nichts', () => {
  let state = defaultState();
  for (let i = 0; i < 60; i++) {
    state = recordSession(state, { id: 's' + i, date: addDays('2025-10-01', i), items: [{ id: 'nacken-neigen', seconds: 64 }], seconds: 64, completed: true, tolerated: true });
  }
  assert.equal(state.settings.minutes, 5, 'die eingestellte Dauer bleibt, wie sie ist');
  for (const date of DATES) {
    const s = compose(state, null, 'tag', date);
    assert.ok(s.totalSec <= 5 * 60 + 20);
    assert.equal(s.gate.maxIntensity, 2, 'die Obergrenze der Intensität ändert sich nicht');
  }
});

test('Müde: nur Atmung und Entspannung', () => {
  const s = compose(frei(), { pain: 0, moods: ['muede'], areas: [] });
  assert.equal(s.program.id, 'entspannung');
  for (const item of s.items) assert.ok(['atmung', 'entspannung'].includes(EXERCISE_BY_ID[item.id].category));
});

test('Fortschritt: Zahlen, Kalender, Schmerzverlauf und Meilensteine', () => {
  let state = frei();
  state = recordSession(state, { id: 'a', date: '2026-01-05', items: [], seconds: 180, completed: true, tolerated: true });
  state = recordSession(state, { id: 'b', date: '2026-01-09', items: [], seconds: 120, completed: true, tolerated: true });
  state = recordSession(state, { id: 'c', date: '2026-01-10', items: [], seconds: 60, completed: false, tolerated: false });
  state = saveCheckin(state, { date: '2026-01-09', pain: 4, moods: ['ruecken'], areas: [] });
  state = saveCheckin(state, { date: '2026-01-09', pain: 3, moods: ['ruecken'], areas: [] });
  const st = stats(state, '2026-01-10');
  assert.equal(st.sessions, 2, 'abgebrochene Einheiten zählen nicht als absolviert');
  assert.equal(st.activeDays, 2);
  assert.equal(st.minutes, 5);
  assert.equal(st.last7Days, 2);
  assert.equal(state.checkins.length, 1, 'ein Check-in pro Tag');

  const cal = calendarMonth(state, 2026, 0, '2026-01-10');
  assert.equal(cal.filter(Boolean).length, 31);
  assert.equal(cal.findIndex(Boolean), 3, '1. Januar 2026 ist ein Donnerstag');
  assert.deepEqual(cal.filter((c) => c && c.done).map((c) => c.day), [5, 9]);

  const series = painSeries(state, '2026-01-10', 14);
  assert.equal(series.length, 14);
  assert.equal(series.find((p) => p.key === '2026-01-09').pain, 3);
  assert.equal(series.find((p) => p.key === '2026-01-08').pain, null);

  const ms = milestones(state, '2026-01-10');
  assert.equal(ms.find((m) => m.id === 'erste').reached, true);
  assert.equal(ms.find((m) => m.id === 'drei').reached, false);
});

test('Freundliche Rückmeldung nach einer Pause, nie ein Vorwurf', () => {
  let state = frei();
  state = recordSession(state, { id: 'a', date: '2026-01-01', items: [], seconds: 180, completed: true, tolerated: true });
  assert.equal(kindMessage(state, '2026-01-10'), TXT.wiederDa);
  const all = [kindMessage(state, '2026-01-10'), kindMessage(state, '2026-01-02'), kindMessage(frei(), '2026-01-02')].join(' ');
  assert.ok(!/verloren|verpasst|Serie|leider/i.test(all));
});
