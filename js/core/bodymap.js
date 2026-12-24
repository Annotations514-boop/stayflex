// Körperkarte: Wo spürst du etwas, wie stark, und wie fühlt es sich an?
// Reine Daten und Funktionen. Die Bereiche hängen an Knochen des 3D-Modells (bones),
// damit die Markierungen im Bild genau dort sitzen, wo der Körperteil ist.

import { addDays } from './dates.js';

/**
 * side: Ansicht, in der der Bereich antippbar ist ('vorn' | 'hinten').
 * bones: ein Knochen oder zwei (dann die Mitte dazwischen). dx/dy verschieben die Markierung in Bildbreiten/-höhen (0..1).
 * area: Bereich der Übungsdatenbank, der bei Beschwerden geschont wird.
 */
export const REGIONS = [
  { id: 'kopf', name: 'Kopf', side: 'vorn', bones: ['Head'], dy: -0.082, area: null },
  { id: 'schulter-l', name: 'Schulter links', side: 'vorn', bones: ['L_UpperArm'], area: 'schultern' },
  { id: 'schulter-r', name: 'Schulter rechts', side: 'vorn', bones: ['R_UpperArm'], area: 'schultern' },
  { id: 'brust', name: 'Brust', side: 'vorn', bones: ['Spine2'], dy: 0.02, area: null },
  { id: 'bauch', name: 'Bauch', side: 'vorn', bones: ['Spine'], area: null },
  { id: 'ellbogen-l', name: 'Ellbogen links', side: 'vorn', bones: ['L_Forearm'], area: 'schultern' },
  { id: 'ellbogen-r', name: 'Ellbogen rechts', side: 'vorn', bones: ['R_Forearm'], area: 'schultern' },
  { id: 'hand-l', name: 'Hand links', side: 'vorn', bones: ['L_Hand'], area: null },
  { id: 'hand-r', name: 'Hand rechts', side: 'vorn', bones: ['R_Hand'], area: null },
  { id: 'leiste-l', name: 'Leiste links', side: 'vorn', bones: ['L_Thigh'], area: 'huefte' },
  { id: 'leiste-r', name: 'Leiste rechts', side: 'vorn', bones: ['R_Thigh'], area: 'huefte' },
  { id: 'oberschenkel-l', name: 'Oberschenkel links', side: 'vorn', bones: ['L_Thigh', 'L_Calf'], area: 'beine' },
  { id: 'oberschenkel-r', name: 'Oberschenkel rechts', side: 'vorn', bones: ['R_Thigh', 'R_Calf'], area: 'beine' },
  { id: 'knie-l', name: 'Knie links', side: 'vorn', bones: ['L_Calf'], area: 'beine' },
  { id: 'knie-r', name: 'Knie rechts', side: 'vorn', bones: ['R_Calf'], area: 'beine' },
  { id: 'fuss-l', name: 'Fuß links', side: 'vorn', bones: ['L_Foot'], area: 'beine' },
  { id: 'fuss-r', name: 'Fuß rechts', side: 'vorn', bones: ['R_Foot'], area: 'beine' },
  { id: 'nacken', name: 'Nacken', side: 'hinten', bones: ['Neck'], area: 'nacken' },
  { id: 'schulterblatt-l', name: 'Schulterblatt links', side: 'hinten', bones: ['L_Clavicle', 'Spine2'], dx: -0.05, dy: 0.008, area: 'schultern' },
  { id: 'schulterblatt-r', name: 'Schulterblatt rechts', side: 'hinten', bones: ['R_Clavicle', 'Spine2'], dx: 0.05, dy: 0.008, area: 'schultern' },
  { id: 'ruecken-oben', name: 'Oberer Rücken', side: 'hinten', bones: ['Spine2'], dy: 0.062, area: 'ruecken' },
  { id: 'ruecken-unten', name: 'Unterer Rücken', side: 'hinten', bones: ['Spine'], dy: 0.012, area: 'ruecken' },
  { id: 'gesaess-l', name: 'Gesäß links', side: 'hinten', bones: ['L_Thigh'], dy: 0.028, area: 'huefte' },
  { id: 'gesaess-r', name: 'Gesäß rechts', side: 'hinten', bones: ['R_Thigh'], dy: 0.028, area: 'huefte' },
  { id: 'beinrueck-l', name: 'Oberschenkel hinten links', side: 'hinten', bones: ['L_Thigh', 'L_Calf'], dy: 0.022, area: 'beine' },
  { id: 'beinrueck-r', name: 'Oberschenkel hinten rechts', side: 'hinten', bones: ['R_Thigh', 'R_Calf'], dy: 0.022, area: 'beine' },
  { id: 'wade-l', name: 'Wade links', side: 'hinten', bones: ['L_Calf', 'L_Foot'], area: 'beine' },
  { id: 'wade-r', name: 'Wade rechts', side: 'hinten', bones: ['R_Calf', 'R_Foot'], area: 'beine' },
];
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

