// Kraft & Stabilität: Aufbau, Stufen, Eignung nach Belastbarkeit, Programme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISE_BY_ID } from '../js/data/exercises.js';
import { KRAFT, KRAFT_SUBS, KRAFT_FAMILIES, KRAFT_PROGRAMS, KRAFT_EASIER } from '../js/data/kraft.js';
import { defaultState, setLimits, setKraftLevel, recordSession, migrate } from '../js/core/state.js';
import { limitReasons, allowedToday, dayGate, STRESS_AREAS, tolerance } from '../js/core/safety.js';
import { composeKraft, composeSession, kraftPick } from '../js/core/composer.js';
import { alternativesFor } from '../js/core/alternatives.js';
import { saveEntry } from '../js/core/bodymap.js';
import { buildTimeline } from '../js/core/timeline.js';

const DAY = '2026-12-22';
const offered = (state) => EXERCISES.filter((e) => !limitReasons(e, state).length);
const kraftOf = (list) => list.filter((e) => e.group === 'kraft');
const open = (extra = {}) => setLimits(defaultState(), { arms: 'frei', sens: Object.fromEntries(STRESS_AREAS.map(([a]) => [a, 'belastbar'])), ...extra });

test('Aufbau: fünf Unterkategorien, jede mit mehreren Übungen in bis zu drei Stufen', () => {
  assert.deepEqual(KRAFT_SUBS.map((s) => s.name), ['Rumpf und Bauch', 'Rücken, Gesäß und Becken', 'Schulter und Nacken', 'Beine', 'Ganzkörper']);
  for (const sub of KRAFT_SUBS) assert.ok(KRAFT_FAMILIES.filter((f) => f.sub === sub.id).length >= 4, `${sub.name}: zu wenige Übungen`);
  for (const f of KRAFT_FAMILIES) {
    assert.ok(f.levels.length >= 2 && f.levels.length <= 3, f.id);
    f.levels.forEach((id, i) => {
      const e = EXERCISE_BY_ID[id];
      assert.ok(e && e.group === 'kraft' && e.family === f.id && e.level === i + 1, id);
      assert.ok(e.levelNote && e.levelNote.length > 15, `${id}: Unterschied der Stufe nicht beschrieben`);
    });
    assert.equal(new Set(f.levels.map((id) => EXERCISE_BY_ID[id].levelNote)).size, f.levels.length, `${f.id}: Stufen unterscheiden sich nicht`);
  }
  assert.equal(KRAFT.length, KRAFT_FAMILIES.reduce((n, f) => n + f.levels.length, 0));
  assert.ok(KRAFT_FAMILIES.filter((f) => f.levels.length === 3).length >= 20, 'die meisten Übungen haben drei Stufen');
});

test('Ohne Gewichte und Geräte: nur Matte, Stuhl, Wand oder nichts', () => {
  for (const e of KRAFT) {
    for (const item of e.equipment) {
      assert.match(item, /^(Matte|Ein stabiler Stuhl|Eine freie Wand|Etwas Stabiles zum Festhalten|Nichts)/, `${e.id}: ${item}`);
      assert.doesNotMatch(item, /Hantel|Gewicht|Band|Gerät/i, e.id);
    }
    assert.ok(['stuhl', 'matte', 'lehne', 'wand', 'keine'].includes(e.animation.views[e.animation.defaultView].prop), e.id);
  }
});

test('Jede Stufe ist eine vollständige Übung: Dauer, Schritte, Haltezeit oder Wiederholungen, Fehler, leichtere Alternative', () => {
  for (const e of KRAFT) {
    assert.equal(buildTimeline(e).total, e.durationSec, e.id);
    assert.ok(Number.isInteger(e.durationSec) && e.durationSec >= 45 && e.durationSec <= 80, `${e.id}: ${e.durationSec} s`);
    assert.ok(e.steps.length >= 2 && e.commonMistakes.length >= 3 && /\d/.test(e.repetitions), e.id);
    assert.ok(e.animation.cycle.some((s) => s.to !== 'start'), `${e.id}: keine Bewegung`);
    if (e.level > 1) assert.deepEqual(e.alternatives, [`${e.family}-${e.level - 1}`], `${e.id}: leichtere Stufe fehlt als Alternative`);
    assert.ok(e.areas.length >= 1, `${e.id}: kein Bereich`);
  }
});

