/** Work in town: serving guests in Prolet, walking Serdzho, driving a taxi. Everything is checked here, where nobody can cheat. */
import { Heat } from './patrol.js';
import { STOP } from '../shared/heat.js';
import { PATROL, TAXIS, TOP, type Car } from '../shared/cars.js';
import { randomLook } from '../shared/look.js';
import { atBar, BAR, blocked, idx, OX, OY, PARK_PATHS, parkBins, T, type World } from '../shared/world.js';
import { inJail, jailSpot } from '../shared/station.js';
import { callPay, CRIMES, DRIVER, drinkName, FARE, fareOf, JAILED, LAW, levelOf, LITTER, TIDY, NAMES, OFFICER, PARCEL, STOPS, TIP, WAGE, WAITER_XP, WALK, WARM, type Customer, type Job, type Litter } from '../shared/jobs.js';
import { DRINKS } from '../shared/drinks.js';
import { FOODS } from '../shared/food.js';
import { clockOf, GATE, MEDALS, medalOf, NO_MEDAL, RACES } from '../shared/race.js';
import type { Did } from '../shared/tasks.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import type { Kept } from './purse.js';

/** What the jobs need from the town. */
export interface Host {
  world: World; now(): number; dice(): number; players(): Player[]; /** somebody sleeps at this table */ slept?(table: number): boolean; /** this chair was carried away */ gone?(table: number, seat: number): boolean; car(id: number): Car | undefined;
  tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void; purse(id: string): Kept | undefined;
  /** money and experience come or go */ pay(id: string, den: number, xp: number, what: string): void;
  /** this person looks different now */ changed(id: string): void;
  /** out of wherever they are, into this car or onto this spot; false: no seat left */ take(id: string, to: { car: number } | { x: number; y: number }): boolean;
  /** the siren of the patrol car this person drives */ siren(id: string, on: boolean): void;
  /** the town's own patrol car is after them */ chased(id: string): boolean;
  /** one more of these for the things of the day */ did(id: string, what: Did): void;
  /** a race is over: true when it is their own best time */ lap(id: string, race: number, ms: number): boolean;
}
interface Doing extends Job { /** which race, and since when the clock runs */ race?: number; began?: number; stage: string; since: number; /** not possible any sooner */ soon: number; until?: number; who?: Customer; spots?: { x: number; y: number }[]; at?: number; metres?: number; bumps?: number; fast?: number; to?: number; /** a real person who called */ caller?: string; car?: number; /** how long the bar takes, if not as long as a warm drink */ span?: number; /** a real person who drives too fast */ suspect?: string; name?: string; hold?: number; seen?: number; told?: number }
const RUN = 7; // metres per second
interface Call { id: string; to: number; at: number }

export class Jobs {
  readonly doing = new Map<string, Doing>();
  private guests = new Map<string, Customer & { until?: number }>();
  private calls: Call[] = [];
  private rested = new Map<string, number>(); private cleaned = new Map<string, number>();
  private together = new Map<string, number>();
  /** how much everybody speeds, see patrol.ts */ readonly heat = new Heat(() => this.h.now());
  /** whom the police holds: in the car or in a cell, until when; and who is left alone after that */ private held = new Map<string, { in: 'car' | 'cell'; until: number; by: string }>(); private peace = new Map<string, number>();
  /** the car somebody drove last */ private drives = new Map<string, number>();
  private n = 0; private beat = 0;
  /** where one stands at the bar */ private bar: { x: number; y: number }[] = [];
  private walks: { x: number; y: number }[]; private bins: { x: number; y: number }[];
  constructor(private h: Host) {
    this.bins = parkBins(h.world);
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
    const { k, text, x, y, r, act, drink, n, litter } = d;
    this.h.tell(id, { t: 'job', job: { k, text, x, y, r, act, drink, n, litter, ...(d.until && { left: Math.max(0, d.until - this.h.now()), of: d.span ?? WARM }) } });
  }
  private set(id: string, d: Doing) { const was = this.doing.get(id); this.doing.set(id, d); this.tell(id); if (was?.k !== d.k || was.drink !== d.drink || was.stage !== d.stage) this.h.changed(id); }
  /** What others can see of it. */
  seen(id: string): Player['job'] { const d = this.doing.get(id); return d ? { k: d.k, ...(d.stage === 'bring' && { drink: d.drink }) } : undefined; }