export const KINDS = [
  ['ziehend', 'Ziehend'], ['stechend', 'Stechend'], ['dumpf', 'Dumpf'], ['steif', 'Steif'],
  ['verspannt', 'Verspannt'], ['kribbelnd', 'Kribbelnd'], ['brennend', 'Brennend'],
];
export const KIND_NAME = Object.fromEntries(KINDS);

/** Einträge eines Tages. */
export function entriesOn(state, date) {
  return (state.bodymap || []).filter((e) => e.date === date);
}

/** Eintrag speichern. Ein zweiter Eintrag für denselben Bereich am selben Tag ersetzt den ersten. Stärke 0 löscht. */
export function saveEntry(state, entry) {
  if (!REGION_BY_ID[entry.region]) return state;
  const rest = (state.bodymap || []).filter((e) => !(e.date === entry.date && e.region === entry.region));
  const intensity = Math.max(0, Math.min(10, Math.round(Number(entry.intensity) || 0)));
  const next = intensity > 0 ? [...rest, { date: entry.date, region: entry.region, intensity, kind: entry.kind || null }] : rest;
  return { ...state, bodymap: next.sort((a, b) => a.date.localeCompare(b.date) || a.region.localeCompare(b.region)) };
}

/** Bereiche der Übungsdatenbank, die heute geschont werden: ab Stärke 4 ganz, darunter nur sehr sanft. */
export function gateAreas(state, date, gentleFrom = 4) {
  const blocked = new Set(), gentle = new Set();
  for (const e of entriesOn(state, date)) {
    const area = REGION_BY_ID[e.region]?.area;
    if (!area) continue;
    (e.intensity >= gentleFrom ? blocked : gentle).add(area);
  }
  for (const a of blocked) gentle.delete(a);
  return { blocked: [...blocked], gentle: [...gentle], strongest: entriesOn(state, date).reduce((m, e) => Math.max(m, e.intensity), 0) };
}

/** Tage mit Einträgen, neueste zuerst. */
export function datesWithEntries(state) {
  return [...new Set((state.bodymap || []).map((e) => e.date))].sort().reverse();
}

/** Verlauf eines Bereichs über die letzten n Tage. Tage ohne Eintrag: null. */
export function regionSeries(state, region, today, n = 30) {
  const by = new Map((state.bodymap || []).filter((e) => e.region === region).map((e) => [e.date, e.intensity]));
  const out = [];
  for (let i = n - 1; i >= 0; i--) { const key = addDays(today, -i); out.push({ key, value: by.has(key) ? by.get(key) : null }); }
  return out;
}

/** Zwei Tage vergleichen: je Bereich die Stärke an Tag a und Tag b. Sortiert nach größter Veränderung. */
export function compareDates(state, a, b) {
  const map = new Map();
  for (const e of entriesOn(state, a)) map.set(e.region, { region: e.region, a: e.intensity, b: 0 });
  for (const e of entriesOn(state, b)) map.set(e.region, { ...(map.get(e.region) || { region: e.region, a: 0 }), b: e.intensity });
  return [...map.values()].map((r) => ({ ...r, diff: r.b - r.a })).sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff) || x.region.localeCompare(y.region));
}

/** Bereiche, die in den letzten n Tagen am häufigsten genannt wurden. */
export function frequentRegions(state, today, n = 30) {
  const from = addDays(today, -(n - 1));
  const count = new Map();
  for (const e of state.bodymap || []) if (e.date >= from && e.date <= today) count.set(e.region, (count.get(e.region) || 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([region, days]) => ({ region, days }));
}