test('Die Belastung nimmt mit der Stufe nicht ab', () => {
  const load = (e) => Object.values(e.stress).reduce((a, b) => a + b, 0);
  for (const f of KRAFT_FAMILIES) {
    const l = f.levels.map((id) => load(EXERCISE_BY_ID[id]));
    for (let i = 1; i < l.length; i++) assert.ok(l[i] >= l[i - 1], `${f.id}: Stufe ${i + 1} belastet weniger als Stufe ${i}`);
  }
});

test('Ohne Angaben gilt überall „vorsichtig“: nichts mit höchster Belastung, keine Arme über Schulterhöhe', () => {
  const state = defaultState();
  const ok = kraftOf(offered(state));
  assert.ok(ok.length >= 50 && ok.length < KRAFT.length, String(ok.length));
  for (const e of ok) {
    for (const [a] of STRESS_AREAS) assert.ok((e.stress[a] || 0) <= 2, `${e.id}: ${a}`);
    assert.notEqual(e.armElevation, 'ueber-schulter', e.id);
  }
  for (const id of ['plank-3', 'bruecke-3', 'rueckenheben-2', 'birddog-3', 'wandliegestuetz-3']) assert.ok(!ok.some((e) => e.id === id), `${id} gilt ohne Angaben als geeignet`);
  // Plank und Brücke gibt es trotzdem, in den Stufen, die passen.
  for (const id of ['plank-1', 'plank-2', 'bruecke-1', 'bruecke-2']) assert.ok(ok.some((e) => e.id === id), id);
  // Jede Familie hat ohne Angaben mindestens eine passende Stufe. Ausnahme: Beim Zurückschieben im Vierfüßler kommen die gestreckten Arme
  // über Schulterhöhe. Mit der Voreinstellung „Arme unter Schulterhöhe“ ist die ganze Familie deshalb ausgeblendet, mit freien Armen ist sie da.
  const hidden = KRAFT_FAMILIES.filter((f) => !ok.some((e) => e.family === f.id)).map((f) => f.id);
  assert.deepEqual(hidden, ['vierfuessler'], `ohne Angaben ganz ausgeblendet: ${hidden}`);
  const free = kraftOf(offered(setLimits(defaultState(), { arms: 'ueber-schulter' })));
  assert.ok(free.some((e) => e.id === 'vierfuessler-1'), 'Vierfüßler fehlt auch mit freien Armen');
});

test('Belastbarkeit je Bereich: Beschwerden schließen alles aus, was den Bereich belastet', () => {
  for (const [area, name] of STRESS_AREAS) {
    const hurt = kraftOf(offered(setLimits(defaultState(), { sens: { [area]: 'beschwerden' } })));
    for (const e of hurt) assert.equal(e.stress[area] || 0, 0, `${e.id} belastet ${name} trotz Beschwerden`);
    const soft = kraftOf(offered(setLimits(defaultState(), { sens: { [area]: 'empfindlich' } })));
    for (const e of soft) assert.ok((e.stress[area] || 0) <= 1, `${e.id} belastet ${name} trotz „empfindlich“`);
    assert.ok(hurt.length <= soft.length);
  }
  // Rücken, Hüfte und Leiste, Schulter: die im Auftrag genannten Bereiche.
  const s = setLimits(defaultState(), { sens: { ruecken: 'beschwerden', huefte: 'beschwerden', schultern: 'empfindlich' } });
  const ok = kraftOf(offered(s));
  assert.ok(ok.length >= 5, 'mit Beschwerden an Rücken und Hüfte bleibt nichts übrig');
  for (const id of ['plank-1', 'plank-2', 'bruecke-1', 'birddog-1', 'kniebeuge-1', 'buecken-1']) assert.ok(!ok.some((e) => e.id === id), `${id} wird trotz Beschwerden angeboten`);
  assert.equal(tolerance(s.limits, 'ruecken'), 0); assert.equal(tolerance(s.limits, 'knie'), 2);
  // Erst wer einen Bereich als belastbar einstuft, bekommt die höchste Belastung.
  const all = kraftOf(offered(open()));
  assert.equal(all.length, KRAFT.length);
});

