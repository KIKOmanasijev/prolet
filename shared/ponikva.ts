/**
 * Пониква, the ski centre in the mountains above Кочани, 1570 m high: the car park, the slope with its lift and the wooden hut.
 * It lies far to the east of the town on the same map, so everything that works with positions works there too. Real terrain, roads and
 * houses from ponikva-data.ts; where the woods and the small things stand was looked at on pictures. x to the east, y to the south, in
 * metres from the name on the map; at() turns them into world metres.
 */
import { HILL, HILL_DATA, HOUSES, ROADS } from './ponikva-data.js';
import { OX, OY } from './size.js';
import type { Pt, Seat, Table } from './world.js';

export const PX = 5000, PY = 200, EDGE = 4500;
/** Up on the mountain, or down in town? World metres. */
export const up = (x: number) => x > EDGE;
/** As far as one can walk there. */
export const WALK = { x0: -222, y0: -56, x1: 206, y1: 492 };
export { HOUSES, ROADS };

const dist = (x: number, y: number, p: readonly Pt[]): [number, number, number] => { // how far from a line, and where on it: which piece, how far along
  let best: [number, number, number] = [1e9, 0, 0];
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], ex = p[i][0] - ax, ey = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))), d = Math.hypot(ax + ex * t - x, ay + ey * t - y); if (d < best[0]) best = [d, i, t]; }
  return best;
};
export const within = (x: number, y: number, p: readonly Pt[]) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; } return r; };

/* ---------- places ---------- */
export const LOT: Pt[] = [[-98.5, 121], [-93, 131], [-86.5, 130], [-79.5, 134], [-75, 131.5], [-74.5, 123], [-54, 113.5], [-53, 86.5], [-57.5, 79.5], [-66, 76.5], [-78, 85.5]];
/** Beside the lower end of the lift; round, with a pointed roof. `door`: the way out, 0 is east, a quarter south. */
export const HUT = { x: -93, y: 172, r: 4.7, door: -0.62, stove: 0.55 };
/** The lift that pulls one up, and the way down beside it. */
export const LIFT: [Pt, Pt] = [[-81, 178], [-39.5, 447]];
export const COURSE: Pt[] = [[-27, 432], [-15, 388], [-18, 332], [-30, 282], [-45, 240], [-59, 204]];
/** The lines between which the time runs: the middle, half as wide, and where the course goes. */
export const START = { x: -25, y: 424, half: 9 }, FINISH = { x: -58, y: 207, half: 11 };
/** Little jumps on the way: the middle, half as wide, and how high. */
export const JUMPS = [{ x: -16.5, y: 356, half: 3.4, high: 0.62 }, { x: -37, y: 262, half: 3.4, high: 0.5 }];
/** Where sledges lean against a rail. */
export const RACK: Pt = [-75, 184];
/** Where the bus and the taxi stop, and where cars that come up are left. */
export const STAND: Pt = [-72.5, 119], BAYS: [number, number, number][] = Array.from({ length: 8 }, (_, i) => [-56.8, 88.5 + i * 3.05, Math.PI / 2]);
/** Cars of people who are somewhere on the slope: x, y, turn, and the number of the model. */
export const PARKED: [number, number, number, number][] = [[-82, 98.9, 2, 3], [-83.4, 101.5, 2, 7], [-86.6, 107, 2, 12], [-66.5, 80.6, 0.78, 5]].map(([x, y, , c], i) => [x, y, i === 3 ? 0.55 : -1.05, c]);
/** From the boards one is quickly somewhere else. Where the board stands, where one arrives, and which way one looks then (0 south, a quarter east). */
export const SPOTS: { name: string; sub: string; board: Pt; at: Pt; a: number }[] = [
  { name: 'Паркинг', sub: 'Автобус, такси и коли', board: [-69.5, 122.6], at: [-70, 119.5], a: 0 },
  { name: 'Планинска куќарка', sub: 'Топол чај покрај печка', board: [-83.6, 166.6], at: [-85.6, 166], a: Math.PI },
  { name: 'Врвот на патеката', sub: 'Старт за санкање', board: [-31, 443.5], at: [-30.5, 440], a: Math.PI },
  { name: 'Викендички', sub: 'Мирно и заснежено', board: [101, 330], at: [103.5, 331.5], a: 1.2 },
];

