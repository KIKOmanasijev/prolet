/**
 * The resident who brings food by phone, on foot. Only how he moves: a way, how far along it, and how fast. He waits for cars, walks around whoever stands in the way, and
 * nobody can hold him for long. Told only when he starts, stops or takes another way; where he is in between everybody works out from the clock (runAt in shared/crews.ts).
 */
import { HALF } from '../shared/cars.js';
import { FOLK, lengthOf, runAt, type Run } from '../shared/crews.js';
import { idx, OX, OY, T, type World } from '../shared/world.js';
import { wayTo } from './paths.js';

type Pt = [number, number];
interface Box { x: number; y: number; a: number; v: number }
export interface Street { world: World; now(): number; /** those on foot */ feet(): { x: number; y: number }[]; cars(): Box[]; /** something changed: tell everybody */ told(): void }
export const COURIER = FOLK.findIndex((f) => f.p === 'courier');
/** Metres a second with food in his hands, and on the way back; the longest way he takes, in ms; ms at the door; how long he waits for somebody before he goes around them, or squeezes past. */
export const PACE = { out: 4.2, back: 2.6, most: 100_000, door: 2600, around: 1800, past: 6000, never: 45_000 };
const HOME: Pt = [FOLK[COURIER].way.at(-1)![0] + OX, FOLK[COURIER].way.at(-1)![1] + OY], BAR: Pt = [OX + 9.5, OY + 3.5];
interface Trip { stage: 'fetch' | 'out' | 'door' | 'back'; food: number; to: Pt[]; there(): void; until: number; /** waits since, and for what */ held?: number; car?: boolean; /** squeezes past until */ past?: number; turned: number }

/** Would a body here touch this car? */
function inCar(c: Box, x: number, y: number, room: number, ms = 0) {
  const cx = c.x + Math.sin(c.a) * c.v * (ms / 1000), cy = c.y - Math.cos(c.a) * c.v * (ms / 1000), dx = x - cx, dy = y - cy; return Math.abs(dx * Math.sin(c.a) - dy * Math.cos(c.a)) < HALF.l + room && Math.abs(dx * Math.cos(c.a) + dy * Math.sin(c.a)) < HALF.w + room;
}

export class Courier {
  run: Run | null = null; private trip: Trip | null = null;
  constructor(private h: Street) {}
  /** Where he is, for the cars that have to stop for him. */
  get feet() { return this.run ? [runAt(this.run, this.h.now())] : []; }
  private go(way: Pt[], v: number, more: Partial<Run> = {}) { this.run = { way, at: this.h.now(), done: 0, v, ...more }; this.h.told(); }
  /** Food for this door: how many ms he will need, or nothing when he is away or it is too far. `there` is called once, at the door. */
  takes(to: { x: number; y: number }, food: number, there: () => void): number | undefined {
    if (this.trip) return undefined; const { world } = this.h, bar = wayTo(world, { x: HOME[0], y: HOME[1] }, { x: BAR[0], y: BAR[1] }), out = bar && wayTo(world, { x: bar.at(-1)![0], y: bar.at(-1)![1] }, to); if (!bar || !out) return undefined;
    const ms = ((lengthOf(bar) + lengthOf(out)) / PACE.out) * 1000 + 1500; if (ms > PACE.most) return undefined;
    this.trip = { stage: 'fetch', food, to: out, there, until: 0, turned: 0 }; this.go(bar, PACE.out); return Math.round(ms);
  }
  /** Several times a second. */
  step() {
    const { h } = this, k = this.trip, r = this.run, t = h.now(); if (!k || !r) return;
    if (k.stage === 'door') { if (t >= k.until) { const at = r.way.at(-1)!, back = wayTo(h.world, { x: at[0], y: at[1] }, { x: HOME[0], y: HOME[1] }); k.stage = 'back'; if (!back) return this.home(); this.go(back, PACE.back); } return; }
    const at = runAt(r, t);
    if (at.far >= lengthOf(r.way) - 0.01) {
      if (k.stage === 'fetch') { k.stage = 'out'; return this.go(k.to, PACE.out, { food: k.food }); } if (k.stage === 'back') return this.home();
      k.stage = 'door'; k.until = t + PACE.door; this.go(r.way, 0, { done: at.far, food: k.food, says: 'Топло е, пријатно!' }); return k.there();
    }
    this.watch(k, r, at, t);
  }
  private home() { this.trip = this.run = null; this.h.told(); }
  /** What is in the way for the next steps? */
  private watch(k: Trip, r: Run, at: { x: number; y: number; far: number }, t: number) {
    const { h } = this, cars = h.cars().filter((c) => Math.abs(c.x - at.x) < 45 && Math.abs(c.y - at.y) < 45), feet = h.feet().filter((p) => Math.abs(p.x - at.x) < 14 && Math.abs(p.y - at.y) < 14), road = h.world.tiles[idx(Math.floor(at.x), Math.floor(at.y))] === T.Road, pace = k.stage === 'back' ? PACE.back : PACE.out; let car = false, body = false;
    for (let m = 0.5; m <= 4.5; m += 0.5) {
      const p = runAt({ ...r, done: at.far + m, v: 0, at: t }, t);
      if (m <= 2.5 && cars.some((c) => Math.abs(c.v) < 0.3 && inCar(c, p.x, p.y, 0.3))) car = true;
      if (!road && cars.some((c) => Math.abs(c.v) >= 0.3 && [0, 400, 800, 1200, 1600].some((ms) => inCar(c, p.x, p.y, 0.6, ms)))) car = true; // whoever is on the road already gets off it
      if (m <= 1.5 && !(k.past && t < k.past) && feet.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 0.75)) body = true;
    }
    if (!car && !body) { k.held = undefined; if (!r.v) this.go(r.way, pace, { done: at.far, food: r.food }); return; }
    if (k.held === undefined) k.held = t; if (r.v) return this.go(r.way, 0, { done: at.far, food: r.food, ...(body && { says: 'Извини, само да поминам!' }) });
    if (t - k.held > PACE.never) return this.home(); // walled in: the food comes without him, see orders.ts
    if (body && !car && t - k.held > PACE.past) { k.past = t + 3000; return; }
    if (t - k.held > PACE.around && t - k.turned > 2000) {
      k.turned = t; const end = r.way.at(-1)!, way = wayTo(h.world, at, { x: end[0], y: end[1] }, (x, y) => feet.some((q) => Math.hypot(q.x - x, q.y - y) < 0.95) || cars.some((c) => Math.abs(c.v) < 0.3 && inCar(c, x, y, 0.45))); if (!way) return; k.held = undefined; this.go(way, pace, { food: r.food });
    }
  }
}
