// Das 3D-Studio: ein geriggtes Menschenmodell, Licht, Boden, Requisiten und die Kamera.
//
// Es gibt genau EINEN WebGL-Renderer für die ganze App. Jede Figur auf dem Bildschirm ist eine
// kleine 2D-Leinwand; das Studio stellt das Skelett in die gewünschte Haltung, rendert und kopiert
// das Bild auf die Leinwand. So laufen viele Vorschauen gleichzeitig, ohne dass der Browser
// an die Grenze für WebGL-Kontexte stößt.
//
// Haltungen kommen weiter aus js/core/rig.js (Winkel je Körperabschnitt in einer Ebene).
// solvePose() überträgt sie auf die Knochen des Modells: Jeder Abschnitt bekommt eine Zielrichtung
// im Raum, Ellbogen und Knie bekommen dazu ihre Beugeachse.
//
// Diese Datei und die 3D-Bibliothek werden erst geladen, wenn eine Figur sich bewegen soll (siehe figure.js).
// Bis dahin zeigt die App fertige Vorschaubilder.
//
// Modelle: Microsoft Rocketbox Avatar Library (MIT-Lizenz), siehe models/LICENSE-Rocketbox.md.

import * as THREE from '../../vendor/three.module.min.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { RoomEnvironment } from '../../vendor/RoomEnvironment.js';
import { LEN, lerpPose, gripSides } from '../core/rig.js';
import { buildBody, updateBody, bodyDistance } from './body.js';

// Ein Modell besteht aus <name>.json (Geometrie und Skelett) und seinen Texturen als Bilddateien im selben Ordner.
// Gebaut mit tools/modell-bauen.mjs.
export const MODELS = {
  mann: { name: 'Mann', file: 'mann.json' },
  frau: { name: 'Frau', file: 'frau.json' },
};

/** Setzt aus glTF-Beschreibung und Binärdaten eine GLB-Datei im Speicher zusammen. */
function packGlb(gltf, base64) {
  const raw = atob(base64);
  const binLen = (raw.length + 3) & ~3;
  const json = new TextEncoder().encode(JSON.stringify(gltf));
  const jsonLen = (json.length + 3) & ~3;
  const out = new Uint8Array(12 + 8 + jsonLen + 8 + binLen);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true); view.setUint32(4, 2, true); view.setUint32(8, out.length, true);
  view.setUint32(12, jsonLen, true); view.setUint32(16, 0x4e4f534a, true);
  out.fill(0x20, 20, 20 + jsonLen); out.set(json, 20);
  const at = 20 + jsonLen;
  view.setUint32(at, binLen, true); view.setUint32(at + 4, 0x004e4942, true);
  for (let i = 0; i < raw.length; i++) out[at + 8 + i] = raw.charCodeAt(i);
  return out.buffer;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), FWD = V(0, 0, 1), LEFT = V(1, 0, 0);
const rad = (d) => (d * Math.PI) / 180;
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const FOV = 26;
const MAT_TOP = 0.014;

let studio = null;
let pending = null;

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

/** Lädt das Studio einmal. Weitere Aufrufe bekommen dasselbe Versprechen. */
export function loadStudio(model = 'mann') {
  if (studio && studio.modelName === model) return Promise.resolve(studio);
  if (pending && pending.model === model) return pending.promise;
  const promise = (async () => {
    if (!webglAvailable()) throw new Error('WebGL ist auf diesem Gerät nicht verfügbar.');
    const s = studio || createStudio();
    await s.setModel(model);
    studio = s;
    return s;
  })();
  pending = { model, promise };
  promise.catch(() => { if (pending?.promise === promise) pending = null; });
  return promise;
}

export const currentStudio = () => studio;

function createStudio() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const key = new THREE.DirectionalLight(0xfff6ec, 2.1);
  key.position.set(-1.6, 3.4, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -1.7, right: 1.7, top: 2.2, bottom: -1.2, near: 0.5, far: 9 });
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xf3e9e6, 0.8);
  rim.position.set(1.8, 2.2, -2.4);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d1c5, 0.5));

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const props = buildProps();
  scene.add(props.group);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);

  const s = {
    renderer, scene, camera, props, modelName: null, rig: null, avatar: null,
    loaded: {},
    async setModel(name) {
      const key = name in MODELS ? name : 'mann';
      // Schon geladene Modelle bleiben im Speicher und werden nur umgeschaltet.
      if (!s.loaded[key]) s.loaded[key] = await s.fetchModel(key);
      for (const [k, m] of Object.entries(s.loaded)) m.avatar.visible = k === key;
      s.avatar = s.loaded[key].avatar; s.rig = s.loaded[key].rig; s.modelName = key;
    },
    async fetchModel(name) {
      const info = MODELS[name];
      const folder = new URL('../../models/', import.meta.url).href;
      const res = await fetch(folder + info.file);
      if (!res.ok) throw new Error(`Das Modell ließ sich nicht laden (${res.status}).`);
      const data = await res.json();
      const gltf = await new GLTFLoader().parseAsync(packGlb(data.gltf, data.bin), folder);
      const avatar = gltf.scene;
      avatar.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.frustumCulled = false;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m.map) m.map.anisotropy = 4;
          if (m.transparent) { m.depthWrite = false; m.alphaTest = 0.02; }
          m.envMapIntensity = 1;
        }
      });
      scene.add(avatar);
      return { avatar, rig: buildRig(avatar) };
    },
    trace: (from, to, track, plane, base) => tracePaths(s, from, to, track, plane, base),
    solve: (pose, plane, base) => solvePose(s.rig, pose, plane, base),
    baseFor: (pose, plane, position, prop) => groundBase(s.rig, pose, plane, position, prop),
    render: (view) => renderView(s, view),
    frame: (poses, plane, base, focus) => frameFor(s, poses, plane, base, focus),
  };
  return s;
}

// ---------------------------------------------------------------------------
// Requisiten: Hocker, Matte, Lehne. Schlichte Formen in den Farben der App.

function roundedBox(w, h, d, r, material) {
  const shape = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  shape.moveTo(x + r, y); shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + d - r); shape.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  shape.lineTo(x + r, y + d); shape.quadraticCurveTo(x, y + d, x, y + d - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 8 });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

const TABLE_D = 0.62;

function buildProps() {
  const group = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.85 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x242321, roughness: 0.6, metalness: 0.2 });
  const matMat = new THREE.MeshStandardMaterial({ color: 0xd9b9b8, roughness: 0.95 });

  // Hocker: Sitzfläche mit vier Beinen. Die Höhe wird je Übung an die Figur angepasst.
  const stool = new THREE.Group();
  const seat = roundedBox(0.40, 0.05, 0.42, 0.06, seatMat);   // schmaler als die hängenden Arme, damit die Hände neben dem Sitz frei sind
  stool.add(seat);
  const legs = [];
  for (const [x, z] of [[-0.155, -0.16], [0.155, -0.16], [-0.155, 0.16], [0.155, 0.16]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 1, 12), legMat);
    leg.castShadow = true;
    leg.userData.at = [x, z];
    legs.push(leg); stool.add(leg);
  }
  stool.userData = { seat, legs };

  const mat = roundedBox(0.68, MAT_TOP, 1.95, 0.04, matMat);
  mat.castShadow = false;

  // Lehne: ein schlichter Holm in Hüfthöhe, auf dem die Hände liegen.
  const rail = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.56, 6, 14), seatMat);
  bar.rotation.z = Math.PI / 2; bar.castShadow = true;
  rail.add(bar);
  const posts = [];
  for (const x of [-0.26, 0.26]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 12), legMat);
    post.castShadow = true; post.userData.x = x; posts.push(post); rail.add(post);
  }
  rail.userData = { bar, posts };

  // Wand: eine schlichte Tafel, an der die Hände liegen (Wandstütz, Wandliegestütz).
  const wall = roundedBox(1.0, 2.2, 0.1, 0.02, seatMat);
  wall.castShadow = false;

  // Tisch: Platte auf vier Beinen. Steht vor dem Hocker, die Höhe richtet sich nach den aufliegenden Händen.
  const table = new THREE.Group();
  const board = roundedBox(0.9, 0.03, TABLE_D, 0.03, seatMat);
  table.add(board);
  const tableLegs = [];
  for (const x of [-0.4, 0.4]) for (const z of [-TABLE_D / 2 + 0.05, TABLE_D / 2 - 0.05]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 1, 12), legMat);
    leg.castShadow = true; leg.userData.at = [x, z]; tableLegs.push(leg); table.add(leg);
  }
  table.userData = { board, legs: tableLegs };

  group.add(stool, mat, rail, wall, table);
  return { group, stool, mat, rail, wall, table };
}