/* ---------- the lie of the land ---------- */
/** Level or straight, although the satellites saw trees and shadows there: a line, half as wide as it stays so, and over how many metres it goes back. A road keeps its own height along its middle. */
const EVEN: [Pt[], number, number][] = [...ROADS.map(([w, p]): [Pt[], number, number] => [p, w / 2 + 0.6, 9]), [COURSE, 9, 16]];
const FLAT: [number, number, number, number][] = [[-75, 106, 24, 14], [LIFT[0][0], LIFT[0][1], 4, 8], [LIFT[1][0] + 6, LIFT[1][1] - 3, 9, 14], [HUT.x, HUT.y, 10.4, 9]]; // the hut last: nothing may lift the snow through its floor
/** The table the game and the graphics card read: a spot every CELL metres. */
export const TABLE = { cell: 4, side: (HILL.n - 5) * 2 + 1, rows: (HILL.m - 5) * 2 + 1, x: PX + HILL.x + HILL.step, y: PY + HILL.y + HILL.step };
const raw = (() => { const b = Uint8Array.from(atob(HILL_DATA), (c) => c.charCodeAt(0)); return new Int16Array(b.buffer); })();
function rough(x: number, y: number) { const u = Math.max(0, Math.min(HILL.n - 1.001, (x - HILL.x) / HILL.step)), v = Math.max(0, Math.min(HILL.m - 1.001, (y - HILL.y) / HILL.step)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * HILL.n + i; return ((raw[k] * (1 - a) + raw[k + 1] * a) * (1 - b) + (raw[k + HILL.n] * (1 - a) + raw[k + HILL.n + 1] * a) * b) / 100; }
export const table = (() => {
  const { side, rows, cell } = TABLE, out = new Float32Array(side * rows), soft = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  // The middle of every line, smoothed along its way
  const lines = EVEN.map(([p]) => { const h = p.map(([x, y]) => rough(x, y)); for (let k = 0; k < 2; k++) for (let i = 1; i < h.length - 1; i++) h[i] = (h[i - 1] + 2 * h[i] + h[i + 1]) / 4; return h; });
  const boxes = EVEN.map(([p, half, fade]) => { const r = half + fade, xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.min(...xs) - r, Math.max(...xs) + r, Math.min(...ys) - r, Math.max(...ys) + r]; });
  for (let j = 0; j < rows; j++) for (let i = 0; i < side; i++) {
    const x = HILL.x + HILL.step + i * cell, y = HILL.y + HILL.step + j * cell; let h = rough(x, y);
    EVEN.forEach(([p, half, fade], n) => { const b = boxes[n]; if (x < b[0] || x > b[1] || y < b[2] || y > b[3]) return; const [d, k, t] = dist(x, y, p); if (d >= half + fade) return; const q = lines[n][k - 1] * (1 - t) + lines[n][k] * t; h += (q - h) * soft(1 - (d - half) / fade); });
    for (const [a, b, r, fade] of FLAT) { const d = Math.hypot(x - a, y - b); if (d < r + fade) h += (rough(a, b) - h) * soft(1 - (d - r) / fade); }
    out[j * side + i] = h;
  }
  return out;
})();
/** Metres above the car park; world metres. */
export function hillAt(x: number, y: number) {
  const { side, rows, cell } = TABLE, u = Math.max(0, Math.min(side - 1.001, (x - TABLE.x) / cell)), v = Math.max(0, Math.min(rows - 1.001, (y - TABLE.y) / cell)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * side + i;
  return (table[k] * (1 - a) + table[k + 1] * a) * (1 - b) + (table[k + side] * (1 - a) + table[k + side + 1] * a) * b;
}

/* ---------- what stands there ---------- */
/** The open meadow between the two roads, where the slope is. */
export const MEADOW: Pt[] = [[-106, 140], [-72, 140], [-58, 182], [-38, 210], [-8, 254], [16, 282], [38, 308], [62, 344], [66, 392], [40, 436], [6, 462], [-70, 464], [-140, 424], [-158, 360], [-138, 330], [-112, 264], [-103, 226], [-106, 196], [-112, 170]];
/** The holiday houses of the police behind their fence. */
export const GROUNDS: Pt[] = [[-53.5, 121.5], [-12.5, 96.5], [17.5, 134], [41.5, 159.5], [65, 185.5], [80.5, 203], [74.5, 220], [87.5, 270.5], [34, 284], [6.5, 256.5], [-16.5, 225], [-31, 202.5], [-51.5, 174], [-45.5, 169.5], [-67.5, 131.5]];
/** Wire on posts, along the road there. */
export const FENCES: Pt[][] = [[[-51, 124.5], [-64.6, 133], [-54, 151], [-43.8, 169]], [[-29, 201], [-14.6, 223.6], [8, 254.8]]];
export const FENCE = 1.25;
/** Boxes: the middle, half as wide and as deep, the turn, and how high. */
export interface Block { k: 'kiosk' | 'cabin' | 'groomer' | 'gun' | 'counter' | 'table' | 'picnic' | 'wall' | 'rack' | 'shelter'; x: number; y: number; w: number; d: number; a: number; h: number }
const out = (r: number, a: number): Pt => [HUT.x + Math.cos(a) * r, HUT.y + Math.sin(a) * r];
export const SIDES = 14;
/** Tables in the hut, and the two in front of it. a: the way they stand. */
const INSIDE = [0.75, 2.0, 3.4].map((q) => { const a = HUT.door + q + 0.55, [x, y] = out(3.02, a); return { x, y, a: Math.PI / 2 - a }; }), OUTSIDE = [{ x: -84.2, y: 161.4, a: 0.5 }, { x: -80.2, y: 163.8, a: 0.5 }];
export const COUNTER = (() => { const a = HUT.door + 5.1, [x, y] = out(3.15, a); return { x, y, a: Math.PI / 2 - a }; })();
export const BLOCKS: Block[] = [
  // The wall, open where the door is
  ...Array.from({ length: SIDES }, (_, i): Block => { const a = HUT.door + (i / SIDES) * 2 * Math.PI, r = HUT.r * Math.cos(Math.PI / SIDES), [x, y] = out(r, a); return { k: 'wall', x, y, w: HUT.r * Math.sin(Math.PI / SIDES) + 0.05, d: 0.12, a: Math.PI / 2 - a, h: 2.3 }; }).slice(1),
  { k: 'counter', x: COUNTER.x, y: COUNTER.y, w: 1.05, d: 0.32, a: COUNTER.a, h: 1.05 },
  ...INSIDE.map(({ x, y, a }): Block => ({ k: 'table', x, y, w: 0.55, d: 0.42, a, h: 0.76 })), ...OUTSIDE.map(({ x, y, a }): Block => ({ k: 'picnic', x, y, w: 0.95, d: 0.4, a, h: 0.76 })),
  { k: 'kiosk', x: -70, y: 195, w: 1.6, d: 1.3, a: 0.35, h: 2.6 }, { k: 'kiosk', x: -87, y: 191, w: 1.4, d: 1.2, a: 0.2, h: 2.5 }, { k: 'cabin', x: -66, y: 158, w: 3.4, d: 2.3, a: -0.42, h: 3 }, { k: 'groomer', x: -99.5, y: 186, w: 1.7, d: 2.6, a: 0.5, h: 2.6 },
  { k: 'gun', x: -78, y: 330, w: 0.8, d: 0.8, a: 0.7, h: 2 }, { k: 'gun', x: 12, y: 372, w: 0.8, d: 0.8, a: 2.4, h: 2 }, { k: 'rack', x: RACK[0], y: RACK[1], w: 1.5, d: 0.28, a: 0.16, h: 1 }, { k: 'shelter', x: -66.6, y: 123.4, w: 1.9, d: 0.2, a: -0.44, h: 2.4 },
];
/** Round and thin: x, y, how thick, how high. */
export const LAMPS: Pt[] = [[-91, 163.5], [-70, 176], [-88, 214], [-80, 256], [-70, 300], [-62, 346], [-55, 392], [-60, 98], [-84, 121], [-52, 443]], LAMP = 7.5;
export const PYLONS: Pt[] = [0.02, 0.18, 0.36, 0.54, 0.72, 0.9, 0.985].map((t) => [LIFT[0][0] + (LIFT[1][0] - LIFT[0][0]) * t, LIFT[0][1] + (LIFT[1][1] - LIFT[0][1]) * t]), PYLON = 6.2;
const POSTS: [number, number, number, number][] = [
  ...LAMPS.map(([x, y]): [number, number, number, number] => [x, y, 0.1, LAMP]), ...SPOTS.map(({ board: [x, y] }): [number, number, number, number] => [x, y, 0.35, 2]), [HUT.x, HUT.y, HUT.stove, 1.2],
  // Pylons stand beside the way, and only the two ends are thick
  ...PYLONS.map(([x, y], i): [number, number, number, number] => [x - 1.5, y, i === 0 || i === 6 ? 0.35 : 0.16, PYLON]),
  ...[START, FINISH].flatMap(({ x, y, half }): [number, number, number, number][] => [[x - half, y, 0.12, 4], [x + half, y, 0.12, 4]]),
];

/* ---------- the woods ---------- */
export const BEECH = 0, SPRUCE = 1;
/** x, y, kind, how big. The same for everybody; made when somebody first comes near. */
export type Tree = [number, number, number, number];
let woods: Tree[] | null = null;
const dice = (i: number, j: number, k: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = (t: number) => t * t * (3 - 2 * t), u = s(a), v = s(b); return (dice(i, j, 5) * (1 - u) + dice(i + 1, j, 5) * u) * (1 - v) + (dice(i, j + 1, 5) * (1 - u) + dice(i + 1, j + 1, 5) * u) * v; };
export function trees(): Tree[] {
  if (woods) return woods; woods = []; const GRID = 6.2, clear: [number, number, number][] = [...BLOCKS.map((b): [number, number, number] => [b.x, b.y, 4.5]), ...SPOTS.map((s): [number, number, number] => [...s.at, 5]), ...LAMPS.map(([x, y]): [number, number, number] => [x, y, 2])];
  const homes = HOUSES.map((h) => { const xs = h.map((q) => q[0]), ys = h.map((q) => q[1]); return [Math.min(...xs) - 3, Math.max(...xs) + 3, Math.min(...ys) - 3, Math.max(...ys) + 3]; });
  for (let j = 0; HILL.y + 10 + j * GRID < HILL.y + (HILL.m - 2) * HILL.step; j++) for (let i = 0; HILL.x + 10 + i * GRID < HILL.x + (HILL.n - 2) * HILL.step; i++) {
    const x = Math.round((HILL.x + 10 + (i + dice(i, j, 1) * 0.86) * GRID) * 100) / 100, y = Math.round((HILL.y + 10 + (j + dice(i, j, 2) * 0.86) * GRID) * 100) / 100, plot = within(x, y, GROUNDS), village = x > 92 && x < 222 && y > 342, old = x < -20 && y < 40, junction = Math.hypot(x + 84, y - 112) < 46;
    if (within(x, y, MEADOW) || within(x, y, LOT)) continue;
    const thick = plot ? 0.2 : village ? 0.3 : junction ? 0.42 : old ? 0.4 : 0.3 + 0.62 * Math.min(1, noise(x / 38, y / 38) * 1.7); if (dice(i, j, 3) > thick) continue;
    if (dist(x, y, LOT.concat([LOT[0]]))[0] < 2.4 || dist(x, y, LIFT)[0] < 6 || dist(x, y, COURSE)[0] < 17 || ROADS.some(([w, p]) => dist(x, y, p)[0] < w / 2 + 2.3) || homes.some(([a, b, c, d]) => x > a && x < b && y > c && y < d) || clear.some(([a, b, r]) => Math.hypot(x - a, y - b) < r)) continue;
    const spruce = dice(i, j, 4) < (plot || junction ? 0.86 : village ? 0.6 : noise(x / 55 + 9, y / 55) > 0.68 ? 0.8 : 0.1); woods.push([x, y, spruce ? SPRUCE : BEECH, 0.72 + dice(i, j, 6) * 0.6]);
  }
  return woods;
}
export const trunk = (t: Tree) => (t[2] === SPRUCE ? 0.24 : 0.2) * t[3];

/* ---------- what stops a body ---------- */
interface Solid { box?: Block; round?: [number, number, number]; edge?: [Pt, Pt, number]; house?: Pt[] }
let cells: Map<number, Solid[]> | null = null; const C = 6, key = (x: number, y: number) => Math.floor(x / C) + 500 + 1000 * (Math.floor(y / C) + 500);
function near(x: number, y: number) {
  if (!cells) {
    cells = new Map(); const put = (s: Solid, x0: number, y0: number, x1: number, y1: number) => { for (let i = Math.floor((x0 - 1.2) / C); i <= Math.floor((x1 + 1.2) / C); i++) for (let j = Math.floor((y0 - 1.2) / C); j <= Math.floor((y1 + 1.2) / C); j++) { const k = i + 500 + 1000 * (j + 500), l = cells!.get(k); if (l) l.push(s); else cells!.set(k, [s]); } };
    for (const b of BLOCKS) { const r = Math.hypot(b.w, b.d); put({ box: b }, b.x - r, b.y - r, b.x + r, b.y + r); }
    for (const [x0, y0, a, c] of PARKED) { void c; put({ box: { k: 'wall', x: x0, y: y0, w: 0.9, d: 2.15, a: -a, h: 1.5 } }, x0 - 2.4, y0 - 2.4, x0 + 2.4, y0 + 2.4); }
    for (const [x0, y0, r] of POSTS) put({ round: [x0, y0, r] }, x0 - r, y0 - r, x0 + r, y0 + r);
    for (const t of trees()) put({ round: [t[0], t[1], trunk(t)] }, t[0], t[1], t[0], t[1]);
    for (const f of FENCES) for (let i = 1; i < f.length; i++) { const [a, b] = [f[i - 1], f[i]]; put({ edge: [a, b, 0.04] }, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])); }
    for (const h of HOUSES) put({ house: h as Pt[] }, Math.min(...h.map((q) => q[0])), Math.min(...h.map((q) => q[1])), Math.max(...h.map((q) => q[0])), Math.max(...h.map((q) => q[1])));
  }
  return cells.get(key(x, y));
}
/** How deep a round body of this size is in something here, and the way out; world metres. */
export function touching(wx: number, wy: number, r: number): { deep: number; x: number; y: number } | null {
  const x = wx - PX, y = wy - PY; let best: { deep: number; x: number; y: number } | null = null; const take = (deep: number, nx: number, ny: number) => { if (deep > 1e-4 && (!best || deep > best.deep)) best = { deep, x: nx, y: ny }; };
  take(WALK.x0 + r - x, 1, 0); take(x - WALK.x1 + r, -1, 0); take(WALK.y0 + r - y, 0, 1); take(y - WALK.y1 + r, 0, -1);
  for (const s of near(x, y) ?? []) {
    if (s.round) { const dx = x - s.round[0], dy = y - s.round[1], d = Math.hypot(dx, dy) || 1e-3; take(r + s.round[2] - d, dx / d, dy / d); continue; }
    if (s.edge) { const [[ax, ay], [bx, by], half] = s.edge, ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))), dx = x - ax - ex * t, dy = y - ay - ey * t, d = Math.hypot(dx, dy) || 1e-3; take(r + half - d, dx / d, dy / d); continue; }
    if (s.box) {
      const { box: b } = s, c = Math.cos(b.a), q = Math.sin(b.a), dx = x - b.x, dy = y - b.y, u = dx * c - dy * q, v = dx * q + dy * c, eu = u - Math.max(-b.w, Math.min(b.w, u)), ev = v - Math.max(-b.d, Math.min(b.d, v)), d = Math.hypot(eu, ev); let nu: number, nv: number, deep: number;
      if (d > 1e-6) { deep = r - d; nu = eu / d; nv = ev / d; } else if (b.w - Math.abs(u) < b.d - Math.abs(v)) { deep = r + b.w - Math.abs(u); nu = u < 0 ? -1 : 1; nv = 0; } else { deep = r + b.d - Math.abs(v); nu = 0; nv = v < 0 ? -1 : 1; }
      take(deep, nu * c + nv * q, -nu * q + nv * c); continue;
    }
    if (s.house) { const h = s.house, [d, i, t] = dist(x, y, h.concat([h[0]])); const a = h[i - 1], b = h[i % h.length], px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, side = within(x, y, h) ? -1 : 1; if (d > 1e-6) take(r - side * d, ((x - px) / d) * side, ((y - py) / d) * side); }
  }
  return best;
}
export const inHut = (x: number, y: number) => Math.hypot(x - PX - HUT.x, y - PY - HUT.y) < HUT.r - 0.1;
/** What is under the feet: 0 deep snow, 1 a road or the car park, 2 the slope, 3 wood. */
export function groundAt(wx: number, wy: number): 0 | 1 | 2 | 3 {
  const x = wx - PX, y = wy - PY; if (inHut(wx, wy)) return 3; if (within(x, y, LOT) || ROADS.some(([w, p]) => dist(x, y, p)[0] < w / 2)) return 1; return dist(x, y, COURSE)[0] < 13 || dist(x, y, LIFT)[0] < 2 ? 2 : 0;
}

