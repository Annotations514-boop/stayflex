// Übungsdatenbank und Animation: Vollständigkeit, Dauer, Stetigkeit und anatomische Plausibilität.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISE_BY_ID, CATEGORIES } from '../js/data/exercises.js';
import { KRAFT_SUBS } from '../js/data/kraft.js';
import { buildTimeline, buildPreview, sampleTimeline } from '../js/core/timeline.js';
import { GUIDE } from '../js/data/guide.js';
import { checkPose, joints, lerpPose, armElevation, ARM_LIMIT, FLOOR_Y } from '../js/core/rig.js';

const MOBIL = EXERCISES.filter((e) => e.group !== 'kraft');
const REQUIRED = ['id', 'name', 'category', 'description', 'goal', 'startPosition', 'steps', 'durationSec', 'repetitions', 'intensity',
  'equipment', 'regions', 'relaxedRegions', 'position', 'armElevation', 'prerequisites', 'contraindications', 'areas',
  'breathing', 'commonMistakes', 'alternatives', 'tags', 'media', 'animation', 'review'];

test('Jede Übung hat alle Pflichtfelder', () => {
  const ids = new Set();
  for (const e of EXERCISES) {
    for (const f of REQUIRED) assert.ok(e[f] !== undefined && e[f] !== '', `${e.id}: Feld ${f} fehlt`);
    assert.ok(!ids.has(e.id), `ID doppelt: ${e.id}`);
    ids.add(e.id);
    assert.ok(CATEGORIES.some((c) => c.id === e.category) || KRAFT_SUBS.some((c) => c.id === e.category), `${e.id}: unbekannte Kategorie`);
    assert.ok(e.group === 'kraft' ? e.intensity === 3 : [1, 2].includes(e.intensity), `${e.id}: Intensität`);
    assert.ok(['sitzen', 'stehen', 'liegen'].includes(e.position) || (e.group === 'kraft' && e.position === 'boden'));
    assert.ok(e.armElevation in ARM_LIMIT);
    assert.ok(Array.isArray(e.areas));
    assert.ok(e.steps.length >= 2 && e.commonMistakes.length >= 1 && e.contraindications.length >= 1);
    assert.ok('video' in e.media && 'audio' in e.media && e.media.animation, `${e.id}: Medienfelder`);
    for (const alt of e.alternatives) assert.ok(EXERCISE_BY_ID[alt], `${e.id}: Alternative ${alt} gibt es nicht`);
    if (!['atmung', 'entspannung'].includes(e.category)) assert.ok(e.areas.length >= 1, `${e.id}: ohne bewegten Bereich`);
  }
});

test('Die angegebene Dauer stimmt mit der Animation überein und passt in eine Mini-Einheit', () => {
  for (const e of EXERCISES) {
    const tl = buildTimeline(e);
    assert.equal(tl.total, e.durationSec, `${e.id}: Zeitleiste ${tl.total}s, angegeben ${e.durationSec}s`);
    assert.ok(e.durationSec >= 45 && e.durationSec <= 80, e.id);
  }
});

test('Zeitleiste: lückenlos, ohne Sprünge, beginnt und endet in der Ausgangsposition', () => {
  for (const e of EXERCISES) {
    const tl = buildTimeline(e);
    const a = e.animation;
    let t = 0;
    let pose = a.intro.pose;
    for (const seg of tl.segments) {
      assert.equal(seg.t0, t, `${e.id}: Lücke bei ${t}s`);
      assert.ok(seg.t1 > seg.t0);
      assert.equal(seg.from, pose, `${e.id}: Sprung von ${pose} nach ${seg.from}`);
      assert.ok(seg.caption && seg.caption.length > 3, `${e.id}: Untertitel fehlt`);
      pose = seg.to;
      t = seg.t1;
    }
    assert.equal(pose, a.intro.pose, `${e.id}: endet nicht in der Ausgangsposition`);
    assert.equal(tl.segments[0].label, 'Ausgangsposition');
    for (const [name, view] of Object.entries(a.views)) {
      for (const seg of tl.segments) {
        assert.ok(view.poses[seg.from], `${e.id}/${name}: Pose ${seg.from} fehlt`);
        assert.ok(view.poses[seg.to], `${e.id}/${name}: Pose ${seg.to} fehlt`);
      }
    }
    assert.ok(a.views[a.defaultView], `${e.id}: Standardansicht fehlt`);
  }
});

test('Sprachbegleitung: Sicherheitshinweis in der zweiten Wiederholung, Abschluss am Ende', () => {
  for (const e of EXERCISES.filter((x) => x.animation.reps >= 2)) {
    const tl = buildTimeline(e);
    assert.ok(tl.segments.some((s) => s.voice && /Wenn Schmerzen auftreten, beende die Bewegung/.test(s.voice)), e.id);
    // Der Abschluss sagt, wie die Bewegung endet: eigener Text der Übung oder der Abschluss aus der Anleitung.
    assert.equal(tl.segments.at(-1).voice, e.animation.outro.caption || GUIDE[e.id].finish, e.id);
  }
});

