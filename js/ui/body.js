// Körperform der 3D-Figur, damit Arme und Hände nicht durch den Körper greifen.
//
// Zwei Stufen:
// 1. Das verformte Netz selbst. Nach jeder neuen Haltung werden alle Netzpunkte (ohne die Arme) dorthin gerechnet, wo sie im Bild
//    liegen, und in ein Raster sortiert. bodyDistance() sucht zu einem Punkt im Raum die nächsten Netzpunkte und misst den Abstand
//    zu ihren Tangentialebenen (negativ: innen). Das ist nahe der Oberfläche genau, auch an Gelenken und bei weiter Kleidung.
// 2. Grobe Hüllen für Punkte tief im Körper, wo kein Netzpunkt in der Nähe ist: Für jeden großen Knochen die Netzpunkte, die an ihm
//    hängen, in Knochen-Koordinaten; entlang ihrer längsten Ausdehnung in Scheiben geschnitten, je Scheibe ein Umriss in zehn Richtungen.
// Das 3D-Studio dreht damit einen eindringenden Arm an die Oberfläche, tools/durch.py prüft jede Bewegung darauf.
import * as THREE from '../../vendor/three.module.min.js';

const SLICES = 7, SECT = 10;

/** Eigenvektoren einer symmetrischen 3x3-Matrix (Jacobi-Verfahren), nach Größe sortiert. */
function eig3(m) {
  const a = m.map((r) => r.slice()), v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 40; it++) {
    let p = 0, q = 1, big = 0;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (Math.abs(a[i][j]) > big) { big = Math.abs(a[i][j]); p = i; q = j; }
    if (big < 1e-14) break;
    const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(th), s = Math.sin(th);
    for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
    for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
    for (let k = 0; k < 3; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
  }
  return [0, 1, 2].map((i) => ({ val: a[i][i], vec: new THREE.Vector3(v[0][i], v[1][i], v[2][i]).normalize() })).sort((x, y) => y.val - x.val);
}
const pct = (list, p) => { const s = list.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

/** Baut die Hüllen aus dem Netz. rig: { avatar, trunk: [Becken … Kopf], L, R: { th, sh, ft, ua, fa, hand } } */
function partTable(rig) {
  const parts = new Map();
  const add = (label, bone, arm = null, kind = 'rumpf') => { if (bone) parts.set(bone, { label, bone, arm, kind, pts: [], mesh: null, id: parts.size }); };
  ['Becken', 'Bauch', 'Rumpf', 'Brust', 'Hals', 'Kopf'].forEach((n, i) => add(n, rig.trunk[i], null, i >= 4 ? 'kopf' : 'rumpf'));
  for (const S of ['L', 'R']) {
    const l = rig[S], side = S === 'L' ? 'links' : 'rechts';
    add('Oberschenkel ' + side, l.th, null, 'bein'); add('Unterschenkel ' + side, l.sh, null, 'bein'); add('Fuß ' + side, l.ft, null, 'bein');
    add('Oberarm ' + side, l.ua, S, 'arm'); add('Unterarm ' + side, l.fa, S, 'arm'); add('Hand ' + side, l.hand, S, 'arm');
  }
  return parts;
}
export function buildShapes(rig) {
  const parts = partTable(rig);
  const v = new THREE.Vector3();
  rig.avatar.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, sk = o.skeleton;
    const inv = new Map(), partOf = new Array(pos.count).fill(null), local = new Array(pos.count).fill(null);
    for (let i = 0; i < pos.count; i++) {
      let best = 0, w = -1;
      for (let c = 0; c < 4; c++) { const x = sw.getComponent(i, c); if (x > w) { w = x; best = si.getComponent(i, c); } }
      let b = sk.bones[best];
      while (b && !parts.has(b)) b = b.parent;      // Finger zählen zur Hand, Schlüsselbein zur Brust, Zehen zum Fuß
      if (!b) continue;
      if (!inv.has(b)) inv.set(b, new THREE.Matrix4().multiplyMatrices(sk.boneInverses[sk.bones.indexOf(b)], o.bindMatrix));
      const part = parts.get(b);
      partOf[i] = part; local[i] = v.fromBufferAttribute(pos, i).applyMatrix4(inv.get(b)).clone();
      part.pts.push(local[i]); part.mesh = o;
    }
    // Das Netz ist grob: Punkte auf den Kanten und in der Mitte jedes Dreiecks füllen die Lücken zwischen den Netzpunkten.
    const idx = o.geometry.index, tris = idx ? idx.count / 3 : pos.count / 3;
    for (let t = 0; t < tris; t++) {
      const a = idx ? idx.getX(t * 3) : t * 3, b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      const part = partOf[a];
      if (!part || partOf[b] !== part || partOf[c] !== part) continue;
      const A = local[a], B = local[b], C = local[c];
      part.pts.push(A.clone().add(B).multiplyScalar(0.5), B.clone().add(C).multiplyScalar(0.5), C.clone().add(A).multiplyScalar(0.5), A.clone().add(B).add(C).multiplyScalar(1 / 3));
    }
  });
  const shapes = [];
  for (const part of parts.values()) {
    const P = part.pts;
    if (P.length < 30) continue;
    const mean = P.reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(1 / P.length);
    const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const p of P) { const d = [p.x - mean.x, p.y - mean.y, p.z - mean.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j] / P.length; }
    const [e1, e2, e3] = eig3(C).map((e) => e.vec);
    const co = P.map((p) => { const d = p.clone().sub(mean); return [d.dot(e1), d.dot(e2), d.dot(e3)]; });
    const ts = co.map((c) => c[0]), t0 = pct(ts, 0.01), t1 = pct(ts, 0.99);
    // Scheiben überlappen: Jede nimmt die halbe Nachbarscheibe mit, damit wenige Netzpunkte die Form nicht verzerren.
    const bins = Array.from({ length: SLICES }, () => []);
    for (const c of co) { const x = (c[0] - t0) / (t1 - t0) * SLICES; for (let i = Math.max(0, Math.floor(x - 0.5)); i <= Math.min(SLICES - 1, Math.floor(x + 0.5)); i++) bins[i].push(c); }
    const slices = bins.map((b) => {
      if (b.length < 16) return null;
      const cu = b.reduce((x, c) => x + c[1], 0) / b.length, cw = b.reduce((x, c) => x + c[2], 0) / b.length;
      // Umriss: je Richtung der äußerste Punkt. Die Punkte liegen auf der Oberfläche, bei Kleidung zählt die äußere Lage.
      const R = new Array(SECT).fill(0);
      for (const c of b) { const u = c[1] - cu, w = c[2] - cw, k = Math.floor(((Math.atan2(w, u) / (2 * Math.PI) + 1) % 1) * SECT) % SECT; R[k] = Math.max(R[k], Math.hypot(u, w)); }
      if (R.filter((x) => x > 0).length < SECT / 2) return null;
      for (let k = 0; k < SECT; k++) if (!R[k]) { let d = 1; while (!R[(k - d + SECT * 4) % SECT] && !R[(k + d) % SECT]) d++; R[k] = Math.max(R[(k - d + SECT * 4) % SECT], R[(k + d) % SECT]) * 0.9; }
      return { cu, cw, R };
    });
    for (let i = 0; i < SLICES; i++) if (!slices[i]) { let d = 1; while (d < SLICES && !slices[i - d] && !slices[i + d]) d++; slices[i] = slices[i - d] || slices[i + d] || null; }
    if (slices.some((s) => !s)) continue;
    shapes.push({ label: part.label, bone: part.bone, arm: part.arm, kind: part.kind, mesh: part.mesh, n: P.length, mean, e1, e2, e3, t0, t1, slices, inv: new THREE.Matrix4(), fwd: new THREE.Matrix4(), scale: 1 });
  }
  return shapes;
}

