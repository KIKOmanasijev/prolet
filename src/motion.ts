import { inHut } from '../shared/ponikva.js';
import { inHub } from '../shared/greenhub.js';
import { inHome } from '../shared/homes.js';
import { blocked, type Dir, type Seat, type World } from '../shared/world.js';
import { housed } from '../shared/solid.js';
import { strideOf } from './gait.js';
import { HEADING, type AnimName, type Heading } from './sprites.js';

/** Metres per second. Nobody walks faster than 2.2; above that people start to run. */
export const WALK = 2.2, RUN = 7;
/** How fast a player goes who does not press anything else: a light jog. */
export const GO = 3.4;
/** rad/s: nobody faces the other way at once. */
const TURN = 11;
/** Ground covered by one full cycle (two steps) of the drawn walk and run in art/people.py, for the map view; feet slide if these are wrong. */
export const STRIDE = { walk: 1.2, run: 1.94 };

/** How high the feet are during a jump; k runs from 0 to 1. The knees bend before and after. */
export const UPWARD = 0.09, LANDS = 0.87;
export const height = (k: number) => { const u = (k - UPWARD) / (LANDS - UPWARD); return u <= 0 || u >= 1 ? 0 : 0.5 * 4 * u * (1 - u); };

type P = { x: number; y: number };

/** Shortest way for feet between two spots; null when there is none nearby. */
const gridOf = (p: P) => (inHub(p.x, p.y) || inHome(p.x, p.y) || inHut(p.x, p.y) ? 4 : 2);
export function findPath(world: World, from: P, to: P, reach = 14, avoid: (x: number, y: number) => boolean = () => false, known = new Map<string, Uint8Array>()): P[] | null {
  // Narrow gaps between the desks of Green Hub need a finer grid
  const S = gridOf(from), x0 = Math.floor(from.x) - reach, y0 = Math.floor(from.y) - reach, n = reach * 2 * S + 1;
  const at = (i: number) => ({ x: x0 + (i % n) / S, y: y0 + Math.floor(i / n) / S }), cell = (p: P) => Math.round((p.y - y0) * S) * n + Math.round((p.x - x0) * S);
  if (Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) >= reach - 1) return null;
  const start = cell(from), goal = cell(to), prev = new Int32Array(n * n).fill(-1), queue = new Int32Array(n * n); let end = 1;
  // What is known about each spot: 1 no wall, 2 a wall, 4 nothing in the way, 8 something in the way. Several searches from one place share it.
  const name = `${x0},${y0},${n}`, seen = known.get(name) ?? new Uint8Array(n * n); known.set(name, seen);
  const wall = (k: number, x: number, y: number) => { if (!(seen[k] & 3)) seen[k] |= blocked(world, x, y) ? 2 : 1; return (seen[k] & 2) > 0; };
  const shut = (k: number, x: number, y: number) => { if (!(seen[k] & 12)) seen[k] |= wall(k, x, y) || housed(x, y) || avoid(x, y) ? 8 : 4; return (seen[k] & 8) > 0; };
  queue[0] = start; prev[start] = start;
  for (let q = 0; q < end && prev[goal] < 0; q++) {
    const c = queue[q], cx = c % n, cy = Math.floor(c / n);
    for (let d = 0; d < 8; d++) {
      const dx = DX[d], dy = DY[d], nx = cx + dx, ny = cy + dy, k = ny * n + nx;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || prev[k] !== -1) continue;
      const x = x0 + nx / S, y = y0 + ny / S;
      if (k !== goal && shut(k, x, y)) { prev[k] = -2; continue; } // No need to check the same obstacle again from every neighbour.
      if (dx && dy && (wall(cy * n + nx, x, y0 + cy / S) || wall(ny * n + cx, x0 + cx / S, y))) continue; // no cutting corners
      prev[k] = c; queue[end++] = k;
    }
  }
  if (prev[goal] < 0) return null;
  const path = [to];
  for (let c = goal; c !== start; c = prev[c]) if (c !== goal) path.unshift(at(c));
  return path;
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];

