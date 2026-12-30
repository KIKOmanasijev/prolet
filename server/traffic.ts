/** Moves the cars nobody sits in: the ones that drive around town by themselves, and whatever was hit and slides away. */
import { crashes, inCar, type Car } from '../shared/cars.js';
import { DRIVERS, FIRST, ways } from '../shared/traffic.js';
import type { World } from '../shared/world.js';

interface Slide { vx: number; vy: number; spin: number; /** rolls on by itself: forwards or backwards, and who got out of it */ dir?: number; by?: string }
/** A car that rolled on alone hit something, or came to rest. */
export interface End { car: Car; by: string; /** how fast it still was, 0 at rest */ v: number; o?: Car; vx: number; vy: number }
const DRAG = 2.2;
interface Driver { car: Car; way: (typeof ways)[number]; /** metres along it */ at: number; /** pushed off it by this much */ ox: number; oy: number; oa: number; /** shocked until */ wait: number; /** has not moved since */ stuck: number; /** a player took it: when somebody last sat in it */ taken?: number }
/** So long after the last player got out, whoever it belongs to drives on. */
const BACK = 90_000;
const CRUISE = 11, GAS = 2.6, BRAKE = 9, WIDE = 0.85;
const turn = (a: number) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

export class Traffic {
  private drivers: Driver[];
  private slides = new Map<number, Slide>();
  constructor(private world: World, private cars: Car[], private now: () => number, private dice: () => number = Math.random) {
    this.drivers = DRIVERS.map(({ way, at }, i) => ({ car: cars[FIRST + i], way: ways[way], at, ox: 0, oy: 0, oa: 0, wait: 0, stuck: 0 }));
  }
  /** Something hits a car nobody drives: it is pushed that way, metres a second. */
  hit(c: Car, vx: number, vy: number, spin: number) {
    this.slides.set(c.id, { vx, vy, spin });
    const d = this.drivers[c.id - FIRST]; if (d) d.wait = this.now() + 3500;
  }
  /** The driver got out and it rolls on, v metres a second. */
  roll(c: Car, v: number, by: string) { this.slides.set(c.id, { vx: Math.sin(c.a) * v, vy: -Math.cos(c.a) * v, spin: 0, dir: Math.sign(v), by }); }
  /** Does a player have it, or did one leave it somewhere? */
  taken(id: number) { return this.drivers[id - FIRST]?.taken !== undefined; }
  /** Somebody takes it over from whoever drives. */
  take(id: number) { const d = this.drivers[id - FIRST]; if (d) { this.slides.delete(id); d.taken = this.now(); d.car.v = 0; } }
  /** Towed: back to whoever it belongs to. */
  giveBack(id: number, people: { x: number; y: number }[]) { const d = this.drivers[id - FIRST]; return !!d && this.elsewhere(d, people); }
  /** What became of the ones that rolled on, since it was asked last. */
  ends: End[] = [];
  private rolls(id: number, s: Slide, dt: number) {
    // In small steps, so that it cannot jump over a lamp
    const c = this.cars[id], v = Math.hypot(s.vx, s.vy), n = Math.ceil((v * dt) / 0.5), left = Math.max(0, v - DRAG * dt), k = left / (v || 1);
    const end = (hit: number, o?: Car) => { this.slides.delete(id); c.v = 0; this.ends.push({ car: c, by: s.by!, v: hit, o, vx: s.vx, vy: s.vy }); };
    for (let i = 0; i < n; i++) {
      const x = c.x + (s.vx * dt) / n, y = c.y + (s.vy * dt) / n;
      if (crashes(this.world, this.cars, id, x, y, c.a)) return end(v, this.cars.find((o) => o.id !== id && Math.hypot(o.x - x, o.y - y) < 6 && crashes(this.world, [o], id, x, y, c.a) && !crashes(this.world, [], id, x, y, c.a)));
      c.x = x; c.y = y;
    }
    s.vx *= k; s.vy *= k; c.v = left * s.dir!; if (left < 0.3) end(0);
  }
  /** Gives the cars that moved. `held`: cars with somebody in them; `people`: those on foot. */
  step(dt: number, held: Set<number>, people: { x: number; y: number }[]): Car[] {
    const moved = new Set<Car>(), t = this.now();
    for (const [id, s] of this.slides) {
      if (s.by !== undefined && !held.has(id)) { this.rolls(id, s, dt); moved.add(this.cars[id]); continue; }
      const c = this.cars[id], v = Math.hypot(s.vx, s.vy), x = c.x + s.vx * dt, y = c.y + s.vy * dt, a = (c.a + s.spin * dt + 2 * Math.PI) % (2 * Math.PI), k = Math.max(0, 1 - (7 * dt) / Math.max(v, 0.01));
      if (held.has(id) || v < 0.4 || crashes(this.world, this.cars, id, x, y, a)) { this.slides.delete(id); c.v = 0; moved.add(c); continue; }
      Object.assign(c, { x, y, a, v: 0 }); s.vx *= k; s.vy *= k; s.spin *= k; moved.add(c);
    }
    for (const d of this.drivers) {
      if (held.has(d.car.id)) { d.taken = t; continue; }
      if (d.taken !== undefined) { if (!this.slides.has(d.car.id) && t - d.taken > BACK) this.elsewhere(d, people); continue; }
      const c = d.car, w = d.way, here = (m: number) => (Math.floor(m) % w.n + w.n) % w.n;
      if (this.slides.has(c.id)) { const i = here(d.at); d.ox = c.x - w.x[i]; d.oy = c.y - w.y[i]; d.oa = turn(c.a - w.a[i]); d.stuck = t; continue; }
      // As fast as the bend ahead allows, and never into anybody
      const bend = Math.abs(turn(w.a[here(d.at + 9)] - w.a[here(d.at)])), far = 5 + (c.v * c.v) / (2 * 6);
      let want = t < d.wait ? 0 : CRUISE * Math.max(0.32, 1 - bend * 0.75);
      const near = this.cars.filter((o) => o !== c && Math.abs(o.x - c.x) < far + 6 && Math.abs(o.y - c.y) < far + 6), feet = people.filter((p) => Math.abs(p.x - c.x) < far + 4 && Math.abs(p.y - c.y) < far + 4);
      // Two of them who wait for each other would wait for ever, so after a moment they only mind the others
      const patient = !d.stuck || t - d.stuck < 900 + (c.id - FIRST) * 200;
      // Where two ways become one, the one in front goes first
      const fx = Math.sin(c.a), fy = -Math.cos(c.a), ahead = (o: Car) => { const k = (o.x - c.x) * fx + (o.y - c.y) * fy; return k > 0.6 || (k > -0.6 && o.id < c.id); };
      if (near.length || feet.length) for (let m = 2.4; m <= far + 2; m += 0.8) {
        const i = here(d.at + m), x = w.x[i], y = w.y[i];
        if (near.some((o) => (o.id < FIRST || this.taken(o.id) || (patient && ahead(o))) && inCar(o, x, y, WIDE)) || feet.some((p) => Math.hypot(p.x - x, p.y - y) < 1.5)) { want = Math.min(want, m < 4.2 ? 0 : Math.sqrt(2 * 5 * (m - 4.2))); break; }
      }
      const was = c.v; c.v = want > c.v ? Math.min(want, c.v + GAS * dt) : Math.max(want, c.v - BRAKE * dt); if (c.v < 0.15 && want < 0.15) c.v = 0;
      if (c.v > 0) d.stuck = 0; else d.stuck ||= t;
      if (d.stuck && t - d.stuck > 25_000) this.elsewhere(d, people);
      if (c.v === 0 && was === 0 && d.stuck && t - d.stuck > 300) continue;
      d.at = (d.at + c.v * dt) % w.n;
      const k = Math.max(0, 1 - c.v * dt * 0.25); d.ox *= k; d.oy *= k; d.oa *= k;
      const i = here(d.at), j = (i + 1) % w.n, f = d.at - Math.floor(d.at);
      c.x = w.x[i] + (w.x[j] - w.x[i]) * f + d.ox; c.y = w.y[i] + (w.y[j] - w.y[i]) * f + d.oy; c.a = (w.a[i] + turn(w.a[j] - w.a[i]) * f + d.oa + 4 * Math.PI) % (2 * Math.PI);
      moved.add(c);
    }
    return [...moved];
  }
  /** The way has been shut for long: they turn up at another place, where nobody looks. */
  private elsewhere(d: Driver, people: { x: number; y: number }[]): boolean {
    const c = d.car, i = Math.floor(this.dice() * d.way.n), x = d.way.x[i], y = d.way.y[i];
    if ([...people, ...this.cars.filter((o) => o !== c && o.id >= FIRST)].some((p) => Math.hypot(p.x - x, p.y - y) < ('id' in p ? 12 : 70)) || people.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 25) || crashes(this.world, this.cars, c.id, x, y, d.way.a[i])) return false;
    Object.assign(d, { at: i, ox: 0, oy: 0, oa: 0, stuck: 0, taken: undefined }); c.v = 0; return true;
  }
}
