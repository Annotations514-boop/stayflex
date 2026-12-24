// Haltungen der Figur als Daten: Jeder Körperabschnitt hat einen Winkel in einer Ebene.
// Das 3D-Studio (js/ui/studio.js) überträgt diese Winkel auf das Skelett des Modells.
// Die Funktionen hier rechnen dieselbe Haltung als einfache Gliederkette in 2D nach. Damit prüfen die Tests
// jede Übung, ohne einen Browser zu brauchen: Kein Arm geht höher, als die Übung angibt, kein Knie knickt falsch.
//
// Winkel in Grad: 0 = zeigt nach oben, 90 = nach vorn (Seitenansicht) bzw. zur linken Körperseite (Frontansicht),
// 180 = nach unten, 270 = nach hinten bzw. zur rechten Körperseite.
//
// Pose:
//   root  [x,y]  Becken
//   s1, s2       unterer und oberer Rücken
//   neck         Hals und Kopf
//   sh    [dx,dy] Verschiebung der Schultern (Heben, Kreisen)
//   aL, aR [Oberarm, Unterarm]
//   lL, lR [Oberschenkel, Unterschenkel, Fuß]
//   fs    {th, sh, ft, ua, fa}  Verkürzung in der Frontansicht (Glied zeigt zur Kamera)
//   belly 0..1   Bauch hebt sich beim Einatmen
//   tw    [Brust, Kopf]  Drehung um die Längsachse in Grad (nur in 3D sichtbar), positiv = nach links
//   grip  true | 'L' | 'R'   Hände bleiben, wo sie in der Ausgangshaltung sind: am Holm, an der Wand oder am Boden

export const LEN = { s1: 34, s2: 38, neck: 12, head: 15, ua: 36, fa: 34, th: 50, sh: 48, ft: 18 };
export const FLOOR_Y = 258;
export const VIEWBOX = [0, 0, 300, 290];

const rad = (d) => (d * Math.PI) / 180;
const step = (p, ang, len) => [p[0] + Math.sin(rad(ang)) * len, p[1] - Math.cos(rad(ang)) * len];

/** Winkel auf -180..180 normieren. */
export function norm180(a) {
  let x = ((a + 180) % 360 + 360) % 360 - 180;
  return x;
}

/**
 * Berechnet alle Gelenkpunkte einer Pose.
 * @param {object} pose
 * @param {'seite'|'vorne'} view
 */
export function joints(pose, view = 'seite') {
  const fs = pose.fs || {};
  const f = (k) => { const x = fs[k] == null ? 1 : fs[k]; return x > 1 ? 2 - x : x; };   // über 1 heißt: nach innen statt nach außen
  const sh = pose.sh || [0, 0];
  const pelvis = pose.root;
  const mid = step(pelvis, pose.s1, LEN.s1);
  const chest = step(mid, pose.s2, LEN.s2);
  const neckTop = step(chest, pose.neck, LEN.neck);
  const head = step(neckTop, pose.neck, LEN.head);
  const shBase0 = step(chest, pose.s2, -6);
  const shBase = [shBase0[0] + sh[0], shBase0[1] + sh[1]];

  let shL, shR, hipL, hipR;
  if (view === 'vorne') {
    const px = Math.cos(rad(pose.s2)), py = Math.sin(rad(pose.s2));
    shL = [shBase[0] + px * 24, shBase[1] + py * 24];
    shR = [shBase[0] - px * 24, shBase[1] - py * 24];
    hipL = [pelvis[0] + 13, pelvis[1]];
    hipR = [pelvis[0] - 13, pelvis[1]];
  } else {
    shL = shR = shBase;
    hipL = hipR = pelvis;
  }

  const elL = step(shL, pose.aL[0], LEN.ua * f('ua'));
  const haL = step(elL, pose.aL[1], LEN.fa * f('fa'));
  const elR = step(shR, pose.aR[0], LEN.ua * f('ua'));
  const haR = step(elR, pose.aR[1], LEN.fa * f('fa'));

  const knL = step(hipL, pose.lL[0], LEN.th * f('th'));
  const anL = step(knL, pose.lL[1], LEN.sh * f('sh'));
  const toL = step(anL, pose.lL[2], LEN.ft * f('ft'));
  const knR = step(hipR, pose.lR[0], LEN.th * f('th'));
  const anR = step(knR, pose.lR[1], LEN.sh * f('sh'));
  const toR = step(anR, pose.lR[2], LEN.ft * f('ft'));

  return { pelvis, mid, chest, neckTop, head, shL, shR, elL, elR, haL, haR, hipL, hipR, knL, knR, anL, anR, toL, toR };
}