const _c = new THREE.Vector3();
/** Nach jeder neuen Haltung: wohin die Hüllen im Raum gehören. Die Matrizen der Knochen müssen aktuell sein. */
export function updateShapes(shapes) {
  for (const sh of shapes) {
    // Ein Netzpunkt liegt im Raum bei: Netz-Matrix · bindMatrixInverse · Knochen-Matrix · Punkt in Knochen-Koordinaten (wie beim Skinning).
    sh.fwd.multiplyMatrices(sh.mesh.matrixWorld, sh.mesh.bindMatrixInverse).multiply(sh.bone.matrixWorld);
    sh.scale = _c.setFromMatrixColumn(sh.fwd, 0).length();
    sh.inv.copy(sh.fwd).invert();
  }
}

const _d = new THREE.Vector3();
const radiusAt = (R, x) => { const i = Math.floor(x), k = x - i; return R[((i % SECT) + SECT) % SECT] * (1 - k) + R[(((i + 1) % SECT) + SECT) % SECT] * k; };
function slice(sh, i, u0, w0, shrink, out) {
  const sl = sh.slices[i], u = u0 - sl.cu, w = w0 - sl.cw, r = Math.hypot(u, w);
  if (r < 1e-9) { out.sd = -Math.min(...sl.R) * shrink; out.nx = 1; out.ny = 0; return out; }
  const x = ((Math.atan2(w, u) / (2 * Math.PI) + 1) % 1) * SECT - 0.5;      // die Mitte eines Sektors trägt seinen Wert
  const Rr = radiusAt(sl.R, x) * shrink;
  out.sd = r - Rr;
  // Richtung nach außen: vom Mittelpunkt weg, zur flacheren Seite des Umrisses geneigt.
  const slope = (radiusAt(sl.R, x + 0.5) - radiusAt(sl.R, x - 0.5)) * shrink * SECT / (2 * Math.PI) / Math.max(r, Rr * 0.5);
  const ru = u / r, rw = w / r, g = Math.hypot(1, slope);
  out.nx = (ru + slope * rw) / g; out.ny = (rw - slope * ru) / g;
  return out;
}
const _s0 = {}, _s1 = {};
/**
 * Abstand eines Punkts im Raum zur Oberfläche eines Körperteils in Metern (negativ: innen) und die Richtung nach außen.
 * Gibt null zurück, wenn der Punkt jenseits der abgerundeten Enden liegt. normal (Vector3) wird gefüllt, wenn angegeben.
 */
