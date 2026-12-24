// Der Übungskatalog, wie ihn die App benutzt: die eingebauten Übungen, darüber die Änderungen aus der
// Inhaltsverwaltung (state.content) und eigene Übungen.
//
// So lassen sich Texte, Kategorie, Schwierigkeit, Wiederholungen und Status ändern und neue Übungen anlegen,
// ohne den Programmcode anzufassen. Eine eigene Übung übernimmt die Bewegung einer vorhandenen Übung
// (template) und bekommt eigene Texte.

import { EXERCISES, CATEGORIES } from '../data/exercises.js';
import { buildTimeline } from './timeline.js';
import { isComplete } from './audit.js';
import { KRAFT_SUBS } from '../data/kraft.js';

/** Felder, die sich in der Inhaltsverwaltung ändern lassen. */
export const EDITABLE = ['name', 'description', 'goal', 'startPosition', 'steps', 'category', 'intensity', 'repetitions', 'breathing', 'status', 'reps'];

const BASE_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

function withChanges(ex, o = {}) {
  const out = { ...ex };
  for (const k of EDITABLE) {
    if (k === 'reps' || o[k] == null || o[k] === '') continue;
    out[k] = Array.isArray(o[k]) ? o[k].filter(Boolean) : o[k];
  }
  if (!Array.isArray(out.steps) || !out.steps.length) out.steps = ex.steps;
  out.intensity = out.intensity === 2 || out.intensity === '2' ? 2 : 1;
  out.status = out.status === 'deaktiviert' ? 'deaktiviert' : 'aktiv';
  const reps = Math.round(Number(o.reps));
  if (reps >= 1 && reps <= 20 && reps !== ex.animation.reps) {
    out.animation = { ...ex.animation, reps };
    out.durationSec = buildTimeline(out).total;
  }
  return out;
}

let memo = { content: null, all: null, byId: null };

function build(content) {
  const c = content || {};
  const all = EXERCISES.map((ex) => (c.overrides?.[ex.id] ? { ...withChanges(ex, c.overrides[ex.id]), changed: true } : ex));
  for (const cu of c.custom || []) {
    const tpl = BASE_BY_ID[cu.template];
    if (!tpl || !cu.id || BASE_BY_ID[cu.id]) continue;
    all.push({ ...withChanges(tpl, cu), id: cu.id, custom: true, template: tpl.id, alternatives: [tpl.id], also: [] });
  }
  return { all, byId: Object.fromEntries(all.map((e) => [e.id, e])) };
}

function get(state) {
  const content = state?.content || null;
  if (memo.content !== content || !memo.all) memo = { content, ...build(content) };
  return memo;
}

/** Alle Übungen samt deaktivierter (für die Inhaltsverwaltung). */
export const allExercises = (state) => get(state).all;
/** Übungen, die in der App erscheinen: nicht deaktiviert und vollständig aufbereitet (core/audit.js). */
export const activeExercises = (state) => get(state).all.filter((e) => e.status !== 'deaktiviert' && isComplete(e));
/** Übung nach id, auch deaktivierte (alte Einheiten sollen ihren Namen behalten). */
export const exerciseById = (state) => get(state).byId;
/** Bewegungsvorlagen: die eingebauten Übungen, deren Animation eine eigene Übung übernehmen kann. */
export const templates = () => EXERCISES;

/** Kategorien: die festen und die selbst angelegten. */
export function categoriesOf(state) {
  const own = (state?.content?.categories || []).filter((c) => c && c.id && c.name && !CATEGORIES.some((k) => k.id === c.id));
  return [...CATEGORIES, ...own];
}
export function categoryName(state, id) {
  return categoriesOf(state).find((c) => c.id === id)?.name || KRAFT_SUBS.find((c) => c.id === id)?.name || id;
}

export const slug = (text) => String(text).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'eintrag';
