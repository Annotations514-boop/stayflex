// Auswahl nach Körperbereich. Reine Funktionen: aus der Zuordnung (js/data/focus.js) und den Übungen,
// die die App gerade anbietet, werden die Listen "Lockerung" und "Stärkung" eines Bereichs.
//
// Die Auswahl gibt nichts frei. Sie zeigt nur, was ohnehin angeboten wird (Einschränkungen, Belastbarkeit,
// Qualitätsprüfung), und zählt, was deshalb fehlt.

import { FOCUS_AREAS } from '../data/focus.js';
import { KRAFT_FAMILIES } from '../data/kraft.js';

const FAMILY = new Map(KRAFT_FAMILIES.map((f) => [f.id, f]));

export const focusArea = (id) => FOCUS_AREAS.find((a) => a.id === id) || null;

/**
 * Die Stufen einer Kraft-Familie, die angeboten werden, und die Stufe, mit der sie sich öffnet:
 * die gewählte, wenn sie passt, sonst die nächstleichtere, sonst die leichteste, die passt.
 */
export function familyChoice(offeredList, fam, wanted = 1) {
  const offered = new Map(offeredList.filter((e) => e.family === fam.id).map((e) => [e.level, e]));
  let open = null;
  for (let n = Math.min(3, wanted || 1); n >= 1 && !open; n--) open = offered.get(n) || null;
  if (!open) open = [...offered.values()].sort((a, b) => a.level - b.level)[0] || null;
  return { offered, open, total: fam.levels.length };
}

/**
 * Die Einträge eines Bereichs.
 * offered  Übungen, die die App anbietet (app.exercises())
 * active   alle aktiven, vollständig aufbereiteten Übungen (zum Zählen, was wegen der Einschränkungen fehlt)
 * levels   gewählte Stufe je Kraft-Familie (state.kraft.level)
 * Ergebnis: { area, lockern, staerken, hidden: { lockern, staerken } }
 * Eintrag: { type: 'uebung', id, ex } oder { type: 'familie', id, fam, open, offered, total }
 */
export function focusLists(areaId, { offered, active = offered, levels = {} }) {
  const area = focusArea(areaId);
  if (!area) return null;
  const byId = new Map(offered.map((e) => [e.id, e]));
  const activeIds = new Set(active.map((e) => e.id));
  const hidden = { lockern: 0, staerken: 0 };
  const build = (kind) => {
    const out = [];
    for (const id of area[kind]) {
      const fam = FAMILY.get(id);
      if (fam) {
        const choice = familyChoice(offered, fam, levels[fam.id]);
        if (choice.open) out.push({ type: 'familie', id, fam, ...choice });
        else if (fam.levels.some((x) => activeIds.has(x))) hidden[kind]++;
      } else if (byId.has(id)) out.push({ type: 'uebung', id, ex: byId.get(id) });
      else if (activeIds.has(id)) hidden[kind]++;
    }
    return out;
  };
  return { area, lockern: build('lockern'), staerken: build('staerken'), hidden };
}

/** Für die Übersicht: je Bereich, wie viele Einträge es zur Lockerung und zur Stärkung gibt, und eine Übung als Bild. */
export function focusOverview(ctx) {
  return FOCUS_AREAS.map((a) => {
    const l = focusLists(a.id, ctx);
    const first = l.lockern[0] || l.staerken[0] || null;
    return { area: a, lockern: l.lockern.length, staerken: l.staerken.length, preview: first ? (first.type === 'familie' ? first.open : first.ex) : null };
  });
}

/** Welche Liste zeigt die Auswahl "Beides", "Lockerung", "Stärkung"? */
export const kindsShown = (kind) => (kind === 'lockern' ? ['lockern'] : kind === 'staerken' ? ['staerken'] : ['lockern', 'staerken']);
