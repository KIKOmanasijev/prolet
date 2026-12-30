/** Premium Gym, outside and inside. Everything is made in the gym's own metres (shared/gym.ts), y above the ground it stands on, and turned at the end. */
import * as THREE from 'three';
import { BASE, CEILING, COLUMNS, COUNTER, DEEP, FOOT, floorAt, FRONT, GATE, HEAD, HIGH, LOW, MACHINES, MID, out, RACK, SCREEN, spotOf, STEPS, TABLES, TILT, TOWER, type Machine } from '../../shared/gym.js';
import { heightAt } from '../../shared/heights.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { Side } from './facade.js';
import { busy, hands } from './gym-moves.js';
import { Shape, type V3 } from './shape.js';
import { Kit, picture } from './south.js';

const LIME = '#7ed321', INK = '#17181a', STEEL = '#c3c7ca', SILVER = '#dfe3e6', DARK = '#3a3c3f', CONCRETE = '#a3a19b';
const C = Math.cos(TILT), S = Math.sin(TILT);
/** What has only this house: panes one sees through from inside only, and lamps that are always on. */
const own = { pane: new THREE.MeshStandardMaterial({ color: '#2f6a58', roughness: 0.07, metalness: 0.65, envMapIntensity: 1.5 }), lamp: new THREE.MeshBasicMaterial({ vertexColors: true }), mirror: new THREE.MeshStandardMaterial({ color: '#dfe6e8', roughness: 0.03, metalness: 1, envMapIntensity: 1.1 }) };

class Parts extends Kit {
  pane = new Shape(); lamp = new Shape(); glassy = new Shape();
  get every() { return [...this.all, this.pane, this.lamp, this.glassy]; }
  /** Everything `make` adds is turned to look `a` radians from the depth of the house and put at u, v. */
  at(u: number, v: number, y: number, a: number, make: () => void) {
    const l = this.every, from = l.map((q) => q.pos.length), s = Math.sin(a), c = Math.cos(a); make();
    l.forEach((q, i) => { for (let k = from[i]; k < q.pos.length; k += 3) { const x = q.pos[k], z = q.pos[k + 2], p = q.nor[k], r = q.nor[k + 2]; q.pos[k] = u + x * c + z * s; q.pos[k + 1] += y; q.pos[k + 2] = v - x * s + z * c; q.nor[k] = p * c + r * s; q.nor[k + 2] = r * c - p * s; } });
  }
  group(mats: Record<string, THREE.Material>, cast: boolean) {
    const g = new THREE.Group();
    for (const q of this.every) for (let k = 0; k < q.pos.length; k += 3) { const u = q.pos[k], v = q.pos[k + 2], [x, y] = out(u, v), n = q.nor[k], m = q.nor[k + 2]; q.pos[k] = x + OX; q.pos[k + 2] = y + OY; q.pos[k + 1] += BASE - heightAt(x + OX, y + OY); q.nor[k] = n * C - m * S; q.nor[k + 2] = n * S + m * C; }
    for (const [name, q] of Object.entries({ hard: this.hard, shine: this.shine, mirror: this.mirror, glow: this.glow, names: this.names, leaf: this.leaf, clear: this.clear })) if (!q.empty) { const o = q.mesh(mats[name], cast && name !== 'clear' && name !== 'names'); if (name === 'clear') o.renderOrder = 2; g.add(o); }
    if (!this.pane.empty) g.add(this.pane.mesh(own.pane, cast)); if (!this.lamp.empty) g.add(this.lamp.mesh(own.lamp, false, false)); if (!this.glassy.empty) g.add(this.glassy.mesh(own.mirror, false));
    return g;
  }
}
/** The front from the eastern end round both corners to the staircase, k metres further out. */
function chain(k: number, end = TOWER[1] as number): Pt[] {
  const r = 3.2 + k, n = 8, q = (cx: number, from: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + (i / n) * (Math.PI / 2); return [cx + r * Math.cos(a), 3.2 - r * Math.sin(a)]; });
  return [[FRONT + k, MID], ...q(FRONT - 3.2, 0), ...q(3.2, Math.PI / 2), [-k, end]];
}
const along = (p: Pt[], fn: (s: Side, i: number) => void) => { for (let i = 1; i < p.length; i++) fn(new Side(p[i - 1], p[i]), i); };
const ring = (q: Shape, a: Pt[], b: Pt[], y: number) => { for (let i = 1; i < a.length; i++) q.quad([a[i - 1][0], y, a[i - 1][1]], [a[i][0], y, a[i][1]], [b[i][0], y, b[i][1]], [b[i - 1][0], y, b[i - 1][1]]); };
const lid = (q: Shape, p: Pt[], y: number) => { const v = p.map(([x, z]) => new THREE.Vector2(x, z)); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = t.map((i): V3 => [p[i][0], y, p[i][1]]), up = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) < 0; if (up) q.tri(a, b, c); else q.tri(a, c, b); } };
/** A wall with openings: from, to, bottom, top. */
function pierced(q: Shape, w: Side, s0: number, s1: number, y0: number, y1: number, holes: [number, number, number, number][], o = 0) { let s = s0; for (const [a, b, c, d] of holes) { w.rect(q, s, y0, a, y1, o); w.rect(q, a, y0, b, c, o); w.rect(q, a, d, b, y1, o); s = b; } w.rect(q, s, y0, s1, y1, o); }
/** The small windows high up in the hall at the back. */
const PEEPS = (l: number) => { const n = Math.round(l / 3); return Array.from({ length: n }, (_, i): [number, number, number, number] => { const m = ((i + 0.5) * l) / n; return [m - 0.8, m + 0.8, 6.2, 7]; }); };
const HALL = () => ({ west: new Side([0, TOWER[3]], [0, DEEP]), south: new Side([0, DEEP], [FRONT, DEEP]), east: new Side([FRONT, DEEP], [FRONT, MID]) });