/* ---------- tables ---------- */
const CAFE = 'Планинска куќарка';
export function mountainTables(first: number): Table[] {
  const BASE = [0, -Math.PI / 2, Math.PI / 2, Math.PI], make = (name: string, t: { x: number; y: number; a: number }, i: number, seats: [number, number, 0 | 1 | 2 | 3][], r: number): Table => ({
    id: first + i, name, x: t.x + PX - r, y: t.y + PY - r, w: r * 2, h: r * 2, tall: false, smoke: false, look: 'plain', cafe: CAFE, turn: t.a, top: 0.765,
    seats: seats.map(([u, v, dir]): Seat => { const c = Math.cos(t.a), s = Math.sin(t.a); return { x: t.x + u * c + v * s + PX, y: t.y - u * s + v * c + PY, dir, a: BASE[dir] + t.a }; }) });
  return [...INSIDE.map((t, i) => make(`${CAFE}: маса ${i + 1}`, t, i, [[0, 0.78, 3], [-0.93, 0, 2], [0.93, 0, 1]], 0.5)), ...OUTSIDE.map((t, i) => make(`${CAFE}: пред врата`, t, i + INSIDE.length, [[-0.45, 0.75, 3], [0.45, 0.75, 3], [-0.45, -0.75, 0], [0.45, -0.75, 0]], 0.6))];
}