function placeProps(props, base) {
  const kind = base?.prop || 'keine';
  props.stool.visible = kind === 'stuhl' || kind === 'tisch';
  props.table.visible = kind === 'tisch';
  props.mat.visible = kind === 'matte';
  props.rail.visible = kind === 'lehne';
  props.wall.visible = kind === 'wand' || kind === 'wandseite';
  props.wall.rotation.y = kind === 'wandseite' ? Math.PI / 2 : 0;
  if (kind === 'wandseite') props.wall.position.set(base.wallX + 0.05, 0, base.pelvis.z + 0.1);   // neben der linken Körperseite
  if (kind === 'wand') props.wall.position.set(base.pelvis.x, 0, base.wallZ + 0.05);   // die Wand steht auf dem Boden
  if (kind === 'tisch') {
    const h = base.tableTop - 0.038;
    props.table.position.set(base.pelvis.x, 0, base.tableZ + TABLE_D / 2);
    props.table.userData.board.position.y = h;
    for (const leg of props.table.userData.legs) { leg.scale.y = h; leg.position.set(leg.userData.at[0], h / 2, leg.userData.at[1]); }
  }
  if (kind === 'stuhl' || kind === 'tisch') {
    const top = base.seatTop;
    props.stool.position.set(base.pelvis.x, 0, base.pelvis.z - 0.03);
    props.stool.userData.seat.position.y = top - 0.058;
    for (const leg of props.stool.userData.legs) {
      const h = top - 0.058;
      leg.scale.y = h; leg.position.set(leg.userData.at[0], h / 2, leg.userData.at[1]);
    }
  } else if (kind === 'matte') {
    props.mat.position.set(base.pelvis.x, 0, base.pelvis.z + (base.matShift ?? -0.28));
  } else if (kind === 'lehne') {
    const h = base.railTop;
    props.rail.position.set(base.pelvis.x, 0, base.railZ);
    props.rail.userData.bar.position.y = h;
    for (const post of props.rail.userData.posts) { post.scale.y = h; post.position.set(post.userData.x, h / 2, 0); }
    props.rail.userData.bar.position.x = 0;
  }
}

// ---------------------------------------------------------------------------
// Skelett vermessen

const B = (name) => 'Bip01_' + name;
const TRUNK = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];