test('Nicht knien, nicht stützen, nicht frei stehen, nicht am Boden', () => {
  const has = (s, need) => kraftOf(offered(s)).filter((e) => e.needs.includes(need));
  assert.ok(has(open(), 'knien').length >= 6);
  assert.equal(has(open({ noKneel: true }), 'knien').length, 0);
  assert.equal(has(open({ noSupport: true }), 'stuetz').length, 0);
  assert.equal(has(open({ noFree: true }), 'frei').length, 0);
  assert.ok(kraftOf(offered(open({ noLying: true }))).every((e) => e.position !== 'liegen' && e.position !== 'boden'));
  assert.ok(kraftOf(offered(open({ noStanding: true }))).every((e) => e.position !== 'stehen'));
  assert.equal(kraftOf(offered(open({ maxIntensity: 1 }))).length, 0, '„nur sehr sanft“ schließt Kraft aus');
  assert.ok(kraftOf(offered(open({ avoidAreas: ['ruecken'] }))).every((e) => !e.areas.includes('ruecken')));
});

test('Tagesform: bei Schmerzen keine Kraft, markierte Bereiche werden ausgelassen', () => {
  const state = open();
  const none = (gate) => KRAFT.every((e) => !allowedToday(e, state, gate).allowed);
  assert.ok(none(dayGate(state, { date: DAY, pain: 5, moods: [], areas: [] }, DAY)), 'Kraft trotz mittlerer Schmerzen');
  assert.ok(none(dayGate(state, { date: DAY, pain: 8, moods: [], areas: [] }, DAY)));
  assert.ok(none(dayGate(state, { date: DAY, pain: 1, moods: ['muede'], areas: [] }, DAY)));
  const bad = recordSession(state, { id: 'x', date: '2026-12-21', items: [{ id: 'plank-1' }], seconds: 60, completed: true, tolerated: false });
  assert.ok(KRAFT.every((e) => !allowedToday(e, bad, dayGate(bad, null, DAY)).allowed), 'Kraft, obwohl die letzte Einheit nicht gutgetan hat');
  // Leichte Markierung an der Leiste: alles, was Hüfte und Leiste belastet, fällt heute weg. Der Rest bleibt.
  const marked = saveEntry(state, { date: DAY, region: 'leiste-l', intensity: 2 });
  const gate = dayGate(marked, null, DAY);
  const today = KRAFT.filter((e) => allowedToday(e, marked, gate).allowed);
  assert.ok(today.length >= 8 && today.every((e) => !e.areas.includes('huefte')), today.map((e) => e.id).join(' '));
  assert.ok(!today.some((e) => e.family === 'bruecke' || e.family === 'kniebeuge'));
});

test('Programme: sechs Stück, 5 oder 10 Minuten, aufeinander abgestimmt, nur Passendes', () => {
  assert.deepEqual(KRAFT_PROGRAMS.map((p) => `${p.minutes} ${p.name}`), ['5 Rumpf und Bauch', '5 Rücken und Gesäß', '5 Schulter und Nacken', '5 Beine', '10 Ganzkörper', '10 Stabilität und Beweglichkeit']);
  for (const state of [defaultState(), open(), setLimits(defaultState(), { sens: { ruecken: 'empfindlich', huefte: 'empfindlich' } })]) {
    const pool = offered(state);
    for (const p of KRAFT_PROGRAMS) {
      for (const f of p.families) assert.ok(KRAFT_FAMILIES.some((x) => x.id === f), `${p.id}: ${f} gibt es nicht`);
      const plan = composeKraft({ exercises: pool, state, checkin: null, date: DAY, program: p });
      assert.equal(plan.kind, 'session', `${p.id}: ${plan.message || ''}`);
      assert.ok(Math.abs(plan.totalSec - p.minutes * 60) <= p.minutes * 14, `${p.id}: ${plan.totalSec} s`);
      for (const it of plan.items) {
        const e = EXERCISE_BY_ID[it.id];
        assert.equal(e.group, 'kraft');
        assert.deepEqual(limitReasons(e, state), [], `${p.id}: ${e.id} passt nicht`);
      }
      assert.equal(new Set(plan.items.map((i) => i.id)).size, plan.items.length);
    }
  }
});