/* ---------- from the street ---------- */
function outside(k: Parts) {
  const skin = chain(0), fat = chain(0.5), glass = chain(0.12);
  // The shops at street level are closed: a grill in the middle, a pharmacy at the western corner
  along(chain(-0.35), (w) => { const n = Math.max(1, Math.round(w.l / 2.6)); w.rect(k.hard.tint('#8f9396'), 0, -0.6, w.l, 0.18, 0.02); for (let i = 0; i < n; i++) { const a = (w.l * i) / n, b = (w.l * (i + 1)) / n; w.rect(k.mirror.tint('#33424a'), a, 0.18, b, 2.75, 0); w.rect(k.hard.tint('#d9dcde'), a, 2.75, b, 3.5, 0.02); if (w.l > 2) { w.box(k.shine.tint('#e6e8ea'), a - 0.06, 0, a + 0.06, 2.8, -0.02, 0.08); w.box(k.shine, a, 2.7, b, 2.8, -0.02, 0.06); w.box(k.shine, a, 0.1, b, 0.2, -0.02, 0.06); if (i % 3 === 1) w.box(k.shine, (a + b) / 2 - 0.04, 0.1, (a + b) / 2 + 0.04, 2.75, -0.02, 0.07); } } });
  k.shine.tint('#d5d9dc'); for (const u of [3.6, 6.6, 9.55, 12.5, 15.5]) k.shine.pipe([u, -0.4, 0.05], [u, 3.45, 0.05], 0.2, 0.2, 14);
  const front = new Side([FRONT - 3.2, 0], [3.2, 0]), f = front.l;
  front.box(k.hard.tint('#1b1b1d'), f / 2 - 2.4, 2.72, f / 2 + 2.4, 3.42, -0.3, 0.3); front.rect(k.names, f / 2 - 2.35, 2.75, f / 2 + 2.35, 3.39, 0.31, picture('grill')); front.box(k.shine.tint('#1c7a3f'), f - 3.3, 2.75, f - 0.1, 3.4, -0.3, 0.3); front.rect(k.names, f - 3.25, 2.78, f - 0.15, 3.37, 0.31, picture('pharmacy'));
  // Silver bands with ribs, and the green glass between them
  for (const y of [3.45, 6.65, 9.85]) {
    along(fat, (w) => { w.rect(k.shine.tint(SILVER), 0, y, w.l, y + 1.15); k.shine.tint('#b9bec2'); const n = Math.max(1, Math.round(w.l / 0.6)); for (let i = 0; i < n; i++) w.rect(k.shine, (w.l * i) / n, y + 0.05, (w.l * i) / n + 0.035, y + 1.1, 0.012); });
    k.shine.tint(SILVER); ring(k.shine, fat, chain(-0.02), y + 1.15); ring(k.shine, fat, skin, y);
  }
  along(glass, (w) => { w.rect(k.pane, 0, 4.6, w.l, 6.65); w.rect(k.pane, 0, 7.8, w.l, 9.85); const n = Math.max(1, Math.round(w.l / 1.5)); for (const y of [4.6, 7.8]) for (let i = 0; i < n; i++) w.box(k.shine.tint('#9aa2a6'), (w.l * i) / n, y, (w.l * i) / n + 0.05, y + 2.05, 0, 0.05, 'fs'); });
  const roof: Pt[] = [...fat, [-0.5, MID], [FRONT + 0.5, MID]]; lid(k.hard.tint('#8f9295'), roof, 11); lid(k.hard, [...chain(0.3, MID)], 7.79);
  const back = new Side([0, MID], [FRONT, MID]), west = new Side([0, TOWER[1]], [0, MID]); back.rect(k.shine.tint('#cfd3d6'), 0, 7.6, back.l, 11); west.rect(k.shine, 0, 0, west.l, 11);
  // The gable of glass on top, dark flat canopies on both sides of it
  { const a = f * 0.2, b = f * 0.8, top: [number, number][] = [[a, 11], [b, 11], [b, 12.2], [(a + b) / 2, 14.2], [a, 12.2]], F = top.map(([s, y]) => front.p(s, y, -0.7)), B = top.map(([s, y]) => front.p(s, y, -11));
    k.mirror.tint('#3f8068').tri(F[0], F[1], F[2]); k.mirror.tri(F[0], F[2], F[3]); k.mirror.tri(F[0], F[3], F[4]); k.shine.tint('#c4c9cc'); for (const [i, j] of [[1, 2], [2, 3], [3, 4], [4, 0]]) k.shine.quad(F[i], B[i], B[j], F[j]); k.shine.tri(B[1], B[0], B[2]); k.shine.tri(B[0], B[3], B[2]); k.shine.tri(B[0], B[4], B[3]);
    k.shine.tint('#e6e9eb'); for (const [i, j] of [[4, 3], [3, 2], [0, 4], [1, 2], [0, 1]]) k.shine.pipe(F[i], F[j], 0.11, 0.11, 5); for (const s of [0.35, 0.5, 0.65]) k.shine.pipe(front.p(f * s, 11, -0.65), front.p(f * s, 12.2 + (s === 0.5 ? 2 : 1), -0.65), 0.05, 0.05, 4);
    for (const [x0, x1] of [[0.6, 4.9], [FRONT - 4.9, FRONT - 0.6]]) { k.hard.tint('#3b3e42').box(x0, 13, 1.4, x1, 13.2, 9.5); for (const x of [x0 + 0.2, x1 - 0.2]) for (const z of [1.6, 5.4, 9.3]) k.shine.tint('#54585c').pipe([x, 11, z], [x, 13, z], 0.05, 0.05, 5); } }
  // Its sign over the middle of the windows
  front.box(k.shine.tint('#121214'), f / 2 - 1.75, 4.5, f / 2 + 1.75, 7.95, 0.1, 0.6); front.rect(k.names, f / 2 - 1.65, 4.6, f / 2 + 1.65, 7.85, 0.61, picture('gym'));
  for (let i = 0; i < 4; i++) { const [x, , z] = front.p(1 + (i * (f - 2)) / 3, 0, 4.4); k.shine.tint('#e9e9e6').pipe([x, 0, z], [x, 2.5, z], 0.03, 0.03, 5); for (let j = 0; j < 8; j++) { const p = (q: number): V3 => [x + Math.sin((q * Math.PI) / 4) * 1.6, 2.15, z + Math.cos((q * Math.PI) / 4) * 1.6]; k.hard.tint(['#2f5fae', '#f0efea', '#c8322f', '#f0efea'][j % 4]).tri(p(j), p(j + 1), [x, 2.75, z]); } }

  /* The hall behind it, under a long red roof */
  const { west: w, south: s, east: e } = HALL(); k.hard.tint('#d6d3cb');
  pierced(k.hard, w, 0, w.l, -4, 7.9, []); pierced(k.hard, s, 0, s.l, -5, 7.9, PEEPS(s.l)); pierced(k.hard, e, 0, e.l, -4, 7.9, PEEPS(e.l)); for (const q of [s, e]) for (const [a, b, c, d] of PEEPS(q.l)) { q.rect(k.pane, a, c, b, d, -0.08); q.box(k.shine.tint('#eceeef'), a - 0.05, c - 0.07, b + 0.05, c, -0.1, 0.06); }
  new Side([0, MID], [0, TOWER[3]]).rect(k.hard.tint('#d6d3cb'), 0, 6, TOWER[3] - MID, 7.9);
  { const y0 = 7.85, y1 = 9.6, m = FRONT / 2, o = 0.45; k.hard.tint('#9a4030'); k.hard.quad([-o, y0, MID], [-o, y0, DEEP + o], [m, y1, DEEP + o], [m, y1, MID]); k.hard.quad([FRONT + o, y0, DEEP + o], [FRONT + o, y0, MID], [m, y1, MID], [m, y1, DEEP + o]); k.hard.tint('#d6d3cb').tri([0, 7.9, DEEP], [FRONT, 7.9, DEEP], [m, y1 - 0.05, DEEP]); k.hard.tint('#863526'); for (let v = MID + 0.5; v < DEEP + o; v += 0.55) for (const [a, b] of [[-o, m], [FRONT + o, m]]) k.hard.pipe([a, y0 + 0.02, v], [b, y1 + 0.02, v], 0.035, 0.035, 4); }

  /* The staircase: dark panels, a strip of green light around the open door */
  const [u0, v0, u1, v1] = TOWER, top = 6.5, door = new Side([u1, v0], [u0, v0]), side = new Side([u0, v0], [u0, v1]), rear = new Side([u0, v1], [u1, v1]); k.shine.tint('#2b2d30');
  pierced(k.shine, door, 0, door.l, -0.5, top, [[0.25, door.l - 0.45, 0, 2.5]]); side.rect(k.shine, 0, -1.5, side.l, top); rear.rect(k.shine, 0, -1.5, rear.l, top); k.hard.tint('#54575b').box(u0 - 0.12, top, v0 - 0.12, u1, top + 0.16, v1 + 0.12);
  for (let q = 1.2; q < side.l; q += 1.2) side.rect(k.shine.tint('#1d1f21'), q, -0.5, q + 0.04, top, 0.012);
  door.box(k.lamp.tint(LIME), 0.17, 0, 0.25, 2.58, 0, 0.04); door.box(k.lamp, door.l - 0.45, 0, door.l - 0.37, 2.58, 0, 0.04); door.box(k.lamp, 0.17, 2.5, door.l - 0.37, 2.58, 0, 0.04); door.rect(k.names, 0.25, 2.85, door.l - 0.25, 4.7, 0.03, picture('gym'));
  k.hard.tint('#4a4c4e').box(u0 + 0.4, -0.3, v0 - 1, u1 - 0.2, 0.025, v0, 1, 'unew');
}