function buildRig(avatar) {
  avatar.updateMatrixWorld(true);
  const bones = {};
  avatar.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const need = [...TRUNK, 'L_Thigh', 'L_Calf', 'L_Foot', 'L_Toe0', 'R_Thigh', 'R_Calf', 'R_Foot', 'R_Toe0',
    'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'R_Hand'];
  for (const n of need) if (!bones[B(n)]) throw new Error('Dem Modell fehlt der Knochen ' + n);

  let root = bones[B('Pelvis')];
  while (root.parent && root.parent.isBone) root = root.parent;

  const wpos = (n) => bones[B(n)].getWorldPosition(V());
  // Blickrichtung des Modells: vom Knöchel zu den Zehen, gemittelt über beide Füße. Falls es nicht nach +Z schaut, drehen wir es.
  // Beide Füße, weil sie in der Ruhehaltung leicht nach außen zeigen: Ein Fuß allein hätte die ganze Figur um diesen Winkel verdreht,
  // die Hüftgelenke stünden dann schräg zur Bewegungsebene und ein Bein käme beim Vorbeugen höher als das andere.
  const toe = wpos('L_Toe0').sub(wpos('L_Foot')).add(wpos('R_Toe0').sub(wpos('R_Foot'))); toe.y = 0;
  const yaw = Math.atan2(toe.x, toe.z);
  if (Math.abs(yaw) > 0.2) { avatar.rotation.y -= yaw; avatar.updateMatrixWorld(true); }
  // Links ist +X. Falls das Modell gespiegelt benannt ist, tauschen wir die Seiten.
  const swap = wpos('L_UpperArm').x < wpos('R_UpperArm').x;
  const side = (s) => (swap ? (s === 'L' ? 'R' : 'L') : s);

  // Gestreckte Finger merken, bevor sie für die entspannte Hand leicht gebeugt werden: Stützt die Hand flach an Wand oder Boden, bleiben sie gestreckt.
  const flat = new Map();
  for (const s of ['L', 'R']) bones[B(side(s) + '_Hand')]?.traverse((b) => { if (b.isBone && !/_Hand$/.test(b.name)) flat.set(b, { q: b.quaternion.clone(), s }); });
  relaxHands(bones, side);
  avatar.updateMatrixWorld(true);

  const order = [];
  (function walk(b) { order.push(b); for (const c of b.children) if (c.isBone) walk(c); })(root);
  const rest = new Map();
  for (const b of order) rest.set(b, { q: b.quaternion.clone(), w: b.getWorldQuaternion(new THREE.Quaternion()), p: b.position.clone() });

  const dirOf = (a, b) => wpos(b).sub(wpos(a)).normalize();
  const limb = (s) => {
    const S = side(s);
    const rU = dirOf(S + '_UpperArm', S + '_Forearm'), rF = dirOf(S + '_Forearm', S + '_Hand');
    const rT = dirOf(S + '_Thigh', S + '_Calf'), rS = dirOf(S + '_Calf', S + '_Foot');
    return {
      clav: bones[B(S + '_Clavicle')], ua: bones[B(S + '_UpperArm')], fa: bones[B(S + '_Forearm')], hand: bones[B(S + '_Hand')],
      th: bones[B(S + '_Thigh')], sh: bones[B(S + '_Calf')], ft: bones[B(S + '_Foot')], toe: bones[B(S + '_Toe0')],
      rU, rF, rT, rS,
      rH: bones[B(S + '_Finger2')] ? dirOf(S + '_Hand', S + '_Finger2') : rF,   // wohin die Finger in der Ruhehaltung zeigen
      rBack: UP.clone().addScaledVector(rF, -UP.dot(rF)).normalize(),   // Handrücken zeigt in der Ruhehaltung nach oben
      hArm: V().crossVectors(rU, FWD).normalize(),            // Beugeachse Ellbogen: Unterarm klappt nach vorn
      hLeg: V().crossVectors(rT, V(0, 0, -1)).normalize(),    // Beugeachse Knie: Unterschenkel klappt nach hinten
    };
  };

  // Maße
  avatar.updateMatrixWorld(true);
  const box = new THREE.Box3();
  avatar.traverse((o) => { if (o.isSkinnedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  const floorRest = box.min.y;
  const thighLen = wpos(side('L') + '_Thigh').distanceTo(wpos(side('L') + '_Calf'));
  const rig = {
    avatar, bones, root, order, rest, L: limb('L'), R: limb('R'),
    trunk: TRUNK.map((n) => bones[B(n)]),
    unit: thighLen / LEN.th,                 // Meter je Einheit des 2D-Rigs
    height: box.max.y - floorRest,
    rootRestWorld: root.getWorldPosition(V()),
    parentInv: new THREE.Matrix4().copy(root.parent.matrixWorld).invert(),
    contacts: [],
  };
  // Auflagepunkte, fest an Knochen gebunden: Fersen, Ballen, Rücken, Kopf. Damit stellen wir die Figur auf den Boden.
  const attach = (bone, world, radius = 0, only = null) => rig.contacts.push({ bone, local: bone.worldToLocal(world.clone()), radius, only });
  for (const s of ['L', 'R']) {
    const l = rig[s];
    const ankle = l.ft.getWorldPosition(V()), ball = l.toe.getWorldPosition(V());
    attach(l.ft, V(ankle.x, floorRest, ankle.z - 0.05));
    attach(l.toe, V(ball.x, floorRest, ball.z));
    attach(l.toe, V(ball.x, floorRest, ball.z + 0.07));
  }
  const back = 0.105 * (rig.height / 1.78);
  for (const n of ['Pelvis', 'Spine2']) attach(bones[B(n)], wpos(n), back);
  attach(bones[B('Head')], wpos('Head').add(V(0, 0.07, 0)), 0.1);
  // Nur für Übungen am Boden (Vierfüßler, Stütz, Bauchlage): Knie und Vorderseite des Rumpfes.
  for (const s of ['L', 'R']) attach(rig[s].sh, rig[s].sh.getWorldPosition(V()), 0.058 * (rig.height / 1.78), 'boden');
  for (const n of ['Pelvis', 'Spine2']) attach(bones[B(n)], wpos(n).add(V(0, 0, back * 0.2)), back * 0.9, 'boden');
  rig.pelvisBone = bones[B('Pelvis')];
  rig.flat = flat;
  // Körperhüllen und Fingerknochen: damit Arme und Hände nicht durch den Körper greifen (clearArm).
  for (const s of ['L', 'R']) { rig[s].fingers = []; rig[s].hand.traverse((b) => { if (b.isBone && b !== rig[s].hand) rig[s].fingers.push(b); }); }
  rig.body = buildBody(rig);
  return rig;
}

/** Entspannte Hand: Die Finger des Modells sind gestreckt, wir beugen sie leicht. */
function relaxHands(bones, side) {
  for (const s of ['L', 'R']) {
    const S = side(s);
    const hand = bones[B(S + '_Hand')];
    const fore = bones[B(S + '_Forearm')];
    const along = hand.getWorldPosition(V()).sub(fore.getWorldPosition(V())).normalize();
    let palm = V().crossVectors(along, FWD).normalize();       // Handfläche zeigt in Ruhe nach unten
    if (palm.y > 0) palm.negate();
    const curl = (name, deg) => {
      const b = bones[B(`${S}_${name}`)];
      if (!b) return;
      const child = b.children.find((c) => c.isBone);
      const f = child ? child.getWorldPosition(V()).sub(b.getWorldPosition(V())).normalize() : along;
      const axis = V().crossVectors(f, palm).normalize();
      const q = new THREE.Quaternion().setFromAxisAngle(axis, rad(deg));
      const w = b.getWorldQuaternion(new THREE.Quaternion());
      const pw = b.parent.getWorldQuaternion(new THREE.Quaternion());
      b.quaternion.copy(pw.invert().multiply(q.multiply(w)));
      b.updateMatrixWorld(true);
    };
    for (const f of [1, 2, 3, 4]) {
      const more = (f - 1) * 4;
      curl('Finger' + f, 14 + more); curl('Finger' + f + '1', 22 + more); curl('Finger' + f + '2', 16 + more);
    }
    curl('Finger0', 6); curl('Finger01', 10); curl('Finger02', 12);
  }
}

// ---------------------------------------------------------------------------
// Haltung auf das Skelett übertragen

const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
/** Drehung, die das Paar (r, h) auf (d, k) abbildet. h steht senkrecht auf r, k senkrecht auf d. */
function frameQuat(r, h, d, k) {
  _m.makeBasis(r, h, V().crossVectors(r, h));
  _m2.makeBasis(d, k, V().crossVectors(d, k));
  return new THREE.Quaternion().setFromRotationMatrix(_m2.multiply(_m.transpose()));
}
const ortho = (h, d) => h.clone().addScaledVector(d, -h.dot(d)).normalize();

/** Richtung eines Abschnitts im Raum. plane 'seite': Winkel in der Ebene vorn/oben. 'vorne': Ebene links/oben. */
function direction(angle, plane, f = 1, sideSign = 0) {
  const a = rad(angle), c = Math.cos(a), s = Math.sin(a);
  const out = Math.sqrt(Math.max(0, 1 - f * f));
  return plane === 'vorne' ? V(s * f, c * f, out).normalize() : V(sideSign * out, c * f, s * f).normalize();
}
const midAngle = (a, b, k = 0.5) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;

function solvePose(rig, pose, plane, base, fix = null) {
  const fs = pose.fs || {};
  // Werte unter 1: Das Glied zeigt um diesen Anteil aus der Bewegungsebene nach außen. Werte über 1: nach innen, über die Körpermitte
  // (1,13 entspricht 0,87 nach innen). So lässt sich stufenlos überblenden.
  const raw = (k, s = '') => fs[k + s] ?? fs[k] ?? 1;
  const f = (k, s = '') => { const x = raw(k, s); return x > 1 ? 2 - x : x; };
  const io = (k, s, sign) => (raw(k, s) > 1 ? -sign : sign);
  const tw = pose.tw || [0, 0];
  const target = new Map();

  const trunkAngles = [pose.s1, pose.s1, midAngle(pose.s1, pose.s2), pose.s2, midAngle(pose.s2, pose.neck, 0.55), pose.neck];
  const yaws = [0, tw[0] * 0.25, tw[0] * 0.6, tw[0], tw[0] + (tw[1] - tw[0]) * 0.5, tw[1]];
  const swings = trunkAngles.map((ang, i) => {
    const sw = new THREE.Quaternion().setFromUnitVectors(UP, direction(ang, plane));
    return yaws[i] ? sw.multiply(new THREE.Quaternion().setFromAxisAngle(UP, rad(yaws[i]))) : sw;
  });
  rig.trunk.forEach((bone, i) => target.set(bone, swings[i].clone().multiply(rig.rest.get(bone).w)));
  const chest = swings[3];
  const chestYaw = tw[0] ? new THREE.Quaternion().setFromAxisAngle(UP, rad(tw[0])) : null;

  const sh = pose.sh || [0, 0];
  for (const s of ['L', 'R']) {
    const l = rig[s], sign = s === 'L' ? 1 : -1;
    const arm = s === 'L' ? pose.aL : pose.aR, leg = s === 'L' ? pose.lL : pose.lR;

    // Schulter heben und vor- oder zurücknehmen
    const lift = Math.atan2(-sh[1], 24) * 1.7, fwd = plane === 'seite' ? Math.atan2(sh[0], 24) * 1.5 : 0;
    const extra = new THREE.Quaternion().setFromAxisAngle(FWD, sign * lift).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -sign * fwd));
    target.set(l.clav, chest.clone().multiply(extra).multiply(rig.rest.get(l.clav).w));

    // Arm
    let dU = direction(arm[0], plane, f('ua', s), io('ua', s, sign)), dF = direction(arm[1], plane, f('fa', s), io('fa', s, sign));
    if (chestYaw) { dU.applyQuaternion(chestYaw); dF.applyQuaternion(chestYaw); }
    if (fix?.[s]?.dU) { dU = fix[s].dU; dF = fix[s].dF; }
    const hA = hinge(l.rU, l.hArm, dU, dF);
    target.set(l.ua, frameQuat(l.rU, l.hArm, dU, ortho(hA, dU)).multiply(rig.rest.get(l.ua).w));
    const qF = frameQuat(l.rF, ortho(l.hArm, l.rF), dF, ortho(hA, dF));
    target.set(l.fa, qF.clone().multiply(rig.rest.get(l.fa).w));
    // Stützende Hand: flach an der Wand (Finger nach oben) oder flach am Boden (Finger nach vorn).
    if (base?.hand && gripSides(pose.grip).includes(s)) {
      const wall = base.hand === 'wand';
      target.set(l.hand, frameQuat(l.rH, ortho(l.rBack, l.rH), wall ? UP : FWD, wall ? V(0, 0, -1) : UP).multiply(rig.rest.get(l.hand).w));
    } else if (fix?.[s]?.tilt) {
      // Ruhende Hand: im Handgelenk gekippt, damit sie flach aufliegt (siehe clearArm).
      target.set(l.hand, fix[s].tilt.clone().multiply(target.get(l.fa)).multiply(rig.rest.get(l.hand).q));
    }

    // Bein
    let dT = direction(leg[0], plane, f('th', s), io('th', s, sign)), dS = direction(leg[1], plane, f('sh', s), io('sh', s, sign));
    if (fix?.[s]?.dT) { dT = fix[s].dT; dS = fix[s].dS; }
    const hL = hinge(l.rT, l.hLeg, dT, dS);
    target.set(l.th, frameQuat(l.rT, l.hLeg, dT, ortho(hL, dT)).multiply(rig.rest.get(l.th).w));
    target.set(l.sh, frameQuat(l.rS, ortho(l.hLeg, l.rS), dS, ortho(hL, dS)).multiply(rig.rest.get(l.sh).w));

    // Fuß: in der Seitenansicht gilt der Winkel, in der Frontansicht steht der Fuß flach und leicht nach außen.
    let dFt;
    if (plane === 'vorne') {
      const d = direction(leg[2], plane, f('ft'));
      dFt = V(d.x * 0.45, 0, Math.max(0.3, d.z)).normalize();
    } else dFt = direction(leg[2], plane, 1, sign);
    let hF = ortho(hL, dFt);
    if (hF.lengthSq() < 0.01 || !isFinite(hF.x)) hF = ortho(LEFT, dFt);
    target.set(l.ft, frameQuat(FWD, LEFT, dFt, hF).multiply(rig.rest.get(l.ft).w));
    // Zehen: Senkt sich die Fußspitze (Ferse hebt ab), bleiben die Zehen flach am Boden.
    if (dFt.y < 0) {
      const flat = V(dFt.x, 0, dFt.z).normalize();
      target.set(l.toe, frameQuat(FWD, LEFT, flat, ortho(hF, flat)).multiply(rig.rest.get(l.toe).w));
    }
  }

  // Von der Wurzel abwärts: Weltdrehung in lokale Drehung umrechnen.
  const flatSides = base?.hand ? gripSides(pose.grip) : '';       // flach stützende Hände: Finger gestreckt
  const world = new Map();
  const parentW = new THREE.Quaternion();
  for (const bone of rig.order) {
    if (bone === rig.root) parentW.copy(rig.rootParentQ || (rig.rootParentQ = bone.parent.getWorldQuaternion(new THREE.Quaternion())));
    else parentW.copy(world.get(bone.parent));
    const t = target.get(bone);
    if (t) bone.quaternion.copy(parentW.clone().invert().multiply(t));
    else { const fl = flatSides && rig.flat.get(bone); bone.quaternion.copy(fl && flatSides.includes(fl.s) ? fl.q : rig.rest.get(bone).q); }
    world.set(bone, parentW.clone().multiply(bone.quaternion));
  }

  // Atmung: Brust und Bauch heben sich leicht.
  const belly = pose.belly || 0;
  rig.trunk[1].scale.set(1, 1, 1 + 0.09 * belly);
  rig.trunk[2].scale.set(1 + 0.015 * belly, 1, 1 + 0.04 * belly);

  // Becken an seinen Platz stellen.
  rig.root.position.copy(rig.rest.get(rig.root).p);
  rig.avatar.updateMatrixWorld(true);
  if (base) {
    const dx = (pose.root[0] - base.root[0]) * rig.unit, dy = -(pose.root[1] - base.root[1]) * rig.unit;
    const want = V(base.pelvis.x + (plane === 'vorne' ? dx : 0), base.pelvis.y + dy, base.pelvis.z + (plane === 'vorne' ? 0 : dx));
    moveRoot(rig, want.sub(rig.pelvisBone.getWorldPosition(V())));
  }
  if (!base || fix?.cleared >= 3) return;
  if (!fix) {
    // Zweiter Durchgang: Füße, die fast am Boden sind, stehen genau auf dem Boden (das Knie gibt nach).
    // Hände am Holm bleiben am Holm.
    const next = { L: {}, R: {} };
    let again = false;
    for (const s of ['L', 'R']) {
      const l = rig[s];
      let low = Infinity;
      for (const c of rig.contacts) if (c.bone === l.ft || c.bone === l.toe) low = Math.min(low, c.bone.localToWorld(c.local.clone()).y);
      // gap > 0: Fuß steckt im Boden (immer ausgleichen). gap < 0: Fuß schwebt knapp darüber (weich ausblenden).
      let gap = base.floorY - low;
      if (gap < 0) gap *= 1 - smooth(0.012, 0.05, -gap);
      if (Math.abs(gap) > 0.0015) {
        const H = l.th.getWorldPosition(V()), K = l.sh.getWorldPosition(V()), A = l.ft.getWorldPosition(V());
        const r = twoBone(H, A.clone().add(V(0, gap, 0)), H.distanceTo(K), K.distanceTo(A), K.clone().sub(H), FWD);
        next[s].dT = r.d1; next[s].dS = r.d2; again = true;
      }
      if (base.grip && gripSides(pose.grip).includes(s)) {
        const S = l.ua.getWorldPosition(V()), E = l.fa.getWorldPosition(V()), W = l.hand.getWorldPosition(V());
        const r = twoBone(S, base.grip[s], S.distanceTo(E), E.distanceTo(W), V(s === 'L' ? 0.5 : -0.5, -0.2, -1), V(0, 0, -1));
        next[s].dU = r.d1; next[s].dF = r.d2; again = true;
      }
    }
    if (again) { solvePose(rig, pose, plane, base, next); return; }
  }
  // Letzter Durchgang, wenn Beine und stützende Hände an ihrem Platz sind: Freie Arme dürfen nicht durch Rumpf, Beine,
  // Boden oder Sitzfläche greifen. Sie werden an die Oberfläche gedreht.
  if (rig.body && !CLEAR.off) {
    const next = fix || { L: {}, R: {} };
    let ready = false, again = false;
    for (const s of ['L', 'R']) {
      CLEAR.last[s] = 0;
      if (gripSides(pose.grip).includes(s)) continue;          // Hände am Holm, an der Wand oder am Boden bleiben, wo sie sind
      if (!ready) { updateBody(rig.body); ready = true; }
      const r = clearArm(rig, s, base);
      // Nach dem neuen Lösen sitzt die Hand etwas anders als vorausberechnet (Drehung um den Unterarm): bis zu drei Runden.
      if (r) { next[s].dU = r.dU; next[s].dF = r.dF; next[s].tilt = r.tilt && next[s].tilt ? r.tilt.multiply(next[s].tilt) : r.tilt || next[s].tilt; again = true; }
    }
    if (again) { next.cleared = (next.cleared || 0) + 1; solvePose(rig, pose, plane, base, next); }
  }
}

const MAX_CLEAR = 35 * Math.PI / 180;
/** Schalter für Werkzeuge: CLEAR.off = true zeigt die Haltungen ohne das Freistellen der Arme. CLEAR.last merkt sich die letzte Korrektur in Grad. */
export const CLEAR = { off: false, last: { L: 0, R: 0 } };
const _n = new THREE.Vector3(), _p = new THREE.Vector3(), _info = { part: null };
/**
 * Dreht Messpunkte, die in den Körper oder in den Boden eindringen, um einen Drehpunkt so weit, dass sie an der Oberfläche anliegen.
 * pts: [Vektor vom Drehpunkt, halbe Dicke in m, Spielraum am Rumpf in m]. R sammelt die Drehung. Gibt zurück, ob gedreht wurde.
 */
function pushOut(rig, pivot, pts, R, base, steps, maxStep, maxTotal = MAX_CLEAR) {
  const floorY = base.floorY, seat = base.seat;
  const dq = new THREE.Quaternion(), wn = V(), wp = V(), axis = V(), arm = V();
  let moved = false, worst = 0, wsin = 0;
  // Ein Kandidat zählt nur, wenn eine Drehung um den Drehpunkt ihn überhaupt nach außen bewegt (Richtung nicht entlang des Arms).
  const offer = (pen, n) => {
    if (pen <= worst) return;
    arm.copy(_p).sub(pivot);
    const len2 = Math.max(0.0009, arm.lengthSq()), sin2 = axis.crossVectors(arm, n).lengthSq() / len2;
    if (sin2 < 0.15) return;
    worst = pen; wsin = sin2; wn.copy(n); wp.copy(_p);
  };
  for (let it = 0; it < steps; it++) {
    worst = 0;
    for (const [rel, rad, slack, way] of pts) {
      _p.copy(rel).applyQuaternion(R).add(pivot);
      // Finger bekommen ihre Richtung „nach außen“ vom Handgelenk (way): Ihre eigene wäre tief im Körper ein schlechter Kompass.
      const sd = bodyDistance(rig.body, _p, _n, _info);
      if (sd !== null) offer(rad - sd - (_info.part?.kind === 'rumpf' ? slack : 0.003), way || _n);
      offer(floorY + rad * 0.6 - _p.y, UP);
      if (seat) {
        // Neben der Sitzfläche weicht die Hand zur Seite aus. Nach oben nur, wenn sie mitten über dem Sitz knapp unter der Oberkante ist.
        const dx = _p.x - (base.pelvis.x + seat.x), side = seat.hw + rad * 0.6 - Math.abs(dx);
        if (side > 0 && Math.abs(_p.z - (base.pelvis.z + seat.z)) < seat.hd && _p.y > seat.y0 - rad * 0.6 && _p.y < seat.y1 + rad * 0.6) {
          const up = seat.y1 + rad * 0.6 - _p.y;
          if (up < 0.012 && side > 0.04) offer(up, UP); else offer(side, _n.set(Math.sign(dx) || 1, 0, 0));
        }
      }
    }
    if (worst < 0.0015) break;
    if (CLEAR.log) CLEAR.log.push(`it${it} pen ${(worst * 100).toFixed(1)}cm n(${wn.toArray().map((x) => x.toFixed(1))}) at(${wp.toArray().map((x) => (x * 100).toFixed(0))}) sin2 ${wsin.toFixed(2)}`);
    arm.copy(wp).sub(pivot);
    const len = Math.max(0.03, arm.length());
    axis.crossVectors(arm, wn).normalize();
    R.premultiply(dq.setFromAxisAngle(axis, Math.min(maxStep, worst / (len * Math.max(0.5, wsin)))));
    moved = true;
  }
  // Mehr als 35 Grad weicht ein Arm nicht aus: Lieber bleibt ein Rest, als dass der Arm weit vom Körper absteht.
  const ang = 2 * Math.acos(Math.min(1, Math.abs(R.w)));
  if (ang > maxTotal) R.slerpQuaternions(dq.identity(), R.clone(), maxTotal / ang);
  return moved;
}
/**
 * Stellt einen freien Arm frei: Dringen Ellbogen, Unterarm oder Handgelenk in Rumpf, Beine oder Boden ein, dreht sich der Arm um die
 * Schulter an die Oberfläche (der Ellbogenwinkel bleibt). Dringen danach noch die Finger ein, legt sich die Hand im Handgelenk
 * flach auf, wie eine Hand, die auf dem Oberschenkel ruht. Gibt die neuen Richtungen zurück oder null, wenn nichts eindringt.
 */
function clearArm(rig, s, base) {
  const l = rig[s], k = rig.height / 1.78;
  const S = l.ua.getWorldPosition(V()), E = l.fa.getWorldPosition(V()), W = l.hand.getWorldPosition(V());
  const fingers = l.fingers.map((b) => b.getWorldPosition(V()));
  const R = new THREE.Quaternion(), RE = new THREE.Quaternion(), T = new THREE.Quaternion();
  // 1. Unterarm: Dringen Handgelenk oder vorderer Unterarm ein, beugt oder dreht sich zuerst der Unterarm um den Ellbogen
  //    (höchstens 45 Grad). So legt sich eine Hand auf den Oberschenkel, statt dass der ganze Arm nach vorn schwingt.
  if (CLEAR.log) CLEAR.log.push(`-- Arm ${s}: S(${S.toArray().map((x) => (x * 100).toFixed(0))}) E(${E.toArray().map((x) => (x * 100).toFixed(0))}) W(${W.toArray().map((x) => (x * 100).toFixed(0))})`);
  const fore = [[E.clone().lerp(W, 0.7).sub(E), 0.027 * k, 0.003], [W.clone().sub(E), 0.023 * k, 0.003]];
  let moved = pushOut(rig, E, fore, RE, base, 12, 0.12, Math.PI / 4);
  // 2. Ganzer Arm um die Schulter, für alles, was dann noch eindringt (Ellbogen, Unterarm).
  //    Der Oberarm liegt am Rumpf an: Der Ellbogen darf dort etwas tiefer sitzen, sonst stehen hängende Arme ab.
  const ES = E.clone().sub(S), bentTo = (x) => x.clone().sub(E).applyQuaternion(RE).add(ES);
  const armPts = [[ES.clone(), 0.033 * k, 0.022 * k], [bentTo(E.clone().lerp(W, 0.35)), 0.031 * k, 0.003], [bentTo(E.clone().lerp(W, 0.7)), 0.027 * k, 0.003], [bentTo(W), 0.023 * k, 0.003]];
  moved = pushOut(rig, S, armPts, R, base, 16, 0.12) || moved;
  const RF = R.clone().multiply(RE);                           // Drehung des Unterarms insgesamt
  // Hand: Dringen die Finger noch ein, kippt die Hand im Handgelenk von der Oberfläche weg, bis sie flach aufliegt (höchstens 72 Grad).
  // Die Richtung „weg von der Oberfläche“ kommt vom Handgelenk, das schon außen liegt; tief eingedrungene Fingerspitzen wären ein schlechter Kompass.
  const wrist = bentTo(W).applyQuaternion(R).add(S);
  const handPts = fingers.map((f) => f.clone().sub(W).applyQuaternion(RF));
  const rf = 0.010 * k, ref = V(), tip = V();
  const deepest = (T, wantRef, withSeat = false) => {
    let worst = 0;
    for (const rel of handPts) {
      _p.copy(rel); if (T) _p.applyQuaternion(T); _p.add(wrist);
      const sd = bodyDistance(rig.body, _p, _n);
      if (sd !== null && rf - sd - 0.003 > worst) { worst = rf - sd - 0.003; if (wantRef && bodyDistance(rig.body, wrist, ref) === null) ref.copy(_n); }
      if (base.floorY + rf * 0.6 - _p.y > worst) { worst = base.floorY + rf * 0.6 - _p.y; if (wantRef) ref.copy(UP); }
      if (base.seat && withSeat) {                                // neben der Sitzfläche weicht der ganze Arm aus, nicht nur die Hand
        const dx = _p.x - (base.pelvis.x + base.seat.x), side = base.seat.hw + rf * 0.6 - Math.abs(dx);
        if (side > worst && Math.abs(_p.z - (base.pelvis.z + base.seat.z)) < base.seat.hd && _p.y > base.seat.y0 && _p.y < base.seat.y1) { worst = side; if (wantRef) ref.set(Math.sign(dx) || 1, 0, 0); }
      }
    }
    return worst;
  };
  let tilted = false, hasRef = false;
  if (handPts.length && deepest(null, true) > 0.0015) {
    hasRef = ref.lengthSq() > 0.5;
    for (const rel of handPts) tip.add(rel);
    const axis = V().crossVectors(tip.normalize(), ref);
    if (axis.lengthSq() > 1e-4) {
      axis.normalize();
      const limit = 72;
      let lo = 0, hi = 0;
      for (let deg = 6; deg <= limit; deg += 6) { if (deepest(T.setFromAxisAngle(axis, rad(deg)), false) <= 0.0015) { hi = deg; break; } lo = deg; }
      if (hi) {
        for (let n = 0; n < 5; n++) { const mid = (lo + hi) / 2; if (deepest(T.setFromAxisAngle(axis, rad(mid)), false) <= 0.0015) hi = mid; else lo = mid; }
        T.setFromAxisAngle(axis, rad(hi)); tilted = true;
      } else {
        // Reicht das Kippen nicht, weicht der ganze Arm weiter aus (die Finger zählen mit).
        T.identity();
        moved = pushOut(rig, S, armPts.concat(fingers.map((f) => [bentTo(f), rf, 0.003, hasRef ? ref.clone() : null])), R, base, 12, 0.12) || moved;
      }
    }
  }
  // Bleibt nach dem Kippen noch ein Rest (Finger an einem zweiten Körperteil), weicht der Arm mit der gekippten Hand weiter aus.
  if (handPts.length && deepest(tilted ? T : null, false, true) > 0.004) {
    const back = R.clone().invert(), off = wrist.clone().sub(S);
    const pts = handPts.map((rel) => [rel.clone().applyQuaternion(tilted ? T : back.clone().identity()).add(off).applyQuaternion(back), rf, 0.003, hasRef ? ref.clone() : null]);
    moved = pushOut(rig, S, armPts.concat(pts), R, base, 8, 0.12) || moved;
  }
  CLEAR.last[s] = Math.round(2 * Math.acos(Math.min(1, Math.abs(R.w))) * 180 / Math.PI);
  if (!moved && !tilted) return null;
  return { dU: ES.clone().normalize().applyQuaternion(R), dF: W.clone().sub(E).normalize().applyQuaternion(RE).applyQuaternion(R), tilt: tilted ? T : null };
}

/** Zwei-Knochen-Kette von a nach goal. Das mittlere Gelenk weicht in Richtung poleHint aus. */
function twoBone(a, goal, len1, len2, poleHint, fallback) {
  const to = goal.clone().sub(a);
  const d = Math.max(Math.abs(len1 - len2) + 1e-4, Math.min(to.length(), (len1 + len2) * 0.9995));
  to.normalize();
  const x = (len1 * len1 - len2 * len2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, len1 * len1 - x * x));
  // Liegt der Hinweis fast auf der Linie (gestrecktes Gelenk), gilt die übliche Beugerichtung.
  const hint = poleHint.clone().normalize();
  const side = hint.clone().addScaledVector(to, -hint.dot(to));
  const pole = side.length() > 0.08 ? side.normalize() : ortho(fallback, to);
  const mid = a.clone().addScaledVector(to, x).addScaledVector(pole, h);
  const end = a.clone().addScaledVector(to, d);
  return { d1: mid.clone().sub(a).normalize(), d2: end.sub(mid).normalize() };
}

/** Beugeachse eines Gelenks: aus Ober- und Unterglied, bei gestrecktem Gelenk aus der Ruhehaltung. */
function hinge(rUpper, hRest, dUpper, dLower) {
  const cross = V().crossVectors(dUpper, dLower);
  const bend = cross.length();
  const viaSwing = hRest.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(rUpper, dUpper));
  if (bend < 1e-4) return viaSwing;
  cross.divideScalar(bend);
  const w = smooth(0.06, 0.4, bend);
  const h = viaSwing.multiplyScalar(1 - w).addScaledVector(cross, w);
  return h.lengthSq() < 1e-6 ? cross : h.normalize();
}