const lerp = (a, b, k) => a + (b - a) * k;
const lerpArr = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// Faktor eines Glieds; side 'L' oder 'R' berücksichtigt Angaben für nur eine Körperseite (thL, shR …), wie das 3D-Studio.
const scaleOf = (fs, key, side = '') => { const x = fs?.[key + side] ?? fs?.[key] ?? 1; return x > 1 ? 2 - x : x; };
const ankleOf = (p, key) => step(step(p.root, p[key][0], LEN.th * scaleOf(p.fs, 'th', key[1])), p[key][1], LEN.sh * scaleOf(p.fs, 'sh', key[1]));

/**
 * Ein Fuß, der in beiden Haltungen am selben Ort steht, bleibt auch dazwischen dort. Würde man nur die Winkel überblenden,
 * rutschte der Fuß bei großen Bewegungen (Kniebeuge, Aufstehen) über den Boden oder sänke hinein.
 * Das Bein wird deshalb aus Hüfte und Knöchel neu berechnet. Gibt null zurück, wenn der Fuß sich bewegt.
 */
function plantedLeg(a, b, k, key, root, fs) {
  const A = ankleOf(a, key), B = ankleOf(b, key);
  if (Math.hypot(A[0] - B[0], A[1] - B[1]) > 1.5) return null;
  if (a[key][0] === b[key][0] && a[key][1] === b[key][1]) return null;
  // Bleibt das Bein in beiden Haltungen gestreckt (Stütz an der Wand, Vorneigen), bleibt es auch dazwischen gestreckt.
  const flex = (p) => Math.abs(norm180(p[key][1] - p[key][0]));
  if (flex(a) < 3 && flex(b) < 3) return null;
  const T = [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
  const l1 = LEN.th * scaleOf(fs, 'th', key[1]), l2 = LEN.sh * scaleOf(fs, 'sh', key[1]);
  const dx = T[0] - root[0], dy = T[1] - root[1];
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01));
  const base = Math.atan2(dx, -dy) * 180 / Math.PI;
  const bend = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180 / Math.PI;
  const naive = [lerp(a[key][0], b[key][0], k), lerp(a[key][1], b[key][1], k)];
  // Zwei Lösungen (Knie vorn oder hinten): die nehmen, die zur einfachen Überblendung passt.
  const solve = (thigh) => { const knee = step(root, thigh, l1); return [thigh, Math.atan2(T[0] - knee[0], -(T[1] - knee[1])) * 180 / Math.PI]; };
  const sols = [solve(base - bend), solve(base + bend)].sort((x, y) => Math.abs(norm180(x[0] - naive[0])) - Math.abs(norm180(y[0] - naive[0])));
  // Ein Knie beugt sich nur in eine Richtung: Der Unterschenkel dreht gegenüber dem Oberschenkel nach hinten.
  const [thigh, shin] = sols.find((x) => norm180(x[1] - x[0]) >= -0.5) || sols[0];
  return [naive[0] + norm180(thigh - naive[0]), naive[1] + norm180(shin - naive[1]), lerp(a[key][2], b[key][2], k)];
}