export function surface(sh, world, normal = null) {
  const d = _d.copy(world).applyMatrix4(sh.inv).sub(sh.mean);
  const len = sh.t1 - sh.t0, f = (d.dot(sh.e1) - sh.t0) / len;
  const x = f * SLICES - 0.5, i0 = Math.max(0, Math.min(SLICES - 1, Math.floor(x))), i1 = Math.min(SLICES - 1, i0 + 1), k = Math.max(0, Math.min(1, x - i0));
  // Abgerundete Enden: Jenseits des Endes schrumpft die Ellipse wie bei einer Kuppel.
  let shrink = 1;
  if (f < 0 || f > 1) {
    const end = sh.slices[f < 0 ? 0 : SLICES - 1], cap = 0.7 * end.R.reduce((x, y) => x + y, 0) / SECT, over = (f < 0 ? -f : f - 1) * len;
    if (over >= cap) return null;
    shrink = Math.sqrt(1 - (over / cap) ** 2);
  }
  const u = d.dot(sh.e2), w = d.dot(sh.e3);
  const A = slice(sh, i0, u, w, shrink, _s0), B = i1 === i0 ? A : slice(sh, i1, u, w, shrink, _s1);
  const sd = (A.sd + (B.sd - A.sd) * k) * sh.scale;
  if (normal) {
    const nx = A.nx + (B.nx - A.nx) * k, ny = A.ny + (B.ny - A.ny) * k;
    normal.copy(sh.e2).multiplyScalar(nx).addScaledVector(sh.e3, ny).transformDirection(sh.fwd);
  }
  return sd;
}

/** Zur Kontrolle: Maße der Hüllen in Zentimetern (bei 1,78 m Körpergröße). */
export function describeShapes(shapes, cm) {
  return shapes.map((sh) => ({ label: sh.label, punkte: sh.n, laenge: Math.round((sh.t1 - sh.t0) * sh.scale * cm * 10) / 10,
    umriss: sh.slices.map((sl) => sl.R.map((x) => Math.round(x * sh.scale * cm))) }));
}

