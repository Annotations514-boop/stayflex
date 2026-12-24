// Kraft & Stabilität: Übungen ohne Gewichte und ohne Geräte. Eine Matte, ein stabiler Stuhl oder eine Wand genügen.
//
// Jede Übungsfamilie hat bis zu drei Stufen (1 leicht, 2 mittel, 3 fortgeschritten). Jede Stufe ist eine eigene Übung
// mit eigenem Film, eigener Anleitung und eigener Einstufung der Belastung (stress) für Rücken, Hüfte und Leiste,
// Schultern, Nacken, Knie und Handgelenke. Nach dieser Einstufung und den hinterlegten Einschränkungen entscheidet
// core/safety.js, ob eine Stufe angeboten wird. Keine Übung gilt von sich aus als für alle geeignet.
//
// Die Haltungen werden hier berechnet (Füße, Knie und Hände bleiben an ihrem Platz), nicht frei geschätzt.
// Alle Inhalte sind Entwürfe und nicht fachlich geprüft.

import { SIT_SIDE, SIT_SIDE_HANG, STAND_SIDE, STAND_FRONT, LIE_SIDE, P, ON_THIGHS } from './poses.js';

// ---------------------------------------------------------------- Rechnen mit Haltungen (Ebene von der Seite)
const D = Math.PI / 180;
const v = (a, len) => [Math.sin(a * D) * len, -Math.cos(a * D) * len];
const plus = (p, q) => [p[0] + q[0], p[1] + q[1]];
const r1 = (x) => Math.round(x * 10) / 10;
const r4 = (x) => Math.round(x * 10000) / 10000;
const n360 = (a) => r1(((a % 360) + 360) % 360);
const angle = (a, b) => n360(Math.atan2(b[0] - a[0], -(b[1] - a[1])) / D);
/** Zwei Glieder von a nach b. bend +1: das mittlere Gelenk weicht nach vorn oder oben aus, -1: nach hinten oder unten. */
function two(a, b, l1, l2, bend) {
  let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  d = Math.max(Math.abs(l1 - l2) + 0.5, Math.min(d, l1 + l2 - 0.3));
  const base = Math.atan2(b[0] - a[0], -(b[1] - a[1])) / D;
  const al = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) / D;
  const a1 = base - bend * al;
  const mid = plus(a, v(a1, l1));
  return [n360(a1), angle(mid, b)];
}
const leg = (hip, ankle, foot = 90) => [...two(hip, ankle, 50, 48, 1), foot];
const arm = (shoulder, hand, bend = -1) => two(shoulder, hand, 36, 34, bend);
const shoulderOf = (root, s1, s2) => plus(plus(root, v(s1, 34)), v(s2, 32));
const pt = (p) => [r1(p[0]), r1(p[1])];

// Stehen ohne Festhalten
const A0 = [150, 251];
const STAND = { root: [150, 153], s1: 0, s2: 1, neck: 1, sh: [0, 0], aL: [176, 172], aR: [176, 172], lL: [180, 180, 90], lR: [180, 180, 90] };
const HIPS = { aL: [200, 142], aR: [200, 142] };          // Hände in den Hüften
const WIDE = { th: 0.992, sh: 0.992 };                       // schulterbreit: beide Beine je 7 Grad nach außen
const wide = (base) => P(base, { root: [150, 153.8], fs: { ...(base.fs || {}), ...WIDE } });
const STAND_WIDE = wide(STAND), STAND_WIDE_SIDE = wide(STAND_SIDE);
const CROSS = { aL: [166, 22], aR: [166, 22] };           // Hände vorn an den Schultern, Ellbogen am Körper
/** Kniebeuge: Becken um d nach unten und um back nach hinten, Oberkörper um lean geneigt. Die Füße bleiben stehen. */
// Kniebeuge. Ausführung nach Cleveland Clinic, Healthline und Michigan State University (siehe Dokumentation): schulterbreit stehen,
// das Gesäß nach hinten schieben wie beim Hinsetzen, Rücken gerade, Knie in Richtung der Zehen, Fersen am Boden, so tief wie es gut geht.
/**
 * sigma: Vorneigung der Unterschenkel. Sie bleibt klein, damit die Knie über den Füßen bleiben und nicht vor die Zehen wandern.
 * tau:   Neigung der Oberschenkel aus der Senkrechten (90 = waagerecht). Sie bestimmt die Tiefe.
 * lean:  Vorneigung des geraden Rückens.
 */
function squat(base, sigma, tau, lean, extra = {}) {
  // In der Beuge zeigen die Knie in Richtung der Fußspitzen: Der Oberschenkel öffnet sich weiter, der Unterschenkel steht von vorn gesehen senkrecht.
  // Der seitliche Abstand der Füße bleibt dabei genau so groß wie im Stand.
  const out = 50 * Math.sqrt(1 - WIDE.th ** 2) + 48 * Math.sqrt(1 - WIDE.sh ** 2);
  const th = Math.sqrt(1 - (out / 50) ** 2);
  const knee = plus(A0, v(sigma, 48));
  const root = pt(plus(knee, v(-tau, 50 * th)));
  const legs = [n360(180 - tau), n360(180 + sigma), 90];
  return P(base, { root, s1: lean, s2: lean + 2, neck: r1(lean * 0.45), lL: legs, lR: legs, ...extra, fs: { ...(base.fs || {}), th: r4(th), sh: 1 } });
}

// Stütz an der Wand: Die Füße stehen, der gestreckte Körper neigt sich um th zur Wand, die Hände bleiben bei H.
const WA = [110, 251];
function wall(th, H) {
  const hip = plus(WA, v(th, 98)), S = plus(hip, v(th, 66));
  const arms = arm(S, H, -1), l = n360(th + 180);
  return { root: pt(hip), s1: th, s2: th, neck: th, sh: [0, 0], aL: arms, aR: arms, lL: [l, l, 90], lR: [l, l, 90], grip: true };
}
/** Wo die Hände an der Wand liegen, damit die Arme zu Beginn fast gestreckt und unter Schulterhöhe sind. */
const wallHands = (th0) => pt(plus(plus(plus(WA, v(th0, 98)), v(th0, 66)), v(th0 + 103, 69)));

// Stütz an der Wand mit gestreckten Armen (Wand-Plank): Die Hände bleiben an der Wand, die Füße gehen nacheinander einen Schritt zurück,
// bis der Körper von den Fersen bis zum Kopf eine gerade, geneigte Linie bildet. Die Arme stehen dabei knapp unter 80 Grad zum Rumpf.
const WP_TH = 19, WP_F0 = WA, WP_F2 = [WA[0] - 42, 251];
const WP_S2 = plus(plus(WP_F2, v(WP_TH, 98)), v(WP_TH, 66));
const WP_H = pt(plus(WP_S2, v(WP_TH + 102, 69.4)));            // Hände: Arme fast gestreckt, unter Schulterhöhe
/** Körper mit Neigung th über dem Becken; jedes Bein greift seinen eigenen Fußpunkt. Ohne Fußpunkt bleibt das Bein in der Körperlinie gestreckt. */
function wallPlank(th, hip, ankleL, ankleR, footL = 90, footR = 90) {
  const S = plus(hip, v(th, 66)), line = n360(th + 180);
  const arms = arm(S, WP_H, -1);
  return { root: pt(hip), s1: th, s2: th, neck: r1(th * 0.8), sh: [0, 0], aL: arms, aR: arms,
    lL: ankleL ? leg(hip, ankleL, footL) : [line, line, 90], lR: ankleR ? leg(hip, ankleR, footR) : [line, line, 90], grip: true };
}
const WP_STEP = [(WP_F0[0] + WP_F2[0]) / 2, 242];              // Fuß in der Luft, auf halbem Weg
const WP_BALL = [WP_F2[0], 243];                               // hinterer Fuß steht zuerst auf dem Ballen
const WP_END = plus(WP_F2, v(WP_TH, 98));
const WP = {
  start: wallPlank(7, plus(WP_F0, v(7, 98))),
  hebL: wallPlank(10, [118, 154.2], WP_STEP, WP_F0, 106, 90),
  einL: wallPlank(14, [110, 155], WP_BALL, WP_F0, 118, 90),
  hebR: wallPlank(WP_TH, WP_END, null, WP_STEP, 90, 106),
  stuetz: wallPlank(WP_TH, WP_END),
};

// Vierfüßler: Knie unter den Hüften, Hände unter den Schultern. Die Hände bleiben am Boden (grip).
const QK = [132, 251];
const QROOT = [132, 201];
const QS = pt([QROOT[0] + Math.sqrt(66 * 66 - 17 * 17), 184]);
const QT = angle(QROOT, QS);
const Q = { root: QROOT, s1: QT, s2: QT, neck: QT + 8, sh: [0, 0], aL: [180, 180], aR: [180, 180], lL: [180, 270, 270], lR: [180, 270, 270], grip: true };
/** Punkt am Boden (Höhe y), von dem eine gerade Linie der Länge len zur Schulter führt. */
const slope = (S, len, y) => [S[0] - Math.sqrt(len * len - (y - S[1]) ** 2), y];
const KP = slope(QS, 116, 251), KT = angle(KP, QS);
const KNEE_PLANK = { ...Q, root: pt(plus(KP, v(KT, 50))), s1: KT, s2: KT, neck: KT + 12, lL: [n360(KT + 180), 270, 270], lR: [n360(KT + 180), 270, 270] };
const AP = slope(QS, 164, 235), PT = angle(AP, QS);
const PLANK = { ...Q, root: pt(plus(AP, v(PT, 98))), s1: PT, s2: PT, neck: PT + 10, lL: [n360(PT + 180), n360(PT + 180), 180], lR: [n360(PT + 180), n360(PT + 180), 180] };
const ONE_ANKLE = [QROOT[0] - 90.3, 237];   // Bein gestreckt nach hinten, Zehen aufgestellt
const ONE_A = angle(QROOT, ONE_ANKLE);
const Q_ONE_BACK = P(Q, { lL: [ONE_A, ONE_A, 186] });
/**
 * Vierfüßler, Becken nach hinten geschoben: Knie und Hände bleiben, die Knie beugen sich um phi über den rechten Winkel hinaus.
 * Die Arme bleiben gestreckt. Rumpf und Arm werden dafür als zwei Glieder zwischen Hüfte und Hand gerechnet, die Schulter weicht nach oben aus.
 */
function rockBack(phi) {
  const root = pt([QK[0] - 50 * Math.sin(phi * D), QK[1] - 50 * Math.cos(phi * D)]);
  const [t, arm1] = two(root, [QS[0], QS[1] + 70], 66, 69.7, 1);
  return { ...Q, root, s1: t, s2: t, neck: r1(t + 6), aL: [arm1, arm1], aR: [arm1, arm1], lL: [angle(root, QK), 270, 270], lR: [angle(root, QK), 270, 270] };
}

// Bauchlage
const PRONE = { root: [130, 247], s1: 90, s2: 90, neck: 90, sh: [0, 0], aL: [268, 268], aR: [268, 268], lL: [270, 270, 270], lR: [270, 270, 270] };

// Rückenlage: Brustkorb und Füße bleiben liegen, das Becken hebt sich um den Winkel al.
const LIE = LIE_SIDE;
const CHEST = [93, 244];
const AN = pt(plus(plus(LIE.root, v(45, 50)), v(150, 48)));
function bridge(al, liftL = 0, liftR = 0) {
  const root = pt([CHEST[0] + 72 * Math.cos(al * D), CHEST[1] - 72 * Math.sin(al * D)]);
  return P(LIE, { root, s1: 270 - al, s2: 270 - al, lL: leg(root, [AN[0], AN[1] - liftL]), lR: leg(root, [AN[0], AN[1] - liftR]) });
}
const TABLE = [5, 95, 20];                                 // Bein in Tischposition: Hüfte und Knie im rechten Winkel
const UP = { aL: [14, 14], aR: [14, 14] };                 // Arme zeigen zur Decke

// Aufstehen vom Stuhl: Die Füße bleiben stehen.
const SA = [168, 252];
const UPRIGHT = { lL: [180, 180, 90], lR: [180, 180, 90] };   // im Stand sind die Knie gestreckt
const sitTo = (root, lean, extra = {}) => P(SIT_SIDE, { root, s1: lean, s2: lean + 3, neck: r1(lean * 0.5), lL: leg(root, SA), lR: leg(root, SA), ...extra });

// Vorbeugen aus der Hüfte (Bücken mit langem Rücken)
function hinge(lean, back, d = 0, extra = {}) {
  const root = pt([150 - back, 153 + d]);
  const legs = leg(root, A0);
  return P(STAND, { root, s1: lean - 3, s2: lean + 3, neck: r1(lean * 0.7), lL: legs, lR: legs, aL: [180, 178], aR: [180, 178], ...extra });
}

// ---------------------------------------------------------------- Ausgangspositionen für die Anleitung
const G = {
  sitz: { haltung: 'Du sitzt auf einem stabilen Stuhl oder Hocker, etwa in der Mitte der Sitzfläche.', fuesse: 'Beide Füße stehen flach am Boden, etwa hüftbreit auseinander.', beine: 'Die Knie sind gebeugt und stehen über den Füßen.', haende: 'Die Hände liegen locker auf den Oberschenkeln.', ruecken: 'Du sitzt aufrecht, ohne dich anzulehnen. Der Blick geht geradeaus.' },
  halt: { haltung: 'Du stehst hinter einem stabilen Stuhl oder an einer Arbeitsplatte.', fuesse: 'Die Füße stehen hüftbreit und zeigen nach vorn.', beine: 'Die Knie sind locker, nicht durchgedrückt.', haende: 'Beide Hände liegen auf der Lehne. Sie halten dich, ohne dass du dich aufstützt.', ruecken: 'Du stehst aufrecht. Der Blick geht geradeaus.' },
  frei: { haltung: 'Du stehst frei, mit etwas Platz um dich. Ein Stuhl oder eine Wand ist in Reichweite.', fuesse: 'Die Füße stehen hüftbreit und zeigen nach vorn.', beine: 'Die Knie sind locker, nicht durchgedrückt.', haende: 'Die Arme hängen locker neben dem Körper.', ruecken: 'Du stehst aufrecht. Der Blick geht geradeaus.' },
  wand: { haltung: 'Du stehst vor einer freien Wand, etwa eine Armlänge entfernt.', fuesse: 'Die Füße stehen hüftbreit, die Fersen bleiben am Boden.', beine: 'Die Beine sind gestreckt, die Knie nicht durchgedrückt.', haende: 'Beide Hände liegen flach an der Wand, etwas unter Schulterhöhe und schulterbreit.', ruecken: 'Kopf, Rücken und Beine bilden eine gerade Linie.' },
  ruecken: { haltung: 'Du liegst auf dem Rücken, auf einer Matte oder einem festen Bett.', fuesse: 'Beide Füße sind aufgestellt, etwa hüftbreit auseinander.', beine: 'Die Knie sind gebeugt und zeigen zur Decke.', haende: 'Die Arme liegen locker neben dem Körper.', ruecken: 'Der Rücken liegt entspannt auf. Der Kopf liegt ab, wenn du magst auf einem flachen Kissen.' },
  vier: { haltung: 'Du kniest im Vierfüßlerstand auf einer Matte.', fuesse: 'Die Fußrücken liegen auf der Matte.', beine: 'Die Knie stehen unter den Hüften, etwa hüftbreit.', haende: 'Die Hände stehen unter den Schultern, die Finger zeigen nach vorn. Die Ellbogen sind nicht durchgedrückt.', ruecken: 'Der Rücken ist lang, der Blick geht zum Boden vor den Händen.' },
  bauch: { haltung: 'Du liegst auf dem Bauch, auf einer Matte.', fuesse: 'Die Fußrücken liegen auf der Matte.', beine: 'Die Beine liegen gestreckt, etwa hüftbreit.', haende: 'Die Arme liegen neben dem Körper, die Handflächen zeigen nach oben.', ruecken: 'Die Stirn liegt auf der Matte oder auf einem gefalteten Handtuch. Der Nacken ist lang.' },
};
const ATEM = 'Atme ruhig und gleichmäßig weiter. Halte die Luft beim Anspannen nicht an.';

