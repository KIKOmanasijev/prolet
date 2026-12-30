/** Work in town: serving guests in Prolet, walking Serdzho, driving a taxi. Everything is checked here, where nobody can cheat. */
import { TAXIS, TOP, type Car } from '../shared/cars.js';
import { randomLook } from '../shared/look.js';
import { atBar, BAR, blocked, idx, OX, OY, PARK_PATHS, T, type World } from '../shared/world.js';
import { DRIVER, drinkName, FARE, fareOf, levelOf, NAMES, STOPS, TIP, WAGE, WAITER_XP, WALK, WARM, type Customer, type Job } from '../shared/jobs.js';
import { DRINKS } from '../shared/drinks.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import type { Kept } from './purse.js';

/** What the jobs need from the town. */
export interface Host {
  world: World; now(): number; dice(): number; players(): Player[]; car(id: number): Car | undefined;
  tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void; purse(id: string): Kept | undefined;
  /** money and experience come or go */ pay(id: string, den: number, xp: number, what: string): void;
  /** this person looks different now */ changed(id: string): void;
}
interface Doing extends Job { stage: string; since: number; /** not possible any sooner */ soon: number; until?: number; who?: Customer; spots?: { x: number; y: number }[]; at?: number; metres?: number; bumps?: number; fast?: number; to?: number; /** a real person who called */ caller?: string; car?: number }
const RUN = 7; // metres per second
interface Call { id: string; to: number; at: number }

