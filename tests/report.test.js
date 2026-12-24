// Bericht, PDF-Ausgabe und Kalenderdatei.
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { EXERCISE_BY_ID } from '../js/data/exercises.js';
import { defaultState, saveCheckin, recordSession, saveAnamnese, pauseExercise } from '../js/core/state.js';
import { buildReport, reportToText, reportToPdf, remindersToIcs } from '../js/core/report.js';

function sample() {
  let s = defaultState();
  s = saveAnamnese(s, { ruecken_ort: ['unten'], ruecken_staerke: 4, leiste_wann: ['gehen', 'bein-anheben'], diagnose: 'ja', diagnose_text: 'Noch offen – Überweisung „Orthopädie“ läuft' }, '2026-01-02');
  for (let i = 0; i < 40; i++) s = saveCheckin(s, { date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`, pain: i % 6, moods: ['ruecken', 'verspannt'], areas: [], note: '' });
  s = recordSession(s, { id: 'a', date: '2026-01-20', program: 'Kurze Bewegungspause', items: [{ id: 'nacken-neigen', seconds: 64 }], seconds: 64, pre: { pain: 2 }, post: { pain: 3 }, completed: true, tolerated: false });
  s = pauseExercise(s, 'nacken-neigen', '2026-01-20', 'schmerz');
  return s;
}

test('Übersicht enthält Angaben, Tagesform, Einheiten und Pausiertes', () => {
  const text = reportToText(buildReport(sample(), '2026-01-28', EXERCISE_BY_ID));
  for (const part of ['Unten, im Kreuz', 'Wenn ich das Bein anhebe', 'Schmerz 5/10', 'Kopf sanft zur Seite neigen', 'nicht gut vertragen', 'keine Diagnose']) {
    assert.ok(text.includes(part), `fehlt: ${part}`);
  }
});

test('PDF ist gültig, mehrseitig und enthält den Text samt Umlauten', (t) => {
  const report = buildReport(sample(), '2026-01-28', EXERCISE_BY_ID);
  const bytes = reportToPdf(report);
  assert.equal(String.fromCharCode(...bytes.slice(0, 8)), '%PDF-1.4');
  const path = '/tmp/mova-test.pdf';
  writeFileSync(path, bytes);
  let out;
  try { out = execFileSync('pdftotext', ['-layout', path, '-'], { encoding: 'utf8' }); } catch { t.skip('pdftotext nicht installiert'); return; }
  assert.match(out, /Übersicht deiner Angaben/);
  assert.match(out, /Überweisung „Orthopädie“ läuft/);
  assert.match(out, /Seite 2 von/);
});

test('Kalenderdatei enthält nur eingeschaltete Erinnerungen', () => {
  const r = { morgen: { on: true, time: '07:30' }, pause: { on: false, time: '11:00' }, abend: { on: true, time: '20:15' } };
  const ics = remindersToIcs(r, '2026-01-28');
  assert.equal(ics.count, 2);
  assert.match(ics.text, /DTSTART:20260128T073000/);
  assert.match(ics.text, /DTSTART:20260128T201500/);
  assert.ok(!ics.text.includes('T110000'));
  assert.match(ics.text, /RRULE:FREQ=DAILY/);
});