test('Stufenwahl: gewählte Stufe, sonst die nächste darunter, sonst eine einfachere Übung, sonst mit Begründung weg', () => {
  let state = defaultState();
  const byId = (s) => Object.fromEntries(offered(s).map((e) => [e.id, e]));
  const gate = dayGate(state, null, DAY);
  assert.equal(kraftPick('plank', byId(state), state, gate).id, 'plank-1', 'ohne Wahl beginnt jede Familie mit Stufe 1');
  state = setKraftLevel(state, 'plank', 3);
  assert.equal(kraftPick('plank', byId(state), state, gate).id, 'plank-2', 'Stufe 3 passt ohne Angaben nicht: es kommt Stufe 2');
  assert.equal(kraftPick('plank', byId(open()), setKraftLevel(open(), 'plank', 3), gate).id, 'plank-3');
  const hurt = setLimits(state, { sens: { schultern: 'beschwerden', handgelenke: 'beschwerden' } });
  assert.equal(kraftPick('plank', byId(hurt), hurt, dayGate(hurt, null, DAY)), null);
  const plan = composeKraft({ exercises: offered(hurt), state: hurt, checkin: null, date: DAY, program: KRAFT_PROGRAMS[2] });
  assert.equal(plan.kind, 'session');
  assert.ok(!plan.items.some((i) => EXERCISE_BY_ID[i.id].stress.schultern), 'Schulterübung trotz Beschwerden');
  assert.ok(plan.why.some((w) => /Nicht dabei|Statt/.test(w)), 'es fehlt die Begründung, warum etwas wegfällt');
  for (const [from, to] of Object.entries(KRAFT_EASIER)) assert.ok(KRAFT_FAMILIES.some((f) => f.id === from) && KRAFT_FAMILIES.some((f) => f.id === to), `${from} > ${to}`);
  assert.equal(migrate({ onboarded: true }).kraft.ready, false);
  assert.deepEqual(migrate({ kraft: { level: { plank: 2 }, ready: true } }).kraft, { level: { plank: 2 }, ready: true });
});

test('Die Einheit des Tages und die Alltagsprogramme enthalten nie Kraftübungen', () => {
  const state = open();
  for (const programId of [null, 'morgen', 'buero', 'sitzen', 'feierabend', 'abend', 'entspannung', 'schulter']) {
    for (let d = 1; d <= 9; d++) {
      const plan = composeSession({ exercises: offered(state), state, checkin: null, date: `2027-01-0${d}`, slot: 'tag', minutes: 10, programId });
      for (const it of plan.items || []) assert.notEqual(EXERCISE_BY_ID[it.id].group, 'kraft', `${programId}: ${it.id}`);
    }
  }
});

test('Alternativen im Bereich Kraft: nie eine höhere Stufe, aus derselben Familie nur die nächstleichtere', () => {
  const state = open(), gate = dayGate(state, null, DAY);
  for (const e of KRAFT) {
    const alts = alternativesFor(e, EXERCISES, state, gate);
    assert.ok(alts.length >= 1, `${e.id}: keine einfachere Alternative`);
    for (const a of alts) {
      assert.ok((a.exercise.level || 0) <= e.level, `${a.exercise.id} ist schwerer als ${e.id}`);
      if (a.exercise.family === e.family) assert.equal(a.exercise.level, e.level - 1);
    }
    if (e.level > 1) assert.equal(alts[0].exercise.id, `${e.family}-${e.level - 1}`, `${e.id}: die leichtere Stufe steht nicht vorn`);
  }
  // Umgekehrt wird eine Kraftübung nie als Ersatz für eine sanfte Übung vorgeschlagen.
  for (const e of EXERCISES.filter((x) => x.group !== 'kraft')) for (const a of alternativesFor(e, EXERCISES, state, gate)) assert.notEqual(a.exercise.group, 'kraft', e.id);
});

