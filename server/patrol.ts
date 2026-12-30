/** The town's own police: a meter that remembers how much somebody speeds, and a patrol car that comes for them when no player is on duty. */
import type { Car } from '../shared/cars.js';
import { LAW } from '../shared/jobs.js';
import { heats, STOP } from '../shared/heat.js';

/** 0 to 100 for everybody who drives: grows while they are too fast, and cools down slowly whatever they do. */
export class Heat {
  private all = new Map<string, { n: number; at: number; fast: boolean }>();
  constructor(private now: () => number) {}
  read(id: string) { const h = this.all.get(id); return h ? Math.max(0, h.n - (((this.now() - h.at) / 1000) * STOP.cools)) : 0; }
  /** They drive at v right now; gives the meter. */
  drive(id: string, v: number) {
    const t = this.now(), h = this.all.get(id), fast = Math.abs(v) > LAW.limit, dt = h ? Math.min(1.5, (t - h.at) / 1000) : 0;
    const n = Math.min(100, fast ? (h?.fast ? h.n + heats(Math.abs(v)) * dt : this.read(id)) : this.read(id));
    this.all.set(id, { n, at: t, fast }); return n;
  }
  set(id: string, n: number) { this.all.set(id, { n, at: this.now(), fast: false }); }
  forget(id: string) { this.all.delete(id); }
}

interface Host { now(): number; dice(): number; /** the car they drive, if they still do */ car(id: string): Car | undefined; /** a player's patrol car is after them, or they are held already */ busy(id: string): boolean; note(id: string, text: string): void; /** stopped, or they fled */ fine(id: string, fled: boolean): void }
interface Chase { id: string; /** where they drove: x, y, heading */ trail: [number, number, number][]; v: number; since: number; /** how long they have stood still next to it */ stood: number; done?: number; /** somebody else decides how this one ends: so fast, and so hard into a bend; `waits`: it has lost the trail for now */ own?: { top: number; lat: number; waits?: boolean }; left?: number; bend?: number }

export class Patrol {
  private chase?: Chase;
  /** Where everybody drove lately, so that it can come from behind. */
  private trails = new Map<string, [number, number, number][]>();
  /** How full the meter must be for this one: nobody knows exactly. */
  private limit = new Map<string, number>();
  private home: { x: number; y: number; a: number };
  constructor(private car: Car, private heat: Heat, private h: Host) { this.home = { x: car.x, y: car.y, a: car.a }; }
  get after() { return this.chase && !this.chase.done ? this.chase.id : undefined; }

