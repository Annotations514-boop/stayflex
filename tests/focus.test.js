// Auswahl nach Körperbereich (Lockerung, Stärkung) und eigene Einheiten (Walkingpad).
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISE_BY_ID } from '../js/data/exercises.js';
import { KRAFT_FAMILIES } from '../js/data/kraft.js';
import { FOCUS_AREAS, FOCUS_KINDS } from '../js/data/focus.js';
import { focusLists, focusOverview, familyChoice, kindsShown } from '../js/core/focus.js';
import { defaultState, setLimits, setKraftLevel, migrate, recordSession, lastSession, addOwnSession, removeOwnSession, ownNames, ownMinutes } from '../js/core/state.js';
import { limitReasons, dayGate, STRESS_AREAS } from '../js/core/safety.js';
import { activeExercises } from '../js/core/catalog.js';
import { stats, weekOverview, periodSummary, history, recentExerciseIds } from '../js/core/progress.js';
import { composeSession } from '../js/core/composer.js';
import { buildReport } from '../js/core/report.js';
import { walkingMet, walkingEnergy, restingKcalPerDay, parseSpeed, bodyComplete, WALK_MET } from '../js/core/energy.js';
import { setBody, cleanBody } from '../js/core/state.js';

const DAY = '2026-12-23';
const FAM = new Map(KRAFT_FAMILIES.map((f) => [f.id, f]));
const ctx = (state) => ({ offered: activeExercises(state).filter((e) => !limitReasons(e, state).length), active: activeExercises(state), levels: state.kraft.level });
const open = (extra = {}) => setLimits(defaultState(), { arms: 'frei', sens: Object.fromEntries(STRESS_AREAS.map(([a]) => [a, 'belastbar'])), ...extra });

test('Körperbereiche: sechs Bereiche, jeder mit Lockerung und Stärkung, jede id gibt es', () => {
  assert.deepEqual(FOCUS_AREAS.map((a) => a.name), ['Nacken', 'Schultern', 'Arme', 'Rücken', 'Hüfte und Leiste', 'Knie und Beine']);
  assert.deepEqual(FOCUS_KINDS.map(([id]) => id), ['beides', 'lockern', 'staerken']);
  for (const a of FOCUS_AREAS) {
    assert.ok(a.text.length > 20, a.id);
    assert.ok(a.lockern.length >= 4, `${a.id}: zu wenig Lockerung`);
    assert.ok(a.staerken.length >= 2, `${a.id}: zu wenig Stärkung`);
    const all = [...a.lockern, ...a.staerken];
    assert.equal(new Set(all).size, all.length, `${a.id}: ein Eintrag steht doppelt`);
    for (const id of all) assert.ok(FAM.has(id) || EXERCISE_BY_ID[id], `${a.id}: ${id} gibt es nicht`);
    for (const id of all) if (!FAM.has(id)) assert.notEqual(EXERCISE_BY_ID[id].group, 'kraft', `${id}: Kraftübungen stehen als Familie in der Liste, nicht als einzelne Stufe`);
  }
});

test('Körperbereiche: jede Übung mit Körperbereich und jede Kraft-Familie ist zugeordnet', () => {
  const used = new Set(FOCUS_AREAS.flatMap((a) => [...a.lockern, ...a.staerken]));
  for (const f of KRAFT_FAMILIES) assert.ok(used.has(f.id), `Kraft-Familie ${f.id} fehlt in allen Bereichen`);
  for (const e of activeExercises(defaultState())) {
    if (e.group === 'kraft' || !e.areas.length) continue;   // Atmung und reine Entspannung gehören zu keinem Bereich
    assert.ok(used.has(e.id), `${e.id} fehlt in allen Bereichen`);
  }
});