test('Anatomie: jede Pose und jeder Zwischenschritt bleibt in den Grenzen der Übung', () => {
  for (const e of EXERCISES) {
    const tl = buildTimeline(e);
    for (const [viewName, view] of Object.entries(e.animation.views)) {
      for (let t = 0; t <= tl.total; t += 0.25) {
        const { seg, k } = sampleTimeline(tl, t);
        const pose = lerpPose(view.poses[seg.from], view.poses[seg.to], k);
        // Am Boden (Vierfüßler, Stütz) korrigiert das 3D-Modell Hände und Füße auf die Unterlage; die 2D-Kette darf dort etwas eintauchen.
        const problems = checkPose(pose, viewName, e.armElevation, e.position === 'boden' ? 6 : 1);
        assert.deepEqual(problems, [], `${e.id}/${viewName} bei ${t}s: ${problems.join('; ')}`);
      }
    }
  }
});

test('Armhebung: keine Übung zeigt Arme auf oder über Schulterhöhe, außer sie ist so eingestuft', () => {
  for (const e of EXERCISES.filter((x) => x.armElevation !== 'ueber-schulter')) {
    for (const view of Object.values(e.animation.views)) {
      for (const [name, pose] of Object.entries(view.poses)) {
        for (const side of ['L', 'R']) {
          assert.ok(armElevation(pose, side) < 85, `${e.id}/${name}: Arm ${side} bei ${armElevation(pose, side).toFixed(0)}°`);
        }
      }
    }
  }
});

test('Fehlerbilder zeigen wirklich den Fehler und werden nie als Übungspose verwendet', () => {
  const arme = EXERCISE_BY_ID['arme-vor-heben'];
  const m = arme.animation.views.seite.mistake;
  assert.ok(armElevation(m.pose, 'L') > 90, 'Fehlerbild zeigt Arme über Schulterhöhe');
  for (const e of EXERCISES) for (const view of Object.values(e.animation.views)) {
    if (!view.mistake) continue;
    assert.ok(view.mistake.text.length > 5);
    assert.ok(!Object.values(view.poses).includes(view.mistake.pose));
  }
});

test('Füße bleiben am Boden, wo die Anleitung das sagt', () => {
  // Füße wippen: bei "Fersen hoch" bleiben die Zehen am Boden, bei "Spitzen hoch" die Fersen.
  const v = EXERCISE_BY_ID['fuesse-wippen-sitz'].animation.views.seite.poses;
  const start = joints(v.start), fersen = joints(v.fersen), zehen = joints(v.zehen);
  assert.ok(Math.abs(fersen.toL[1] - start.toL[1]) < 1.5, 'Zehen bleiben unten');
  assert.ok(fersen.anL[1] < start.anL[1] - 4, 'Ferse hebt sich');
  assert.ok(Math.abs(zehen.anL[1] - start.anL[1]) < 0.5, 'Ferse bleibt unten');
  assert.ok(zehen.toL[1] < start.toL[1] - 4, 'Fußspitze hebt sich');

  // Ferse schieben: die Ferse bleibt über die ganze Bewegung auf der Unterlage.
  const f = EXERCISE_BY_ID['ferse-schieben-liegen'].animation.views.seite.poses;
  const y0 = joints(f.start).anL[1];
  for (let k = 0; k <= 1; k += 0.1) {
    const y = joints(lerpPose(f.start, f.streckL, k)).anL[1];
    assert.ok(Math.abs(y - y0) < 2.5, `Ferse hebt ab bei k=${k.toFixed(1)}: ${y.toFixed(1)}`);
    assert.ok(y <= FLOOR_Y);
  }

  // Gewicht verlagern: beide Füße bleiben stehen.
  const g = EXERCISE_BY_ID['gewicht-verlagern-stand'].animation.views.vorne.poses;
  const s = joints(g.start, 'vorne');
  for (const name of ['a', 'b']) {
    const j = joints(g[name], 'vorne');
    for (const an of ['anL', 'anR']) {
      assert.ok(Math.hypot(j[an][0] - s[an][0], j[an][1] - s[an][1]) < 2, `${name}: ${an} verrutscht`);
    }
  }
});

test('Vorschau: zeigt Ausgangsposition, die ganze Bewegung und kehrt zum Anfang zurück, ohne Sprung in der Schleife', () => {
  for (const e of EXERCISES) {
    const pv = buildPreview(e);
    const a = e.animation;
    assert.equal(pv.segments[0].label, 'Ausgangsposition');
    assert.equal(pv.segments[0].from, a.intro.pose);
    assert.equal(pv.segments.at(-1).to, a.intro.pose, `${e.id}: Schleife endet nicht in der Ausgangsposition`);
    let pose = a.intro.pose, t = 0;
    for (const seg of pv.segments) {
      assert.equal(seg.t0, t);
      assert.equal(seg.from, pose, `${e.id}: Sprung in der Vorschau`);
      assert.equal(seg.voice, null, 'Vorschau spricht nicht');
      pose = seg.to; t = seg.t1;
    }
    for (const ph of a.cycle) assert.ok(pv.segments.some((s) => s.to === ph.to), `${e.id}: Pose ${ph.to} fehlt in der Vorschau`);
    assert.ok(pv.total >= 6 && pv.total <= 40, `${e.id}: Vorschau dauert ${pv.total}s`);
    for (const [viewName, view] of Object.entries(a.views)) {
      for (let x = 0; x <= pv.total; x += 0.25) {
        const { seg, k } = sampleTimeline(pv, x);
        assert.deepEqual(checkPose(lerpPose(view.poses[seg.from], view.poses[seg.to], k), viewName, e.armElevation, e.position === 'boden' ? 6 : 1), [], `${e.id}/${viewName} Vorschau bei ${x}s`);
      }
    }
  }
});
