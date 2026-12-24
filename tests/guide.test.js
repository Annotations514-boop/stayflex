// Bewegungsablauf und Anleitung: jede Übung zeigt eine Bewegung und erklärt sie vollständig.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { EXERCISES } from '../js/data/exercises.js';
import { GUIDE, START_PARTS, guideFor } from '../js/data/guide.js';
import { FILMS } from '../js/data/films.js';
import { TILES } from '../js/data/tiles.js';
import { buildLoop, buildTimeline, cycleSteps, endPose, sampleTimeline } from '../js/core/timeline.js';
import { auditExercise, CHECKS, MIN_MOTION } from '../js/core/audit.js';
import { activeExercises, allExercises } from '../js/core/catalog.js';
import { defaultState, saveCustomExercise, setOverride } from '../js/core/state.js';
import { halosFor, regionsFor, HALO } from '../js/ui/hints.js';

const root = new URL('..', import.meta.url).pathname;

test('Bewegungsschleife: nahtlos, so lang wie eine Wiederholung im Training', () => {
  for (const e of EXERCISES) {
    const loop = buildLoop(e), tl = buildTimeline(e);
    assert.equal(loop.segments.at(-1).to, loop.segments[0].from, `${e.id}: Die Schleife springt am Ende`);
    for (let i = 1; i < loop.segments.length; i++) {
      assert.equal(loop.segments[i].from, loop.segments[i - 1].to, `${e.id}: Sprung zwischen Abschnitt ${i - 1} und ${i}`);
      assert.equal(loop.segments[i].t0, loop.segments[i - 1].t1, `${e.id}: Lücke in der Zeit`);
    }
    const cycle = tl.segments.filter((s) => s.rep === 0).reduce((sum, s) => sum + (s.t1 - s.t0), 0);
    assert.equal(loop.total, cycle, `${e.id}: Film und Training laufen nicht gleich lang`);
    // Der Film folgt im Training der Uhr: Nach jeder Wiederholung steht er wieder am Anfang.
    const first = tl.segments.find((s) => s.rep === 0), last = tl.segments.at(-1);
    assert.equal((last.t0 - first.t0) / loop.total, e.animation.reps, e.id);
  }
});

test('Jeder Abschnitt der Bewegung sagt, was zu tun ist, und zeigt die Richtung', () => {
  for (const e of EXERCISES) {
    const loop = buildLoop(e);
    for (const seg of loop.segments) {
      assert.ok(seg.caption && seg.caption.length >= 8, `${e.id}: Abschnitt ohne Text`);
      assert.ok(seg.label, `${e.id}: Abschnitt ohne Bezeichnung`);
      if (seg.kind === 'move' && seg.from !== seg.to && e.category !== 'atmung') assert.ok(seg.track, `${e.id}: Bewegung ${seg.from} > ${seg.to} ohne Richtungspfeil`);
      for (const r of regionsFor(e, seg)) assert.ok(HALO[r], `${e.id}: Bereich ${r} lässt sich nicht hervorheben`);
      assert.ok(halosFor(e, seg).length >= 1, `${e.id}: kein Körperbereich hervorgehoben`);
    }
    const steps = cycleSteps(e);
    assert.equal(steps.length, e.animation.cycle.length);
    for (const s of steps) assert.ok(s.text.length >= 2 && s.text.length <= 22, `${e.id}: Stichwort „${s.text}“ passt nicht in die Ablaufleiste`);
  }
});

test('Anleitung: Ausgangsposition mit Haltung, Füßen, Beinen, Händen und Rücken, dazu Hinweise und Abschluss', () => {
  for (const e of EXERCISES) {
    const g = GUIDE[e.id];
    assert.ok(g, `${e.id}: keine Anleitung`);
    for (const [key, name] of START_PARTS) assert.ok(g.start[key] && g.start[key].length >= 10, `${e.id}: ${name} fehlt`);
    assert.ok(g.cues.length >= 2, `${e.id}: zu wenige Hinweise`);
    assert.ok(g.finish.length >= 10, `${e.id}: Abschluss fehlt`);
    assert.ok(e.steps.length >= 2, `${e.id}: zu wenige Schritte`);
    assert.ok(e.breathing.length >= 30 && e.repetitions && e.animation.reps >= 1, `${e.id}: Atmung nicht erklärt`);
    // Die Haltung in der Anleitung passt zur Position der Übung.
    const word = { sitzen: /sitzt/, stehen: /stehst/, liegen: /liegst/, boden: /kniest|liegst/ }[e.position];
    assert.match(g.start.haltung, word, `${e.id}: Haltung passt nicht zu „${e.position}“`);
    // Keine Heilversprechen, kein „Schmerzen sind normal“.
    for (const t of [...g.cues, g.finish, ...Object.values(g.start)]) assert.doesNotMatch(t, /heil|normal, dass|muss weh|Schmerz(en)? (ist|sind) normal/i, e.id);
  }
});