test('Körperbereiche: was gelockert oder gekräftigt wird, bewegt oder belastet auch den passenden Bereich', () => {
  // Arme haben in den Sicherheitsregeln keinen eigenen Bereich, sie laufen über die Schultern.
  const SAFE = { nacken: ['nacken', 'schultern'], schultern: ['schultern'], arme: ['schultern'], ruecken: ['ruecken'], huefte: ['huefte'], beine: ['beine', 'huefte'] };
  // Kräftigung, die einen Bereich stützt, ohne ihn selbst zu bewegen (Haltung und Schulterblätter für den Nacken, Haltung für die Schultern).
  const INDIRECT = new Set(['nacken:haltung', 'nacken:rudern', 'schultern:haltung']);
  for (const a of FOCUS_AREAS) {
    for (const id of [...a.lockern, ...a.staerken]) {
      if (INDIRECT.has(`${a.id}:${id}`)) continue;
      const exs = FAM.has(id) ? FAM.get(id).levels.map((x) => EXERCISE_BY_ID[x]) : [EXERCISE_BY_ID[id]];
      assert.ok(exs.some((e) => e.areas.some((x) => SAFE[a.id].includes(x))), `${a.id}: ${id} hat diesen Bereich nicht in seinen Körperbereichen`);
    }
  }
});

test('Körperbereiche: gelistet wird nur, was die App anbietet; der Rest wird gezählt', () => {
  const state = defaultState();   // Voreinstellung: überall "vorsichtig", Arme unter Schulterhöhe
  const c = ctx(state);
  const ok = new Set(c.offered.map((e) => e.id));
  for (const a of FOCUS_AREAS) {
    const l = focusLists(a.id, c);
    for (const kind of ['lockern', 'staerken']) {
      for (const e of l[kind]) {
        const ex = e.type === 'familie' ? e.open : e.ex;
        assert.ok(ok.has(ex.id), `${a.id}: ${ex.id} wird gelistet, passt aber nicht zu den Einschränkungen`);
        if (e.type === 'familie') for (const x of e.offered.values()) assert.ok(ok.has(x.id));
      }
      assert.equal(l[kind].length + l.hidden[kind], a[kind].length, `${a.id}/${kind}: gelistet und ausgeblendet ergeben nicht alle Einträge`);
    }
  }
  // Beweglichkeit im Vierfüßler geht über Schulterhöhe: mit der Voreinstellung ausgeblendet, mit freien Armen da.
  assert.ok(!focusLists('huefte', c).lockern.some((e) => e.id === 'vierfuessler'));
  assert.equal(focusLists('huefte', c).hidden.lockern, 1);
  assert.ok(focusLists('huefte', ctx(open())).lockern.some((e) => e.id === 'vierfuessler'));
});

test('Körperbereiche: Beschwerden im Rücken nehmen die Rückenkräftigung heraus, die Lockerung bleibt nach ihren eigenen Regeln', () => {
  const state = setLimits(defaultState(), { sens: { ruecken: 'beschwerden' } });
  const l = focusLists('ruecken', ctx(state));
  assert.equal(l.staerken.length, 0, 'bei Beschwerden im Rücken darf keine Rückenkräftigung angeboten werden');
  assert.equal(l.hidden.staerken, FOCUS_AREAS.find((a) => a.id === 'ruecken').staerken.length);
  assert.ok(l.lockern.length >= 5, 'die sanften Bewegungen aus der Bibliothek hängen nicht an der Belastbarkeit für Kraft');
  const avoid = focusLists('ruecken', ctx(setLimits(defaultState(), { avoidAreas: ['ruecken'] })));
  assert.equal(avoid.lockern.length + avoid.staerken.length, 0, '"Bereich auslassen" gilt auch hier');
});

test('Körperbereiche: eine Kraft-Familie öffnet in der gewählten Stufe, sonst leichter', () => {
  let state = open();
  const fam = FAM.get('kniebeuge');
  assert.equal(familyChoice(ctx(state).offered, fam, 1).open.id, 'kniebeuge-1');
  state = setKraftLevel(state, 'kniebeuge', 3);
  assert.equal(focusLists('beine', ctx(state)).staerken.find((e) => e.id === 'kniebeuge').open.id, 'kniebeuge-3');
  // Voreinstellung: Stufe 3 passt nicht, es öffnet die nächstleichtere.
  const careful = setKraftLevel(defaultState(), 'kniebeuge', 3);
  assert.equal(focusLists('beine', ctx(careful)).staerken.find((e) => e.id === 'kniebeuge').open.id, 'kniebeuge-2');
  assert.equal(focusLists('gibt-es-nicht', ctx(state)), null);
});