  /** A driver moved. */
  drove(id: string, c: Car) {
    const q = this.trails.get(id) ?? []; this.trails.set(id, q); const last = q.at(-1);
    if (last && Math.hypot(c.x - last[0], c.y - last[1]) > 12) q.length = 0; // another car, or put somewhere else
    if (!q.length || Math.hypot(c.x - q.at(-1)![0], c.y - q.at(-1)![1]) >= 0.8) { q.push([c.x, c.y, c.v < 0 ? (c.a + Math.PI) % (2 * Math.PI) : c.a]); if (q.length > 160) q.shift(); }
    if (this.chase || Math.abs(c.v) <= LAW.limit || this.h.busy(id)) return;
    const need = this.limit.get(id) ?? 70 + this.h.dice() * 30; this.limit.set(id, need);
    if (this.heat.read(id) < need) return;
    // About 38 metres behind them, on the way they came
    let back = q.length - 1, far = 0; while (back > 0 && far < 38) { far += Math.hypot(q[back][0] - q[back - 1][0], q[back][1] - q[back - 1][1]); back--; } if (far < 25) return;
    this.limit.delete(id); const [x, y, a] = q[back];
    this.chase = { id, trail: q.slice(back), v: Math.abs(c.v), since: this.h.now(), stood: 0 }; Object.assign(this.car, { x, y, a, v: Math.abs(c.v) });
    this.h.note(id, 'Полиција зад тебе! Застани покрај патот, или пробај да избегаш.');
  }
  forget(id: string) { this.trails.delete(id); this.limit.delete(id); }
  /** After this one, who was noticed in a race: from so many metres behind them. False when it is busy, or they have not come far enough. */
  send(id: string, metres: number, top: number, lat: number, fast = 14): boolean {
    const q = this.trails.get(id); if (this.chase || !q || q.length < 2) return false;
    let back = q.length - 1, far = 0; while (back > 0 && far < metres) { far += Math.hypot(q[back][0] - q[back - 1][0], q[back][1] - q[back - 1][1]); back--; } if (far < metres * 0.8) return false;
    const [x, y, a] = q[back], v = Math.min(top, Math.max(10, fast)); this.chase = { id, trail: q.slice(back), v, since: this.h.now(), stood: 0, own: { top, lat }, left: far }; Object.assign(this.car, { x, y, a, v }); return true;
  }
  /** Metres along the way to whoever `send` went after. */
  gap(id: string) { return this.chase?.own && this.chase.id === id ? this.chase.left : undefined; }
  waits(on: boolean) { if (this.chase?.own) this.chase.own.waits = on; }
  /** That chase is over; the car stands there a little and goes home. */
  off(id: string, ms: number) { if (this.chase?.own && this.chase.id === id) { this.car.v = 0; delete this.chase.own; this.chase.done = this.h.now() + ms; } }
  /** Gives true when the patrol car moved. */
  step(dt: number): boolean {
    const k = this.chase, t = this.h.now(); if (!k) return false;
    const go = () => { this.chase = undefined; Object.assign(this.car, this.home, { v: 0 }); return true; };
    if (k.done) { if (t < k.done) return false; return go(); }
    const c = this.h.car(k.id), own = k.own; if (!own && this.h.busy(k.id)) return go();
    if (c) { const last = k.trail.at(-1)!; if (Math.hypot(c.x - last[0], c.y - last[1]) >= 0.8) k.trail.push([c.x, c.y, c.v < 0 ? (c.a + Math.PI) % (2 * Math.PI) : c.a]); }
    // The way that is left between the two, along where they drove
    let left = 0; for (let i = 1; i < k.trail.length; i++) left += Math.hypot(k.trail[i][0] - k.trail[i - 1][0], k.trail[i][1] - k.trail[i - 1][1]);
    if (own) {
      // Round a bend it is no better than a good driver
      k.left = left; let i = 0, m = 0; while (i < k.trail.length - 1 && m < 4 + k.v * 0.5) { m += Math.hypot(k.trail[i + 1][0] - k.trail[i][0], k.trail[i + 1][1] - k.trail[i][1]); i++; } const d = Math.abs(((k.trail[i][2] - k.trail[0][2] + Math.PI * 5) % (2 * Math.PI)) - Math.PI);
      left = own.waits ? 7 : left; k.bend = m > 2 ? Math.sqrt(own.lat / Math.max(0.0005, d / m)) : Infinity;
    }
    const gap = left - 7, want = own ? Math.min(own.top, k.bend!, Math.sqrt(2 * 7 * Math.max(0, gap))) : c && gap > 0 ? Math.min(STOP.top, Math.sqrt(2 * 7 * gap), Math.abs(c.v) + 7) : 0;
    k.v = want > k.v ? Math.min(want, k.v + 7 * dt) : Math.max(want, k.v - 12 * dt);
    let go_ = k.v * dt; while (go_ > 0 && k.trail.length > 1) { const [a, b] = k.trail, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l <= go_) { go_ -= l; k.trail.shift(); } else { const f = go_ / l; k.trail[0] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[2]]; go_ = 0; } }
    const [x, y, a] = k.trail[0]; Object.assign(this.car, { x, y, a, v: k.v < 0.2 ? 0 : k.v });
    const end = (fled: boolean | null) => { this.car.v = 0; k.done = t + (fled === null ? 0 : 12_000); if (fled !== null) this.h.fine(k.id, fled); return true; };
    if (own) return true;
    // Whoever gets out close by is caught as well; further away they are gone
    if (!c) return end(left < 22 ? false : null);
    if (Math.abs(c.v) < 1 && left < 16) { k.stood += dt; if (k.stood > 1.2) return end(false); } else k.stood = 0;
    if (left > STOP.lost) { this.h.note(k.id, 'Полицијата те изгуби. Подобро вози полека некое време.'); this.heat.set(k.id, 35); return end(null); }
    if (t - k.since > STOP.gives) return end(true);
    return true;
  }
}
