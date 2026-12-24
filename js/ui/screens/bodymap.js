// Körperkarte: Beschwerden direkt am Körper markieren, von vorn und von hinten, links und rechts getrennt.
// Je Bereich: Stärke 0 bis 10 und Art der Beschwerde. Dazu der Verlauf und der Vergleich zweier Tage.

import { h, s } from '../dom.js';
import { button, chips, painScale, segmented, section, backBar } from '../components.js';
import { bodyFigure } from '../bodyfigure.js';
import { REGIONS, REGION_BY_ID, KINDS, KIND_NAME, entriesOn, saveEntry, datesWithEntries, regionSeries, compareDates, frequentRegions } from '../../core/bodymap.js';
import { formatShort, formatDay } from '../../core/dates.js';

function spark(series) {
  const W = 120, H = 34;
  const x = (i) => 2 + (i * (W - 4)) / (series.length - 1), y = (v) => 3 + ((10 - v) * (H - 6)) / 10;
  const svg = s('svg', { class: 'funke', viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
  let d = '', prev = false;
  series.forEach((p, i) => { if (p.value == null) { prev = false; return; } d += `${prev ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)} `; prev = true; svg.append(s('circle', { cx: x(i), cy: y(p.value), r: 2.2, class: 'punkt-wert' })); });
  if (d) svg.prepend(s('path', { d, class: 'linie', fill: 'none' }));
  return svg;
}

/**
 * Die Figur zum Antippen mit Umschalter vorn/hinten. Steht auf der Körperkarte und direkt im Tagescheck-in.
 * edit öffnet die Eingabe (Stärke, Art) zu einem Bereich.
 */
export function bodyPicker(app) {
  const today = app.today();
  const v = app.ui.karte || (app.ui.karte = { side: 'vorn', a: null, b: null });
  const entries = entriesOn(app.state, today);
  const byRegion = Object.fromEntries(entries.map((e) => [e.region, e]));
  const spots = REGIONS.filter((r) => r.side === v.side).map((r) => ({ ...r, level: byRegion[r.id]?.intensity || 0 }));

  const edit = (region) => {
    const old = byRegion[region.id];
    const d = { intensity: old?.intensity ?? null, kind: old?.kind || null };
    const open = () => app.ask({
      title: region.name, onClose: () => app.closeDialog(),
      body: h('div', {},
        painScale({ id: 'kk-staerke', value: d.intensity, label: 'Wie stark?', onChange: (n) => { d.intensity = n; open(); } }),
        h('h3', { class: 'frage-titel' }, 'Wie fühlt es sich an?'),
        chips({ id: 'kk-art', label: 'Art der Beschwerde', value: d.kind, options: KINDS, onChange: (k) => { d.kind = d.kind === k ? null : k; open(); } })),
      actions: [
        { text: 'Speichern', id: 'kk-speichern', disabled: d.intensity == null, onClick: () => { app.closeDialog(); app.set((st) => saveEntry(st, { date: today, region: region.id, intensity: d.intensity, kind: d.kind })); } },
        old ? { text: 'Markierung entfernen', id: 'kk-entfernen', kind: 'leise', onClick: () => { app.closeDialog(); app.set((st) => saveEntry(st, { date: today, region: region.id, intensity: 0 })); } } : null,
      ].filter(Boolean), stacked: true,
    });
    open();
  };

  const fig = bodyFigure({ side: v.side, spots, onPick: edit, label: `Körper von ${v.side}. Tippe auf einen Bereich, um Beschwerden zu markieren.` });
  app.onCleanup(() => fig.destroy());

  const nodes = [
    segmented({ id: 'kk-seite', label: 'Ansicht', value: v.side, options: [['vorn', 'Von vorn'], ['hinten', 'Von hinten']], onChange: (x) => { v.side = x; app.render(); } }),
    h('div', { class: 'koerper-rahmen' }, fig.el,
      h('span', { class: 'koerper-seite links', 'aria-hidden': 'true' }, v.side === 'vorn' ? 'rechts' : 'links'),
      h('span', { class: 'koerper-seite rechts', 'aria-hidden': 'true' }, v.side === 'vorn' ? 'links' : 'rechts')),
  ];
  const list = entries.length ? h('ul', { class: 'bereich-liste', id: 'kk-liste' }, entries.map((e) => h('li', {},
    h('button', { type: 'button', class: 'link', id: `kk-zeile-${e.region}`, onClick: () => edit(REGION_BY_ID[e.region]) }, REGION_BY_ID[e.region].name),
    h('strong', {}, `${e.intensity} von 10${e.kind ? ' · ' + KIND_NAME[e.kind] : ''}`)))) : null;
  return { nodes, list, entries };
}

export function bodymapScreen(app) {
  const { state } = app;
  const today = app.today();
  const { nodes, list, entries } = bodyPicker(app);
  const v = app.ui.karte;

  const dates = datesWithEntries(state);
  if (!v.b || !dates.includes(v.b)) v.b = dates[0] || null;
  if (!v.a || !dates.includes(v.a) || v.a === v.b) v.a = dates.find((d) => d !== v.b) || null;
  // Verglichen wird immer der frühere mit dem späteren Tag, egal in welcher Reihenfolge gewählt wurde.
  const [d1, d2] = v.a && v.b ? [v.a, v.b].sort() : [null, null];
  const cmp = d1 ? compareDates(state, d1, d2) : [];
  const frequent = frequentRegions(state, today, 30).slice(0, 5);
  const dateSelect = (id, value, onChange, label) => h('select', { id, class: 'feld', 'aria-label': label, onChange: (e) => onChange(e.target.value) },
    dates.map((d) => h('option', { value: d, selected: d === value }, d === today ? 'Heute' : formatShort(d))));

  return h('div', { class: 'spalte' },
    backBar('Zurück', () => app.back('ich')),
    h('h1', {}, 'Körperkarte'),
    h('p', {}, 'Tippe auf die Stelle, an der du etwas spürst.'),
    ...nodes,
    section(`Heute markiert (${entries.length})`,
      list || h('p', { class: 'leer' }, 'Noch nichts markiert.'),
      entries.length ? h('p', { class: 'klein' }, 'Markierte Bereiche schont Stay Flex heute: ab Stärke 4 werden sie ausgelassen, darunter nur sehr sanft bewegt.') : null),
    section('Verlauf, 30 Tage',
      frequent.length ? h('ul', { class: 'bereich-liste verlauf-liste', id: 'kk-verlauf' }, frequent.map((f) => h('li', {},
        h('span', {}, h('strong', {}, REGION_BY_ID[f.region]?.name || f.region), h('span', { class: 'klein' }, ` an ${f.days} ${f.days === 1 ? 'Tag' : 'Tagen'}`)),
        spark(regionSeries(state, f.region, today, 30)))))
        : h('p', { class: 'leer' }, 'Sobald du an mehreren Tagen etwas markierst, siehst du hier, wie es sich entwickelt.')),
    section('Zwei Tage vergleichen',
      dates.length >= 2 ? [
        h('div', { class: 'vergleich-wahl' }, dateSelect('kk-tag-a', v.a, (x) => { v.a = x; app.render(); }, 'Erster Tag'), h('span', { 'aria-hidden': 'true' }, 'und'), dateSelect('kk-tag-b', v.b, (x) => { v.b = x; app.render(); }, 'Zweiter Tag')),
        h('ul', { class: 'bereich-liste', id: 'kk-vergleich' }, cmp.map((r) => h('li', {},
          h('span', {}, REGION_BY_ID[r.region]?.name || r.region),
          h('strong', { class: r.diff < 0 ? 'besser' : r.diff > 0 ? 'schlechter' : '' }, `${r.a} → ${r.b}${r.diff === 0 ? '' : r.diff < 0 ? ' (weniger)' : ' (mehr)'}`)))),
        h('p', { class: 'klein' }, `Links ${formatDay(d1)}, rechts ${d2 === today ? 'heute' : formatDay(d2)}. 0 heißt: an dem Tag nicht markiert.`)]
        : h('p', { class: 'leer' }, 'Dafür braucht es Einträge an mindestens zwei Tagen.')));
}