// ---------------------------------------------------------------- Unterkategorien
export const KRAFT_SUBS = [
  { id: 'k-rumpf', name: 'Rumpf und Bauch', text: 'Bauchspannung, Stütz, stabile Mitte' },
  { id: 'k-ruecken', name: 'Rücken, Gesäß und Becken', text: 'Brücke, Vierfüßler, Rückenkräftigung' },
  { id: 'k-schulter', name: 'Schulter und Nacken', text: 'Schulterblätter, Wandliegestütz, Haltung' },
  { id: 'k-beine', name: 'Beine', text: 'Kniebeuge, Aufstehen, Waden, Gleichgewicht' },
  { id: 'k-ganz', name: 'Ganzkörper', text: 'Koordination, Stabilität, Alltagsbewegungen' },
];
export const LEVEL_NAME = { 1: 'Leicht', 2: 'Mittel', 3: 'Fortgeschritten' };
export const LEVEL_TEXT = { 1: 'Für den Einstieg und bei geringer Belastbarkeit.', 2: 'Wenn du schon etwas Bewegungserfahrung hast.', 3: 'Für mehr Kraft und Stabilität.' };

// Schritt einer Bewegung: [Zielhaltung, Sekunden, Satz, Stichwort, Angaben]
const mv = (to, sec, caption, short, o = {}) => ({ to, sec, caption, short, cue: short + '.', breath: o.br || 'frei', hold: o.hold, end: o.end, track: o.tr, active: o.act, holdLabel: o.hold >= 3 ? 'Halten' : undefined });
const both = (a, b, sec, up, down, upShort, o = {}) => [
  mv(a, sec, up, upShort, { ...o, end: true }), mv('start', sec, down, 'Zurück', { tr: o.tr, act: o.act, br: 'ein' }),
  mv(b, sec, 'Jetzt die andere Seite.', 'Andere Seite', { ...o, tr: o.trB || o.tr }), mv('start', sec, down, 'Zurück', { tr: o.trB || o.tr, act: o.act, br: 'ein' }),
];

/** Bird Dog: Bein ganz gestreckt, die Zehen noch am Boden. Und: gestrecktes Bein auf Hüfthöhe. */
// Bird Dog. Quelle der Ausführung: Gesundheitsinformationen der University of Michigan und der NASM-Übungsbibliothek (siehe Dokumentation):
// Vierfüßlerstand, ein Bein gerade nach hinten vom Boden heben, nicht höher als der Rumpf; als Steigerung den gegenüberliegenden Arm dazu.
/** Bein ganz gestreckt, die Zehenspitzen tippen aufgestellt auf den Boden, Ferse und Fußrücken sind schon oben. */
const BD_ANKLE = [QROOT[0] - 90.3, 237];
const BD_A = angle(QROOT, BD_ANKLE);
const BD_LONG = [BD_A, BD_A, 186];
/** Gestrecktes Bein auf Hüfthöhe, der ganze Fuß in der Luft, die Ferse schiebt nach hinten (Fuß angezogen). */
const BD_UP = [267, 267, 182];
/** Ablauf: Bein nach hinten strecken, gestreckt heben und halten, gestreckt senken, Knie zurück. So ist das Bein im ganzen Heben gestreckt. */
const bird = (up, upShort, down, o) => ['a', 'b'].flatMap((k) => {
  const tr = k === 'a' ? 'anL' : 'anR';
  return [
    mv(k + 'Lang', 2, k === 'a' ? 'Strecke ein Bein nach hinten, bis es ganz gestreckt ist. Die Zehenspitzen tippen noch auf den Boden.' : 'Jetzt die andere Seite: Strecke das Bein nach hinten, bis es ganz gestreckt ist.', k === 'a' ? 'Bein strecken' : 'Andere Seite strecken', { tr, act: o.act, br: 'ein' }),
    mv(k, 2.5, up, upShort, { tr, act: o.act, br: 'aus', hold: o.hold, end: k === 'a' }),
    mv(k + 'Lang', 2.5, down, 'Gestreckt senken', { tr, act: o.act, br: 'ein' }),
    mv('start', 2, 'Zieh das Knie zurück unter die Hüfte.', 'Zurück', { tr, act: o.act, br: 'aus' }),
  ];
});

/**
 * Über Kreuz: Ein Knie hebt sich, die Hand der anderen Seite legt sich oben auf diesen Oberschenkel, kurz vor dem Knie.
 * Der Arm kreuzt dafür vor dem Körper nach innen (fs über 1), der Oberkörper neigt sich nur wenig.
 */
const CROSS_IN = 1.13;
function cross(base, kneeSide, legUp, otherArm) {
  const hand = kneeSide === 'R' ? 'L' : 'R', lean = 5;
  const hip = base.root, S = plus(hip, v(lean, 66));
  const T = plus(plus(hip, v(legUp[0], 41)), [0, -5]);
  const k = 2 - CROSS_IN, reach = two(S, T, 36 * k, 34 * k, -1);
  return P(base, { s1: 2, s2: lean + 1, neck: 4, ['l' + kneeSide]: legUp, ['a' + hand]: [r1(reach[0]), r1(reach[1])], ...(otherArm ? { ['a' + kneeSide]: otherArm } : {}),
    fs: { ...(base.fs || {}), ['ua' + hand]: CROSS_IN, ['fa' + hand]: CROSS_IN } });
}

/**
 * Zwischenhaltung im Sitzen: Die Hand hebt sich erst vom eigenen Oberschenkel und kommt vor dem Bauch zur Mitte, das Knie ist halb gehoben.
 * Von dort legt sie sich von oben auf den anderen Oberschenkel. Ohne diesen Bogen würde sie quer durch die Beine wandern.
 */
function crossVia(base, kneeSide, legHalf) {
  const hand = kneeSide === 'R' ? 'L' : 'R', hip = base.root, S = plus(hip, v(3, 66));
  const IN = 1.07, k = 2 - IN, reach = two(S, plus(hip, [24, -30]), 36 * k, 34 * k, -1);
  return P(base, { s1: 1, s2: 4, neck: 3, ['l' + kneeSide]: legHalf, ['a' + hand]: [r1(reach[0]), r1(reach[1])], fs: { ...(base.fs || {}), ['ua' + hand]: IN, ['fa' + hand]: IN } });
}
/** Ablauf mit Bogen: hin über die Zwischenhaltung, halten, zurück über die Zwischenhaltung, dann die andere Seite. */
const bothVia = (a, va, b, vb, sec, up, down, upShort, o = {}) => [
  mv(va, sec / 2, up, upShort, o), mv(a, sec / 2, up, upShort, { ...o, end: true }), mv(va, sec / 2, down, 'Zurück', { tr: o.tr, act: o.act, br: 'ein' }), mv('start', sec / 2, down, 'Zurück', { tr: o.tr, act: o.act, br: 'ein' }),
  mv(vb, sec / 2, 'Jetzt die andere Seite.', 'Andere Seite', { ...o, tr: o.trB || o.tr }), mv(b, sec / 2, 'Jetzt die andere Seite.', 'Andere Seite', { ...o, tr: o.trB || o.tr, end: true }), mv(vb, sec / 2, down, 'Zurück', { tr: o.trB || o.tr, act: o.act, br: 'ein' }), mv('start', sec / 2, down, 'Zurück', { tr: o.trB || o.tr, act: o.act, br: 'ein' }),
];

// ---------------------------------------------------------------- Familien
const wl1 = wallHands(8), wl2 = wallHands(13), wl3 = wallHands(18);