/* ---------- the trip ---------- */
export type By = 'bus' | 'taxi' | 'car';
/** What the way there and back costs, in denars; the own car needs only petrol. */
export const FARE: Record<By, number> = { bus: 60, taxi: 240, car: 0 };
/** How long one is on the road, in ms: meanwhile the mountain is built. */
export const ROAD = 9000;
/** The end of the straight street that leaves the town to the north, where the sign stands; world metres. */
export const TOWN_END = { x: OX - 165, y: 9 };
/** The bus leaves from the shelter at the bus station; a taxi comes to wherever one is. Up there both stop at the car park. */
const SHELTER: Pt = [OX + 173.5, OY + 232.4];
export const ROAD_DOWN = SHELTER;
export const ROAD_UP = (n: number): Pt => [STAND[0] + PX - 1.6 + (n % 5) * 0.8, STAND[1] + PY - 0.7 + (Math.floor(n / 5) % 3) * 0.7];
/** Where cars leave the mountain: the lower end of the car park, by the road. */
export const LEAVE: Pt = [-89, 118];
/** Can one set off from here? World metres. */
export const tripAt = (by: By, x: number, y: number) => (up(x) ? (by === 'car' ? Math.hypot(x - PX - LEAVE[0], y - PY - LEAVE[1]) < 7 : Math.hypot(x - PX - STAND[0], y - PY - STAND[1]) < 6) : by === 'car' ? Math.abs(x - TOWN_END.x) < 6 && y < TOWN_END.y + 6 : by === 'taxi' || Math.hypot(x - SHELTER[0], y - SHELTER[1]) < 4);
export const SEASON_OFF = 'На Пониква сега нема снег. Дојди пак во зима!';
/** Winter: from the first of December to the end of March. */
export const snowy = (now: number) => { const m = new Date(now).getMonth(); return m === 11 || m < 3; };

