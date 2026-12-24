// Einschränkungen, Körperkarte, Alternativen, Programme, Routinen, Wochenplan, Inhaltsverwaltung.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISE_BY_ID, CATEGORIES } from '../js/data/exercises.js';
import { PROGRAMS } from '../js/data/programs.js';
import { KNOWLEDGE, MUSCLES } from '../js/data/knowledge.js';
import { defaultState, migrate, setLimits, pauseExercise, saveRoutine, deleteRoutine, setOverride, saveCustomExercise, deleteCustomExercise, recordSession } from '../js/core/state.js';
import { dayGate, allowedToday, exerciseAccess, limitReasons } from '../js/core/safety.js';
import { composeSession, swapItem } from '../js/core/composer.js';
import { alternativesFor } from '../js/core/alternatives.js';
import { REGIONS, saveEntry, entriesOn, gateAreas, compareDates, regionSeries } from '../js/core/bodymap.js';
import { allExercises, activeExercises, exerciseById } from '../js/core/catalog.js';
import { buildTimeline } from '../js/core/timeline.js';
import { weekOverview, minutesByWeek, mobilitySeries, recentExerciseIds } from '../js/core/progress.js';

const DAY = '2026-01-12'; // ein Montag
const compose = (state, extra = {}) => composeSession({ exercises: activeExercises(state), state, checkin: null, date: DAY, slot: 'tag', ...extra });
const ids = (s) => s.items.map((i) => i.id);

test('Bibliothek: mindestens 30 Übungen, jede der zehn Kategorien ist besetzt', () => {
  assert.ok(EXERCISES.length >= 30);
  for (const c of CATEGORIES) {
    assert.ok(EXERCISES.some((e) => e.category === c.id || e.also.includes(c.id)), `Kategorie ${c.name} ist leer`);
  }
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length, 'ids sind eindeutig');
});

test('Einschränkungen: keine Übungen im Liegen oder Stehen, wenn das hinterlegt ist', () => {
  let state = setLimits(defaultState(), { noLying: true, noStanding: true });
  for (let i = 0; i < 20; i++) {
    const s = composeSession({ exercises: EXERCISES, state, checkin: null, date: `2026-02-${String(i + 1).padStart(2, '0')}`, slot: 'tag', minutes: 10 });
    for (const id of ids(s)) assert.equal(EXERCISE_BY_ID[id].position, 'sitzen');
  }
  assert.ok(limitReasons(EXERCISE_BY_ID['atem-liegen'], state).length);
});

test('Einschränkungen: Arme gar nicht heben, Bereich auslassen, nur sehr sanft', () => {
  const state = setLimits(defaultState(), { arms: 'keine', avoidAreas: ['huefte'], maxIntensity: 1 });
  assert.equal(exerciseAccess(EXERCISE_BY_ID['arme-vor-heben'], state).allowed, false);
  assert.equal(exerciseAccess(EXERCISE_BY_ID['knie-fallen-liegen'], state).allowed, false);
  const s = compose(state, { minutes: 10 });
  for (const id of ids(s)) {
    const ex = EXERCISE_BY_ID[id];
    assert.equal(ex.armElevation, 'keine');
    assert.ok(!ex.areas.includes('huefte'));
    assert.ok(ex.intensity === 1);
  }
});

test('Ohne geänderte Einschränkungen passt jede Übung der Beweglichkeit', () => {
  const state = defaultState();
  for (const ex of EXERCISES.filter((e) => e.group !== 'kraft')) assert.deepEqual(limitReasons(ex, state), [], ex.id);
});

test('Körperkarte: Eintrag speichern, ersetzen, löschen', () => {
  let state = saveEntry(defaultState(), { date: DAY, region: 'leiste-l', intensity: 5, kind: 'ziehend' });
  state = saveEntry(state, { date: DAY, region: 'leiste-l', intensity: 3, kind: 'dumpf' });
  assert.deepEqual(entriesOn(state, DAY), [{ date: DAY, region: 'leiste-l', intensity: 3, kind: 'dumpf' }]);
  state = saveEntry(state, { date: DAY, region: 'leiste-l', intensity: 0 });
  assert.equal(entriesOn(state, DAY).length, 0);
  assert.equal(saveEntry(state, { date: DAY, region: 'gibt-es-nicht', intensity: 4 }), state);
});