const FAMILIES = [
  // ===== Rumpf und Bauch
  { id: 'bauchspannung', sub: 'k-rumpf', name: 'Bauchspannung im Liegen', goal: 'Die tiefe Bauchmuskulatur ansteuern und das Becken ruhig halten.',
    position: 'liegen', base: 'ruecken', prop: 'matte', equipment: 'Matte oder festes Bett', stress: { ruecken: 1, huefte: 1 }, muscles: ['bauch', 'hueftbeuger'],
    joints: 'Die Hüfte beugt sich, während Bauch und unterer Rücken das Becken ruhig halten.', why: 'Eine ruhige Mitte ist die Grundlage für jede Bewegung von Armen und Beinen.',
    start: 'Leg dich auf den Rücken und stell beide Füße auf. Die Arme liegen neben dem Körper.', breathing: 'Atme aus, wenn sich das Bein hebt, und ein, wenn es zurückkommt. Halte die Luft nicht an.',
    mistakes: ['Ins Hohlkreuz gehen, sobald sich das Bein hebt.', 'Die Luft anhalten.', 'Das Becken zur Seite kippen lassen.'],
    cues: ['Zieh den Bauchnabel sanft nach innen, bevor sich etwas bewegt.', 'Der untere Rücken bleibt ruhig auf der Unterlage.', 'Beweg dich langsam. Zieht es in der Leiste, bleib bei der leichteren Stufe.'],
    finish: 'Stell beide Füße wieder auf und lass den Bauch locker. Zum Aufstehen drehst du dich erst auf die Seite.',
    levels: [
      { diff: 'Ein Fuß hebt nur wenige Zentimeter ab.', reps: 4, poses: { start: LIE, a: P(LIE, { lL: [38, 146, 80] }), b: P(LIE, { lR: [38, 146, 80] }) },
        moves: both('a', 'b', 3, 'Spanne den Bauch leicht an und hebe einen Fuß wenige Zentimeter an.', 'Setz den Fuß leise wieder ab.', 'Fuß heben', { tr: 'anL', trB: 'anR', act: ['bauch'], br: 'aus' }), repetitions: '4-mal je Seite' },
      { diff: 'Das Knie hebt sich, bis Hüfte und Knie im rechten Winkel sind.', reps: 3, stress: { ruecken: 1, huefte: 2 }, poses: { start: LIE, a: P(LIE, { lL: TABLE }), b: P(LIE, { lR: TABLE }) },
        moves: both('a', 'b', 4, 'Spanne den Bauch an und hebe ein Knie, bis es über der Hüfte steht.', 'Senke den Fuß langsam zurück.', 'Knie heben', { tr: 'knL', trB: 'knR', act: ['bauch', 'huefte'], br: 'aus' }), repetitions: '3-mal je Seite' },
      { diff: 'Beide Beine sind oben. Abwechselnd tippt eine Ferse zum Boden.', reps: 3, stress: { ruecken: 2, huefte: 2 }, poses: { start: P(LIE, { lL: TABLE, lR: TABLE }), a: P(LIE, { lL: [36, 150, 70], lR: TABLE }), b: P(LIE, { lL: TABLE, lR: [36, 150, 70] }) },
        startText: 'Leg dich auf den Rücken und hebe nacheinander beide Beine, bis Hüften und Knie im rechten Winkel sind.', startParts: { fuesse: 'Beide Füße sind in der Luft, die Unterschenkel liegen waagerecht.', beine: 'Hüften und Knie sind im rechten Winkel gebeugt.' },
        moves: both('a', 'b', 4, 'Senke eine Ferse langsam zum Boden, bis sie ihn leicht berührt.', 'Hebe das Bein zurück in den rechten Winkel.', 'Ferse tippen', { tr: 'anL', trB: 'anR', act: ['bauch', 'huefte'], br: 'aus' }), repetitions: '3-mal je Seite' },
    ] },

  { id: 'deadbug', sub: 'k-rumpf', name: 'Dead Bug', goal: 'Den Rumpf ruhig halten, während sich Arme und Beine bewegen.',
    position: 'liegen', base: 'ruecken', prop: 'matte', equipment: 'Matte oder festes Bett', stress: { ruecken: 1, huefte: 1, schultern: 1 }, muscles: ['bauch', 'hueftbeuger', 'schulter'],
    joints: 'Hüfte und Schulter bewegen sich, die Lendenwirbelsäule bleibt ruhig.', why: 'Der Rumpf lernt, stabil zu bleiben, wenn Arme und Beine arbeiten, wie beim Gehen und Tragen.',
    start: 'Leg dich auf den Rücken. Die Arme zeigen gestreckt zur Decke.', breathing: 'Atme aus, während sich Bein oder Arm entfernt, und ein, wenn sie zurückkommen. Halte die Luft nicht an.',
    mistakes: ['Der untere Rücken hebt von der Unterlage ab.', 'Zu schnell bewegen.', 'Die Schultern zu den Ohren ziehen.'],
    cues: ['Der untere Rücken bleibt die ganze Zeit auf der Unterlage.', 'Beweg dich nur so weit, wie der Rücken ruhig bleibt.', 'Die Arme, die oben bleiben, zeigen ruhig zur Decke.'],
    finish: 'Stell beide Füße auf und leg die Arme neben den Körper. Zum Aufstehen drehst du dich erst auf die Seite.',
    startParts: { haende: 'Beide Arme zeigen gestreckt zur Decke, die Hände stehen über den Schultern.' },
    levels: [
      { diff: 'Die Füße stehen auf. Abwechselnd hebt sich ein Knie.', reps: 3, poses: { start: P(LIE, UP), a: P(LIE, { ...UP, lL: TABLE }), b: P(LIE, { ...UP, lR: TABLE }) },
        moves: both('a', 'b', 4, 'Hebe ein Knie, bis es über der Hüfte steht. Die Arme bleiben oben.', 'Senke den Fuß langsam zurück.', 'Knie heben', { tr: 'knL', trB: 'knR', act: ['bauch'], br: 'aus' }), repetitions: '3-mal je Seite' },
      { diff: 'Beide Beine sind oben. Abwechselnd streckt sich ein Bein nach vorn.', reps: 3, stress: { ruecken: 2, huefte: 2, schultern: 1 }, poses: { start: P(LIE, { ...UP, lL: TABLE, lR: TABLE }), a: P(LIE, { ...UP, lL: [62, 64, 30], lR: TABLE }), b: P(LIE, { ...UP, lL: TABLE, lR: [62, 64, 30] }) },
        startParts: { fuesse: 'Beide Füße sind in der Luft, die Unterschenkel liegen waagerecht.', beine: 'Hüften und Knie sind im rechten Winkel gebeugt.' },
        moves: both('a', 'b', 4, 'Strecke ein Bein langsam nach vorn, schräg über dem Boden.', 'Hol das Bein zurück in den rechten Winkel.', 'Bein strecken', { tr: 'anL', trB: 'anR', act: ['bauch', 'huefte'], br: 'aus' }), repetitions: '3-mal je Seite' },
      { diff: 'Ein Bein streckt sich, der gegenüberliegende Arm sinkt nach hinten über den Kopf.', reps: 3, stress: { ruecken: 2, huefte: 2, schultern: 2 },
        poses: { start: P(LIE, { ...UP, lL: TABLE, lR: TABLE }), a: P(LIE, { aL: [14, 14], aR: [-66, -68], lL: [62, 64, 30], lR: TABLE }), b: P(LIE, { aL: [-66, -68], aR: [14, 14], lL: TABLE, lR: [62, 64, 30] }) },
        startParts: { fuesse: 'Beide Füße sind in der Luft, die Unterschenkel liegen waagerecht.', beine: 'Hüften und Knie sind im rechten Winkel gebeugt.' },
        moves: both('a', 'b', 4, 'Strecke ein Bein nach vorn und senke den Arm der anderen Seite nach hinten.', 'Hol Arm und Bein zurück zur Mitte.', 'Arm und Bein', { tr: 'anL', trB: 'anR', act: ['bauch', 'schultern'], br: 'aus' }), repetitions: '3-mal je Seite' },
    ] },

  { id: 'plank', sub: 'k-rumpf', name: 'Stütz (Plank)', goal: 'Rumpf, Schultern und Gesäß gemeinsam anspannen und den Körper gerade halten.',
    position: 'boden', base: 'vier', prop: 'matte', equipment: 'Matte', stress: { ruecken: 2, schultern: 2, handgelenke: 2 }, needs: ['stuetz', 'knien'], muscles: ['bauch', 'schulterguertel', 'gesaess'],
    joints: 'Kein Gelenk bewegt sich. Bauch, Rücken und Schultergürtel halten die Linie gegen die Schwerkraft.', why: 'Haltekraft für den Rumpf, wie sie beim Tragen und Abstützen gebraucht wird.',
    start: 'Komm in den Vierfüßlerstand. Die Hände stehen unter den Schultern, die Knie unter den Hüften.', breathing: ATEM,
    mistakes: ['Das Becken hängt durch.', 'Das Gesäß steht zu hoch.', 'Die Luft anhalten.', 'Der Kopf hängt oder liegt im Nacken.'],
    cues: ['Schulter, Hüfte und Knie oder Fersen bilden eine gerade Linie.', 'Spanne Bauch und Gesäß an, bevor du das Gewicht übernimmst.', 'Brich ab, sobald das Becken durchhängt oder es im Rücken zieht.'],
    finish: 'Komm zurück in die Ausgangsposition, setz das Gesäß kurz auf die Fersen oder richte dich auf und lockere die Hände.',
    levels: [
      { name: 'Stütz an der Wand', diff: 'Im Stehen an der Wand, die Arme sind gestreckt. Der Körper ist nur leicht geneigt, die Last ist gering.', position: 'stehen', base: 'wand', prop: 'wand', equipment: 'Eine freie Wand', stress: { ruecken: 1, schultern: 1, handgelenke: 1 }, needs: [], reps: 2,
        start: 'Stell dich dicht vor eine Wand, etwa eine halbe Armlänge entfernt. Leg beide Hände flach an die Wand, auf Brusthöhe und schulterbreit.',
        mistakes: ['Das Becken hängt zur Wand durch.', 'Das Gesäß schiebt sich nach hinten heraus.', 'Die Schultern ziehen zu den Ohren.', 'Die Luft anhalten.'],
        cues: ['Fersen, Hüfte, Schultern und Kopf bilden eine gerade, schräge Linie.', 'Die Arme sind gestreckt, die Hände drücken die Wand leicht weg.', 'Je weiter die Füße von der Wand weg stehen, desto schwerer wird es. Brich ab, sobald das Becken durchhängt.'],
        poses: WP,
        moves: [mv('hebL', 1, 'Geh mit einem Fuß einen Schritt zurück.', 'Ein Fuß zurück', { tr: 'anL', act: ['bauch'] }), mv('einL', 1, 'Geh mit einem Fuß einen Schritt zurück.', 'Ein Fuß zurück', { tr: 'anL', act: ['bauch'] }),
          mv('hebR', 1, 'Stell den zweiten Fuß daneben. Der Körper ist jetzt eine gerade Linie von den Fersen bis zum Kopf.', 'In den Stütz', { tr: 'anR', act: ['bauch', 'schultern'] }),
          mv('stuetz', 1, 'Stell den zweiten Fuß daneben. Der Körper ist jetzt eine gerade Linie von den Fersen bis zum Kopf.', 'In den Stütz', { hold: 10, end: true, tr: 'pelvis', act: ['bauch', 'schultern', 'gesaess'] }),
          mv('hebR', 1, 'Geh mit einem Fuß wieder nach vorn.', 'Ein Fuß vor', { tr: 'anR', act: ['bauch'] }), mv('einL', 1, 'Geh mit einem Fuß wieder nach vorn.', 'Ein Fuß vor', { tr: 'anR', act: ['bauch'] }),
          mv('hebL', 1, 'Stell den zweiten Fuß nach und richte dich auf.', 'Zurück', { tr: 'anL', act: ['schultern'] }), mv('start', 1, 'Stell den zweiten Fuß nach und richte dich auf.', 'Zurück', { hold: 2, tr: 'anL', act: ['schultern'] })], repetitions: '2-mal 10 Sekunden halten',
        finish: 'Geh mit beiden Füßen wieder nach vorn, richte dich auf und lass die Arme sinken.' },
      { name: 'Stütz auf den Knien', diff: 'Am Boden, die Knie bleiben auf der Matte. Deutlich mehr Last auf Rumpf und Schultern.', reps: 3, poses: { start: Q, stuetz: KNEE_PLANK },
        moves: [mv('stuetz', 3, 'Wandere mit den Knien ein Stück nach hinten, bis Schulter, Hüfte und Knie eine Linie bilden.', 'In den Stütz', { hold: 10, end: true, tr: 'mid', act: ['bauch', 'schultern'] }), mv('start', 3, 'Komm zurück in den Vierfüßlerstand.', 'Zurück', { hold: 3, tr: 'mid', act: ['schultern'] })], repetitions: '3-mal 10 Sekunden halten' },
      { name: 'Stütz mit gestreckten Beinen', diff: 'Die Beine sind gestreckt, nur Hände und Zehen tragen. Die volle Last.', stress: { ruecken: 3, schultern: 3, handgelenke: 2 }, reps: 3, poses: { start: Q, ein: Q_ONE_BACK, stuetz: PLANK },
        moves: [mv('ein', 2, 'Schiebe ein Bein gestreckt nach hinten.', 'Ein Bein zurück', { tr: 'anL', act: ['bauch'] }), mv('stuetz', 2, 'Stell beide Füße auf die Zehen und hebe die Knie. Der Körper ist eine gerade Linie.', 'In den Stütz', { hold: 10, end: true, tr: 'knL', act: ['bauch', 'schultern'] }),
          mv('ein', 2, 'Setz ein Knie wieder ab.', 'Ein Knie ab', { tr: 'knL', act: ['bauch'] }), mv('start', 2, 'Setz das zweite Knie ab.', 'Zurück', { hold: 2, tr: 'anL', act: ['schultern'] })], repetitions: '3-mal 10 Sekunden halten' },
    ] },

  { id: 'rumpfsitz', sub: 'k-rumpf', name: 'Rumpf halten im Sitzen', goal: 'Die Bauchmuskeln kräftigen, ohne dass du dich hinlegen musst.',
    position: 'sitzen', base: 'sitz', prop: 'stuhl', equipment: 'Ein stabiler Stuhl ohne Rollen', stress: { ruecken: 1 }, muscles: ['bauch', 'hueftbeuger'],
    joints: 'Der Oberkörper neigt sich in den Hüftgelenken nach hinten, die Wirbelsäule bleibt lang.', why: 'Rumpfkraft für aufrechtes Sitzen und für das Aufrichten aus der Rückenlage.',
    start: 'Setz dich auf die vordere Hälfte eines stabilen Stuhls. Die Füße stehen fest, du sitzt aufrecht.', breathing: 'Atme aus, während du dich zurücklehnst, und ein, wenn du dich aufrichtest. Halte die Luft nicht an.',
    mistakes: ['Den Rücken rund werden lassen.', 'Das Kinn nach vorn schieben.', 'Zu weit zurücklehnen.'],
    cues: ['Der Rücken bleibt lang, du klappst in der Hüfte nach hinten.', 'Lehn dich nur so weit zurück, wie du die Spannung im Bauch halten kannst.', 'Die Füße bleiben am Boden, außer in Stufe 3.'],
    finish: 'Richte dich auf, bis du wieder gerade sitzt, und lass den Bauch locker.',
    startParts: { haltung: 'Du sitzt auf der vorderen Hälfte eines stabilen Stuhls oder Hockers.' },
    levels: [
      { diff: 'Kleines Zurücklehnen, die Hände bleiben auf den Oberschenkeln.', reps: 5, poses: { start: SIT_SIDE, lehn: P(SIT_SIDE, { s1: -12, s2: -10, neck: -4, aL: [152, 116], aR: [152, 116], fs: ON_THIGHS }) },
        moves: [mv('lehn', 4, 'Lehne dich mit langem Rücken ein Stück zurück, bis der Bauch arbeitet.', 'Zurücklehnen', { hold: 2, end: true, tr: 'head', act: ['bauch'], br: 'aus' }), mv('start', 3, 'Richte dich langsam wieder auf.', 'Aufrichten', { hold: 1, tr: 'head', act: ['bauch'], br: 'ein' })], repetitions: '5-mal' },
      { diff: 'Die Hände liegen an den Schultern, du lehnst dich weiter zurück und hältst 3 Sekunden.', reps: 4, stress: { ruecken: 2 }, poses: { start: P(SIT_SIDE, CROSS), lehn: P(SIT_SIDE, { ...CROSS, s1: -18, s2: -16, neck: -6 }) },
        startParts: { haende: 'Die Hände liegen vorn an den Schultern, die Ellbogen zeigen nach unten.' },
        moves: [mv('lehn', 4, 'Lehne dich mit langem Rücken zurück und halte die Spannung.', 'Zurücklehnen', { hold: 3, end: true, tr: 'head', act: ['bauch'], br: 'aus' }), mv('start', 4, 'Richte dich langsam wieder auf.', 'Aufrichten', { hold: 1, tr: 'head', act: ['bauch'], br: 'ein' })], repetitions: '4-mal, je 3 Sekunden halten' },
      { diff: 'Zurückgelehnt hebt sich abwechselnd ein Knie.', reps: 2, stress: { ruecken: 2, huefte: 2 },
        poses: { start: P(SIT_SIDE, CROSS), lehn: P(SIT_SIDE, { ...CROSS, s1: -15, s2: -13, neck: -5 }), a: P(SIT_SIDE, { ...CROSS, s1: -15, s2: -13, neck: -5, lL: [76, 178, 100] }), b: P(SIT_SIDE, { ...CROSS, s1: -15, s2: -13, neck: -5, lR: [76, 178, 100] }) },
        startParts: { haende: 'Die Hände liegen vorn an den Schultern, die Ellbogen zeigen nach unten.' },
        moves: [mv('lehn', 3, 'Lehne dich mit langem Rücken zurück.', 'Zurücklehnen', { tr: 'head', act: ['bauch'], br: 'aus' }), mv('a', 3, 'Hebe ein Knie ein Stück an. Der Oberkörper bleibt ruhig.', 'Knie heben', { hold: 1, end: true, tr: 'knL', act: ['bauch', 'huefte'] }), mv('lehn', 2, 'Setz den Fuß ab.', 'Absetzen', { tr: 'knL', act: ['bauch'] }),
          mv('b', 3, 'Jetzt das andere Knie.', 'Anderes Knie', { hold: 1, tr: 'knR', act: ['bauch', 'huefte'] }), mv('lehn', 2, 'Setz den Fuß ab.', 'Absetzen', { tr: 'knR', act: ['bauch'] }), mv('start', 3, 'Richte dich langsam wieder auf.', 'Aufrichten', { hold: 2, tr: 'head', act: ['bauch'], br: 'ein' })], repetitions: '2 Durchgänge' },
    ] },

  // ===== Rücken, Gesäß und Becken
  { id: 'bruecke', sub: 'k-ruecken', name: 'Beckenbrücke', goal: 'Gesäß und Rückseite der Beine kräftigen und die Hüfte strecken.',
    position: 'liegen', base: 'ruecken', prop: 'matte', equipment: 'Matte oder festes Bett', stress: { ruecken: 1, huefte: 1 }, muscles: ['gesaess', 'beinbeuger', 'rueckenstrecker'],
    joints: 'Die Hüftgelenke strecken sich, das Becken hebt sich von der Unterlage.', why: 'Kraft für Aufstehen, Treppensteigen und Gehen. Die Hüfte wird dabei aktiv gestreckt.',
    start: 'Leg dich auf den Rücken und stell beide Füße hüftbreit auf. Die Arme liegen neben dem Körper.', breathing: 'Atme aus, während sich das Becken hebt, und ein, wenn es sinkt. Halte die Luft oben nicht an.',
    mistakes: ['Das Becken zu hoch drücken, bis der Rücken ins Hohlkreuz geht.', 'Die Knie fallen nach außen oder innen.', 'Mit Schwung arbeiten.'],
    cues: ['Drück die Fersen in den Boden und spanne das Gesäß an, bevor sich das Becken hebt.', 'Heb das Becken höchstens so weit, bis Schultern, Hüfte und Knie eine Linie bilden.', 'Zieht es im Rücken oder in der Leiste, bleib kleiner.'],
    finish: 'Leg das Becken ab und lass die Beine locker. Zum Aufstehen drehst du dich erst auf die Seite.',
    levels: [
      { name: 'Kleine Beckenbrücke', diff: 'Das Becken hebt sich nur wenige Zentimeter.', reps: 5, poses: { start: LIE, hoch: bridge(9) },
        moves: [mv('hoch', 3, 'Spanne das Gesäß an und hebe das Becken ein kleines Stück.', 'Heben', { hold: 2, end: true, tr: 'mid', act: ['huefte'], br: 'aus' }), mv('start', 3, 'Leg das Becken langsam wieder ab.', 'Senken', { hold: 2, tr: 'mid', act: ['huefte'], br: 'ein' })], repetitions: '5-mal' },
      { name: 'Beckenbrücke halten', diff: 'Das Becken hebt sich, bis Schultern, Hüfte und Knie eine Linie bilden, und bleibt 4 Sekunden oben.', reps: 4, stress: { ruecken: 2, huefte: 2 }, poses: { start: LIE, hoch: bridge(21) },
        moves: [mv('hoch', 3, 'Hebe das Becken, bis Schultern, Hüfte und Knie eine Linie bilden.', 'Heben', { hold: 4, end: true, tr: 'mid', act: ['huefte', 'beine'], br: 'aus' }), mv('start', 4, 'Senke das Becken langsam Wirbel für Wirbel ab.', 'Senken', { hold: 2, tr: 'mid', act: ['huefte'], br: 'ein' })], repetitions: '4-mal, je 4 Sekunden halten' },
      { name: 'Beckenbrücke mit Fersenheben', diff: 'Das Becken bleibt oben, abwechselnd hebt sich ein Fuß. Das Becken darf dabei nicht kippen.', reps: 2, stress: { ruecken: 2, huefte: 3 }, poses: { start: LIE, hoch: bridge(21), a: bridge(21, 12, 0), b: bridge(21, 0, 12) },
        moves: [mv('hoch', 3, 'Hebe das Becken, bis Schultern, Hüfte und Knie eine Linie bilden.', 'Heben', { tr: 'mid', act: ['huefte'], br: 'aus' }), mv('a', 2, 'Hebe einen Fuß ein Stück an. Das Becken bleibt gerade.', 'Fuß heben', { hold: 2, end: true, tr: 'anL', act: ['huefte', 'beine'] }), mv('hoch', 2, 'Setz den Fuß ab.', 'Absetzen', { tr: 'anL', act: ['huefte'] }),
          mv('b', 2, 'Jetzt der andere Fuß.', 'Anderer Fuß', { hold: 2, tr: 'anR', act: ['huefte', 'beine'] }), mv('hoch', 2, 'Setz den Fuß ab.', 'Absetzen', { tr: 'anR', act: ['huefte'] }), mv('start', 4, 'Senke das Becken langsam ab.', 'Senken', { hold: 3, tr: 'mid', act: ['huefte'], br: 'ein' })], repetitions: '2 Durchgänge' },
    ] },

  { id: 'gesaess', sub: 'k-ruecken', name: 'Bein nach hinten führen', goal: 'Das Gesäß aktivieren und die Hüfte im Stehen strecken.',
    position: 'stehen', base: 'halt', prop: 'lehne', equipment: 'Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne', stress: { ruecken: 1, huefte: 1 }, muscles: ['gesaess', 'beinbeuger'],
    joints: 'Das Hüftgelenk streckt sich, das Standbein hält das Becken ruhig.', why: 'Das Gesäß ist der Motor beim Gehen und Aufstehen. Hier arbeitet es, ohne dass der Rücken mithilft.',
    start: 'Stell dich aufrecht hinter einen stabilen Stuhl und halte dich mit beiden Händen fest.', breathing: ATEM,
    mistakes: ['Ins Hohlkreuz gehen, um das Bein höher zu bekommen.', 'Den Oberkörper nach vorn kippen.', 'Mit Schwung arbeiten.'],
    cues: ['Der Oberkörper bleibt aufrecht, nur das Bein bewegt sich.', 'Das Bein geht nur ein kleines Stück nach hinten. Die Kraft kommt aus dem Gesäß.', 'Das Becken bleibt gerade und dreht nicht mit.'],
    finish: 'Stell dich wieder ruhig auf beide Füße. Halte dich fest, bis du sicher stehst.',
    levels: [
      { diff: 'Kleine Bewegung mit Festhalten.', reps: 3, poses: { start: STAND_SIDE, a: P(STAND_SIDE, { lL: [200, 202, 94] }), b: P(STAND_SIDE, { lR: [200, 202, 94] }) },
        moves: both('a', 'b', 3, 'Führe ein Bein gestreckt ein kleines Stück nach hinten. Der ganze Fuß hebt dabei vom Boden ab.', 'Stell den Fuß wieder neben den anderen.', 'Bein zurück', { tr: 'anL', trB: 'anR', act: ['huefte'], hold: 1 }), repetitions: '3-mal je Seite' },
      { diff: 'Etwas weiter nach hinten, hinten 3 Sekunden halten.', reps: 2, stress: { ruecken: 1, huefte: 2 }, poses: { start: STAND_SIDE, a: P(STAND_SIDE, { lL: [204, 206, 96] }), b: P(STAND_SIDE, { lR: [204, 206, 96] }) },
        moves: both('a', 'b', 3, 'Führe ein Bein gestreckt nach hinten, der Fuß ist in der Luft. Halte es dort, das Gesäß ist fest.', 'Stell den Fuß wieder neben den anderen.', 'Bein zurück', { tr: 'anL', trB: 'anR', act: ['huefte'], hold: 3 }), repetitions: '2-mal je Seite, je 3 Sekunden halten' },
      { diff: 'Ohne Festhalten, die Hände liegen in den Hüften. Das Standbein muss das Gleichgewicht halten.', reps: 2, prop: 'keine', base: 'frei', stress: { ruecken: 2, huefte: 2 }, needs: ['frei'], equipment: 'Nichts. Ein Stuhl in Reichweite gibt Sicherheit.',
        start: 'Stell dich aufrecht hin, die Hände liegen in den Hüften. Ein Stuhl steht in Reichweite.', startParts: { haende: 'Die Hände liegen in den Hüften.' },
        poses: { start: P(STAND, HIPS), a: P(STAND, { ...HIPS, s1: 3, s2: 4, lL: [204, 206, 96] }), b: P(STAND, { ...HIPS, s1: 3, s2: 4, lR: [204, 206, 96] }) },
        moves: both('a', 'b', 3, 'Führe ein Bein gestreckt nach hinten, der Fuß ist in der Luft. Halte das Gleichgewicht.', 'Stell den Fuß wieder neben den anderen.', 'Bein zurück', { tr: 'anL', trB: 'anR', act: ['huefte'], hold: 3 }), repetitions: '2-mal je Seite, je 3 Sekunden halten' },
    ] },

  { id: 'birddog', sub: 'k-ruecken', name: 'Bird Dog', goal: 'Rücken und Gesäß kräftigen und den Rumpf im Vierfüßlerstand ruhig halten.',
    position: 'boden', base: 'vier', prop: 'matte', equipment: 'Matte', stress: { ruecken: 1, schultern: 1, handgelenke: 2, knie: 1, huefte: 1 }, needs: ['stuetz', 'knien'], muscles: ['rueckenstrecker', 'gesaess', 'schulterguertel'],
    joints: 'Hüfte und Schulter strecken sich, Becken und Wirbelsäule bleiben ruhig.', why: 'Der Rücken wird kräftiger, ohne gestaucht zu werden. Gleichzeitig übt der Rumpf, Drehungen zu verhindern.',
    start: 'Komm in den Vierfüßlerstand. Die Hände stehen unter den Schultern, die Knie unter den Hüften.', breathing: 'Atme aus, während sich das Bein streckt und hebt, und ein, wenn es zurückkommt. Halte die Luft nicht an.',
    mistakes: ['Das Knie bleibt gebeugt: Das Bein ist erst richtig, wenn es von der Hüfte bis zur Ferse gestreckt ist.', 'Das Becken dreht sich auf oder kippt zur Seite.', 'Ins Hohlkreuz gehen.', 'Das Bein höher als die Hüfte heben.', 'Den Kopf in den Nacken legen.', 'Zu schnell werden. Die Übung wirkt durch die ruhige, kontrollierte Bewegung.'],
    cues: ['Streck das Bein ganz durch: Die Ferse schiebt nach hinten, das Knie ist gestreckt.', 'Beim Heben verlässt der ganze Fuß den Boden, auch der Fußrücken.', 'Mit Arm: Fingerspitzen, Rücken und Ferse bilden eine Linie.', 'Stell dir vor, auf deinem Rücken steht ein Glas Wasser.', 'Das Bein hebt sich höchstens bis auf Hüfthöhe.', 'Der Blick bleibt am Boden, der Nacken ist lang.'],
    finish: 'Setz Knie und Hand wieder ab, schieb das Gesäß kurz zu den Fersen und lockere die Handgelenke.',
    levels: [
      { diff: 'Nur das Bein: Es streckt sich nach hinten und hebt sich gestreckt bis auf Hüfthöhe. Der Fuß ist dabei ganz in der Luft, beide Hände bleiben am Boden.', reps: 3, stress: { ruecken: 2, schultern: 1, handgelenke: 2, knie: 1, huefte: 2 },
        poses: { start: Q, aLang: P(Q, { lL: BD_LONG }), a: P(Q, { lL: BD_UP }), bLang: P(Q, { lR: BD_LONG }), b: P(Q, { lR: BD_UP }) },
        moves: bird('Hebe das gestreckte Bein bis auf Hüfthöhe. Der ganze Fuß ist in der Luft, die Ferse schiebt nach hinten.', 'Bein heben', 'Senke das gestreckte Bein, bis die Zehenspitzen den Boden berühren.', { act: ['ruecken-unten', 'huefte'], hold: 2 }), repetitions: '3-mal je Seite, je 2 Sekunden halten' },
      { diff: 'Der klassische Bird Dog: Zum gestreckten Bein streckt sich der gegenüberliegende Arm nach vorn. Nur noch eine Hand und ein Knie tragen.', reps: 2, stress: { ruecken: 2, schultern: 2, handgelenke: 2, knie: 2, huefte: 2 },
        poses: { start: Q, aLang: P(Q, { lL: BD_LONG }), a: P(Q, { lL: BD_UP, aR: [86, 86], grip: 'L' }), bLang: P(Q, { lR: BD_LONG }), b: P(Q, { lR: BD_UP, aL: [86, 86], grip: 'R' }) },
        moves: bird('Hebe das gestreckte Bein auf Hüfthöhe und strecke den Arm der anderen Seite nach vorn.', 'Arm und Bein', 'Senke Bein und Arm. Die Hand steht wieder unter der Schulter.', { act: ['ruecken', 'huefte', 'schultern'], hold: 3 }), repetitions: '2-mal je Seite, je 3 Sekunden halten' },
      { diff: 'Wie Stufe 2, aber doppelt so lange gehalten: Arm und Bein bleiben 6 Sekunden ruhig in der Luft.', reps: 2, stress: { ruecken: 2, schultern: 3, handgelenke: 3, knie: 2, huefte: 2 },
        poses: { start: Q, aLang: P(Q, { lL: BD_LONG }), a: P(Q, { lL: BD_UP, aR: [86, 86], grip: 'L' }), bLang: P(Q, { lR: BD_LONG }), b: P(Q, { lR: BD_UP, aL: [86, 86], grip: 'R' }) },
        moves: bird('Hebe das gestreckte Bein auf Hüfthöhe, strecke den Arm der anderen Seite nach vorn und halte.', 'Arm und Bein', 'Senke Bein und Arm. Die Hand steht wieder unter der Schulter.', { act: ['ruecken', 'huefte', 'schultern'], hold: 6 }), repetitions: '2-mal je Seite, je 6 Sekunden halten' },
    ] },

  { id: 'beckenhalt', sub: 'k-ruecken', name: 'Becken halten: Bein zur Seite', goal: 'Die seitliche Hüftmuskulatur kräftigen, die das Becken beim Gehen waagerecht hält.',
    position: 'stehen', base: 'halt', prop: 'lehne', view: 'vorne', equipment: 'Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne', stress: { huefte: 1 }, muscles: ['gesaess', 'adduktoren'],
    joints: 'Das Hüftgelenk spreizt das Bein ab, das Standbein hält das Becken waagerecht.', why: 'Bei jedem Schritt steht man kurz auf einem Bein. Diese Muskeln verhindern, dass das Becken dabei absinkt.',
    start: 'Stell dich aufrecht hinter einen stabilen Stuhl und halte dich mit beiden Händen fest.', breathing: ATEM,
    mistakes: ['Den Oberkörper zur Gegenseite neigen.', 'Das Bein nach vorn statt zur Seite führen.', 'Die Hüfte des Standbeins seitlich herausschieben.'],
    cues: ['Der Oberkörper bleibt aufrecht.', 'Der Fuß zeigt nach vorn, das Bein geht nur ein kleines Stück zur Seite.', 'Zieht es in der Leiste, mach die Bewegung kleiner oder lass sie aus.'],
    finish: 'Stell dich wieder ruhig auf beide Füße. Halte dich fest, bis du sicher stehst.',
    levels: [
      { diff: 'Kleine Bewegung mit Festhalten.', reps: 3, poses: { start: STAND_FRONT, a: P(STAND_FRONT, { root: [148, 153], lL: [154, 154, 125], lR: [182, 182, 235] }), b: P(STAND_FRONT, { root: [152, 153], lL: [178, 178, 125], lR: [206, 206, 235] }) },
        moves: both('a', 'b', 3, 'Führe ein gestrecktes Bein ein kleines Stück zur Seite.', 'Stell den Fuß wieder neben den anderen.', 'Zur Seite', { tr: 'anL', trB: 'anR', act: ['huefte'], hold: 1 }), repetitions: '3-mal je Seite' },
      { diff: 'Das Bein bleibt 3 Sekunden außen.', reps: 2, stress: { huefte: 2 }, poses: { start: STAND_FRONT, a: P(STAND_FRONT, { root: [148, 153], lL: [150, 150, 125], lR: [182, 182, 235] }), b: P(STAND_FRONT, { root: [152, 153], lL: [178, 178, 125], lR: [210, 210, 235] }) },
        moves: both('a', 'b', 3, 'Führe ein gestrecktes Bein zur Seite und halte es dort.', 'Stell den Fuß wieder neben den anderen.', 'Zur Seite', { tr: 'anL', trB: 'anR', act: ['huefte'], hold: 3 }), repetitions: '2-mal je Seite, je 3 Sekunden halten' },
      { diff: 'Außen senkt sich das Bein nur halb und hebt sich wieder: Es kommt zwischendurch nicht zum Boden.', reps: 3, stress: { huefte: 3 },
        poses: { start: STAND_FRONT, a: P(STAND_FRONT, { root: [148, 153], lL: [150, 150, 125], lR: [182, 182, 235] }), a2: P(STAND_FRONT, { root: [148, 153], lL: [160, 160, 125], lR: [182, 182, 235] }), b: P(STAND_FRONT, { root: [152, 153], lL: [178, 178, 125], lR: [210, 210, 235] }), b2: P(STAND_FRONT, { root: [152, 153], lL: [178, 178, 125], lR: [200, 200, 235] }) },
        moves: [mv('a', 2, 'Führe ein gestrecktes Bein zur Seite.', 'Zur Seite', { tr: 'anL', act: ['huefte'], end: true }), mv('a2', 2, 'Senke es halb und hebe es wieder, ohne abzusetzen.', 'Halb senken', { tr: 'anL', act: ['huefte'] }), mv('a', 2, 'Und wieder nach außen.', 'Nach außen', { tr: 'anL', act: ['huefte'] }), mv('start', 2, 'Stell den Fuß ab.', 'Absetzen', { tr: 'anL', act: ['huefte'] }),
          mv('b', 2, 'Jetzt die andere Seite.', 'Andere Seite', { tr: 'anR', act: ['huefte'] }), mv('b2', 2, 'Halb senken, nicht absetzen.', 'Halb senken', { tr: 'anR', act: ['huefte'] }), mv('b', 2, 'Und wieder nach außen.', 'Nach außen', { tr: 'anR', act: ['huefte'] }), mv('start', 2, 'Stell den Fuß ab.', 'Absetzen', { tr: 'anR', act: ['huefte'] })], repetitions: '3 Durchgänge je Seite' },
    ] },

  { id: 'rueckenheben', sub: 'k-ruecken', name: 'Rücken kräftigen in Bauchlage', goal: 'Die Rückenstrecker sanft kräftigen.',
    position: 'boden', base: 'bauch', prop: 'matte', equipment: 'Matte', stress: { ruecken: 2, nacken: 1 }, muscles: ['rueckenstrecker', 'gesaess', 'schulterguertel'],
    joints: 'Die Brustwirbelsäule streckt sich leicht, die Schulterblätter ziehen zueinander.', why: 'Kräftige Rückenstrecker halten den Oberkörper aufrecht, ohne dass der Rücken ermüdet.',
    start: 'Leg dich auf den Bauch. Die Arme liegen neben dem Körper, die Stirn ruht auf der Matte.', breathing: 'Atme ein, während sich die Brust hebt, und aus, wenn sie sinkt. Halte die Luft oben nicht an.',
    mistakes: ['Den Kopf in den Nacken werfen.', 'Zu hoch kommen und ins Hohlkreuz drücken.', 'Mit Schwung arbeiten.'],
    cues: ['Der Blick bleibt zum Boden, der Nacken ist lang.', 'Die Brust hebt sich nur wenige Zentimeter.', 'Spanne das Gesäß leicht an, das schützt den unteren Rücken. Zieht es im Rücken, lass die Übung aus.'],
    finish: 'Leg Stirn und Arme ab und atme zwei Atemzüge ruhig. Zum Aufstehen stützt du dich über die Hände in den Vierfüßlerstand.',
    levels: [
      { diff: 'Nur Kopf und Brustbein lösen sich wenige Zentimeter von der Matte.', reps: 5, poses: { start: PRONE, hoch: P(PRONE, { s2: 84, neck: 82 }) },
        moves: [mv('hoch', 3, 'Hebe Stirn und Brustbein wenige Zentimeter an. Der Blick bleibt am Boden.', 'Heben', { hold: 2, end: true, tr: 'head', act: ['ruecken-oben'], br: 'ein' }), mv('start', 3, 'Leg dich langsam wieder ab.', 'Ablegen', { hold: 2, tr: 'head', act: ['ruecken-oben'], br: 'aus' })], repetitions: '5-mal' },
      { diff: 'Die Brust hebt sich etwas höher und bleibt 3 Sekunden oben.', reps: 4, stress: { ruecken: 3, nacken: 1 }, poses: { start: PRONE, hoch: P(PRONE, { s1: 88, s2: 78, neck: 76 }) },
        moves: [mv('hoch', 3, 'Hebe die Brust an und halte. Die Schulterblätter ziehen zueinander.', 'Heben', { hold: 3, end: true, tr: 'head', act: ['ruecken'], br: 'ein' }), mv('start', 3, 'Leg dich langsam wieder ab.', 'Ablegen', { hold: 2, tr: 'head', act: ['ruecken'], br: 'aus' })], repetitions: '4-mal, je 3 Sekunden halten' },
      { diff: 'Zusätzlich heben sich die gestreckten Arme neben dem Körper von der Matte.', reps: 4, stress: { ruecken: 3, nacken: 1, schultern: 1 }, poses: { start: PRONE, hoch: P(PRONE, { s1: 88, s2: 78, neck: 76, aL: [258, 258], aR: [258, 258] }) },
        moves: [mv('hoch', 3, 'Hebe Brust und Arme an. Die Hände ziehen Richtung Füße.', 'Heben', { hold: 3, end: true, tr: 'haL', act: ['ruecken', 'schultern'], br: 'ein' }), mv('start', 3, 'Leg dich langsam wieder ab.', 'Ablegen', { hold: 2, tr: 'haL', act: ['ruecken'], br: 'aus' })], repetitions: '4-mal, je 3 Sekunden halten' },
    ] },

  // ===== Schulter und Nacken
  { id: 'rudern', sub: 'k-schulter', name: 'Schulterblätter führen: Rudern ohne Gewicht', goal: 'Die Schulterblätter kontrolliert nach hinten und unten führen.',
    position: 'sitzen', base: 'sitz', prop: 'stuhl', equipment: 'Ein stabiler Stuhl ohne Rollen', stress: { schultern: 1 }, focus: 'oben', muscles: ['schulterguertel', 'oberarm', 'rueckenstrecker'],
    joints: 'Die Schulterblätter gleiten zur Wirbelsäule, die Ellbogen beugen sich.', why: 'Gut geführte Schulterblätter entlasten Schultergelenk und Nacken bei allem, was die Arme tun.',
    start: 'Setz dich aufrecht hin. Strecke beide Arme schräg nach vorn unten, die Handflächen zeigen zueinander.', breathing: 'Atme ein, während die Ellbogen nach hinten gehen, und aus, wenn die Arme wieder nach vorn gleiten.',
    mistakes: ['Die Schultern zu den Ohren ziehen.', 'Ins Hohlkreuz gehen.', 'Den Kopf nach vorn schieben.'],
    cues: ['Erst wandern die Schulterblätter nach hinten, dann folgen die Ellbogen.', 'Die Ellbogen bleiben nah am Körper und unter Schulterhöhe.', 'Der Brustkorb bleibt ruhig.'],
    finish: 'Lass die Arme sinken und die Schultern locker.',
    startParts: { haende: 'Beide Arme sind schräg nach vorn unten gestreckt, die Hände bleiben unter Schulterhöhe.' },
    levels: [
      { diff: 'Im Sitzen, ohne Halten.', reps: 6, poses: { start: P(SIT_SIDE, { aL: [110, 106], aR: [110, 106] }), zug: P(SIT_SIDE, { aL: [204, 112], aR: [204, 112], sh: [-3, 0] }) },
        moves: [mv('zug', 3, 'Zieh die Ellbogen nah am Körper nach hinten. Die Schulterblätter gehen zueinander.', 'Ziehen', { hold: 1, end: true, tr: 'elL', act: ['schultern', 'ruecken-oben'], br: 'ein' }), mv('start', 3, 'Lass die Arme langsam wieder nach vorn gleiten.', 'Nach vorn', { hold: 1, tr: 'elL', act: ['schultern'], br: 'aus' })], repetitions: '6-mal' },
      { diff: 'Hinten 3 Sekunden halten, die Schulterblätter ziehen bewusst nach unten.', reps: 5, stress: { schultern: 2 }, poses: { start: P(SIT_SIDE, { aL: [110, 106], aR: [110, 106] }), zug: P(SIT_SIDE, { aL: [208, 108], aR: [208, 108], sh: [-4, 1] }) },
        moves: [mv('zug', 3, 'Zieh die Ellbogen nach hinten und halte. Die Schulterblätter ziehen nach hinten unten.', 'Ziehen', { hold: 3, end: true, tr: 'elL', act: ['schultern', 'ruecken-oben'], br: 'ein' }), mv('start', 3, 'Lass die Arme langsam wieder nach vorn gleiten.', 'Nach vorn', { hold: 1, tr: 'elL', act: ['schultern'], br: 'aus' })], repetitions: '5-mal, je 3 Sekunden halten' },
      { name: 'Rudern ohne Gewicht, vorgebeugt im Stehen', diff: 'Im Stehen mit vorgeneigtem, langem Rücken. Rücken und Beine halten die Position.', position: 'stehen', base: 'frei', prop: 'keine', focus: null, reps: 5, stress: { schultern: 2, ruecken: 2 }, needs: ['frei'], equipment: 'Nichts',
        start: 'Stell dich hüftbreit hin, beuge die Knie leicht und neige den langen Rücken nach vorn. Die Arme hängen.', startParts: { haltung: 'Du stehst frei, die Knie leicht gebeugt, der Oberkörper mit langem Rücken nach vorn geneigt.', haende: 'Die Arme hängen senkrecht unter den Schultern.', ruecken: 'Der Rücken ist lang, der Blick geht schräg zum Boden.' },
        poses: { start: hinge(42, 14, 6), zug: hinge(42, 14, 6, { aL: [262, 172], aR: [262, 172], sh: [-3, 0] }) },
        moves: [mv('zug', 3, 'Zieh die Ellbogen nah am Körper nach oben hinten.', 'Ziehen', { hold: 2, end: true, tr: 'elL', act: ['schultern', 'ruecken-oben'], br: 'ein' }), mv('start', 3, 'Lass die Arme langsam wieder hängen.', 'Senken', { hold: 1, tr: 'elL', act: ['schultern'], br: 'aus' })], repetitions: '5-mal',
        finish: 'Richte dich mit langem Rücken auf und lass die Arme locker.' },
    ] },

  { id: 'wandliegestuetz', sub: 'k-schulter', name: 'Wandliegestütz', goal: 'Brust, Schultern und Arme kräftigen, ohne auf den Boden zu müssen.',
    position: 'stehen', base: 'wand', prop: 'wand', equipment: 'Eine freie Wand', stress: { schultern: 1, handgelenke: 1 }, muscles: ['brust', 'schulter', 'oberarm', 'schulterguertel'],
    joints: 'Ellbogen und Schultern beugen und strecken sich, der Rumpf bleibt gerade.', why: 'Die Kraft zum Abstützen und Wegdrücken, in einer Form, die sich über den Abstand zur Wand fein dosieren lässt.',
    start: 'Stell dich vor eine Wand und leg beide Hände flach an die Wand, etwas unter Schulterhöhe.', breathing: 'Atme ein, während du dich zur Wand neigst, und aus, wenn du dich wegdrückst.',
    mistakes: ['Das Becken hängt durch oder bleibt zurück.', 'Die Ellbogen zeigen weit nach außen.', 'Die Schultern wandern zu den Ohren.', 'Die Fersen heben ab.'],
    cues: ['Kopf, Rücken und Beine bleiben eine gerade Linie.', 'Die Ellbogen zeigen schräg nach unten, nicht zur Seite.', 'Die Hände bleiben unter Schulterhöhe. Schmerzt die Schulter, geh näher an die Wand oder lass die Übung aus.'],
    finish: 'Drück dich in den aufrechten Stand zurück und lass die Arme sinken.',
    levels: [
      { diff: 'Nah an der Wand, kleine Bewegung.', reps: 6, poses: { start: wall(8, wl1), tief: wall(15, wl1) },
        moves: [mv('tief', 3, 'Beuge die Ellbogen und neige dich mit geradem Körper zur Wand.', 'Zur Wand', { hold: 1, end: true, tr: 'mid', act: ['schultern', 'arme'], br: 'ein' }), mv('start', 3, 'Drück dich langsam wieder weg.', 'Wegdrücken', { hold: 1, tr: 'mid', act: ['schultern', 'arme'], br: 'aus' })], repetitions: '6-mal' },
      { diff: 'Ein Schritt weiter weg von der Wand: mehr Neigung, mehr Last auf Armen und Schultern.', reps: 6, stress: { schultern: 2, handgelenke: 2 }, poses: { start: wall(13, wl2), tief: wall(21, wl2) },
        startParts: { haltung: 'Du stehst vor einer freien Wand, etwas mehr als eine Armlänge entfernt.' },
        moves: [mv('tief', 3, 'Beuge die Ellbogen und neige dich mit geradem Körper zur Wand.', 'Zur Wand', { hold: 1, end: true, tr: 'mid', act: ['schultern', 'arme'], br: 'ein' }), mv('start', 3, 'Drück dich langsam wieder weg.', 'Wegdrücken', { hold: 1, tr: 'mid', act: ['schultern', 'arme'], br: 'aus' })], repetitions: '6-mal' },
      { diff: 'Noch weiter weg, 4 Sekunden langsam zur Wand und unten kurz halten.', reps: 5, stress: { schultern: 3, handgelenke: 2, ruecken: 1 }, poses: { start: wall(18, wl3), tief: wall(25, wl3) },
        startParts: { haltung: 'Du stehst vor einer freien Wand, gut einen Schritt mehr als eine Armlänge entfernt.' },
        moves: [mv('tief', 4, 'Neige dich ganz langsam zur Wand, vier Sekunden lang.', 'Langsam zur Wand', { hold: 2, end: true, tr: 'mid', act: ['schultern', 'arme'], br: 'ein' }), mv('start', 3, 'Drück dich kraftvoll, aber ohne Schwung weg.', 'Wegdrücken', { hold: 1, tr: 'mid', act: ['schultern', 'arme'], br: 'aus' })], repetitions: '5-mal' },
    ] },

  { id: 'nackenhalt', sub: 'k-schulter', name: 'Nacken stabilisieren: Kinn zurück', goal: 'Die tiefen Halsmuskeln ansteuern, die den Kopf über dem Rumpf halten.',
    position: 'sitzen', base: 'sitz', prop: 'stuhl', equipment: 'Ein stabiler Stuhl ohne Rollen', stress: { nacken: 1 }, focus: 'oben', muscles: ['hals', 'nacken'],
    joints: 'Der Kopf gleitet auf der Halswirbelsäule gerade nach hinten, ohne zu nicken.', why: 'Wer viel sitzt, schiebt den Kopf nach vorn. Diese Muskeln holen ihn zurück und entlasten den Nacken.',
    start: 'Setz dich aufrecht hin. Die Hände liegen auf den Oberschenkeln, der Blick geht geradeaus.', breathing: 'Atme ruhig und gleichmäßig weiter. Die Bewegung ist klein und braucht keinen Atemtakt.',
    mistakes: ['Das Kinn zur Brust senken statt zurückschieben.', 'Den Kopf in den Nacken legen.', 'Mit Kraft drücken.'],
    cues: ['Schieb das Kinn gerade nach hinten, als würdest du ein Doppelkinn machen.', 'Der Blick bleibt waagerecht.', 'Die Bewegung ist klein und sanft. Sie soll nicht schmerzen.'],
    finish: 'Lass den Kopf in seine entspannte Mitte zurückkommen.',
    levels: [
      { diff: 'Kurz zurückschieben und lösen.', reps: 6, poses: { start: P(SIT_SIDE, { neck: 12 }), zur: P(SIT_SIDE, { neck: -3, s2: 0 }) },
        moves: [mv('zur', 3, 'Schieb das Kinn gerade nach hinten. Der Hinterkopf wird lang.', 'Kinn zurück', { hold: 2, end: true, tr: 'head', act: ['nacken'] }), mv('start', 3, 'Lass langsam wieder locker.', 'Lösen', { hold: 1, tr: 'head', act: ['nacken'] })], repetitions: '6-mal' },
      { diff: 'Hinten 5 Sekunden halten.', reps: 4, stress: { nacken: 2 }, poses: { start: P(SIT_SIDE, { neck: 12 }), zur: P(SIT_SIDE, { neck: -3, s2: 0 }) },
        moves: [mv('zur', 3, 'Schieb das Kinn gerade nach hinten und halte die Position.', 'Kinn zurück', { hold: 5, end: true, tr: 'head', act: ['nacken'] }), mv('start', 3, 'Lass langsam wieder locker.', 'Lösen', { hold: 2, tr: 'head', act: ['nacken'] })], repetitions: '4-mal, je 5 Sekunden halten' },
    ] },

  { id: 'haltung', sub: 'k-schulter', name: 'Haltung und Aufrichtung', goal: 'Die Muskeln kräftigen, die dich aufrecht halten.',
    position: 'sitzen', base: 'sitz', prop: 'stuhl', equipment: 'Ein stabiler Stuhl ohne Rollen', stress: { ruecken: 1 }, muscles: ['rueckenstrecker', 'schulterguertel', 'bauch'],
    joints: 'Das Becken richtet sich auf, die Brustwirbelsäule streckt sich, die Schulterblätter gleiten nach hinten unten.', why: 'Aufrichten ist eine aktive Leistung. Wer sie übt, kann sie im Alltag länger halten.',
    start: 'Setz dich auf einen Stuhl und lass dich bewusst etwas zusammensinken. Die Hände liegen auf den Oberschenkeln.', breathing: 'Atme ein, während du dich aufrichtest, und aus, wenn du wieder locker lässt.',
    mistakes: ['Ins Hohlkreuz drücken.', 'Die Schultern hochziehen.', 'Das Kinn nach vorn schieben.'],
    cues: ['Wachse vom Scheitel aus nach oben.', 'Das Brustbein hebt sich, die Schultern bleiben tief.', 'Aufrecht heißt lang, nicht steif.'],
    finish: 'Bleib in einer aufrechten, aber lockeren Haltung sitzen oder stehen.',
    startParts: { ruecken: 'Du sitzt bewusst etwas zusammengesunken: der Rücken leicht rund, der Kopf etwas vorn.' },
    levels: [
      { diff: 'Aus dem runden Sitz aufrichten und wieder lösen.', reps: 5, poses: { start: P(SIT_SIDE, { s1: -6, s2: 16, neck: 24 }), auf: SIT_SIDE },
        moves: [mv('auf', 4, 'Richte Becken, Rücken und Kopf nacheinander auf. Wachse nach oben.', 'Aufrichten', { hold: 2, end: true, tr: 'head', act: ['ruecken'], br: 'ein' }), mv('start', 3, 'Lass wieder etwas locker.', 'Lösen', { hold: 1, tr: 'head', act: ['ruecken'], br: 'aus' })], repetitions: '5-mal' },
      { diff: 'Aufgerichtet ziehen die Schulterblätter nach hinten unten, 4 Sekunden halten.', reps: 4, stress: { ruecken: 1, schultern: 1 }, poses: { start: P(SIT_SIDE, { s1: -6, s2: 16, neck: 24 }), auf: P(SIT_SIDE, { s2: 0, neck: 0, sh: [-4, 1], aL: [186, 126], aR: [186, 126], fs: ON_THIGHS }) },
        moves: [mv('auf', 4, 'Richte dich auf und zieh die Schulterblätter nach hinten unten.', 'Aufrichten', { hold: 4, end: true, tr: 'head', act: ['ruecken', 'schultern'], br: 'ein' }), mv('start', 3, 'Lass wieder etwas locker.', 'Lösen', { hold: 1, tr: 'head', act: ['ruecken'], br: 'aus' })], repetitions: '4-mal, je 4 Sekunden halten' },
      { name: 'Haltung und Aufrichtung im Stehen', diff: 'Im Stehen, ohne Stuhl. Die Arme ziehen gestreckt nach hinten unten, 4 Sekunden halten.', position: 'stehen', base: 'frei', prop: 'keine', reps: 4, stress: { ruecken: 2, schultern: 1 }, needs: ['frei'], equipment: 'Nichts',
        start: 'Stell dich hüftbreit hin und lass Schultern und Kopf bewusst etwas nach vorn sinken.', startParts: { ruecken: 'Du stehst bewusst etwas zusammengesunken: die Schultern vorn, der Kopf etwas vorn.' },
        poses: { start: P(STAND, { s2: 12, neck: 20, sh: [3, 0], aL: [172, 166], aR: [172, 166] }), auf: P(STAND, { s2: 0, neck: 0, sh: [-4, 1], aL: [198, 194], aR: [198, 194] }) },
        moves: [mv('auf', 4, 'Richte dich auf und zieh die gestreckten Arme nach hinten unten.', 'Aufrichten', { hold: 4, end: true, tr: 'head', act: ['ruecken', 'schultern'], br: 'ein' }), mv('start', 3, 'Lass wieder etwas locker.', 'Lösen', { hold: 1, tr: 'head', act: ['ruecken'], br: 'aus' })], repetitions: '4-mal, je 4 Sekunden halten' },
    ] },

  // ===== Beine
  { id: 'kniebeuge', sub: 'k-beine', name: 'Kniebeuge', goal: 'Oberschenkel und Gesäß kräftigen, in einer Tiefe, die zu dir passt.',
    position: 'stehen', base: 'halt', prop: 'lehne', equipment: 'Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne', stress: { knie: 1, huefte: 1, ruecken: 1 }, muscles: ['oberschenkel', 'gesaess', 'beinbeuger'],
    joints: 'Hüft-, Knie- und Sprunggelenke beugen und strecken sich gemeinsam.', why: 'Die Bewegung von Hinsetzen, Aufstehen und Heben. Die Tiefe bestimmt die Last.',
    start: 'Stell dich schulterbreit hinter einen stabilen Stuhl, die Fußspitzen zeigen leicht nach außen. Halte dich mit beiden Händen fest.', breathing: 'Atme ein, während du in die Beuge gehst, und aus, wenn du dich aufrichtest.',
    mistakes: ['Nur die Knie nach vorn schieben, statt das Gesäß nach hinten zu setzen.', 'Die Knie fallen nach innen.', 'Die Fersen heben ab.', 'Der Rücken wird rund.', 'Tiefer gehen, als es sich gut anfühlt.'],
    cues: ['Die Bewegung beginnt in der Hüfte: Schieb das Gesäß nach hinten, als wolltest du dich auf einen Stuhl setzen.', 'Die Knie zeigen in Richtung der Zehen und bleiben über den Füßen.', 'Die Fersen bleiben am Boden, der Rücken bleibt gerade, die Brust zeigt nach vorn.', 'Geh nur so tief, wie es sich gut anfühlt. Zieht es in der Leiste oder im Knie, bleib flacher oder nimm Stufe 1.'],
    finish: 'Richte dich ganz auf und steh ruhig auf beiden Füßen.',
    levels: [
      { name: 'Kniebeuge mit Festhalten', diff: 'Mit Festhalten bis zur halben Tiefe: Die Oberschenkel senken sich etwa auf halbem Weg zur Waagerechten.', reps: 6, stress: { knie: 2, huefte: 1, ruecken: 1 }, poses: { start: STAND_WIDE_SIDE, tief: squat(STAND_WIDE_SIDE, 16, 62, 28) },
        moves: [mv('tief', 3, 'Schieb das Gesäß nach hinten, als wolltest du dich setzen, und beuge die Knie bis zur halben Tiefe.', 'Beugen', { hold: 1, end: true, tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('start', 3, 'Drück dich über die Fersen wieder hoch, bis du aufrecht stehst.', 'Aufrichten', { hold: 1, tr: 'mid', act: ['beine'], br: 'aus' })], repetitions: '6-mal' },
      { name: 'Kniebeuge', diff: 'Ohne Festhalten, bis die Oberschenkel waagerecht sind. Die Arme gehen als Gegengewicht nach vorn unten.', prop: 'keine', base: 'frei', reps: 6, stress: { knie: 2, huefte: 2, ruecken: 2 }, needs: ['frei'], equipment: 'Nichts. Ein Stuhl hinter dir gibt Sicherheit.',
        start: 'Stell dich schulterbreit hin, die Fußspitzen zeigen leicht nach außen. Die Arme hängen neben dem Körper.',
        poses: { start: STAND_WIDE, tief: squat(STAND_WIDE, 20, 90, 44, { aL: [150, 142], aR: [150, 142] }) },
        moves: [mv('tief', 3, 'Schieb das Gesäß weit nach hinten und geh tief, bis die Oberschenkel waagerecht sind. Die Arme gehen nach vorn unten.', 'Tief beugen', { hold: 1, end: true, tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('start', 3, 'Drück dich über die Fersen wieder hoch, bis du aufrecht stehst.', 'Aufrichten', { hold: 1, tr: 'mid', act: ['beine'], br: 'aus' })], repetitions: '6-mal' },
      { name: 'Kniebeuge mit Halten', diff: 'Wie Stufe 2, unten 3 Sekunden halten. Deutlich mehr Last für Knie, Hüfte und Leiste.', prop: 'keine', base: 'frei', reps: 5, stress: { knie: 3, huefte: 3, ruecken: 2 }, needs: ['frei'], equipment: 'Nichts. Ein Stuhl hinter dir gibt Sicherheit.',
        start: 'Stell dich schulterbreit hin, die Fußspitzen zeigen leicht nach außen. Die Arme hängen neben dem Körper.',
        poses: { start: STAND_WIDE, tief: squat(STAND_WIDE, 20, 90, 44, { aL: [150, 142], aR: [150, 142] }) },
        moves: [mv('tief', 3, 'Schieb das Gesäß weit nach hinten und geh tief, bis die Oberschenkel waagerecht sind. Dort halten.', 'Tief beugen und halten', { hold: 3, end: true, tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('start', 3, 'Drück dich über die Fersen wieder hoch, bis du aufrecht stehst.', 'Aufrichten', { hold: 1, tr: 'mid', act: ['beine'], br: 'aus' })], repetitions: '5-mal, unten je 3 Sekunden halten' },
    ] },

  { id: 'aufstehen', sub: 'k-beine', name: 'Aufstehen und Hinsetzen', goal: 'Die Kraft zum Aufstehen erhalten und aufbauen.',
    position: 'sitzen', base: 'sitz', prop: 'stuhl', equipment: 'Ein stabiler Stuhl ohne Rollen', stress: { knie: 1, huefte: 1, ruecken: 1 }, needs: ['frei'], muscles: ['oberschenkel', 'gesaess'],
    joints: 'Hüften und Knie strecken sich, der Oberkörper neigt sich erst vor und richtet sich dann auf.', why: 'Aufstehen ist die Kraftübung des Alltags. Wer sie kontrolliert kann, bleibt selbstständig.',
    start: 'Setz dich auf die vordere Hälfte eines stabilen Stuhls. Stell die Füße hüftbreit etwas hinter die Knie.', breathing: 'Atme aus, während du aufstehst, und ein, während du dich langsam hinsetzt.',
    mistakes: ['Mit Schwung hochschnellen.', 'Sich auf den Stuhl fallen lassen.', 'Die Knie fallen nach innen.'],
    cues: ['Erst die Nase über die Zehen bringen, dann aufstehen.', 'Drück dich über die ganzen Füße nach oben.', 'Setz dich langsam und leise hin.', 'Steht der Stuhl an einer Wand, kann er nicht wegrutschen.'],
    finish: 'Bleib nach dem letzten Hinsetzen aufrecht sitzen und atme ruhig aus.',
    startParts: { haltung: 'Du sitzt auf der vorderen Hälfte eines stabilen Stuhls oder Hockers.', fuesse: 'Die Füße stehen hüftbreit und etwas hinter den Knien.' },
    levels: [
      { diff: 'Die Hände stützen sich beim Aufstehen auf den Oberschenkeln ab.', reps: 4, poses: { start: sitTo([125, 204], 0), vor: sitTo([140, 197], 30, { aL: [150, 120], aR: [150, 120], fs: ON_THIGHS }), halb: sitTo([156, 173], 16, { aL: [166, 150], aR: [166, 150], fs: ON_THIGHS }), stand: sitTo([168, 153], 1, { aL: [176, 172], aR: [176, 172], ...UPRIGHT }) },
        moves: [mv('vor', 2, 'Neige den Oberkörper vor und stütz die Hände auf die Oberschenkel.', 'Vorneigen', { tr: 'head', act: ['beine'] }), mv('halb', 1.5, 'Drück dich mit Hilfe der Hände aus dem Sitz hoch.', 'Hochdrücken', { tr: 'mid', act: ['beine', 'huefte'], br: 'aus' }), mv('stand', 1.5, 'Streck Knie und Hüften ganz durch, bis du aufrecht stehst.', 'Aufrichten', { hold: 1, end: true, tr: 'mid', act: ['beine', 'huefte'], br: 'aus' }),
          mv('halb', 1.5, 'Schieb das Gesäß nach hinten und beuge die Knie.', 'Gesäß zurück', { tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('vor', 1.5, 'Senke dich langsam bis kurz über den Stuhl.', 'Senken', { tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('start', 2, 'Setz dich leise hin und richte dich auf.', 'Hinsetzen', { hold: 1, tr: 'head', act: ['beine'] })], repetitions: '4-mal' },
      { diff: 'Ohne Abstützen: Die Hände liegen an den Schultern.', reps: 4, stress: { knie: 2, huefte: 2, ruecken: 1 }, startParts: { haende: 'Die Hände liegen vorn an den Schultern, die Ellbogen zeigen nach unten.' },
        poses: { start: sitTo([125, 204], 0, CROSS), vor: sitTo([140, 197], 32, CROSS), halb: sitTo([156, 173], 16, CROSS), stand: sitTo([168, 153], 1, { ...CROSS, ...UPRIGHT }) },
        moves: [mv('vor', 2, 'Neige den Oberkörper mit langem Rücken vor.', 'Vorneigen', { tr: 'head', act: ['beine'] }), mv('halb', 1.5, 'Drück dich ohne Hände über die Fersen aus dem Sitz hoch.', 'Hochdrücken', { tr: 'mid', act: ['beine', 'huefte'], br: 'aus' }), mv('stand', 1.5, 'Streck Knie und Hüften ganz durch, bis du aufrecht stehst.', 'Aufrichten', { hold: 1, end: true, tr: 'mid', act: ['beine', 'huefte'], br: 'aus' }),
          mv('halb', 1.5, 'Schieb das Gesäß nach hinten und beuge die Knie.', 'Gesäß zurück', { tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('vor', 1.5, 'Senke dich langsam bis kurz über den Stuhl.', 'Senken', { tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('start', 2, 'Setz dich leise hin und richte dich auf.', 'Hinsetzen', { hold: 1, tr: 'head', act: ['beine'] })], repetitions: '4-mal' },
      { diff: 'Ohne Hände und mit 5 Sekunden langem Hinsetzen. Das langsame Absenken kostet die meiste Kraft.', reps: 3, stress: { knie: 3, huefte: 2, ruecken: 1 }, startParts: { haende: 'Die Hände liegen vorn an den Schultern, die Ellbogen zeigen nach unten.' },
        poses: { start: sitTo([125, 204], 0, CROSS), vor: sitTo([140, 197], 32, CROSS), halb: sitTo([156, 173], 16, CROSS), stand: sitTo([168, 153], 1, { ...CROSS, ...UPRIGHT }) },
        moves: [mv('vor', 2, 'Neige den Oberkörper mit langem Rücken vor.', 'Vorneigen', { tr: 'head', act: ['beine'] }), mv('halb', 1.5, 'Drück dich ohne Hände über die Fersen aus dem Sitz hoch.', 'Hochdrücken', { tr: 'mid', act: ['beine', 'huefte'], br: 'aus' }), mv('stand', 1.5, 'Streck Knie und Hüften ganz durch, bis du aufrecht stehst.', 'Aufrichten', { hold: 1, end: true, tr: 'mid', act: ['beine', 'huefte'], br: 'aus' }),
          mv('halb', 2.5, 'Schieb das Gesäß nach hinten und beuge die Knie, ganz langsam.', 'Gesäß zurück', { tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('vor', 2.5, 'Senke dich weiter langsam bis kurz über den Stuhl. Das Absenken dauert fünf Sekunden.', 'Langsam senken', { tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('start', 2, 'Setz dich leise hin und richte dich auf.', 'Hinsetzen', { hold: 2, tr: 'head', act: ['beine'] })], repetitions: '3-mal' },
    ] },

  { id: 'wadenheben', sub: 'k-beine', name: 'Wadenheben', goal: 'Waden und Fußgelenke kräftigen.',
    position: 'stehen', base: 'halt', prop: 'lehne', equipment: 'Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne', stress: {}, muscles: ['waden', 'schienbein'],
    joints: 'Die Sprunggelenke strecken sich, der Körper hebt sich gerade nach oben.', why: 'Kräftige Waden tragen beim Gehen und Treppensteigen und helfen dem Blut zurück zum Herzen.',
    start: 'Stell dich hüftbreit hinter einen stabilen Stuhl und halte dich mit beiden Händen fest.', breathing: ATEM,
    mistakes: ['Die Füße kippen nach außen.', 'Mit Schwung hochschnellen.', 'Die Fersen fallen lassen.'],
    cues: ['Heb dich gerade nach oben, das Gewicht bleibt über den Großzehenballen.', 'Die Knie bleiben locker gestreckt.', 'Senke die Fersen langsam ab.'],
    finish: 'Stell beide Fersen ab und steh ruhig. Halte dich fest, bis du sicher stehst.',
    levels: [
      { diff: 'Auf beiden Füßen, ohne Halten.', reps: 8, poses: { start: STAND_SIDE, hoch: P(STAND_SIDE, { root: [152, 143.5], lL: [180, 180, 124], lR: [180, 180, 124] }) },
        moves: [mv('hoch', 2, 'Hebe beide Fersen, bis du auf den Fußballen stehst.', 'Fersen hoch', { hold: 1, end: true, tr: 'anL', act: ['unterschenkel'] }), mv('start', 3, 'Senke die Fersen langsam ab.', 'Senken', { hold: 1, tr: 'anL', act: ['unterschenkel'] })], repetitions: '8-mal' },
      { diff: 'Oben 3 Sekunden halten und 4 Sekunden lang senken.', reps: 5, poses: { start: STAND_SIDE, hoch: P(STAND_SIDE, { root: [152, 143.5], lL: [180, 180, 124], lR: [180, 180, 124] }) },
        moves: [mv('hoch', 2, 'Hebe beide Fersen und halte oben.', 'Fersen hoch', { hold: 3, end: true, tr: 'anL', act: ['unterschenkel'] }), mv('start', 4, 'Senke die Fersen ganz langsam ab.', 'Langsam senken', { hold: 1, tr: 'anL', act: ['unterschenkel'] })], repetitions: '5-mal, je 3 Sekunden halten' },
      { name: 'Wadenheben auf einem Bein', diff: 'Auf einem Bein, mit Festhalten. Das ganze Gewicht liegt auf einer Wade.', reps: 2, stress: { knie: 1 },
        poses: { start: STAND_SIDE, einL: P(STAND_SIDE, { lR: [158, 216, 106] }), hochL: P(STAND_SIDE, { root: [152, 143.5], lL: [180, 180, 124], lR: [158, 216, 106] }), einR: P(STAND_SIDE, { lL: [158, 216, 106] }), hochR: P(STAND_SIDE, { root: [152, 143.5], lR: [180, 180, 124], lL: [158, 216, 106] }) },
        moves: [mv('einL', 2, 'Löse einen Fuß vom Boden.', 'Ein Bein', { tr: 'anR', act: ['unterschenkel'] }), mv('hochL', 2, 'Hebe die Ferse des Standbeins.', 'Ferse hoch', { hold: 1, end: true, tr: 'anL', act: ['unterschenkel'] }), mv('einL', 3, 'Senke sie langsam ab.', 'Senken', { tr: 'anL', act: ['unterschenkel'] }), mv('hochL', 2, 'Noch einmal hoch.', 'Ferse hoch', { hold: 1, tr: 'anL', act: ['unterschenkel'] }), mv('einL', 3, 'Und senken.', 'Senken', { tr: 'anL', act: ['unterschenkel'] }),
          mv('einR', 3, 'Wechsle das Standbein.', 'Seite wechseln', { tr: 'anL', act: ['unterschenkel'] }), mv('hochR', 2, 'Hebe die Ferse des Standbeins.', 'Ferse hoch', { hold: 1, tr: 'anR', act: ['unterschenkel'] }), mv('einR', 3, 'Senke sie langsam ab.', 'Senken', { tr: 'anR', act: ['unterschenkel'] }), mv('hochR', 2, 'Noch einmal hoch.', 'Ferse hoch', { hold: 1, tr: 'anR', act: ['unterschenkel'] }), mv('einR', 3, 'Und senken.', 'Senken', { tr: 'anR', act: ['unterschenkel'] }), mv('start', 2, 'Stell beide Füße ab.', 'Absetzen', { tr: 'anL', act: ['unterschenkel'] })], repetitions: '2 Durchgänge, je 2-mal pro Bein' },
    ] },

  { id: 'beinheben', sub: 'k-beine', name: 'Beinheben im Liegen', goal: 'Den Oberschenkel kräftigen, ohne Knie und Hüfte zu belasten.',
    position: 'liegen', base: 'ruecken', prop: 'matte', equipment: 'Matte oder festes Bett', stress: { huefte: 1, ruecken: 1 }, muscles: ['oberschenkel', 'hueftbeuger', 'bauch'],
    joints: 'Das Knie bleibt gestreckt, die Hüfte beugt sich und hebt das ganze Bein.', why: 'Der Oberschenkel arbeitet, ohne dass das Knie Gewicht trägt. Das aufgestellte Bein schützt den Rücken.',
    start: 'Leg dich auf den Rücken. Ein Bein ist aufgestellt, das andere liegt gestreckt.', breathing: 'Atme aus, während sich das Bein hebt, und ein, wenn es sinkt. Halte die Luft nicht an.',
    mistakes: ['Ins Hohlkreuz gehen.', 'Das Knie beim Heben beugen.', 'Das Bein fallen lassen.'],
    cues: ['Spanne erst den Oberschenkel an, bis das Knie ganz gestreckt ist. Dann hebe.', 'Der untere Rücken bleibt ruhig auf der Unterlage.', 'Zieht es in der Leiste, heb das Bein weniger hoch oder lass die Übung aus.'],
    finish: 'Stell beide Füße auf und lass die Beine locker. Zum Aufstehen drehst du dich erst auf die Seite.',
    startParts: { fuesse: 'Ein Fuß ist aufgestellt. Am gestreckten Bein zeigen die Zehen zur Decke.', beine: 'Ein Knie ist gebeugt und zeigt zur Decke, das andere Bein liegt gestreckt.' },
    levels: [1, 2, 3].map((n) => {
      const up = n === 1 ? 82 : 62, hold = n === 3 ? 3 : 1;
      const sL = P(LIE, { lL: [92, 92, 8] }), sR = P(LIE, { lR: [92, 92, 8] });
      return { diff: ['Die Ferse hebt sich nur eine Handbreit.', 'Das Bein hebt sich bis auf die Höhe des anderen Knies.', 'Bis auf Kniehöhe heben und oben 3 Sekunden halten.'][n - 1], reps: 2, stress: n === 1 ? undefined : { huefte: 2, ruecken: n === 3 ? 2 : 1 },
        poses: { start: sL, hochL: P(LIE, { lL: [up, up, 8] }), startR: sR, hochR: P(LIE, { lR: [up, up, 8] }) },
        moves: [mv('hochL', 3, n === 1 ? 'Spanne den Oberschenkel an und hebe die Ferse eine Handbreit.' : 'Spanne den Oberschenkel an und hebe das gestreckte Bein bis auf Kniehöhe.', 'Bein heben', { hold, end: true, tr: 'anL', act: ['beinL', 'huefte'], br: 'aus' }), mv('start', 3, 'Senke das Bein langsam ab.', 'Senken', { hold: 1, tr: 'anL', act: ['beinL'], br: 'ein' }),
          mv('startR', 3, 'Wechsle die Seite: Stell dieses Bein auf und strecke das andere.', 'Seite wechseln', { tr: 'knL', act: ['beine'] }), mv('hochR', 3, 'Hebe jetzt das andere Bein.', 'Bein heben', { hold, tr: 'anR', act: ['beinR', 'huefte'], br: 'aus' }), mv('startR', 3, 'Senke das Bein langsam ab.', 'Senken', { hold: 1, tr: 'anR', act: ['beinR'], br: 'ein' }), mv('start', 3, 'Wechsle zurück.', 'Seite wechseln', { tr: 'knL', act: ['beine'] })],
        repetitions: n === 3 ? '2-mal je Bein, je 3 Sekunden halten' : '2-mal je Bein' };
    }) },

  { id: 'gleichgewicht', sub: 'k-beine', name: 'Gleichgewicht auf einem Bein', goal: 'Standsicherheit und Kontrolle über das Standbein üben.',
    position: 'stehen', base: 'halt', prop: 'lehne', equipment: 'Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne', stress: { huefte: 1 }, muscles: ['gesaess', 'oberschenkel', 'waden'],
    joints: 'Fuß, Knie und Hüfte des Standbeins gleichen kleine Schwankungen aus.', why: 'Gleichgewicht lässt sich üben wie Kraft. Es schützt vor Stolpern und Stürzen.',
    start: 'Stell dich aufrecht hinter einen stabilen Stuhl und halte dich mit beiden Händen fest.', breathing: ATEM,
    mistakes: ['Das Standbein durchdrücken.', 'Die Hüfte seitlich herausschieben.', 'Auf den Boden schauen.'],
    cues: ['Das Knie des Standbeins bleibt locker.', 'Der Blick ruht auf einem festen Punkt vor dir.', 'Wackeln gehört dazu. Setz den Fuß ab, sobald du unsicher wirst.'],
    finish: 'Stell dich wieder ruhig auf beide Füße. Halte dich fest, bis du sicher stehst.',
    levels: [
      { diff: 'Ein Fuß löst sich nur wenig vom Boden, 4 Sekunden, mit Festhalten.', reps: 2, poses: { start: STAND_SIDE, a: P(STAND_SIDE, { lL: [150, 202, 102] }), b: P(STAND_SIDE, { lR: [150, 202, 102] }) },
        moves: both('a', 'b', 3, 'Verlagere das Gewicht auf ein Bein und löse den anderen Fuß vom Boden.', 'Stell den Fuß wieder ab.', 'Fuß lösen', { tr: 'anL', trB: 'anR', act: ['beine'], hold: 4 }), repetitions: '2-mal je Seite, je 4 Sekunden' },
      { diff: 'Das Knie hebt sich bis auf Hüfthöhe, 5 Sekunden, mit Festhalten.', reps: 2, stress: { huefte: 2 }, poses: { start: STAND_SIDE, a: P(STAND_SIDE, { lL: [112, 182, 98] }), b: P(STAND_SIDE, { lR: [112, 182, 98] }) },
        moves: both('a', 'b', 3, 'Hebe ein Knie bis auf Hüfthöhe und halte das Gleichgewicht.', 'Stell den Fuß wieder ab.', 'Knie heben', { tr: 'knL', trB: 'knR', act: ['beine', 'huefte'], hold: 5 }), repetitions: '2-mal je Seite, je 5 Sekunden' },
      { diff: 'Ohne Festhalten, die Hände liegen in den Hüften.', reps: 2, prop: 'keine', base: 'frei', stress: { huefte: 2, knie: 1 }, needs: ['frei'], equipment: 'Nichts. Ein Stuhl in Reichweite gibt Sicherheit.',
        start: 'Stell dich aufrecht hin, die Hände liegen in den Hüften. Ein Stuhl steht in Reichweite.', startParts: { haende: 'Die Hände liegen in den Hüften.' },
        poses: { start: P(STAND, HIPS), a: P(STAND, { ...HIPS, lL: [112, 182, 98] }), b: P(STAND, { ...HIPS, lR: [112, 182, 98] }) },
        moves: both('a', 'b', 3, 'Hebe ein Knie bis auf Hüfthöhe und halte frei das Gleichgewicht.', 'Stell den Fuß wieder ab.', 'Knie heben', { tr: 'knL', trB: 'knR', act: ['beine', 'huefte'], hold: 5 }), repetitions: '2-mal je Seite, je 5 Sekunden' },
    ] },

  // ===== Ganzkörper
  { id: 'beugeziehen', sub: 'k-ganz', name: 'Kniebeuge mit Armzug', goal: 'Beine, Rücken und Schultern in einer Bewegung kräftigen.',
    position: 'stehen', base: 'frei', prop: 'keine', equipment: 'Nichts. Ein Stuhl hinter dir gibt Sicherheit.', stress: { knie: 1, huefte: 1, ruecken: 1, schultern: 1 }, needs: ['frei'], muscles: ['oberschenkel', 'gesaess', 'schulterguertel'],
    joints: 'Beim Beugen gehen die Arme nach vorn, beim Aufrichten ziehen die Ellbogen nach hinten.', why: 'Beine und Oberkörper arbeiten zusammen, wie beim Heben und Heranziehen im Alltag.',
    start: 'Stell dich schulterbreit hin, die Fußspitzen zeigen leicht nach außen. Die Arme hängen neben dem Körper.', breathing: 'Atme ein, während du in die Beuge gehst, und aus, während du dich aufrichtest und die Ellbogen zurückziehst.',
    mistakes: ['Die Knie fallen nach innen.', 'Der Rücken wird rund.', 'Die Schultern wandern zu den Ohren.'],
    cues: ['Schieb das Gesäß nach hinten, die Fersen bleiben am Boden.', 'Die Hände bleiben unter Schulterhöhe.', 'Beim Aufrichten gehen erst die Schulterblätter zurück, dann die Ellbogen.'],
    finish: 'Steh aufrecht, lass die Arme sinken und die Schultern locker.',
    levels: [[14, 50, 26], [16, 62, 32], [20, 86, 42]].map(([sg, ta, le], i) => ({ diff: ['Flache Beuge: Das Gesäß geht ein Stück nach hinten und unten.', 'Die Beuge geht bis zur halben Tiefe.', 'Tief, bis die Oberschenkel fast waagerecht sind, unten 2 Sekunden halten.'][i], reps: 5, stress: i === 0 ? undefined : { knie: 2, huefte: 2, ruecken: 2, schultern: 1 },
      poses: { start: STAND_WIDE, tief: squat(STAND_WIDE, sg, ta, le, { aL: [108 + le, 100 + le], aR: [108 + le, 100 + le] }), zug: P(STAND_WIDE, { aL: [206, 116], aR: [206, 116], sh: [-3, 0] }) },
      moves: [mv('tief', 3, 'Schieb das Gesäß nach hinten in die Beuge und nimm die Arme nach vorn unten.', 'Beugen', { hold: i === 2 ? 2 : 1, end: true, tr: 'mid', act: ['beine', 'huefte'], br: 'ein' }), mv('zug', 3, 'Richte dich auf und zieh die Ellbogen nach hinten.', 'Aufrichten und ziehen', { hold: 1, tr: 'elL', act: ['schultern', 'ruecken-oben'], br: 'aus' }), mv('start', 2, 'Lass die Arme sinken.', 'Arme lösen', { tr: 'haL', act: ['schultern'] })],
      repetitions: '5-mal' })) },

  { id: 'koordination', sub: 'k-ganz', name: 'Über Kreuz: Hand zum Knie', goal: 'Das Zusammenspiel von Arm und gegenüberliegendem Bein üben.',
    position: 'sitzen', base: 'sitz', prop: 'stuhl', equipment: 'Ein stabiler Stuhl ohne Rollen', stress: { huefte: 1 }, muscles: ['hueftbeuger', 'bauch', 'schulter'],
    joints: 'Eine Hüfte beugt sich, der Arm der anderen Seite kommt dem Knie entgegen.', why: 'Über-Kreuz-Bewegungen sind das Muster des Gehens. Sie fordern Koordination und Rumpf zugleich.',
    start: 'Setz dich aufrecht hin. Die Hände liegen auf den Oberschenkeln.', breathing: 'Atme ruhig und gleichmäßig weiter. Finde ein Tempo, in dem du nicht aus dem Takt kommst.',
    mistakes: ['Den Oberkörper zum Knie krümmen.', 'Die Hand nur in die Luft strecken, statt das Knie zu berühren.', 'Zu schnell werden.', 'Immer dieselbe Seite nehmen.'],
    cues: ['Das Knie kommt hoch zur Hand, nicht der Oberkörper zum Knie.', 'Die Hand berührt den Oberschenkel der anderen Seite kurz vor dem Knie.', 'Bleib aufrecht.', 'Langsam und genau ist besser als schnell.'],
    finish: 'Stell beide Füße ab, leg die Hände auf die Oberschenkel und atme ruhig aus.',
    levels: [
      { diff: 'Im Sitzen. Der Stuhl trägt dich, du brauchst kein Gleichgewicht.', reps: 3, poses: { start: SIT_SIDE, a: cross(SIT_SIDE, 'R', [74, 178, 100]), b: cross(SIT_SIDE, 'L', [74, 178, 100]), va: crossVia(SIT_SIDE, 'R', [80, 178, 98]), vb: crossVia(SIT_SIDE, 'L', [80, 178, 98]) },
        moves: bothVia('a', 'va', 'b', 'vb', 3, 'Hebe ein Knie und führe die Hand der anderen Seite zum Knie.', 'Setz Fuß und Hand wieder ab.', 'Hand zum Knie', { tr: 'knR', trB: 'knL', act: ['huefte', 'bauch'] }), repetitions: '3-mal je Seite' },
      { name: 'Über Kreuz im Stehen', diff: 'Im Stehen ohne Festhalten. Das Standbein muss das Gleichgewicht halten.', position: 'stehen', base: 'frei', prop: 'keine', reps: 3, stress: { huefte: 2 }, needs: ['frei'], equipment: 'Nichts. Ein Stuhl in Reichweite gibt Sicherheit.',
        start: 'Stell dich hüftbreit hin. Die Arme hängen neben dem Körper.',
        poses: { start: STAND, a: cross(STAND, 'R', [76, 176, 98], [196, 186]), b: cross(STAND, 'L', [76, 176, 98], [196, 186]) },
        moves: both('a', 'b', 3, 'Hebe ein Knie und führe die Hand der anderen Seite zum Knie.', 'Stell den Fuß ab und lass den Arm sinken.', 'Hand zum Knie', { tr: 'knR', trB: 'knL', act: ['huefte', 'bauch'], hold: 1 }), repetitions: '3-mal je Seite' },
      { name: 'Über Kreuz im Stehen, mit Halten', diff: 'Im Stehen, oben 3 Sekunden auf einem Bein halten.', position: 'stehen', base: 'frei', prop: 'keine', reps: 2, stress: { huefte: 2, knie: 1 }, needs: ['frei'], equipment: 'Nichts. Ein Stuhl in Reichweite gibt Sicherheit.',
        start: 'Stell dich hüftbreit hin. Die Arme hängen neben dem Körper.',
        poses: { start: STAND, a: cross(STAND, 'R', [76, 176, 98], [196, 186]), b: cross(STAND, 'L', [76, 176, 98], [196, 186]) },
        moves: both('a', 'b', 3, 'Hebe ein Knie, führe die Hand der anderen Seite zum Knie und halte.', 'Stell den Fuß ab und lass den Arm sinken.', 'Hand zum Knie', { tr: 'knR', trB: 'knL', act: ['huefte', 'bauch'], hold: 3 }), repetitions: '2-mal je Seite, je 3 Sekunden halten' },
    ] },

  { id: 'vierfuessler', sub: 'k-ganz', name: 'Beweglichkeit im Vierfüßler: Zurückschieben', goal: 'Hüften, Schultern und Rücken gemeinsam beweglich halten.',
    position: 'boden', base: 'vier', prop: 'matte', equipment: 'Matte', stress: { knie: 2, handgelenke: 1, schultern: 1, huefte: 1 }, needs: ['stuetz', 'knien'], muscles: ['rueckenstrecker', 'gesaess', 'schulterguertel'],
    joints: 'Hüften und Knie beugen sich, die Schultern öffnen sich, der Rücken bleibt lang.', why: 'Eine Bewegung, die viele Gelenke zugleich sanft durchbewegt und auf Kraftübungen am Boden vorbereitet.',
    start: 'Komm in den Vierfüßlerstand. Die Hände stehen unter den Schultern, die Knie unter den Hüften.', breathing: 'Atme aus, während das Gesäß nach hinten wandert, und ein, wenn du nach vorn kommst.',
    mistakes: ['Den Rücken rund machen.', 'Die Hände mitrutschen lassen.', 'In die Knie drücken, obwohl es schmerzt.'],
    cues: ['Die Hände bleiben, wo sie sind.', 'Der Rücken bleibt lang, das Gesäß wandert Richtung Fersen.', 'Geh nur so weit, wie Knie und Hüften es angenehm zulassen.'],
    finish: 'Komm in den Vierfüßlerstand zurück und lockere die Handgelenke.',
    levels: [
      { diff: 'Das Gesäß wandert nur ein kleines Stück nach hinten.', reps: 5, poses: { start: Q, hinten: rockBack(18) },
        moves: [mv('hinten', 4, 'Schiebe das Gesäß ein Stück Richtung Fersen. Die Hände bleiben stehen, die Arme bleiben gestreckt.', 'Zurückschieben', { hold: 1, end: true, tr: 'mid', act: ['huefte', 'ruecken'], br: 'aus' }), mv('start', 3, 'Komm zurück über die Knie.', 'Nach vorn', { hold: 1, tr: 'mid', act: ['huefte'], br: 'ein' })], repetitions: '5-mal' },
      { diff: 'Das Gesäß wandert weit nach hinten, Knie und Hüften beugen sich deutlich.', reps: 5, stress: { knie: 3, handgelenke: 1, schultern: 2, huefte: 2 }, poses: { start: Q, hinten: rockBack(50) },
        moves: [mv('hinten', 4, 'Schiebe das Gesäß weit Richtung Fersen. Die Hände bleiben stehen, die Arme sind lang gestreckt.', 'Zurückschieben', { hold: 2, end: true, tr: 'mid', act: ['huefte', 'ruecken', 'schultern'], br: 'aus' }), mv('start', 3, 'Komm zurück über die Knie.', 'Nach vorn', { hold: 1, tr: 'mid', act: ['huefte'], br: 'ein' })], repetitions: '5-mal' },
    ] },

  { id: 'standwaage', sub: 'k-ganz', name: 'Stabilität: Standwaage', goal: 'Rumpf, Gesäß und Standbein gemeinsam stabilisieren.',
    position: 'stehen', base: 'halt', prop: 'lehne', equipment: 'Etwas Stabiles zum Festhalten, zum Beispiel eine Stuhllehne', stress: { ruecken: 1, huefte: 1 }, muscles: ['gesaess', 'rueckenstrecker', 'beinbeuger'],
    joints: 'Der Oberkörper neigt sich im Hüftgelenk des Standbeins vor, das andere Bein geht als Gegengewicht nach hinten.', why: 'Verbindet Gleichgewicht mit Rumpf- und Gesäßkraft, wie beim Aufheben eines Gegenstands auf einem Bein.',
    start: 'Stell dich aufrecht hinter einen stabilen Stuhl und halte dich mit beiden Händen fest.', breathing: ATEM,
    mistakes: ['Den Rücken rund machen.', 'Das Becken aufdrehen.', 'Das Standbein durchdrücken.'],
    cues: ['Oberkörper und hinteres Bein bewegen sich wie ein Brett um die Hüfte.', 'Das Knie des Standbeins bleibt locker.', 'Geh nur so weit vor, wie der Rücken lang bleibt.'],
    finish: 'Stell dich wieder ruhig auf beide Füße. Halte dich fest, bis du sicher stehst.',
    levels: [
      { diff: 'Der Fuß tippt nur hinten auf, der Oberkörper bleibt fast aufrecht. Mit Festhalten.', reps: 3, poses: { start: STAND_SIDE, a: P(STAND_SIDE, { s1: 4, s2: 6, lL: [198, 204, 118] }), b: P(STAND_SIDE, { s1: 4, s2: 6, lR: [198, 204, 118] }) },
        moves: both('a', 'b', 3, 'Stell einen Fuß nach hinten auf die Zehenspitze. Das Gewicht bleibt vorn.', 'Stell den Fuß wieder neben den anderen.', 'Fuß zurück', { tr: 'anL', trB: 'anR', act: ['huefte'], hold: 2 }), repetitions: '3-mal je Seite' },
      { diff: 'Der Oberkörper neigt sich vor, das Bein hebt sich als Verlängerung nach hinten. Mit Festhalten.', reps: 2, stress: { ruecken: 2, huefte: 2 }, poses: { start: STAND_SIDE, a: P(STAND_SIDE, { root: [144, 153], s1: 36, s2: 40, neck: 24, lL: [224, 226, 95], lR: [178, 182, 90] }), b: P(STAND_SIDE, { root: [144, 153], s1: 36, s2: 40, neck: 24, lR: [224, 226, 95], lL: [178, 182, 90] }) },
        moves: both('a', 'b', 4, 'Neige den langen Oberkörper vor und hebe ein Bein gestreckt nach hinten, bis der Fuß frei in der Luft ist.', 'Richte dich auf und stell den Fuß ab.', 'Vorneigen', { tr: 'anL', trB: 'anR', act: ['huefte', 'ruecken'], hold: 3 }), repetitions: '2-mal je Seite, je 3 Sekunden halten' },
      { diff: 'Ohne Festhalten, die Arme hängen. Oberkörper und Bein neigen sich weiter. Deutlich mehr Anspruch an Gleichgewicht und Rücken.', reps: 2, prop: 'keine', base: 'frei', stress: { ruecken: 3, huefte: 3 }, needs: ['frei'], equipment: 'Nichts. Ein Stuhl in Reichweite gibt Sicherheit.',
        start: 'Stell dich hüftbreit hin. Die Arme hängen neben dem Körper. Ein Stuhl steht in Reichweite.',
        poses: { start: STAND, a: P(STAND, { root: [142, 153], s1: 48, s2: 52, neck: 30, lL: [236, 238, 92], lR: [178, 182, 90], aL: [184, 180], aR: [184, 180] }), b: P(STAND, { root: [142, 153], s1: 48, s2: 52, neck: 30, lR: [236, 238, 92], lL: [178, 182, 90], aL: [184, 180], aR: [184, 180] }) },
        moves: both('a', 'b', 4, 'Neige den langen Oberkörper vor und hebe ein Bein gestreckt nach hinten, bis der Fuß frei in der Luft ist.', 'Richte dich auf und stell den Fuß ab.', 'Vorneigen', { tr: 'anL', trB: 'anR', act: ['huefte', 'ruecken'], hold: 3 }), repetitions: '2-mal je Seite, je 3 Sekunden halten' },
    ] },

  { id: 'buecken', sub: 'k-ganz', name: 'Bücken mit langem Rücken', goal: 'Das rückenschonende Bücken aus der Hüfte üben und die Rückseite kräftigen.',
    position: 'stehen', base: 'frei', prop: 'keine', equipment: 'Nichts', stress: { ruecken: 1, huefte: 1 }, needs: ['frei'], muscles: ['gesaess', 'beinbeuger', 'rueckenstrecker'],
    joints: 'Die Bewegung kommt aus den Hüftgelenken. Die Wirbelsäule bleibt lang, die Knie geben leicht nach.', why: 'So hebt man etwas auf, ohne den Rücken rund zu machen. Eine der wichtigsten Alltagsbewegungen.',
    start: 'Stell dich hüftbreit hin. Die Knie sind locker, die Hände liegen vorn auf den Oberschenkeln.', breathing: 'Atme ein, während du dich vorneigst, und aus, wenn du dich aufrichtest.',
    mistakes: ['Den Rücken rund machen.', 'Die Knie durchdrücken.', 'In die Knie gehen statt in der Hüfte zu klappen.'],
    cues: ['Schieb das Gesäß nach hinten, als wolltest du eine Tür damit zudrücken.', 'Der Rücken bleibt lang, der Blick wandert mit zum Boden.', 'Richte dich auf, indem du das Gesäß anspannst.'],
    finish: 'Richte dich ganz auf und lass die Arme locker hängen.',
    startParts: { haende: 'Die Hände liegen vorn auf den Oberschenkeln.' },
    levels: [
      { diff: 'Die Hände gleiten auf den Oberschenkeln bis zu den Knien und stützen dich.', reps: 5, poses: { start: P(STAND, { aL: [168, 150], aR: [168, 150] }), vor: hinge(30, 10, 3, { aL: [170, 168], aR: [170, 168] }) },
        moves: [mv('vor', 4, 'Schieb das Gesäß nach hinten. Die Hände gleiten bis zu den Knien.', 'Vorneigen', { hold: 1, end: true, tr: 'head', act: ['huefte', 'ruecken'], br: 'ein' }), mv('start', 3, 'Spanne das Gesäß an und richte dich auf.', 'Aufrichten', { hold: 1, tr: 'head', act: ['huefte'], br: 'aus' })], repetitions: '5-mal' },
      { diff: 'Ohne Abstützen: Die Arme hängen frei, der Rücken hält den Oberkörper allein.', reps: 5, stress: { ruecken: 2, huefte: 2 }, startParts: { haende: 'Die Arme hängen locker neben dem Körper.' }, start: 'Stell dich hüftbreit hin. Die Knie sind locker, die Arme hängen.',
        poses: { start: STAND, vor: hinge(42, 14, 5) },
        moves: [mv('vor', 4, 'Schieb das Gesäß nach hinten und neige den langen Rücken vor. Die Arme hängen.', 'Vorneigen', { hold: 1, end: true, tr: 'head', act: ['huefte', 'ruecken'], br: 'ein' }), mv('start', 3, 'Spanne das Gesäß an und richte dich auf.', 'Aufrichten', { hold: 1, tr: 'head', act: ['huefte'], br: 'aus' })], repetitions: '5-mal' },
      { diff: 'Tiefer, mit gebeugten Knien, bis die Hände auf Höhe der Schienbeine sind. Wie beim Heben vom Boden.', reps: 5, stress: { ruecken: 3, huefte: 2, knie: 2 }, startParts: { haende: 'Die Arme hängen locker neben dem Körper.' }, start: 'Stell dich hüftbreit hin. Die Knie sind locker, die Arme hängen.',
        poses: { start: STAND, vor: hinge(54, 22, 22) },
        moves: [mv('vor', 4, 'Schieb das Gesäß weit nach hinten und beuge die Knie, bis die Hände an den Schienbeinen sind.', 'Tief vorneigen', { hold: 1, end: true, tr: 'head', act: ['huefte', 'ruecken', 'beine'], br: 'ein' }), mv('start', 3, 'Drück dich über die Fersen hoch und richte dich auf.', 'Aufrichten', { hold: 1, tr: 'head', act: ['huefte', 'beine'], br: 'aus' })], repetitions: '5-mal' },
    ] },
];

// ---------------------------------------------------------------- Aus Familien werden Übungen
const AREA_IDS = ['nacken', 'schultern', 'ruecken', 'huefte', 'beine'];
const STRESS_AREA = { knie: 'beine', handgelenke: 'schultern' };
const norm180 = (a) => ((a + 180) % 360 + 360) % 360 - 180;
const maxArm = (poses) => Math.max(...Object.values(poses).flatMap((p) => [p.aL[0], p.aR[0]].map((ua) => Math.abs(norm180(ua - (p.s2 + 180))))));
const MUSKEL = { bauch: 'Bauch', hueftbeuger: 'Hüftbeuger', schulter: 'Schultern', schulterguertel: 'Schulterblätter', gesaess: 'Gesäß', beinbeuger: 'Rückseite der Oberschenkel', rueckenstrecker: 'Rückenstrecker', adduktoren: 'Innenseite der Oberschenkel', brust: 'Brust', oberarm: 'Oberarme', hals: 'Hals', nacken: 'Nacken', oberschenkel: 'Oberschenkel', waden: 'Waden', schienbein: 'Schienbeinmuskel' };

export const KRAFT_GUIDE = {};
export const KRAFT_KNOWLEDGE = {};
export const KRAFT_FAMILIES = [];
export const KRAFT = [];

for (const f of FAMILIES) {
  const fam = { id: f.id, sub: f.sub, name: f.name, goal: f.goal, levels: [] };
  KRAFT_FAMILIES.push(fam);
  f.levels.forEach((lv, i) => {
    const n = i + 1, id = `${f.id}-${n}`;
    const pick = (k) => (lv[k] !== undefined ? lv[k] : f[k]);
    const position = pick('position'), prop = pick('prop'), view = f.view || 'seite';
    const stress = lv.stress || f.stress;
    const needs = pick('needs') || [];
    const cycle = lv.moves.map((m) => ({ ...m }));
    const intro = { pose: 'start', sec: 6, caption: pick('startText') || pick('start') };
    const outro = { sec: 6, caption: pick('finish') };
    const per = cycle.reduce((s, m) => s + m.sec + (m.hold || 0), 0);
    const arm = maxArm(lv.poses);
    // Bereiche, die die Übung bewegt oder belastet. Danach richten sich Körperkarte, Tagesform und „Bereich auslassen“.
    const areas = [...new Set([...Object.entries(stress).filter(([, val]) => val >= 1).map(([k]) => STRESS_AREA[k] || k), ...(f.sub === 'k-beine' ? ['beine'] : [])])].filter((a) => AREA_IDS.includes(a));
    const steps = [...new Set(cycle.map((m) => m.caption))].filter((t) => t !== 'Jetzt die andere Seite.');
    if (cycle.some((m) => m.caption === 'Jetzt die andere Seite.')) steps.push('Wiederhole dasselbe auf der anderen Seite.');
    const startParts = { ...G[pick('base')], ...(f.startParts || {}), ...(lv.startParts || {}) };
    KRAFT.push({
      id, group: 'kraft', family: f.id, level: n, levelNote: lv.diff, name: lv.name || f.name, category: f.sub, also: [],
      description: `${lv.diff} ${f.why}`, goal: f.goal, startPosition: pick('startText') || pick('start'), steps,
      durationSec: intro.sec + lv.reps * per + outro.sec, repetitions: lv.repetitions, intensity: 3,
      equipment: [pick('equipment')], regions: f.muscles.map((m) => MUSKEL[m] || m), relaxedRegions: ['Gesicht', 'Kiefer'],
      position, armElevation: arm <= 40 ? 'keine' : arm <= 80 ? 'unter-schulter' : 'ueber-schulter',
      prerequisites: [position === 'boden' ? 'Du kommst sicher auf den Boden und wieder hoch.' : position === 'liegen' ? 'Du kannst dich sicher hinlegen und wieder aufstehen.' : position === 'stehen' ? 'Du kannst sicher stehen.' : 'Du kannst sicher sitzen.'],
      contraindications: ['Brich ab, wenn Schmerzen auftreten oder stärker werden.', 'Keine Kraftübungen an Tagen mit deutlichen Schmerzen.'],
      areas, stress, needs, breathing: f.breathing, commonMistakes: f.mistakes, alternatives: n > 1 ? [`${f.id}-${n - 1}`] : [],
      tags: { onChair: position === 'sitzen', noChange: position === 'sitzen', noMat: position !== 'liegen' && position !== 'boden' },
      media: { animation: 'figur', video: null, audio: null }, review: 'entwurf', status: 'aktiv',
      animation: { defaultView: view, focus: pick('focus') || undefined, views: { [view]: { prop, poses: lv.poses } }, intro, cycle, reps: lv.reps, outro },
    });
    fam.levels.push(id);
    KRAFT_GUIDE[id] = { start: startParts, cues: f.cues, finish: pick('finish') };
    KRAFT_KNOWLEDGE[id] = { muscles: f.muscles, joints: f.joints, why: f.why };
  });
}

// ---------------------------------------------------------------- Programme: aufeinander abgestimmte Familien, in dieser Reihenfolge
export const KRAFT_PROGRAMS = [
  { id: 'k5-rumpf', name: 'Rumpf und Bauch', minutes: 5, text: 'Von der Bauchspannung zum Stütz.', families: ['bauchspannung', 'deadbug', 'bruecke', 'rumpfsitz', 'plank'] },
  { id: 'k5-ruecken', name: 'Rücken und Gesäß', minutes: 5, text: 'Brücke, Vierfüßler und Stand.', families: ['bruecke', 'birddog', 'rueckenheben', 'gesaess', 'beckenhalt'] },
  { id: 'k5-schulter', name: 'Schulter und Nacken', minutes: 5, text: 'Aufrichten, führen, stützen.', families: ['haltung', 'nackenhalt', 'rudern', 'wandliegestuetz', 'plank'] },
  { id: 'k5-beine', name: 'Beine', minutes: 5, text: 'Aufstehen, beugen, heben, balancieren.', families: ['aufstehen', 'kniebeuge', 'wadenheben', 'gleichgewicht', 'beinheben'] },
  { id: 'k10-ganz', name: 'Ganzkörper', minutes: 10, text: 'Einmal durch alle Bereiche.', families: ['haltung', 'aufstehen', 'beugeziehen', 'wandliegestuetz', 'buecken', 'koordination', 'bruecke', 'deadbug', 'birddog', 'wadenheben'] },
  { id: 'k10-stabil', name: 'Stabilität und Beweglichkeit', minutes: 10, text: 'Ruhige Mitte, sicherer Stand.', families: ['vierfuessler', 'bauchspannung', 'bruecke', 'birddog', 'koordination', 'gleichgewicht', 'standwaage', 'beckenhalt', 'buecken', 'haltung'] },
];

/** Einfachere Familie, wenn keine Stufe einer Familie passt. */
export const KRAFT_EASIER = { plank: 'rumpfsitz', deadbug: 'bauchspannung', birddog: 'gesaess', rueckenheben: 'haltung', bruecke: 'gesaess', vierfuessler: 'haltung', wandliegestuetz: 'rudern', kniebeuge: 'aufstehen', standwaage: 'gleichgewicht', beugeziehen: 'kniebeuge', buecken: 'haltung', beinheben: 'wadenheben', bauchspannung: 'rumpfsitz' };
