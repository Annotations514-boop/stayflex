// Hinweise im Bild: Welche Körperbereiche sind in einem Abschnitt der Bewegung beteiligt?
// Daraus zeichnet das Studio eine dezente farbige Fläche HINTER der Figur (studio.js, drawHalos),
// damit der Bereich auffällt, ohne dass etwas die Figur verdeckt.
// Kleine Datei ohne 3D-Bibliothek, damit auch Werkzeuge und Tests sie laden können.

/** Bereich -> Stellen am Skelett (ein Knochen oder die Mitte zweier Knochen) und Radius in Metern. */
export const HALO = {
  nacken: { r: 0.15, spots: [['Neck']] },
  schultern: { r: 0.13, spots: [['L_UpperArm'], ['R_UpperArm']] },
  schulterL: { r: 0.13, spots: [['L_UpperArm']] },
  arme: { r: 0.12, spots: [['L_Forearm'], ['R_Forearm']] },
  ruecken: { r: 0.2, spots: [['Spine1']] },
  'ruecken-oben': { r: 0.18, spots: [['Spine2']] },
  'ruecken-unten': { r: 0.18, spots: [['Spine']] },
  bauch: { r: 0.19, spots: [['Spine']] },
  huefte: { r: 0.15, spots: [['L_Thigh'], ['R_Thigh']] },
  beine: { r: 0.14, spots: [['L_Thigh', 'L_Calf'], ['R_Thigh', 'R_Calf']] },
  beinL: { r: 0.14, spots: [['L_Calf']] },
  beinR: { r: 0.14, spots: [['R_Calf']] },
  unterschenkel: { r: 0.13, spots: [['L_Calf', 'L_Foot'], ['R_Calf', 'R_Foot']] },
  fuesse: { r: 0.12, spots: [['L_Foot'], ['R_Foot']] },
};

const isBreath = (ex) => ex.category === 'atmung';

/** Bereiche, die in diesem Abschnitt hervorgehoben werden. Ohne Angabe im Abschnitt: die Bereiche der Übung. */
export function regionsFor(ex, seg) {
  if (seg && seg.active && seg.active.length) return seg.active.filter((r) => HALO[r]);
  if (isBreath(ex)) return ['bauch'];
  const fromAreas = (ex.areas || []).filter((r) => HALO[r]);
  return fromAreas.length ? fromAreas.slice(0, 2) : ['bauch'];
}

/** Übung ohne Körperbewegung (Wahrnehmungsübung): Die Figur bleibt in einer Haltung. */
export const isStill = (ex) => ex.animation.cycle.every((step) => step.to === ex.animation.intro.pose);

/** Atem- und Ruheübungen zeigen den Atem als größer und kleiner werdende Fläche. */
export const pulses = (ex) => isBreath(ex) || isStill(ex);

/**
 * Flächen für das Studio. pulse 0..1 lässt die Fläche mit dem Atem größer und kleiner werden.
 * @returns {{bones:string[], r:number}[]}
 */
export function halosFor(ex, seg, pulse = null) {
  const out = [];
  const grow = isStill(ex) ? 1.5 : 1.1;
  for (const name of regionsFor(ex, seg)) {
    const h = HALO[name];
    const scale = grow * (pulse == null ? 1 : 0.75 + 0.6 * pulse);
    for (const bones of h.spots) out.push({ bones, r: h.r * scale });
  }
  return out;
}
