// Verlauf: Woche und Monat, Trainingsdauer und Häufigkeit, Wohlbefinden, Beweglichkeit,
// Meilensteine und die Trainingshistorie. Ohne Druck: keine Serien, nichts, was Pausen bestraft.

import { removeOwnSession } from '../../core/state.js';
import { h, s } from '../dom.js';
import { icon } from '../icons.js';
import { section, segmented, stat, linkRow, iconButton, backBar } from '../components.js';
import { calendarMonth, painSeries, milestones, weekOverview, periodSummary, minutesByWeek, mobilitySeries, history, stats } from '../../core/progress.js';
import { frequentRegions, REGION_BY_ID } from '../../core/bodymap.js';
import { keyToDate, monthName, formatShort, dayKey } from '../../core/dates.js';

/** Liniendiagramm für Werte je Tag. Fehlende Tage werden nicht überbrückt. */
function lineChart(series, { max, ticks, label, id }) {
  const W = 320, H = 150, L = 30, R = 10, T = 12, B = 26;
  const x = (i) => L + (i * (W - L - R)) / (series.length - 1);
  const y = (v) => T + ((max - v) * (H - T - B)) / max;
  const pts = series.map((p, i) => (p.value == null ? null : [x(i), y(p.value)]));
  const known = pts.filter(Boolean);
  const text = series.filter((p) => p.value != null).map((p) => `${formatShort(p.key)}: ${Math.round(p.value * 10) / 10}`).join(', ') || 'Noch keine Angaben.';
  const svg = s('svg', { class: 'diagramm', id, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${label}. ${text}` });
  for (const [v, t] of ticks) svg.append(s('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'gitter' }), s('text', { x: L - 8, y: y(v) + 4, class: 'achse', 'text-anchor': 'end' }, t));
  svg.append(s('text', { x: L, y: H - 6, class: 'achse' }, formatShort(series[0].key)), s('text', { x: W - R, y: H - 6, class: 'achse', 'text-anchor': 'end' }, 'heute'));
  let d = '';
  pts.forEach((p, i) => { if (p) d += `${i > 0 && pts[i - 1] ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)} `; });
  if (d) svg.append(s('path', { d, class: 'linie', fill: 'none' }));
  known.forEach((p, i) => svg.append(s('circle', { cx: p[0], cy: p[1], r: i === known.length - 1 ? 5.5 : 3.5, class: i === known.length - 1 ? 'punkt-letzter' : 'punkt-wert' })));
  return svg;
}

/** Säulen: ein Wert je Abschnitt. */
function barChart(items, { label, id, unit = 'Min' }) {
  const W = 320, H = 150, L = 8, R = 8, T = 22, B = 26;
  const max = Math.max(5, ...items.map((i) => i.value));
  const bw = (W - L - R) / items.length;
  const svg = s('svg', { class: 'diagramm', id, viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${label}. ${items.map((i) => `${i.long || i.label}: ${i.value} ${unit}`).join(', ')}` });
  items.forEach((it, i) => {
    const hgt = it.value ? Math.max(4, (it.value / max) * (H - T - B)) : 2;
    const x = L + i * bw + bw * 0.18, w = bw * 0.64, y = H - B - hgt;
    svg.append(s('rect', { x, y, width: w, height: hgt, rx: Math.min(6, w / 2), class: ['saeule', it.now && 'jetzt', !it.value && 'leer'].filter(Boolean).join(' ') }));
    if (it.value) svg.append(s('text', { x: x + w / 2, y: y - 6, class: 'achse wert', 'text-anchor': 'middle' }, String(it.value)));
    svg.append(s('text', { x: x + w / 2, y: H - 8, class: ['achse', it.now && 'jetzt'].filter(Boolean).join(' '), 'text-anchor': 'middle' }, it.label));
  });
  return svg;
}