  stop(id: string, why = '') {
    const d = this.doing.get(id); if (!d) return;
    this.doing.delete(id);
    if (d.k === 'race') this.leave(id, 5000);
    if (d.k === 'police') { this.h.siren(id, false); for (const [who, x] of this.held) if (x.by === id && x.in === 'car') { this.held.delete(who); this.note(who, 'Полицаецот те пушти.'); } }
    if (d.who && !d.caller && this.guests.get(d.who.id)?.until === undefined && this.guests.delete(d.who.id)) this.show();
    if (d.caller) { this.calls.unshift({ id: d.caller, to: d.to!, at: this.h.now() }); this.note(d.caller, 'Возачот заврши со работа. Следното слободно такси доаѓа кај тебе.'); }
    if (why) this.note(id, why);
    this.tell(id); this.h.changed(id);
  }
  left(id: string) {
    this.stop(id); this.calls = this.calls.filter((c) => c.id !== id); this.heat.forget(id); this.drives.delete(id);
    for (const [who, d] of this.doing) if (d.suspect === id) { this.note(who, `${d.name} замина од градот.`); this.nextCall(who); }
    if (this.held.get(id)?.in === 'car') this.held.delete(id);
    for (const [who, d] of this.doing) if (d.caller === id) { d.caller = undefined; this.note(who, 'Патникот замина од градот.'); this.nextFare(who); }
  }

  /* ---------- waiter ---------- */
  startWaiter(p: Player) {
    if (this.doing.has(p.id) || p.table !== null || p.car != null || p.leash || !atBar(p.x, p.y, 1)) return;
    if ([...this.doing.values()].filter((d) => d.k === 'waiter').length >= 6) return this.note(p.id, 'Веќе служат шестмина. Обиди се подоцна!');
    this.nextGuest(p);
  }
  private nextGuest(p: Player) {
    const { h } = this, busy = h.players();
    const free = h.world.tables.filter((t) => !t.cafe && !this.taken(t.id).length && !busy.some((q) => q.table === t.id) && !h.slept?.(t.id)).flatMap((t) => t.seats.map((s, seat) => ({ t, s, seat }))).filter((q) => !h.gone?.(q.t.id, q.seat));
    if (!free.length) return this.stop(p.id, 'Сите маси се полни со вистински гости. Браво!');
    const { t, s, seat } = this.pick(free), who = this.person({ x: s.x, y: s.y, dir: s.dir, table: t.id, seat });
    this.guests.set(who.id, who); this.show();
    this.set(p.id, { k: 'waiter', stage: 'take', text: `${who.name} сака да нарача: ${t.name}`, x: s.x, y: s.y, r: 2.4, act: 'Земи нарачка', since: h.now(), soon: 0, who });
  }
  /** E at the place where something has to be done. */
  work(p: Player) {
    const k = this.doing.get(p.id)?.k; if (k === 'clean') return this.cleans(p); if (k === 'deliver') return this.delivers(p);
    const d = this.doing.get(p.id), t = this.h.now(); if (!d || d.k !== 'waiter' || !d.who || p.table !== null || p.car != null) return;
    if (d.stage === 'bar' ? !atBar(p.x, p.y, 1) : Math.hypot(p.x - d.x, p.y - d.y) > d.r + 0.5) return;
    if (t < d.soon) return;
    const g = this.guests.get(d.who.id); if (!g) return this.nextGuest(p);
    if (d.stage === 'take') {
      const drink = Math.floor(this.h.dice() * DRINKS.length) % DRINKS.length, spot = [...this.bar].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      g.say = `${DRINKS[drink]}, ве молам!`; this.show();
      return this.set(p.id, { ...d, stage: 'bar', drink, text: `Земи од шанк: ${drinkName(drink)}`, x: spot.x, y: spot.y, r: 1.6, act: `Земи: ${drinkName(drink)}`, since: t, soon: t + 600 });
    }
    if (d.stage === 'bar') { g.say = undefined; this.show(); return this.set(p.id, { ...d, stage: 'bring', text: `Однеси до ${g.name} додека е свежо`, x: g.x, y: g.y, r: 2.4, act: `Послужи: ${g.name}`, since: t, soon: t + 600, until: t + WARM }); }
    const left = Math.max(0, d.until! - t), pay = left ? WAGE + Math.round((TIP * left) / WARM / 5) * 5 : WAGE / 2;
    g.drink = d.drink!; g.say = left ? 'Благодарам!' : 'Ладно е веќе…'; g.until = t + 40_000; this.show();
    this.h.pay(p.id, pay, left ? WAITER_XP : WAITER_XP / 2, left ? 'Послужено, со бакшиш' : 'Послужено ладно'); this.h.did(p.id, 'serve');
    this.nextGuest(p);
  }