/** Gleitender Übergang zwischen zwei Posen (k von 0 bis 1). */
export function lerpPose(a, b, k) {
  if (a === b || k <= 0) return a;
  if (k >= 1) return b;
  const fsKeys = new Set([...Object.keys(a.fs || {}), ...Object.keys(b.fs || {})]);
  const fs = {};
  // Die Faktoren sagen, wie weit ein Glied aus der Bildebene heraus zeigt (Kosinus). Überblendet wird der seitliche Anteil (Sinus):
  // So bleibt ein Fuß, der seitlich versetzt steht, an seinem Platz, auch wenn sich Ober- und Unterschenkel verschieden weit öffnen.
  const side = (x) => (x > 1 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - Math.min(x > 1 ? 2 - x : x, 1) ** 2));
  for (const key of fsKeys) {
    const A = a.fs?.[key] ?? 1, B = b.fs?.[key] ?? 1;
    if (A === B) { fs[key] = A; continue; }
    const sd = lerp(side(A), side(B), k), c = Math.sqrt(Math.max(0, 1 - sd * sd));
    fs[key] = sd < 0 ? 2 - c : c;
  }
  const root = lerpArr(a.root, b.root, k);
  return {
    root,
    s1: lerp(a.s1, b.s1, k), s2: lerp(a.s2, b.s2, k), neck: lerp(a.neck, b.neck, k),
    sh: lerpArr(a.sh || [0, 0], b.sh || [0, 0], k),
    aL: lerpArr(a.aL, b.aL, k), aR: lerpArr(a.aR, b.aR, k),
    lL: plantedLeg(a, b, k, 'lL', root, fs) || lerpArr(a.lL, b.lL, k), lR: plantedLeg(a, b, k, 'lR', root, fs) || lerpArr(a.lR, b.lR, k),
    fs, belly: lerp(a.belly || 0, b.belly || 0, k),
    tw: lerpArr(a.tw || [0, 0], b.tw || [0, 0], k),
    grip: gripSides(a.grip).split('').filter((s) => gripSides(b.grip).includes(s)).join(''),
  };
}

/** Welche Hände festgehalten werden: '' | 'L' | 'R' | 'LR'. true heißt beide. */
export const gripSides = (g) => (g === true ? 'LR' : typeof g === 'string' ? g : '');

/** Wie weit ist der Oberarm vom Rumpf abgehoben? 0 = hängt, 90 = waagerecht, 180 = senkrecht nach oben. */
export function armElevation(pose, side = 'L') {
  const ua = side === 'L' ? pose.aL[0] : pose.aR[0];
  return Math.abs(norm180(ua - (pose.s2 + 180)));
}

/** Obergrenzen der Armhebung je Einstufung der Übung. */
export const ARM_LIMIT = { 'keine': 40, 'unter-schulter': 80, 'ueber-schulter': 180 };

/**
 * Prüft eine Pose auf Plausibilität. Wird in den Tests für jede Pose jeder Übung ausgeführt,
 * damit keine Animation eine Bewegung zeigt, die der Einstufung der Übung widerspricht.
 * @returns {string[]} Liste der Verstöße (leer = in Ordnung)
 */
export function checkPose(pose, view, armLevel = 'keine', slack = 1) {
  const v = [];
  const limit = ARM_LIMIT[armLevel];
  for (const side of ['L', 'R']) {
    const e = armElevation(pose, side);
    if (e > limit) v.push(`Arm ${side} ${e.toFixed(0)}° angehoben, erlaubt sind ${limit}° (${armLevel})`);
  }
  if (view === 'seite') {
    for (const side of ['L', 'R']) {
      const leg = side === 'L' ? pose.lL : pose.lR;
      const knee = norm180(leg[1] - leg[0]); // Beugung: Unterschenkel dreht nach hinten/unten
      if (knee < -6 || knee > 150) v.push(`Knie ${side} unplausibel (${knee.toFixed(0)}°)`);
      const arm = side === 'L' ? pose.aL : pose.aR;
      const elbow = norm180(arm[0] - arm[1]); // Beugung: Unterarm dreht nach vorn
      if (elbow < -6 || elbow > 150) v.push(`Ellbogen ${side} unplausibel (${elbow.toFixed(0)}°)`);
    }
  }
  const j = joints(pose, view);
  for (const [name, p] of Object.entries(j)) {
    if (p[1] > FLOOR_Y + slack) v.push(`${name} liegt unter dem Boden`);
    if (p[0] < VIEWBOX[0] + 4 || p[0] > VIEWBOX[2] - 4 || p[1] < VIEWBOX[1] + 4) v.push(`${name} liegt außerhalb des Bildes`);
  }
  if (j.head[1] - LEN.head < VIEWBOX[1] + 2) v.push('Kopf ragt oben aus dem Bild');
  return v;
}
