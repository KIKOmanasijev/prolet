/** Mopeds and whoever rides them, for both views: how far they lean, where the riders sit, the horn. Players and residents use the same. */
import type { Actor, Scene } from './render.js';
import { isMoped, leanOf, MOPED, paintOf, WORK_MOPED } from '../shared/moped.js';
import { outlined, sprite, type Canvas } from './canvas.js';

export type SceneCar = NonNullable<Scene['cars']>[number];
/** What the pictures need to know of a moped beside where it is. lean: to the right, steer: the front wheel to the right, both in radians; rolled: metres; v: m/s. */
export interface MopedLook { lean: number; steer: number; rolled: number; v: number; box: boolean; /** somebody is on it */ ridden: boolean }
/** Somebody on a moped, 0 in front and 1 behind. */
export interface Astride { seat: 0 | 1; lean: number; steer: number; v: number }
/** Who sits on it: any actor, only the place is worked out here. */
export type Rider = Pick<Actor, 'id' | 'name' | 'outfit'> & Partial<Actor>;
/** Metres behind the middle of the moped, and how high they sit. */
export const SEAT_AT = [0.17, 0.5] as const, SEAT_UP = 0.79;
const HELMETS = ['#e9e6dc', '#c8362c', '#2f6fa8', '#e2a92a', '#30343a', '#5d9c78'];
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

interface Seen { x: number; y: number; a: number; at: number; v: number; turn: number; steer: number; lean: number; rolled: number; /** lies on its side since */ down: number }
/** How it stands alone: on its stand, with the handlebar turned. */
export const PARKED: MopedLook = { lean: -0.16, steer: -0.4, rolled: 0, v: 0, box: false, ridden: false };
const LIES = 9000;

export class Mopeds {
  private seen = new Map<number, Seen>();
  /** Everybody was thrown off it: it lies there until somebody gets on, or picks it up. */
  fell(id: number, now: number) { const s = this.seen.get(id); if (s) s.down = now; }
  /**
   * One moped with its riders, for a picture at `now` (ms): put `car` into the cars of the scene and `actors` to its actors, in the map view and in 3D alike.
   * a: heading, 0 is north; color: from mopedColor() or WORK_MOPED; box: with the box for deliveries, always there on a work moped. Call it for every picture with the same id: it leans by how it moves.
   */
  show(m: { id: number; x: number; y: number; a: number; color: number; box?: boolean; names?: string; mine?: boolean; talking?: boolean; lights?: boolean }, riders: Rider[], now: number): { car: SceneCar; actors: Actor[] } {
    let s = this.seen.get(m.id); const dt = s ? (now - s.at) / 1000 : 0;
    if (!s || dt > 0.6 || Math.hypot(m.x - s.x, m.y - s.y) > 6) this.seen.set(m.id, (s = { x: m.x, y: m.y, a: m.a, at: now, v: 0, turn: 0, steer: 0, lean: PARKED.lean, rolled: 0, down: s?.down ?? -1e9 }));
    else if (dt > 0) {
      const go = (m.x - s.x) * Math.sin(m.a) - (m.y - s.y) * Math.cos(m.a), turn = Math.atan2(Math.sin(m.a - s.a), Math.cos(m.a - s.a)) / dt, k = 1 - Math.exp(-dt * 9);
      s.v += (go / dt - s.v) * k; s.turn += (turn - s.turn) * k; s.rolled += go; Object.assign(s, { x: m.x, y: m.y, a: m.a, at: now });
    }
    const ridden = riders.length > 0, slow = Math.abs(s.v) < 0.7; if (ridden) s.down = -1e9;
    const lies = now - s.down < LIES, k = 1 - Math.exp(-dt * (lies ? 14 : 8)), lean = lies ? 1.3 : !ridden ? PARKED.lean : slow ? -0.07 : leanOf(s.v, s.turn) * 1.12;
    s.lean += (lean - s.lean) * k; s.steer += ((!ridden ? PARKED.steer : slow ? -0.1 : Math.max(-0.5, Math.min(0.5, Math.atan((MOPED.base * s.turn) / Math.max(1.5, Math.abs(s.v)))))) - s.steer) * k;
    const look: MopedLook = { lean: s.lean, steer: s.steer, rolled: s.rolled, v: s.v, box: m.color === WORK_MOPED || !!m.box, ridden }, angle = Math.PI - m.a;
    return {
      car: { id: m.id, x: m.x, y: m.y, a: m.a, color: m.color, names: m.names ?? '', mine: !!m.mine, talking: !!m.talking, lights: m.lights ?? ridden, moped: look },
      actors: riders.slice(0, look.box ? 1 : 2).map((r, i): Actor => ({
        frame: 0, seat: null, atTable: false, mic: false, talking: false, ...r, outfit: { ...r.outfit, helmet: m.color === WORK_MOPED ? HELMETS[0] : HELMETS[hash(r.id) % HELMETS.length] },
        anim: 'sit', heading: ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8, angle, x: m.x - Math.sin(m.a) * SEAT_AT[i], y: m.y + Math.cos(m.a) * SEAT_AT[i], ride: { seat: i as 0 | 1, lean: s.lean, steer: s.steer, v: s.v },
      })),
    };
  }
}