function moveRoot(rig, deltaWorld) {
  const local = deltaWorld.clone().transformDirection(rig.parentInv).multiplyScalar(deltaWorld.length() * parentScale(rig));
  rig.root.position.add(local);
  rig.avatar.updateMatrixWorld(true);
}
function parentScale(rig) {
  if (rig._ps == null) { const s = V(); rig.root.parent.getWorldScale(s); rig._ps = 1 / s.x; }
  return rig._ps;
}

/** Stellt die Figur in der Ausgangshaltung auf Boden, Hocker oder Matte und merkt sich, wo das Becken dann ist. */
function groundBase(rig, pose, plane, position = 'sitzen', prop = null) {
  solvePose(rig, pose, plane, null);
  const floorY = position === 'liegen' || position === 'boden' ? MAT_TOP : 0;
  let min = Infinity;
  for (const c of rig.contacts) {
    if (c.only && c.only !== position) continue;
    const y = c.bone.localToWorld(c.local.clone()).y - c.radius;
    if (y < min) min = y;
  }
  const pelvis = rig.pelvisBone.getWorldPosition(V());
  const hipY = rig.L.th.getWorldPosition(V()).y;
  const base = {
    root: [...pose.root], pelvis: V(0, pelvis.y + (floorY - min), 0), floorY,
    prop: prop || (position === 'liegen' || position === 'boden' ? 'matte' : position === 'sitzen' ? 'stuhl' : 'keine'),
    matShift: position === 'boden' ? -0.12 : -0.28,
  };
  const lift = floorY - min;
  base.seatTop = hipY + lift - 0.088 * (rig.height / 1.78);
  // Sitzfläche als Hindernis für hängende Hände (Maße wie in buildProps und placeProps).
  if (base.prop === 'stuhl' || base.prop === 'tisch') base.seat = { x: 0, z: -0.03, y0: base.seatTop - 0.066, y1: base.seatTop, hw: 0.208, hd: 0.218 };
  if (base.prop === 'tisch') {
    // Die Tischplatte kommt unter die Hände der Ausgangshaltung.
    base.tableTop = (rig.L.hand.getWorldPosition(V()).y + rig.R.hand.getWorldPosition(V()).y) / 2 + lift - 0.035;
    base.tableZ = 0.2;
  }
  if (base.prop === 'wandseite') base.wallX = rig.L.ua.getWorldPosition(V()).x - pelvis.x + 0.09;   // knapp neben der linken Schulter
  if (base.prop === 'lehne') {
    // Der Holm kommt dorthin, wo die Hände in der Ausgangshaltung sind. Dort bleiben sie dann.
    const off = V(-pelvis.x, lift, -pelvis.z);
    const hL = rig.L.hand.getWorldPosition(V()).add(off), hR = rig.R.hand.getWorldPosition(V()).add(off);
    base.grip = { L: hL, R: hR };
    base.railTop = (hL.y + hR.y) / 2 - 0.045;
    base.railZ = (hL.z + hR.z) / 2 + 0.05;
  } else if (pose.grip && (base.prop === 'wand' || position === 'boden')) {
    // Hände an der Wand oder am Boden: Sie bleiben dort, wo sie in der Ausgangshaltung sind.
    const off = V(-pelvis.x, lift, -pelvis.z);
    const hL = rig.L.hand.getWorldPosition(V()).add(off), hR = rig.R.hand.getWorldPosition(V()).add(off);
    base.grip = { L: hL, R: hR };
    if (base.prop === 'wand') { base.hand = 'wand'; base.wallZ = Math.max(hL.z, hR.z) + 0.03; }
    else { base.hand = 'boden'; hL.y = hR.y = floorY + 0.03; }
  }
  return base;
}

