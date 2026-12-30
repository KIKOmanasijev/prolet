import type { Prop, Pt, Table } from './world.js';
import { homeAt } from './homes.js';
import { OX, OY } from './size.js';
import { BALL, PLUM, YOUNG } from './trees.js';

/** The trees of the park and the rows along the streets are old and tall; returns size and turn. */
export function stature(p: Prop): [number, number] {
  const q = Math.abs(Math.sin(p.x * 12.9 + p.y * 78.2)) % 1, x = p.x - OX, y = p.y - OY, old = (p.kind === 'tree' || p.kind === 'pine') && ((y < -8 && y > -118 && x > -34 && x < 46) || (x > -62 && x < -30 && y < 60) || (x > -24 && x < 0 && y > 0 && y < 66));
  return [(0.84 + q * 0.34) * (old && !(p.kind === 'tree' && (p.v === YOUNG || p.v === BALL || p.v === PLUM)) ? 1.38 : p.kind === 'tree' && x > 52 && x < 104 && y > 100 && y < 121 ? 1.7 : 1), q * 40]; // the last: as high as the fourth floor of the long block
}

/** Every radius has this much of the player in it. */
export const player = 0.28;
const treeRadius = [0.29, 0.17, 0.32, 0.25, 0.30, 0.34, 0.10, 0.25];
export type Shape = { low?: 'wall' | 'bench'; table?: number; x: number; y: number; c: number; s: number; halfWidth: number; halfDepth: number; radius: number };
const cell = (x: number, y: number) => Math.floor(x / 2) + 65536 * Math.floor(y / 2);

/** Rounded rectangles in local coordinates. A post is a rectangle with both sides zero. */
export class Footprints {
  private grid = new Map<number, Shape[]>(); /** each of them once */ readonly shapes: Shape[] = [];
  /** Furniture people put into their homes, by the room; see homes.ts. */ private loose = new Map<number, Shape[]>();
  furnish(room: number, blocks: [number, number, number, number, number][]) { if (!blocks.length) this.loose.delete(room); else this.loose.set(room, blocks.map(([x, y, a, halfWidth, halfDepth]) => ({ x, y, c: Math.cos(a), s: Math.sin(a), halfWidth, halfDepth, radius: player }))); }
  constructor(props: Prop[], tables: Table[], lamps: number[][] = [], ledges: [Pt, Pt][] = [], blocks: [number, number, number, number, number][] = []) {
    for (const [x, y, angle, w, d] of blocks) this.add(x, y, 0, angle, w, d);
    for (const p of props) {
      if (p.kind === 'lamp') this.add(p.x, p.y - 0.45, 0.16);
      if (p.kind === 'tree' || p.kind === 'pine') {
        const r = p.kind === 'tree' ? treeRadius[p.v % 8] : p.v === 3 || p.v % 2 === 0 ? 0.27 : 0.20;
        this.add(p.x, p.y - 0.45, r * stature(p)[0]);
      }
    }
    for (const [x, y] of lamps) this.add(OX + x, OY + y, 0.16);
    for (const t of tables) if (t.bench) this.add(t.x, t.y, 0, t.seats[0].a, 1.12, 0.30, 'bench', t.id);
    for (const [[ax, ay], [bx, by]] of ledges) {
      const length = Math.hypot(bx - ax, by - ay);
      this.add(OX + (ax + bx) / 2, OY + (ay + by) / 2, 0, Math.atan2(ay - by, bx - ax), length / 2, 0.21, 'wall');
    }
  }

  private add(x: number, y: number, r: number, angle = 0, halfWidth = 0, halfDepth = 0, low?: Shape['low'], table?: number) {
    const radius = r + player, extent = Math.hypot(halfWidth, halfDepth) + radius;
    const shape = { x, y, low, table, radius, halfWidth, halfDepth, s: Math.sin(angle), c: Math.cos(angle) }; this.shapes.push(shape);
    for (let i = Math.floor((x - extent) / 2); i <= Math.floor((x + extent) / 2); i++) {
      for (let j = Math.floor((y - extent) / 2); j <= Math.floor((y + extent) / 2); j++) {
        const key = i + 65536 * j, list = this.grid.get(key) ?? [];
        list.push(shape);
        this.grid.set(key, list);
      }
    }
  }

  contact(x: number, y: number, skip?: Shape) {
    const nearby = this.grid.get(cell(x, y)), room = this.loose.size ? homeAt(x, y, 0.5) : -1, all = room < 0 ? nearby : this.loose.get(room);
    if (!all) return;
    for (const p of all) {
      if (p === skip) continue;
      const a = x - p.x, b = y - p.y;
      const u = a * p.c - b * p.s, v = a * p.s + b * p.c;
      const dx = u - Math.max(-p.halfWidth, Math.min(p.halfWidth, u));
      const dy = v - Math.max(-p.halfDepth, Math.min(p.halfDepth, v));
      const d2 = dx * dx + dy * dy;
      if (d2 >= p.radius * p.radius) continue;
      if (!d2) {
        const out = (v < 0 ? -1 : 1) * (p.halfDepth + p.radius + 0.00001) - v;
        return { obstacle: p, x: x + p.s * out, y: y + p.c * out };
      }
      const k = (p.radius + 0.00001) / Math.sqrt(d2) - 1;
      return { obstacle: p, x: x + (dx * p.c + dy * p.s) * k, y: y + (dy * p.c - dx * p.s) * k };
    }
  }

  slide(x: number, y: number, dx: number, dy: number) {
    // Keep each step shorter than the player radius, even during a sprint boost.
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.20));
    const targetX = x + dx, targetY = y + dy;
    let touched = false;
    for (let i = 0; i < count; i++) {
      x += dx / count; y += dy / count;
      const hit = this.contact(x, y);
      if (hit) { touched = true; x = hit.x; y = hit.y; }
    }
    return touched ? { x, y } : { x: targetX, y: targetY };
  }
}