/** Other people's positions arrive in steps; this plays them back slightly late, so they walk smoothly. */
export class Track {
  private seen: (P & { t: number })[] = [];
  constructor(private delay = 190) {}
  add(x: number, y: number, t: number) {
    const last = this.seen.at(-1);
    // After standing still, the walk began only just before this message
    if (last && t - last.t > 200) this.seen.push({ x: last.x, y: last.y, t: t - 90 });
    this.seen.push({ x, y, t });
    if (this.seen.length > 20) this.seen.shift();
  }
  reset(x: number, y: number, t: number) { this.seen = [{ x, y, t }]; }
  at(now: number): P {
    const t = now - this.delay;
    while (this.seen.length > 1 && this.seen[1].t <= t) this.seen.shift();
    const [a, b] = this.seen;
    if (!b || t <= a.t) return a;
    const k = (t - a.t) / (b.t - a.t);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
}

const SIT_TIME = 0.42, REST = 0.3;
/** Where a seat faces, in radians, and as one of eight directions. */
export const facing = (s: Pick<Seat, 'dir' | 'a'>) => s.a ?? (HEADING[s.dir] * Math.PI) / 4;
const eighth = (s: Seat) => ((Math.round(facing(s) / (Math.PI / 4)) + 8) % 8) as Heading;
/** What a body looks like while its owner is only a position and a chair number. */
export class Motion {
  heading: Heading; phase = 0; speed = 0;
  /** where in their step the legs of the 3D view are. Standing people have both feet under them, and set off from there */ cycle = REST;
  /** where the feet really go, in radians */ angle: number;
  /** chair and how far down into it: 0 standing, 1 seated */ down = 0;
  private seat: Seat | null = null;
  private from: P | null = null;
  private path: P[] = [];
  private chasing = false;
  private turnWait = 0;
  private flow = { x: 0, y: 0 };
  /** where to walk once up from the chair */
  private after: P | null = null;

  constructor(private world: World, public x: number, public y: number, dir: Dir) { this.heading = HEADING[dir]; this.angle = (this.heading * Math.PI) / 4; }

  /** True while walking to a chair, sitting down or getting up. */
  get busy() { return this.chasing || this.path.length > 0 || (this.down > 0 && this.down < 1); }
  get seated() { return this.down > 0; }

  sit(seat: Seat, instantly = false) {
    this.seat = seat; this.chasing = false; this.from = null;
    // A bench is solid. Walk up to its open side before lowering onto the seat.
    if (!instantly && seat.a !== undefined) {
      const s = Math.sin(seat.a), c = Math.cos(seat.a);
      for (const d of [0.65, 0.85, -0.75]) {
        const spot = { x: seat.x + s * d, y: seat.y + c * d };
        if (blocked(this.world, spot.x, spot.y)) continue;
        const route = findPath(this.world, this, spot);
        if (route && route.length < 13 * gridOf(this)) { this.path = route; return; }
      }
    }
    const path = instantly ? null : findPath(this.world, this, seat);
    if (path && path.length < 13 * gridOf(this)) { path.pop(); this.path = path; return; }
    this.path = []; this.x = seat.x; this.y = seat.y; this.down = 1; this.heading = eighth(seat); this.angle = facing(seat);
  }
  stand() { this.path = []; if (this.seat) this.chasing = true; }
  /** Gets up if needed, then walks around things to a spot. For people nobody steers, like the regulars. */
  walkTo(p: P) {
    if (this.seat || this.down > 0) { this.after = p; this.stand(); return; }
    this.path = findPath(this.world, this, p, 30) ?? [];
  }
  place(x: number, y: number) { this.x = x; this.y = y; this.path = []; this.chasing = false; this.seat = null; this.down = 0; this.flow = { x: 0, y: 0 }; }

  /** goal: where the owner really is (ignored on the way to a chair). */
  update(dt: number, goal: P) {
    const ox = this.x, oy = this.y;
    if (this.seat && !this.chasing) {
      if (this.path.length) this.go(dt, WALK * 1.15);
      else if (this.down < 1) {
        this.from ??= { x: this.x, y: this.y };
        this.down = Math.min(1, this.down + dt / SIT_TIME);
        const k = Math.min(1, this.down * 1.6);
        this.x = this.from.x + (this.seat.x - this.from.x) * k; this.y = this.from.y + (this.seat.y - this.from.y) * k;
        this.turn(eighth(this.seat), dt, 0.03);
      }
      if (this.down > 0) { this.speed = 0; this.phase = 0; this.cycle = REST; this.angle = facing(this.seat); return; }
    } else if (this.chasing) {
      if (this.down > 0) { this.down = Math.max(0, this.down - dt / SIT_TIME); this.speed = 0; return; }
      this.seat = null; this.from = null;
      const d = Math.hypot(goal.x - this.x, goal.y - this.y);
      if (d < 0.12) { this.chasing = false; this.x = goal.x; this.y = goal.y; }
      else if (d > 8) this.place(goal.x, goal.y);
      else { this.path = [{ ...goal }]; this.go(dt, d > 2.5 ? RUN * 1.2 : WALK * 1.3); this.path = []; }
    } else if (this.after || this.path.length) {
      if (this.after) { this.path = findPath(this.world, this, this.after, 30) ?? []; this.after = null; }
      this.go(dt, WALK * 0.8);
    } else { this.x = goal.x; this.y = goal.y; }
    this.gait(dt, this.x - ox, this.y - oy);
  }

