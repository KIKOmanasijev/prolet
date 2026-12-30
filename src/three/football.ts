/** The pitch at „Кирил и Методиј“: the wire cage with its lamps, white lines, goals, the ball that rolls, and the painted keeper for whoever plays alone. */
import * as THREE from 'three';
import { BOARD, boardX, FIELD, GATES, GOAL, MID, R } from '../../shared/football.js';
import { OX, OY } from '../../shared/size.js';
import { drawn } from './assets.js';
import { Shape } from './shape.js';

const HIGH = 4.2, LOW = 1.1;
const lamp = new THREE.MeshStandardMaterial({ color: '#dfe6ea', emissive: '#eaf2ff', emissiveIntensity: 0, roughness: 0.4 });
let pool: THREE.Mesh | undefined, ball: THREE.Mesh | undefined, boards: THREE.Group[] = [], rings: THREE.Mesh[] = []; const lean = [0, 0], RING = { me: '#ffe07a', mate: '#ffffff' }; const axis = new THREE.Vector3(), turn = new THREE.Quaternion();

function wire() {
  // One square of the mesh is 7 cm; the picture holds four by four
  const t = drawn(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = '#9aa39d'; c.lineWidth = 2; for (let i = -64; i <= 64; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, 64); c.moveTo(i + 64, 0); c.lineTo(i, 64); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.3 });
}
function football() {
  const g = new THREE.IcosahedronGeometry(R, 7), p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), mid = new THREE.Vector3(), k = (1 + Math.sqrt(5)) / 2;
  const spots = [[-1, k, 0], [1, k, 0], [-1, -k, 0], [1, -k, 0], [0, -1, k], [0, 1, k], [0, -1, -k], [0, 1, -k], [k, 0, -1], [k, 0, 1], [-k, 0, -1], [-k, 0, 1]].map(([a, b, c]) => new THREE.Vector3(a, b, c).normalize());
  for (let i = 0; i < p.count; i += 3) { mid.set(0, 0, 0); for (let j = 0; j < 3; j++) mid.add(v.fromBufferAttribute(p, i + j)); mid.normalize(); const dark = spots.some((s) => s.dot(mid) > 0.925); for (let j = 0; j < 3; j++) col.set(dark ? [0.02, 0.02, 0.03] : [0.9, 0.9, 0.88], (i + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })); m.castShadow = true; return m;
}
/** Plywood in the shape of a keeper, on a little cart. */
function keeper() {
  const g = new THREE.Group(), pic = drawn(128, 224, (c) => {
    c.clearRect(0, 0, 128, 224); c.lineJoin = c.lineCap = 'round'; const line = (col: string, w: number, p: number[]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
    for (const [grow, on] of [[8, false], [0, true]] as const) {
      const q = (col: string) => (on ? col : '#f4efe0');
      line(q('#22262e'), 20 + grow, [50, 150, 42, 196]); line(q('#22262e'), 20 + grow, [78, 150, 86, 196]); line(q('#e7e0cc'), 14 + grow, [40, 204, 30, 208]); line(q('#e7e0cc'), 14 + grow, [88, 204, 98, 208]);
      line(q('#1d7a4c'), 18 + grow, [44, 82, 18, 58, 12, 30]); line(q('#1d7a4c'), 18 + grow, [84, 82, 110, 58, 116, 30]); line(q('#e0b52e'), 20 + grow, [12, 24, 12, 20]); line(q('#e0b52e'), 20 + grow, [116, 24, 116, 20]);
      line(q('#1d7a4c'), 44 + grow, [64, 92, 64, 136]); line(q('#eab58a'), 32 + grow, [64, 42, 64, 48]);
    }
    line('#2b2230', 9, [50, 32, 60, 26, 78, 31]); c.fillStyle = '#2b2230'; c.fillRect(56, 43, 5, 5); c.fillRect(68, 43, 5, 5); line('#7b2f36', 3, [57, 57, 64, 60, 72, 56]); c.fillStyle = '#fff'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText('1', 64, 126);
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.half * 2, BOARD.high).rotateY(-Math.PI / 2).translate(0, BOARD.high / 2 + 0.05, 0), new THREE.MeshStandardMaterial({ map: pic, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 })); sheet.castShadow = true; g.add(sheet);
  const s = new Shape().tint('#8a6a44'); s.box(-0.16, 0.03, -0.42, 0.16, 0.08, 0.42); s.tint('#2a2c30'); for (const x of [-0.13, 0.13]) for (const z of [-0.36, 0.36]) s.pipe([x, 0.035, z - 0.02], [x, 0.035, z + 0.02], 0.035, 0.035, 10, true); g.add(s.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }))); g.visible = false; return g;
}

