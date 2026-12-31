/** Moves the cars nobody sits in: the ones that drive around town by themselves, and whatever was hit and slides away. */
import { depth, halfOf } from '../shared/bulk.js';
import { crashes, type Car } from '../shared/cars.js';
import { DRIVERS, FIRST, ways } from '../shared/traffic.js';
import { WEST_RING } from '../shared/vlahov.js';
import { OX, OY, type World } from '../shared/world.js';

interface Slide { vx: number; vy: number; spin: number; /** rolls on by itself: forwards or backwards, and who got out of it */ dir?: number; by?: string }
/** A car that rolled on alone hit something, or came to rest. */
export interface End { car: Car; by: string; /** how fast it still was, 0 at rest */ v: number; o?: Car; vx: number; vy: number }
const DRAG = 2.2;
interface Driver { car: Car; way: (typeof ways)[number]; /** metres along it */ at: number; /** pushed off it by this much */ ox: number; oy: number; oa: number; /** shocked until */ wait: number; /** has not moved since */ stuck: number; /** metres to the right of its way, to let somebody pass */ side: number; /** a player took it: when somebody last sat in it */ taken?: number }
/** So long after the last player got out, whoever it belongs to drives on. */
const BACK = 90_000;
const CRUISE = 11, GAS = 2.6, BRAKE = 9;
/** A siren: heard so far away; how far to the right one goes for it, how quickly, and how slowly one drives there, metres and seconds. */
const YIELD = { hears: 55, side: 1.7, by: 1.5, slow: 2.2 };
/** Whoever is on the roundabout at ул. Димитар Влахов goes before those who come to it. */
const onRing = (c: Car) => Math.hypot(c.x - OX - WEST_RING.x, c.y - OY - WEST_RING.y) < WEST_RING.r + WEST_RING.road;
const turn = (a: number) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