test('Körperkarte: markierte Bereiche werden geschont, auch ohne Check-in', () => {
  let state = saveEntry(defaultState(), { date: DAY, region: 'leiste-l', intensity: 6, kind: 'ziehend' });
  state = saveEntry(state, { date: DAY, region: 'nacken', intensity: 2, kind: 'steif' });
  assert.deepEqual(gateAreas(state, DAY), { blocked: ['huefte'], gentle: ['nacken'], strongest: 6 });
  const gate = dayGate(state, null, DAY);
  assert.equal(gate.mode, 'sanft');
  const s = compose(state, { minutes: 10 });
  for (const id of ids(s)) {
    const ex = EXERCISE_BY_ID[id];
    assert.ok(!ex.areas.includes('huefte'), `${id} bewegt die Hüfte`);
    if (ex.areas.includes('nacken')) assert.equal(ex.intensity, 1);
  }
  // an einem anderen Tag gilt der Eintrag nicht
  assert.equal(dayGate(state, null, '2026-01-13').mode, 'normal');
});

test('Körperkarte: Verlauf und Vergleich zweier Tage', () => {
  let state = saveEntry(defaultState(), { date: '2026-01-05', region: 'ruecken-unten', intensity: 6 });
  state = saveEntry(state, { date: DAY, region: 'ruecken-unten', intensity: 3 });
  state = saveEntry(state, { date: DAY, region: 'nacken', intensity: 2 });
  const cmp = compareDates(state, '2026-01-05', DAY);
  assert.deepEqual(cmp.find((r) => r.region === 'ruecken-unten'), { region: 'ruecken-unten', a: 6, b: 3, diff: -3 });
  assert.deepEqual(cmp.find((r) => r.region === 'nacken'), { region: 'nacken', a: 0, b: 2, diff: 2 });
  const series = regionSeries(state, 'ruecken-unten', DAY, 10);
  assert.equal(series.length, 10);
  assert.equal(series[9].value, 3);
  assert.equal(series[2].value, 6);
  assert.equal(new Set(REGIONS.map((r) => r.id)).size, REGIONS.length);
});

test('Alternativen: gleiches Ziel, nie schwerer, nichts Pausiertes, nichts gegen die Einschränkungen', () => {
  const state = defaultState();
  const gate = dayGate(state, null, DAY);
  for (const ex of EXERCISES) {
    const alts = alternativesFor(ex, EXERCISES, state, gate);
    assert.ok(alts.length >= 1, `${ex.id} hat keine Alternative`);
    for (const a of alts) {
      assert.notEqual(a.exercise.id, ex.id);
      const calm = ['atmung', 'entspannung'].includes(a.exercise.category);
      assert.ok(calm || a.exercise.intensity <= ex.intensity, `${a.exercise.id} ist schwerer als ${ex.id}`);
    }
  }
  const ex = EXERCISE_BY_ID['nacken-neigen'];
  const first = alternativesFor(ex, EXERCISES, state, gate)[0].exercise;
  assert.equal(first.category, 'nacken');
  const paused = pauseExercise(state, first.id, DAY, 'schmerz');
  assert.ok(!alternativesFor(ex, EXERCISES, paused, gate).some((a) => a.exercise.id === first.id));
  const limited = setLimits(state, { noStanding: true, noLying: true });
  for (const e of EXERCISES) for (const a of alternativesFor(e, EXERCISES, limited, dayGate(limited, null, DAY))) assert.equal(a.exercise.position, 'sitzen');
  const hurt = saveEntry(state, { date: DAY, region: 'nacken', intensity: 6 });
  assert.ok(!alternativesFor(EXERCISE_BY_ID['schultern-kreisen'], EXERCISES, hurt, dayGate(hurt, null, DAY)).some((a) => a.exercise.areas.includes('nacken')));
});