export function progressScreen(app) {
  const { state } = app;
  const today = app.today();
  const now = keyToDate(today);
  const v = app.ui.verlauf || (app.ui.verlauf = { span: 'woche' });
  const cal = app.ui.cal || (app.ui.cal = { y: now.getFullYear(), m: now.getMonth() });
  const week = weekOverview(state, today);
  const isCurrent = cal.y === now.getFullYear() && cal.m === now.getMonth();
  const month = periodSummary(state, dayKey(new Date(cal.y, cal.m, 1, 12)), dayKey(new Date(cal.y, cal.m + 1, 0, 12)));
  const sum = v.span === 'woche' ? week : month;
  const cells = calendarMonth(state, cal.y, cal.m, today);
  const move = (n) => { const d = new Date(cal.y, cal.m + n, 1); cal.y = d.getFullYear(); cal.m = d.getMonth(); app.render(); };
  const pain = painSeries(state, today, 14).map((p) => ({ key: p.key, value: p.pain }));
  const mob = mobilitySeries(state, today, 30);
  const weeks = minutesByWeek(state, today, 8);
  const ms = milestones(state, today);
  const all = stats(state, today);
  const hist = history(state, 30);
  const regions = frequentRegions(state, today, 30).slice(0, 4);

  return h('div', { class: 'spalte' },
    backBar('Zurück', () => app.back('menue')),
    h('h1', {}, 'Verlauf'),
    segmented({ id: 'spanne', label: 'Zeitraum', value: v.span, options: [['woche', 'Woche'], ['monat', 'Monat']], onChange: (x) => { v.span = x; app.render(); } }),
    h('div', { class: 'zahlen', id: 'zahlen' },
      stat(sum.sessions, sum.sessions === 1 ? 'Einheit' : 'Einheiten', 'zahl-einheiten'),
      stat(sum.minutes, 'Minuten', 'zahl-minuten'),
      stat(sum.activeDays, sum.activeDays === 1 ? 'Tag' : 'Tage', 'zahl-tage')),
    v.span === 'woche'
      ? section('Diese Woche', barChart(week.days.map((d) => ({ label: d.label, long: formatShort(d.key), value: d.minutes, now: d.today })), { label: 'Minuten je Tag in dieser Woche', id: 'wochen-diagramm' }))
      : section(null,
          h('div', { class: 'kal-kopf' },
            h('button', { type: 'button', class: 'rund', id: 'kal-zurueck', 'aria-label': 'Vorheriger Monat', onClick: () => move(-1) }, icon('zurueck', 20)),
            h('h2', { 'aria-live': 'polite' }, `${monthName(cal.m)} ${cal.y}`),
            h('button', { type: 'button', class: 'rund', id: 'kal-vor', 'aria-label': 'Nächster Monat', disabled: isCurrent, onClick: () => move(1) }, icon('weiter', 20))),
          h('div', { class: 'kalender', id: 'kalender', role: 'grid', 'aria-label': `Kalender ${monthName(cal.m)} ${cal.y}` },
            ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => h('span', { class: 'kal-tag-name', 'aria-hidden': 'true' }, d)),
            cells.map((c) => c === null ? h('span', {}) : h('span', {
              class: ['kal-tag', c.done && 'gemacht', c.checkin && !c.done && 'notiert', c.today && 'heute', c.future && 'zukunft'], role: 'gridcell',
              'aria-label': `${c.day}. ${monthName(cal.m)}${c.done ? ', Einheit gemacht' : c.checkin ? ', Tagesform notiert' : ''}` }, String(c.day)))),
          h('p', { class: 'legende klein' }, h('span', { class: 'kal-muster gemacht' }), 'Einheit gemacht', h('span', { class: 'kal-muster notiert' }), 'Tagesform notiert')),
    section('Trainingsdauer, 8 Wochen',
      barChart(weeks.map((w, i) => ({ label: i === weeks.length - 1 ? 'jetzt' : formatShort(w.from).replace(/\.$/, ''), long: `Woche ab ${formatShort(w.from)}`, value: w.minutes, now: i === weeks.length - 1 })), { label: 'Minuten je Woche', id: 'dauer-diagramm' }),
      h('p', { class: 'klein' }, `Insgesamt ${all.sessions} ${all.sessions === 1 ? 'Einheit' : 'Einheiten'} an ${all.activeDays} ${all.activeDays === 1 ? 'Tag' : 'Tagen'}, ${all.minutes} Minuten.`)),
    section('Wohlbefinden, 14 Tage',
      pain.some((p) => p.value != null) ? [lineChart(pain, { max: 10, ticks: [[0, '0'], [5, '5'], [10, '10']], label: 'Schmerz der letzten 14 Tage', id: 'schmerz-diagramm' }), h('p', { class: 'klein' }, 'Schmerz aus deiner Tagesform. 0 = keiner, 10 = sehr stark.')] : h('p', { class: 'leer' }, 'Noch keine Angaben. Sie kommen aus dem täglichen Check-in.')),
    section('Beweglichkeit, 30 Tage',
      mob.some((p) => p.value != null) ? [lineChart(mob, { max: 5, ticks: [[1, 'steif'], [3, ''], [5, 'frei']], label: 'Beweglichkeit, eigene Einschätzung, 30 Tage', id: 'beweglichkeit-diagramm' }), h('p', { class: 'klein' }, 'Deine eigene Einschätzung nach den Einheiten. Keine Messung.')] : h('p', { class: 'leer' }, 'Nach einer Einheit kannst du angeben, wie beweglich du dich fühlst. Hier siehst du dann den Verlauf.')),
    section('Körperkarte',
      regions.length ? h('ul', { class: 'bereich-liste' }, regions.map((r) => h('li', {}, h('span', {}, REGION_BY_ID[r.region]?.name || r.region), h('strong', {}, `an ${r.days} ${r.days === 1 ? 'Tag' : 'Tagen'}`)))) : null,
      h('div', { class: 'reihen' }, linkRow('verlauf-koerperkarte', 'Körperkarte öffnen', 'Beschwerden markieren und Tage vergleichen', () => app.go('koerperkarte'), { ic: 'koerper' }))),
    section('Meilensteine',
      h('ul', { class: 'meilensteine' }, ms.map((m) => h('li', { class: m.reached ? 'erreicht' : 'offen' },
        h('span', { class: 'ms-zeichen', 'aria-hidden': 'true' }, m.reached ? icon('haken', 20) : null),
        h('span', {}, h('strong', {}, m.title), h('span', { class: 'klein' }, m.reached ? m.text : 'Kommt, wenn es so weit ist.')))))),
    section('Trainingshistorie',
      hist.length ? h('ul', { class: 'historie', id: 'historie' }, hist.map((se) => h('li', { class: se.own ? 'eigen' : null },
        h('span', { class: 'hist-tag' }, formatShort(se.date)),
        h('span', { class: 'reihe-text' }, h('strong', {}, se.program || 'Einheit'), h('span', { class: 'klein' }, se.own ? `Eigene Einheit${se.speed ? ` · ${String(se.speed).replace('.', ',')} km/h` : ''}${se.kcal ? ` · etwa ${se.kcal} kcal` : ''}` : `${se.items.map((i) => app.ex(i.id)?.name).filter(Boolean).join(', ') || 'ohne Übungen'}`)),
        h('span', { class: 'hist-min' }, se.completed ? `${Math.max(1, Math.round((se.seconds || 0) / 60))} Min` : 'beendet'),
        se.own ? iconButton('muell', `${se.program} vom ${formatShort(se.date)} entfernen`, () => app.ask({ title: 'Eintrag entfernen?', text: `${se.program}, ${Math.max(1, Math.round((se.seconds || 0) / 60))} Minuten am ${formatShort(se.date)}.`, art: 'warn', actions: [
          { text: 'Behalten', kind: 'leise', onClick: () => app.closeDialog() },
          { text: 'Entfernen', kind: 'warn', id: 'eigene-weg-ja', onClick: () => { app.closeDialog(); app.set((s) => removeOwnSession(s, se.id)); } }] }), { id: `eigene-weg-${se.id}`, size: 18 }) : null)))
        : h('p', { class: 'leer' }, 'Noch keine Einheit. Starte eine auf der Startseite, dann steht sie hier.')));
}