export class Traffic {
  private drivers: Driver[];
  private slides = new Map<number, Slide>();
  constructor(private world: World, private cars: Car[], private now: () => number, private dice: () => number = Math.random) {
    this.drivers = DRIVERS.map(({ way, at }, i) => ({ car: cars[FIRST + i], way: ways[way], at, ox: 0, oy: 0, oa: 0, wait: 0, stuck: 0, side: 0 }));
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
      if (crashes(this.world, this.cars, id, x, y, c.a)) return end(v, this.cars.find((o) => o.id !== id && Math.hypot(o.x - x, o.y - y) < 6 && crashes(this.world, [o], id, x, y, c.a, c.color) && !crashes(this.world, [], id, x, y, c.a, c.color)));
      c.x = x; c.y = y;
    }
    s.vx *= k; s.vy *= k; c.v = left * s.dir!; if (left < 0.3) end(0);
  }
  /** Gives the cars that moved. `held`: cars with somebody in them; `people`: those on foot. */
  step(dt: number, held: Set<number>, people: { x: number; y: number }[], /** a police car with its siren on */ siren?: Car): Car[] {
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
      const way = siren && siren !== c ? this.yields(c, siren) : null; let aside = way === 'aside' ? YIELD.side : 0;
      if (way === 'wait') want = 0; else if (way === 'aside') want = Math.min(want, d.side > 0.7 ? YIELD.slow : CRUISE * 0.6);
      const near = this.cars.filter((o) => o !== c && Math.abs(o.x - c.x) < far + 8 && Math.abs(o.y - c.y) < far + 8), feet = people.filter((p) => Math.abs(p.x - c.x) < far + 4 && Math.abs(p.y - c.y) < far + 4);
      const mine = halfOf(c.color), room = (m: number) => { want = Math.min(want, m < 1.4 ? 0 : Math.sqrt(2 * 5 * (m - 1.4))); }, spot = (e: Driver, m: number) => { const i = (Math.floor(e.at + m) % e.way.n + e.way.n) % e.way.n; return { x: e.way.x[i], y: e.way.y[i], a: e.way.a[i] }; };
      // Those who come from another street and want the same place: whoever is nearer to it goes first
      const others = near.flatMap((o) => { const e = this.drivers[o.id - FIRST]; return e && e.way !== w && e.taken === undefined && !held.has(o.id) && !this.slides.has(o.id) && t >= e.wait && (!e.stuck || t - e.stuck < 4000) ? [{ e, half: halfOf(o.color), id: o.id }] : []; });
      // Where the two ways touch, only one is let in. Metres to there, for me and for them
      for (const { e, half, id } of others) {
        const theirs = Array.from({ length: 15 }, (_, k) => spot(e, k)); let m = -1, k = 99;
        for (let i = 0; i <= far + 2; i++) { const at = spot(d, i), j = theirs.findIndex((q) => Math.abs(q.x - at.x) < 6 && Math.abs(q.y - at.y) < 6 && depth(at, mine, q, half) + 0.25 > 0); if (j < 0) { if (m >= 0) break; continue; } if (m < 0) m = i; k = Math.min(k, j); }
        const first = +onRing(e.car) - +onRing(c); if (m >= 0 && (first && m ? first > 0 : k < m || (k === m && id < c.id))) room(m);
      }
      // Along parked cars there is little room, and the way never changes; behind others that drive it keeps its distance
      if (near.length || feet.length) scan: for (let m = 1; m <= far + 2; m += 1) {
        const at = spot(d, m), f = Math.max(0, 1 - m * 0.25); at.x += d.ox * f + Math.cos(at.a) * d.side; at.y += d.oy * f + Math.sin(at.a) * d.side;
        if (feet.some((p) => Math.hypot(p.x - at.x - Math.sin(at.a) * mine[0], p.y - at.y + Math.cos(at.a) * mine[0]) < 1.5)) { room(m - 1.2); break; }
        for (const o of near) { const gap = o.v || (o.id >= FIRST && !this.taken(o.id) && this.drivers[o.id - FIRST]?.way === w) ? 0.3 : 0.02, half = halfOf(o.color), deep = depth(at, mine, o, half) + gap; if (deep > 0 && deep > depth(c, mine, o, half) + gap + 0.01) { room(m); break scan; } } // away from somebody is always fine
      }
      const was = c.v; c.v = want > c.v ? Math.min(want, c.v + GAS * dt) : Math.max(want, c.v - BRAKE * dt); if (c.v < 0.15 && want < 0.15) c.v = 0;
      if (c.v === 0) d.stuck ||= t;
      if (d.stuck && t - d.stuck > 15_000) this.elsewhere(d, people);
      if (c.v === 0 && was === 0 && d.stuck && t - d.stuck > 300) continue;
      const to = (d.at + c.v * dt) % w.n, k = Math.max(0, 1 - c.v * dt * 0.25), ox = d.ox * k, oy = d.oy * k, oa = d.oa * k;
      const i = here(to), j = (i + 1) % w.n, f = to - Math.floor(to), dir = w.a[i] + turn(w.a[j] - w.a[i]) * f;
      const place = (side: number) => ({ x: w.x[i] + (w.x[j] - w.x[i]) * f + ox + Math.cos(dir) * side, y: w.y[i] + (w.y[j] - w.y[i]) * f + oy + Math.sin(dir) * side, a: (dir + oa + Math.atan2(side - d.side, Math.max(0.05, c.v * dt)) * 0.8 + 4 * Math.PI) % (2 * Math.PI) });
      // To the side only while it rolls, and only where nobody stands and nothing is parked; back again the same way
      if (aside !== d.side) {
        const by = Math.min(YIELD.by * dt, c.v * dt * 0.35, Math.abs(aside - d.side)); aside = d.side + Math.sign(aside - d.side) * by; const q = place(aside);
        if (crashes(this.world, [], c.id, q.x, q.y, q.a) || near.some((o) => { const deep = depth(q, mine, o, halfOf(o.color)) + 0.15; return deep > 0 && deep > depth(c, mine, o, halfOf(o.color)) + 0.15; }) || feet.some((p) => Math.hypot(p.x - q.x, p.y - q.y) < mine[0] + 0.6)) aside = d.side;
      }
      const next = place(aside);
      // Whatever it had in mind: not into another car
      if (near.some((o) => { const deep = depth(next, mine, o, halfOf(o.color)); return deep > 0 && deep > depth(c, mine, o, halfOf(o.color)); })) { if (c.v) moved.add(c); c.v = 0; d.stuck ||= t; continue; }
      d.at = to; d.side = aside; d.ox = ox; d.oy = oy; d.oa = oa; Object.assign(c, next); if (c.v > 0.3) d.stuck = 0;
      moved.add(c);
    }
    return [...moved];
  }
  /** Somebody comes with a siren: to the side for whoever comes along the same street, and wait for whoever crosses. */
  private yields(c: Car, s: Car): 'aside' | 'wait' | null {
    const dx = s.x - c.x, dy = s.y - c.y, d = Math.hypot(dx, dy); if (d > YIELD.hears) return null;
    const ahead = dx * Math.sin(c.a) - dy * Math.cos(c.a), beside = Math.abs(dx * Math.cos(c.a) + dy * Math.sin(c.a)), same = Math.cos(s.a - c.a);
    if (same > 0.6) return ahead < 7 && beside < 13 ? 'aside' : null; // it is past, or in another street
    if (same < -0.6) return ahead > -7 && beside < 13 ? 'aside' : null;
    // Across: does it come to where I am going?
    const to = -(dx * Math.sin(s.a) - dy * Math.cos(s.a)), off = Math.abs(dx * Math.cos(s.a) + dy * Math.sin(s.a)); return to > 0 && to < 40 && off < 14 && off > 3.5 && Math.abs(s.v) > 2 ? 'wait' : null;
  }
  /** The way has been shut for long: they turn up at another place, where nobody looks. */
  private elsewhere(d: Driver, people: { x: number; y: number }[]): boolean {
    const c = d.car, i = Math.floor(this.dice() * d.way.n), x = d.way.x[i], y = d.way.y[i];
    if ([...people, ...this.cars.filter((o) => o !== c && o.id >= FIRST)].some((p) => Math.hypot(p.x - x, p.y - y) < ('id' in p ? 12 : 70)) || people.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 25) || crashes(this.world, this.cars, c.id, x, y, d.way.a[i])) return false;
    Object.assign(d, { at: i, ox: 0, oy: 0, oa: 0, side: 0, stuck: 0, taken: undefined }); c.v = 0; return true;
  }
}
