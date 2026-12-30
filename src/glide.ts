/**
 * Cars that somebody else moves, drawn without a jerk. The server says where they were and when; here that is played back a little
 * late along a curve. How late depends on how evenly the messages come. When one is missing the car rolls on, and what it was wrong by melts away.
 */
export interface Spot { x: number; y: number; a: number }
interface Seen extends Spot { t: number; v: number }
const turn = (a: number) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

/** One for the whole page: the clock of the server, as far as one can tell from here. */
export class Timing {
  private off = NaN; private heard = 0; /** how unevenly messages come, ms */ jitter = 40;
  hear(at: number, now: number) {
    const late = now - at; if (!(Math.abs(late - this.off) < 5000)) { this.off = late; this.heard = now; return; }
    this.off = Math.min(late, this.off + Math.max(0, now - this.heard) * 0.004); this.heard = now;
    // Quick to learn that it got worse, slow to believe that it is better
    const j = Math.min(260, late - this.off); this.jitter += (j - this.jitter) * (j > this.jitter ? 0.35 : 0.015);
  }
  /** What the server's clock says now. */
  now(now: number) { return now - (Number.isNaN(this.off) ? 0 : this.off); }
}

/** Rolls on by itself for so long when nothing is heard, ms. */
const ALONE = 350, MELT = 6;
export class Glide {
  private q: Seen[] = []; private drawn = 0; private asked = -1; private err: Spot = { x: 0, y: 0, a: 0 }; private out: Spot = { x: 0, y: 0, a: 0 };
  /** `gap`: ms between two of its steps, as a rule. */
  constructor(private time: Timing, private gap: number) {}
  get empty() { return !this.q.length; }
  clear() { this.q.length = 0; this.asked = -1; this.err = { x: 0, y: 0, a: 0 }; }
  push(t: number, x: number, y: number, a: number, v: number) {
    const last = this.q.at(-1), was = last && this.asked >= 0 ? this.path(this.drawn) : null; if (last && t <= last.t) return;
    if (last && Math.hypot(x - last.x, y - last.y) > 15 + (Math.abs(v) * (t - last.t)) / 700) this.clear(); // it turned up somewhere else
    // It stood, and set off only just before this
    else if (last && Math.abs(last.v) < 0.3 && t - last.t > this.gap * 1.7) this.q.push({ ...last, t: t - this.gap, v: 0 });
    this.q.push({ t, x, y, a, v }); if (this.q.length > 24) this.q.shift();
    if (was && this.asked >= 0) { const is = this.path(this.drawn); this.err.x += was.x - is.x; this.err.y += was.y - is.y; this.err.a = turn(this.err.a + was.a - is.a); if (Math.hypot(this.err.x, this.err.y) > 6) this.err = { x: 0, y: 0, a: 0 }; }
  }
  at(now: number): Spot | null {
    if (!this.q.length) return null; if (now === this.asked) return this.out;
    const ms = Math.max(0, now - this.asked), dt = Math.min(100, ms) / 1000, to = this.time.now(now) - this.gap - 45 - this.time.jitter, off = to - this.drawn - ms;
    // Late or early it catches up so slowly that nobody sees it
    this.drawn = this.asked < 0 || Math.abs(off) > 700 ? to : this.drawn + ms + Math.max(-0.15 * ms, Math.min(0.15 * ms, off * dt * 2)); this.asked = now;
    while (this.q.length > 3 && this.q[2].t <= this.drawn) this.q.shift();
    const p = this.path(this.drawn), k = Math.exp(-dt * MELT); this.err.x *= k; this.err.y *= k; this.err.a *= k;
    return (this.out = { x: p.x + this.err.x, y: p.y + this.err.y, a: p.a + this.err.a });
  }
  /** Which way and how fast it goes at one of the steps, metres a ms. */
  private flow(i: number): [number, number] {
    const q = this.q, b = q[i], a = q[i - 1], c = q[i + 1]; if (b.v === 0 && (!c || Math.hypot(c.x - b.x, c.y - b.y) < 0.02)) return [0, 0]; // what is pushed moves, too
    const to = (p: Seen, r: Seen) => [(r.x - p.x) / (r.t - p.t), (r.y - p.y) / (r.t - p.t)];
    if (a && c) { const f = to(a, b), g = to(b, c), k = (b.t - a.t) / (c.t - a.t); return [f[0] + (g[0] - f[0]) * k, f[1] + (g[1] - f[1]) * k]; }
    if (a || c) { const [x, y] = a ? to(a, b) : to(b, c); return [x, y]; }
    return [(Math.sin(b.a) * b.v) / 1000, (-Math.cos(b.a) * b.v) / 1000];
  }
  private path(t: number): Spot {
    const q = this.q; let i = 0; while (i < q.length - 1 && q[i + 1].t <= t) i++;
    const a = q[i], b = q[i + 1]; if (t <= a.t) return a;
    if (!b) {
      // Nothing newer: on as before, and slower and slower
      const ms = Math.min(ALONE, t - a.t), far = ms - (ms * ms) / (2 * ALONE), [vx, vy] = this.flow(i), p = q[i - 1], spin = a.v && p ? turn(a.a - p.a) / (a.t - p.t) : 0;
      return { x: a.x + vx * far, y: a.y + vy * far, a: a.a + spin * Math.min(far, 120) };
    }
    const h = b.t - a.t, k = (t - a.t) / h, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), k2 = k * k, k3 = k2 * k, tame = ([x, y]: [number, number]) => { const l = Math.hypot(x, y) * h, f = l > 2 * d ? (2 * d) / (l || 1) : 1; return [x * h * f, y * h * f]; };
    const m = tame(this.flow(i)), n = tame(this.flow(i + 1)), p1 = k3 - 2 * k2 + k, p2 = 3 * k2 - 2 * k3, p3 = k3 - k2, by = turn(b.a - a.a), o = q[i - 1], c = q[i + 2];
    // The heading bends as gently as the way does
    const ra = o ? (turn(a.a - o.a) / (a.t - o.t) + by / h) / 2 : by / h, rb = c ? (turn(c.a - b.a) / (c.t - b.t) + by / h) / 2 : by / h, soft = Math.abs(ra * h) < 1.5 && Math.abs(rb * h) < 1.5;
    return { x: a.x + m[0] * p1 + dx * p2 + n[0] * p3, y: a.y + m[1] * p1 + dy * p2 + n[1] * p3, a: a.a + (soft ? ra * h * p1 + by * p2 + rb * h * p3 : by * k) };
  }
}
