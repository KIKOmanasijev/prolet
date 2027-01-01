import { blocked, OX, OY, type World } from '../shared/world.js';
import { findPath } from './motion.js';
import type { DogAnim, Heading } from './sprites.js';

type P = { x: number; y: number };
/** Ground covered by one cycle of his legs in art/dog.py. */
const STRIDE = { walk: 0.74, trot: 1.16 }, WALK = 1.35, TROT = 3.1;
/** Where he likes to hang around, all near the bar. */
export const HAUNTS: P[] = [[2, -5.6], [8, -5.6], [16.5, -7], [14.5, -10.4], [7.5, -7.5], [18.5, -13.5], [13.4, 0.9], [7.5, 1.5], [14.9, 5.6], [7.6, 7.7], [14.9, 8.6], [18.9, 1.6]].map(([x, y]) => ({ x: OX + x, y: OY + y }));
/** One round: three strolls, then maybe a visit to a table. */
const YUM = 'Мљац, мљац! Ав!';
export const ROUND = 80_000;
const VISIT = 48_000, STAY = 7400;
const BARK_LEN = 340;
/** After a yell: he cowers this long, whines a moment after the start, then slinks away. */
const COWER = 2900, WHINE = 260, SLINK = 1.15;
/** Moments after he arrives, in ms, when he barks. */
export const BARKS = [500, 900, 4600, 5000, 5400];

/** The same dice in every browser for the same moment. */
function dice(n: number, salt: number) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}

/**
 * Serdzho. Like the waiter he is played by every browser on its own, from the clock and
 * from who sits where, so friends see him at the same table at the same time.
 */
export class Dog {
  x: number; y: number; heading: Heading = 0;
  bubble: string | undefined;
  /** 0..1 of a cycle */ phase = 0;
  private speed = 0;
  private path: P[] = [];
  private plan = '';
  private pace = WALK;
  private guest: P | null = null;
  private there = 0; // when he arrived at the table
  private barked = 0;
  private barkAt = -1e9;
  private turnWait = 0;
  private sadAt = -1e9;
  private from: P = { x: 0, y: 0 };
  private whined = true;
  private slinking = false;
  private ashamed = false;
  /** whoever walks him on the leash */
  private lead: P | null = null;
  private lostAt = 0;
  private happyUntil = -1e9;

  /** On the leash he follows this spot; null lets him go back to his own business. */
  leash(to: P | null) {
    if (!to && this.lead) { this.plan = ''; this.path = []; this.lostAt = 0; }
    this.lead = to ? { ...to } : null;
  }
  get leashed() { return this.lead !== null; }

  constructor(private world: World, clock = Date.now(), private onBark: () => void = () => {}, private onWhine: () => void = () => {}) {
    const at = this.haunt(Math.floor(clock / ROUND), 0);
    this.x = at.x; this.y = at.y; this.seats = world.tables.flatMap((t) => t.seats);
  }

  /** Somebody standing at `from` shouts at him. */
  yell(from: P, now: number) {
    if (this.ashamed) return;
    this.ashamed = true; this.whined = false; this.sadAt = now; this.barkAt = -1e9; this.bubble = undefined;
    this.from = { ...from }; this.path = []; this.speed = 0;
  }
  /** Something tasty: all is forgiven. */
  treat(now: number) {
    this.ashamed = this.slinking = false; this.path = []; this.happyUntil = now + 3800; this.barkAt = now; this.onBark();
  }
  /** Still upset, so nobody shouts at him again. */
  get sad() { return this.ashamed; }

  /** Tail between his legs, off to a place well away from whoever shouted. */
  private sulk(round: number) {
    this.guest = null; this.there = 0;
    if (this.plan.endsWith(':visit')) this.plan += ':done';
    const far = HAUNTS.filter((h) => Math.hypot(h.x - this.from.x, h.y - this.from.y) > 5.5), n = Math.floor(dice(round, 11) * far.length), known = new Map<string, Uint8Array>();
    for (let i = 0; i < far.length && !this.path.length; i++) this.go(far[(n + i) % far.length], SLINK, known);
    this.slinking = this.path.length > 0;
    this.ashamed = this.slinking;
  }

