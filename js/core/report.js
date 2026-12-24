// Übersicht über die eigenen Angaben, Kalender-Erinnerungen und eine kleine PDF-Ausgabe.
// Alles reine Funktionen: Sie erzeugen nur Text oder Bytes und senden nichts irgendwohin.

import { ANAMNESE, MOODS, SCHMERZ_ORTE, BEREICH_NAME } from '../data/texts.js';
import { REGION_BY_ID, KIND_NAME } from './bodymap.js';
import { stats } from './progress.js';
import { formatDay, formatShort, addDays } from './dates.js';

const moodText = (id) => MOODS.find((m) => m.id === id)?.text || id;
const ortText = (id) => SCHMERZ_ORTE.find((o) => o.id === id)?.text || id;

/** @returns {{title:string, date:string, sections:{heading:string, lines:string[]}[]}} */
export function buildReport(state, today, exerciseById) {
  const sections = [];
  sections.push({ heading: 'Hinweis', lines: [
    'Diese Übersicht wurde von der Nutzerin oder dem Nutzer selbst in der App Stay Flex erfasst.',
    'Sie enthält keine Diagnose.' ] });

  const ana = [];
  for (const group of ANAMNESE) {
    for (const q of group.fragen) {
      const v = state.anamnese[q.id];
      if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
      let answer;
      if (q.typ === 'skala') answer = `${v} von 10`;
      else if (q.typ === 'text') answer = String(v);
      else {
        const label = (val) => q.optionen.find((o) => o[0] === val)?.[1] || val;
        answer = Array.isArray(v) ? v.map(label).join('; ') : label(v);
      }
      ana.push(`${q.text} ${answer}`);
    }
  }
  if (ana.length) sections.push({ heading: `Angaben zu den Beschwerden${state.anamneseDate ? ` (vom ${formatShort(state.anamneseDate)})` : ''}`, lines: ana });

  const from = addDays(today, -29);
  const checkins = state.checkins.filter((ci) => ci.date >= from && ci.date <= today);
  if (checkins.length) {
    const avg = checkins.reduce((sum, ci) => sum + Number(ci.pain || 0), 0) / checkins.length;
    sections.push({ heading: 'Tagesform der letzten 30 Tage', lines: [
      `${checkins.length} Einträge. Schmerz im Mittel: ${avg.toFixed(1).replace('.', ',')} von 10.`,
      ...checkins.map((ci) => {
        const parts = [`${formatShort(ci.date)} Schmerz ${ci.pain}/10`];
        if (ci.moods?.length) parts.push(ci.moods.map(moodText).join('; '));
        if (ci.areas?.length) parts.push(`Ort: ${ci.areas.map(ortText).join(', ')}`);
        if (ci.note) parts.push(`Notiz: ${ci.note}`);
        return parts.join(' | ');
      }) ] });
  }

  const body = (state.bodymap || []).filter((e) => e.date >= from && e.date <= today);
  if (body.length) {
    const days = [...new Set(body.map((e) => e.date))];
    sections.push({ heading: 'Körperkarte der letzten 30 Tage', lines: days.map((d) =>
      `${formatShort(d)} ${body.filter((e) => e.date === d).map((e) => `${REGION_BY_ID[e.region]?.name || e.region} ${e.intensity}/10${e.kind ? ` (${KIND_NAME[e.kind] || e.kind})` : ''}`).join(', ')}`) });
  }

  const l = state.limits;
  if (l) {
    const lim = [l.arms === 'keine' ? 'Arme nicht heben' : l.arms === 'frei' ? 'Arme ohne Grenze' : 'Arme nur unter Schulterhöhe'];
    if (l.noLying) lim.push('keine Übungen im Liegen');
    if (l.noStanding) lim.push('keine Übungen im Stehen');
    if (l.avoidAreas?.length) lim.push(`ausgelassene Bereiche: ${l.avoidAreas.map((a) => BEREICH_NAME[a] || a).join(', ')}`);
    lim.push(l.maxIntensity === 1 ? 'nur sehr sanfte Übungen' : 'Übungen bis „sanft aktiv“');
    sections.push({ heading: 'Selbst hinterlegte Einschränkungen', lines: lim });
  }

  const sessions = state.sessions.filter((se) => se.date >= from && se.date <= today);
  if (sessions.length) {
    sections.push({ heading: 'Einheiten der letzten 30 Tage', lines: sessions.map((se) => {
      const names = se.items.map((i) => exerciseById[i.id]?.name || i.id).join(', ');
      const parts = [`${formatShort(se.date)} ${se.program}`, `${Math.max(1, Math.round((se.seconds || 0) / 60))} Min.`, se.own ? `eigene Einheit${se.kcal ? `, grob geschätzt ${se.kcal} kcal` : ''}` : names];
      if (se.pre) parts.push(`Schmerz vorher ${se.pre.pain}/10`);
      if (se.post) parts.push(`nachher ${se.post.pain}/10`);
      if (se.post?.mobility) parts.push(`Beweglichkeit ${se.post.mobility}/5 (eigene Einschätzung)`);
      if (!se.completed) parts.push('abgebrochen');
      if (se.tolerated === false) parts.push('nicht gut vertragen');
      return parts.join(' | ');
    }) });
  }

  const paused = Object.entries(state.paused || {});
  if (paused.length) {
    sections.push({ heading: 'Pausierte Übungen (nicht gut vertragen)', lines: paused.map(([id, p]) => `${exerciseById[id]?.name || id}, seit ${formatShort(p.date)}`) });
  }

  const st = stats(state, today);
  sections.push({ heading: 'Zusammenfassung', lines: [
    `${st.sessions} abgeschlossene Einheiten an ${st.activeDays} Tagen, zusammen etwa ${st.minutes} Minuten.` ] });

  return { title: 'Stay Flex: Übersicht deiner Angaben', date: `Erstellt am ${formatDay(today)} ${today.slice(0, 4)}`, sections };
}