// ---------------------------------------------------------------------------------------------------------------------
// Stufe 1: das verformte Netz

/** Liest das Netz einmal aus: Punkte und Normalen in der Bindehaltung, Gewichte, und zu welchem Körperteil jeder Punkt gehört. */
export function buildBody(rig) {
  const parts = partTable(rig), list = [...parts.values()], meshes = [];
  const v = new THREE.Vector3();
  let total = 0;
  rig.avatar.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const g = o.geometry;
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, sk = o.skeleton, n = pos.count;
    const m = { o, sk, n, p0: new Float32Array(n * 3), n0: new Float32Array(n * 3), idx: new Uint16Array(n * 4), wgt: new Float32Array(n * 4), dom: new Uint16Array(n), part: new Int16Array(n), A: new Float32Array(sk.bones.length * 16), off: total };
    const partOfBone = sk.bones.map((b) => { while (b && !parts.has(b)) b = b.parent; return b ? parts.get(b).id : -1; });
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix); m.p0[i * 3] = v.x; m.p0[i * 3 + 1] = v.y; m.p0[i * 3 + 2] = v.z;
      v.fromBufferAttribute(nor, i).transformDirection(o.bindMatrix); m.n0[i * 3] = v.x; m.n0[i * 3 + 1] = v.y; m.n0[i * 3 + 2] = v.z;
      let sum = 0, best = 0, bw = -1;
      for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c), b = si.getComponent(i, c); m.idx[i * 4 + c] = b; m.wgt[i * 4 + c] = w; sum += w; if (w > bw) { bw = w; best = b; } }
      if (sum > 0) for (let c = 0; c < 4; c++) m.wgt[i * 4 + c] /= sum;
      m.dom[i] = best; m.part[i] = partOfBone[best];
    }
    meshes.push(m); total += n;
  });
  const cell = 0.06 * (rig.height / 1.78), shapes = buildShapes(rig);
  // Innenseiten von Kleidung (Saum der Hose) zeigen mit ihrer Normalen zur Körpermitte. Als Oberfläche taugen sie nicht: auslassen.
  const skip = new Uint8Array(total), inv = new THREE.Matrix4(), q = new THREE.Vector3(), nn = new THREE.Vector3();
  for (const m of meshes) {
    for (let i = 0; i < m.n; i++) {
      const part = m.part[i] >= 0 ? list[m.part[i]] : null;
      if (!part || part.kind === 'kopf' || part.kind === 'arm') continue;
      const sh = shapes.find((x) => x.bone === part.bone); if (!sh) continue;
      inv.copy(m.sk.boneInverses[m.sk.bones.indexOf(part.bone)]);
      q.set(m.p0[i * 3], m.p0[i * 3 + 1], m.p0[i * 3 + 2]).applyMatrix4(inv).sub(sh.mean);
      nn.set(m.n0[i * 3], m.n0[i * 3 + 1], m.n0[i * 3 + 2]).transformDirection(inv);
      q.addScaledVector(sh.e1, -q.dot(sh.e1));                       // Richtung von der Längsachse weg
      if (q.lengthSq() > 1e-10 && nn.dot(q.normalize()) < -0.2) skip[m.off + i] = 1;
    }
  }
  return { meshes, parts: list, total, P: new Float32Array(total * 3), N: new Float32Array(total * 3), part: new Int16Array(total), skip, cell, reach: 2 * cell,
    grid: null, order: new Int32Array(total), shapes, hullOf: list.map((pt) => shapes.find((x) => x.bone === pt.bone) || null) };
}

