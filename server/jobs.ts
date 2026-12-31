/** Work in town: serving guests in Prolet, walking Serdzho, driving a taxi. Everything is checked here, where nobody can cheat. */
import { Heat } from './patrol.js';
import { STOP } from '../shared/heat.js';
import { PATROL, TAXIS, TOP, type Car } from '../shared/cars.js';
import { isMoped } from '../shared/moped.js';
import { randomLook } from '../shared/look.js';
import { DETOUR, wayTo } from './ways.js';
import { atBar, BAR, blocked, idx, OX, OY, PARK_PATHS, parkBins, T, type World } from '../shared/world.js';
import { inJail, jailSpot } from '../shared/station.js';
import { callPay, CRIMES, DRIVER, drinkName, FARE, fareOf, JAILED, LAW, levelOf, LITTER, TIDY, NAMES, OFFICER, PARCEL, STOPS, WALK, WARM, warmFor, type Customer, type Hand, type Job, type Litter } from '../shared/jobs.js';
import { CAKE, delivered, dents, driven, PACE, patrolled, quick, served, SHAKEN, SMOOTH, WORTH, type CareerId, type Exam, type Grade } from '../shared/careers.js';
import { HALL } from '../shared/crews.js';
import { FISHING } from '../shared/fish.js';
import { MIX, type Twist } from '../shared/acts.js';
import type { Careers } from './career.js';
import type { Errand, Parcel } from './orders.js';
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
  /** what a piece of work brings, and who may do it */ careers: Careers; /** did they do anything lately? */ alive(id: string): boolean; /** is their browser connected? */ here(id: string): boolean;
  /** this person looks different now */ changed(id: string): void;
  /** out of wherever they are, into this car or onto this spot; false: no seat left */ take(id: string, to: { car: number } | { x: number; y: number }): boolean;
  /** the siren of the patrol car this person drives */ siren(id: string, on: boolean): void;
  /** the town's own patrol car is after them */ chased(id: string): boolean;
  /** one more of these for the things of the day */ did(id: string, what: Did): void;
  /** in a night race: gives how many minutes this catch is worth, and then it is all settled */ serious?(suspect: string, officer: string): number | undefined;
  /** what the higher ranks bring, see shifts.ts: is there a panel now; how is the next piece different */ act?(id: string, c: CareerId): boolean; twist?(id: string, c: CareerId): Twist | undefined;
  /** see orders.ts: food by phone that waits for a courier, somebody real at a table */ meal?(id: string): Parcel | undefined; guest?(id: string): (Errand & { p: Player; drink: number }) | undefined;
  /** a race is over: true when it is their own best time */ lap(id: string, race: number, ms: number): boolean;
}
/** One order in somebody's hands. */
interface Order { who: Customer; drink?: number; /** what they took from the bar for it */ got?: number; metres: number; from: number; until: number; span: number; /** the parcel, in percent */ cond: number; cake: boolean; food?: string; place?: string; /** goods that break easily */ load?: true; /** a real person, or one who called */ real?: Errand; /** cooked by the same hands */ more?: number }
interface Doing extends Omit<Job, 'hands'> { hands?: Order[]; twist?: Twist; /** places still to go to, and minutes so far, in one ride */ legs?: number; worth?: number; /** the exam wants pieces of this kind */ mode?: Exam['mode']; /** orders are hidden from then on */ hides?: number; /** goes on by itself then */ next?: number; /** the whole round began */ from?: number; /** under so many ms it is great, and good */ pace?: readonly [number, number]; /** a call about a parked car */ park?: boolean; /** which race, and since when the clock runs */ race?: number; began?: number; stage: string; since: number; /** not possible any sooner */ soon: number; until?: number; who?: Customer; spots?: { x: number; y: number }[]; at?: number; metres?: number; bumps?: number; fast?: number; to?: number; /** a real person who called */ caller?: string; car?: number; /** how long the bar takes, if not as long as a warm drink */ span?: number; /** a real person who drives too fast */ suspect?: string; name?: string; hold?: number; seen?: number; told?: number; /** the last bump, and one that somebody else is to blame for */ hitAt?: number; excuse?: number }
const RUN = 7; // metres per second
/** Whoever travels works meanwhile, so nobody waits longer than this for the next ride, call or parcel. */
const PATIENCE = 15_000;
interface Call { id: string; to: number; at: number }
const CAREER_OF: Partial<Record<Job['k'], CareerId>> = { waiter: 'prolet', deliver: 'courier', taxi: 'taxi', police: 'police', clean: 'town' };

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
  /** rounds in the park, and drives without a bump, one after the other */ private rounds = new Map<string, number>(); private smooth = new Map<string, number>();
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
    const { k, text, x, y, r, act, drink, n, litter, wait, picks, whose } = d, t = this.h.now(), hands = d.hands?.length && d.stage !== 'wait' ? d.hands.map((o) => this.hand(d, o)) : undefined, first = d.stage === 'bring' ? hands?.[0] : undefined;
    this.h.tell(id, { t: 'job', job: { k, text, x, y, r, act, drink, n, litter, ...(d.until && { left: Math.max(0, d.until - t), of: d.span ?? WARM }), ...(first && { left: first.left, of: first.of }), ...(d.next && wait && { left: Math.max(0, d.next - t), of: d.span, wait }), ...(hands && (hands.length > 1 || k === 'deliver' || d.stage === 'bar') && { hands }), ...(picks && { picks, whose }) } });
  }
  private hand(d: Doing, o: Order): Hand {
    const on = d.stage === 'bring', secret = d.hides !== undefined && !on && this.h.now() >= d.hides, drink = on ? o.got : secret ? undefined : o.drink;
    return { who: o.who.name, x: o.who.x, y: o.who.y, ...(drink !== undefined && { drink }), ...(on && { left: Math.max(0, o.until - this.h.now()), of: o.span, act: d.k === 'waiter' ? `Послужи: ${o.who.name}` : `Предај на ${o.who.name}` }), ...(d.k === 'deliver' && { cond: Math.round(o.cond) }), ...(o.cake && { cake: true }), ...(o.load && { load: true }) };
  }
  /** Nobody is faster than the clock: the next one comes in so many ms, and until then one sees why. */
  private pause(id: string, d: Doing, ms: number) { const t = this.h.now(); this.set(id, { ...d, wait: true, next: t + ms, span: ms, since: t, until: undefined, drink: undefined, n: undefined }); }
  /** The pause is over. */
  private goOn(id: string, d: Doing) {
    const p = this.h.players().find((q) => q.id === id); if (!p) return;
    if (d.stage !== 'warn' && !d.hands?.length && this.h.act?.(id, CAREER_OF[d.k]!)) return; // asked again in a moment
    if (d.k === 'waiter') return this.offer(p, []); if (d.k === 'taxi') return this.nextFare(id); if (d.k === 'police') return d.stage === 'warn' ? this.warns(p, d) : this.nextCall(id);
    if (d.hands?.length && atBar(p.x, p.y, 1) && p.car == null && p.table === null) return this.load(p, d); this.dismiss(d); this.set(id, this.toBack()); if (!d.hands?.length) this.delivers(p);
  }
  /** In the middle of something that will be graded? */
  working(id: string) { const d = this.doing.get(id); return !!d && !/^(wait|free|back|line)$/.test(d.stage) && !(d.stage === 'fetch' && !d.park); }
  /** What the exam wants of this piece; one of the higher ranks only counts what is special about them. */
  private mode(id: string, c: CareerId, twist?: Twist) { const m = this.h.careers.mode(id, c); return m === 'act' && !twist ? undefined : m; }
  /** Between two pieces of this work. */
  rests(id: string) { const d = this.doing.get(id); return d?.wait ? CAREER_OF[d.k] : undefined; }
  /** Couriers who may bring food to real people. */
  couriers() { return [...this.doing].flatMap(([id, d]) => (d.k === 'deliver' && this.h.careers.rank(id, 'courier') >= MIX.rank ? [id] : [])); }
  /** Whoever waits for this one, in their hands or ahead. */
  private waiting(d: Doing) { return [...(d.who ? [d.who] : []), ...(d.hands ?? []).map((o) => o.who)]; }
  /** They go home, unless they were served. */
  private dismiss(d: Doing) { for (const o of d.hands ?? []) o.real?.lost(); let gone = false; for (const w of this.waiting(d)) if (this.guests.get(w.id)?.until === undefined && this.guests.delete(w.id)) gone = true; if (gone) this.show(); }
  private set(id: string, d: Doing) { const was = this.doing.get(id); this.doing.set(id, d); this.tell(id); if (was?.k !== d.k || was.drink !== d.drink || was.stage !== d.stage || was.hands?.length !== d.hands?.length) this.h.changed(id); }
  /** What others can see of it. */
  seen(id: string): Player['job'] { const d = this.doing.get(id); return d ? { k: d.k, ...(d.stage === 'bring' && { drink: d.hands?.[0]?.got ?? d.drink }) } : undefined; }

  stop(id: string, why = '') {
    const d = this.doing.get(id); if (!d) return;
    this.doing.delete(id);
    if (d.k === 'race') this.leave(id, 5000);
    if (d.k === 'police') { this.h.siren(id, false); for (const [who, x] of this.held) if (x.by === id && x.in === 'car') { this.held.delete(who); this.note(who, 'Полицаецот те пушти.'); } }
    if (!d.caller) this.dismiss(d);
    if (d.caller) { this.calls.unshift({ id: d.caller, to: d.to!, at: this.h.now() }); this.note(d.caller, 'Возачот заврши со работа. Следното слободно такси доаѓа кај тебе.'); }
    if (why) this.note(id, why);
    this.tell(id); this.h.changed(id);
  }
  /** „Доста за денес“. Before an order is taken nobody minds; after that somebody waits for nothing. */
  quits(id: string) {
    const d = this.doing.get(id), { careers } = this.h; this.stop(id); if (!d) return;
    const n = d.hands?.length ?? 0, left = (c: 'prolet' | 'courier' | 'taxi' | 'police', min: number, why: string) => { careers.done(id, c, min, 2, why, { unpaid: true }); };
    if (d.k === 'waiter' && n && d.stage !== 'wait') left('prolet', WORTH.waiter * n, 'Гостите останаа без пијалак'); else if (d.k === 'deliver' && d.stage === 'bring') left('courier', d.hands!.reduce((s, o) => s + WORTH.parcel(o.metres), 0), 'Храната не стигна');
    else if (d.k === 'taxi' && d.stage === 'drive') left('taxi', fareOf(d.metres!) / 100, 'Патникот остана на пат'); else if (d.k === 'police' && (d.stage === 'bring' || d.stage === 'beat') && !d.suspect) left('police', callPay(d.metres!) / 100, 'Повикот остана незавршен');
  }
  left(id: string) {
    this.h.careers.left(id); this.smooth.delete(id); this.rounds.delete(id); this.stop(id); this.calls = this.calls.filter((c) => c.id !== id); this.heat.forget(id); this.drives.delete(id);
    for (const [who, d] of this.doing) if (d.suspect === id) { this.note(who, `${d.name} замина од градот.`); this.nextCall(who); }
    if (this.held.get(id)?.in === 'car') this.held.delete(id);
    for (const [who, d] of this.doing) if (d.caller === id) { d.caller = undefined; this.note(who, 'Патникот замина од градот.'); this.nextFare(who); }
  }

  /* ---------- waiter ---------- */
  startWaiter(p: Player) {
    if (this.doing.has(p.id) || p.table !== null || p.car != null || p.leash || !atBar(p.x, p.y, 1)) return;
    if ([...this.doing.values()].filter((d) => d.k === 'waiter').length >= HALL) return this.note(p.id, 'Салата е полна со келнери. Обиди се подоцна!');
    const no = this.h.careers.begin(p.id, 'prolet'); if (no) return this.note(p.id, no);
    this.nextGuest(p);
  }
  private nextGuest(p: Player) {
    const ms = this.h.careers.wait(p.id, WORTH.waiter), d = this.doing.get(p.id); if (ms <= 0 && !d) return this.offer(p, []);
    this.pause(p.id, { k: 'waiter', stage: 'wait', ...this.toWipe(p), r: 2.4, act: 'Избриши маса', text: d ? 'Следниот гост доаѓа. Дотогаш избриши некоја маса' : 'Гостите доаѓаат', since: 0, soon: 0 }, Math.max(2000, ms));
  }
  /** A free table that could do with a cloth. */
  private toWipe(p: Player, not?: { x: number; y: number }) { const l = this.empty().map(({ s }) => ({ x: s.x, y: s.y })).filter((q) => !not || Math.hypot(q.x - not.x, q.y - not.y) > 3), near = l.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 5); return near.length ? this.pick(near) : not ?? { x: p.x, y: p.y }; }
  private empty() {
    const { h } = this, busy = h.players();
    return h.world.tables.filter((t) => !t.cafe && !this.taken(t.id).length && !busy.some((q) => q.table === t.id) && !h.slept?.(t.id)).flatMap((t) => t.seats.map((s, seat) => ({ t, s, seat }))).filter((q) => !h.gone?.(q.t.id, q.seat));
  }
  /** Somebody new wants to order; `hands`: what was ordered already. */
  private offer(p: Player, hands: Order[], hides?: number) {
    const { h } = this; if (!hands.length) {
      h.twist?.(p.id, 'prolet'); const g = h.careers.rank(p.id, 'prolet') >= MIX.rank && h.careers.mode(p.id, 'prolet') === undefined ? h.guest?.(p.id) : undefined;
      if (g) { h.careers.fair.begin(p.id); return this.toBar(p, [{ who: { id: `real-${g.id}`, name: g.name, look: g.p.look, x: g.p.x, y: g.p.y, dir: g.p.dir, table: g.p.table, seat: g.p.seat, drink: null }, drink: g.drink, metres: 0, from: h.now(), until: 0, span: WARM, cond: 100, cake: false, real: g }]); }
    }
    const free = this.empty();
    if (!free.length) return hands.length ? this.toBar(p, hands, hides) : this.stop(p.id, 'Сите маси се полни со вистински гости. Браво!');
    const { t, s, seat } = this.pick(free), who = this.person({ x: s.x, y: s.y, dir: s.dir, table: t.id, seat });
    this.guests.set(who.id, who); this.show(); if (!hands.length) h.careers.fair.begin(p.id);
    const more = hands.length ? `. Потоа ${who.name}: ${t.name}, или веднаш на шанк` : '';
    this.set(p.id, { k: 'waiter', stage: 'take', text: hands.length ? `${hands[0].who.name}: ${drinkName(hands[0].drink!)}${more}` : `${who.name} сака да нарача: ${t.name}`, x: s.x, y: s.y, r: 2.4, act: 'Земи нарачка', since: h.now(), soon: hands.length ? h.now() + 300 : 0, who, hands, hides, mode: this.mode(p.id, 'prolet') });
  }
  /** E at the place where something has to be done. */
  work(p: Player) {
    const k = this.doing.get(p.id)?.k; if (k === 'clean') return this.cleans(p); if (k === 'deliver') return this.delivers(p);
    const d = this.doing.get(p.id), t = this.h.now(); if (!d || d.k !== 'waiter' || p.table !== null || p.car != null || t < d.soon) return;
    const near = (q: { x: number; y: number }, r = d.r + 0.5) => Math.hypot(p.x - q.x, p.y - q.y) <= r;
    if (d.stage === 'wait') { if (near(d)) this.set(p.id, { ...d, ...this.toWipe(p, d), text: 'Масата блеска! Следниот гост доаѓа', soon: t + 600 }); return; }
    if (d.stage === 'take') {
      if (!near(d)) { if (d.hands!.length && atBar(p.x, p.y, 1)) { this.dismiss({ ...d, hands: [] }); this.toBar(p, d.hands!, d.hides); this.work(p); } return; } // one is enough for now
      const g = this.guests.get(d.who!.id); if (!g) return d.hands!.length ? this.toBar(p, d.hands!, d.hides) : this.offer(p, []);
      const drink = Math.floor(this.h.dice() * DRINKS.length) % DRINKS.length, rank = this.h.careers.rank(p.id, 'prolet'), hands = [...d.hands!, { who: g, drink, metres: 0, from: t, until: 0, span: WARM, cond: 100, cake: false }], hides = rank >= 3 || d.mode === 'memory' ? t + 4000 : undefined;
      g.say = `${DRINKS[drink]}, ве молам!`; this.show();
      return rank >= 2 && hands.length < 2 ? this.offer(p, hands, hides) : this.toBar(p, hands, hides);
    }
    if (d.stage === 'bar') { if (!atBar(p.x, p.y, 1)) return; if (d.picks) return this.tell(p.id); d.hands!.forEach((o) => { o.got = o.drink; }); return this.carry(p, d); }
    const o = [...d.hands!].sort((a, b) => Math.hypot(a.who.x - p.x, a.who.y - p.y) - Math.hypot(b.who.x - p.x, b.who.y - p.y))[0]; if (!o || !near(o.who)) return;
    this.serve(p, d, o);
  }
  private toBar(p: Player, hands: Order[], hides?: number) {
    const t = this.h.now(), spot = [...this.bar].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], names = hands.map((o) => drinkName(o.drink!)).join(' и ');
    const d: Doing = { k: 'waiter', stage: 'bar', x: spot.x, y: spot.y, r: 1.6, since: t, soon: t + 600, hands, hides, mode: this.mode(p.id, 'prolet'), text: `Земи од шанк: ${names}${hands[0].real ? ` за ${hands[0].who.name}, вистински гост` : ''}`, act: `Земи: ${names}`, drink: hands[0].drink };
    this.set(p.id, hides === undefined ? d : { ...d, drink: undefined, act: 'Избери пијалак', text: hides <= t ? 'Што нарачаа? Избери на шанкот' : `Запомни! ${hands.map((o) => `${o.who.name}: ${drinkName(o.drink!)}`).join(', ')}`, ...this.asks(hands) });
  }
  /** Which of these did they order? */
  private asks(hands: Order[]) {
    const o = hands.find((q) => q.got === undefined)!, others = DRINKS.map((_, i) => i).filter((i) => i !== o.drink), picks = [o.drink!];
    while (picks.length < 4) picks.push(...others.splice(Math.floor(this.h.dice() * others.length) % others.length, 1));
    return { whose: o.who.name, picks: picks.map((v) => [v, this.h.dice()]).sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(([v]) => v) };
  }
  /** At the bar, out of the head. */
  choose(p: Player, drink: unknown) {
    const d = this.doing.get(p.id), t = this.h.now(); if (d?.k !== 'waiter' || d.stage !== 'bar' || !d.picks?.includes(drink as number) || t < d.soon || p.table !== null || p.car != null || !atBar(p.x, p.y, 1)) return;
    d.hands!.find((o) => o.got === undefined)!.got = drink as number;
    if (d.hands!.every((o) => o.got !== undefined)) return this.carry(p, d); this.set(p.id, { ...d, ...this.asks(d.hands!), text: 'А што беше второто?', soon: t + 200 });
  }
  private carry(p: Player, d: Doing) {
    const t = this.h.now(), span = WARM + (d.hands!.length - 1) * 5000; for (const o of d.hands!) { const g = this.guests.get(o.who.id); if (g) g.say = undefined; o.until = t + span; o.span = span; } this.show();
    this.goals(p, { ...d, stage: 'bring', picks: undefined, whose: undefined, drink: d.hands![0].got, soon: t + 600 });
  }
  /** On to whoever is closest of those still waiting. */
  private goals(p: Player, d: Doing) {
    const o = [...d.hands!].sort((a, b) => Math.hypot(a.who.x - p.x, a.who.y - p.y) - Math.hypot(b.who.x - p.x, b.who.y - p.y))[0], hands = [o, ...d.hands!.filter((q) => q !== o)], { x, y, name } = o.who;
    this.set(p.id, { ...d, hands, x, y, r: d.k === 'deliver' ? PARCEL.near : 2.4, drink: o.got, act: d.k === 'deliver' ? 'Предај ја храната' : `Послужи: ${name}`, text: d.k === 'deliver' ? `Однеси ${o.food} до ${name}: ${o.place}` : `Однеси до ${name} додека е свежо`, since: this.h.now() });
  }
  private serve(p: Player, d: Doing, o: Order) {
    const { h } = this, t = h.now(), left = o.until - t, right = o.got === o.drink, grade: Grade = right ? served(left, WARM) : 3, g = this.guests.get(o.who.id), hands = d.hands!.filter((q) => q !== o);
    if (g) { g.drink = right && grade < 3 ? o.got! : null; g.say = !right ? `Нарачав ${drinkName(o.drink!)}!` : ['Одлично, благодарам!', 'Благодарам!', 'Ладно е веќе…', 'Предоцна, веќе не сакам.'][grade]; g.until = t + 40_000; this.show(); }
    const why = !right ? `Нарачано беше: ${drinkName(o.drink!)}` : ['Уште се пуши!', 'Уште е топло', `${DRINKS[o.drink!]}: веќе ладно`, 'Гостот чекаше предолго'][grade];
    o.real?.done(p.id, grade); const on = h.careers.done(p.id, 'prolet', WORTH.waiter, grade, why, { who: o.real?.id ? { id: o.real.id } : { name: o.who.name }, mode: d.mode, neutral: right && grade > 1 && h.careers.fair.excused(p.id) }); if (grade < 3) h.did(p.id, 'serve');
    if (!on) { this.doing.set(p.id, { ...d, hands }); return this.stop(p.id); }
    if (hands.length) return this.goals(p, { ...d, hands, soon: t + 300 }); this.nextGuest(p);
  }

  /* ---------- the park ---------- */
  startClean(p: Player) {
    if (this.doing.has(p.id) || p.table !== null || p.car != null || p.leash) return;
    const { bins } = this, near = (q: { x: number; y: number }) => Math.hypot(q.x - p.x, q.y - p.y); if (!bins.some((b) => near(b) < TIDY.reach + 1)) return;
    const t = this.h.now(), wait = (this.cleaned.get(p.id) ?? 0) - t;
    if (wait > 0) return this.note(p.id, `Паркот е уште чист. Врати се за ${Math.ceil(wait / 60_000)} мин.`);
    const no = this.h.careers.begin(p.id, 'town'); if (no) return this.note(p.id, no);
    if (this.h.act?.(p.id, 'town')) return this.set(p.id, { k: 'clean', stage: 'act', wait: true, text: 'Работа за твоето звање', x: p.x, y: p.y, r: 0, since: t, soon: 0 });
    // From rank 2 on one round of three is another one
    const rank = this.h.careers.rank(p.id, 'town'), n = this.rounds.get(p.id) ?? 0, kind = this.h.twist?.(p.id, 'town') === 'leaves' ? 'leaves' : n % 3 === 1 && rank >= 2 ? 'bins' : n % 3 === 2 && rank >= 3 ? 'flowers' : 'litter'; this.rounds.set(p.id, n + 1); this.h.careers.fair.begin(p.id);
    if (kind !== 'litter') return this.round(p, kind);
    const litter: Litter[] = [], free = this.walks.filter((q) => near(q) > 5 && near(q) < 75);
    for (let i = 0; i < 300 && litter.length < TIDY.things && free.length; i++) {
      // Beside the path, not in the middle of it
      const q = this.pick(free), a = this.h.dice() * Math.PI * 2, x = Math.round((q.x + Math.cos(a) * 1.6) * 100) / 100, y = Math.round((q.y + Math.sin(a) * 1.6) * 100) / 100;
      if (!blocked(this.h.world, x, y) && litter.every((o) => Math.hypot(o.x - x, o.y - y) > 7)) litter.push({ x, y, what: Math.floor(this.h.dice() * LITTER.length) % LITTER.length });
    }
    if (litter.length) this.sweep(p, { k: 'clean', stage: 'pick', text: '', x: 0, y: 0, r: TIDY.reach, since: t, from: t, pace: PACE.clean, soon: 0, litter, n: [0, litter.length] });
  }
  /** One place after the other: the bins, or water from the river and then the flowers. */
  private round(p: Player, kind: 'bins' | 'flowers' | 'leaves') {
    const by = (l: { x: number; y: number }[], q: { x: number; y: number }) => [...l].sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y)), t = this.h.now(), spots: { x: number; y: number }[] = [];
    if (kind === 'bins') { let left = [...this.bins], at: { x: number; y: number } = p; while (left.length && spots.length < 5) { at = by(left, at)[0]; spots.push(at); left = left.filter((b) => b !== at); } }
    else if (kind === 'leaves') { let left = this.walks.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) < 90); while (left.length && spots.length < 6) { const at = this.pick(left); spots.push(at); left = left.filter((q) => Math.hypot(q.x - at.x, q.y - at.y) > 14); } }
    else { spots.push(by(FISHING.map((f) => ({ x: f.at[0] + OX, y: f.at[1] + OY })), p)[0]); let left = by(this.walks, spots[0]).slice(0, 40); while (left.length && spots.length < 4) { const at = this.pick(left); spots.push(at); left = left.filter((q) => Math.hypot(q.x - at.x, q.y - at.y) > 10); } }
    // The way decides how long is quick
    const way = spots.reduce((s, q, i) => s + Math.hypot(q.x - (spots[i - 1] ?? p).x, q.y - (spots[i - 1] ?? p).y), 0), great = 20_000 + (way / 3.5) * 1000;
    this.toPlace(p, { k: 'clean', stage: kind, text: '', x: 0, y: 0, r: TIDY.reach, since: t, from: t, pace: [great, great * 2], soon: 0, spots, at: 0, mode: this.mode(p.id, 'town', kind === 'leaves' ? 'leaves' : undefined) });
  }
  private toPlace(p: Player, d: Doing) {
    const s = d.spots![d.at!], bins = d.stage === 'bins', leaves = d.stage === 'leaves', water = !bins && !leaves && !d.at, act = leaves ? 'Собери ги лисјата' : bins ? 'Испразни ја кантата' : water ? 'Наполни кофа вода' : 'Полиј ги цвеќињата';
    this.set(p.id, { ...d, x: s.x, y: s.y, n: [d.at!, d.spots!.length], act, text: water ? 'Наполни кофа од реката' : act, since: this.h.now(), soon: this.h.now() + (Math.hypot(s.x - p.x, s.y - p.y) / 11) * 1000 });
  }
  /** What lies closest is next; with nothing left, the closest bin. */
  private sweep(p: Player, d: Doing) {
    const next = (l: { x: number; y: number }[]) => [...l].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], t = this.h.now(), left = d.litter!;
    if (left.length) { const { x, y } = next(left); return this.set(p.id, { ...d, x, y, text: 'Собери го ѓубрето во паркот', act: 'Собери', since: t, soon: t + 300 }); }
    const { x, y } = next(this.bins); this.set(p.id, { ...d, stage: 'bin', x, y, n: undefined, litter: undefined, text: 'Фрли сѐ во кантата', act: 'Фрли во кантата', since: t, soon: t + 300 });
  }
  private cleans(p: Player) {
    const d = this.doing.get(p.id)!, t = this.h.now(), far = (q: { x: number; y: number }) => Math.hypot(q.x - p.x, q.y - p.y); if (p.table !== null || p.car != null || t < d.soon) return;
    if (d.spots) { if (far(d) > d.r + 0.5) return; if (d.at! + 1 < d.spots.length) return this.toPlace(p, { ...d, at: d.at! + 1 }); this.cleaned.set(p.id, t + TIDY.rest); return this.finish(p, d, WORTH.clean, d.stage === 'leaves' ? 'Лисјата се собрани' : d.stage === 'bins' ? 'Кантите се празни' : 'Цвеќињата се полеани', 'clean'); }
    if (d.stage === 'bin') { if (!this.bins.some((b) => far(b) < d.r + 0.5)) return; this.cleaned.set(p.id, t + TIDY.rest); return this.finish(p, d, WORTH.clean, 'Паркот е чист', 'clean'); }
    const one = [...d.litter!].sort((a, b) => far(a) - far(b))[0]; if (far(one) > d.r + 0.5) return;
    this.sweep(p, { ...d, litter: d.litter!.filter((o) => o !== one), n: [d.n![0] + 1, d.n![1]] });
  }
  /** A round is over; how good it was is only a matter of time. */
  private finish(p: Player, d: Doing, min: number, what: string, did: 'clean' | 'dog') {
    const ms = this.h.now() - d.from!, grade = quick(ms, d.pace![0], d.pace![1]), why = `${what}, ${clockOf(ms).split('.')[0]} мин.${grade ? ` За одлично: до ${clockOf(d.pace![0]).split('.')[0]}` : ''}`; this.stop(p.id);
    this.h.careers.done(p.id, 'town', min, grade, why, { mode: d.mode, neutral: grade > 1 && this.h.careers.fair.excused(p.id) }); this.h.did(p.id, did);
  }

  /* ---------- food to somebody's door ---------- */
  startDeliver(p: Player) {
    if (this.doing.has(p.id) || p.table !== null || p.car != null || p.leash || !atBar(p.x, p.y, 1)) return;
    const no = this.h.careers.begin(p.id, 'courier'); if (no) return this.note(p.id, no);
    if (this.h.act?.(p.id, 'courier')) { this.set(p.id, this.toBack()); return this.delivers(p); }
    const next = this.parcels(p); for (const o of next.hands!) o.real?.took(p.id); this.load(p, next);
  }
  /** What the kitchen makes next: one parcel, or two that go into the same part of town. */
  private parcels(p: Player): Doing {
    const { careers } = this.h, rank = careers.rank(p.id, 'courier'), twist = this.h.twist?.(p.id, 'courier'), mode = this.mode(p.id, 'courier', twist), two = !twist && (mode === 'two' || (rank >= 2 && mode !== 'cake')), ok = STOPS.filter(([, [x, y]]) => Math.hypot(x, y) > (twist === 'load' ? 95 : 45) && Math.hypot(x, y) < 270), one = this.pick(ok), stops = [one];
    const meal = !twist && mode === undefined && rank >= MIX.rank ? this.h.meal?.(p.id) : undefined; if (meal) return { ...this.toBack(), hands: [this.called(meal)] };
    if (twist === 'route') { let left = ok.filter((q) => q !== one).sort((a, b) => Math.hypot(a[1][0] - one[1][0], a[1][1] - one[1][1]) - Math.hypot(b[1][0] - one[1][0], b[1][1] - one[1][1])).slice(0, 6); while (left.length && stops.length < 4) { const q = this.pick(left); stops.push(q); left = left.filter((o) => o !== q); } }
    if (two) { const far = ([, [x, y]]: (typeof STOPS)[number]) => Math.hypot(x - one[1][0], y - one[1][1]), l = ok.filter((q) => q !== one).sort((a, b) => far(a) - far(b)).slice(0, 4); stops.push(this.pick(l)); }
    const used = new Set<string>(), t = this.h.now(), hands = stops.map(([place, at], i): Order => {
      let who = this.person({ ...this.curb(at[0] + OX, at[1] + OY), dir: 0, table: null, seat: null }); while (used.has(who.name)) who = { ...who, name: this.pick(NAMES) }; used.add(who.name); who.say = 'Гладен сум!';
      const cake = !twist && i === 0 && (mode === 'cake' || (rank >= 3 && this.h.dice() < 0.5)); return { who, place, metres: 0, from: t, until: 0, span: 0, cond: 100, cake, food: twist === 'load' ? this.pick(['сандаци со сок', 'чаши за дуќанот', 'гајби со домати', 'кутии со светилки']) : cake ? 'торта' : this.pick([...FOODS]).toLowerCase(), ...(twist === 'load' && { load: true as const }) };
    });
    return { ...this.toBack(), mode, hands, twist };
  }
  /** Food somebody ordered by phone. */
  private called(q: Parcel, more?: number): Order {
    const at = { x: q.x, y: q.y }, who = q.id ? { ...this.person({ ...at, dir: 0, table: null, seat: null }), name: q.name } : { ...this.person({ ...this.curb(q.x, q.y), dir: 0, table: null, seat: null }), name: q.name, say: 'Гладен сум!' };
    return { who, place: q.place, metres: 0, from: 0, until: 0, span: 0, cond: 100, cake: false, food: FOODS[q.food].toLowerCase(), real: q, ...(more && { more }) };
  }
  /** Whoever cooked it brings it, too. */
  brings(p: Player, q: Parcel) { if (this.doing.has(p.id) || p.table !== null || p.car != null || p.leash || this.h.careers.begin(p.id, 'courier', true)) return false; q.took(p.id); this.load(p, { ...this.toBack(), hands: [this.called(q, MIX.bonus)] }); return true; }
  /** Into their hands, and the clock runs. */
  private load(p: Player, d: Doing) {
    const t = this.h.now(), l = d.hands!, apart = l.reduce((s, o, i) => s + (i ? Math.hypot(o.who.x - l[i - 1].who.x, o.who.y - l[i - 1].who.y) * DETOUR : 0), 0), bar = this.bar[Math.floor(this.bar.length / 2)]; this.h.careers.fair.begin(p.id);
    for (const o of l) { o.metres = Math.hypot(o.who.x - p.x, o.who.y - p.y); o.from = t; o.span = warmFor(wayTo(this.h.world, bar, o.who) + apart) * (d.twist === 'express' ? 0.6 : 1); o.until = t + o.span; if (!o.real?.id) this.guests.set(o.who.id, o.who); } this.show();
    this.goals(p, { ...d, stage: 'bring', wait: undefined, next: undefined, span: undefined, soon: t });
  }
  private toBack(): Doing { const b = this.bar[Math.floor(this.bar.length / 2)], t = this.h.now(); return { k: 'deliver', stage: 'back', text: 'Врати се во Пролет по следната нарачка', x: b.x, y: b.y, r: 1.8, act: 'Земи ја следната нарачка', since: t, soon: t }; }
  private delivers(p: Player) {
    const d = this.doing.get(p.id)!; if (p.table !== null || p.car != null || d.stage === 'wait') return;
    if (d.stage === 'back') {
      if (!atBar(p.x, p.y, 1)) return; if (this.h.act?.(p.id, 'courier')) return this.pause(p.id, { ...d, stage: 'wait', x: p.x, y: p.y, r: 0, act: undefined, text: 'На шанкот те чека работа за твоето звање' }, 1000);
      const next = this.parcels(p); for (const o of next.hands!) if (o.real) (o.real as Parcel).took(p.id); const min = next.hands!.reduce((s, o) => s + WORTH.parcel(Math.hypot(o.who.x - p.x, o.who.y - p.y)), 0), way = Math.hypot(next.hands![0].who.x - p.x, next.hands![0].who.y - p.y) / RUN;
      const ms = Math.min(next.hands![0].real ? 3000 : PATIENCE, this.h.careers.wait(p.id, min - way / 60)); if (ms < 1000) return this.load(p, next);
      return this.pause(p.id, { ...next, stage: 'wait', x: p.x, y: p.y, r: 0, act: undefined, text: 'Кујната ја подготвува следната нарачка' }, ms);
    }
    const o = this.closest(p, d); if (o && Math.hypot(p.x - o.who.x, p.y - o.who.y) <= d.r + 0.5) this.handOver(p, d, o);
  }
  private closest(p: { x: number; y: number }, d: Doing) { return [...d.hands!].sort((a, b) => Math.hypot(a.who.x - p.x, a.who.y - p.y) - Math.hypot(b.who.x - p.x, b.who.y - p.y))[0] as Order | undefined; }
  private handOver(p: Player, d: Doing, o: Order) {
    const { h } = this, t = h.now(); if (t < o.from + (o.metres / 30) * 1000 || t < d.soon) return;
    const used = (o.span - (o.until - t)) / o.span, cond = Math.round(o.cond), grade = delivered(used, cond), g = this.guests.get(o.who.id), hands = d.hands!.filter((q) => q !== o);
    // Whatever was worse gives the reason
    const broken = delivered(0, cond) >= delivered(used, 100) && cond < 85, why = grade === 0 ? 'Топло и цело' : broken ? (grade === 3 ? 'Пакетот е скршен' : `Пакетот е ${cond} % цел`) : ['', 'Уште е топло. Побрзо за одлично!', 'Храната е ладна', '„Веќе јадев“'][grade];
    if (g) { g.say = grade === 0 ? 'Благодарам! Уште е топло.' : broken ? 'Леле, што му се случило?' : ['', 'Благодарам!', 'Ладно е веќе…', 'Веќе јадев.'][grade]; g.until = t + 40_000; this.show(); }
    o.real?.done(p.id, grade); const on = h.careers.done(p.id, 'courier', WORTH.parcel(o.metres) * (d.twist === 'express' ? 1.4 : 1), grade, why, { who: o.real?.id ? { id: o.real.id } : { name: o.who.name }, bonus: o.more ?? 0, mode: d.mode, pass: d.mode !== 'cake' || cond >= CAKE, neutral: grade > 1 && !broken && h.careers.fair.excused(p.id) }); if (grade < 3) h.did(p.id, 'deliver');
    if (!on) { this.doing.set(p.id, { ...d, hands }); return this.stop(p.id); }
    if (hands.length) return this.goals(p, { ...d, hands, soon: t + 300 }); this.set(p.id, this.toBack());
  }
  /** What they carry gets a knock. */
  private shake(id: string, by: (o: Order) => number) {
    const d = this.doing.get(id); if (d?.k !== 'deliver' || d.stage !== 'bring') return; for (const o of d.hands!) o.cond = Math.max(0, o.cond - by(o)); this.note(id, `Внимавај на пакетот! Цел е ${Math.round(Math.min(...d.hands!.map((o) => o.cond)))} %.`); this.tell(id);
  }
  /** Somebody hit them, or they fell out of a car. */
  jolted(id: string) { this.shake(id, () => SHAKEN); }
  /** This car ran into something at v metres a second; `o`: into that one. When the other one was faster and somebody drives it, it was not their fault. */
  crashed(c: Car, v: number, o?: Car) {
    const all = this.h.players(), theirs = !!o && Math.abs(o.v) > v && all.some((q) => q.car === o.id && q.carSeat === 0), t = this.h.now();
    for (const q of all) if (q.car === c.id) {
      if (!theirs) { this.shake(q.id, (x) => dents(v, x.cake || !!x.load)); continue; } this.h.careers.fair.shoved(q.id);
      const d = this.doing.get(q.id); if (!d || q.carSeat !== 0 || (d.k !== 'taxi' && d.k !== 'police')) continue; if (t - (d.hitAt ?? -Infinity) < 1000) { d.bumps = Math.max(0, d.bumps! - (d.twist === 'sleeper' ? 2 : 1)); d.hitAt = undefined; } else d.excuse = t;
    }
  }
  /** Is this the moment of a bump? Then it is counted, unless somebody ran into them. */
  private bumped(d: Doing, c: Car, v: number, ms: number) {
    if (!(Math.abs(v) > 6 && c.v * Math.sign(v) < 1.5 && ms < 260)) return false; const t = this.h.now(); if (t - (d.excuse ?? -Infinity) < 1000) { d.excuse = undefined; return false; }
    d.bumps = (d.bumps ?? 0) + (d.twist === 'sleeper' ? 2 : 1); d.hitAt = t; return true;
  }

  /* ---------- races ---------- */
  startRace(p: Player, n: number) {
    if (p.car != null && isMoped(this.h.car(p.car)?.color)) return this.note(p.id, 'Оваа трка е за коли. Со мопед ќе стигнеш, ама утре.');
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
    const best = this.h.lap(p.id, d.race!, ms), part = this.h.careers.raced(p.id); this.h.pay(p.id, Math.round(won.den * part), Math.round(won.xp * part), `${race.name}: ${clockOf(ms)}${MEDALS[medal] ? `, ${MEDALS[medal].name}` : ''}`);
    this.note(p.id, `${clockOf(ms)}${MEDALS[medal] ? `. Освои ${MEDALS[medal].name}!` : `. За бронза треба ${clockOf(race.limits[2])}`}${best ? ' Твој најдобар резултат!' : ''}`); this.h.did(p.id, 'race');
  }

  /* ---------- Serdzho ---------- */
  leashed(p: Player) {
    if (this.doing.has(p.id)) return;
    const t = this.h.now(), wait = (this.rested.get(p.id) ?? 0) - t;
    if (wait > 0) return this.note(p.id, `Серџо веќе се нашета. Следната платена прошетка е за ${Math.ceil(wait / 60_000)} мин.`);
    const no = this.h.careers.begin(p.id, 'town'); if (no) return this.note(p.id, no); this.h.careers.fair.begin(p.id);
    const spots: { x: number; y: number }[] = []; let from: { x: number; y: number } = p;
    for (let i = 0; i < WALK.stops; i++) {
      const far = (q: { x: number; y: number }) => Math.hypot(q.x - from.x, q.y - from.y), ok = this.walks.filter((q) => far(q) > 22 && far(q) < 60 && !spots.includes(q));
      from = ok.length ? this.pick(ok) : [...this.walks].sort((a, b) => Math.abs(far(a) - 35) - Math.abs(far(b) - 35))[0]; spots.push(from);
    }
    this.toSpot(p, { k: 'dog', stage: 'walk', text: 'Серџо сака да души тука', x: 0, y: 0, r: 5, since: t, from: t, pace: PACE.dog, soon: 0, spots, at: 0 });
  }
  private toSpot(p: Player, d: Doing) { const s = d.spots![d.at!], t = this.h.now(); this.set(p.id, { ...d, x: s.x, y: s.y, n: [d.at!, d.spots!.length], since: t, soon: t + (Math.hypot(s.x - p.x, s.y - p.y) / (RUN * 1.25)) * 1000 }); }
  moved(p: Player) {
    const d = this.doing.get(p.id); if (!d) return;
    // Somebody stands in the way: that time does not count
    if (d.k !== 'race') { const back = this.h.careers.fair.step(p, this.h.players().filter((q) => q !== p && q.table === null && !q.asleep)); if (back) { for (const o of d.hands ?? []) if (o.until) o.until += back; if (d.from) d.from += back; if (d.stage === 'bring') this.tell(p.id); } }
    if (d.k !== 'dog' || !p.leash || Math.hypot(p.x - d.x, p.y - d.y) > d.r || this.h.now() < d.soon) return;
    if (d.at! + 1 < d.spots!.length) return this.toSpot(p, { ...d, at: d.at! + 1 });
    this.rested.set(p.id, this.h.now() + WALK.rest); this.finish(p, d, WORTH.dog, 'Серџо е среќен', 'dog');
  }

  /* ---------- taxi ---------- */
  boarded(p: Player) {
    if (p.car == null) return;
    for (const [id, d] of this.doing) if (d.caller === p.id && d.stage === 'fetch' && d.car === p.car) { const driver = this.h.players().find((q) => q.id === id); if (driver) this.away(driver, d); return; }
    if (p.carSeat === 0 && p.car === PATROL.id && !this.doing.has(p.id)) return this.onPatrol(p);
    if (p.carSeat !== 0 || !TAXIS.includes(p.car) || this.doing.has(p.id)) return;
    const u = this.h.purse(p.id); if (!u) return;
    if (levelOf(u.xp) < DRIVER) return this.note(p.id, `Можеш да го возиш, но патниците сакаат возач од ниво ${DRIVER}.`);
    const no = this.h.careers.begin(p.id, 'taxi'); if (no) return this.note(p.id, no);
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
  /** The next passenger: at once when somebody real waits, otherwise when the last ride is paid by the clock. */
  private laterFare(id: string) {
    const d = this.doing.get(id), ms = Math.min(PATIENCE, this.h.careers.wait(id, 0.5)); if (!d || this.calls.length || (ms < 1000 && !this.h.act?.(id, 'taxi'))) return this.nextFare(id);
    this.pause(id, { k: 'taxi', stage: 'free', text: 'Централата ти бара патник', x: d.x, y: d.y, r: 0, since: 0, soon: 0, car: d.car }, Math.max(1000, ms));
  }
  private nextFare(id: string) {
    const d = this.doing.get(id), p = this.h.players().find((q) => q.id === id), t = this.h.now(); if (!d || !p || d.k !== 'taxi') return;
    this.h.careers.fair.begin(id);
    const base: Doing = { k: 'taxi', stage: 'fetch', text: '', x: 0, y: 0, r: FARE.near, since: t, soon: t + 1500, car: d.car, bumps: 0, fast: 0 };
    while (this.calls.length) {
      const c = this.calls.shift()!, q = this.h.players().find((o) => o.id === c.id); if (!q || q.id === id || q.car != null) continue;
      this.note(q.id, `${p.name} доаѓа со такси по тебе. Остани до патот и влези.`);
      return this.set(id, { ...base, x: q.x, y: q.y, text: `${q.name} чека такси. Оди таму`, caller: q.id, to: c.to });
    }
    const far = (i: number) => Math.hypot(STOPS[i][1][0] + OX - p.x, STOPS[i][1][1] + OY - p.y), all = STOPS.map((_, i) => i);
    const from = this.pick(all.filter((i) => far(i) > 25 && far(i) < 190).length ? all.filter((i) => far(i) > 25 && far(i) < 190) : all), a = STOPS[from][1];
    const twist = this.h.twist?.(id, 'taxi'), more = twist === 'sleeper' ? '. Дреме, вози како по јајца!' : twist === 'legs' ? '. Има работа на три места' : twist === 'hurry' ? '. Брза за автобус!' : '';
    const to = this.pick(all.filter((i) => Math.hypot(STOPS[i][1][0] - a[0], STOPS[i][1][1] - a[1]) >= 90)), x = a[0] + OX, y = a[1] + OY;
    const who = this.person({ ...this.curb(x, y), dir: 0, table: null, seat: null }); who.say = 'Такси!'; this.guests.set(who.id, who); this.show();
    this.set(id, { ...base, x, y, text: `Земи патник ${who.name}: ${STOPS[from][0]}${more}`, who, to, twist, mode: this.mode(id, 'taxi', twist), ...(twist === 'legs' && { legs: 2 }) });
  }
  /** They got in. */
  private away(p: Player, d: Doing) {
    const [name, at] = STOPS[d.to!], x = at[0] + OX, y = at[1] + OY, metres = Math.hypot(x - p.x, y - p.y), t = this.h.now(), was = d.who, limit = 15_000 + (metres / 6) * 1000;
    if (was && this.guests.delete(was.id)) this.show();
    this.set(p.id, { ...d, stage: 'drive', text: `Вози го патникот${was ? ` ${was.name}` : ''} до: ${name}, без удари`, x, y, metres, who: undefined, name: was?.name, bumps: 0, soon: t + (metres / 25) * 900, since: t, ...(d.twist === 'hurry' && { until: t + limit, span: limit }) });
  }
  /** On to the next place with the same passenger. */
  private onward(p: Player, d: Doing) {
    const t = this.h.now(), l = STOPS.map((_, i) => i).filter((i) => Math.hypot(STOPS[i][1][0] + OX - d.x, STOPS[i][1][1] + OY - d.y) >= 70), to = this.pick(l), [name, at] = STOPS[to], x = at[0] + OX, y = at[1] + OY, metres = Math.hypot(x - d.x, y - d.y);
    this.set(p.id, { ...d, to, x, y, metres, legs: d.legs! - 1, worth: (d.worth ?? 0) + fareOf(d.metres!) / 100, text: `Завршено! Сега до: ${name}${d.legs! > 1 ? '' : ', последно место'}`, soon: t + (metres / 25) * 900, since: t });
  }
  /** `v`: how fast it was a moment ago, and how long ago that was. */
  drove(p: Player, c: Car, v: number, ms: number) {
    this.speeding(p, c);
    const d = this.doing.get(p.id); if (d?.k === 'police') { this.h.careers.fair.heard(p.id, Math.abs(c.v) > 1); if (d.stage !== 'free' && d.car === c.id && this.bumped(d, c, v, ms)) this.note(p.id, 'Удар! Полека, и полицијата вози внимателно.'); return this.patrol(p, d, c); } if (d?.k === 'race') return this.raced(p, d, c);
    if (d && d.k !== 'waiter') this.h.careers.fair.heard(p.id, Math.abs(c.v) > 1);
    if (d?.k === 'deliver' && d.stage === 'bring' && Math.abs(c.v) < 1) { const o = this.closest(c, d); if (o && Math.hypot(c.x - o.who.x, c.y - o.who.y) <= FARE.near) this.handOver(p, d, o); return; }
    if (!d || d.k !== 'taxi' || d.car !== c.id) return;
    if (d.stage === 'drive' && this.bumped(d, c, v, ms)) {
      if (driven(d.bumps!) < 3 || d.caller) this.note(p.id, d.bumps === 1 ? 'Леле! Патникот се држи за седиштето.' : 'Полека! Патникот се налути.');
      else { const s = this.curb(c.x, c.y), g: Customer & { until?: number } = this.person({ ...s, dir: 0, table: null, seat: null }); g.name = d.name ?? g.name; g.say = 'Ќе одам пеш!'; g.until = this.h.now() + 40_000; this.guests.set(g.id, g); this.show(); return this.ridden(p, 3, d, 'Патникот слезе: премногу удари'); }
    }
    if (d.stage === 'free' || Math.abs(c.v) > 1 || Math.hypot(c.x - d.x, c.y - d.y) > d.r || this.h.now() < d.soon) return;
    if (d.stage === 'fetch') { if (!d.caller) this.away(p, d); return; } // a real one gets in by themselves
    if (d.legs) return this.onward(p, d); const late = d.until && this.h.now() > d.until ? (this.h.now() - d.until > d.span! / 2 ? 3 : 2) : 0;
    const grade = Math.max(driven(d.bumps!), late) as Grade, full = fareOf(d.metres!), why = late ? 'Автобусот веќе замина' : d.bumps ? `Удари: ${d.bumps}` : 'Возење без ниту еден удар';
    if (d.caller) {
      const u = this.h.purse(d.caller), q = this.h.players().find((o) => o.id === d.caller), there = q?.car === c.id; if (there && u && grade < 3) this.h.pay(d.caller, -Math.min(u.coins, Math.max(full / 2, full - d.bumps! * FARE.bump)), 0, 'Такси');
      const id = d.caller; d.caller = undefined; if (!there) { this.note(p.id, 'Патникот веќе не е во колата.'); return this.nextFare(p.id); }
      return this.ridden(p, grade, d, why, { id });
    }
    this.ridden(p, grade, d, why, { name: d.name });
  }
  /** The ride is over, one way or the other. */
  private ridden(p: Player, grade: Grade, d: Doing, why: string, who?: { name?: string; id?: string }) {
    const { careers } = this.h, n = grade ? 0 : (this.smooth.get(p.id) ?? 0) + 1, extra = n > 0 && n % SMOOTH.rides === 0 && careers.rank(p.id, 'taxi') >= 3; this.smooth.set(p.id, n);
    if (careers.done(p.id, 'taxi', (d.worth ?? 0) + fareOf(d.metres!) / 100, grade, extra ? 'Три возења без удар: бонус!' : why, { mode: d.mode, who, bonus: extra ? SMOOTH.bonus : 0, neutral: grade > 1 && careers.fair.excused(p.id) })) this.laterFare(p.id); else this.stop(p.id);
  }
  call(p: Player, to: number) {
    if (!STOPS[to] || p.car != null || this.calls.some((c) => c.id === p.id) || [...this.doing.values()].some((d) => d.caller === p.id)) return;
    const drivers = [...this.doing.entries()].filter(([id, d]) => d.k === 'taxi' && id !== p.id);
    if (!drivers.length) return this.note(p.id, 'Моментално нема таксист на смена.');
    this.calls.push({ id: p.id, to, at: this.h.now() });
    const free = drivers.find(([, d]) => (d.stage === 'fetch' || d.stage === 'free') && !d.caller);
    if (free) { const w = free[1].who; if (w && this.guests.delete(w.id)) this.show(); this.nextFare(free[0]); } else this.note(p.id, 'Таксито е зафатено. Следно доаѓа кај тебе.');
  }

  /* ---------- police ---------- */
  private onPatrol(p: Player) {
    const u = this.h.purse(p.id); if (!u) return;
    if (levelOf(u.xp) < OFFICER) return this.note(p.id, `Можеш да ја возиш, но полицаец се станува од ниво ${OFFICER}.`);
    const no = this.h.careers.begin(p.id, 'police'); if (no) return this.note(p.id, no);
    this.set(p.id, { k: 'police', stage: 'free', text: 'Во патрола…', x: p.x, y: p.y, r: 0, since: this.h.now(), soon: 0, car: PATROL.id });
    this.nextCall(p.id);
  }
  /** One call is done; the next one comes in a moment. */
  private laterCall(id: string) {
    const d = this.doing.get(id), ms = Math.min(PATIENCE, this.h.careers.wait(id, 0.5)); if (!d || (ms < 1000 && !this.h.act?.(id, 'police'))) return this.nextCall(id); this.h.siren(id, false);
    this.pause(id, { k: 'police', stage: 'free', text: 'Во патрола. Чекаш повик', x: d.x, y: d.y, r: 0, since: 0, soon: 0, car: d.car }, Math.max(1000, ms));
  }
  private cop(id: string, d: Doing, min: number, why: string) {
    const grade = patrolled(d.bumps ?? 0), { careers } = this.h; if (careers.done(id, 'police', min, grade, d.bumps ? `${why}. Удари на пат: ${d.bumps}` : why, { mode: d.mode, neutral: grade > 1 && careers.fair.excused(id) })) this.laterCall(id); else this.stop(id);
  }
  /** Beside a car that stands wrong: two warnings, and only then a fine. Whoever drives off too soon leaves it undone. */
  private warns(p: Player, d: Doing) {
    const n = d.at! + 1, min = callPay(d.metres!) / 100, g = this.guests.get(d.who!.id), end = (say: string, why: string) => { if (g) { g.say = say; g.until = this.h.now() + 40_000; this.show(); } d.who = undefined; this.cop(p.id, d, min, why); };
    if (n > 2) return end('Во ред, ќе платам…', 'Две опомени, па казна'); if (n > 1 && this.h.dice() < 0.4) return end('Извини! Веќе ја тргам.', 'Послуша по опомена');
    if (g) { g.say = n === 1 ? 'Само една минута!' : 'Еве, сега ќе ја тргнам!'; this.show(); } this.pause(p.id, { ...d, at: n, text: n === 1 ? 'Прва опомена. Остани тука и види дали ќе ја тргне' : 'Втора и последна опомена. Почекај уште малку' }, 4000);
  }
  /** Somebody did something silly: go and get them. */
  private nextCall(id: string) {
    const d = this.doing.get(id), p = this.h.players().find((q) => q.id === id), t = this.h.now(); if (!d || !p || d.k !== 'police') return;
    if (d.who && this.guests.delete(d.who.id)) this.show();
    const far = (i: number) => Math.hypot(STOPS[i][1][0] + OX - p.x, STOPS[i][1][1] + OY - p.y), all = STOPS.map((_, i) => i), ok = all.filter((i) => far(i) > 60 && far(i) < 260), twist = this.h.twist?.(id, 'police'), mode = this.mode(id, 'police', twist);
    if (twist === 'beat') { this.h.siren(id, false); this.h.careers.fair.begin(id); return this.beats(p, { k: 'police', stage: 'beat', text: '', x: p.x, y: p.y, r: FARE.near, since: t, soon: 0, car: d.car, bumps: 0, metres: 0, at: 0, mode }); }
    const at = this.pick(ok.length ? ok : all), x = STOPS[at][1][0] + OX, y = STOPS[at][1][1] + OY;
    const who = this.person({ ...this.curb(x, y), dir: 0, table: null, seat: null }); who.say = this.pick(['Не бев јас!', 'Што гледаш?', 'Јас? Никогаш!']); this.guests.set(who.id, who); this.show(); this.h.siren(id, false); this.h.careers.fair.begin(id);
    const park = this.h.careers.rank(id, 'police') >= 3 && this.h.dice() < 0.34; if (park) who.say = 'Јас само за минута!';
    this.set(id, { k: 'police', stage: 'fetch', text: park ? `${who.name} паркира каде што не смее. Оди таму: ${STOPS[at][0]}` : `${who.name} ${this.pick(CRIMES)}. Уапси: ${STOPS[at][0]}`, x, y, r: FARE.near, since: t, soon: t + 1500, car: d.car, who, name: who.name, bumps: 0, mode, ...(park && { park, metres: far(at) }) });
  }
  /** A quiet round: past three places, one after the other, without a bump. */
  private beats(p: Player, d: Doing) {
    const t = this.h.now(), far = (q: (typeof STOPS)[number]) => Math.hypot(q[1][0] + OX - d.x, q[1][1] + OY - d.y), l = STOPS.filter((q) => far(q) > 60 && far(q) < 200), [name, [a, b]] = this.pick(l.length ? l : STOPS), x = a + OX, y = b + OY, metres = Math.hypot(x - d.x, y - d.y);
    this.set(p.id, { ...d, x, y, metres: d.metres! + metres, n: [d.at!, 3], text: `Патрола: помини покрај ${name}, без удар`, since: t, soon: t + (Math.max(0, metres - FARE.near) / TOP) * 900 });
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
      const car = this.h.car(d.car ?? -1); if (d.k !== 'police' || (d.stage !== 'fetch' && d.stage !== 'free') || id === p.id || !car || Math.hypot(car.x - c.x, car.y - c.y) > LAW.sight) continue;
      this.note(p.id, 'Возиш пребрзо и полицијата те виде! Застани или бегај.'); this.hunt(id, p, `${p.name} вози пребрзо! Остани блиску за да има фаќање`, LAW.chase); return;
    }
  }
  /** This officer goes after somebody. */
  hunt(id: string, p: Player, text: string, ms: number) {
    const d = this.doing.get(id), t = this.h.now(); if (d?.k !== 'police' || (d.stage !== 'fetch' && d.stage !== 'free')) return false; if (d.who && this.guests.delete(d.who.id)) this.show(); this.h.siren(id, true);
    this.set(id, { ...d, wait: undefined, next: undefined, park: undefined, act: undefined, bumps: 0, stage: 'chase', who: undefined, suspect: p.id, name: p.name, text, x: p.x, y: p.y, r: LAW.near, since: t, soon: 0, until: t + ms, span: ms, hold: 0, seen: t, told: t }); return true;
  }
  /** Whoever this officer was after is out of reach. */
  release(id: string) { const d = this.doing.get(id); if (d?.k === 'police' && d.stage === 'chase') this.nextCall(id); }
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
  /** The town's own officer stands next to somebody for a while. */
  officer(p: Player, name: string, say: string) { const g: Customer & { until?: number } = this.person({ ...this.curb(p.x, p.y), dir: 0, table: null, seat: null }); g.name = name; g.say = say; g.until = this.h.now() + 60_000; this.guests.set(g.id, g); this.show(); }
  /** Whoever drove this car gets out and lets a player have it. */
  lends(c: Car) { const g: Customer & { until?: number } = this.person({ ...this.curb(c.x, c.y), dir: 0, table: null, seat: null }); g.say = this.pick(['Ајде, вози ти!', 'Само внимавај со неа!', 'Врати ми ја цела!']); g.until = this.h.now() + 40_000; this.guests.set(g.id, g); this.show(); }
  /** The police has them once more; true when it is the cell this time. Only a fine the first time, and every other time after that. */
  caught(id: string) { const u = this.h.purse(id); if (!u) return true; u.caught = (u.caught ?? 0) + 1; return u.caught % JAILED === 0; }
  /** Whoever sits in the car this one drives, or has just got out of. */
  private mates(id: string) { const car = this.drives.get(id); return car === undefined || car === PATROL.id ? [] : this.h.players().filter((q) => q.id !== id && q.car === car).map((q) => q.id); }
  /** Straight into the cell, with everybody in the car. */
  jail(id: string) { for (const q of [id, ...this.mates(id)]) { this.stop(q, 'Смената ти заврши.'); this.lockUp(q, ''); if (q !== id) this.note(q, 'И ти беше во колата, па и ти одиш во затвор.'); } }
  private arrest(id: string, d: Doing, p: Player) {
    const min = this.h.serious?.(p.id, id); if (min !== undefined) { this.heat.set(p.id, 0); return this.cop(id, d, min, `Фатена нелегална трка: ${d.name}`); }
    const t = this.h.now(), u = this.h.purse(p.id), from = { x: p.x, y: p.y }, cell = this.caught(p.id), mates = this.mates(p.id); this.heat.set(p.id, 0);
    if (!cell) {
      this.h.pay(p.id, -Math.min(u!.coins, LAW.fine), 0, 'Казна за брзина'); this.peace.set(p.id, t + LAW.peace / 2); this.note(p.id, 'Полицијата те фати: овој пат казна. Следниот пат, в затвор!');
      this.note(id, `${d.name} доби казна. Следниот пат следува ќелија.`); return this.cop(id, d, WORTH.caught, `Фаќање: ${d.name}`);
    }
    if (u) this.h.pay(p.id, -Math.min(u.coins, LAW.fine), 0, 'Казна за брзина');
    const along = (q: string) => { this.stop(q); if (this.h.take(q, { car: d.car! })) this.held.set(q, { in: 'car', until: t + LAW.ride, by: id }); else this.lockUp(q, id); this.note(q, 'И ти беше во колата, па и ти одиш во затвор.'); };
    if (!this.h.take(p.id, { car: d.car! })) { this.lockUp(p.id, id); for (const q of mates) this.lockUp(q, id); return this.cop(id, d, WORTH.caught, `Фаќање: ${d.name}`); } // the car is full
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
    if (d.stage === 'warn') { if (Math.hypot(c.x - d.x, c.y - d.y) > 25) { if (this.h.careers.done(p.id, 'police', callPay(d.metres!) / 100, 2, 'Си замина пред втората опомена')) this.laterCall(p.id); else this.stop(p.id); } return; }
    if (d.stage === 'beat') { if (Math.hypot(c.x - d.x, c.y - d.y) > d.r || this.h.now() < d.soon) return; return d.at! < 2 ? this.beats(p, { ...d, at: d.at! + 1 }) : this.cop(p.id, d, callPay(d.metres!) / 100, 'Улиците се мирни'); }
    if (Math.abs(c.v) > 1 || Math.hypot(c.x - d.x, c.y - d.y) > d.r || this.h.now() < d.soon) return;
    if (d.stage === 'fetch' && d.park) return this.warns(p, { ...d, stage: 'warn', at: 0 });
    if (d.stage === 'fetch') { const w = d.who; if (w && this.guests.delete(w.id)) this.show(); return this.toStation(p.id, d, c, {}); }
    if (d.stage !== 'bring') return;
    if (d.suspect) { for (const [who, x] of [...this.held]) if (x.by === p.id && x.in === 'car') this.lockUp(who, p.id); return this.cop(p.id, d, WORTH.caught, `${d.name} е зад решетки`); }
    {
      const spot = jailSpot(this.n), g: Customer & { until?: number } = this.person({ ...spot, dir: 3, table: null, seat: null }); g.name = d.name!; g.say = 'Пуштете ме!'; g.until = this.h.now() + 40_000; this.guests.set(g.id, g); this.show();
      this.cop(p.id, d, callPay(d.metres!) / 100, `${d.name} е зад решетки`);
    }
  }

  /* ---------- now and then ---------- */
  fived(a: string, b: string) { const k = `five ${[a, b].sort().join()}`, t = this.h.now(); if (t - (this.together.get(k) ?? -Infinity) < 600_000) return; this.together.set(k, t); this.h.pay(a, 0, 3, 'Дај пет'); this.h.pay(b, 0, 3, 'Дај пет'); this.h.did(a, 'five'); this.h.did(b, 'five'); }
  tick() {
    const t = this.h.now(); let gone = false;
    for (const [id, g] of this.guests) if (g.until && t > g.until) { this.guests.delete(id); gone = true; } else if (g.say && g.until && t > g.until - 36_000) { g.say = undefined; gone = true; }
    if (gone) this.show();
    for (const [id, d] of this.doing) if (d.k === 'race' && d.began && t > d.began + d.span! * 2) this.stop(id, 'Трката траеше предолго и заврши.');
    for (const [id, d] of [...this.doing]) {
      if (d.k !== 'race' && !this.h.here(id)) this.h.careers.fair.lost(id);
      if (d.hides && t >= d.hides && (d.stage === 'bar' || d.stage === 'take')) { d.hides = 1; if (d.told !== 1) { d.told = 1; for (const o of d.hands!) { const g = this.guests.get(o.who.id); if (g) g.say = undefined; } this.show(); d.text = d.stage === 'bar' ? 'Што нарачаа? Избери на шанкот' : `Запомни ја нарачката. Потоа ${d.who!.name}, или веднаш на шанк`; this.tell(id); } }
      if (d.next && t >= d.next) this.goOn(id, d);
      if (d.stage === 'act' && !this.h.act?.(id, 'town')) this.stop(id);
    }
    this.watch(); for (const [id, x] of this.held) if (x.in === 'cell' && t > x.until) this.free(id, 'Пак си на слобода. Вози полека!');
    this.calls = this.calls.filter((c) => t - c.at < 300_000);
    if (t - this.beat < 60_000) return;
    this.beat = t;
    for (const [k, at] of this.together) if (t - at > 600_000) this.together.delete(k);
    for (const m of [this.rested, this.cleaned]) for (const [k, at] of m) if (at < t) m.delete(k);
    for (const [k, at] of this.peace) if (at < t) this.peace.delete(k);
    // Company counts: at a table, or on a drive
    const all = this.h.players(), once = new Set<Kept>();
    for (const p of all) { const u = this.h.purse(p.id); if (!u || once.has(u)) continue; once.add(u); this.h.careers.minute(p.id, all.some((q) => q !== p && this.h.purse(q.id) !== u && ((p.table !== null && q.table === p.table) || (p.car != null && q.car === p.car))), this.h.alive(p.id)); }
  }
}