export function reportToText(report) {
  const out = [report.title, report.date, ''];
  for (const sec of report.sections) {
    out.push(sec.heading.toUpperCase());
    out.push(...sec.lines);
    out.push('');
  }
  return out.join('\n');
}

/** Kalenderdatei mit täglichen Erinnerungen für die eingeschalteten Zeitfenster. */
export function remindersToIcs(reminders, today) {
  const names = { morgen: 'Stay Flex: Guten-Morgen-Mobilisierung', pause: 'Stay Flex: kurze Bewegungspause', abend: 'Stay Flex: abendliche Lockerung' };
  const d = today.replaceAll('-', '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Stay Flex//Erinnerungen//DE', 'CALSCALE:GREGORIAN'];
  let count = 0;
  for (const [key, r] of Object.entries(reminders)) {
    if (!r.on || !/^\d{2}:\d{2}$/.test(r.time)) continue;
    count++;
    const t = r.time.replace(':', '') + '00';
    lines.push('BEGIN:VEVENT', `UID:mova-${key}@mova.local`, `DTSTAMP:${d}T000000Z`, `DTSTART:${d}T${t}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY',
      `SUMMARY:${names[key] || 'Stay Flex'}`, 'DESCRIPTION:Drei Minuten für dich. Nur wenn es heute passt.',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${names[key] || 'Stay Flex'}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return { count, text: lines.join('\r\n') + '\r\n' };
}

// ---------------------------------------------------------------------------------------------
// Kleine PDF-Ausgabe: nur Text, A4, Standardschrift Helvetica. Kommt ohne Bibliothek und ohne Internet aus.

const WIN = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };
function winAnsiHex(str) {
  let hex = '';
  for (const ch of str) {
    let code = ch.codePointAt(0);
    if (WIN[ch]) code = WIN[ch];
    else if (code > 255 || (code >= 0x80 && code < 0xA0) || code < 0x20) code = 0x3F;
    hex += code.toString(16).padStart(2, '0');
  }
  return hex;
}
// Grobe Zeichenbreiten für Helvetica in Tausendstel der Schriftgröße. Eher zu breit als zu schmal geschätzt.
function charWidth(ch) {
  if (' .,:;!|\'ijl'.includes(ch)) return 290;
  if ('ftrI()[]/-'.includes(ch)) return 350;
  if ('mMW'.includes(ch)) return 900;
  if ('wABCDGHKNOQRSUVXYÄÖÜ'.includes(ch)) return 740;
  if (ch >= 'A' && ch <= 'Z') return 680;
  return 570;
}
const textWidth = (str, size, bold) => [...str].reduce((w, ch) => w + charWidth(ch), 0) * size / 1000 * (bold ? 1.06 : 1);

function wrap(str, size, bold, maxWidth) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (let word of words) {
    while (textWidth(word, size, bold) > maxWidth) { // überlange Wörter hart trennen
      let cut = word.length - 1;
      while (cut > 1 && textWidth(word.slice(0, cut), size, bold) > maxWidth) cut--;
      if (line) { lines.push(line); line = ''; }
      lines.push(word.slice(0, cut));
      word = word.slice(cut);
    }
    const trial = line ? `${line} ${word}` : word;
    if (textWidth(trial, size, bold) <= maxWidth) line = trial;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

/** @returns {Uint8Array} PDF-Datei */
export function reportToPdf(report) {
  const W = 595, H = 842, M = 56, maxW = W - 2 * M;
  const pages = [[]];
  let y = H - M;
  const put = (text, size, bold, gapBefore = 0) => {
    for (const [i, line] of wrap(text, size, bold, maxW).entries()) {
      const lead = size * 1.42;
      y -= (i === 0 ? gapBefore : 0) + lead;
      if (y < M + 20) { pages.push([]); y = H - M - lead; }
      pages[pages.length - 1].push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${M} ${y.toFixed(1)} Td <${winAnsiHex(line)}> Tj ET`);
    }
  };
  put(report.title, 16, true);
  put(report.date, 10, false, 2);
  for (const sec of report.sections) {
    put(sec.heading, 12, true, 14);
    for (const line of sec.lines) put(line, 10, false, 2);
  }

  const objs = [];
  const add = (body) => { objs.push(body); return objs.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add('PAGES');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = [];
  pages.forEach((ops, i) => {
    const footer = `BT /F1 8 Tf ${M} 34 Td <${winAnsiHex(`Stay Flex | ${report.date} | Seite ${i + 1} von ${pages.length}`)}> Tj ET`;
    const stream = [...ops, footer].join('\n');
    const content = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${content} 0 R >>`));
  });
  objs[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((body, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${body}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}