const _B = new THREE.Matrix4(), _M = new THREE.Matrix4();
/** Nach jeder neuen Haltung: Netzpunkte an ihren Platz rechnen und ins Raster sortieren. Die Matrizen der Knochen müssen aktuell sein. */
export function updateBody(body) {
  updateShapes(body.shapes);
  const { P, N, part } = body;
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const m of body.meshes) {
    _B.multiplyMatrices(m.o.matrixWorld, m.o.bindMatrixInverse);
    m.sk.bones.forEach((b, i) => { _M.multiplyMatrices(_B, b.matrixWorld).multiply(m.sk.boneInverses[i]); m.A.set(_M.elements, i * 16); });
    const A = m.A;
    for (let i = 0; i < m.n; i++) {
      const x = m.p0[i * 3], y = m.p0[i * 3 + 1], z = m.p0[i * 3 + 2];
      let px = 0, py = 0, pz = 0;
      for (let c = 0; c < 4; c++) {
        const w = m.wgt[i * 4 + c]; if (!w) continue;
        const a = m.idx[i * 4 + c] * 16;
        px += w * (A[a] * x + A[a + 4] * y + A[a + 8] * z + A[a + 12]); py += w * (A[a + 1] * x + A[a + 5] * y + A[a + 9] * z + A[a + 13]); pz += w * (A[a + 2] * x + A[a + 6] * y + A[a + 10] * z + A[a + 14]);
      }
      const k = (m.off + i) * 3; P[k] = px; P[k + 1] = py; P[k + 2] = pz;
      const a = m.dom[i] * 16, nx = m.n0[i * 3], ny = m.n0[i * 3 + 1], nz = m.n0[i * 3 + 2];
      const qx = A[a] * nx + A[a + 4] * ny + A[a + 8] * nz, qy = A[a + 1] * nx + A[a + 5] * ny + A[a + 9] * nz, qz = A[a + 2] * nx + A[a + 6] * ny + A[a + 10] * nz, ql = Math.hypot(qx, qy, qz) || 1;
      N[k] = qx / ql; N[k + 1] = qy / ql; N[k + 2] = qz / ql;
      part[m.off + i] = m.part[i];
      const pt = m.part[i] >= 0 ? body.parts[m.part[i]] : null;
      if (pt && pt.kind === 'arm') continue;                      // Arme sind keine Hindernisse
      if (px < lo[0]) lo[0] = px; if (py < lo[1]) lo[1] = py; if (pz < lo[2]) lo[2] = pz;
      if (px > hi[0]) hi[0] = px; if (py > hi[1]) hi[1] = py; if (pz > hi[2]) hi[2] = pz;
    }
  }
  // Raster (Zählsortierung): je Zelle die Netzpunkte, die darin liegen.
  const c = body.cell, dim = [0, 1, 2].map((i) => Math.max(1, Math.floor((hi[i] - lo[i]) / c) + 1)), cells = dim[0] * dim[1] * dim[2];
  if (!body.grid || body.grid.start.length < cells + 1) body.grid = { start: new Int32Array(cells + 1), cellOf: new Int32Array(body.total) };
  const { start, cellOf } = body.grid; start.fill(0);
  const isArm = body.parts.map((p) => p.kind === 'arm');
  for (let i = 0; i < body.total; i++) {
    if (body.skip[i] || (part[i] >= 0 && isArm[part[i]])) { cellOf[i] = -1; continue; }
    const ci = Math.floor((P[i * 3] - lo[0]) / c) + dim[0] * (Math.floor((P[i * 3 + 1] - lo[1]) / c) + dim[1] * Math.floor((P[i * 3 + 2] - lo[2]) / c));
    cellOf[i] = ci; start[ci + 1]++;
  }
  for (let i = 0; i < cells; i++) start[i + 1] += start[i];
  const fill = start.slice(0, cells);
  for (let i = 0; i < body.total; i++) if (cellOf[i] >= 0) body.order[fill[cellOf[i]]++] = i;
  body.lo = lo; body.dim = dim; body.cells = cells;
}