test('Alltagsprogramme: jedes ergibt eine Einheit in der vorgesehenen Länge', () => {
  const state = defaultState();
  assert.equal(PROGRAMS.length, 7);
  for (const p of PROGRAMS) {
    const s = compose(state, { programId: p.id });
    assert.equal(s.kind, 'session', p.id);
    assert.equal(s.program.title, p.name);
    assert.ok(s.totalSec <= p.minutes * 60 + 20, `${p.id} ist zu lang`);
    assert.ok(EXERCISE_BY_ID[p.preview], `${p.id}: Vorschau fehlt`);
    if (p.positions) for (const id of ids(s)) assert.ok(p.positions.includes(EXERCISE_BY_ID[id].position));
    if (p.calm) for (const id of ids(s)) assert.ok(['atmung', 'entspannung'].includes(EXERCISE_BY_ID[id].category));
  }
  for (const minutes of [2, 5, 10]) {
    const s = compose(state, { minutes });
    assert.ok(s.totalSec <= minutes * 60 + 20 && s.totalSec >= minutes * 60 - 75, `${minutes} Minuten: ${s.totalSec} s`);
  }
});

test('Schulter schonend: feste Abfolge, die Arme bleiben unten', () => {
  const p = PROGRAMS.find((x) => x.id === 'schulter');
  const state = setLimits(defaultState(), { arms: 'keine' });
  assert.deepEqual(ids(compose(state, { programId: 'schulter' })), p.items);
  for (const id of p.items) assert.equal(EXERCISE_BY_ID[id].armElevation, 'keine', id);
});

test('Eigene Routine: feste Reihenfolge, Unpassendes fällt mit Begründung weg', () => {
  let state = saveRoutine(defaultState(), { name: 'Meine Runde', items: ['kopf-nicken', 'knie-fallen-liegen', 'atem-ruhe-sitz'] });
  const routine = state.routines[0];
  assert.deepEqual(ids(compose(state, { routine })), routine.items);
  state = setLimits(state, { noLying: true });
  const s = compose(state, { routine });
  assert.deepEqual(ids(s), ['kopf-nicken', 'atem-ruhe-sitz']);
  assert.ok(s.why.some((w) => w.includes('Routine')));
  assert.equal(saveRoutine(state, { name: '', items: ['kopf-nicken'] }), state, 'ohne Namen wird nichts gespeichert');
});

test('Übung tauschen: die Einheit behält ihre Länge im Blick', () => {
  const s = compose(defaultState());
  const other = EXERCISES.find((e) => !ids(s).includes(e.id));
  const t = swapItem(s, 0, other);
  assert.equal(t.items[0].id, other.id);
  assert.equal(t.totalSec, t.items.reduce((n, i) => n + i.seconds, 0));
  assert.equal(s.items[0].id === other.id, false, 'der alte Plan bleibt unverändert');
});

test('Inhaltsverwaltung: Texte ändern, deaktivieren, Wiederholungen ändern, eigene Übung anlegen', () => {
  let state = defaultState();
  assert.equal(allExercises(state).length, EXERCISES.length);
  state = setOverride(state, 'kopf-nicken', { name: 'Nicken, ganz sanft', status: 'deaktiviert', reps: 3 });
  const changed = exerciseById(state)['kopf-nicken'];
  assert.equal(changed.name, 'Nicken, ganz sanft');
  assert.equal(changed.animation.reps, 3);
  assert.equal(changed.durationSec, buildTimeline(changed).total, 'Dauer folgt den Wiederholungen');
  assert.ok(!activeExercises(state).some((e) => e.id === 'kopf-nicken'), 'deaktiviert erscheint nicht mehr');
  assert.equal(allowedToday(changed, state, dayGate(state, null, DAY)).allowed, false);
  for (let i = 0; i < 15; i++) assert.ok(!ids(composeSession({ exercises: activeExercises(state), state, checkin: null, date: `2026-03-${String(i + 1).padStart(2, '0')}`, slot: 'morgen', minutes: 10 })).includes('kopf-nicken'));

  state = saveCustomExercise(state, { id: 'eigen-test', template: 'schultern-kreisen', name: 'Mein Schulterkreis', category: 'mobilitaet', intensity: 1, steps: ['Kreise langsam.'] });
  const own = exerciseById(state)['eigen-test'];
  assert.equal(own.custom, true);
  assert.equal(own.category, 'mobilitaet');
  assert.equal(own.animation, EXERCISE_BY_ID['schultern-kreisen'].animation, 'die Bewegung kommt von der Vorlage');
  assert.deepEqual(own.steps, ['Kreise langsam.']);
  assert.equal(saveCustomExercise(state, { id: 'x', template: 'gibt-es-nicht', name: '' }), state);
  state = deleteCustomExercise(state, 'eigen-test');
  assert.equal(exerciseById(state)['eigen-test'], undefined);
  assert.equal(EXERCISE_BY_ID['kopf-nicken'].name, 'Sanft nicken', 'die eingebauten Daten bleiben unverändert');
});