// ---------------------------------------------------------------------------
// Kamera und Bild

function cameraAxes(az, el) {
  const a = rad(az), e = rad(el);
  const toCam = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  const right = V().crossVectors(UP, toCam).normalize();
  const up = V().crossVectors(toCam, right).normalize();
  return { toCam, right, up };
}

/** Ausschnitt für eine Übung: alle Haltungen einmal einnehmen und den Raum messen, den die Figur braucht. */
function frameFor(s, poses, plane, base, focus = null) {
  const box = new THREE.Box3();
  const pad = 0.1 * (s.rig.height / 1.78);
  const watch = [...s.rig.trunk, s.rig.L.hand, s.rig.R.hand, s.rig.L.fa, s.rig.R.fa, s.rig.L.sh, s.rig.R.sh, s.rig.L.ft, s.rig.R.ft, s.rig.L.toe, s.rig.R.toe];
  const p = V();
  for (const pose of poses) {
    solvePose(s.rig, pose, plane, base);
    for (const b of watch) { b.getWorldPosition(p); box.expandByPoint(p); }
    s.rig.trunk[5].getWorldPosition(p);
    box.expandByPoint(p.clone().add(V(0, 0.17, 0))); box.expandByPoint(p.clone().add(V(0, 0, 0.12))); box.expandByPoint(p.clone().add(V(0, 0, -0.12)));
  }
  box.expandByVector(V(pad, 0, pad)); box.max.y += pad * 1.3;   // Luft über dem Kopf für Richtungspfeile
  if (focus === 'oben') {
    // Nur der Oberkörper bewegt sich: Ausschnitt ab der Sitzfläche, damit Kopf und Schultern groß zu sehen sind.
    solvePose(s.rig, poses[0], plane, base);
    box.min.y = s.rig.trunk[0].getWorldPosition(p).y - 0.2 * (s.rig.height / 1.78);
    return box;
  }
  box.min.y = Math.min(box.min.y, 0);
  if (base?.prop === 'tisch') box.expandByPoint(V(base.pelvis.x, 0, base.pelvis.z + base.tableZ + TABLE_D));
  if (base?.prop === 'stuhl' || base?.prop === 'tisch') { box.expandByPoint(V(base.pelvis.x - 0.24, 0, base.pelvis.z - 0.26)); box.expandByPoint(V(base.pelvis.x + 0.24, 0, base.pelvis.z + 0.2)); }
  return box;
}