/** Builds all of it into this group, which is in the picture already. */
export function stand(into: THREE.Group) {
  const steel = new Shape(), white = new Shape(), net = new Shape(), links = new Shape(), heads = new Shape().tint('#ffffff'), { x0, y0, x1, y1 } = FIELD, out = 0.3, [w, e, n, s] = [x0 - out, x1 + out, y0 - out, y1 + out];
  // Lines: around, across the middle, and the box in front of either goal
  const strip = (ax: number, ay: number, bx: number, by: number, y = 0.022) => { const parts = Math.ceil(Math.max(bx - ax, by - ay) / 3), sx = bx - ax > by - ay; for (let i = 0; i < parts; i++) { const a = i / parts, b = (i + 1) / parts, [p, q, r, t] = sx ? [ax + (bx - ax) * a, ay, ax + (bx - ax) * b, by] : [ax, ay + (by - ay) * a, bx, ay + (by - ay) * b]; white.quad([p, y, t], [r, y, t], [r, y, q], [p, y, q]); } }, l = 0.1, i0 = 0.12;
  white.tint('#e8ece6'); strip(x0 + i0, y0 + i0, x1 - i0, y0 + i0 + l); strip(x0 + i0, y1 - i0 - l, x1 - i0, y1 - i0); strip(x0 + i0, y0 + i0, x0 + i0 + l, y1 - i0); strip(x1 - i0 - l, y0 + i0, x1 - i0, y1 - i0); strip(MID.x - l / 2, y0 + i0, MID.x + l / 2, y1 - i0);
  for (const [a, b] of [[x0 + i0, x0 + 6.6], [x1 - 6.6, x1 - i0]]) { strip(a, MID.y - 6.4, b, MID.y - 6.4 + l); strip(a, MID.y + 6.4 - l, b, MID.y + 6.4); const x = a < MID.x ? b - l : a; strip(x, MID.y - 6.4, x + l, MID.y + 6.4); }
  // The cage: posts, rails, wire; open where the gates and the goals are
  const run = (ax: number, ay: number, bx: number, by: number, from = 0) => {
    const long = Math.hypot(bx - ax, by - ay), parts = Math.max(1, Math.round(long / 3)), at = (k: number): [number, number] => [ax + ((bx - ax) * k) / parts, ay + ((by - ay) * k) / parts]; steel.tint('#6d7672');
    for (let k = 0; k < parts; k++) { const [p, q] = at(k), [r, t] = at(k + 1); for (const y of from ? [from, HIGH] : [0.06, LOW, HIGH]) steel.pipe([p, y, q], [r, y, t], 0.022, 0.022, 6); const u = long / parts / 0.28; links.quad([p, from, q], [r, from, t], [r, HIGH, t], [p, HIGH, q], [0, 0, u, (HIGH - from) / 0.28]); }
    for (let k = 0; k <= parts; k++) { const [p, q] = at(k); if (from && (k === 0 || k === parts)) continue; steel.pipe([p, from, q], [p, HIGH + 0.05, q], 0.035, 0.035, 8, true); }
  };
  const gate = (side: 'w' | 'n') => { const g = GATES.find((q) => q.side === side)!; return side === 'w' ? [g.from + OY, g.to + OY] : [g.from + OX, g.to + OX]; }, [ga, gb] = gate('w'), [na, nb] = gate('n'), top = MID.y - GOAL.half - 0.1, low = MID.y + GOAL.half + 0.1;
  run(w, n, w, ga); run(w, ga, w, gb, 2.4); run(w, gb, w, top); run(w, top, w, low, GOAL.high + 0.15); run(w, low, w, s); run(e, n, e, top); run(e, top, e, low, GOAL.high + 0.15); run(e, low, e, s);
  run(w, n, na, n); run(na, n, nb, n, 2.4); run(nb, n, e, n); run(w, s, e, s);
  // Goals with their nets
  for (const [x, d] of [[x0, -1], [x1, 1]] as const) {
    const a = MID.y - GOAL.half, b = MID.y + GOAL.half, back = x + d * GOAL.deep, h = GOAL.high; steel.tint('#f2f3ee'); steel.pipe([x, 0, a], [x, h, a], 0.05, 0.05, 12, true); steel.pipe([x, 0, b], [x, h, b], 0.05, 0.05, 12, true); steel.pipe([x, h, a - 0.05], [x, h, b + 0.05], 0.05, 0.05, 12, true);
    steel.tint('#b9bfba'); for (const z of [a, b]) { steel.pipe([x, h, z], [back, h - 0.25, z], 0.02, 0.02, 6); steel.pipe([back, h - 0.25, z], [back, 0, z], 0.02, 0.02, 6); } steel.pipe([back, 0.03, a], [back, 0.03, b], 0.02, 0.02, 6);
    const m = 0.5; net.quad([back, 0, a], [back, 0, b], [back, h - 0.25, b], [back, h - 0.25, a], [0, 0, (b - a) / m, (h - 0.25) / m]); net.quad([x, h, a], [x, h, b], [back, h - 0.25, b], [back, h - 0.25, a], [0, 0, (b - a) / m, GOAL.deep / m]); for (const z of [a, b]) net.quad([x, 0, z], [back, 0, z], [back, h - 0.25, z], [x, h, z], [0, 0, GOAL.deep / m, h / m]);
  }
  // Lamps at the corners
  for (const [x, z] of [[w, n], [e, n], [w, s], [e, s]]) { const ix = x < MID.x ? 1 : -1, iz = z < MID.y ? 1 : -1; steel.tint('#8b938f'); steel.pipe([x, 0, z], [x, 7.6, z], 0.07, 0.05, 10, true); heads.beam(x + ix * 0.05, z + iz * 0.55, x + ix * 0.55, z + iz * 0.05, 0.16, 7.3, 7.6); }
  const strings = drawn(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = '#f4f6f0'; c.lineWidth = 2.4; for (let i = 0; i <= 64; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.moveTo(0, i); c.lineTo(64, i); c.stroke(); } }); strings.wrapS = strings.wrapT = THREE.RepeatWrapping;
  into.add(steel.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5 })), white.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false), links.mesh(wire(), false, false), net.mesh(new THREE.MeshStandardMaterial({ map: strings, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 }), false, false));
  // The light of the masts on the turf, laid over it: lamps that really shine there are only the few around me
  const shine = drawn(128, 64, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 64); c.globalCompositeOperation = 'lighter'; for (const [u, v] of [[8, 6], [120, 6], [8, 58], [120, 58], [64, 32]]) { const q = c.createRadialGradient(u, v, 0, u, v, 62); q.addColorStop(0, 'rgba(120,170,130,.5)'); q.addColorStop(1, 'rgba(120,170,130,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 64); } });
  pool = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0, 14, 7).rotateX(-Math.PI / 2).translate(MID.x, 0.03, MID.y), new THREE.MeshBasicMaterial({ map: shine, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); pool.visible = false; into.add(pool, heads.mesh(lamp, false, false));
  ball = football(); ball.position.set(MID.x, R, MID.y); boards = [keeper(), keeper()]; boards[0].rotation.y = Math.PI; into.add(ball, ...boards);
  // Rings on the grass: under me, and under whoever would get my pass
  rings = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.RingGeometry(i ? 0.42 : 0.44, i ? 0.5 : 0.56, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: i ? RING.mate : RING.me, transparent: true, opacity: i ? 0.75 : 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.y = 0.035; m.visible = false; m.renderOrder = 2; into.add(m); return m; }); into.updateMatrixWorld(true);
}
/** Every picture: the ball rolls as far as it moved. */
export function roll(s: { on: boolean; x: number; y: number; z: number; dx: number; dy: number; boards: [number | null, number | null]; rings: { x: number; y: number; me: boolean }[] }, night: number) {
  if (!ball || !pool) return; lamp.emissiveIntensity = 7 * night; pool.visible = night > 0.03; (pool.material as THREE.MeshBasicMaterial).opacity = 0.55 * night; for (const [i, m] of rings.entries()) { const r = s.on ? s.rings.find((q) => q.me === !i) : undefined; m.visible = !!r; if (r) { m.position.set(r.x, 0.035, r.y); m.updateMatrixWorld(true); } }
  if (!s.on) { for (const b of boards) b.visible = false; return; } const d = Math.hypot(s.dx, s.dy); if (d > 1e-5) ball.quaternion.premultiply(turn.setFromAxisAngle(axis.set(s.dy / d, 0, -s.dx / d), d / R));
  ball.position.set(s.x, s.z + R, s.y); ball.updateMatrixWorld(true); for (const i of [0, 1] as const) {
    const b = boards[i], y = s.boards[i], was = b.visible ? b.position.z : y ?? 0; b.visible = y !== null; if (y === null) { lean[i] = 0; continue; }
    // It leans into the way it goes, like somebody who throws themselves
    lean[i] += (Math.max(-0.35, Math.min(0.35, (y - was) * 14)) - lean[i]) * 0.15; b.position.set(boardX(i), 0, y); b.rotation.set(lean[i], i ? 0 : Math.PI, 0, 'YXZ'); if (!i) b.rotation.x = -lean[i]; b.updateMatrixWorld(true);
  }
}