  private haunt(round: number, slot: number) { return HAUNTS[Math.floor(dice(round, slot) * HAUNTS.length)]; }
  private seats: P[] = [];
  private onChair = (x: number, y: number) => { for (const s of this.seats) if (Math.abs(s.x - x) < 0.42 && Math.abs(s.y - 0.2 - y) < 0.42 && Math.hypot(s.x - x, s.y - 0.2 - y) < 0.42) return true; return false; };

  /** Free floor beside the table, close to this guest, and not hidden behind them. */
  private beside(table: number, g: P): P | null {
    const t = this.world.tables[table];
    const spots: (P & { d: number })[] = [];
    for (let y = t.y - 2.5; y <= t.y + t.h + 2.5; y += 0.5) for (let x = t.x - 2.5; x <= t.x + t.w + 2.5; x += 0.5) {
      const far = Math.hypot(x - g.x, y - g.y), d = far + (y < g.y + 0.1 && Math.abs(x - g.x) < 1.1 ? 1.5 : 0) + (Math.abs(x - g.x) < 0.6 ? 0.3 : 0);
      if (far >= 0.9 && !blocked(this.world, x, y) && !this.onChair(x, y)) spots.push({ x, y, d });
    }
    // The best one first: looking for a way to each of them took long enough to stop the picture
    const known = new Map<string, Uint8Array>(); for (const { x, y } of spots.sort((a, b) => a.d - b.d).slice(0, 12)) if (findPath(this.world, this, { x, y }, 26, this.onChair, known)) return { x, y };
    return null;
  }

  private go(to: P | null, pace: number, known?: Map<string, Uint8Array>) {
    this.path = (to && findPath(this.world, this, to, 26, this.onChair, known)) || [];
    this.pace = pace;
  }

  update(dt: number, now: number, clock: number, seated: (P & { id: string; table: number })[]) {
    const round = Math.floor(clock / ROUND), t = clock % ROUND;
    if (this.lead) return this.heel(dt, now);
    if (this.ashamed && !this.slinking) {
      const t = now - this.sadAt;
      this.speed = 0;
      this.turn(this.from.x - this.x, this.from.y - this.y, dt);
      if (!this.whined && t >= WHINE) { this.whined = true; this.onWhine(); }
      this.bubble = this.whined && t < COWER - 300 ? (t < 1500 ? 'Цвииии…' : 'Цвиии… ав.') : undefined;
      if (t < COWER) return;
      this.sulk(round);
    }
    // What should he be doing now?
    let plan = `${round}:${Math.min(2, Math.floor(t / (VISIT / 3)))}`;
    const visiting = t >= VISIT && dice(round, 9) < 0.65 && seated.length > 0;
    if (t >= VISIT) plan = visiting ? `${round}:visit` : this.plan.startsWith(`${round}:visit`) ? `${round}:home` : `${round}:2`;
    if (visiting && this.there && now - this.there > STAY) plan = `${round}:visit:done`;
    if (!this.slinking && plan !== this.plan && !(plan.endsWith(':visit') && this.plan === `${plan}:done`)) {
      this.plan = plan; this.guest = null;
      if (plan.endsWith(':visit')) {
        const list = [...seated].sort((a, b) => (a.id < b.id ? -1 : 1)), g = list[Math.floor(dice(round, 5) * list.length)], spot = this.beside(g.table, g);
        this.there = 0; this.barked = 0;
        if (spot) { this.guest = { x: g.x, y: g.y }; this.go(spot, TROT); } else this.plan = `${plan}:done`;
      } else { this.there = 0; this.go(this.haunt(round, plan.endsWith('done') || plan.endsWith('home') ? 3 : Number(plan.slice(-1))), dice(round, 7) < 0.3 ? TROT : WALK); }
    }

    // Let go far from home with no way back on foot: after a while he finds his own way
    if (!this.path.length && !this.guest && Math.min(...HAUNTS.map((h) => Math.hypot(h.x - this.x, h.y - this.y))) > 12) {
      this.lostAt ||= now;
      if (now - this.lostAt > 9000) { const h = this.haunt(round, 0); this.x = h.x; this.y = h.y; this.lostAt = 0; this.plan = ''; }
    } else this.lostAt = 0;
    const ox = this.x, oy = this.y;
    let left = this.pace * dt;
    while (this.path.length && left > 0) {
      const p = this.path[0], d = Math.hypot(p.x - this.x, p.y - this.y);
      if (d <= left) { this.x = p.x; this.y = p.y; left -= d; this.path.shift(); } else { this.x += ((p.x - this.x) / d) * left; this.y += ((p.y - this.y) / d) * left; left = 0; }
    }
    const dx = this.x - ox, dy = this.y - oy, d = Math.hypot(dx, dy);
    this.speed = dt > 0 ? d / dt : 0;
    if (d > 0) { this.phase = (this.phase + d / (this.pace === TROT ? STRIDE.trot : STRIDE.walk)) % 1; this.turn(dx, dy, dt); }

    if (this.guest && !this.path.length) {
      this.turn(this.guest.x - this.x, this.guest.y - this.y, dt);
      this.there ||= now;
      if (this.barked < BARKS.length && now - this.there >= BARKS[this.barked]) { this.barked++; this.barkAt = now; this.onBark(); }
    }
    if (this.slinking && !this.path.length) this.slinking = this.ashamed = false;
    this.bubble = now < this.happyUntil ? YUM : now - this.barkAt < 900 ? (this.barked > 2 ? 'Ав! Ав! Ав!' : 'Ав! Ав!') : undefined;
  }