  /* ---------- cleaning the park ---------- */
  startClean(p: Player) {
    if (this.doing.has(p.id) || p.table !== null || p.car != null || p.leash) return;
    const { bins } = this, near = (q: { x: number; y: number }) => Math.hypot(q.x - p.x, q.y - p.y); if (!bins.some((b) => near(b) < TIDY.reach + 1)) return;
    const t = this.h.now(), wait = (this.cleaned.get(p.id) ?? 0) - t;
    if (wait > 0) return this.note(p.id, `Паркот е уште чист. Врати се за ${Math.ceil(wait / 60_000)} мин.`);
    const litter: Litter[] = [], free = this.walks.filter((q) => near(q) > 5 && near(q) < 75);
    for (let i = 0; i < 300 && litter.length < TIDY.things && free.length; i++) {
      // Beside the path, not in the middle of it
      const q = this.pick(free), a = this.h.dice() * Math.PI * 2, x = Math.round((q.x + Math.cos(a) * 1.6) * 100) / 100, y = Math.round((q.y + Math.sin(a) * 1.6) * 100) / 100;
      if (!blocked(this.h.world, x, y) && litter.every((o) => Math.hypot(o.x - x, o.y - y) > 7)) litter.push({ x, y, what: Math.floor(this.h.dice() * LITTER.length) % LITTER.length });
    }
    if (litter.length) this.sweep(p, { k: 'clean', stage: 'pick', text: '', x: 0, y: 0, r: TIDY.reach, since: t, soon: 0, litter, n: [0, litter.length] });
  }
  /** What lies closest is next; with nothing left, the closest bin. */
  private sweep(p: Player, d: Doing) {
    const next = (l: { x: number; y: number }[]) => [...l].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], t = this.h.now(), left = d.litter!;
    if (left.length) { const { x, y } = next(left); return this.set(p.id, { ...d, x, y, text: 'Собери го ѓубрето во паркот', act: 'Собери', since: t, soon: t + 300 }); }
    const { x, y } = next(this.bins); this.set(p.id, { ...d, stage: 'bin', x, y, n: undefined, litter: undefined, text: 'Фрли сѐ во кантата', act: 'Фрли во кантата', since: t, soon: t + 300 });
  }
  private cleans(p: Player) {
    const d = this.doing.get(p.id)!, t = this.h.now(), far = (q: { x: number; y: number }) => Math.hypot(q.x - p.x, q.y - p.y); if (p.table !== null || p.car != null || t < d.soon) return;
    if (d.stage === 'bin') {
      if (!this.bins.some((b) => far(b) < d.r + 0.5)) return;
      this.cleaned.set(p.id, t + TIDY.rest); this.stop(p.id); this.h.pay(p.id, TIDY.pay, TIDY.xp, 'Паркот е чист'); return this.h.did(p.id, 'clean');
    }
    const one = [...d.litter!].sort((a, b) => far(a) - far(b))[0]; if (far(one) > d.r + 0.5) return;
    this.sweep(p, { ...d, litter: d.litter!.filter((o) => o !== one), n: [d.n![0] + 1, d.n![1]] });
  }

  /* ---------- food to somebody's door ---------- */
  startDeliver(p: Player) {
    if (this.doing.has(p.id) || p.table !== null || p.car != null || p.leash || !atBar(p.x, p.y, 1)) return;
    this.nextParcel(p);
  }
  private nextParcel(p: Player) {
    const t = this.h.now(), ok = STOPS.filter(([, [x, y]]) => Math.hypot(x, y) > 45 && Math.hypot(x, y) < 270), [place, at] = this.pick(ok), who = this.person({ ...this.curb(at[0] + OX, at[1] + OY), dir: 0, table: null, seat: null });
    who.say = 'Гладен сум!'; this.guests.set(who.id, who); this.show();
    const metres = Math.hypot(who.x - p.x, who.y - p.y), span = PARCEL.first + (metres / PARCEL.slow) * 1000;
    this.set(p.id, { k: 'deliver', stage: 'bring', text: `Однеси ${this.pick([...FOODS]).toLowerCase()} до ${who.name}: ${place}`, x: who.x, y: who.y, r: PARCEL.near, act: 'Предај ја храната', since: t, soon: t + (metres / 30) * 1000, until: t + span, span, who, metres });
  }
  private delivers(p: Player) {
    const d = this.doing.get(p.id)!; if (p.table !== null || p.car != null) return;
    if (d.stage === 'back') { if (atBar(p.x, p.y, 1)) this.nextParcel(p); return; }
    if (Math.hypot(p.x - d.x, p.y - d.y) <= d.r + 0.5) this.handOver(p, d);
  }
  private handOver(p: Player, d: Doing) {
    const t = this.h.now(); if (t < d.soon) return;
    const left = Math.max(0, d.until! - t) / d.span!, full = PARCEL.base + PARCEL.metre * d.metres!, pay = Math.round((left ? full + PARCEL.tip * left : full / 2) / 5) * 5, g = d.who && this.guests.get(d.who.id);
    if (g) { g.say = left ? 'Благодарам! Уште е топло.' : 'Ладно е веќе…'; g.until = t + 40_000; this.show(); }
    const b = this.bar[Math.floor(this.bar.length / 2)]; this.set(p.id, { k: 'deliver', stage: 'back', text: 'Врати се во Пролет по следната нарачка', x: b.x, y: b.y, r: 1.8, act: 'Земи ја следната нарачка', since: t, soon: t });
    this.h.pay(p.id, pay, left ? PARCEL.xp : PARCEL.xp / 2, left ? 'Доставено топло, со бакшиш' : 'Доставено ладно'); this.h.did(p.id, 'deliver');
  }

  /* ---------- races ---------- */
  startRace(p: Player, n: number) {
    const race = RACES[n]; if (!race) return;
    if (p.car == null || p.carSeat !== 0) return this.note(p.id, 'Прво седни зад волан.'); if (this.doing.has(p.id)) return this.note(p.id, 'Прво заврши ја работата, или откажи ја.');
    this.set(p.id, { k: 'race', stage: 'line', race: n, at: 0, text: `${race.name}: оди на стартот. Времето тргнува кога ќе поминеш`, x: race.gates[0][0], y: race.gates[0][1], r: GATE, since: this.h.now(), soon: 0, car: p.car });
  }
  private raced(p: Player, d: Doing, c: Car) {
    const t = this.h.now(), race = RACES[d.race!], n = race.gates.length - 1; if (d.car !== c.id || t < d.soon || Math.hypot(c.x - d.x, c.y - d.y) > d.r) return;
    const next = (at: number, more: Partial<Doing>) => { const [x, y] = race.gates[at], [a, b] = race.gates[at - 1]; this.set(p.id, { ...d, at, x, y, n: [at - 1, n], text: at === n ? 'До целта!' : race.name, soon: t + (Math.max(0, Math.hypot(x - a, y - b) - 2 * GATE) / 45) * 1000, ...more }); };
    // The streets are closed for it: the police looks away
    if (d.stage === 'line') { this.leave(p.id, race.limits[2] * 2); return next(1, { stage: 'go', began: t, until: t + race.limits[2], span: race.limits[2] }); }
    if (d.at! < n) return next(d.at! + 1, {});
    const ms = t - d.began!, medal = medalOf(race, ms), won = MEDALS[medal] ?? NO_MEDAL; this.stop(p.id); this.leave(p.id, 15_000);
    const best = this.h.lap(p.id, d.race!, ms); this.h.pay(p.id, won.den, won.xp, `${race.name}: ${clockOf(ms)}${MEDALS[medal] ? `, ${MEDALS[medal].name}` : ''}`);
    this.note(p.id, `${clockOf(ms)}${MEDALS[medal] ? `. Освои ${MEDALS[medal].name}!` : `. За бронза треба ${clockOf(race.limits[2])}`}${best ? ' Твој најдобар резултат!' : ''}`); this.h.did(p.id, 'race');
  }

  /* ---------- Serdzho ---------- */
  leashed(p: Player) {
    if (this.doing.has(p.id)) return;
    const t = this.h.now(), wait = (this.rested.get(p.id) ?? 0) - t;
    if (wait > 0) return this.note(p.id, `Серџо веќе се нашета. Следната платена прошетка е за ${Math.ceil(wait / 60_000)} мин.`);
    const spots: { x: number; y: number }[] = []; let from: { x: number; y: number } = p;
    for (let i = 0; i < WALK.stops; i++) {
      const far = (q: { x: number; y: number }) => Math.hypot(q.x - from.x, q.y - from.y), ok = this.walks.filter((q) => far(q) > 22 && far(q) < 60 && !spots.includes(q));
      from = ok.length ? this.pick(ok) : [...this.walks].sort((a, b) => Math.abs(far(a) - 35) - Math.abs(far(b) - 35))[0]; spots.push(from);
    }
    this.toSpot(p, { k: 'dog', stage: 'walk', text: 'Серџо сака да души тука', x: 0, y: 0, r: 5, since: t, soon: 0, spots, at: 0 });
  }
  private toSpot(p: Player, d: Doing) { const s = d.spots![d.at!], t = this.h.now(); this.set(p.id, { ...d, x: s.x, y: s.y, n: [d.at!, d.spots!.length], since: t, soon: t + (Math.hypot(s.x - p.x, s.y - p.y) / (RUN * 1.25)) * 1000 }); }
  moved(p: Player) {
    const d = this.doing.get(p.id); if (!d || d.k !== 'dog' || !p.leash || Math.hypot(p.x - d.x, p.y - d.y) > d.r || this.h.now() < d.soon) return;
    if (d.at! + 1 < d.spots!.length) return this.toSpot(p, { ...d, at: d.at! + 1 });
    this.rested.set(p.id, this.h.now() + WALK.rest); this.stop(p.id); this.h.pay(p.id, WALK.pay, WALK.xp, 'Серџо е среќен'); this.h.did(p.id, 'dog');
  }

  /* ---------- taxi ---------- */
  boarded(p: Player) {
    if (p.car == null) return;
    for (const [id, d] of this.doing) if (d.caller === p.id && d.stage === 'fetch' && d.car === p.car) { const driver = this.h.players().find((q) => q.id === id); if (driver) this.away(driver, d); return; }
    if (p.carSeat === 0 && p.car === PATROL.id && !this.doing.has(p.id)) return this.onPatrol(p);
    if (p.carSeat !== 0 || !TAXIS.includes(p.car) || this.doing.has(p.id)) return;
    const u = this.h.purse(p.id); if (!u) return;
    if (levelOf(u.xp) < DRIVER) return this.note(p.id, `Можеш да го возиш, но патниците сакаат возач од ниво ${DRIVER}.`);
    this.set(p.id, { k: 'taxi', stage: 'free', text: 'Чекаш патник…', x: p.x, y: p.y, r: 0, since: this.h.now(), soon: 0, car: p.car });
    this.nextFare(p.id);
  }
  alighted(p: Player) {
    this.onFoot(p); const k = this.doing.get(p.id)?.k; if (k === 'police') return this.stop(p.id, 'Смената ти заврши.');
    if (k === 'taxi') this.stop(p.id, 'Смената ти заврши.'); if (k === 'race') this.stop(p.id, 'Излезе од колата. Трката заврши.');
  }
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
      this.note(q.id, `${p.name} доаѓа со такси по тебе. Остани до патот и влези.`);
      return this.set(id, { ...base, x: q.x, y: q.y, text: `${q.name} чека такси. Оди таму`, caller: q.id, to: c.to });
    }
    const far = (i: number) => Math.hypot(STOPS[i][1][0] + OX - p.x, STOPS[i][1][1] + OY - p.y), all = STOPS.map((_, i) => i);
    const from = this.pick(all.filter((i) => far(i) > 25 && far(i) < 190).length ? all.filter((i) => far(i) > 25 && far(i) < 190) : all), a = STOPS[from][1];
    const to = this.pick(all.filter((i) => Math.hypot(STOPS[i][1][0] - a[0], STOPS[i][1][1] - a[1]) >= 90)), x = a[0] + OX, y = a[1] + OY;
    const who = this.person({ ...this.curb(x, y), dir: 0, table: null, seat: null }); who.say = 'Такси!'; this.guests.set(who.id, who); this.show();
    this.set(id, { ...base, x, y, text: `Земи патник ${who.name}: ${STOPS[from][0]}`, who, to });
  }
  /** They got in. */
  private away(p: Player, d: Doing) {
    const [name, at] = STOPS[d.to!], x = at[0] + OX, y = at[1] + OY, metres = Math.hypot(x - p.x, y - p.y), t = this.h.now(), was = d.who;
    if (was && this.guests.delete(was.id)) this.show();
    this.set(p.id, { ...d, stage: 'drive', text: `Вози го патникот${was ? ` ${was.name}` : ''} до: ${name}, без удари`, x, y, metres, who: undefined, bumps: 0, soon: t + (metres / 25) * 900, since: t });
  }
  /** `v`: how fast it was a moment ago, and how long ago that was. */
  drove(p: Player, c: Car, v: number, ms: number) {
    this.speeding(p, c);
    const d = this.doing.get(p.id); if (d?.k === 'police') return this.patrol(p, d, c); if (d?.k === 'race') return this.raced(p, d, c);
    if (d?.k === 'deliver' && d.stage === 'bring' && Math.abs(c.v) < 1 && Math.hypot(c.x - d.x, c.y - d.y) <= FARE.near) return this.handOver(p, d);
    if (!d || d.k !== 'taxi' || d.car !== c.id) return;
    if (d.stage === 'drive' && Math.abs(v) > 6 && c.v * Math.sign(v) < 1.5 && ms < 260) { d.bumps!++; this.note(p.id, 'Леле! Тоа ти одзеде дел од наплатата.'); }
    if (d.stage === 'free' || Math.abs(c.v) > 1 || Math.hypot(c.x - d.x, c.y - d.y) > d.r || this.h.now() < d.soon) return;
    if (d.stage === 'fetch') { if (!d.caller) this.away(p, d); return; } // a real one gets in by themselves
    const full = fareOf(d.metres!), fare = Math.max(full / 2, full - d.bumps! * FARE.bump);
    let got = fare;
    if (d.caller) { const u = this.h.purse(d.caller), q = this.h.players().find((o) => o.id === d.caller); if (q?.car !== c.id) got = 0; else if (u) { got = Math.min(u.coins, fare); this.h.pay(d.caller, -got, 0, 'Такси'); } }
    d.caller = undefined; this.h.pay(p.id, got, got ? FARE.xp : 0, d.bumps ? `Возење, удари: ${d.bumps}` : 'Возење без ниту еден удар');
    this.nextFare(p.id);
  }
  call(p: Player, to: number) {
    if (!STOPS[to] || p.car != null || this.calls.some((c) => c.id === p.id) || [...this.doing.values()].some((d) => d.caller === p.id)) return;
    const drivers = [...this.doing.entries()].filter(([id, d]) => d.k === 'taxi' && id !== p.id);
    if (!drivers.length) return this.note(p.id, 'Моментално нема таксист на смена.');
    this.calls.push({ id: p.id, to, at: this.h.now() });
    const free = drivers.find(([, d]) => d.stage === 'fetch' && !d.caller);
    if (free) { const w = free[1].who; if (w && this.guests.delete(w.id)) this.show(); this.nextFare(free[0]); } else this.note(p.id, 'Таксито е зафатено. Следно доаѓа кај тебе.');
  }

  /* ---------- police ---------- */
  private onPatrol(p: Player) {
    const u = this.h.purse(p.id); if (!u) return;
    if (levelOf(u.xp) < OFFICER) return this.note(p.id, `Можеш да ја возиш, но полицаец се станува од ниво ${OFFICER}.`);
    this.set(p.id, { k: 'police', stage: 'free', text: 'Во патрола…', x: p.x, y: p.y, r: 0, since: this.h.now(), soon: 0, car: PATROL.id });
    this.nextCall(p.id);
  }
  /** Somebody did something silly: go and get them. */
  private nextCall(id: string) {
    const d = this.doing.get(id), p = this.h.players().find((q) => q.id === id), t = this.h.now(); if (!d || !p || d.k !== 'police') return;
    if (d.who && this.guests.delete(d.who.id)) this.show();
    const far = (i: number) => Math.hypot(STOPS[i][1][0] + OX - p.x, STOPS[i][1][1] + OY - p.y), all = STOPS.map((_, i) => i), ok = all.filter((i) => far(i) > 60 && far(i) < 260), at = this.pick(ok.length ? ok : all), x = STOPS[at][1][0] + OX, y = STOPS[at][1][1] + OY;
    const who = this.person({ ...this.curb(x, y), dir: 0, table: null, seat: null }); who.say = this.pick(['Не бев јас!', 'Што гледаш?', 'Јас? Никогаш!']); this.guests.set(who.id, who); this.show(); this.h.siren(id, false);
    this.set(id, { k: 'police', stage: 'fetch', text: `${who.name} ${this.pick(CRIMES)}. Уапси: ${STOPS[at][0]}`, x, y, r: FARE.near, since: t, soon: t + 1500, car: d.car, who, name: who.name });
  }
  private toStation(id: string, d: Doing, from: { x: number; y: number }, more: Partial<Doing>) {
    const metres = Math.hypot(PATROL.x - from.x, PATROL.y - from.y), t = this.h.now();
    this.set(id, { ...d, stage: 'bring', x: PATROL.x, y: PATROL.y, r: LAW.door, metres, who: undefined, since: t, soon: t + Math.max(2500, (Math.max(0, metres - LAW.door) / TOP) * 900), text: `${d.name} во полициска станица`, ...more });
  }
  /** Is this driver too fast, and is a patrol car around that has nobody in it? */
  private speeding(p: Player, c: Car) {
    this.drives.set(p.id, c.id);
    const t = this.h.now(), much = c.id === PATROL.id ? 0 : this.heat.drive(p.id, c.v); if (c.id === PATROL.id || Math.abs(c.v) <= LAW.limit) return this.watch(p.id);
    this.watch(p.id);
    if (much < STOP.seen || this.h.chased(p.id) || (this.peace.get(p.id) ?? 0) > t || !this.h.purse(p.id) || [...this.doing.values()].some((d) => d.suspect === p.id)) return;
    for (const [id, d] of this.doing) {
      const car = this.h.car(d.car ?? -1); if (d.k !== 'police' || d.stage !== 'fetch' || id === p.id || !car || Math.hypot(car.x - c.x, car.y - c.y) > LAW.sight) continue;
      if (d.who && this.guests.delete(d.who.id)) this.show();
      this.note(p.id, 'Возиш пребрзо и полицијата те виде! Застани или бегај.'); this.h.siren(id, true);
      return this.set(id, { ...d, stage: 'chase', who: undefined, suspect: p.id, name: p.name, text: `${p.name} вози пребрзо! Остани блиску за да има фаќање`, x: c.x, y: c.y, r: LAW.near, since: t, soon: 0, until: t + LAW.chase, span: LAW.chase, hold: 0, seen: t, told: t });
    }
  }
  /** How a chase goes on; id: the officer or the one they are after. */
  private watch(who?: string) {
    const t = this.h.now();
    for (const [id, d] of this.doing) {
      if (d.k !== 'police' || (who && who !== id && who !== d.suspect)) continue;
      if (d.stage === 'bring' && d.suspect && t > d.until!) { for (const [who, x] of [...this.held]) if (x.by === id && x.in === 'car') this.free(who, 'Траеше предолго: слободно оди.'); this.note(id, `Траеше предолго. ${d.name} е на слобода.`); this.nextCall(id); continue; }
      if (d.stage !== 'chase') continue;
      const mine = this.h.car(d.car!), p = this.h.players().find((q) => q.id === d.suspect); if (!mine || !p) { this.nextCall(id); continue; }
      const close = Math.hypot(mine.x - p.x, mine.y - p.y) <= d.r, dt = Math.min(1500, t - d.seen!); d.seen = t; d.hold = Math.max(0, d.hold! + (close ? dt : -dt / 3)); d.x = p.x; d.y = p.y;
      if (d.hold >= LAW.hold) { this.arrest(id, d, p); continue; }
      if (t > d.until!) { this.peace.set(p.id, t + LAW.peace / 3); this.note(p.id, 'Ѝ избега на полицијата!'); this.note(id, `${d.name} избега.`); this.nextCall(id); continue; }
      if (t - d.told! < 500) continue;
      d.told = t; d.text = close ? `Остани блиску: ${d.name}! ${Math.round((d.hold / LAW.hold) * 100)}%` : `${d.name} вози пребрзо! Остани блиску за да има фаќање`; this.tell(id);
    }
  }
  /** Whoever drove this car gets out and lets a player have it. */
  lends(c: Car) { const g: Customer & { until?: number } = this.person({ ...this.curb(c.x, c.y), dir: 0, table: null, seat: null }); g.say = this.pick(['Ајде, вози ти!', 'Само внимавај со неа!', 'Врати ми ја цела!']); g.until = this.h.now() + 40_000; this.guests.set(g.id, g); this.show(); }
  /** The police has them once more; true when it is the cell this time. Only a fine the first time, and every other time after that. */
  caught(id: string) { const u = this.h.purse(id); if (!u) return true; u.caught = (u.caught ?? 0) + 1; return u.caught % JAILED === 0; }
  /** Whoever sits in the car this one drives, or has just got out of. */
  private mates(id: string) { const car = this.drives.get(id); return car === undefined || car === PATROL.id ? [] : this.h.players().filter((q) => q.id !== id && q.car === car).map((q) => q.id); }
  /** Straight into the cell, with everybody in the car. */
  jail(id: string) { for (const q of [id, ...this.mates(id)]) { this.stop(q, 'Смената ти заврши.'); this.lockUp(q, ''); if (q !== id) this.note(q, 'И ти беше во колата, па и ти одиш во затвор.'); } }
  private arrest(id: string, d: Doing, p: Player) {
    const t = this.h.now(), u = this.h.purse(p.id), from = { x: p.x, y: p.y }, cell = this.caught(p.id), mates = this.mates(p.id); this.heat.set(p.id, 0);
    if (!cell) {
      this.h.pay(p.id, -Math.min(u!.coins, LAW.fine), 0, 'Казна за брзина'); this.peace.set(p.id, t + LAW.peace / 2); this.note(p.id, 'Полицијата те фати: овој пат казна. Следниот пат, в затвор!');
      this.h.pay(id, LAW.pay, LAW.xp, `Фаќање: ${d.name}`); this.note(id, `${d.name} доби казна. Следниот пат следува ќелија.`); return this.nextCall(id);
    }
    if (u) this.h.pay(p.id, -Math.min(u.coins, LAW.fine), 0, 'Казна за брзина');
    const along = (q: string) => { this.stop(q); if (this.h.take(q, { car: d.car! })) this.held.set(q, { in: 'car', until: t + LAW.ride, by: id }); else this.lockUp(q, id); this.note(q, 'И ти беше во колата, па и ти одиш во затвор.'); };
    if (!this.h.take(p.id, { car: d.car! })) { this.lockUp(p.id, id); for (const q of mates) this.lockUp(q, id); this.h.pay(id, LAW.pay, LAW.xp, `Фаќање: ${d.name}`); return this.nextCall(id); } // the car is full
    this.held.set(p.id, { in: 'car', until: t + LAW.ride, by: id }); this.note(p.id, 'Уапсен си поради брзо возење.'); mates.forEach(along);
    this.toStation(id, d, from, { until: t + LAW.ride, span: LAW.ride });
  }
  /** Out of the car during a chase: who is right there has them, otherwise they are gone in the crowd. */
  private onFoot(p: Player) {
    for (const [id, d] of this.doing) if (d.suspect === p.id && d.stage === 'chase') { const c = this.h.car(d.car!); if (c && Math.hypot(c.x - p.x, c.y - p.y) < LAW.near + 7) this.arrest(id, d, p); else { this.note(id, `${d.name} исчезна во толпата.`); this.nextCall(id); } }
  }
  private lockUp(id: string, by: string) {
    const until = this.h.now() + LAW.jail, spot = jailSpot([...this.held.values()].filter((x) => x.in === 'cell').length); this.held.set(id, { in: 'cell', until, by });
    this.h.take(id, spot); this.h.tell(id, { t: 'jail', left: LAW.jail, ...spot });
  }
  private free(id: string, why: string) { const was = this.held.get(id); if (!was) return; this.held.delete(id); this.peace.set(id, this.h.now() + LAW.peace); if (was.in === 'cell') this.h.tell(id, { t: 'jail', left: 0, x: 0, y: 0 }); this.note(id, why); }
  /** Is an officer after them, are they held, or have they just been? */
  pursued(id: string) { return this.held.has(id) || (this.peace.get(id) ?? 0) > this.h.now() || [...this.doing.values()].some((d) => d.suspect === id); }
  /** Nobody comes for them for a while. */
  leave(id: string, ms: number) { this.peace.set(id, this.h.now() + ms); this.heat.set(id, 0); }
  /** Does the police hold this person, and where? */
  holds(id: string) { return this.held.get(id)?.in; }
  /** They came back after a refresh, and are still in the cell. */
  back(p: Player) { const x = this.held.get(p.id); if (x?.in === 'cell') { const spot = inJail(p.x, p.y) ? { x: p.x, y: p.y } : jailSpot(0); this.h.take(p.id, spot); this.h.tell(p.id, { t: 'jail', left: Math.max(1, x.until - this.h.now()), ...spot }); } else if (x && p.car !== PATROL.id) this.held.delete(p.id); }
  private patrol(p: Player, d: Doing, c: Car) {
    if (c.id !== d.car) return; if (d.stage === 'chase') return this.watch(p.id);
    if (Math.abs(c.v) > 1 || Math.hypot(c.x - d.x, c.y - d.y) > d.r || this.h.now() < d.soon) return;
    if (d.stage === 'fetch') { const w = d.who; if (w && this.guests.delete(w.id)) this.show(); return this.toStation(p.id, d, c, {}); }
    if (d.stage !== 'bring') return;
    if (d.suspect) { for (const [who, x] of [...this.held]) if (x.by === p.id && x.in === 'car') this.lockUp(who, p.id); this.h.pay(p.id, LAW.pay, LAW.xp, `${d.name} е зад решетки`); } else {
      const spot = jailSpot(this.n), g: Customer & { until?: number } = this.person({ ...spot, dir: 3, table: null, seat: null }); g.name = d.name!; g.say = 'Пуштете ме!'; g.until = this.h.now() + 40_000; this.guests.set(g.id, g); this.show();
      this.h.pay(p.id, callPay(d.metres!), LAW.callXp, `${d.name} е зад решетки`);
    }
    this.nextCall(p.id);
  }

  /* ---------- now and then ---------- */
  fived(a: string, b: string) { const k = `five ${[a, b].sort().join()}`, t = this.h.now(); if (t - (this.together.get(k) ?? -Infinity) < 600_000) return; this.together.set(k, t); this.h.pay(a, 0, 3, 'Дај пет'); this.h.pay(b, 0, 3, 'Дај пет'); this.h.did(a, 'five'); this.h.did(b, 'five'); }
  tick() {
    const t = this.h.now(); let gone = false;
    for (const [id, g] of this.guests) if (g.until && t > g.until) { this.guests.delete(id); gone = true; } else if (g.say && g.until && t > g.until - 36_000) { g.say = undefined; gone = true; }
    if (gone) this.show();
    for (const [id, d] of this.doing) if (d.k === 'race' && d.began && t > d.began + d.span! * 2) this.stop(id, 'Трката траеше предолго и заврши.');
    this.watch(); for (const [id, x] of this.held) if (x.in === 'cell' && t > x.until) this.free(id, 'Пак си на слобода. Вози полека!');
    this.calls = this.calls.filter((c) => t - c.at < 300_000);
    if (t - this.beat < 60_000) return;
    this.beat = t;
    for (const [k, at] of this.together) if (t - at > 600_000) this.together.delete(k);
    for (const m of [this.rested, this.cleaned]) for (const [k, at] of m) if (at < t) m.delete(k);
    for (const [k, at] of this.peace) if (at < t) this.peace.delete(k);
    // Company counts: at a table, or on a drive
    const all = this.h.players();
    for (const p of all) if (all.some((q) => q !== p && ((p.table !== null && q.table === p.table) || (p.car != null && q.car === p.car)))) this.h.pay(p.id, 0, 2, '');
  }
}
