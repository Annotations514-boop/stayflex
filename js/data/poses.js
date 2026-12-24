// Grundposen der Figur. Winkel und Koordinaten: siehe js/core/rig.js.
// Das 3D-Studio (js/ui/studio.js) überträgt diese Winkel auf das Skelett des Modells.

/** Pose aus einer Grundpose ableiten. */
// Setzt eine Haltung einen Arm neu, ohne selbst etwas zur seitlichen Stellung zu sagen, gilt für diesen Arm wieder die Bewegungsebene:
// Die nach innen gedrehten Unterarme der Sitz-Grundhaltung (fs.faL / fs.faR, Hände auf den Oberschenkeln) vererben sich dann nicht.
export const P = (base, changes = {}) => {
  const out = { ...base, ...changes };
  if (!changes.fs && base.fs && (changes.aL || changes.aR)) {
    const fs = { ...base.fs };
    if (changes.aL) { delete fs.faL; delete fs.uaL; }
    if (changes.aR) { delete fs.faR; delete fs.uaR; }
    out.fs = fs;
  }
  return out;
};
/** Unterarme leicht nach innen: Die Hände liegen auf den Oberschenkeln statt daneben. Für Haltungen, die die Arme neu setzen und dort lassen. */
export const ON_THIGHS = { faL: 1.03, faR: 1.03 };

// Sitzen auf dem Stuhl, von der Seite. Hände ruhen auf den Oberschenkeln.
export const SIT_SIDE = {
  root: [125, 204], s1: 0, s2: 2, neck: 2, sh: [0, 0],
  aL: [188, 125], aR: [188, 125],
  lL: [90, 180, 90], lR: [90, 180, 90],
  fs: { ...ON_THIGHS },
};
// Wie oben, Arme hängen locker neben dem Körper.
export const SIT_SIDE_HANG = P(SIT_SIDE, { aL: [180, 178], aR: [180, 178] });

// Sitzen, von vorn. Die Oberschenkel zeigen zur Kamera und sind deshalb verkürzt.
export const SIT_FRONT = {
  root: [150, 192], s1: 0, s2: 0, neck: 0, sh: [0, 0],
  aL: [172, 200], aR: [188, 160],
  lL: [165, 180, 125], lR: [195, 180, 235],
  fs: { th: 0.2, ft: 0.6, fa: 0.7 },
};
export const SIT_FRONT_HANG = P(SIT_FRONT, { aL: [175, 178], aR: [185, 182], fs: { th: 0.2, ft: 0.6 } });

// Stehen, von vorn. Die Hände liegen auf einem Holm vor dem Körper und bleiben dort (grip).
export const STAND_FRONT = {
  root: [150, 153], s1: 0, s2: 0, neck: 0, sh: [0, 0],
  aL: [176, 180], aR: [184, 180],
  lL: [176, 180, 125], lR: [184, 180, 235],
  fs: { ft: 0.6, ua: 0.94, fa: 0.62 }, grip: true,
};

// Rückenlage, von der Seite. Kopf links, Knie aufgestellt, Arme neben dem Körper.
export const LIE_SIDE = {
  root: [165, 244], s1: 270, s2: 270, neck: 270, sh: [0, 0],
  aL: [92, 92], aR: [92, 92],
  lL: [45, 150, 90], lR: [45, 150, 90],
};

// Stehen, von der Seite. Die Hände liegen auf einem Holm vor dem Körper und bleiben dort (grip).
export const STAND_SIDE = {
  root: [150, 153], s1: 0, s2: 1, neck: 1, sh: [0, 0],
  aL: [168, 128], aR: [168, 128],
  lL: [180, 180, 90], lR: [180, 180, 90], grip: true,
};

// Ruhiges Stehen von vorn, Arme hängen. Für die Körperkarte und das Körperwissen.
export const STAND_NEUTRAL = {
  root: [150, 153], s1: 0, s2: 0, neck: 0, sh: [0, 0],
  aL: [170, 174], aR: [190, 186],
  lL: [177, 180, 125], lR: [183, 180, 235],
  fs: { ft: 0.6 },
};