test('Körperbereiche: Umschalter und Übersicht', () => {
  assert.deepEqual(kindsShown('beides'), ['lockern', 'staerken']);
  assert.deepEqual(kindsShown('lockern'), ['lockern']);
  assert.deepEqual(kindsShown('staerken'), ['staerken']);
  const over = focusOverview(ctx(defaultState()));
  assert.equal(over.length, 6);
  for (const o of over) assert.ok(o.lockern >= 3 && o.staerken >= 2, `${o.area.id}: ${o.lockern}/${o.staerken}`);
});

// ---------------------------------------------------------------- Eigene Einheit

test('Eigene Einheit: wird eingetragen, zählt im Verlauf und merkt sich Name und Dauer', () => {
  let s = addOwnSession(defaultState(), { name: '  Walkingpad  ', minutes: 30, date: DAY, time: '2026-12-23T08:00:00.000Z' });
  assert.equal(s.sessions.length, 1);
  const e = s.sessions[0];
  assert.deepEqual([e.own, e.program, e.seconds, e.completed, e.items.length, e.date], [true, 'Walkingpad', 1800, true, 0, DAY]);
  assert.deepEqual(s.own, { name: 'Walkingpad', minutes: 30, speed: null });
  assert.deepEqual([e.speed, e.kcal, e.kcalExtra], [null, null, null], 'ohne Tempo wird nichts geschätzt');
  assert.deepEqual([stats(s, DAY).sessions, stats(s, DAY).minutes, stats(s, DAY).activeDays], [1, 30, 1]);
  assert.equal(weekOverview(s, DAY).minutes, 30);
  assert.equal(periodSummary(s, DAY, DAY).minutes, 30);
  assert.equal(history(s)[0].program, 'Walkingpad');
  assert.deepEqual(recentExerciseIds(s), [], 'eine eigene Einheit enthält keine Übungen der App');
});

test('Eigene Einheit: Grenzen für Name und Dauer, nachgetragene Tage bleiben in der Reihenfolge', () => {
  assert.equal(addOwnSession(defaultState(), { name: '   ', minutes: 20, date: DAY }).sessions.length, 0, 'ohne Namen wird nichts gespeichert');
  assert.equal(ownMinutes(0), 1); assert.equal(ownMinutes(999), 240); assert.equal(ownMinutes('abc'), 1); assert.equal(ownMinutes(12.4), 12);
  let s = addOwnSession(defaultState(), { name: 'x'.repeat(80), minutes: 9999, date: DAY });
  assert.equal(s.sessions[0].program.length, 30);
  assert.equal(s.sessions[0].seconds, 240 * 60);
  s = addOwnSession(s, { name: 'Spaziergang', minutes: 15, date: '2026-12-22' });
  s = addOwnSession(s, { name: 'Walkingpad', minutes: 10, date: '2026-12-23' });
  assert.deepEqual(s.sessions.map((x) => x.date), ['2026-12-22', '2026-12-23', '2026-12-23']);
  assert.deepEqual(ownNames(s), ['Walkingpad', 'x'.repeat(30), 'Spaziergang'], 'die neuesten Namen zuerst, jeder einmal');
});

test('Eigene Einheit: entfernen geht nur bei eigenen Einheiten', () => {
  let s = recordSession(defaultState(), { id: 'e1', date: DAY, program: 'Einheit', items: [{ id: 'kopf-nicken', seconds: 60 }], seconds: 60, completed: true, tolerated: true });
  s = addOwnSession(s, { id: 'o1', name: 'Walkingpad', minutes: 20, date: DAY });
  assert.equal(removeOwnSession(s, 'e1').sessions.length, 2, 'eine Einheit aus der App darf so nicht verschwinden');
  const r = removeOwnSession(s, 'o1');
  assert.deepEqual(r.sessions.map((x) => x.id), ['e1']);
});