export class Jobs {
  readonly doing = new Map<string, Doing>();
  private guests = new Map<string, Customer & { until?: number }>();
  private calls: Call[] = [];
  private rested = new Map<string, number>();
  private together = new Map<string, number>();
  private n = 0; private beat = 0;
  /** where one stands at the bar */ private bar: { x: number; y: number }[] = [];
  private walks: { x: number; y: number }[];
  constructor(private h: Host) {
    for (let y = BAR.y0; y <= BAR.y1; y++) for (let x = BAR.x0; x <= BAR.x1; x++) if (atBar(x + 0.5, y + 0.5) && !blocked(h.world, x + 0.5, y + 0.5) && h.world.tiles[idx(x, y)] === T.Floor) this.bar.push({ x: x + 0.5, y: y + 0.5 });
    this.walks = PARK_PATHS.flatMap((p) => p.slice(1).flatMap((b, i) => { const a = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 12)); return Array.from({ length: n + 1 }, (_, k) => ({ x: OX + a[0] + ((b[0] - a[0]) * k) / n, y: OY + a[1] + ((b[1] - a[1]) * k) / n })); })).filter((q) => !blocked(h.world, q.x, q.y));
  }
  private pick<X>(l: X[]) { return l[Math.floor(this.h.dice() * l.length) % l.length]; }
  private person(at: Pick<Customer, 'x' | 'y' | 'dir' | 'table' | 'seat'>): Customer { const used = new Set([...this.guests.values()].map((g) => g.name)); return { id: `guest-${++this.n}`, name: this.pick(NAMES.filter((x) => !used.has(x)).length ? NAMES.filter((x) => !used.has(x)) : NAMES), look: randomLook(), drink: null, ...at }; }
  list(): Customer[] { return [...this.guests.values()].map(({ until: _, ...g }) => g); }
  /** Chairs where somebody sits who is not a player. */
  taken(table: number) { return [...this.guests.values()].filter((g) => g.table === table).map((g) => g.seat!); }
  private show() { this.h.all({ t: 'guests', g: this.list() }); }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }

  /** What this person has to do, for their browser. */
  tell(id: string) {
    const d = this.doing.get(id); if (!d) return this.h.tell(id, { t: 'job', job: null });
    const { k, text, x, y, r, act, drink, n } = d;
    this.h.tell(id, { t: 'job', job: { k, text, x, y, r, act, drink, n, ...(d.until && { left: Math.max(0, d.until - this.h.now()), of: WARM }) } });
  }
  private set(id: string, d: Doing) { const was = this.doing.get(id); this.doing.set(id, d); this.tell(id); if (was?.k !== d.k || was.drink !== d.drink || was.stage !== d.stage) this.h.changed(id); }
  /** What others can see of it. */
  seen(id: string): Player['job'] { const d = this.doing.get(id); return d ? { k: d.k, ...(d.stage === 'bring' && { drink: d.drink }) } : undefined; }

  stop(id: string, why = '') {
    const d = this.doing.get(id); if (!d) return;
    this.doing.delete(id);
    if (d.who && !d.caller && this.guests.get(d.who.id)?.until === undefined && this.guests.delete(d.who.id)) this.show();
    if (d.caller) { this.calls.unshift({ id: d.caller, to: d.to!, at: this.h.now() }); this.note(d.caller, 'Your driver stopped working. The next free taxi comes to you.'); }
    if (why) this.note(id, why);
    this.tell(id); this.h.changed(id);
  }
  left(id: string) {
    this.stop(id); this.calls = this.calls.filter((c) => c.id !== id);
    for (const [who, d] of this.doing) if (d.caller === id) { d.caller = undefined; this.note(who, 'Your passenger left town.'); this.nextFare(who); }
  }

  /* ---------- waiter ---------- */
  startWaiter(p: Player) {
    if (this.doing.has(p.id) || p.table !== null || p.car != null || p.leash || !atBar(p.x, p.y, 1)) return;
    if ([...this.doing.values()].filter((d) => d.k === 'waiter').length >= 6) return this.note(p.id, 'Six people are serving already. Try again later!');
    this.nextGuest(p);
  }
  private nextGuest(p: Player) {
    const { h } = this, busy = h.players();
    const free = h.world.tables.filter((t) => !t.cafe && !this.taken(t.id).length && !busy.some((q) => q.table === t.id)).flatMap((t) => t.seats.map((s, seat) => ({ t, s, seat })));
    if (!free.length) return this.stop(p.id, 'Every table is taken by real guests. Well done!');
    const { t, s, seat } = this.pick(free), who = this.person({ x: s.x, y: s.y, dir: s.dir, table: t.id, seat });
    this.guests.set(who.id, who); this.show();
    this.set(p.id, { k: 'waiter', stage: 'take', text: `${who.name} at ${t.name} wants to order`, x: s.x, y: s.y, r: 2.4, act: 'Take the order', since: h.now(), soon: 0, who });
  }
  /** E at the place where something has to be done. */
  work(p: Player) {
    const d = this.doing.get(p.id), t = this.h.now(); if (!d || d.k !== 'waiter' || !d.who || p.table !== null || p.car != null) return;
    if (d.stage === 'bar' ? !atBar(p.x, p.y, 1) : Math.hypot(p.x - d.x, p.y - d.y) > d.r + 0.5) return;
    if (t < d.soon) return;
    const g = this.guests.get(d.who.id); if (!g) return this.nextGuest(p);
    if (d.stage === 'take') {
      const drink = Math.floor(this.h.dice() * DRINKS.length) % DRINKS.length, spot = [...this.bar].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      g.say = `${DRINKS[drink]}, ве молам!`; this.show();
      return this.set(p.id, { ...d, stage: 'bar', drink, text: `Get the ${drinkName(drink)} from the bar`, x: spot.x, y: spot.y, r: 1.6, act: `Pick up the ${drinkName(drink)}`, since: t, soon: t + 600 });
    }
    if (d.stage === 'bar') { g.say = undefined; this.show(); return this.set(p.id, { ...d, stage: 'bring', text: `Bring it to ${g.name} while it is fresh`, x: g.x, y: g.y, r: 2.4, act: `Serve ${g.name}`, since: t, soon: t + 600, until: t + WARM }); }
    const left = Math.max(0, d.until! - t), pay = left ? WAGE + Math.round((TIP * left) / WARM / 5) * 5 : WAGE / 2;
    g.drink = d.drink!; g.say = left ? 'Благодарам!' : 'Ладно е веќе…'; g.until = t + 40_000; this.show();
    this.h.pay(p.id, pay, left ? WAITER_XP : WAITER_XP / 2, left ? 'Served with a tip' : 'Served cold');
    this.nextGuest(p);
  }

  /* ---------- Serdzho ---------- */
  leashed(p: Player) {
    if (this.doing.has(p.id)) return;
    const t = this.h.now(), wait = (this.rested.get(p.id) ?? 0) - t;
    if (wait > 0) return this.note(p.id, `Serdzho had his long walk already. The next paid one is in ${Math.ceil(wait / 60_000)} min.`);
    const spots: { x: number; y: number }[] = []; let from: { x: number; y: number } = p;
    for (let i = 0; i < WALK.stops; i++) {
      const far = (q: { x: number; y: number }) => Math.hypot(q.x - from.x, q.y - from.y), ok = this.walks.filter((q) => far(q) > 22 && far(q) < 60 && !spots.includes(q));
      from = ok.length ? this.pick(ok) : [...this.walks].sort((a, b) => Math.abs(far(a) - 35) - Math.abs(far(b) - 35))[0]; spots.push(from);
    }
    this.toSpot(p, { k: 'dog', stage: 'walk', text: 'Serdzho wants to sniff here', x: 0, y: 0, r: 5, since: t, soon: 0, spots, at: 0 });
  }
  private toSpot(p: Player, d: Doing) { const s = d.spots![d.at!], t = this.h.now(); this.set(p.id, { ...d, x: s.x, y: s.y, n: [d.at!, d.spots!.length], since: t, soon: t + (Math.hypot(s.x - p.x, s.y - p.y) / (RUN * 1.25)) * 1000 }); }
  moved(p: Player) {
    const d = this.doing.get(p.id); if (!d || d.k !== 'dog' || !p.leash || Math.hypot(p.x - d.x, p.y - d.y) > d.r || this.h.now() < d.soon) return;
    if (d.at! + 1 < d.spots!.length) return this.toSpot(p, { ...d, at: d.at! + 1 });
    this.rested.set(p.id, this.h.now() + WALK.rest); this.stop(p.id); this.h.pay(p.id, WALK.pay, WALK.xp, 'Serdzho is happy');
  }

  /* ---------- taxi ---------- */
  boarded(p: Player) {
    if (p.car == null) return;
    for (const [id, d] of this.doing) if (d.caller === p.id && d.stage === 'fetch' && d.car === p.car) { const driver = this.h.players().find((q) => q.id === id); if (driver) this.away(driver, d); return; }
    if (p.carSeat !== 0 || !TAXIS.includes(p.car) || this.doing.has(p.id)) return;
    const u = this.h.purse(p.id); if (!u) return;
    if (levelOf(u.xp) < DRIVER) return this.note(p.id, `You can drive it, but passengers want a driver of level ${DRIVER}.`);
    this.set(p.id, { k: 'taxi', stage: 'free', text: 'Waiting for a passenger…', x: p.x, y: p.y, r: 0, since: this.h.now(), soon: 0, car: p.car });
    this.nextFare(p.id);
  }
  alighted(p: Player) { if (this.doing.get(p.id)?.k === 'taxi') this.stop(p.id, 'Your shift is over.'); }
  private curb(x: number, y: number) {
    const w = this.h.world; let best = { x, y }, near = 12;
    for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) { const a = Math.floor(x) + i, b = Math.floor(y) + j, d = Math.hypot(a + 0.5 - x, b + 0.5 - y); if (d < near && d > 1.8 && a > 0 && b > 0 && w.tiles[idx(a, b)] !== T.Road && !blocked(w, a + 0.5, b + 0.5)) { near = d; best = { x: a + 0.5, y: b + 0.5 }; } }
    return best;
  }
  private nextFare(id: string) {
    const d = this.doing.get(id), p = this.h.players().find((q) => q.id === id), t = this.h.now(); if (!d || !p || d.k !== 'taxi') return;
    const base: Doing = { k: 'taxi', stage: 'fetch', text: '', x: 0, y: 0, r: FARE.near, since: t, soon: t + 1500, car: d.car, bumps: 0, fast: 0 };
    while (this.calls.length) {
      const c = this.calls.shift()!, q = this.h.players().find((o) => o.id === c.id); if (!q || q.id === id || q.car != null) continue;
      this.note(q.id, `${p.name} is coming for you in a taxi. Stay close to the road and get in.`);
      return this.set(id, { ...base, x: q.x, y: q.y, text: `${q.name} called. Pick them up`, caller: q.id, to: c.to });
    }
    const far = (i: number) => Math.hypot(STOPS[i][1][0] + OX - p.x, STOPS[i][1][1] + OY - p.y), all = STOPS.map((_, i) => i);
    const from = this.pick(all.filter((i) => far(i) > 25 && far(i) < 190).length ? all.filter((i) => far(i) > 25 && far(i) < 190) : all), a = STOPS[from][1];
    const to = this.pick(all.filter((i) => Math.hypot(STOPS[i][1][0] - a[0], STOPS[i][1][1] - a[1]) >= 90)), x = a[0] + OX, y = a[1] + OY;
    const who = this.person({ ...this.curb(x, y), dir: 0, table: null, seat: null }); who.say = 'Такси!'; this.guests.set(who.id, who); this.show();
    this.set(id, { ...base, x, y, text: `Pick up ${who.name}: ${STOPS[from][0]}`, who, to });
  }
  /** They got in. */
  private away(p: Player, d: Doing) {
    const [name, at] = STOPS[d.to!], x = at[0] + OX, y = at[1] + OY, metres = Math.hypot(x - p.x, y - p.y), t = this.h.now(), was = d.who;
    if (was && this.guests.delete(was.id)) this.show();
    this.set(p.id, { ...d, stage: 'drive', text: `Drive ${was?.name ?? 'your passenger'} to ${name}, without a bump`, x, y, metres, who: undefined, bumps: 0, soon: t + (metres / TOP) * 900, since: t });
  }
  /** `v`: how fast it was a moment ago, and how long ago that was. */
  drove(p: Player, c: Car, v: number, ms: number) {
    const d = this.doing.get(p.id); if (!d || d.k !== 'taxi' || d.car !== c.id) return;
    if (d.stage === 'drive' && Math.abs(v) > 6 && Math.abs(c.v) < 1.5 && ms < 260) { d.bumps!++; this.note(p.id, 'Ouch! That costs you part of the fare.'); }
    if (d.stage === 'free' || Math.abs(c.v) > 1 || Math.hypot(c.x - d.x, c.y - d.y) > d.r || this.h.now() < d.soon) return;
    if (d.stage === 'fetch') { if (!d.caller) this.away(p, d); return; } // a real one gets in by themselves
    const full = fareOf(d.metres!), fare = Math.max(full / 2, full - d.bumps! * FARE.bump);
    let got = fare;
    if (d.caller) { const u = this.h.purse(d.caller), q = this.h.players().find((o) => o.id === d.caller); if (q?.car !== c.id) got = 0; else if (u) { got = Math.min(u.coins, fare); this.h.pay(d.caller, -got, 0, 'Taxi'); } }
    d.caller = undefined; this.h.pay(p.id, got, got ? FARE.xp : 0, d.bumps ? `Fare, ${d.bumps} bump${d.bumps > 1 ? 's' : ''}` : 'Fare, a smooth ride');
    this.nextFare(p.id);
  }
  call(p: Player, to: number) {
    if (!STOPS[to] || p.car != null || this.calls.some((c) => c.id === p.id) || [...this.doing.values()].some((d) => d.caller === p.id)) return;
    const drivers = [...this.doing.entries()].filter(([id, d]) => d.k === 'taxi' && id !== p.id);
    if (!drivers.length) return this.note(p.id, 'No taxi driver is on shift right now.');
    this.calls.push({ id: p.id, to, at: this.h.now() });
    const free = drivers.find(([, d]) => d.stage === 'fetch' && !d.caller);
    if (free) { const w = free[1].who; if (w && this.guests.delete(w.id)) this.show(); this.nextFare(free[0]); } else this.note(p.id, 'The taxi is busy. It comes to you next.');
  }

  /* ---------- now and then ---------- */
  fived(a: string, b: string) { const k = `five ${[a, b].sort().join()}`, t = this.h.now(); if (t - (this.together.get(k) ?? -Infinity) < 600_000) return; this.together.set(k, t); this.h.pay(a, 0, 3, 'High five'); this.h.pay(b, 0, 3, 'High five'); }
  tick() {
    const t = this.h.now(); let gone = false;
    for (const [id, g] of this.guests) if (g.until && t > g.until) { this.guests.delete(id); gone = true; } else if (g.say && g.until && t > g.until - 36_000) { g.say = undefined; gone = true; }
    if (gone) this.show();
    this.calls = this.calls.filter((c) => t - c.at < 300_000);
    if (t - this.beat < 60_000) return;
    this.beat = t;
    for (const [k, at] of this.together) if (t - at > 600_000) this.together.delete(k);
    for (const [k, at] of this.rested) if (at < t) this.rested.delete(k);
    // Company counts: at a table, or on a drive
    const all = this.h.players();
    for (const p of all) if (all.some((q) => q !== p && ((p.table !== null && q.table === p.table) || (p.car != null && q.car === p.car)))) this.h.pay(p.id, 0, 2, '');
  }
}