const _cand = new Int32Array(8192), _cd = new Float32Array(8192), _fn = new THREE.Vector3();
let _pmin = new Float32Array(32), _pmax = new Float32Array(32), _phit = new Int32Array(32);
/**
 * Abstand eines Punkts im Raum zur Körperoberfläche in Metern (negativ: innen) und die Richtung nach außen.
 * info.part bekommt das Körperteil ({ label, kind }). null: Der Punkt ist weit vom Körper entfernt.
 *
 * Jedes Körperteil für sich ist annähernd gewölbt: Der Abstand zu ihm ist der größte Abstand zu den Tangentialebenen seiner nächsten
 * Netzpunkte. Der Körper ist die Vereinigung der Teile: Es zählt das Teil mit dem kleinsten Abstand. So stimmt es auch in Beugen
 * wie der Leiste, wo ein Punkt im Oberschenkel zugleich vor dem Becken liegt.
 */
export function bodyDistance(body, p, normal = null, info = null) {
  const { P, N, lo, dim, cell } = body, { start } = body.grid, np = body.parts.length + 1;
  if (_pmin.length < np) { _pmin = new Float32Array(np); _pmax = new Float32Array(np); _phit = new Int32Array(np); }
  for (let q = 0; q < np; q++) { _pmin[q] = Infinity; _pmax[q] = -Infinity; _phit[q] = -1; }
  const cx = Math.floor((p.x - lo[0]) / cell), cy = Math.floor((p.y - lo[1]) / cell), cz = Math.floor((p.z - lo[2]) / cell);
  let n = 0;
  for (let z = Math.max(0, cz - 2); z <= Math.min(dim[2] - 1, cz + 2); z++) for (let y = Math.max(0, cy - 2); y <= Math.min(dim[1] - 1, cy + 2); y++) for (let x = Math.max(0, cx - 2); x <= Math.min(dim[0] - 1, cx + 2); x++) {
    const ci = x + dim[0] * (y + dim[1] * z);
    for (let k = start[ci]; k < start[ci + 1] && n < 8192; k++) {
      const i = body.order[k], d = Math.hypot(P[i * 3] - p.x, P[i * 3 + 1] - p.y, P[i * 3 + 2] - p.z);
      if (d > body.reach) continue;
      const q = body.part[i] >= 0 ? body.part[i] : np - 1;
      _cand[n] = i; _cd[n] = d; n++; if (d < _pmin[q]) _pmin[q] = d;
    }
  }
  if (n) {
    for (let k = 0; k < n; k++) {
      const i = _cand[k], q = body.part[i] >= 0 ? body.part[i] : np - 1;
      if (_cd[k] > _pmin[q] * 1.5 + 0.01) continue;
      const d = (p.x - P[i * 3]) * N[i * 3] + (p.y - P[i * 3 + 1]) * N[i * 3 + 1] + (p.z - P[i * 3 + 2]) * N[i * 3 + 2];
      if (d > _pmax[q]) { _pmax[q] = d; _phit[q] = i; }
    }
    let sd = Infinity, hit = -1, part = -1;
    for (let q = 0; q < np; q++) {
      if (_phit[q] < 0 || _pmax[q] >= sd) continue;
      // Kleidung ist unten offen (Saum von Oberteil und Hose): Ein Punkt unter dem Saum läge nach den Tangentialebenen „innen“.
      // Deshalb gilt „innen“ nur, wenn der Punkt auch in der groben Hülle des Körperteils liegt (mit 3 cm Zugabe).
      if (_pmax[q] < 0.012 && q < np - 1) {
        const hull = body.hullOf[q];
        if (hull) { const d = surface(hull, p); if (d === null || d > 0.03) continue; }
      }
      sd = _pmax[q]; hit = _phit[q]; part = q;
    }
    if (hit < 0) return null;
    if (normal) normal.set(N[hit * 3], N[hit * 3 + 1], N[hit * 3 + 2]);
    if (info) info.part = part < np - 1 ? body.parts[part] : null;
    return sd;
  }
  // Kein Netzpunkt in der Nähe: Entweder weit draußen oder tief im Körper. Das entscheiden die groben Hüllen.
  let deep = null;
  for (const sh of body.shapes) {
    if (sh.kind === 'arm') continue;
    const d = surface(sh, p, _fn);
    if (d !== null && d < -body.reach * 0.5 && (deep === null || d < deep)) { deep = d; if (normal) normal.copy(_fn); if (info) info.part = sh; }
  }
  return deep;
}
