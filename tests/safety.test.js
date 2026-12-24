// Regeln der Auswahl: Pausen, Tagesform, Rückmeldung nach der Einheit. Es gibt keine Sperre nach ärztlicher Freigabe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISE_BY_ID } from '../js/data/exercises.js';
import { defaultState, pauseExercise, resumeExercise, migrate, recordSession } from '../js/core/state.js';
import { exerciseAccess, dayGate, allowedToday, evaluatePost, effectiveMinutes } from '../js/core/safety.js';

const calm = (e) => e.category === 'atmung' || e.category === 'entspannung';

// Diese Regeln betreffen die Übungen für Beweglichkeit und Entspannung. Kraft & Stabilität hat eigene Tests (tests/kraft.test.js).
const MOBIL = EXERCISES.filter((e) => e.group !== 'kraft');

test('Ohne weitere Angaben sind alle Übungen offen', () => {
  const state = defaultState();
  for (const e of MOBIL) assert.equal(exerciseAccess(e, state).allowed, true, e.id);
  const gate = dayGate(state, null);
  assert.equal(gate.mode, 'normal');
  for (const e of MOBIL) assert.equal(allowedToday(e, state, gate).allowed, true, e.id);
});

test('Keine Übung der Datenbank verlangt Arme über Schulterhöhe', () => {
  for (const e of MOBIL) assert.notEqual(e.armElevation, 'ueber-schulter', e.id);
});

test('Übungen ohne bewegte Bereiche sind ruhig und sehr sanft', () => {
  const still = MOBIL.filter((x) => x.areas.length === 0);
  assert.deepEqual(still.map((e) => e.id).sort(), ['atem-lang-aus', 'atem-liegen', 'atem-ruhe-sitz', 'koerperreise-sitz']);
  for (const e of still) {
    assert.ok(calm(e));
    assert.equal(e.intensity, 1);
  }
});

test('Pausierte Übung bleibt gesperrt, bis sie von Hand wieder freigegeben wird', () => {
  let state = pauseExercise(defaultState(), 'nacken-neigen', '2026-01-10', 'abbruch');
  const a = exerciseAccess(EXERCISE_BY_ID['nacken-neigen'], state);
  assert.equal(a.allowed, false);
  assert.equal(a.reasons[0].code, 'pausiert');
  assert.equal(MOBIL.filter((e) => !exerciseAccess(e, state).allowed).length, 1);
  state = resumeExercise(state, 'nacken-neigen');
  assert.equal(exerciseAccess(EXERCISE_BY_ID['nacken-neigen'], state).allowed, true);
});

test('Tagesform: starke Schmerzen bedeuten Ruhe, nur Ruhiges bleibt möglich', () => {
  const state = defaultState();
  const gate = dayGate(state, { pain: 7, moods: ['ruecken'], areas: [] });
  assert.equal(gate.mode, 'ruhe');
  for (const e of MOBIL) assert.equal(allowedToday(e, state, gate).allowed, calm(e), e.id);
});

test('Tagesform: mittlere Schmerzen bedeuten sehr sanft und ohne die schmerzenden Bereiche', () => {
  const state = defaultState();
  const gate = dayGate(state, { pain: 5, moods: ['ruecken'], areas: [] });
  assert.equal(gate.mode, 'sanft');
  assert.equal(gate.maxIntensity, 1);
  assert.deepEqual(gate.blockedAreas, ['ruecken']);
  assert.equal(allowedToday(EXERCISE_BY_ID['becken-kippen-sitz'], state, gate).allowed, false);
  assert.equal(allowedToday(EXERCISE_BY_ID['arme-vor-heben'], state, gate).allowed, false, 'Intensität 2 ist heute zu viel');
  assert.equal(allowedToday(EXERCISE_BY_ID['fuesse-wippen-sitz'], state, gate).allowed, true);
});

test('Tagesform: leichte Beschwerden in der Leiste lassen an der Hüfte nur sehr sanfte Übungen zu', () => {
  const state = defaultState();
  const gate = dayGate(state, { pain: 2, moods: ['leiste'], areas: [] });
  assert.deepEqual(gate.blockedAreas, []);
  assert.deepEqual(gate.gentleAreas, ['huefte']);
  assert.equal(allowedToday(EXERCISE_BY_ID['ferse-schieben-liegen'], state, gate).allowed, true, 'Intensität 1 erlaubt');
  assert.equal(allowedToday(EXERCISE_BY_ID['knie-heben-sitz'], state, gate).allowed, false, 'Intensität 2 nicht');
  assert.equal(allowedToday(EXERCISE_BY_ID['arme-vor-heben'], state, gate).allowed, true, 'andere Bereiche bleiben frei');
});

test('Tagesform: müde oder nur entspannen bedeutet nur Atmung und Entspannung', () => {
  const state = defaultState();
  for (const mood of ['muede', 'entspannen']) {
    const gate = dayGate(state, { pain: 0, moods: [mood], areas: [] });
    assert.equal(gate.mode, 'entspannung');
    const ok = MOBIL.filter((e) => allowedToday(e, state, gate).allowed);
    assert.ok(ok.length > 0);
    assert.ok(ok.every(calm));
  }
});

test('Rückmeldung: mehr Schmerz, schlechter, neue Beschwerden oder Abbruch gelten als nicht vertragen', () => {
  assert.equal(evaluatePost({ pain: 2 }, { pain: 2, change: 'gleich', newComplaints: false }).tolerated, true);
  assert.equal(evaluatePost({ pain: 2 }, { pain: 1, change: 'besser', newComplaints: false }).tolerated, true);
  assert.equal(evaluatePost({ pain: 2 }, { pain: 3, change: 'gleich', newComplaints: false }).tolerated, false);
  assert.equal(evaluatePost({ pain: 2 }, { pain: 2, change: 'schlechter', newComplaints: false }).tolerated, false);
  assert.equal(evaluatePost({ pain: 2 }, { pain: 2, change: 'gleich', newComplaints: true }).tolerated, false);
  assert.equal(evaluatePost({ pain: 2 }, { pain: 2, change: 'gleich', newComplaints: false }, true).tolerated, false);
});

test('Nach einer nicht vertragenen Einheit: Schonmodus mit Intensität 1 und höchstens 3 Minuten', () => {
  let state = defaultState();
  state = { ...state, settings: { ...state.settings, minutes: 10 } };
  assert.equal(effectiveMinutes(state, dayGate(state, null)), 10);
  state = recordSession(state, { id: 's1', date: '2026-01-10', items: [{ id: 'nacken-neigen', seconds: 64 }], completed: true, tolerated: false, seconds: 64 });
  const gate = dayGate(state, null);
  assert.equal(gate.schon, true);
  assert.equal(gate.maxIntensity, 1);
  assert.equal(effectiveMinutes(state, gate), 3);
});

test('Gespeicherte Daten: kaputte Daten führen in den Grundzustand, alte Freigaben und Warnsignale werden verworfen', () => {
  assert.equal(migrate(null).onboarded, false);
  assert.equal(migrate('kaputt').onboarded, false);
  const s = migrate({ onboarded: true, clearance: { state: 'ausstehend' }, redFlag: { ids: ['fieber'] }, sessions: 'x', paused: { 'nacken-neigen': { date: '2026-01-01' } } });
  assert.equal(s.onboarded, true);
  assert.equal('clearance' in s, false);
  assert.equal('redFlag' in s, false);
  assert.deepEqual(s.sessions, []);
  assert.equal(MOBIL.filter((e) => exerciseAccess(e, s).allowed).length, MOBIL.length - 1, 'alles offen außer der pausierten Übung');
});
