/** ул. Тодосија Паунов between and beyond the houses: the raised bed between the carriageways, and the street behind the edge of the map. */
import * as THREE from 'three';
import { BED, spot } from '../../shared/paunov.js';
import { OX, OY, W } from '../../shared/world.js';
import { car, soften } from './cars.js';
import { bend } from './land.js';
import { Shape, type V3 } from './shape.js';

const EDGE = W - OX, END = 150;
const P = (s: number, o: number, y = 0): V3 => { const [a, b] = spot(s, o); return [a + OX, y, b + OY]; };
/** Where the line at this offset leaves the map. */
const out = (o: number) => (EDGE - spot(0, o)[0]) / (spot(1, 0)[0] - spot(0, 0)[0]);

/** Cars that stay where they are, all in one batch. */
export function parked(list: { x: number; z: number; turn: number; paint: string }[]) {
  const parts = car(0), one = new Shape(), add = (q: Shape, c?: string) => { const n = one.pos.length / 3; one.pos.push(...q.pos); one.nor.push(...q.nor); one.uv.push(...q.uv); if (c) { const t = new THREE.Color(c); for (let i = 0; i < q.pos.length / 3; i++) one.col.push(t.r, t.g, t.b); } else one.col.push(...q.col); for (const i of q.index) one.index.push(i + n); };
  add(parts.body); add(parts.glass, '#0d1114'); add(parts.black); add(parts.chrome); add(parts.front, '#dfe6ea'); add(parts.back, '#7a0c0c');
  const cars = new THREE.InstancedMesh(soften(one.geometry(), 0.75), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35 }), list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3(1, 1, 1);
  list.forEach((c, i) => { cars.setMatrixAt(i, M.compose(new THREE.Vector3(c.x, 0, c.z), Q.setFromAxisAngle(up, c.turn), size)); cars.setColorAt(i, new THREE.Color(c.paint)); });
  cars.castShadow = cars.receiveShadow = true; cars.computeBoundingSphere(); return cars;
}

export function paunov() {
  const g = new THREE.Group(), ground = new Shape(), hard = new Shape(), steel = new Shape();
  const strip = (o0: number, o1: number, y: number, c: string, end = END) => ground.tint(c).sheet(P(out(o0), o0, y), P(end, o0, y), P(end, o1, y), P(out(o1), o1, y), 3);
  strip(-19, 11, -0.02, '#a39f94'); // pavements, down to the walls
  strip(-11.4, -3.9, 0, '#56544f'); strip(-2.5, 4.3, 0, '#56544f'); // two lanes and a row of parked cars on either side
  for (const o of [-11.4, 4.3]) { const a = P(out(o), o), b = P(END, o); hard.tint('#b9b5aa').beam(a[0], a[2], b[0], b[2], 0.15, -0.02, 0.09, 2); }
  for (let s = out(2); s < 118; s += 6) ground.tint('#cfcdc4').quad(P(s, 1.95, 0.012), P(s + 2.6, 1.95, 0.012), P(s + 2.6, 2.07, 0.012), P(s, 2.07, 0.012));
  for (let o = -1.9; o < 4; o += 0.95) ground.quad(P(123, o, 0.012), P(126, o, 0.012), P(126, o + 0.48, 0.012), P(123, o + 0.48, 0.012));

  /* ---- the bed: stacked concrete with open joints, white pebbles, young conifers ---- */
  const { from, to, mid, half } = BED, wall = (s0: number, o0: number, s1: number, o1: number) => { const a = P(s0, o0), b = P(s1, o1); for (let k = 0; k < 4; k++) hard.tint(['#a8a499', '#b2aea3', '#a29e94', '#bab6ab'][k]).beam(a[0], a[2], b[0], b[2], 0.2 + (k % 2) * 0.03, k * 0.17, k * 0.17 + 0.155, 2); };
  for (const o of [mid - half, mid + half]) wall(from, o, to, o);
  wall(from, mid - half, from, mid + half); wall(to, mid - half, to, mid + half);
  for (let s = from, i = 0; s < to; s += 6, i++) ground.tint(i % 3 ? '#d9d6cc' : '#8b8272').sheet(P(s, mid - half, 0.56), P(Math.min(to, s + 6), mid - half, 0.56), P(Math.min(to, s + 6), mid + half, 0.56), P(s, mid + half, 0.56), 2);
  const conifer = new Shape();
  [6, 8, 9.6, 15, 18, 29, 33, 37, 52, 55, 64, 68, 78, 82, 91, 101, 110, 118].forEach((s, i) => { const [x, , z] = P(s, mid), h = 1.1 + ((i * 7) % 5) * 0.28, r = h * 0.27; conifer.tint(i % 6 === 4 ? '#a08a2c' : ['#2f4a22', '#3a5a2a', '#35522c'][i % 3]).lathe(x, 0.54, z, [[r * 0.5, 0], [r * 0.95, h * 0.12], [r, h * 0.28], [r * 0.8, h * 0.52], [r * 0.45, h * 0.8], [0, h]], 10); });

  /* ---- lamps with two heads in the bed, wooden poles with wires along the shops ---- */
  for (const s of [5, 31, 57, 83, 109]) { const b = P(s, mid), h = 8; steel.tint('#7f92a6').pipe([b[0], 0.5, b[2]], [b[0], h, b[2]], 0.09, 0.05, 8); for (const d of [-1, 1]) { const e = P(s, mid + d * 1.6, h + 0.25), f = P(s, mid + d * 0.9, h + 0.12); steel.pipe([b[0], h - 0.15, b[2]], f, 0.035, 0.035, 5); steel.tint('#8f969c').pipe(f, e, 0.1, 0.13, 6, true); steel.tint('#7f92a6'); } }
  const poles = [14, 45, 78, 108].map((s) => P(s, 6.6)); poles.forEach(([x, , z], i) => { steel.tint(i % 2 ? '#5f4f40' : '#b8b4aa').pipe([x, 0, z], [x, 7.6, z], 0.14, 0.09, 7); if (!i) return; const [u, , w] = poles[i - 1]; steel.tint('#24262a'); for (const d of [0, 0.35]) for (let k = 0; k < 6; k++) { const Q = (t: number): V3 => [u + (x - u) * t, 7.3 - d - Math.sin(Math.PI * t) * 0.8, w + (z - w) * t]; steel.pipe(Q(k / 6), Q((k + 1) / 6), 0.012, 0.012, 3); } });

  /* ---- the cars that are always parked there ---- */
  const rows: [number, number][] = [...[17, 22.3, 27.5, 33, 38.6, 44, 49.6, 55, 60.5, 66].map((s): [number, number] => [s, 3.1]), ...[34, 39.5, 45, 51, 62].map((s): [number, number] => [s, -10.2])];
  const north = Math.atan2(0.685, 0.7285), paint = ['#b9bcc0', '#a7191b', '#23364f', '#e6e5e0', '#4a7d92', '#1c1d20', '#9aa0a6', '#d3a21c', '#2d4a3a'];
  const cars = parked(rows.map(([s, o], i) => { const [x, , z] = P(s, o); return { x, z, turn: o > 0 ? north : north + Math.PI, paint: paint[(i * 4 + (i >> 2)) % paint.length] }; }));

  const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  bend(ground, 4); bend(hard);
  g.add(ground.mesh(flat, false), hard.mesh(flat), conifer.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })), steel.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 })), cars);
  return g;
}