test('Eigene Einheit: ändert nichts an der Schonung nach einer Einheit, die nicht gutgetan hat', () => {
  let s = recordSession(defaultState(), { id: 'e1', date: '2026-12-22', program: 'Einheit', items: [{ id: 'kopf-nicken', seconds: 60 }], seconds: 60, completed: true, tolerated: false });
  assert.equal(dayGate(s, null, DAY).schon, true);
  s = addOwnSession(s, { name: 'Walkingpad', minutes: 20, date: DAY });
  assert.equal(lastSession(s).id, 'e1', 'die eigene Einheit darf die letzte Rückmeldung nicht überdecken');
  assert.equal(dayGate(s, null, DAY).schon, true, 'die Schonung bleibt, bis eine Einheit aus der App gut vertragen wurde');
  assert.equal(lastSession(addOwnSession(defaultState(), { name: 'Walkingpad', minutes: 20, date: DAY })), null);
});

test('Eigene Einheit: alte Daten, Auswahl des Tages und Bericht kommen damit zurecht', () => {
  assert.deepEqual(migrate({ onboarded: true }).own, { name: 'Walkingpad', minutes: 20, speed: null });
  assert.deepEqual(migrate({ own: { name: '', minutes: 'x', speed: 99 } }).own, { name: 'Walkingpad', minutes: 1, speed: null });
  assert.deepEqual(migrate({ own: { name: 'Rad', minutes: 45, speed: 4.5 } }).own, { name: 'Rad', minutes: 45, speed: 4.5 });
  assert.deepEqual(migrate({ onboarded: true }).body, { height: null, weight: null, age: null, sex: null });
  const s = addOwnSession({ ...defaultState(), onboarded: true }, { name: 'Walkingpad', minutes: 25, date: DAY });
  const plan = composeSession({ exercises: EXERCISES.filter((e) => !limitReasons(e, s).length), state: s, checkin: null, date: DAY, slot: 'morgen', programId: null, routine: null, minutes: 5 });
  assert.equal(plan.kind, 'session');
  const text = JSON.stringify(buildReport(s, DAY));
  assert.ok(text.includes('Walkingpad') && text.includes('25 Min.') && text.includes('eigene Einheit'), 'die eigene Einheit fehlt in der Übersicht');
});

// ---------------------------------------------------------------- Kalorienschätzung

const MANN = { height: 178, weight: 80, age: 45, sex: 'mann' };
const FRAU = { height: 165, weight: 62, age: 60, sex: 'frau' };

test('Kalorien: MET-Werte fürs Gehen folgen dem Compendium 2024 und steigen mit dem Tempo', () => {
  // Bereichsmitten: unter 2 mph 2,3 · 2,5 mph 3,0 · 2,8 bis 3,4 mph 3,8 · 3,5 bis 3,9 mph 4,8 · 4,0 bis 4,4 mph 5,5
  assert.equal(walkingMet(1), 2.3);
  assert.equal(walkingMet(4.0), 3.0);
  assert.equal(walkingMet(5.0), 3.8);
  assert.equal(walkingMet(6.0), 4.8);
  assert.ok(Math.abs(walkingMet(6.8) - 5.5) < 1e-9);
  assert.ok(Math.abs(walkingMet(4.5) - 3.4) < 1e-9, 'zwischen zwei Bereichen wird gerade verbunden');
  let last = 0;
  for (let v = 1; v <= 8.001; v += 0.1) { const m = walkingMet(v); assert.ok(m >= last - 1e-9 && m >= 2.3 && m <= 8.5, `Tempo ${v.toFixed(1)}: ${m}`); last = m; }
  assert.deepEqual(WALK_MET.map((x) => x[1]), [2.3, 2.8, 3.0, 3.8, 4.8, 5.5, 7.0, 8.5]);
});