/** How hard it snows up there, 0 to 1; the same for everybody. */
export const snowfall = (now: number) => { const m = now / 60_000; return Math.max(0, Math.min(1, (Math.sin((m / 34) * 2 * Math.PI) + 0.45 * Math.sin((m / 13) * 2 * Math.PI) - 0.15) * 0.9)); };

/* ---------- sledging ---------- */
/** 1 pulls a sledge along, 2 sits on it, 3 is pulled up by the lift, 4 sits behind somebody. */
export type Sled = 1 | 2 | 3 | 4;
export const LIFT_SPEED = 8.5, FAST = 21;
/** What a run pays, by the seconds it took, and how many runs a day do so. */
export const PRIZE = (ms: number): [number, number] => (ms < 17_000 ? [40, 20] : ms < 20_000 ? [25, 14] : [15, 9]), PAID = 8;
export interface Slide { v: number; a: number; /** metres above the snow, and how fast that grows */ h: number; vh: number }
/**
 * One step on the sledge from x, y (world metres): the hill pulls, the snow holds back a little, the air more the faster it goes. steer: -1 left
 * to 1 right, brake: feet down. a: 0 south, a quarter east, like everybody's.
 */
export function sledge(s: Slide, x: number, y: number, dt: number, steer: number, brake: boolean, push = false) {
  const fx = Math.sin(s.a), fy = Math.cos(s.a), fall = (hillAt(x - fx * 1.5, y - fy * 1.5) - hillAt(x + fx * 1.5, y + fy * 1.5)) / 3, g = groundAt(x, y), hold = g === 2 ? 0.22 : g === 1 ? 2.4 : 0.75;
  if (s.h <= 0) {
    // Across the slope the hill turns the nose downwards by itself
    const side = (hillAt(x - fy, y + fx) - hillAt(x + fy, y - fx)) / 2; s.a += (steer * -1.5 * Math.min(1, s.v / 3) / (1 + s.v / 16) + side * 0.9) * dt;
    s.v += (12.2 * fall - hold - 0.0027 * s.v * s.v - Math.abs(steer) * 0.03 * s.v - (brake ? 5.5 : 0) + (push && s.v < 2.6 ? 3.2 : 0) - (y - PY < FINISH.y - 1 && s.v > 2 ? (4.5 + 0.45 * s.v) * Math.min(1, (s.v - 2) / 2) : 0)) * dt; // behind the finish the snow is deep and soft s.v = Math.max(0, Math.min(FAST, s.v));
    const lx = x - PX, ly = y - PY, j = s.v > 5 && JUMPS.find((q) => Math.abs(lx - q.x) < q.half && Math.abs(ly - q.y) < 0.7); if (j) { s.vh = Math.min(4.6, 1 + s.v * 0.2) * (j.high / 0.6); s.h = 0.02; }
  } else { s.vh -= 9.8 * dt; s.a += steer * -0.5 * dt; }
  if (s.vh || s.h > 0) { s.h += s.vh * dt; if (s.h <= 0) { s.h = 0; s.vh = 0; } }
  return { x: x + Math.sin(s.a) * s.v * dt, y: y + Math.cos(s.a) * s.v * dt };
}
/** A spot on the way up, t from 0 to 1; world metres. */
export const onLift = (t: number) => ({ x: LIFT[0][0] + (LIFT[1][0] - LIFT[0][0]) * t + PX, y: LIFT[0][1] + (LIFT[1][1] - LIFT[0][1]) * t + PY });
export const LIFT_LONG = Math.hypot(LIFT[1][0] - LIFT[0][0], LIFT[1][1] - LIFT[0][1]);
/** Did a step from y0 to y1 at this x cross the line downhill? World metres. */
export const crossed = (l: { x: number; y: number; half: number }, x: number, y0: number, y1: number) => Math.abs(x - PX - l.x) < l.half && y0 - PY >= l.y && y1 - PY < l.y;

export type PonikvaAsk = { t: 'trip'; by: By; /** back to town */ home?: boolean } | { t: 'sled'; do: 'take' | 'ride' | 'pull' | 'lift' | 'leave' } | { t: 'sled'; do: 'behind'; who: string } | { t: 'sled'; do: 'done'; ms: number };
export type PonikvaTold =
  /** on the road: where I come out, and in which car */
  | { t: 'trip'; x: number; y: number; d: 0 | 1 | 2 | 3; by: By; home: boolean; /** where the car stands then */ car?: [number, number, number, number] }
  /** a run is over */
  | { t: 'sledged'; id: string; name: string; ms: number; /** my own best, and the one of the whole town */ best?: boolean; record?: boolean; top?: { ms: number; name: string } };