/* ---------- the rooms ---------- */
function inside(k: Parts) {
  const { hard, shine, lamp, names, glassy } = k, box = (q: Shape, c: string, ...b: [number, number, number, number, number, number]) => { q.tint(c).box(...b); };
  /* floors: black rubber in tiles of a metre, light and dark grey ones in a part of the lower hall, stone where the coffee is */
  const tile = (u0: number, v0: number, u1: number, v1: number, y: number, c: (i: number, j: number) => string, d = 1) => { for (let i = 0; u0 + i * d < u1 - 0.01; i++) for (let j = 0; v0 + j * d < v1 - 0.01; j++) { const a = u0 + i * d, b = v0 + j * d, p = Math.min(u1, a + d), q = Math.min(v1, b + d); hard.tint(c(i, j)).quad([a, y, q], [p, y, q], [p, y, b], [a, y, b]); } };
  const rubber = (i: number, j: number) => ['#242527', '#28292b', '#222325', '#262729'][(i * 7 + j * 3) % 4];
  lid(hard.tint('#242527'), [...chain(0.1, MID)], HIGH - 0.012); tile(3.2, 0.1, FRONT - 3.2, MID, HIGH, rubber); tile(0, 3.4, 3.2, MID, HIGH, rubber); tile(FRONT - 3.2, 3.4, FRONT, MID, HIGH, rubber);
  tile(7.4, MID, 13.4, 20, LOW, (i, j) => ((i + j) % 2 ? '#8d9092' : '#4b4e51')); tile(7.4, 20, 13.4, DEEP, LOW, rubber); tile(13.4, MID, FRONT, DEEP, LOW, rubber); tile(0, MID, 7.4, DEEP, LOW, (i, j) => ['#8b8984', '#928f8a', '#868480'][(i * 5 + j * 3) % 3], 0.8); box(hard, LIME, COUNTER[0], LOW, COUNTER[1] - 0.75, COUNTER[2], LOW + 0.006, COUNTER[1]);
  /* the edge between them, with its rail and black steps */
  const [s0, s1v, s1, s2] = STEPS; for (const [a, b] of [[0, s0], [s1, FRONT]]) { box(hard, '#2c2d2f', a, LOW, MID - 0.05, b, HIGH, MID + 0.05); box(hard, '#a9d3cd', a, HIGH, MID - 0.16, b, HIGH + 0.012, MID + 0.06); shine.tint(STEEL); for (const y of [0.25, 0.45, 0.65, 0.85]) shine.pipe([a + 0.1, HIGH + y, MID], [b - 0.1, HIGH + y, MID], 0.012, 0.012, 6); shine.pipe([a + 0.1, HIGH + 1.02, MID], [b - 0.1, HIGH + 1.02, MID], 0.026, 0.026, 8); const n = Math.round((b - a) / 1.4); for (let i = 0; i <= n; i++) { const u = a + 0.1 + ((b - a - 0.2) * i) / n; shine.pipe([u, HIGH, MID], [u, HIGH + 1.02, MID], 0.022, 0.022, 7); } }
  for (let i = 0; i < 6; i++) { const y = HIGH - ((i + 1) * (HIGH - LOW)) / 6 + 0.09, v = s1v + ((s2 - s1v) * i) / 6; box(hard, '#1a1b1c', s0, LOW, v, s1, y, v + (s2 - s1v) / 6); box(shine, '#6d7073', s0, y, v + 0.24, s1, y + 0.006, v + 0.27); }
  for (const u of [s0 - 0.04, s1 + 0.04]) { shine.tint(STEEL); for (const y of [0.35, 0.65, 0.95]) shine.pipe([u, HIGH + y, s1v], [u, LOW + y, s2], y > 0.9 ? 0.026 : 0.012, y > 0.9 ? 0.026 : 0.012, 7); shine.pipe([u, LOW, s2], [u, LOW + 0.95, s2], 0.024, 0.024, 7); box(hard, '#1a1b1c', u - 0.04, LOW, s1v, u + 0.04, LOW + 0.3, s2); }

  /* walls: a low sill and frames before the glass upstairs, plain dark walls below */
  const inner = [...chain(-0.28)].reverse(); along(inner, (w) => { hard.tint('#e4e2dc'); w.rect(hard, 0, 6.65, w.l, CEILING); w.rect(hard.tint(DARK), 0, HIGH, w.l, HIGH + 0.12); w.box(shine.tint('#e9ebec'), 0, HIGH + 0.1, w.l, HIGH + 0.17, -0.1, 0.04); w.box(shine, 0, 6.58, w.l, 6.66, -0.1, 0.03); const n = Math.max(1, Math.round(w.l / 1.5)); for (let i = 0; i < n; i++) w.box(shine, (w.l * i) / n - 0.03, HIGH + 0.12, (w.l * i) / n + 0.03, 6.62, -0.08, 0.03); });
  const wall = (a: Pt, b: Pt, y0: number, c: string, holes: [number, number, number, number][] = []) => { const w = new Side(a, b); pierced(hard.tint(c), w, 0, w.l, y0, CEILING, holes); return w; };
  const logo = wall([0.3, MID], [0.3, TOWER[1]], HIGH, DARK); wall([0.3, GATE[0]], [0.3, MID], LOW, '#4c4e51'); wall([0.3, GATE[1]], [0.3, GATE[0]], LOW + 2.4, '#4c4e51'); wall([0.3, DEEP - 0.3], [0.3, GATE[1]], LOW, '#4c4e51');
  const S_ = wall([FRONT - 0.3, DEEP - 0.3], [0.3, DEEP - 0.3], LOW, DARK, PEEPS(FRONT - 0.6)), E_ = wall([FRONT - 0.3, MID], [FRONT - 0.3, DEEP - 0.3], LOW, DARK, PEEPS(DEEP - MID - 0.3)); for (const w of [S_, E_]) for (const [a, b, c, d] of PEEPS(w.l)) { w.box(shine.tint('#e9ebec'), a, c - 0.05, b, c, -0.25, 0.03); w.box(shine, a, d, b, d + 0.05, -0.25, 0.03); w.box(shine, (a + b) / 2 - 0.025, c, (a + b) / 2 + 0.025, d, -0.2, 0); }
  // Black panel with the glowing sign beside the steps, a tall mirror in a white frame, more mirrors behind the dumbbells
  logo.box(shine.tint('#0f1011'), 0.3, HIGH + 0.15, 3.3, CEILING - 0.1, 0, 0.06); logo.rect(names, 0.45, HIGH + 0.2, 3.15, HIGH + 2.9, 0.07, picture('gym')); lamp.tint(LIME); logo.box(lamp, 0.3, HIGH + 0.12, 3.3, HIGH + 0.15, 0, 0.09);
  const glass = (w: Side, a: number, b: number, y0: number, y1: number, frame = '#eceded') => { w.box(shine.tint(frame), a - 0.05, y0 - 0.05, b + 0.05, y1 + 0.05, 0, 0.03); w.rect(glassy, a, y0, b, y1, 0.035); };
  glass(logo, 3.42, 4.1, HIGH + 0.2, HIGH + 2.4); for (let u = RACK[0]; u < RACK[2] - 0.2; u += 1.9) glass(S_, FRONT - 0.3 - u - 1.84, FRONT - 0.3 - u, LOW + 0.35, LOW + 2.55, '#2a2b2d'); glass(E_, 0.5, 2.1, LOW + 0.3, LOW + 2.4, '#2a2b2d');

  /* ceiling: bare beams with green strips, white louvres, tubes of light, a black duct along the middle */
  hard.tint('#e9e7e1'); const front = chain(0).slice(1, -1); // round like the house
  for (let i = 1; i < front.length; i++) { const [p, q] = [front[i - 1], front[i]]; hard.quad([q[0], CEILING, q[1]], [p[0], CEILING, p[1]], [FRONT / 2, CEILING, 3.2], [FRONT / 2, CEILING, 3.2]); }
  hard.quad([-0.2, CEILING, 3.2], [FRONT + 0.2, CEILING, 3.2], [FRONT + 0.2, CEILING, DEEP], [-0.2, CEILING, DEEP]);
  for (const u of [2.6, 5.6, 9.1, 12.6, 16.1]) { box(hard, CONCRETE, u - 0.2, CEILING - 0.32, 0.5, u + 0.2, CEILING, DEEP - 0.3); for (const e of [-0.21, 0.2]) box(lamp, LIME, u + e, CEILING - 0.3, 0.6, u + e + 0.01, CEILING - 0.24, DEEP - 0.4); }
  box(hard, CONCRETE, 0.3, CEILING - 0.55, MID - 0.25, FRONT - 0.3, CEILING, MID + 0.25); box(lamp, LIME, 0.3, CEILING - 0.5, MID + 0.25, FRONT - 0.3, CEILING - 0.42, MID + 0.262); box(lamp, LIME, 0.3, CEILING - 0.5, MID - 0.262, FRONT - 0.3, CEILING - 0.42, MID - 0.25);
  hard.tint('#1b1c1e').pipe([0.4, CEILING - 0.36, MID + 0.62], [FRONT - 0.4, CEILING - 0.36, MID + 0.62], 0.27, 0.27, 16); for (let u = 1.4; u < FRONT; u += 1.5) { hard.tint('#2b2d2f').pipe([u - 0.04, CEILING - 0.36, MID + 0.62], [u + 0.04, CEILING - 0.36, MID + 0.62], 0.29, 0.29, 16); if (Math.round(u) % 3 === 0) box(shine, '#8f9396', u + 0.5, CEILING - 0.66, MID + 0.5, u + 0.9, CEILING - 0.61, MID + 0.74); }
  for (const u of [4.1, 7.35, 10.85, 14.35, 17.4]) for (const v of [2.2, 5, 8, 11, 13.2, 17.4, 20, 22.8]) { if ((Math.round(u) + Math.round(v)) % 3 === 0) { box(lamp, '#ffffff', u - 0.75, CEILING - 0.07, v - 0.05, u + 0.75, CEILING - 0.03, v + 0.05); continue; } box(shine, '#f1f1ef', u - 0.33, CEILING - 0.06, v - 0.33, u + 0.33, CEILING, v + 0.33); box(lamp, '#fdfcf6', u - 0.29, CEILING - 0.066, v - 0.29, u + 0.29, CEILING - 0.06, v + 0.29); shine.tint('#c9ccce'); for (let i = -2; i <= 2; i++) shine.box(u - 0.29, CEILING - 0.08, v + i * 0.11 - 0.006, u + 0.29, CEILING - 0.064, v + i * 0.11 + 0.006); }
  for (const u of [4.2, 14.5]) { box(shine, '#0c0d0e', u - 0.55, CEILING - 1.25, MID - 0.42, u + 0.55, CEILING - 0.6, MID - 0.36); box(lamp, '#2c5f7a', u - 0.52, CEILING - 1.22, MID - 0.425, u + 0.52, CEILING - 0.63, MID - 0.42); shine.tint('#26282a').pipe([u, CEILING - 0.6, MID - 0.38], [u, CEILING - 0.3, MID - 0.38], 0.02, 0.02, 5); }
  for (const [u, v] of COLUMNS) { box(hard, '#6fbf2a', u - 0.24, HIGH, v - 0.24, u + 0.24, CEILING - 0.3, v + 0.24); k.hard.tint(LIME).lathe(u, CEILING - 0.42, v, [[0, 0], [1.05, 0], [1.05, 0.1], [0, 0.1]], 28); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; lamp.tint('#fff6dc').lathe(u + Math.sin(a) * 0.72, CEILING - 0.43, v + Math.cos(a) * 0.72, [[0.07, 0], [0, 0.005]], 10); } }

  /* reception and bar: green slats on black, a green portal around it, tubs on the shelf, a red fridge */
  const [c0, d0, c1, d1] = COUNTER; box(hard, INK, c0, LOW, d0 + 0.04, c1, LOW + 1.05, d1); box(hard, INK, c0 + 0.04, LOW, d1, c0 + 0.5, LOW + 1.05, DEEP - 0.3); for (let u = c0 + 0.03; u < c1; u += 0.12) box(hard, LIME, u, LOW + 0.06, d0, u + 0.05, LOW + 1.02, d0 + 0.04); for (let v = d0 + 0.05; v < DEEP - 0.35; v += 0.12) box(hard, LIME, c0, LOW + 0.06, v, c0 + 0.04, LOW + 1.02, v + 0.05);
  box(shine, '#8d9092', c0 - 0.06, LOW + 1.05, d0 - 0.08, c1 + 0.04, LOW + 1.11, d1 + 0.06); box(shine, '#8d9092', c0 - 0.06, LOW + 1.05, d1, c0 + 0.56, LOW + 1.11, DEEP - 0.3);
  for (const u of [c0 - 0.06, c1 - 0.08]) box(hard, '#6fbf2a', u, LOW + 1.11, d0 + 0.1, u + 0.14, LOW + 2.75, d0 + 0.4); box(hard, '#6fbf2a', c0 - 0.06, LOW + 2.6, d0 + 0.1, c1 + 0.06, LOW + 2.82, d0 + 0.4); box(lamp, '#fff6dc', c0 + 0.2, LOW + 2.585, d0 + 0.2, c1 - 0.2, LOW + 2.6, d0 + 0.3);
  for (const y of [1.25, 1.75, 2.25]) { box(hard, '#1f2022', c0 + 0.6, LOW + y, DEEP - 0.62, c1 - 1, LOW + y + 0.04, DEEP - 0.31); for (let i = 0; i < 11; i++) { const u = c0 + 0.8 + i * 0.23, t = ['#e8e6e0', '#1c1d1f', '#c8322f', '#f0b82a', '#2f5fae'][(i * 3 + Math.round(y * 4)) % 5]; shine.tint(t).pipe([u, LOW + y + 0.04, DEEP - 0.46], [u, LOW + y + 0.27, DEEP - 0.46], 0.085, 0.085, 12); shine.tint('#101112').pipe([u, LOW + y + 0.27, DEEP - 0.46], [u, LOW + y + 0.31, DEEP - 0.46], 0.088, 0.088, 12, true); } }
  box(shine, '#c3161c', c1 - 0.85, LOW, DEEP - 0.95, c1 - 0.15, LOW + 1.95, DEEP - 0.32); box(lamp, '#dfe9ee', c1 - 0.79, LOW + 0.25, DEEP - 0.955, c1 - 0.21, LOW + 1.6, DEEP - 0.95); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) shine.tint(['#c3161c', '#2a2b2d', '#f08a24', '#3f8f4e'][(i + j) % 4]).pipe([c1 - 0.74 + i * 0.095, LOW + 0.3 + j * 0.33, DEEP - 0.99], [c1 - 0.74 + i * 0.095, LOW + 0.52 + j * 0.33, DEEP - 0.99], 0.032, 0.032, 8);
  box(shine, '#26282a', c0 + 0.05, LOW + 1.11, 23.4, c0 + 0.45, LOW + 1.55, 24); box(shine, STEEL, c0 + 0.02, LOW + 1.2, 23.45, c0 + 0.05, LOW + 1.4, 23.95); box(shine, '#0f1011', 5.6, LOW + 1.18, d0 + 0.24, 6.1, LOW + 1.5, d0 + 0.27); box(shine, '#0f1011', 5.8, LOW + 1.11, d0 + 0.2, 5.9, LOW + 1.2, d0 + 0.32);
  // The turnstile, the green sign over the door, and the doors to the changing rooms
  for (const v of [19.4, 21.35]) { box(shine, STEEL, 1.5, LOW, v, 1.9, LOW + 0.98, v + 0.25); box(shine, INK, 1.48, LOW + 0.98, v - 0.02, 1.92, LOW + 1.02, v + 0.27); } shine.tint(STEEL).pipe([1.7, LOW + 0.8, 19.65], [1.55, LOW + 0.8, 20.1], 0.02, 0.02, 7);
  { const w = new Side([0.3, GATE[1]], [0.3, GATE[0]]); w.box(hard.tint(INK), 0.35, LOW + 2.45, 1.65, LOW + 2.95, 0, 0.05); w.rect(names, 0.4, LOW + 2.48, 1.6, LOW + 2.92, 0.055, picture('exit')); for (const s of [0, w.l - 0.07]) w.box(hard.tint('#6fbf2a'), s, LOW, s + 0.07, LOW + 2.4, -0.3, 0.02); w.box(hard, 0, LOW + 2.33, w.l, LOW + 2.4, -0.3, 0.02); }
  for (const [u, c, key] of [[0.45, '#141517', 'man'], [1.4, '#6fbf2a', 'woman']] as const) { const w = new Side([u + 0.85, DEEP - 0.3], [u, DEEP - 0.3]); w.box(shine.tint('#d9dbdc'), -0.05, LOW, 0.9, LOW + 2.15, 0, 0.03); w.box(hard.tint(c), 0.01, LOW, 0.84, LOW + 2.08, 0.02, 0.06); w.rect(names, 0.15, LOW + 1.45, 0.7, LOW + 1.7, 0.065, picture(key)); shine.tint(STEEL); w.box(shine, 0.1, LOW + 1, 0.22, LOW + 1.03, 0.06, 0.1); }
  // Tall green slats between the bar and the weights
  for (let v = SCREEN[1]; v < SCREEN[3]; v += 0.16) box(hard, '#74c62c', SCREEN[0], LOW, v, SCREEN[2], LOW + 2.85, v + 0.06); box(hard, INK, SCREEN[0] - 0.02, LOW, SCREEN[1], SCREEN[2] + 0.02, LOW + 0.08, SCREEN[3]); box(hard, INK, SCREEN[0] - 0.02, LOW + 2.85, SCREEN[1], SCREEN[2] + 0.02, LOW + 2.93, SCREEN[3]);
  const shell = (u: number, v: number, a: number, c: string, h = 0.45) => k.at(u, v, LOW, a, () => { hard.tint(c).box(-0.22, h, -0.2, 0.22, h + 0.03, 0.22); hard.quad([0.22, h, -0.2], [-0.22, h, -0.2], [-0.2, h + 0.4, -0.27], [0.2, h + 0.4, -0.27]); for (const s of [-1, 1]) hard.quad([0.22 * s, h, -0.2], [0.23 * s, h + 0.18, 0.1], [0.2 * s, h + 0.4, -0.27], [0.2 * s, h + 0.2, -0.26]); for (const x of [-1, 1]) for (const z of [-1, 1]) hard.tint(h > 0.6 ? '#2a2c2e' : '#c39a66').pipe([x * 0.13, h, z * 0.12], [x * 0.2, 0, z * 0.19], 0.018, 0.013, 6); if (h > 0.6) for (const s of [-1, 1]) shine.tint(STEEL).pipe([-0.18, 0.25, 0.17 * s], [0.18, 0.25, 0.17 * s], 0.01, 0.01, 5); });
  for (const [i, u] of [3.1, 4, 4.9, 5.8].entries()) shell(u, d0 - 0.42, 0, i % 2 ? '#8f9396' : '#8ccf3a', 0.74);
  TABLES.forEach(([u, v], n) => { box(shine, '#9c9b97', u - 0.4, LOW + 0.72, v - 0.4, u + 0.4, LOW + 0.76, v + 0.4); shine.tint('#26282a').pipe([u, LOW, v], [u, LOW + 0.72, v], 0.035, 0.035, 8); shine.lathe(u, LOW, v, [[0.26, 0], [0.26, 0.02], [0.04, 0.05]], 16); shell(u - 0.62, v, Math.PI / 2, n % 2 ? '#8f9396' : '#8ccf3a'); shell(u + 0.62, v, -Math.PI / 2, n % 2 ? '#8ccf3a' : '#8f9396'); hard.tint('#ececea').lathe(u + 0.1, LOW + 0.76, v, [[0.04, 0], [0.055, 0.09]], 10); k.leaf.tint('#4f8f3a'); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.leaf.tri([u + 0.1, LOW + 0.83, v], [u + 0.1 + Math.cos(a) * 0.09, LOW + 0.93, v + Math.sin(a) * 0.09], [u + 0.1 + Math.cos(a + 0.6) * 0.07, LOW + 0.97, v + Math.sin(a + 0.6) * 0.07]); } });

  /* the staircase */
  const [u0, v0, u1, v1] = TOWER, n = 20, up = LOW / n, deep = (HEAD - FOOT) / n; box(hard, '#4a4c4e', u0 + 0.1, -0.05, v0, u1, 0.012, FOOT); for (let i = 0; i < n; i++) { const v = FOOT + i * deep; box(hard, i % 2 ? '#2a2b2d' : '#2d2e30', u0 + 0.2, 0, v, u1, (i + 1) * up - 0.06, v + deep); box(shine, '#77cf25', u0 + 0.2, (i + 1) * up - 0.06, v, u1, (i + 1) * up - 0.054, v + 0.03); } box(hard, '#8b8984', u0 + 0.2, LOW - 0.2, HEAD, 0.3, LOW, v1);
  for (const [a, b, c, h] of [[[u0 + 0.2, v0], [u0 + 0.2, v1], '#e4e2dc', -0.1], [[-0.005, GATE[0]], [-0.005, v0], '#4c4e51', -0.1], [[-0.005, v1], [-0.005, GATE[1]], '#4c4e51', LOW], [[u0, v1 - 0.2], [u1, v1 - 0.2], '#e4e2dc', 0], [[-0.005, GATE[1]], [-0.005, GATE[0]], '#4c4e51', LOW + 2.4]] as [Pt, Pt, string, number][]) { const w = new Side(b, a); w.rect(hard.tint(c), 0, h, w.l, 6.45); }
  new Side([u0, v0 + 0.02], [u1, v0 + 0.02]).rect(hard.tint('#e4e2dc'), 0, 2.5, -u0, 6.45); hard.tint('#e9e7e1').quad([u0, 6.45, v0], [u1, 6.45, v0], [u1, 6.45, v1], [u0, 6.45, v1]); for (const v of [12, 15, 18, 20.8]) box(lamp, '#ffffff', -1.7, 6.38, v - 0.05, -0.7, 6.43, v + 0.05); shine.tint(STEEL).pipe([u0 + 0.28, 0.95, FOOT], [u0 + 0.28, LOW + 0.95, HEAD], 0.025, 0.025, 8); for (let i = 0; i <= 5; i++) { const t = i / 5; shine.pipe([u0 + 0.2, LOW * t + 0.9, FOOT + (HEAD - FOOT) * t], [u0 + 0.28, LOW * t + 0.94, FOOT + (HEAD - FOOT) * t], 0.012, 0.012, 5); }

  /* what is not for training: the rack with the dumbbells, a tree of plates */
  const [r0, q0, r1, q1] = RACK; for (const u of [r0, (r0 + r1) / 2, r1]) box(shine, INK, u - 0.03, LOW, q0, u + 0.03, LOW + 1.1, q1 - 0.05); for (let j = 0; j < 3; j++) { const y = LOW + 0.3 + j * 0.36, v = q0 + 0.08 + j * 0.13; box(shine, INK, r0, y, v - 0.1, r1, y + 0.03, v + 0.14); for (let u = r0 + 0.16; u < r1 - 0.1; u += 0.25 - j * 0.03) bell(k, u, y + 0.1, v, 0.05 + (2 - j) * 0.016 + (u - r0) * 0.004); }
  for (const [u, v] of [[14.05, 23.9], [16.3, 23.9], [16, 12]] as Pt[]) { const y = floorAt(u, v); shine.tint(INK).pipe([u, y, v], [u, y + 1.15, v], 0.035, 0.035, 8); box(shine, INK, u - 0.22, y, v - 0.22, u + 0.22, y + 0.04, v + 0.22); for (const [i, h] of [0.3, 0.62, 0.95].entries()) for (const e of [-1, 1]) plate(k, [u + 0.06 * e, y + h, v], [u + (0.2 - i * 0.03) * e, y + h, v], 0.21 - i * 0.04, i % 2 ? '#c3161c' : '#202123'); }
  MACHINES.forEach((m) => k.at(m.u, m.v, floorAt(m.u, m.v), (m.a * Math.PI) / 180, () => machine(k, m)));
}
const plate = (k: Kit, a: V3, b: V3, r: number, c: string) => { k.shine.tint(c).pipe(a, b, r, r, 18, true); k.shine.tint(STEEL).pipe([a[0] * 1.001, a[1], a[2]], [b[0] + (b[0] - a[0]) * 0.1, b[1], b[2] + (b[2] - a[2]) * 0.1], 0.045, 0.045, 10, true); };
/** A dumbbell that lies across, its heads towards the room. */
const bell = (k: Kit, x: number, y: number, z: number, r: number) => { k.shine.tint(STEEL).pipe([x, y, z - 0.07], [x, y, z + 0.07], 0.015, 0.015, 6); for (const e of [-1, 1]) k.shine.tint('#1d1e20').pipe([x, y, z + 0.055 * e], [x, y, z + 0.13 * e], r, r, 8, true); };