/** A thin, slightly offended horn. */
export function beep(rate: number): Float32Array<ArrayBuffer> {
  const n = Math.floor(rate * 0.34), out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / rate, w = 2 * Math.PI * (468 + 14 * Math.sin(t * 60)) * t; out[i] = Math.tanh(Math.sin(w) * 1.6 + Math.sin(w * 1.262) * 0.8 + Math.sin(w * 3) * 0.3) * 0.26 * Math.min(1, i / 260, (n - i) / 900); }
  return out;
}
let icon: Canvas | null = null;
export const hornIcon = () => (icon ??= outlined(sprite(13, 11, (r) => { r(0, 4, 3, 3, '#33323c'); r(3, 4, 3, 3, '#e2a92a'); r(6, 3, 2, 5, '#f2c24a'); r(8, 1, 2, 9, '#ffe57a'); r(11, 2, 2, 1, '#ffffff'); r(11, 5, 2, 1, '#ffffff'); r(11, 8, 2, 1, '#ffffff'); })));

/* ---------- the map view ---------- */

type P3 = [number, number, number];
/** x to the right, y up, z backwards, in metres; half as thick; colour, or null for the paint. In front of the rider's legs: steered. */
const TYRE = '#1b1b1f', DARK = '#2b2b31', STEEL = '#a9adb3';
const PARTS: [P3, P3, number, string | null, boolean?][] = [
  [[0, 0.12, 0.62], [0, 0.33, 0.62], 0.1, TYRE], [[0, 0.22, 0.52], [0, 0.22, 0.72], 0.1, TYRE], [[0, 0.22, 0.62], [0, 0.22, 0.62], 0.05, STEEL], [[0.13, 0.24, 0.4], [0.13, 0.26, 0.82], 0.035, STEEL],
  [[0, 0.3, 0.02], [0, 0.3, -0.34], 0.15, DARK], [[0, 0.5, 0.2], [0, 0.55, 0.72], 0.17, null], [[0, 0.72, 0.06], [0, 0.75, 0.7], 0.12, DARK], [[0, 0.56, 0.86], [0, 0.56, 0.86], 0.05, '#c2261f'],
  [[-0.14, 0.4, -0.38], [-0.1, 0.84, -0.44], 0.1, null], [[0.14, 0.4, -0.38], [0.1, 0.84, -0.44], 0.1, null], [[0, 0.36, -0.38], [0, 0.88, -0.45], 0.12, null],
  [[0, 0.12, -0.62], [0, 0.33, -0.62], 0.1, TYRE, true], [[0, 0.22, -0.72], [0, 0.22, -0.52], 0.1, TYRE, true], [[0, 0.44, -0.74], [0, 0.46, -0.54], 0.075, null, true],
  [[0, 0.93, -0.42], [0, 0.95, -0.54], 0.1, null, true], [[0, 0.95, -0.6], [0, 0.95, -0.6], 0.065, '#f6efcf', true], [[-0.31, 1, -0.38], [0.31, 1, -0.38], 0.03, DARK, true], [[-0.29, 1.18, -0.4], [-0.29, 1.18, -0.4], 0.05, STEEL, true], [[0.29, 1.18, -0.4], [0.29, 1.18, -0.4], 0.05, STEEL, true],
];
const BOX: [P3, P3, number, string | null][] = [[[0, 0.86, 0.6], [0, 0.86, 0.72], 0.21, '#d9611e'], [[0, 1.06, 0.6], [0, 1.06, 0.72], 0.21, '#efe6cf']];
/** The same moped in the map view, in slices from back to front, so that whoever sits on it is in between. tile: pixels in a metre; rise: how far up the screen a metre up is. */
export function mopedItems(m: { x: number; y: number; a: number; color: number; moped?: MopedLook }, tile: number, rise: number): { x: number; y: number; draw: (c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => void }[] {
  if (!isMoped(m.color)) return [];
  const l = m.moped ?? PARKED, paint = paintOf(m.color), s = Math.sin(m.a), k = Math.cos(m.a), sl = Math.sin(l.lean), cl = Math.cos(l.lean), ss = Math.sin(l.steer), cs = Math.cos(l.steer);
  const at = ([x, y, z]: P3, steers?: boolean): P3 => { if (steers) { const q = z + 0.5; [x, z] = [x * cs - q * ss, q * cs + x * ss - 0.5]; } const u = x * cl + y * sl, h = Math.max(0, y * cl - x * sl); return [m.x + u * k - z * s, m.y + u * s + z * k, h]; };
  const list = [...PARTS, ...(l.box ? BOX : [])].map(([a, b, r, col, st]) => { const p = at(a, st), q = at(b, st); return { p, q, r, col: col ?? paint, deep: (p[1] + q[1]) / 2 + ((p[2] + q[2]) / 2) * 0.02 }; }).sort((a, b) => a.deep - b.deep);
  const half = (part: typeof list) => (c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => {
    c.save(); c.lineCap = 'round'; const line = (o: (typeof list)[number], more: number, col: string, up = 0) => { c.strokeStyle = col; c.lineWidth = Math.max(1, o.r * 2 * tile + more); c.beginPath(); c.moveTo(o.p[0] * tile, (o.p[1] - o.p[2] * rise) * tile - up); c.lineTo(o.q[0] * tile + 0.01, (o.q[1] - o.q[2] * rise) * tile - up); c.stroke(); };
    for (const o of part) line(o, 1.6, 'rgba(18,14,34,.8)'); for (const o of part) { line(o, 0, o.col); if (o.r > 0.07) line({ ...o, r: o.r * 0.42 }, 0, 'rgba(255,255,255,.2)', o.r * tile * 0.42); } c.restore();
  };
  const mid = m.y + k * SEAT_AT[0], back = list.filter((o) => o.deep <= mid), front = list.filter((o) => o.deep > mid); return [{ x: m.x, y: mid - 0.45, draw: half(back) }, { x: m.x, y: mid + 0.45, draw: half(front) }];
}