test('Gestreckt heißt gestreckt: Sagt ein Schritt, dass ein Bein oder die Arme gestreckt oder lang sind, zeigt die Haltung das auch', () => {
  const bend = (seg) => { const x = Math.abs(seg[0] - seg[1]) % 360; return x > 180 ? 360 - x : x; };
  const LEG = /(Bein|Beine)[^.]*\b(gestreckt|lang)\b|gestreckte[sn]? Bein|Strecke ein Bein|aufrecht stehst/;
  const ARM = /Arme?[^.]*\b(gestreckt|lang)\b|gestreckten Arme/;
  let checked = 0;
  for (const e of EXERCISES) {
    const poses = e.animation.views[e.animation.defaultView].poses;
    let prev = poses[e.animation.intro.pose];
    for (const ph of e.animation.cycle) {
      const p = poses[ph.to], text = ph.caption || '';
      if (LEG.test(text)) {
        // Gemeint ist das Bein, das sich in diesem Schritt bewegt; bewegt sich keins allein, sind es beide.
        const moved = ['lL', 'lR'].filter((k) => p[k][0] !== prev[k][0] || p[k][1] !== prev[k][1]);
        const legs = moved.length === 1 ? moved : /aufrecht stehst/.test(text) ? ['lL', 'lR'] : moved.length ? [moved.sort((a, b) => bend(p[a]) - bend(p[b]))[0]] : [];
        for (const k of legs) assert.ok(bend(p[k]) <= 8, `${e.id}/${ph.to}: „${text}“, aber das Knie ist um ${bend(p[k]).toFixed(0)}° gebeugt`);
        checked += legs.length;
      }
      if (ARM.test(text) && !/Ellbogen/.test(text)) {
        for (const k of ['aL', 'aR']) assert.ok(bend(p[k]) <= 8, `${e.id}/${ph.to}: „${text}“, aber der Ellbogen ist um ${bend(p[k]).toFixed(0)}° gebeugt`);
        checked += 2;
      }
      prev = p;
    }
  }
  assert.ok(checked >= 30, `nur ${checked} Angaben geprüft`);
});

test('Füße bleiben stehen: Steht ein Fuß vor und nach einer Bewegung am selben Ort, wandert er auch dazwischen nicht', async () => {
  const { joints, lerpPose } = await import('../js/core/rig.js');
  let checked = 0;
  for (const e of EXERCISES) {
    const poses = e.animation.views[e.animation.defaultView].poses;
    let prev = poses[e.animation.intro.pose];
    for (const ph of e.animation.cycle) {
      const next = poses[ph.to], a = joints(prev), b = joints(next);
      for (const an of ['anL', 'anR']) {
        if (Math.hypot(a[an][0] - b[an][0], a[an][1] - b[an][1]) > 1.5) continue;
        const key = an === 'anL' ? 'lL' : 'lR';
        if (prev[key][0] === next[key][0] && prev[key][1] === next[key][1]) continue;
        for (const k of [0.25, 0.5, 0.75]) {
          const m = joints(lerpPose(prev, next, k));
          const d = Math.hypot(m[an][0] - (a[an][0] + (b[an][0] - a[an][0]) * k), m[an][1] - (a[an][1] + (b[an][1] - a[an][1]) * k));
          // 3 Einheiten sind gut 2,5 cm: so viel Spiel haben nur Beine, die durchgehend gestreckt bleiben (Neigen des ganzen Körpers).
          assert.ok(d <= 3, `${e.id}: Fuß wandert auf dem Weg nach „${ph.to}“ um ${d.toFixed(1)} Einheiten`);
          checked++;
        }
      }
      prev = next;
    }
  }
  assert.ok(checked > 200, String(checked));
});

