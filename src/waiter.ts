import { HAVE, HELLOS, NONE } from '../shared/greet.js';
import { DRINKS, NOTHING } from '../shared/drinks.js';
import { BITE, DISH, FOODS } from '../shared/food.js';
import { BAR, blocked, OX, OY, type World } from '../shared/world.js';
import { Motion } from './motion.js';
import type { AnimName } from './sprites.js';

export interface Guest { id: string; name: string; table: number | null; x: number; y: number; drink: number | null; /** see food.ts */ food?: number | null; /** not a real person, so everybody else comes first */ regular?: boolean }
type Task =
  | { k: 'idle' } | { k: 'ask'; id: string; since: number; /** they wanted nothing before he came */ had: boolean }
  | { k: 'fetch'; id: string; drink: number; since: number } | { k: 'bring'; id: string; drink: number; since: number };

const X0 = BAR.x0, Y0 = BAR.y0, CW = BAR.x1 - BAR.x0 + 1, CH = BAR.y1 - BAR.y0 + 1; // the waiter works inside
export const HOME = { x: OX + 7.5, y: OY + 2.85 };
/** where the bartender puts what is ready, and where the waiter stands to take it */
export const PICKUP = { x: OX + 7.5, y: OY + 4.85 }, READY = { x: OX + 6.62, y: OY + 4.62 };
const SPEED = 2.6, REACH = 620;