test('Gespeicherte Daten aus Version 0.3 werden übernommen und ergänzt', () => {
  const old = { v: 1, onboarded: true, profile: { name: '' }, checkins: [{ date: DAY, pain: 2, moods: [], areas: [] }], sessions: [], favorites: ['kopf-nicken'], paused: {}, settings: { minutes: 3, voice: true } };
  const s = migrate(old);
  assert.equal(s.profile.model, 'mann');
  assert.deepEqual(s.limits, defaultState().limits);
  assert.deepEqual(s.bodymap, []);
  assert.deepEqual(s.content, { overrides: {}, custom: [], categories: [] });
  assert.equal(s.settings.minutes, 3);
  assert.equal(s.settings.voice, true);
  assert.deepEqual(s.favorites, ['kopf-nicken']);
  assert.equal(migrate({ limits: 'kaputt', bodymap: 5, weekPlan: [], content: null }).limits.arms, 'unter-schulter');
});

test('Fortschritt: Woche, Wochen im Vergleich, Beweglichkeit, zuletzt gemacht', () => {
  let state = defaultState();
  state = recordSession(state, { id: 'a', date: '2026-01-06', items: [{ id: 'kopf-nicken' }], seconds: 240, completed: true, tolerated: true, post: { mobility: 2 } });
  state = recordSession(state, { id: 'b', date: DAY, items: [{ id: 'kopf-drehen' }, { id: 'atem-ruhe-sitz' }], seconds: 300, completed: true, tolerated: true, post: { mobility: 4 } });
  state = recordSession(state, { id: 'c', date: DAY, items: [{ id: 'kopf-nicken' }], seconds: 60, completed: false, tolerated: true });
  const week = weekOverview(state, '2026-01-14');
  assert.equal(week.days.length, 7);
  assert.equal(week.days[0].key, DAY);
  assert.deepEqual([week.sessions, week.minutes, week.activeDays], [1, 5, 1]);
  assert.equal(week.days[2].today, true);
  assert.equal(week.days[3].future, true);
  const weeks = minutesByWeek(state, '2026-01-14', 4);
  assert.deepEqual(weeks.map((w) => w.minutes), [0, 0, 4, 5]);
  const mob = mobilitySeries(state, '2026-01-14', 10);
  assert.equal(mob.find((m) => m.key === DAY).value, 4);
  assert.deepEqual(recentExerciseIds(state, 3), ['kopf-nicken', 'atem-ruhe-sitz', 'kopf-drehen']);
});

test('Körperwissen: jede Übung hat Muskelgruppen, Gelenkbewegung und Ziel', () => {
  for (const ex of EXERCISES) {
    const k = KNOWLEDGE[ex.id];
    assert.ok(k, `${ex.id}: Körperwissen fehlt`);
    assert.ok(k.muscles.length >= 1 && k.joints && k.why, ex.id);
    for (const m of k.muscles) assert.ok(MUSCLES[m], `${ex.id}: Muskelgruppe ${m} gibt es nicht`);
  }
});

test('Sicherung mit leeren Einträgen: wird bereinigt statt die App abzubrechen', () => {
  const s = migrate({ checkins: [null, { date: '2026-01-12', pain: 1 }], sessions: [null, 5], favorites: [1, null, 'kopf-nicken'], routines: [null], content: { custom: [null, { id: 'x' }] }, weekPlan: { 0: { mode: 'frei' } } });
  assert.equal(s.checkins.length, 1); assert.deepEqual(s.sessions, []); assert.deepEqual(s.favorites, ['kopf-nicken']);
  assert.deepEqual(s.routines, []); assert.deepEqual(s.content.custom, [{ id: 'x' }]); assert.equal('weekPlan' in s, false);
});