test('Kniebeuge: schulterbreiter Stand, Gesäß geht nach hinten, Knie bleiben hinter den Fußspitzen und über den Füßen, bis zur Waagerechten', async () => {
  const { joints } = await import('../js/core/rig.js');
  const hips = [];
  for (const id of ['kniebeuge-1', 'kniebeuge-2', 'kniebeuge-3', 'beugeziehen-1', 'beugeziehen-2', 'beugeziehen-3']) {
    const e = EXERCISE_BY_ID[id], poses = e.animation.views.seite.poses, start = poses.start, deep = poses.tief, j = joints(deep), s = joints(start);
    const side = (p, k) => { const f = p.fs?.[k] ?? 1; return Math.sqrt(1 - f * f); };
    const widthStart = 50 * side(start, 'th') + 48 * side(start, 'sh'), widthDeep = 50 * side(deep, 'th') + 48 * side(deep, 'sh');
    assert.ok(widthStart > 9, `${id}: Stand ist nicht schulterbreit (${widthStart.toFixed(1)})`);
    assert.ok(Math.abs(widthStart - widthDeep) < 0.2, `${id}: Füße stehen in der Beuge woanders als im Stand`);
    assert.equal(deep.fs.sh, 1, `${id}: Knie stehen nicht über den Füßen`);
    assert.ok(j.knL[0] <= j.toL[0], `${id}: Knie stehen vor den Fußspitzen`);
    assert.ok(j.pelvis[0] <= j.anL[0] - 15, `${id}: Gesäß geht nicht nach hinten`);
    assert.ok(Math.hypot(j.anL[0] - s.anL[0], j.anL[1] - s.anL[1]) < 0.6, `${id}: Fersen bleiben nicht am Boden`);
    assert.ok(Math.abs(deep.s1 - deep.s2) <= 3, `${id}: Rücken ist nicht gerade`);
    if (id.startsWith('kniebeuge')) hips.push(j.pelvis[1]);
  }
  // Stufe 1 geht bis zur halben Tiefe, Stufe 2 und 3 bis zur Waagerechten (Hüfte auf Kniehöhe); Stufe 3 hält unten.
  assert.ok(hips[1] - hips[0] > 15, `Tiefen: ${hips}`);
  for (const id of ['kniebeuge-2', 'kniebeuge-3']) {
    const j = joints(EXERCISE_BY_ID[id].animation.views.seite.poses.tief);
    assert.ok(Math.abs(j.pelvis[1] - j.knL[1]) < 3, `${id}: Oberschenkel sind unten nicht waagerecht (Hüfte ${j.pelvis[1].toFixed(1)}, Knie ${j.knL[1].toFixed(1)})`);
  }
  const hold = (id) => EXERCISE_BY_ID[id].animation.cycle.find((ph) => ph.to === 'tief').hold;
  assert.ok(hold('kniebeuge-3') >= 3 && hold('kniebeuge-3') > hold('kniebeuge-2'), 'Stufe 3 hält unten nicht länger');
});

test('Sitz-Grundhaltung: Hände liegen auf den Oberschenkeln; setzt eine Haltung einen Arm neu, gilt für ihn wieder die Bewegungsebene', async () => {
  const { SIT_SIDE, P, ON_THIGHS } = await import('../js/data/poses.js');
  assert.ok(SIT_SIDE.fs.faL > 1 && SIT_SIDE.fs.faR > 1, 'Unterarme zeigen in der Ruhehaltung nicht nach innen');
  assert.deepEqual(P(SIT_SIDE, { neck: 10 }).fs, SIT_SIDE.fs, 'ohne neue Arme bleibt die Ruhehaltung der Hände');
  assert.deepEqual(P(SIT_SIDE, { aL: [100, 100] }).fs, { faR: ON_THIGHS.faR }, 'nur der neu gesetzte Arm verliert die Drehung nach innen');
  assert.deepEqual(P(SIT_SIDE, { aL: [100, 100], aR: [100, 100] }).fs, {});
  assert.deepEqual(P(SIT_SIDE, { aL: [150, 120], aR: [150, 120], fs: ON_THIGHS }).fs, ON_THIGHS, 'wer fs angibt, bestimmt selbst');
});

test('Dateinamen mit Kurzcode: asset() setzt den Code vor die Endung und lässt unbekannte Pfade unverändert', async () => {
  const { asset, ASSETS } = await import('../js/data/assets.js');
  assert.equal(asset('videos/mann/kniebeuge-2.mp4'), 'videos/mann/kniebeuge-2.mp4', 'im Quellordner heißen die Dateien wie gewohnt');
  ASSETS['videos/mann/x.mp4'] = '3fa9c1d2';
  try { assert.equal(asset('videos/mann/x.mp4'), 'videos/mann/x.3fa9c1d2.mp4'); } finally { delete ASSETS['videos/mann/x.mp4']; }
});

test('Über Kreuz im Sitzen: Die Hand geht im Bogen über eine Zwischenhaltung zum anderen Knie und denselben Weg zurück', () => {
  const e = EXERCISE_BY_ID['koordination-1'], order = e.animation.cycle.map((ph) => ph.to);
  assert.deepEqual(order, ['va', 'a', 'va', 'start', 'vb', 'b', 'vb', 'start']);
  const poses = e.animation.views.seite.poses;
  assert.ok(poses.va.fs.faL > 1 && poses.va.fs.uaL > 1 && poses.va.fs.faR > 1, 'in der Zwischenhaltung kreuzt der linke Arm, der rechte ruht');
});