/** One machine: x to the left of whoever is on it, z where they look, y above the floor. What moves is made in movers(). */
function machine(k: Kit, { k: kind, look }: Machine) {
  const { shine, hard } = k, b = (c: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, q = shine) => { q.tint(c).box(x0, y0, z0, x1, y1, z1); }, rod = (c: string, p: V3, q: V3, r = 0.03, n = 8) => { shine.tint(c).pipe(p, q, r, r, n, true); }, pad = (x: number, y0: number, z0: number, y1: number, z1: number, c = '#1a1b1d', t = 0.07) => { const l = Math.hypot(y1 - y0, z1 - z0), ny = ((z1 - z0) / l) * t, nz = (-(y1 - y0) / l) * t; hard.tint(c); const A: V3 = [x, y0, z0], B: V3 = [-x, y0, z0], C_: V3 = [-x, y1, z1], D: V3 = [x, y1, z1], d = (p: V3): V3 => [p[0], p[1] - ny, p[2] - nz]; hard.quad(A, D, C_, B); hard.quad(d(A), d(B), d(C_), d(D)); hard.quad(A, B, d(B), d(A)); hard.quad(D, d(D), d(C_), C_); hard.quad(A, d(A), d(D), D); hard.quad(B, C_, d(C_), d(B)); };
  const both = (fn: (s: 1 | -1) => void) => { fn(1); fn(-1); }, seat = (h: number, back = 0) => { pad(0.21, h, -0.2, h, 0.24); rod(INK, [0, 0, 0], [0, h - 0.06, 0], 0.045); b(INK, -0.3, 0, -0.05, 0.3, 0.05, 0.05); b(INK, -0.04, 0, -0.35, 0.04, 0.06, 0.6); if (back) { pad(0.19, h + 0.06, -0.2, h + 0.72, -0.2 - back); rod(INK, [0, h - 0.1, -0.2], [0, h + 0.5, -0.32 - back], 0.03); } };
  /** Weights one on top of the other behind a frame. */
  const stack = (x: number, z: number, h = 1.9) => { for (const e of [-0.2, 0.2]) b('#26282a', x + e - 0.03, 0, z - 0.05, x + e + 0.03, h, z + 0.05); b('#26282a', x - 0.23, h - 0.06, z - 0.05, x + 0.23, h, z + 0.05); b('#26282a', x - 0.25, 0, z - 0.12, x + 0.25, 0.07, z + 0.12); for (let i = 0; i < 12; i++) b(i % 2 ? '#1c1d1f' : '#303235', x - 0.15, 0.1 + i * 0.065, z - 0.045, x + 0.15, 0.158 + i * 0.065, z + 0.045); for (const e of [-0.07, 0.07]) rod(STEEL, [x + e, 0.1, z], [x + e, h - 0.05, z], 0.01, 5); };
  switch (kind) {
    case 'run':
      b('#1e1f21', -0.4, 0.04, -0.95, 0.4, 0.17, 0.95); b('#2d2f31', -0.27, 0.17, -0.93, 0.27, 0.196, 0.8, hard); b('#0f1011', -0.31, 0.1, 0.62, 0.31, 0.32, 1.02); both((s) => { b('#8d9194', s * 0.34 - 0.06, 0.17, -0.93, s * 0.34 + 0.06, 0.205, 0.7); rod('#2a2c2e', [s * 0.36, 0.15, 0.85], [s * 0.34, 1.28, 0.68], 0.035); rod('#2a2c2e', [s * 0.34, 1.02, 0.7], [s * 0.34, 0.98, 0.15], 0.024); });
      pad(0.36, 1.18, 0.62, 1.42, 0.8, '#131416', 0.06); k.names.tint('#ffffff'); hard.tint('#2f6f8f').quad([0.16, 1.245, 0.655], [-0.16, 1.245, 0.655], [-0.16, 1.39, 0.765], [0.16, 1.39, 0.765]); break;
    case 'bike':
      b(INK, -0.26, 0, -0.42, 0.26, 0.05, -0.34); b(INK, -0.26, 0, 0.74, 0.26, 0.05, 0.82); rod(look ? '#26282a' : '#b3181d', [0, 0.06, -0.38], [0, 0.42, 0.2], 0.04); rod(look ? '#26282a' : '#b3181d', [0, 0.42, 0.2], [0, 0.06, 0.78], 0.04); rod(STEEL, [0, 0.35, 0.1], [0, 0.9, -0.04], 0.025); pad(0.11, 0.93, -0.18, 0.94, 0.12, '#141516', 0.05); rod('#26282a', [0, 0.4, 0.4], [0, 1.12, 0.5], 0.03);
      shine.tint(look ? '#2a2c2e' : '#5d6164').pipe([-0.03, 0.42, 0.56], [0.03, 0.42, 0.56], look ? 0.36 : 0.23, look ? 0.36 : 0.23, 24, true); if (look) for (let i = 0; i < 9; i++) { const a = (i * Math.PI) / 4.5; rod('#6a6e71', [0.035, 0.42, 0.56], [0.035, 0.42 + Math.sin(a) * 0.33, 0.56 + Math.cos(a) * 0.33], 0.008, 4); }
      both((s) => { rod('#1a1b1d', [s * 0.06, 1.12, 0.48], [s * 0.23, 1.2, 0.5], 0.02); rod(STEEL, [s * 0.07, 0.3, 0.2], [s * 0.07, 0.3 + s * 0.12, 0.2 + s * 0.1], 0.014, 5); if (look) rod('#26282a', [s * 0.21, 0.42, 0.42], [s * 0.22, 1.24, 0.5], 0.018); }); if (look) { b('#131416', -0.1, 1.2, 0.52, 0.1, 1.36, 0.56); } break;
    case 'step':
      if (look === 'climb') { b('#1e1f21', -0.34, 0, -0.65, 0.34, 0.16, 0.76); for (let i = 0; i < 4; i++) b('#3a3d40', -0.27, 0.16 + i * 0.17, 0.02 + i * 0.17, 0.27, 0.2 + i * 0.17, 0.26 + i * 0.17); both((s) => { b('#26282a', s * 0.32 - 0.03, 0.1, 0.1, s * 0.32 + 0.03, 0.95, 0.74); rod('#26282a', [s * 0.32, 0.9, 0.6], [s * 0.32, 1.7, 0.7], 0.03); rod(STEEL, [s * 0.3, 1.32, -0.1], [s * 0.3, 1.36, 0.65], 0.02); b('#8d9194', s * 0.13 - 0.09, 0.27, -0.16, s * 0.13 + 0.09, 0.3, 0.18); }); pad(0.28, 1.6, 0.66, 1.85, 0.76, '#131416'); break; }
      b(INK, -0.33, 0, -0.66, 0.33, 0.06, -0.56); b(INK, -0.05, 0, -0.6, 0.05, 0.08, 0.7); shine.tint('#1f2022').pipe([-0.09, 0.36, 0.55], [0.09, 0.36, 0.55], 0.33, 0.33, 20, true); rod('#26282a', [0, 0.5, 0.5], [0, 1.5, 0.42], 0.035); b('#131416', -0.14, 1.45, 0.42, 0.14, 1.66, 0.46); both((s) => { b('#26282a', s * 0.12 - 0.08, 0.28, -0.3, s * 0.12 + 0.08, 0.32, 0.3); rod('#5b5f62', [s * 0.24, 0.3, 0.45], [s * 0.25, 1.58, 0.42], 0.018); rod('#26282a', [s * 0.12, 0.26, -0.5], [s * 0.12, 0.3, 0.4], 0.02); }); break;
    case 'row':
      b('#c6c9cb', -0.04, 0.3, -0.85, 0.04, 0.36, 0.95); b(INK, -0.2, 0, -0.85, 0.2, 0.04, -0.77); rod(INK, [0, 0.02, -0.8], [0, 0.32, -0.8], 0.025); b(INK, -0.26, 0, 1.3, 0.26, 0.05, 1.4); shine.tint('#1f2022').pipe([-0.1, 0.42, 1.2], [0.1, 0.42, 1.2], 0.27, 0.27, 20, true); rod(INK, [0, 0.4, 1.1], [0, 0.98, 0.9], 0.018); b('#131416', -0.1, 0.95, 0.86, 0.1, 1.12, 0.9); both((s) => pad(0.05, 0.16, 0.62, 0.36, 0.78, '#2a2c2e', 0.03)); hard.tint('#141516').box(-0.17, 0.36, -0.2, 0.17, 0.42, 0.06); break;
    case 'ski':
      b(INK, -0.3, 0, 0.32, 0.3, 0.05, 0.74); b('#26282a', -0.09, 0.05, 0.5, 0.09, 2.1, 0.6); shine.tint('#1f2022').pipe([0, 0.55, 0.4], [0, 0.55, 0.64], 0.26, 0.26, 20, true); b('#26282a', -0.2, 2, 0.46, 0.2, 2.1, 0.58); b('#131416', -0.1, 1.45, 0.46, 0.1, 1.62, 0.5); break;
    case 'bench':
      pad(0.15, 0.46, -0.92, 0.46, 0.22); for (const z of [-0.75, 0.1]) { rod(INK, [0, 0, z], [0, 0.4, z], 0.035); b(INK, -0.26, 0, z - 0.03, 0.26, 0.05, z + 0.03); } b(INK, -0.03, 0.34, -0.8, 0.03, 0.4, 0.15); if (!look) both((s) => { b('#26282a', s * 0.52 - 0.03, 0, -0.62, s * 0.52 + 0.03, 1.08, -0.55); b(INK, s * 0.52 - 0.03, 0, -0.9, s * 0.52 + 0.03, 0.05, -0.2); b('#c3161c', s * 0.52 - 0.035, 1.02, -0.56, s * 0.52 + 0.035, 1.05, -0.4); }); break;
    case 'squat':
      both((s) => { for (const z of [-0.6, 0.6]) { b('#1f2022', s * 0.72 - 0.035, 0, z - 0.035, s * 0.72 + 0.035, 2.3, z + 0.035); for (let y = 0.5; y < 2.1; y += 0.12) b('#c9ccce', s * 0.72 - 0.037, y, z - 0.012, s * 0.72 + 0.037, y + 0.022, z + 0.012); } b('#1f2022', s * 0.72 - 0.035, 2.23, -0.6, s * 0.72 + 0.035, 2.3, 0.6); b('#1f2022', s * 0.72 - 0.035, 0, -0.6, s * 0.72 + 0.035, 0.07, 0.6); if (look) rod(STEEL, [s * 0.62, 0.05, -0.17], [s * 0.62, 2.25, -0.17], 0.018); else { b('#c3161c', s * 0.72 - 0.05, 0.72, -0.6, s * 0.72 + 0.05, 0.78, 0.6); } for (const [i, y] of [0.45, 0.95].entries()) plate(k, [s * 0.77, y, 0.6], [s * 0.86, y, 0.6], 0.2 - i * 0.03, i ? '#202123' : '#c3161c'); });
      for (const z of [-0.6, 0.6]) b('#1f2022', -0.72, 2.23, z - 0.035, 0.72, 2.3, z + 0.035); rod(STEEL, [-0.7, 2.18, 0.6], [0.7, 2.18, 0.6], 0.018); break;
    case 'pull':
      seat(0.5); stack(0, 0.92, look ? 1.5 : 2.3); if (look) { both((s) => pad(0.09, 0.14, 0.68, 0.4, 0.8, '#3a3d40', 0.04)); b('#26282a', -0.03, 0.85, 0.75, 0.03, 0.95, 0.9); } else { b('#26282a', -0.04, 2.24, 0.15, 0.04, 2.32, 0.95); pad(0.22, 0.7, 0.14, 0.7, 0.3, '#1a1b1d', 0.09); rod(INK, [0, 0.4, 0.3], [0, 0.66, 0.24], 0.025); } break;
    case 'push': {
      const c = look === 'yellow' ? '#e2b714' : '#1c1d1f'; seat(0.5, 0.06); if (look === 'yellow') both((s) => { rod('#26282a', [s * 0.42, 0, -0.45], [s * 0.42, 1.7, -0.4], 0.04); rod('#5b5f62', [s * 0.42, 1.65, -0.4], [s * 0.3, 1.08, 0.3], 0.03); rod(STEEL, [s * 0.18, 1.08, 0.3], [s * 0.32, 1.08, 0.3], 0.018); plate(k, [s * 0.44, 1.35, -0.1], [s * 0.53, 1.35, -0.1], 0.21, c); });
      else { stack(0, -0.5); both((s) => { if (look === 'pec') { rod('#26282a', [s * 0.12, 1.85, -0.45], [s * 0.5, 1.85, -0.05], 0.03); rod('#26282a', [s * 0.5, 1.85, -0.05], [s * 0.5, 0.95, 0.05], 0.028); hard.tint('#1a1b1d').box(s * 0.5 - 0.06, 0.95, 0.02, s * 0.5 + 0.06, 1.35, 0.1); } else { rod('#26282a', [s * 0.2, 1.8, -0.45], [s * 0.38, 1.6, 0.1], 0.03); rod('#5b5f62', [s * 0.38, 1.6, 0.1], [s * 0.36, 1.05, 0.32], 0.028); rod('#141516', [s * 0.18, 1.08, 0.3], [s * 0.36, 1.08, 0.3], 0.02); } }); } break; }
    case 'legs':
      if (look === 'extension') { seat(0.5, 0.1); stack(0.32, -0.6, 1.6); rod('#26282a', [0.24, 0.45, 0.24], [0.24, 0.16, 0.36], 0.025); hard.tint('#1a1b1d').pipe([-0.22, 0.14, 0.5], [0.22, 0.14, 0.5], 0.05, 0.05, 10, true); both((s) => rod('#141516', [s * 0.27, 0.4, 0.05], [s * 0.27, 0.6, 0.05], 0.018)); break; }
      pad(0.23, 0.44, -0.22, 0.42, 0.2); pad(0.22, 0.5, -0.24, 0.98, -0.62); both((s) => { rod('#26282a', [s * 0.38, 0.06, -0.7], [s * 0.38, 0.06, 1.1], 0.035); rod('#26282a', [s * 0.38, 0.1, 0.05], [s * 0.38, 1.35, 1.05], 0.035); rod('#26282a', [s * 0.38, 0.06, 1.05], [s * 0.38, 1.35, 1.05], 0.035); rod(INK, [s * 0.38, 0.1, -0.5], [s * 0.2, 0.6, -0.4], 0.025); plate(k, [s * 0.4, 0.98, 0.86], [s * 0.5, 0.98, 0.86], 0.21, look === 'yellow' ? '#e2b714' : '#c3161c'); rod('#141516', [s * 0.29, 0.42, 0], [s * 0.29, 0.6, 0], 0.018); }); pad(0.33, 0.38, 0.86, 0.86, 1.02, '#4b4e51', 0.05); rod('#26282a', [-0.38, 1.3, 1.02], [0.38, 1.3, 1.02], 0.03); break;
    case 'curl': if (look) { pad(0.28, 0.72, 0.62, 1.02, 0.3, '#1a1b1d', 0.08); rod(INK, [0, 0, 0.62], [0, 0.72, 0.56], 0.04); b(INK, -0.3, 0, 0.55, 0.3, 0.05, 0.82); both((s) => b('#26282a', s * 0.26 - 0.02, 0.1, 0.66, s * 0.26 + 0.02, 0.78, 0.7)); } break;
    case 'fly': both((s) => { stack(s * 1.26, 0.56, 2.3); }); b('#26282a', -1.3, 2.24, 0.51, 1.3, 2.32, 0.61); rod(STEEL, [-0.6, 2.18, 0.56], [0.6, 2.18, 0.56], 0.018); break;
    case 'chin': both((s) => { b('#1f2022', s * 0.5 - 0.035, 0, 0.45, s * 0.5 + 0.035, 2.4, 0.52); b('#1f2022', s * 0.5 - 0.035, 0, -0.25, s * 0.5 + 0.035, 0.07, 0.6); b('#1f2022', s * 0.5 - 0.03, 2.33, 0.02, s * 0.5 + 0.03, 2.4, 0.52); rod('#141516', [s * 0.32, 1.12, 0.05], [s * 0.32, 1.12, 0.48], 0.02); }); rod(STEEL, [-0.56, 2.32, 0.06], [0.56, 2.32, 0.06], 0.018); pad(0.16, 0.95, 0.46, 1.55, 0.46, '#1a1b1d', -0.07); b('#1f2022', -0.5, 1.05, 0.45, 0.5, 1.12, 0.52); break;
    case 'bar': b('#1f2022', -0.42, 0, -0.35, 0.42, 0.05, 0.3); b('#1f2022', -0.04, 0, 0.2, 0.04, 0.08, 1.05); b('#1f2022', -0.2, 0, 1, 0.2, 0.1, 1.08); break;
  }
}