test('Filme: für jede Übung und beide Figuren vorhanden, mit erkennbarer Bewegung', () => {
  for (const e of EXERCISES) {
    for (const model of ['mann', 'frau']) {
      const f = FILMS[model][e.id];
      assert.ok(f, `${model}/${e.id}: kein Film in der Liste`);
      const file = `${root}videos/${model}/${e.id}.mp4`;
      assert.ok(existsSync(file) && statSync(file).size > 20000, `${model}/${e.id}: Filmdatei fehlt`);
      assert.equal(f.seconds, buildLoop(e).total, `${model}/${e.id}: Film ist nicht so lang wie der Bewegungsablauf`);
      // Standbilder: eigene Dateien bei den Beweglichkeitsübungen, Kacheln in einem Sammelbild bei den Kraftübungen.
      const still = (part) => (e.group === 'kraft' ? !!TILES[`${e.id}-${part}`] && existsSync(`${root}posters/${model}/kraft-${TILES[`${e.id}-${part}`][0]}.webp`) : existsSync(`${root}posters/${model}/${e.id}-${part}.webp`));
      assert.ok(still('start'), `${model}/${e.id}: Standbild der Ausgangsposition fehlt`);
      if (endPose(e)) assert.ok(still('ende'), `${model}/${e.id}: Standbild der Endposition fehlt`);
    }
  }
});

test('Qualitätsprüfung: nur vollständig aufbereitete Übungen erscheinen in der App', () => {
  const state = defaultState();
  const active = activeExercises(state);
  const failed = EXERCISES.filter((e) => !auditExercise(e).ok);
  const kraft = EXERCISES.filter((e) => e.group === 'kraft').length;
  // Die Körperreise zeigt keine Körperbewegung. Sie besteht die Prüfung nicht und ist deshalb nicht in der App.
  assert.deepEqual(failed.map((e) => e.id), ['koerperreise-sitz']);
  assert.deepEqual(auditExercise(failed[0]).missing, ['Bewegung im Film erkennbar']);
  assert.equal(active.length, EXERCISES.length - 1);
  assert.equal(active.length - kraft, 33);
  assert.ok(!active.some((e) => e.id === 'koerperreise-sitz'));
  assert.ok(allExercises(state).some((e) => e.id === 'koerperreise-sitz'), 'In der Verwaltung bleibt sie sichtbar');
  for (const e of active) {
    const a = auditExercise(e);
    for (const [key, name] of CHECKS) assert.ok(a.checks[key], `${e.id}: ${name}`);
    for (const model of ['mann', 'frau']) assert.ok(FILMS[model][e.id].motion >= MIN_MOTION, `${model}/${e.id}: zu wenig Bewegung im Film`);
  }
});

test('Qualitätsprüfung: unvollständige eigene Inhalte fallen heraus', () => {
  // Nur ein Schritt beschrieben: Die Ausführung ist nicht erklärt, die Übung erscheint nicht.
  let state = saveCustomExercise(defaultState(), { id: 'eigene-1', template: 'arme-vor-heben', name: 'Meine Übung', steps: ['Nur ein Schritt.'] });
  let mine = allExercises(state).find((e) => e.id === 'eigene-1');
  assert.ok(guideFor(mine), 'Eine eigene Übung übernimmt die Anleitung ihrer Vorlage');
  assert.deepEqual(auditExercise(mine).missing, ['Ausführung Schritt für Schritt erklärt']);
  assert.ok(!activeExercises(state).some((e) => e.id === 'eigene-1'));
  // Mit zwei Schritten ist sie vollständig und erscheint.
  state = saveCustomExercise(state, { id: 'eigene-1', template: 'arme-vor-heben', name: 'Meine Übung', steps: ['Heben.', 'Senken.'] });
  mine = allExercises(state).find((e) => e.id === 'eigene-1');
  assert.ok(auditExercise(mine).ok && activeExercises(state).some((e) => e.id === 'eigene-1'));
  // Eine Körperreise als Vorlage hat keine Bewegung: Die eigene Übung erscheint dann nicht.
  state = saveCustomExercise(state, { id: 'eigene-2', template: 'koerperreise-sitz', name: 'Still sitzen' });
  assert.ok(!activeExercises(state).some((e) => e.id === 'eigene-2'));
  // Von Hand freigeben hilft nicht: Die Prüfung gilt unabhängig vom Schalter.
  state = setOverride(state, 'koerperreise-sitz', { status: 'aktiv' });
  assert.ok(!activeExercises(state).some((e) => e.id === 'koerperreise-sitz'));
});

test('Training: Einstieg zeigt die Ausgangsposition, der Abschluss sagt, wie die Bewegung endet', () => {
  for (const e of EXERCISES) {
    const tl = buildTimeline(e);
    const intro = tl.segments[0], outro = tl.segments.at(-1);
    assert.equal(intro.kind, 'intro'); assert.equal(intro.label, 'Ausgangsposition');
    assert.ok(intro.caption.length >= 20, `${e.id}: Einstieg ohne Beschreibung`);
    assert.equal(outro.kind, 'outro'); assert.ok(outro.t1 - outro.t0 >= 4, `${e.id}: zu wenig Zeit für den Abschluss`);
    assert.equal(outro.to, e.animation.intro.pose);
    assert.equal(sampleTimeline(tl, tl.total).seg, outro);
    assert.equal(e.durationSec, tl.total, `${e.id}: angegebene Dauer stimmt nicht`);
  }
});