const HEADING_TO = (dx: number, dy: number) => (Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8;

const RANTS = {
  bartender: [
    ['Hey {n}! I was listening to that!', 'Eight hours on my feet and I can\'t have one song?', 'Ајде, fine. But the next one is mine.'],
    ['Who touched my radio?! {n}!', 'That was THE song, бре!', 'You want a DJ? Bring your own!'],
    ['{n}, I just found that station!', 'Do I come to your work and change your music?', 'Леле… customers.'],
  ],
  waiter: [
    ['Ало, {n}! That was my song!', 'I carry your coffee and you kill my music?', 'Your next macchiato is coming cold.'],
    ['{n}, не може така!', 'Nobody touches the radio while I\'m working!', 'I can\'t carry a tray without rhythm!'],
    ['Seriously, {n}? THIS?', 'My grandma has a better taste in music!', 'Fine. Leave it. I\'ll suffer.'],
  ],
};
const LINE = 3300;
/** Three angry sentences, one after another, over whatever else they were saying. */
class Rant {
  private lines: string[] = [];
  private since = 0;
  start(who: keyof typeof RANTS, name: string, pick: number, now: number) { this.lines = RANTS[who][pick % RANTS[who].length].map((l) => l.replace('{n}', name)); this.since = now; }
  text(now: number): string | undefined { return this.lines[Math.floor((now - this.since) / LINE)]; }
}

/**
 * The waiter. Every browser plays him from the same facts (who sits where, who ordered
 * what), so friends see the same visit without the server steering him.
 * You always come first in your own browser, so nobody else can keep him from you.
 */
export class Waiter {
  readonly name = 'Andrej';
  readonly body: Motion;
  readonly bartender = new Bartender();
  moving = false;
  private reachAt = -1e9;
  private now = 0;
  carry: number | null = null;
  private speech: string | undefined;
  private rant = new Rant();
  /** what stands on the table in front of whom */ served = new Map<string, number>();
  /** and what they eat, since when */ plates = new Map<string, { food: number; at: number }>();
  private answered = false;
  private asked = new Set<string>();
  private task: Task = { k: 'idle' };
  private path: { x: number; y: number }[] = [];
  private bubbleUntil = 0;
  private called = false;
  private cost: number[];

  constructor(private world: World) {
    this.body = new Motion(world, HOME.x, HOME.y, 0);
    this.cost = Array.from({ length: CW * CH }, (_, i) => {
      const x = X0 + (i % CW), y = Y0 + Math.floor(i / CW);
      if (blocked(world, x + 0.5, y + 0.85)) return Infinity;
      return this.onChair(x + 0.5, y + 0.85) ? 8 : 1; // around chairs when possible
    });
  }

  get x() { return this.body.x; }
  get y() { return this.body.y; }
  pose(time: number): { anim: AnimName; frame: number } {
    const r = (this.now - this.reachAt) / REACH;
    if (r >= 0 && r < 1) return { anim: 'reach', frame: [0, 1, 2, 2, 1, 0][Math.floor(r * 6)] };
    const p = this.body.pose(time);
    if (this.carry === null) return p.anim === 'run' ? { ...p, anim: 'walk' } : p;
    return this.moving ? { anim: 'traywalk', frame: p.frame } : { anim: 'trayidle', frame: 0 };
  }

  get bubble() { return this.rant.text(this.now) ?? this.speech; }
  /** Somebody changed the station and one of the two minds. */
  argue(who: 'bartender' | 'waiter', name: string, pick: number, now: number) { (who === 'waiter' ? this.rant : this.bartender.rant).start(who, name, pick, now); }
  /** What is on this person's plate: `left` thirds of it. */
  plate(id: string, now: number) { const p = this.plates.get(id); return p ? { food: p.food, left: Math.max(0, 3 - Math.floor((now - p.at) / BITE)) } : null; }
  /** I told him what I want, or that I want nothing. */
  answer() { this.answered = true; }
  /** The next thing he still has to bring, as a number for his tray. */
  private wants(g: Guest): number | null { return g.drink !== null && g.drink !== NOTHING && this.served.get(g.id) !== g.drink ? g.drink : g.food != null && this.plates.get(g.id)?.food !== g.food ? DISH + g.food : null; }
  /** Call him back to order again. */
  call() { this.called = true; }
  /** People who were here before us already have their drinks. */
  known(g: Guest) { if (g.table !== null) { this.asked.add(g.id); if (g.drink !== null && g.drink !== NOTHING) this.served.set(g.id, g.drink); if (g.food != null) this.plates.set(g.id, { food: g.food, at: performance.now() }); } }
  /** True while he stands at this person's table waiting for an answer. */
  asking(id: string) { return this.task.k === 'ask' && this.task.id === id && this.task.since > 0; }

  update(dt: number, now: number, guests: Guest[], me: string) {
    this.now = now;
    this.bartender.update(dt, now);
    const seated = new Map(guests.filter((g) => g.table !== null).map((g) => [g.id, g]));
    for (const id of [...this.served.keys()]) if (!seated.has(id)) this.served.delete(id);
    for (const [id, p] of [...this.plates]) if (seated.get(id)?.food !== p.food) this.plates.delete(id);
    for (const id of [...this.asked]) if (!seated.has(id)) this.asked.delete(id);
    if (now > this.bubbleUntil) this.speech = undefined;

    const t = this.task, guest = t.k === 'idle' ? undefined : seated.get(t.id);
    const arrived = this.step(dt);

    if (t.k !== 'idle' && !guest) { this.carry = null; this.speech = undefined; this.bartender.cancel(); return this.next(now, seated, me); }
    // Whatever he was doing for a regular can wait
    if (guest?.regular && [...seated.values()].some((g) => !g.regular && this.waits(g, me))) { this.carry = null; this.speech = undefined; this.bartender.cancel(); return this.next(now, seated, me); }
    switch (t.k) {
      case 'idle': return this.next(now, seated, me);
      case 'ask': {
        const mine = t.id === me;
        const wants = this.wants(guest!) !== null;
        if ((wants || (guest!.drink === NOTHING && (!t.had || this.answered))) && !(mine && this.called)) {
          this.asked.add(t.id);
          if (!wants) { this.say(now, 'No problem, just call me!'); return this.rest(); }
          return this.fetch(now, guest!);
        }
        if (!arrived) return;
        this.face(guest!, dt);
        if (!t.since) { t.since = now; this.called = this.answered = false; this.say(now, `Hi ${guest!.name}! What will you have?`, 60_000); }
        else if (now - t.since > (mine ? 45_000 : 15_000)) { this.asked.add(t.id); this.say(now, 'Take your time, call me!'); this.rest(); }
        return;
      }
      case 'fetch':
        if (this.wants(guest!) !== t.drink) { this.bartender.cancel(); return this.next(now, seated, me); }
        if (!arrived) return;
        this.body.turn(6, dt);
        if (!t.since) { t.since = now; this.bartender.order(now, t.drink); return; }
        if (this.bartender.ready !== t.drink) return;
        if (now - this.reachAt > 5000) { this.reachAt = now; return; }
        if (now - this.reachAt < REACH / 2) return;
        if (this.carry === null) { this.bartender.ready = null; this.carry = t.drink; this.bartender.thank(now); }
        this.task = { k: 'bring', id: t.id, drink: t.drink, since: 0 };
        return this.walkTo(guest!);
      case 'bring':
        if (now - this.reachAt < REACH && !t.since) return; // still straightening up at the bar
        if (!arrived) return;
        this.face(guest!, dt);
        if (!t.since) { t.since = now + 250; return; }
        if (now < t.since) return;
        if (this.carry !== null) { this.reachAt = now; if (t.drink >= DISH) this.plates.set(t.id, { food: t.drink - DISH, at: now }); else this.served.set(t.id, t.drink); this.carry = null; this.say(now, t.drink >= DISH ? 'Добар апетит!' : 'Enjoy! На здравје!'); return; }
        if (now - this.reachAt < REACH) return;
        return this.rest();
    }
  }

  /** Wants to be asked, or to get what they ordered. */
  private waits(g: Guest, me: string) {
    if (this.wants(g) !== null) return true;
    return (g.id === me && this.called) || (g.drink === null && !this.asked.has(g.id));
  }
  private next(now: number, seated: Map<string, Guest>, me: string) {
    const mine = seated.get(me);
    const real = [...seated.values()].some((g) => !g.regular && this.waits(g, me));
    const order = [...(mine ? [mine] : []), ...[...seated.values()].filter((g) => g.id !== me && !(real && g.regular))];
    if (!mine) this.called = false;
    for (const g of order) if (this.wants(g) !== null) { this.asked.add(g.id); return this.fetch(now, g); }
    for (const g of order) {
      if (!(g.id === me && this.called) && (g.drink !== null || this.asked.has(g.id))) continue;
      this.task = { k: 'ask', id: g.id, since: 0, had: g.drink === NOTHING };
      return this.walkTo(g);
    }
    if (this.task.k !== 'idle') this.rest();
  }

  private fetch(now: number, g: Guest) {
    const what = this.wants(g)!; this.say(now, `${what >= DISH ? FOODS[what - DISH] : DRINKS[what]} for ${g.name}, coming up!`);
    this.task = { k: 'fetch', id: g.id, drink: what, since: 0 };
    this.path = this.route((x, y) => Math.hypot(x - PICKUP.x, y - PICKUP.y));
  }

  private rest() { this.task = { k: 'idle' }; this.path = this.route((x, y) => Math.hypot(x - HOME.x, y - HOME.y)); }
  private walkTo(g: Guest) {
    this.path = this.route((x, y) => { const d = Math.hypot(x - g.x, y - g.y); return d < 0.8 || this.onChair(x, y) ? d + 5 : d; });
  }
  private say(now: number, text: string, ms = 3500) { this.speech = text; this.bubbleUntil = now + ms; }
  private onChair(x: number, y: number) { return this.world.tables.some((t) => t.seats.some((s) => Math.hypot(s.x - x, s.y - y) < 0.649)); }
  private face(g: Guest, dt: number) { this.body.turn(HEADING_TO(g.x - this.x, g.y - this.y), dt, 0.06); }

  /** Walks along the path; true once there. */
  private step(dt: number) {
    let left = this.now - this.reachAt < REACH ? 0 : SPEED * dt; // hands first, then feet
    const b = this.body, ox = b.x, oy = b.y;
    this.moving = this.path.length > 0 && left > 0;
    while (this.path.length && left > 0) {
      const p = this.path[0], dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
      if (d <= left) { b.x = p.x; b.y = p.y; left -= d; this.path.shift(); }
      else { b.x += (dx / d) * left; b.y += (dy / d) * left; left = 0; }
    }
    b.gait(dt, b.x - ox, b.y - oy);
    if (!this.path.length && this.task.k === 'idle') b.turn(0, dt, 0.08);
    return this.path.length === 0;
  }

  /** Cheapest way to the reachable spot that scores lowest. */
  private route(score: (x: number, y: number) => number) {
    const cell = (x: number, y: number) => (Math.floor(y) - Y0) * CW + Math.floor(x) - X0;
    const dist = new Array<number>(CW * CH).fill(Infinity), prev = new Array<number>(CW * CH).fill(-1), done = new Set<number>();
    const start = cell(this.x, this.y);
    dist[start] = 0;
    let goal = start, best = Infinity;
    for (;;) {
      let c = -1;
      for (let i = 0; i < dist.length; i++) if (!done.has(i) && dist[i] < Infinity && (c < 0 || dist[i] < dist[c])) c = i;
      if (c < 0) break;
      done.add(c);
      const cx = c % CW, cy = Math.floor(c / CW), s = score(X0 + cx + 0.5, Y0 + cy + 0.85) + dist[c] * 0.001;
      if (s < best) { best = s; goal = c; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, n = ny * CW + nx;
        if (nx < 0 || ny < 0 || nx >= CW || ny >= CH || dist[c] + this.cost[n] >= dist[n]) continue;
        dist[n] = dist[c] + this.cost[n]; prev[n] = c;
      }
    }
    const path = [];
    for (let c = goal; c >= 0; c = c === start ? -1 : prev[c]) path.unshift({ x: X0 + (c % CW) + 0.5, y: Y0 + Math.floor(c / CW) + 0.85 });
    if (path.length > 1) path.shift(); // already standing in the first cell
    return path;
  }
}

const LANE = OX + 5.5; // the narrow way between her counters
/** where each drink is made: the espresso machine and the bottles stand behind her, the beer taps on the counter */
const STATION = [0, 0, 0, 0, 0, 1, 1, 2].map((k) => [{ x: OX + 5.25, y: OY + 5.3, heading: 6 }, { x: OX + 5.25, y: OY + 6.9, heading: 6 }, { x: OX + 5.75, y: OY + 3.6, heading: 2 }][k]);
const REST = { x: LANE, y: OY + 6.4, heading: 0 }, HANDOVER = { x: OX + 5.6, y: OY + 4.75, heading: 2 };

/** The bartender. Makes what the waiter asks for and puts it on the bar; polishes glasses in between. */
export class Bartender {
  readonly name = 'Bartender';
  x = REST.x; y = REST.y;
  private speech: string | undefined;
  private now = 0;
  readonly rant = new Rant();
  get bubble() { return this.rant.text(this.now) ?? this.speech; }
  /** finished drink standing on the bar */ ready: number | null = null;
  private body = new Motion(null as unknown as World, REST.x, REST.y, 0);
  private bubbleUntil = 0;
  /** `done`: for a guest at the bar, straight into their hand */
  private job: { drink: number; stage: 'go' | 'make' | 'carry' | 'put'; since: number; done?: () => void } | null = null;
  private next: number | null = null;
  private guest: { drink: number; done: () => void } | null = null;

  get heading() { return this.body.heading; }
  order(now: number, drink: number) {
    if (this.job?.done) { this.next = drink; return; } // finishes what a guest is waiting for first
    this.ready = null;
    this.job = { drink, stage: 'go', since: 0 };
    this.say(now, drink >= DISH ? 'Straight from the oven, one moment!' : drink < 5 ? 'One moment, fresh coffee!' : 'Right away!');
    if (drink === 4) this.say(now, 'Tea, right away!');
  }
  cancel() { this.next = null; if (!this.job?.done) this.job = null; this.ready = null; }
  /** A guest at the bar wants one to go. */
  togo(now: number, drink: number, done: () => void) {
    this.guest = { drink, done };
    this.say(now, this.job || this.ready !== null ? 'Еден момент, само да завршам!' : 'За понеси? Веднаш!');
  }
  /** They walked away. */
  forget() { this.guest = null; if (this.job?.done) this.job = null; }
  hello(now: number, line: number) { this.say(now, HELLOS[line % HELLOS.length], 3400); }
  /** Is there a table for three? `free` is its name. */
  tables(now: number, line: number, free: string | null) { this.say(now, free ? `${HAVE[line % HAVE.length]} „${free}“.` : NONE[line % NONE.length], 4800); }
  thank(now: number) { this.say(now, 'There you go!', 1800); }
  /** Nothing to complain about. */
  approve(now: number, station: string) { if (!this.job) this.say(now, `${station}? Good choice!`); }
  private say(now: number, text: string, ms = 2600) { this.speech = text; this.bubbleUntil = now + ms; }

  update(dt: number, now: number) {
    this.now = now;
    if (now > this.bubbleUntil) this.speech = undefined;
    if (!this.job && this.next !== null) { const d = this.next; this.next = null; this.order(now, d); }
    if (!this.job && this.ready === null && this.guest) { this.job = { ...this.guest, stage: 'go', since: 0 }; this.guest = null; }
    const j = this.job;
    if (!j) { this.walk(dt, REST); return; }
    if (j.stage === 'go' && this.walk(dt, STATION[j.drink] ?? STATION[0])) { j.stage = 'make'; j.since = now; }
    else if (j.stage === 'make' && now - j.since > (j.drink >= DISH ? 4500 : j.drink < 5 ? 2400 : 1500)) j.stage = 'carry';
    else if (j.stage === 'carry' && this.walk(dt, HANDOVER)) { j.stage = 'put'; j.since = now; }
    else if (j.stage === 'put') {
      if (j.done) { if (now - j.since > 450) { j.done(); this.job = null; this.say(now, 'Повелете, пријатно!'); } return; }
      if (now - j.since > 300 && this.ready === null) this.ready = j.drink;
      if (now - j.since > 600) this.job = null;
    }
  }
  /** what she holds while bringing it over */
  get holding() { return this.job?.stage === 'carry' || (this.job?.stage === 'put' && this.ready === null) ? this.job.drink : null; }

  private walk(dt: number, to: { x: number; y: number; heading: number }) {
    const b = this.body, d = Math.hypot(to.x - b.x, to.y - b.y), step = Math.min(d, 2.3 * dt), ox = b.x, oy = b.y;
    if (d > 0.01) { b.x += ((to.x - b.x) / d) * step; b.y += ((to.y - b.y) / d) * step; }
    b.gait(dt, b.x - ox, b.y - oy);
    this.x = b.x; this.y = b.y;
    if (d > 0.02) return false;
    b.turn(to.heading, dt, 0.06);
    return b.heading === to.heading;
  }
  pose(time: number, now: number): { anim: AnimName; frame: number } {
    const j = this.job;
    if (j?.stage === 'make') return { anim: 'work', frame: Math.floor(time / 170) % 4 };
    if (j?.stage === 'put') return { anim: 'reach', frame: [0, 1, 2, 2, 1, 0][Math.min(5, Math.floor((now - j.since) / 100))] };
    const p = this.body.pose(time);
    if (p.anim !== 'idle') return { anim: 'walk', frame: p.frame };
    return !j && b0(time) ? { anim: 'wipe', frame: Math.floor(time / 190) % 4 } : p;
  }
}
const b0 = (time: number) => time % 14_000 < 8500;