function placeCamera(s, view, aspect) {
  const { az, el } = view.camera;
  const { toCam, right, up } = cameraAxes(az, el);
  let box = view.box;
  if (view.padBottom) { box = box.clone(); box.min.y -= view.padBottom * (s.rig.height / 1.78); }
  const center = box.getCenter(V());
  const tanV = Math.tan(rad(FOV / 2)) , tanH = tanV * aspect;
  let dist = 0;
  const c = V();
  for (let i = 0; i < 8; i++) {
    c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(center);
    const x = Math.abs(c.dot(right)), y = Math.abs(c.dot(up)), z = c.dot(toCam);
    dist = Math.max(dist, z + y / tanV, z + x / tanH);
  }
  dist *= view.zoom || 1.06;
  s.camera.aspect = aspect;
  s.camera.position.copy(center).addScaledVector(toCam, dist);
  s.camera.lookAt(center);
  s.camera.updateProjectionMatrix();
}

function renderView(s, view) {
  const w = view.canvas.width, h = view.canvas.height;
  if (!w || !h || !view.pose) return false;
  s.solve(view.pose, view.plane, view.base);
  placeProps(s.props, view.base);
  placeCamera(s, view, w / h);
  const size = s.renderer.getSize(new THREE.Vector2());
  if (size.x < w || size.y < h) s.renderer.setSize(Math.max(size.x, w), Math.max(size.y, h), false);
  const full = s.renderer.getSize(new THREE.Vector2());
  s.renderer.setViewport(0, 0, w, h);
  s.renderer.setScissor(0, 0, w, h);
  s.renderer.setScissorTest(true);
  s.renderer.clear();
  s.renderer.render(s.scene, s.camera);
  view.ctx.clearRect(0, 0, w, h);
  if (view.bg) { view.ctx.fillStyle = view.bg; view.ctx.fillRect(0, 0, w, h); }
  if (view.halos?.length) drawHalos(s, view, w, h);       // hinter der Figur
  view.ctx.drawImage(s.renderer.domElement, 0, full.y - h, w, h, 0, 0, w, h);
  if (view.arrows?.length) drawArrows(s, view, w, h);     // über der Figur, neben dem Körperteil
  return true;
}