  private go(dt: number, speed: number) {
    let left = speed * dt;
    while (this.path.length && left > 0) {
      const p = this.path[0], d = Math.hypot(p.x - this.x, p.y - this.y);
      if (d <= left) { this.x = p.x; this.y = p.y; left -= d; this.path.shift(); } else { this.x += ((p.x - this.x) / d) * left; this.y += ((p.y - this.y) / d) * left; left = 0; }
    }
  }

  /** Legs follow the ground that was really covered. */
  gait(dt: number, dx: number, dy: number) {
    if (dt <= 0) return;
    const d = Math.hypot(dx, dy), k = 1 - Math.exp(-dt * 16);
    if (d > 3) return; // moved by the server, not by feet
    this.flow.x += (dx / dt - this.flow.x) * k; this.flow.y += (dy / dt - this.flow.y) * k;
    this.speed = Math.hypot(this.flow.x, this.flow.y);
    if (this.speed < 0.35) { this.phase = 0; this.cycle = REST; this.fast = false; return; }
    if (this.speed > 2.95) this.fast = true; else if (this.speed < 2.6) this.fast = false;
    this.cycle = (this.cycle + d / strideOf(this.speed, this.fast)) % 1;
    this.phase = (this.phase + d / (this.running ? STRIDE.run : STRIDE.walk)) % 1;
    const to = Math.atan2(this.flow.x, this.flow.y), by = Math.atan2(Math.sin(to - this.angle), Math.cos(to - this.angle)), most = TURN * dt; this.angle += Math.max(-most, Math.min(most, by));
    this.turn((Math.round(Math.atan2(this.flow.x, this.flow.y) / (Math.PI / 4)) + 8) % 8, dt);
  }
  private fast = false;
  get running() { return this.fast; }

  /** Turns the short way round, one eighth at a time. */
  turn(to: Heading, dt: number, pace = 0.04) {
    this.turnWait -= dt;
    if (this.heading === to || this.turnWait > 0) return;
    this.heading = (this.heading + ((to - this.heading + 8) % 8 <= 4 ? 1 : 7)) % 8;
    this.turnWait = pace;
  }

  pose(time: number): { anim: AnimName; frame: number } {
    if (this.down >= 1) return { anim: 'sit', frame: Math.floor(time / 650) % 4 };
    if (this.down > 0) return { anim: 'lower', frame: Math.min(3, Math.floor(this.down * 4)) };
    if (this.speed < 0.35) return { anim: 'idle', frame: Math.floor(time / 600) % 4 };
    return { anim: this.running ? 'run' : 'walk', frame: Math.floor(this.phase * 8) % 8 };
  }
}

/** A steady number from an id, so everybody sees the same person sip at the same moment. */
export const hash = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return h >>> 0; };
const SIP = [0, 1, 2, 3, 3, 3, 3, 3, 2, 1, 0];
/** The frame of a sip that began so many ms ago, and when the cup is at the mouth. */
export const sipFrame = (ms: number): number | null => (ms < 0 ? null : SIP[Math.floor(ms / 140)] ?? null), AT_MOUTH = 560;
/** Frame of the sip somebody is taking right now, or null. */
export function sipping(id: string, clock: number): number | null {
  const h = hash(id), every = 11_000 + (h % 8000), t = (clock + h) % every;
  return SIP[Math.floor(t / 140)] ?? null;
}
export const blinking = (id: string, clock: number) => (clock + hash(id)) % (3100 + (hash(id) % 1700)) < 130;