  /** On the leash: a step behind whoever holds it, never further than the leash allows. */
  private heel(dt: number, now: number) {
    const to = this.lead!, dx = to.x - this.x, dy = to.y - this.y, d = Math.hypot(dx, dy);
    this.guest = null; this.bubble = now < this.happyUntil ? YUM : now - this.barkAt < 900 ? 'Ав!' : undefined;
    if (d > 7) { this.x = to.x - (dx / d) * 1.2; this.y = to.y - (dy / d) * 1.2; return; }
    const ox = this.x, oy = this.y, want = d > 1.3 ? Math.min(10, (d - 1.1) * 4) : 0;
    if (want > 0) {
      const step = Math.min(want * dt, d - 1.1), nx = this.x + (dx / d) * step, ny = this.y + (dy / d) * step;
      if (!blocked(this.world, nx, this.y)) this.x = nx;
      if (!blocked(this.world, this.x, ny)) this.y = ny;
      if (d > 2.6) { this.x = to.x - (dx / d) * 2.6; this.y = to.y - (dy / d) * 2.6; } // the leash pulls him along
    }
    const mx = this.x - ox, my = this.y - oy, moved = Math.hypot(mx, my);
    this.speed = dt > 0 ? moved / dt : 0;
    this.pace = this.speed > 2.2 ? TROT : WALK;
    if (moved > 0) { this.phase = (this.phase + moved / (this.pace === TROT ? STRIDE.trot : STRIDE.walk)) % 1; this.turn(mx, my, dt); }
    else this.turn(dx, dy, dt);
  }

  private turn(dx: number, dy: number, dt: number) {
    const to = (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8;
    this.turnWait -= dt;
    if (to === this.heading || this.turnWait > 0) return;
    this.heading = (this.heading + ((to - this.heading + 8) % 8 <= 4 ? 1 : 7)) % 8;
    this.turnWait = 0.05;
  }

  pose(now: number): { anim: DogAnim; frame: number } {
    if (this.ashamed && !this.slinking) return { anim: 'sad', frame: Math.floor((now - this.sadAt) / 170) % 4 };
    if (this.slinking) return { anim: 'slink', frame: Math.floor(this.phase * 8) % 8 };
    const b = now - this.barkAt;
    if (b < BARK_LEN) return { anim: 'bark', frame: Math.floor((b / BARK_LEN) * 4) };
    if (this.speed > 0.1) return { anim: this.pace === TROT ? 'trot' : 'walk', frame: Math.floor(this.phase * 8) % 8 };
    const wag = Math.floor(now / (this.guest ? 90 : 260)) % 4;
    // He sits down between barking, and to rest on his strolls
    return { anim: this.guest ? (now - this.there > 1500 && now - this.there < 4300 ? 'sit' : 'idle') : Math.floor(now / 9000) % 2 ? 'sit' : 'idle', frame: wag };
  }
}