test('Kalorien: Verbrauch = MET × 3,5 × Gewicht ÷ 200 je Minute, Ruheverbrauch nach Harris-Benedict', () => {
  // 80 kg, 4 km/h (3,0 MET), 30 Minuten: 3 × 3,5 × 80 ÷ 200 × 30 = 126 kcal, gerundet 125
  const e = walkingEnergy({ kmh: 4, minutes: 30, body: MANN });
  assert.deepEqual(e, { total: 125, extra: 90, met: 3 });
  assert.ok(Math.abs(restingKcalPerDay(MANN) - (66.473 + 5.0033 * 178 + 13.7516 * 80 - 6.755 * 45)) < 1e-9);
  assert.ok(Math.abs(restingKcalPerDay(FRAU) - (655.0955 + 1.8496 * 165 + 9.5634 * 62 - 4.6756 * 60)) < 1e-9);
  // doppelte Dauer, doppelter Verbrauch (bis auf die Rundung auf 5 kcal); mehr Gewicht und mehr Tempo, mehr Verbrauch
  assert.ok(Math.abs(walkingEnergy({ kmh: 4, minutes: 60, body: MANN }).total - 252) <= 2.5);
  assert.ok(walkingEnergy({ kmh: 4, minutes: 30, body: { ...MANN, weight: 100 } }).total > e.total);
  assert.ok(walkingEnergy({ kmh: 6, minutes: 30, body: MANN }).total > e.total);
  const f = walkingEnergy({ kmh: '4,5', minutes: 30, body: FRAU });
  assert.ok(f.total === 110 && f.extra > 0 && f.extra < f.total, JSON.stringify(f));
  // Alter, Größe und Geschlecht ändern nur den Ruheanteil, nicht den Verbrauch insgesamt.
  const old = walkingEnergy({ kmh: 4, minutes: 30, body: { ...MANN, age: 75 } });
  assert.equal(old.total, e.total);
  assert.ok(old.extra >= e.extra);
  for (const k of ['total', 'extra']) assert.equal(e[k] % 5, 0, 'auf 5 kcal gerundet');
});

test('Kalorien: ohne Tempo, ohne Dauer oder ohne vollständige Angaben gibt es keine Zahl', () => {
  assert.equal(walkingEnergy({ kmh: null, minutes: 30, body: MANN }), null);
  assert.equal(walkingEnergy({ kmh: 4, minutes: 0, body: MANN }), null);
  assert.equal(walkingEnergy({ kmh: 4, minutes: 30, body: { ...MANN, age: null } }), null);
  assert.equal(walkingEnergy({ kmh: 4, minutes: 30, body: { ...MANN, sex: null } }), null);
  assert.equal(walkingEnergy({ kmh: 12, minutes: 30, body: MANN }), null, 'über 8 km/h ist es kein Gehen mehr');
  assert.deepEqual([parseSpeed('4,5'), parseSpeed(' 3 '), parseSpeed(4.26), parseSpeed('0,5'), parseSpeed('8,1'), parseSpeed('x'), parseSpeed('')], [4.5, 3, 4.3, null, null, null, null]);
  assert.equal(bodyComplete(MANN), true);
  assert.equal(bodyComplete({ ...MANN, age: 12 }), false, 'die Schätzung gilt für Erwachsene');
  assert.equal(bodyComplete({ ...MANN, weight: 500 }), false);
  assert.equal(bodyComplete(null), false);
});

test('Kalorien: Körperangaben werden geprüft gespeichert, die eigene Einheit trägt Tempo und Schätzung', () => {
  assert.deepEqual(cleanBody({ height: '172', weight: '74,5', age: '52.4', sex: 'frau' }), { height: 172, weight: 74.5, age: 52, sex: 'frau' });
  assert.deepEqual(cleanBody({ height: 20, weight: 'abc', age: 200, sex: 'x' }), { height: null, weight: null, age: null, sex: null });
  let s = setBody(defaultState(), MANN);
  assert.deepEqual(s.body, MANN);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).body, MANN);
  s = addOwnSession(s, { name: 'Walkingpad', minutes: 30, date: DAY, speed: '4' });
  const e = s.sessions[0];
  assert.deepEqual([e.speed, e.kcal, e.kcalExtra], [4, 125, 90]);
  assert.equal(s.own.speed, 4, 'das Tempo ist beim nächsten Mal vorgeschlagen');
  // Spätere Änderungen der Angaben ändern alte Einträge nicht.
  s = setBody(s, { weight: 100 });
  assert.equal(s.sessions[0].kcal, 125);
  // Ohne Körperangaben bleibt das Tempo stehen, aber es gibt keine Zahl.
  const t = addOwnSession(defaultState(), { name: 'Walkingpad', minutes: 30, date: DAY, speed: 4 });
  assert.deepEqual([t.sessions[0].speed, t.sessions[0].kcal], [4, null]);
  assert.ok(JSON.stringify(buildReport(s, DAY)).includes('grob geschätzt 125 kcal'));
});