/* ---------- what goes along with the hands ---------- */
interface Mover { n: number; parts: { o: THREE.Mesh; side: number }[]; cords: { o: THREE.Mesh; side: number; from: V3 }[] }
function movers(mats: Record<string, THREE.Material>, g: THREE.Group): Mover[] {
  const make = (fn: (k: Kit) => void) => { const k = new Kit(); fn(k); return k.shine.geometry(); };
  const bar = (half: number, discs: [number, string][]) => make((k) => { k.shine.tint(STEEL).pipe([-half, 0, 0], [half, 0, 0], 0.014, 0.014, 8, true); for (const s of [-1, 1]) discs.forEach(([r, c], i) => k.shine.tint(c).pipe([s * (half - 0.17 + i * 0.045), 0, 0], [s * (half - 0.13 + i * 0.045), 0, 0], r, r, 20, true)); });
  const long = bar(0.98, [[0.21, '#c3161c'], [0.19, '#202123'], [0.13, '#c3161c']]), short = bar(0.45, [[0.11, '#202123'], [0.11, '#202123']]), grip = bar(0.5, []), small = bar(0.17, []), one = make((k) => k.shine.tint('#141516').pipe([0, 0, -0.06], [0, 0, 0.06], 0.017, 0.017, 7, true)), hex = make((k) => { k.shine.tint(STEEL).pipe([-0.08, 0, 0], [0.08, 0, 0], 0.015, 0.015, 7); for (const s of [-1, 1]) k.shine.tint('#1d1e20').pipe([0.07 * s, 0, 0], [0.16 * s, 0, 0], 0.07, 0.07, 8, true); }), tee = make((k) => { k.shine.tint(STEEL).pipe([0, 0, -0.1], [0, -0.35, 0.65], 0.016, 0.016, 8); k.shine.tint('#141516').pipe([-0.17, 0, 0], [0.17, 0, 0], 0.018, 0.018, 8, true); k.shine.tint('#c3161c').pipe([0, -0.13, 0.17], [0, -0.155, 0.225], 0.18, 0.18, 20, true); }), cord = new THREE.CylinderGeometry(0.006, 0.006, 1, 5); { const c = new Float32Array(cord.attributes.position.count * 3).fill(0.02); cord.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const add = (geo: THREE.BufferGeometry, side = 0) => { const o = new THREE.Mesh(geo, mats.shine); o.receiveShadow = true; o.userData.moves = true; g.add(o); return { o, side }; };
  return MACHINES.flatMap((m, n): Mover[] => {
    const two = (geo: THREE.BufferGeometry) => [add(geo, 1), add(geo, -1)], line = (from: V3, side = 0) => ({ ...add(cord, side), from }), it = (parts: Mover['parts'], cords: Mover['cords'] = []): Mover[] => [{ n, parts, cords }];
    switch (m.k) {
      case 'bench': return it(m.look ? two(hex) : [add(long)]); case 'squat': return it([add(long)]); case 'curl': return it(m.look ? [add(short)] : two(hex)); case 'bar': return it([add(tee)]);
      case 'pull': return m.look ? it([add(small)], [line([0, 0.86, 0.9])]) : it([add(grip)], [line([0, 0.24, 2.26])]); case 'row': return it([add(small)], [line([0, 1.05, 0.62])]);
      case 'fly': return it(two(one), [line([1.26, 0.5, 2.05], 1), line([-1.26, 0.5, 2.05], -1)]); case 'ski': return it(two(one), [line([0.15, 0.5, 2.05], 1), line([-0.15, 0.5, 2.05], -1)]); default: return [];
    }
  });
}

/** Where the lamps hang that light the rooms, above the ground there. */
export const LAMPS = [[4, 4], [9.5, 4], [15, 4], [4, 10.5], [9.5, 10.5], [15, 10.5], [3.8, 18.5], [10, 18.5], [15.5, 18.5], [10.5, 23], [15.5, 23], [-1.2, 16]].map(([u, v]) => { const [x, y] = out(u, v); return new THREE.Vector3(x + OX, u < 0 ? 5.6 : CEILING - 0.7, y + OY); });

/** Where handles on cables hang while nobody holds them. */
const REST: Partial<Record<Machine['k'], V3>> = { fly: [1.2, 0.46, 1.86], ski: [0.15, 0.45, 1.88], row: [0.09, 0.66, 1.0] };
const UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3();
export interface Gym { /** the house */ shell: THREE.Group; /** the rooms, only worth drawing from close by */ room: THREE.Group; tick(): void }
export function makeGym(mats: Record<string, THREE.Material>): Gym {
  const a = new Parts(), b = new Parts(); outside(a); inside(b); const shell = a.group(mats, true), room = b.group(mats, true), all = movers(mats, room), floors = MACHINES.map((m) => BASE + floorAt(m.u, m.v)), at = MACHINES.map((_, n) => spotOf(n));
  /** From whoever is on machine n to the world. */
  const put = (v: THREE.Vector3, n: number, side: number, on: number, h: number) => { const q = at[n], s = Math.sin(q.angle), c = Math.cos(q.angle); return v.set(q.x + side * c + on * s, floors[n] + h, q.y - side * s + on * c); };
  return { shell, room, tick() {
    const now = performance.now();
    for (const { n, parts, cords } of all) {
      const m = MACHINES[n], on = busy.get(n), used = !!on && now - on.at < 400, p = (!used && REST[m.k]) || hands(m, used ? on!.t : 0)!, away = !used && m.look === 'dumbbell'; // nobody there: the dumbbells lie beside the bench
      for (const { o, side } of parts) { o.visible = used || m.k !== 'curl' || !!m.look; if (!o.visible) continue; const s = p[0] * side; put(o.position, n, away ? side * 0.42 : s, away ? 0.05 : p[1], away ? 0.07 : p[2]); o.position.y -= heightAt(o.position.x, o.position.z); o.rotation.y = at[n].angle; o.updateMatrixWorld(true); }
      for (const { o, side, from } of cords) { put(A, n, from[0], from[1], from[2]); put(B, n, p[0] * side, p[1], p[2]); o.position.addVectors(A, B).multiplyScalar(0.5); o.position.y -= heightAt(o.position.x, o.position.z); o.scale.y = A.distanceTo(B); o.quaternion.setFromUnitVectors(UP, B.sub(A).normalize()); o.updateMatrixWorld(true); }
    }
  } };
}