/** Beteiligte Körperbereiche: eine ruhige Fläche in der Sekundärfarbe hinter der Figur. */
function drawHalos(s, view, w, h) {
  const ctx = view.ctx;
  const { right } = cameraAxes(view.camera.az, view.camera.el);
  const p = V(), sum = V();
  ctx.save();
  ctx.fillStyle = '#D9B9B8';
  for (const halo of view.halos) {
    sum.set(0, 0, 0);
    let n = 0;
    for (const name of halo.bones) { const b = s.rig.bones[B(name)]; if (b) { sum.add(b.getWorldPosition(p)); n++; } }
    if (!n) continue;
    sum.divideScalar(n);
    const c = sum.clone().project(s.camera), e = sum.clone().addScaledVector(right, halo.r).project(s.camera);
    const x = ((c.x + 1) / 2) * w, y = ((1 - c.y) / 2) * h, r = Math.abs(e.x - c.x) / 2 * w;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Bewegungsrichtung: ein Pfeil entlang des Weges, den ein Gelenk in der laufenden Bewegung zurücklegt.

const TRACK = { anL: 'L_Foot', anR: 'R_Foot', elL: 'L_Forearm', haL: 'L_Hand', head: 'Head', knL: 'L_Calf', knR: 'R_Calf', mid: 'Spine1', shL: 'L_UpperArm', toL: 'L_Toe0' };

/** Weg des verfolgten Gelenks (und seines Gegenstücks auf der anderen Seite) von einer Haltung zur nächsten. */
/** So lang wird ein Richtungspfeil mindestens gezeichnet (Meter). Kleine Bewegungen wären sonst nicht zu erkennen. */
const MIN_ARROW = 0.22;
// Wohin ein gestreckter Pfeil gesetzt wird, damit er neben dem Körperteil liegt und nichts verdeckt.
const TURN = { blick: 'Head', rumpf: 'Spine2' };
const PLACE = { shL: 'seitlich', mid: 'seitlich', elL: 'seitlich', knL: 'quer', knR: 'quer', anL: 'quer', anR: 'quer', toL: 'quer', haL: 'quer' };

/**
 * Weg eines Gelenks von einer Haltung zur nächsten, als drei Punkte (Anfang, Mitte, Ende) je Körperseite.
 * Ist der Weg kürzer als MIN_ARROW, wird der Pfeil um die Mitte der Bewegung auf diese Länge gestreckt und
 * bekommt die Angabe, wohin er neben den Körper gerückt werden soll (path.near).
 */
function tracePaths(s, from, to, track, plane, base) {
  const spine = s.rig.bones[B('Spine1')];
  let paths;
  if (TURN[track]) {
    // Drehen (Kopf oder Oberkörper): Der Körperteil bleibt am Ort. Verfolgt wird die Richtung, in die er zeigt,
    // gezeichnet als Bogen über dem Scheitel.
    const head = s.rig.bones[B('Head')], turning = s.rig.bones[B(TURN[track])], path = [];
    for (const k of [0, 0.5, 1]) {
      solvePose(s.rig, lerpPose(from, to, k), plane, base);
      head.updateWorldMatrix(true, false);
      path.push(head.getWorldPosition(V()).add(V(0, 0.24, 0)).add(faceDir(s, turning).multiplyScalar(0.22)));
    }
    paths = [path];
  } else {
    const name = TRACK[track];
    if (!name) return [];
    const names = [name];
    if (/^[LR]_/.test(name)) names.push((name[0] === 'L' ? 'R' : 'L') + name.slice(1));
    const bones = names.map((n) => s.rig.bones[B(n)]).filter(Boolean);
    paths = bones.map(() => []);
    for (const k of [0, 0.5, 1]) {
      solvePose(s.rig, lerpPose(from, to, k), plane, base);
      // Beim Kopf liegt der Pfeil über dem Scheitel, damit er das Gesicht nicht verdeckt.
      bones.forEach((b, i) => paths[i].push(b.getWorldPosition(V()).add(track === 'head' ? V(0, 0.24, 0) : V())));
    }
  }
  solvePose(s.rig, lerpPose(from, to, 0.5), plane, base);
  const center = spine.getWorldPosition(V());
  const front = center.clone().add(faceDir(s, spine).multiplyScalar(0.3));
  const out = [];
  if (track === 'mid') {
    // Bewegung des Rumpfes: Der Pfeil liegt nicht auf dem Körper, sondern ein Stück hinter dem Rücken
    // (im Vierfüßler und im Stütz also über dem Rücken, in Rückenlage über dem Bauch).
    const away = faceDir(s, spine).negate();
    if (away.y < -0.3) away.negate();
    const path = paths[0].map((pt) => pt.clone().addScaledVector(away, 0.3));
    const d = path[0].distanceTo(path[2]);
    if (d < 0.006) return [];
    if (d >= MIN_ARROW) return [path];
    const f = MIN_ARROW / d, m = path[1];
    return [path.map((pt) => m.clone().add(pt.clone().sub(m).multiplyScalar(f)))];
  }
  const longest = Math.max(...paths.map((path) => path[0].distanceTo(path[2])));
  for (const path of paths) {
    const d = path[0].distanceTo(path[2]);
    if (d < 0.006) continue;                  // hier bewegt sich nichts
    if (d < longest * 0.4) continue;          // die andere Körperseite führt die Bewegung aus, diese gleicht nur aus
    if (d >= MIN_ARROW) { out.push(path); continue; }
    // Von der Seite gesehen liegen linke und rechte Körperseite hintereinander: ein gestreckter Pfeil genügt.
    if (plane === 'seite' && out.some((o) => o.near)) continue;
    const f = MIN_ARROW / d, mid = path[1];
    const long = path.map((pt) => mid.clone().add(pt.clone().sub(mid).multiplyScalar(f)));
    if (PLACE[track]) long.near = { center, front, mode: PLACE[track], side: plane === 'seite' };
    out.push(long);
  }
  return out;
}

/** Richtung, in die ein Knochen "schaut": die Vorwärtsrichtung der Ruhehaltung, mit der aktuellen Drehung des Knochens. */
function faceDir(s, bone) {
  const now = bone.getWorldQuaternion(new THREE.Quaternion());
  const turn = now.multiply(s.rig.rest.get(bone).w.clone().invert());
  return FWD.clone().applyQuaternion(turn).normalize();
}

function drawArrows(s, view, w, h) {
  const ctx = view.ctx;
  const px = (p) => { const q = p.clone().project(s.camera); return [((q.x + 1) / 2) * w, ((1 - q.y) / 2) * h]; };
  const width = Math.max(4, Math.min(w, h) * 0.014);
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const path of view.arrows) {
    let pts = path.map(px);
    if (path.near) {
      // Kleine Bewegung: Der Pfeil steht neben dem Körperteil, nicht darauf.
      const c0 = px(path.near.center), f0 = px(path.near.front), mid = pts[1];
      const unit = Math.hypot(...px(path.near.center.clone().add(cameraAxes(view.camera.az, view.camera.el).right)).map((v, i) => v - c0[i]));   // Bildpunkte je Meter
      let u = null;
      if (path.near.mode === 'quer') {
        let dx = pts[2][0] - pts[0][0], dy = pts[2][1] - pts[0][1];
        const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
        const side = -dy * (mid[0] - c0[0]) + dx * (mid[1] - c0[1]);
        if (Math.abs(side) > 0.06 * unit) u = side > 0 ? [-dy, dx] : [dy, -dx];
      }
      let shift = 0.15 * unit;
      if (!u) {
        // seitlich: vom Körper weg; liegt das Gelenk in der Körpermitte, hinter den Rücken (oder bei Sicht von vorn neben den Arm)
        const out = mid[0] - c0[0], face = f0[0] - c0[0];
        if (!path.near.side && Math.abs(out) > 0.1 * unit) { u = [Math.sign(out), 0]; shift = 0.2 * unit; }
        else if (Math.abs(face) > 0.1 * unit) { u = [-Math.sign(face), 0]; shift = 0.4 * unit; }
        else { u = [1, 0]; shift = 0.46 * unit; }
      }
      pts = pts.map((pt) => [pt[0] + u[0] * shift, pt[1] + u[1] * shift]);
    }
    const [a, m, b] = pts;
    const c = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2];   // Kurve läuft durch den Mittelpunkt
    let tx = b[0] - c[0], ty = b[1] - c[1];
    const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
    const head = width * 2.6;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < head * 2.4) continue;   // zu kurz, um eine Richtung zu zeigen
    const tip = b, back = [b[0] - tx * head, b[1] - ty * head];
    for (const [color, extra] of [['rgba(247, 245, 240, 0.92)', width * 0.9], ['#743B50', 0]]) {
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width + extra;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], back[0], back[1]); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tip[0] + tx * extra * 0.6, tip[1] + ty * extra * 0.6);
      ctx.lineTo(back[0] - ty * (head * 0.62 + extra * 0.5), back[1] + tx * (head * 0.62 + extra * 0.5));
      ctx.lineTo(back[0] + ty * (head * 0.62 + extra * 0.5), back[1] - tx * (head * 0.62 + extra * 0.5));
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Bildschirmposition (0..1) nach dem letzten Rendern: ein Knochen oder die Mitte mehrerer Knochen.
 * Für Markierungen, die über dem Bild liegen (Körperkarte, Muskelgruppen).
 */
export function projectBones(s, names) {
  const p = V(), sum = V();
  let n = 0;
  for (const name of names) {
    const b = s.rig.bones[B(name)];
    if (!b) continue;
    sum.add(b.getWorldPosition(p)); n++;
  }
  if (!n) return null;
  sum.divideScalar(n).project(s.camera);
  return { x: (sum.x + 1) / 2, y: (1 - sum.y) / 2 };
}
