import { createHash } from 'node:crypto';
import { inHand, holds, openBag, put, room as hasRoom, take, unwrap, wears } from './bag.js';
import { Jobs } from './jobs.js';
import { Together } from './together.js';
import { Careers } from './career.js';
import { Law, OFFICER, type LawHost } from './law.js';
import { owing } from '../shared/law.js';
import { Firms } from './firms.js';
import { Goods } from './goods.js';
import { Duty } from './duty.js';
import { Crews } from './crews.js';
import { Standing } from './standing.js';
import { Power } from './power.js';
import { Council } from './council.js';
import { Seasons } from './seasons.js';
import { Legacy } from './legacy.js';
import { townLevel } from '../shared/legacy.js';
import { RULES } from '../shared/power.js';
import { StreetRaces, type StreetHost } from './streetrace.js';
import { CHASE } from '../shared/streetrace.js';
import { Mopeds } from './mopeds.js';
import { FALL, falls, isMoped, isOwnMoped, MOPED_LEVEL, SIPS_LESS, WORK_MOPED } from '../shared/moped.js';
import { Homes } from './homes.js';
import { Calls } from './calls.js';
import { Mailbox } from './voicemail.js';
import { SEEN } from '../shared/together.js';
import { COMPANY } from '../shared/careers.js';
import { NEAR, NEAR_CAR, packSteps, REST, type NumStep } from '../shared/wire.js';
import { Purses, type Kept } from './purse.js';
import { levelOf, POCKET, POOR, PRICES, priceOf, titleOf, usualOf } from '../shared/jobs.js';
import { STALLS, ITEMS, IDS } from '../shared/bag.js';
import { cleanSay, FIVE_REACH, FIVE_WAIT, type Say } from '../shared/greet.js';
import { atBar, atStation, blocked, buildWorld, H, idx, OX, OY, SPAWN, stallAt, standPoint, T, W, type Dir } from '../shared/world.js';
import { COUPE, crashes, door, engineOf, inCar, lookOf, nameOf, outline, parkedCars, PATROL, REACH, seatsOf, SHOWN, STICKERS, TAXI, type Car, type CarStep } from '../shared/cars.js';
import { CHASER, inTheWay, isTraffic, townCars } from '../shared/traffic.js';
import { ASK_REACH, ASKERS, CLAMP, damage, GIFTS, HELPED, PARKING, zoneAt, type Income } from '../shared/streets.js';
import { Patrol } from './patrol.js';
import { STOP } from '../shared/heat.js';
import { AWAKE, blow, crashHurts, DOCTOR, DRINK, FIST, FOOD, fullOf, jumpHurts, QUIET, runOver, SLOWLY } from '../shared/health.js';
import { Chest } from './town.js';
import { Accounts, type Account } from './accounts.js';
import { SLEEPS } from '../shared/account.js';
import { Traffic } from './traffic.js';
import { decode, unpack } from '../shared/audio.js';
import { apart, bound, loudness, mayLink, RANGE, townwide, WORTH } from '../shared/hearing.js';
import { cleanHand, cleanWear, DEEDS, FLIGHT, FLOSS, GIFT, GUITAR, handsFull, indoors, isFood, JACKET, UMBRELLA, type Deed } from '../shared/bag.js';
import { cleanDrink, DRINKS, TO_GO } from '../shared/drinks.js';
import { Fishing } from './fish.js';
import { Gym } from './gym.js';
import { NewYear } from './newyear.js';
import { Football } from './football.js';
import { Koleda } from './koleda.js';
import { Ajvar } from './ajvar.js';
import { KILOS, spotFor } from '../shared/ajvar.js';
import { FIRES } from '../shared/koleda.js';
import { priceNow } from '../shared/market.js';
import { Ponikva } from './ponikva.js';
import { PX, PY, up, WALK } from '../shared/ponikva.js';
import { inHome } from '../shared/homes.js';
import { Stage } from './stage.js';
import { Tabla } from './tabla.js';
import { Online } from './online.js';
import { Kitchen } from './kitchen.js';
import { Shifts } from './shifts.js';
import { Orders } from './orders.js';
import { Events } from './events.js';
import { Trades } from './guild.js';
import { atWorkshop, SHARE } from '../shared/mechanic.js';
import { Oros } from './oro.js';
import { CIRCLE } from '../shared/wedding.js';
import { Agenda } from './agenda.js';
import { Weddings } from './wedding.js';
import { alive, FISH } from '../shared/fish.js';
import { costOf, LOT_REACH, tradeIn } from '../shared/garage.js';
import { RACES, clockOf } from '../shared/race.js';
import { ALL, dayOf, todays, type Did } from '../shared/tasks.js';
import { BITES, cleanNeeds, EAT, later, LAUNDRY, MEALS, plus, QUENCHED, SIP, SIPS, STARVES, toiletAt, TOO_LATE, WC, type Needs } from '../shared/needs.js';
import { TASTY } from '../shared/kitchen.js';
import { cleanFood, FOOD_PRICES, FOODS, MEAL_HEALS, PLATE, THIRDS } from '../shared/food.js';
import { inReach, isOwner, keepsBank } from '../shared/bank.js';
import type { Counted } from '../shared/stats.js';
import { cleanLook, isPress } from '../shared/look.js';
import { freeName, lookFor, nameKey } from '../shared/names.js';
import { inPicture, SHOT } from '../shared/photo.js';
import { fixCosts, stationAt } from '../shared/wreck.js';
import { Wrecks } from './wreck.js';
import { cleanStation, MAD_CHANCE, type Mad, type Tuned } from '../shared/radio.js';
import { Beat } from '../shared/beat.js';
import { inJail } from '../shared/station.js';
import { YELL_PAUSE, YELLS } from '../shared/yell.js';
import { AWAY, type ChairStep } from '../shared/chairs.js';
import { ChairKeeper } from './chairs.js';
import { packOver, readOver } from '../shared/tops.js';
import { decent, isReason, mild, MOST_BLOCKED } from '../shared/safety.js';
import { Safety } from './safety.js';
import { cleanText, LEAP, LEAP_SEEN, MAP, MAX_CHAT, MAX_NAME, MAX_PLAYERS, REPLACED, type Player, type ServerMsg, type Signal, type Step } from '../shared/protocol.js';

export interface Conn { /** the address they come from; only its hash is ever kept */ ip?: string; send(text: string): void; /** the same text for many people */ toMany?(text: string): void; sound(data: Uint8Array): void; /** steps, see wire.ts */ bytes?(data: Uint8Array): void; close(code: number, reason: string): void }

/** What server instances tell each other. */
export type BusMsg = { from: string } & (
  | { k: 'hi' }
  | { k: 'beat' }
  | { k: 'up'; p: Player }
  | { k: 'left'; id: string; since: number }
  | { k: 'move'; id: string; x: number; y: number; d: Dir; m: boolean }
  | { k: 'moves'; m: Step[] }
  | { k: 'chat'; id: string; name: string; table: number | null; car?: number | null; text: string }
  | { k: 'sig'; from_: string; to: string; data: Signal }
  | ({ k: 'radio'; by?: string; mad?: Mad | null } & Tuned)
  | { k: 'yell'; id: string; line: number }
  | { k: 'jump'; id: string; over?: number[] }
  | { k: 'cars'; c: CarStep[] }
  | { k: 'chairs'; c: ChairStep[] }
  | { k: 'paint'; c: number; color: number; whose: string | null }
  | { k: 'five'; a: string; b: string }
  | { k: 'say'; id: string; what: Say; line: number }
  | { k: 'deed'; id: string; what: Deed; x: number; y: number; tx: number; ty: number; who?: string[] }
  | { k: 'aud'; id: string; to: string[]; b: string }
);
type Unsent = BusMsg extends infer M ? (M extends unknown ? Omit<M, 'from'> : never) : never;

interface Local { /** a drink not touched yet, and the plate with the thirds eaten so far; nothing counts before it is in the mouth */ cup?: number; dish?: { food: number; n: number; by: Needs }; /** where a guest comes from, hashed; from the app */ net?: string; app?: boolean; /** the clock of who drives */ clock?: Beat; /** when they last did something themselves */ didAt?: number; /** steps far away they have not heard of yet, and when they heard of such the last time */ owed?: Map<string, Step>; owedCars?: Map<number, CarStep>; owedAt?: number; /** when they last took hold of a fence */ climbed?: number; /** when they had their car brought */ calledAt?: number; /** when they last ran into somebody */ bumpedAt?: number; /** what they were told last of what their body asks for; since when it cannot wait; when hunger last hurt; when they were last in there */ needs?: string; urgent?: number; starvedAt?: number; wcAt?: number; /** whose account this is */ acc?: Account; /** when they ordered their meal */ fedAt?: number; /** what they were told last: the most health, and how close the police is */ full?: number; heat?: number; /** their last blow, how many in a row, when they last fainted, and whom they beat when */ struckAt?: number; row?: number; faintAt?: number; beat?: Record<string, number>; /** when something last hurt them, a car last hit them, and it last got better; and when they last ate */ hurtAt?: number; hitAt?: number; betterAt?: number; ateAt?: number; /** got out of a car they drove for work */ duty?: boolean; /** when they fell off a moped, and blew its horn */ fellAt?: number; hornAt?: number; /** how far they drove since they took the wheel */ drove?: number; /** when the last crash was, and the last one that cost something */ crashAt?: number; costAt?: number; /** when they last helped whom */ helped?: Record<number, number>; /** money and experience; pages from before that have none */ purse?: Kept; /** the last drink that was paid, to change one's mind */ paid?: { den: number; at: number; drink: number }; roundAt?: number; /** when they last jumped */ leapt?: number; /** the next drive may put the car anywhere: it was just taken */ fresh?: boolean; v: number; p: Player; conn: Conn | null; goneAt: number; tokens: number; chatTokens: number; at: number; soundTokens: number; soundAt: number; /** when they last ordered something */ drankAt?: number }

const GRACE = 6_000; // a dropped connection may come back without anyone noticing
const BEAT = 15_000;
const PACE = 80; // walking people are announced together, at most this often (ms)
const BUSY = 100, SLOWER = 60; // with this many people walking, that much more; browsers play steps back 190 ms late, so nobody sees it
const LINK = RANGE + 8; // how far apart two people may set up a direct voice connection
const world = buildWorld();
const round = (n: number) => Math.round(n * 100) / 100;
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** What one server can carry. Without `voices` everybody who should hear a voice gets it. */
export interface Limits { players: number; /** voices sent through the server to all listeners together; shared out evenly, never fewer than 3 each */ voices?: number }
const HOLD = 1000; // a voice keeps its place this long after its last loud word (ms)

/**
 * One town. Every instance holds its own sockets (`locals`) and a copy of the
 * players on other instances (`remotes`), kept in step over the bus.
 */
export class Room {
  private locals = new Map<string, Local>();
  private remotes = new Map<string, { p: Player; from: string }>();
  private peers = new Map<string, number>(); // other instances -> last heard
  private byConn = new Map<Conn, string>();
  private lastBeat = 0;
  /** steps nobody has been told about yet; `mine` are the ones other instances need */
  private steps = new Map<string, Step>();
  private mine = new Map<string, Step>();
  private lastSteps = -Infinity;
  /** how many walked in the last batch */
  private crowd = 0;
  private pacing = false;
  private radio: Tuned = { s: 0, at: 0 };
  private wrecks = new Wrecks(() => this.now()); private carRadios = new Map<number, number>(); private mendAt = 0;
  /** Tells everybody about new dents and used petrol. */
  private tellWear() { const w = this.wrecks.changes(); if (w.length) this.toAll({ t: 'wear', w }); }
  private yelledAt = -Infinity;
  /** raised hands: whose, for whom, since when */
  private fives = new Map<string, { to: string; at: number }>();
  private cars: Car[] = townCars();
  /** cars that moved since the last batch, and the ones other instances need */
  private carSteps = new Map<number, CarStep>();
  private myCars = new Map<number, CarStep>();

  constructor(
    readonly instance: string,
    private publish: (m: BusMsg) => void,
    private ice: () => Extract<ServerMsg, { t: 'welcome' }>['ice'] = () => [],
    private now: () => number = Date.now,
    private dice: () => number = Math.random,
    private later: (fn: () => void, ms: number) => void = (fn, ms) => { setTimeout(fn, ms); },
    private limits: Limits = { players: MAX_PLAYERS },
  ) {}

  /** Chairs that were carried to other tables. */
  private chairs: ChairKeeper = new ChairKeeper({
    world, now: () => this.now(), find: (id) => this.find(id), all: (m) => this.toAll(m), share: (c) => this.emit({ k: 'chairs', c }), note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); },
    used: (table, seat) => this.jobs.taken(table).includes(seat) || [...this.players(), ...this.sleepers.values()].some((q) => q.table === table && q.seat === seat),
  });
  private careers = new Careers({
    now: () => this.now(), players: () => this.players(), purse: (id) => this.locals.get(id)?.purse, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, news: (id, text) => this.toAll({ t: 'note', text }, id), touch: () => this.purses.touch(), middle: () => this.purses.middle(), wall: () => this.purses.wall(), working: (id) => this.jobs.working(id) || this.online.working(id) || this.kitchen.working(id) || this.events.working(id) || this.trades.working(id) || this.shifts.working(id), extra: (id, c, g, fair) => this.events.piece(id, c, g) + this.shifts.extra(id, c, g, fair) + this.council.extra(c) + (fair ? 0 : this.crews.extra(id, c)), exam: (id, c, to) => this.shifts.exam(id, c, to), examined: (id, c, ok) => this.shifts.examined(id, c, ok), earned: (id, den, c) => this.law.earned(id, den, c), rested: (id) => this.homes.rested(id), served: (id, who) => this.standing.served(id, who), room: (id, c, loose) => this.duty.enter(id, c, loose), crew: (id, c, credit, g, fair) => this.crews.piece(id, c, credit, g, fair), season: (id, c, points, den) => this.seasons.count(id, c, points, den), taught: (id, to, min) => this.seasons.taught(id, to, min), count: (what, n) => this.counted(`job:${what}`, n),
  });
  readonly firms = new Firms({
    now: () => this.now(), dice: () => this.dice(), purses: () => this.purses, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), purse: (id) => this.locals.get(id)?.purse, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, work: (id, minutes, grade, why, boss) => { if (!this.careers.begin(id, 'shop')) this.careers.done(id, 'shop', minutes, grade, why, { boss }); }, also: (key) => this.homes.assets(key), kept: (...keys) => this.power.kept(...keys), tax: () => this.council.tax / 100, taxed: (den) => this.council.taxed(den), crew: { adds: (f, key) => this.crews.adds(f, key), shift: (f, key, name, min, g) => this.crews.shift(f, key, name, min, g) },
  });
  /** Who is on duty where, the line, and residents who fill in; and the chiefs. */
  readonly duty: Duty = new Duty({
    now: () => this.now(), world, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, known: (id) => this.locals.has(id), purse: (id) => this.locals.get(id)?.purse, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (m) => this.toAll(m),
    rank: (id, c) => this.careers.rank(id, c), shut: (id, c) => this.careers.shuts(id, c), alive: (id, ms) => { const l = this.locals.get(id); return !!l?.conn && this.now() - (l.didAt ?? l.at) < ms; }, piece: (id) => this.jobs.working(id) || this.kitchen.working(id) || this.trades.working(id) || this.shifts.working(id), busy: (id) => this.careers.busy(id),
    job: (id) => { const k = this.jobs.doing.get(id)?.k, t = this.trades.at(id); return k === 'waiter' ? 'prolet' : k === 'deliver' ? 'courier' : k === 'taxi' || k === 'police' ? k : k === 'clean' || k === 'dog' ? 'town' : this.kitchen.cooking(id) ? 'kitchen' : t === 'seller' ? 'setek' : t === 'barber' || t === 'mechanic' ? t : undefined; },
    stop: (id, p) => { if (p === 'kitchen') this.kitchen.drop(id); else if (p === 'setek' || p === 'barber' || p === 'mechanic') this.trades.drop(id); else this.jobs.stop(id); },
    start: (id, p) => { const q = this.locals.get(id)?.p; if (!q || this.held(id)) return; if (p === 'taxi' || p === 'police') this.jobs.boarded(q); else if (p === 'prolet') this.jobs.startWaiter(q); else if (p === 'courier') this.jobs.startDeliver(q); else if (p === 'town') this.jobs.startClean(q); else if (p === 'kitchen') this.kitchen.message(id, { do: 'take' }); else this.trades.message(id, { c: p === 'setek' ? 'seller' : p, do: 'take' }); },
    open: (p) => this.events.needs(p), cars: () => this.cars, count: (what) => this.counted(`job:crew-${what}`, 1),
  });
  readonly crews: Crews = new Crews({
    now: () => this.now(), purses: () => this.purses, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, firms: () => this.firms, duty: this.duty,
    career: (id) => this.careers.tell(id), badge: (id, on) => { const l = this.locals.get(id); if (!l) return; if (on) l.p.chief = true; else delete l.p.chief; this.changed(l); }, count: (what) => this.counted(`job:crew-${what}`, 1),
  });
  /** What the places are made of, and the rice field. */
  readonly goods: Goods = new Goods({
    now: () => this.now(), purses: () => this.purses, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), purse: (id) => this.locals.get(id)?.purse, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (m) => this.toAll(m), firms: () => this.firms,
  });
  /** Flats, houses and rooms: also the walls around them. */
  readonly homes: Homes = new Homes({
    blocked: (by, whom) => this.safety.blocked(by, whom),
    now: () => this.now(), world, purses: () => this.purses, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), find: (id) => this.locals.get(id)?.p, purse: (id) => this.locals.get(id)?.purse, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, feels: (id, by) => { const l = this.locals.get(id); if (l) this.feels(l, by); },
    put: (id, x, y) => { const l = this.locals.get(id); if (!l) return; if (l.p.table !== null) Object.assign(l.p, { table: null, seat: null, drink: null, food: null, laptop: false, whisper: false }); this.place(l.p, x, y, 3); l.p.moving = false; this.forget(id); this.changed(l); },
    reseat: (id, seat) => { const l = this.locals.get(id); if (l && l.p.table !== null) { l.p.seat = seat; this.changed(l); } },
    busy: (id) => { const p = this.locals.get(id)?.p; return !p || this.jobs.doing.has(id) || !!this.jobs.holds(id) || !!this.law.holds(id) || this.chairs.held(id) !== undefined || !!(p.leash || p.oro || p.team || p.train || p.cook) || this.events.working(id) || this.trades.on(id) || !!this.street.racing(id); },
  });
  readonly standing: Standing = new Standing({
    now: () => this.now(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), purse: (id) => this.locals.get(id)?.purse, purses: () => this.purses, firms: () => this.firms, home: (key) => this.homes.estate(key),
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
  });
  readonly seasons: Seasons = new Seasons({ now: () => this.now(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), purse: (id) => this.locals.get(id)?.purse, purses: () => this.purses, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); } });
  readonly legacy: Legacy = new Legacy({
    now: () => this.now(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), purse: (id) => this.locals.get(id)?.purse, purses: () => this.purses, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (text) => this.toAll({ t: 'note', text }),
    busy: (id) => this.careers.busy(id) || this.jobs.doing.has(id) || !!this.street.racing(id) || !!this.law.holds(id), shine: (id, s) => { const l = this.locals.get(id); if (!l) return; if (s) l.p.shine = s; else delete l.p.shine; this.changed(l); },
    level: (id, level) => { const u = this.locals.get(id)?.purse; for (const o of this.locals.values()) if (u && o.purse === u) { o.p.level = level; this.changed(o); } const l = this.locals.get(id); if (l) this.tellPurse(l); },
  });
  private jobs: Jobs = new Jobs({
    careers: this.careers, alive: (id) => { const l = this.locals.get(id); return !!l?.conn && (l.p.mic || this.now() - (l.didAt ?? l.at) < COMPANY.still); }, here: (id) => !!this.locals.get(id)?.conn,
    world, gone: (table, seat) => !this.chairs.seat(table, seat), now: () => this.now(), dice: () => this.dice(), players: () => this.players(), slept: (table) => [...this.sleepers.values()].some((q) => q.table === table), car: (id) => this.cars[id],
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (m) => this.toAll(m), purse: (id) => this.locals.get(id)?.purse,
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
    changed: (id) => { const l = this.locals.get(id); if (this.jobs.doing.has(id)) this.events.drop(id); if (l) { l.p.job = this.jobs.seen(id) ?? this.events.seen(id); this.changed(l); } },
    take: (id, to) => {
      const l = this.locals.get(id), c = 'car' in to ? this.cars[to.car] : undefined; if (!l) return false;
      const seat = c ? this.freeCarSeat(c.id, id) : 0; if (c && seat < 1) return false;
      this.stand(l.p); if (l.p.car != null) this.alight(l.p);
      if (c) this.board(l.p, c, seat); else if (!('car' in to)) { this.place(l.p, to.x, to.y, 3); Object.assign(l.p, { moving: false, leash: false }); this.forget(id); }
      this.changed(l); return true;
    },
    act: (id, c) => this.shifts.act(id, c), twist: (id, c) => this.shifts.twist(id, c), meal: (id) => this.orders.next(id), guest: (id) => this.orders.guest(id),
    siren: (id, on) => this.siren(id, on), chased: (id) => this.patrol.after === id,
    did: (id, what) => { const l = this.locals.get(id); if (l) this.did(l, what); }, lap: (id, race, ms) => this.lap(id, race, ms), serious: (id, by) => this.street.serious(id, by),
  });
  /** Fines, officers and sentences. */
  private law: Law = new Law({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), purse: (id) => this.locals.get(id)?.purse, alive: (id) => { const l = this.locals.get(id); return !!l && this.now() - (l.didAt ?? l.at) < COMPANY.still; },
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, touch: () => this.purses.touch(), told: (id) => { const l = this.locals.get(id); if (l) this.tellPurse(l); }, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, earn: (den, what) => this.earn(den, what),
    put: (id, x, y) => { const l = this.locals.get(id); if (!l) return; this.stand(l.p); if (l.p.car != null) this.alight(l.p); this.place(l.p, x, y, 0); Object.assign(l.p, { moving: false, leash: false }); this.forget(id); this.changed(l); },
    stop: (id) => { const p = this.locals.get(id)?.p; if (!p) return; this.jobs.stop(id); this.events.drop(id); this.trades.drop(id); this.oros.off(id); this.gym.off(id); this.football.message(id, { do: 'off' }); this.together.alone(id); if (this.chairs.held(id) !== undefined) this.chairs.put(p, undefined); }, changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); },
    busy: (id) => { const p = this.locals.get(id)?.p; return !p || this.careers.busy(id) || this.street.racing(id) || this.jobs.doing.has(id) || this.jobs.pursued(id) || this.online.working(id) || this.kitchen.working(id) || this.events.working(id) || !!this.calls.with(id) || !!(p.tabla || p.oro || p.team || p.train || p.food != null) || (this.locals.get(id)?.purse?.needs?.[WC] ?? 100) <= 0; },
    duty: () => [...this.jobs.doing].flatMap(([id, d]) => (d.k === 'police' ? [id] : [])), speed: (id) => { const p = this.locals.get(id)?.p; return p?.car == null ? 0 : this.cars[p.car].v; }, close: (id, c, until) => this.careers.close(id, c, until),
    checked: (id) => { if (!this.careers.done(id, 'police', 1, 1, 'Проверени документи')) this.jobs.stop(id); }, officer: (p, say) => this.jobs.officer(p, OFFICER, say), wheel: (id, c) => !!this.cars[c as number] && this.freeCarSeat(c as number, id) === 0, count: (what) => this.counted(`job:law-${what}`, 1),
  } satisfies LawHost);
  /** Trust, inspections and influence. */
  readonly power: Power = new Power({
    now: () => this.now(), dice: () => this.dice(), firms: () => this.firms, purses: () => this.purses, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), purse: (id) => this.locals.get(id)?.purse, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (text) => this.toAll({ t: 'note', text }),
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, bill: (id, den, what) => this.law.bill(id, den, what), free: (id) => this.law.calm(id), duty: () => [...this.jobs.doing].flatMap(([id, d]) => (d.k === 'police' ? [id] : [])),
    sentence: (id, why, fine) => this.law.sentence(id, why, { fine, keep: RULES.keep }), ahead: (id) => this.law.ahead(id), standing: (u) => this.standing.score(u).all, count: (what) => this.counted(`job:power-${what}`, 1),
  });
  readonly council: Council = new Council({
    now: () => this.now(), dice: () => this.dice(), purses: () => this.purses, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), purse: (id) => this.locals.get(id)?.purse, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (text) => this.toAll({ t: 'note', text }),
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, gave: (id, den) => { this.standing.gave(id, den); this.power.gave(id, den); }, lends: (u, n) => this.power.lends(u, n), thanks: (u, by) => this.power.thanks(u, by),
    settle: () => this.firms.settle(), save: () => { this.purses.save(); this.chest.save(); }, count: (what) => this.counted(`job:council-${what}`, 1),
  });
  /** Night races. */
  private street: StreetRaces = new StreetRaces({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), player: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse,
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); }, touch: () => this.purses.touch(), pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, earn: (den, what) => this.earn(den, what),
    wheel: (id) => { const p = this.locals.get(id)?.p; return p?.car != null && p.carSeat === 0 ? this.cars[p.car] : undefined; }, car: (n) => this.cars[n], room: (n, x, y, a) => !crashes(world, this.cars, n, x, y, a), place: (n, x, y, a) => { const c = this.cars[n]; Object.assign(c, { x: round(x), y: round(y), a, v: 0, at: Math.max(this.now(), c.at + 1) }); this.carMoved(c, true); },
    mend: (n) => { this.wrecks.mends(n); this.tellWear(); }, home: (n) => { if (!this.players().some((p) => p.car === n)) this.tow(n); }, peace: (id, ms) => this.jobs.leave(id, ms),
    busy: (id) => (this.jobs.holds(id) || this.law.holds(id) ? 'Не додека трае казната.' : this.jobs.doing.has(id) || this.events.working(id) || this.careers.busy(id) ? 'Прво заврши ја работата, или откажи ја.' : null), next: (id) => this.law.ahead(id), sentence: (id, why, fine) => this.law.sentence(id, why, { fine }), sentenceAway: (u, why, fine) => this.law.sentenceAway(u, why, fine),
    send: (id) => { const p = this.locals.get(id)?.p; return this.patrol.send(id, CHASE.start, CHASE.top, CHASE.lat, p?.car == null ? 14 : this.cars[p.car].v); }, gap: (id) => this.patrol.gap(id), waits: (on) => this.patrol.waits(on), off: (id, ms) => this.patrol.off(id, ms),
    officers: () => [...this.jobs.doing].flatMap(([id, d]) => { const l = this.locals.get(id); return d.k === 'police' && (d.stage === 'fetch' || d.stage === 'free') && l?.conn ? [l.p] : []; }), hunt: (o, id, ms) => { const p = this.locals.get(id)?.p; return !!p && this.jobs.hunt(o, p, `Нелегална трка! Остани блиску: ${p.name}`, ms); },
    hunter: (o, id) => { const d = this.jobs.doing.get(o); return d?.stage === 'chase' && d.suspect === id ? d : undefined; }, free: (o) => this.jobs.release(o), count: (what, n = 1) => this.counted(`job:street-${what}`, n), bets: (id) => !this.locals.get(id)?.app,
  } satisfies StreetHost);
  private fishing = new Fishing({
    now: () => this.now(), dice: () => this.dice(), player: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; },
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); },
    got: (id, f) => {
      const l = this.locals.get(id), u = l?.purse; if (!l?.conn || !u) return;
      const best = alive(f.what) && f.kg > (u.fish ?? 0); if (best) u.fish = f.kg;
      this.tell(l.conn, { t: 'fish', is: 'got', ...f, ...(best && { best }) }); this.pay(l, f.den, FISH[f.what].xp, FISH[f.what].name); if (alive(f.what)) this.did(l, 'fish');
    },
  });
  private oros = new Oros({
    now: () => this.now(), players: () => this.players(), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, busy: (id) => !!this.jobs.holds(id) || this.chairs.held(id) !== undefined,
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); }, all: (m) => this.toAll(m),
    near: (p, m) => { const text = JSON.stringify(m); for (const l of this.locals.values()) if (l.conn && Math.hypot(l.p.x - p.x, l.p.y - p.y) < SEEN) all(l.conn, text); },
    pay: (id, den, xp) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, 'Оро'); }, open: (n) => n !== CIRCLE || this.weddings.dancing,
  });
  private newyear = new NewYear({
    now: () => this.now(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), busy: (id) => !!this.jobs.holds(id) || this.chairs.held(id) !== undefined,
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); },
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
  });
  private tabla = new Tabla({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse,
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (m) => this.toAll(m),
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, owes: (k, den) => { k.coins = Math.max(0, k.coins - den); this.purses.touch(); },
  });
  /** The quiz and the karaoke in Prolet. */
  private stage: Stage = new Stage({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse,
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (m) => this.toAll(m),
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, owes: (k, den) => { k.coins = Math.max(0, k.coins - den); this.purses.touch(); },
    drink: (id, drink) => { const l = this.locals.get(id); if (!l || l.p.table === null) return; l.p.drink = drink; this.drank(drink); this.pour(l, drink); this.changed(l); this.toAll({ t: 'round', ids: [id] }); },
    busy: (id) => { const p = this.locals.get(id)?.p; return !p || this.held(id) || this.street.held(id) ? 'Сега не можеш да дојдеш во Пролет.' : this.street.racing(id) ? 'Прво заврши ја трката.' : p.car != null && Math.abs(this.cars[p.car]?.v ?? 0) > 1 ? 'Прво запри ја колата.' : up(p.x) ? 'Прво слези од Пониква.' : null; },
    put: (id, x, y, d) => { const l = this.locals.get(id), p = l?.p; if (!l || !p) return; this.jobs.stop(id); this.oros.off(id); this.gym.off(id); this.football.message(id, { do: 'off' }); this.together.alone(id); if (this.chairs.held(id) !== undefined) this.chairs.put(p, undefined); this.stand(p); if (p.car != null) this.alight(p); this.place(p, x, y, d); Object.assign(p, { moving: false, leash: false }); this.forget(id); this.changed(l); if (l.conn) this.tell(l.conn, { t: 'stage', put: [x, y, d] }); },
    seat: (id, table) => { const l = this.locals.get(id), p = l?.p; if (!l || !p) return false; const seat = this.wakeSeat(table, p); if (seat < 0) return false; if (this.chairs.held(id) !== undefined) this.chairs.put(p, undefined); this.oros.off(id); this.together.alone(id); this.stand(p); this.seat(p, table, seat); Object.assign(p, { drink: null, food: null, laptop: false }); this.forget(id); this.changed(l); return true; },
    other: (from, until) => this.weddings.between(from, until), booked: () => [...this.agenda.booked(), ...this.weddings.list().map((w) => ({ kind: 'wedding' as const, from: w.from, until: w.until }))], soon: () => this.agenda.soon(),
  });
  private koleda = new Koleda({
    now: () => this.now(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, busy: (id) => !!this.jobs.holds(id) || this.chairs.held(id) !== undefined, who: (id) => this.locals.get(id)?.purse,
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); }, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'koleda', ...m }); }, all: (m) => this.toAll({ t: 'koleda', ...m }),
    near: (p, m) => { const text = JSON.stringify({ t: 'koleda', ...m }); for (const l of this.locals.values()) if (l.conn && Math.hypot(l.p.x - p.x, l.p.y - p.y) < SEEN) all(l.conn, text); },
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, warm: (id) => { const l = this.locals.get(id); if (l) this.feels(l, [0, 0, 0, 3]); },
    give: (id, item) => { const k = this.locals.get(id)?.purse; if (!k || !hasRoom(k, item)) return false; put(k, item); this.purses.touch(); this.tellBag(k); return true; },
  });
  private ajvar: Ajvar = new Ajvar({
    now: () => this.now(), dice: () => this.dice(), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, keyOf: (u) => this.purses.keyOf(u), at: (k) => this.purses.get(k), idOf: (u) => { for (const l of this.locals.values()) if (l.conn && l.purse === u) return l.p.id; },
    busy: (id) => { const p = this.locals.get(id)?.p; return !p ? '' : this.held(id) || this.jobs.doing.has(id) || this.careers.busy(id) || this.online.working(id) || this.kitchen.working(id) || this.trades.on(id) || this.events.busy(id) || !!this.street.racing(id) || p.oro || p.train || p.team || p.tabla ? 'Прво заврши го тоа што го правиш' : p.leash || p.drink !== null || this.chairs.held(id) !== undefined ? 'Ти требаат слободни раце' : undefined; },
    note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); }, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'ajvar', ...m }); }, all: (m) => this.toAll({ t: 'ajvar', ...m }),
    near: (p, m) => { const text = JSON.stringify({ t: 'ajvar', ...m }); for (const l of this.locals.values()) if (l.conn && Math.hypot(l.p.x - p.x, l.p.y - p.y) < SEEN) all(l.conn, text); },
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, bag: (u) => this.tellBag(u),
    spot: (p, look, taken) => spotFor(world, p, look, [...taken, ...FIRES.map(({ at: [x, y] }) => ({ x: OX + x, y: OY + y }))]), fits: (id) => this.goods.fits(id, KILOS), shelve: (id, n) => this.goods.shelve(id, n * KILOS),
  });
  private ponikva: Ponikva = new Ponikva({
    now: () => this.now(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse,
    busy: (id) => { const p = this.locals.get(id)?.p; if (!p) return ''; if (this.jobs.pursued(id) || this.jobs.holds(id) || this.law.holds(id)) return 'Полицијата има прашања за тебе. Нема излетување!'; if (inHome(p.x, p.y)) return 'Прво излези пред зграда'; if (this.street.racing(id) || this.events.busy(id)) return 'Прво заврши го тоа што го правиш'; return this.jobs.doing.has(id) || this.careers.busy(id) || this.online.working(id) || this.kitchen.working(id) ? 'Прво заврши ја работата' : this.chairs.held(id) !== undefined ? 'Прво врати го столот' : p.leash ? 'Серџо останува во градот. Пушти го прво' : p.oro || p.train || p.team || p.tabla ? 'Прво заврши го тоа што го правиш' : undefined; },
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); }, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); },
    near: (p, m) => { const text = JSON.stringify(m); for (const l of this.locals.values()) if (l.conn && up(l.p.x) === up(p.x) && (up(p.x) || Math.hypot(l.p.x - p.x, l.p.y - p.y) < SEEN)) all(l.conn, text); },
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, touch: () => this.purses.touch(), warm: (id) => { const l = this.locals.get(id); if (l) this.feels(l, [0, 0, 0, 3]); },
    put: (id, x, y, d) => { const l = this.locals.get(id); if (!l) return; this.place(l.p, x, y, d); Object.assign(l.p, { moving: false }); this.forget(id); this.changed(l); },
    cars: () => this.cars, mayLeave: (c) => c !== PATROL.id && c !== CHASER && !isTraffic(c),
    drive: (n, x, y, a) => { const c = this.cars[n]; Object.assign(c, { x: round(x), y: round(y), a, v: 0, at: Math.max(this.now(), c.at + 1) }); for (const l of this.locals.values()) if (l.p.car === n) { l.fresh = l.p.carSeat === 0; this.forget(l.p.id); } this.left.delete(n); this.carMoved(c, true); },
  });
  private online: Online = new Online({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, busy: (id) => this.jobs.doing.has(id),
    careers: this.careers, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, touch: () => this.purses.touch(), pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, sold: (id, tool, den) => this.trades.seller.offer(id, tool, den),
  });
  private football = new Football({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, busy: (id) => !!this.jobs.holds(id) || this.chairs.held(id) !== undefined,
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (m) => this.toAll(m), pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
  });
  private kitchen: Kitchen = new Kitchen({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, busy: (id) => this.jobs.doing.has(id) || !!this.jobs.holds(id) || this.chairs.held(id) !== undefined || this.events.busy(id), careers: this.careers,
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, tasty: (id, food) => { const l = this.locals.get(id), more = MEALS[food][EAT] * TASTY; if (l?.dish) l.dish.by[EAT] += more; else if (l) this.feels(l, [more, 0, 0, 0]); },
    act: (id) => this.shifts.act(id, 'kitchen'), round: (id) => { this.shifts.twist(id, 'kitchen'); }, dish: (id) => this.shifts.dish(id), more: (id, dish, phone) => this.shifts.cooks(id, dish, phone),
  });
  /** What the higher ranks bring, and food by phone. */
  private shifts: Shifts = new Shifts({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, careers: this.careers, touch: () => this.purses.touch(),
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
    still: (id) => { const p = this.locals.get(id)?.p; return p?.car == null || Math.abs(this.cars[p.car].v) < 1; }, rests: (id) => (this.kitchen.rests(id) ? 'kitchen' : this.jobs.rests(id)), stop: (id) => { this.jobs.stop(id); this.kitchen.out(id); },
  });
  private orders: Orders = new Orders({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, touch: () => this.purses.touch(),
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, held: (id) => this.held(id),
    eats: (id, food, tasty) => { const l = this.locals.get(id); if (!l) return; this.hurt(l, -MEAL_HEALS); this.feels(l, MEALS[food]); if (tasty) this.feels(l, [MEALS[food][EAT] * TASTY, 0, 0, 0]); }, served: (id) => { const l = this.locals.get(id); if (l) this.feels(l, [0, 0, 0, 5]); },
    where: (p) => this.homes.outside(p) ?? p, far: (p) => up(p.x), cooks: () => this.kitchen.chefs(), cook: (food, e) => this.kitchen.phoned(food, e), couriers: () => this.jobs.couriers(), both: (id) => this.shifts.mixed(id, 'kitchen', 'courier'), walks: (to, food, there) => this.duty.brings(to, food, there),
    sold: (food, by) => this.goods.sold(food, by), carry: (id, q) => { const p = this.locals.get(id)?.p; if (!p || this.kitchen.working(id)) return false; this.kitchen.out(id); return this.jobs.brings(p, q); }, count: (what) => this.counted(`job:food-${what}`, 1),
  });
  /** The evenings of the town, and photographers. */
  private events: Events = new Events({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, careers: this.careers, touch: () => this.purses.touch(),
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (m) => this.toAll(m), near: (p, m) => this.toNear(p, m), warm: (id) => { const l = this.locals.get(id); if (l) this.feels(l, [0, QUENCHED, 0, 10]); },
    busy: (id) => this.jobs.doing.has(id) || !!this.locals.get(id)?.p.cook || this.trades.on(id) || this.online.working(id) || this.chairs.held(id) !== undefined || this.held(id) || !!this.street.racing(id), held: (id) => this.held(id) || !!this.street.racing(id),
    changed: (id) => { const l = this.locals.get(id); if (l) { l.p.job = this.jobs.seen(id) ?? this.events.seen(id); this.changed(l); } },
    put: (id, x, y) => { const l = this.locals.get(id), p = l?.p; if (!l || !p) return; this.jobs.stop(id); this.oros.off(id); this.gym.off(id); this.football.message(id, { do: 'off' }); this.together.alone(id); if (this.chairs.held(id) !== undefined) this.chairs.put(p, undefined); this.stand(p); if (p.car != null) this.alight(p); this.place(p, x, y, 0); Object.assign(p, { moving: false, leash: false }); this.forget(id); this.changed(l); },
  });
  /** The barber's, the workshop and the counter of Сетек. */
  private trades: Trades = new Trades({
    now: () => this.now(), dice: () => this.dice(), here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, careers: this.careers, touch: () => this.purses.touch(),
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, busy: (id) => this.jobs.doing.has(id) || !!this.jobs.holds(id) || !!this.law.holds(id) || this.chairs.held(id) !== undefined || this.events.busy(id) || !!this.street.racing(id) || !!this.locals.get(id)?.p.cook,
    paddy: () => this.goods.paddy, hair: (id, [style, color, beard]) => { const l = this.locals.get(id); if (!l) return; const k = l.p.look; l.p.look = [k[0], style, color, k[3], k[4], beard, k[6], k[7]]; if (l.acc) { l.acc.look = l.p.look; this.accounts.touch(); } this.changed(l); },
    damage: (id) => { const l = this.locals.get(id), c = l?.p.car == null || l.p.carSeat !== 0 ? undefined : this.cars[l.p.car], den = c && l?.purse ? Math.min(fixCosts(this.wrecks.of(c.id)), l.purse.coins) : 0; return c && !isMoped(c.color) && den > 0 && Math.abs(c.v) <= 1 && atWorkshop(c.x, c.y) ? { car: c.id, color: c.color, den } : null; },
    mend: (id, car, most, by) => { const l = this.locals.get(id), m = this.locals.get(by); if (!l?.purse) return 0; const den = this.wrecks.serve(car, 'fix', Math.min(most, l.purse.coins)), cut = m ? Math.round(den * SHARE) : 0; if (!den) return 0; this.pay(l, -den, 0, 'Поправка'); if (m && cut) this.pay(m, this.law.earned(by, cut, 'mechanic'), 0, 'Од поправката'); this.earn(den - cut, 'repairs'); this.tellWear(); return den; },
  });
  private held(id: string) { return !!this.jobs.holds(id) || this.law.holds(id) === 'prison'; }
  /** What was going on before a restart goes on. */
  keeps() { this.tabla.load(this.chest.kept); this.chest.keep = this.tabla; this.koleda.load(this.chest.burnt); this.chest.fires = this.koleda; this.ajvar.load(this.chest.cooked); this.chest.stoves = this.ajvar; this.stage.load(this.chest.sung); this.chest.mic = this.stage; this.ponikva.load(this.chest.slid); this.chest.slope = this.ponikva; this.events.load(this.chest.went); this.chest.evening = this.events; this.council.load(this.chest.sat); this.chest.hall = this.council; }
  /** What people plan in Prolet for a time. */
  readonly agenda: Agenda = new Agenda({
    now: () => this.now(), purses: () => this.purses, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse, tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); },
    net: (id) => this.locals.get(id)?.net, evening: () => this.stage.evening ?? this.weddings.evening, weddings: () => this.weddings.list(), on: () => this.stage.plan?.id, open: (k, id, until) => this.stage.host(k, id, until), close: (id) => this.stage.stops(id),
  });
  /** Two who marry, and everybody who comes. */
  readonly weddings: Weddings = new Weddings({
    now: () => this.now(), dice: () => this.dice(), world, purses: () => this.purses, here: () => [...this.locals.values()].flatMap((l) => (l.conn ? [l.p] : [])), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, purse: (id) => this.locals.get(id)?.purse,
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); }, all: (m) => this.toAll(m), near: (p, m) => this.toNear(p, m), changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, blocked: (by, whom) => this.safety.blocked(by, whom),
    busy: (id) => { const p = this.locals.get(id)?.p; return !p ? '' : this.held(id) || this.law.holds(id) || this.jobs.pursued(id) ? 'Полицијата има прашања за тебе' : this.street.racing(id) ? 'Прво заврши ја трката' : up(p.x) ? 'Прво врати се од Пониква' : inHome(p.x, p.y) ? 'Прво излези пред зграда' : undefined; },
    put: (id, x, y, d) => { const l = this.locals.get(id), p = l?.p; if (!l || !p) return; this.frees(l); if (p.car != null) this.alight(p); this.place(p, x, y, d); Object.assign(p, { moving: false, leash: false }); this.forget(id); this.changed(l); },
    car: (n) => this.cars[n], ride: (id, car, seat) => { const l = this.locals.get(id), c = this.cars[car]; if (!l || !c || this.players().some((q) => q.id !== id && q.car === car && q.carSeat === seat)) return false; this.frees(l); if (l.p.car != null) this.alight(l.p); this.board(l.p, c, seat); if (!seat) { l.fresh = true; l.drove = 0; this.left.delete(car); } this.changed(l); return true; },
    lend: (id, x, y, a) => {
      const spot = this.kerb({ x, y }), l = id === null ? undefined : this.locals.get(id); if (!spot) return null; if (Math.cos(spot.a - a) < 0) spot.a += Math.PI;
      if (l?.purse?.car !== undefined && !this.players().some((q) => q.car != null && q.car === this.carOf(l.p.id)) && this.brings(l, false, spot)) return { car: this.carOf(l.p.id)!, own: true }; const car = this.spare(); if (car === undefined) return null;
      this.left.delete(car); const c = this.cars[car]; Object.assign(c, { ...spot, v: 0, at: Math.max(this.now(), c.at + 1) }); this.carMoved(c, true); return { car, own: false };
    },
    tow: (car) => { if (!this.owned.has(car)) this.tow(car); }, dance: (id) => this.oros.join(id), evening: () => this.stage.evening, booked: () => this.agenda.booked(),
  });
  /** Out of whatever they are in the middle of, and up from the chair. */
  private frees(l: Local) { const { p } = l, { id } = p; this.jobs.stop(id); this.events.drop(id); this.trades.drop(id); this.oros.off(id); this.gym.off(id); this.football.message(id, { do: 'off' }); this.together.alone(id); if (this.chairs.held(id) !== undefined) this.chairs.put(p, undefined); this.stand(p); }
  private gym = new Gym({
    now: () => this.now(), players: () => this.players(), mine: (id) => { const l = this.locals.get(id); return l?.conn ? l.p : undefined; }, busy: (id) => !!this.jobs.holds(id) || this.chairs.held(id) !== undefined,
    changed: (id) => { const l = this.locals.get(id); if (l) this.changed(l); }, note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); }, feels: (id, by) => { const l = this.locals.get(id); if (l) this.feels(l, by); },
  });
  /** Blocks, reports, and who has to be quiet. */
  safety = new Safety();
  private together = new Together({
    blocked: (by, whom) => this.safety.blocked(by, whom),
    now: () => this.now(), dice: () => this.dice(), who: (id) => { const l = typeof id === 'string' ? this.locals.get(id) : undefined; return l && { p: l.p, here: !!l.conn, purse: l.purse }; },
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); },
    near: (p, m) => { const text = JSON.stringify(m); for (const l of this.locals.values()) if (l.conn && Math.hypot(l.p.x - p.x, l.p.y - p.y) < SEEN) all(l.conn, text); },
    pay: (id, den, xp, what) => { const l = this.locals.get(id); if (l) this.pay(l, den, xp, what); }, bag: (k) => this.tellBag(k), held: (id) => !!this.jobs.holds(id) || this.law.holds(id) === 'prison',
    seat: (id, table) => { const l = this.locals.get(id), seat = l ? this.wakeSeat(table, l.p) : -1; if (!l || seat < 0) return false; this.seat(l.p, table, seat); Object.assign(l.p, { drink: null, laptop: false }); this.changed(l); return true; },
    ride: (id, car) => { const l = this.locals.get(id), c = this.cars[car], used = new Set(this.players().filter((q) => q.car === car).map((q) => q.carSeat)), seat = Array.from({ length: seatsOf(c?.color ?? 0) - 1 }, (_, i) => i + 1).find((i) => !used.has(i)); if (!l || !c || !seat || Math.abs(c.v) > 1) return false; this.board(l.p, c, seat); this.changed(l); this.jobs.boarded(l.p); return true; },
    drink: (id, drink) => { const l = this.locals.get(id); if (!l) return; l.p.drink = drink; if (l.p.table === null) l.p.hand = 0; this.ordered(l, drink); this.changed(l); if (l.p.table !== null) this.toAll({ t: 'round', ids: [id] }); },
  });
  private calls = new Calls({
    apart: (a, b) => this.safety.apart(a, b),
    now: () => this.now(), name: (id) => { const l = this.locals.get(id); return l?.conn ? l.p.name : undefined; },
    tell: (id, m) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, m); },
    talks: (id, to) => { const l = this.locals.get(id); if (!l) return; l.p.call = to; this.changed(l); },
    mail: (from, to) => { const p = this.locals.get(to)?.p ?? this.sleepers.get(to), l = this.locals.get(from); return p && l && l.v >= 7 && !this.safety.apart(from, to) && this.mails.offer(from, to) ? p.name : undefined; },
  });
  /** What was said when nobody picked up. */
  mails = new Mailbox();
  private tellMails(id: string, fresh = false) { const l = this.locals.get(id); if (l?.conn && l.v >= 7) this.tell(l.conn, { t: 'phone', is: 'box', mails: this.mails.of(id), ...(fresh && { fresh }) }); }
  /** What this bag holds now, to every tab it is open in; nobody keeps in the hand or on the head what is gone. */
  private tellBag(k: Kept) {
    this.purses.touch(); if (!k.bag) return;
    for (const l of this.locals.values()) if (l.purse === k) {
      if (l.conn) this.tell(l.conn, { t: 'bag', items: k.bag });
      const hand = l.p.hand ?? 0, wear = l.p.wear ?? 0, on = wears(k, wear); if (holds(k, hand) && on === wear) continue;
      l.p.wear = on; if (!holds(k, hand)) l.p.hand = 0; this.changed(l);
    }
  }
  private siren(id: string, on: boolean) { const l = this.locals.get(id); if (!l || !!l.p.siren === on || (on && (l.p.car !== PATROL.id || l.p.carSeat !== 0))) return; l.p.siren = on || undefined; this.changed(l); }
  private traffic = new Traffic(world, this.cars, () => this.now(), () => this.dice());
  private patrol: Patrol = new Patrol(this.cars[CHASER], this.jobs.heat, {
    now: () => this.now(), dice: () => this.dice(), busy: (id) => this.jobs.pursued(id), note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); },
    car: (id) => { const p = this.locals.get(id)?.p; return p?.carSeat === 0 && p.car != null ? this.cars[p.car] : undefined; },
    fine: (id, fled) => {
      const l = this.locals.get(id); if (!l?.purse) return; this.jobs.leave(id, fled ? 60_000 : 90_000);
      if (fled) return this.bill(l, STOP.fled, 'Бегство од полиција');
      const den = Math.min(STOP.fine, l.purse.coins); const cell = this.jobs.caught(id); this.pay(l, -den, 0, 'Казна за брзина'); this.earn(den, 'fines');
      if (cell) return this.jobs.jail(id);
      if (l.conn) this.tell(l.conn, { t: 'note', text: 'Добар ден. Возеше пребрзо: во градот е 50. Овој пат казна, следниот пат в затвор!' });
    },
  });
  /** Those for couriers. */
  private mopeds: Mopeds = new Mopeds({
    now: () => this.now(), car: (n) => this.cars[n], riders: (n) => this.players().filter((q) => q.car === n), works: (id) => this.jobs.doing.get(id)?.k === 'deliver', rank: (id) => this.careers.rank(id, 'courier'),
    room: (c, s) => !crashes(world, this.cars, c.id, s.x, s.y, s.a, c.color) && !this.players().some((q) => q.car == null && Math.hypot(q.x - s.x, q.y - s.y) < 1.2), put: (c, s) => { Object.assign(c, s, { v: 0, at: Math.max(this.now(), c.at + 1) }); this.wrecks.renew(c.id); this.carMoved(c, true); },
    off: (id) => { const l = this.locals.get(id); if (!l) return; this.alight(l.p); l.hitAt = this.now(); this.changed(l); this.jobs.alighted(l.p); }, note: (id, text) => { const c = this.locals.get(id)?.conn; if (c) this.tell(c, { t: 'note', text }); },
  });
  /** Off the moped, everybody on it, and on the ground for a moment. */
  private thrown(car: number) { for (const l of [...this.locals.values()]) if (l.p.car === car) { this.alight(l.p); l.hitAt = l.fellAt = this.now(); this.changed(l); this.toNear(l.p, { t: 'fell', id: l.p.id, c: car }); this.jobs.alighted(l.p); } }
  private droveAt = 0;
  /** cars somebody left where it costs something: until when it is paid, and when the warden looks */
  private left = new Map<number, { id: string; place: string | null; until: number; look: number; /** what ten minutes cost when they parked */ den: number }>();
  /** What the town has together. */
  chest = new Chest();
  /** Where everybody's money is kept; without a file only until the next start. */
  purses = new Purses();
  /** Who has an account; and everybody of them who left and sleeps in sight. */
  accounts = new Accounts();
  private sleepers = new Map<string, Player>();
  private placedAt = 0;
  private paidAt = 0;

  private full(l: Local) { return l.purse ? fullOf(levelOf(l.purse.xp), l.purse.coins) : 100; }
  private tellHealth(l: Local, why?: string) { const full = (l.full = this.full(l)); if (l.conn) this.tell(l.conn, { t: 'health', hp: Math.min(full, l.purse?.hp ?? full), full, ...(why && { why }) }); }
  private tellPurse(l: Local, got?: { den: number; xp: number; what: string }) {
    if (!l.purse) return;
    if (this.full(l) !== l.full) this.tellHealth(l);
    const { coins, xp, drinks, bills, car, moped, laps, fish } = l.purse, base = l.purse.legacy?.base;
    for (const o of this.locals.values()) if (o.conn && o.purse === l.purse) this.tell(o.conn, { t: 'purse', coins, xp, ...(base && { base, turn: l.purse.legacy!.turn }), usual: usualOf(drinks), ...(bills?.length && { bills }), ...(car !== undefined && { car }), ...(moped !== undefined && { moped }), ...(laps && { laps }), ...(fish && { fish }), ...(l.purse.law?.street?.gear && { gear: l.purse.law.street.gear }), ...(o === l && got && { got }) });
  }
  /** Money and experience come or go. */
  private pay(l: Local, den: number, xp: number, what: string) {
    const u = l.purse; if (!u) return;
    const was = townLevel(u);
    u.coins = Math.max(0, u.coins + den); u.xp += xp; this.purses.touch(); if (den) this.counted(den > 0 ? 'job:made' : 'job:spent', Math.abs(den));
    this.tellPurse(l, what ? { den, xp, what } : undefined);
    const level = townLevel(u); if (level === was) return;
    for (const o of this.locals.values()) if (o.purse === u) { o.p.level = level; this.changed(o); }
    // The whole town hears of the first ten and of every chapter, the rest is for whoever is close
    if (l.conn) { const m: ServerMsg = { t: 'note', text: `${l.p.name} стигна до ниво ${level}: ${titleOf(level)}` }; if (level <= 10 || level % 10 === 0) this.toAll(m); else this.toNear(l.p, m); }
  }
  /** One more of this for the three things of the day. */
  private did(l: Local, what: Did, n = 1) {
    const u = l.purse, d = dayOf(this.now()), i = todays(d).findIndex((k) => k.id === what); if (!u || i < 0) return;
    if (u.day?.d !== d) u.day = { d, n: [0, 0, 0] };
    const list = todays(d), k = list[i], was = u.day.n[i]; if (was >= k.n) return;
    const now = (u.day.n[i] = Math.min(k.n, Math.round((was + n) * 100) / 100)), step = k.step ?? 1; this.purses.touch();
    if (Math.floor(now / step) !== Math.floor(was / step)) this.tellTasks(l);
    if (now < k.n) return;
    this.pay(l, k.den, k.xp, `Задача: ${k.text}`);
    if (list.every((o, j) => u.day!.n[j] >= o.n)) { this.pay(l, ALL.den, ALL.xp, 'Сите задачи за денес'); if (l.conn) this.tell(l.conn, { t: 'note', text: 'Браво! Ги заврши сите три задачи за денес.' }); }
  }
  private tellTasks(l: Local) { const d = dayOf(this.now()), u = l.purse; if (u) for (const o of this.locals.values()) if (o.conn && o.purse === u) this.tell(o.conn, { t: 'tasks', d, n: u.day?.d === d ? u.day.n.map(Math.floor) : [0, 0, 0] }); }
  /** A race is over. */
  private lap(id: string, race: number, ms: number) {
    const l = this.locals.get(id), u = l?.purse; if (!l || !u) return false;
    if (this.chest.lap(race, ms, l.p.name)) { this.toAll({ t: 'town', town: this.chest.read() }); this.toAll({ t: 'note', text: `Рекорд на градот! ${RACES[race].name}: ${l.p.name}, ${clockOf(ms)}` }); }
    const was = u.laps?.[race] ?? 0; if (was && was <= ms) return false;
    const laps = RACES.map((_, i) => u.laps?.[i] ?? 0); laps[race] = ms; u.laps = laps; this.purses.touch(); return true;
  }

  /* ---------- cars that belong to somebody ---------- */
  /** A car of the town that is somebody's own for as long as they are here: it looks and drives like the one they bought. */
  private owned = new Map<number, string>();
  private paint(car: number, color: number, whose: string | null, local = true) {
    if (this.cars[car].color !== color || this.owned.get(car) !== (whose ?? undefined)) this.wrecks.renew(car); // another car stands there now
    if (whose) this.owned.set(car, whose); else this.owned.delete(car);
    this.cars[car].color = color; this.toAll({ t: 'paint', c: [[car, color, whose]] }); if (local) this.emit({ k: 'paint', c: car, color, whose });
  }
  /** Their car, or their moped, if it is in town. */
  private carOf(id: string, moped = false) { return [...this.owned].find(([c, who]) => who === id && isMoped(this.cars[c].color) === moped)?.[0]; }
  private buys(l: Local, n: number) {
    const u = l.purse, p = l.p, c = Number.isInteger(n) ? SHOWN[n] : undefined; if (!u || !c || p.table !== null || p.car != null || l.chatTokens < 1 || Math.hypot(c.x - p.x, c.y - p.y) > LOT_REACH + 1) return;
    l.chatTokens--; const moped = isMoped(c.color), old = moped ? u.moped : u.car, price = Math.max(0, costOf(c.color) - tradeIn(old)), say = (text: string) => { if (l.conn) this.tell(l.conn, { t: 'note', text }); };
    if (moped && townLevel(u) < MOPED_LEVEL) return say(`Мопед се купува од ниво ${MOPED_LEVEL}. Уште малку работа!`);
    if (old === c.color) return say(moped ? 'Токму таков веќе имаш.' : 'Токму таква веќе имаш.');
    if (u.coins < price) return say(`Ти требаат ${price} ден, а имаш ${u.coins}.`);
    const had = this.carOf(p.id, moped); if (had !== undefined && this.players().some((q) => q.car === had)) return say(moped ? 'Некој седи на твојот мопед.' : 'Некој седи во твојата кола.');
    if (moped) u.moped = c.color; else u.car = c.color; this.pay(l, -price, moped ? 15 : 40, nameOf(c.color)); if (had !== undefined) this.giveBack(had);
    if (moped) return say(this.brings(l, true) ? 'Честито! Твојот мопед те чека на патот. Кацигата е подарок од куќата.' : 'Честито! Викни го мопедот од телефонот, кога ќе бидеш до пат.');
    say(this.brings(l) ? `Честито! Твојата ${nameOf(c.color)} те чека на патот.` : `Честито! Викни ја твојата ${nameOf(c.color)} од телефонот, кога ќе бидеш до пат.`);
  }
  private called(l: Local, moped = false) {
    const u = l.purse, p = l.p, t = this.now(), say = (text: string) => { if (l.conn) this.tell(l.conn, { t: 'note', text }); }; const color = moped ? u?.moped : u?.car; if (!u || color === undefined || l.chatTokens < 1) return;
    l.chatTokens--; if (p.car != null || this.jobs.holds(p.id)) return say('Не сега.');
    if (t - (l.calledAt ?? -Infinity) < 15_000) return say('Почекај малку, штотуку ти го донесоа возилото.');
    const had = this.carOf(p.id, moped); if (had !== undefined && this.players().some((q) => q.car === had)) return say(moped ? 'Некој седи на твојот мопед.' : 'Некој седи во твојата кола.');
    if (!this.brings(l, moped)) return say('Тука нема место на патот. Приближи се до некоја улица.');
    l.calledAt = t; say(moped ? 'Твојот мопед те чека на патот.' : `Твојата ${nameOf(color)} те чека на патот.`);
  }
  /** Puts it on the street close by. False when there is no room. */
  private brings(l: Local, moped = false, spot = this.kerb(l.p)) {
    if (!spot) return false;
    let car = this.carOf(l.p.id, moped);
    if (car === undefined) {
      car = this.spare();
      if (car === undefined) return false;
    }
    this.left.delete(car); this.paint(car, moped ? l.purse!.moped! : l.purse!.car!, l.p.id);
    const c = this.cars[car]; Object.assign(c, { ...spot, v: 0, at: Math.max(this.now(), c.at + 1) }); this.carMoved(c, true); return true;
  }
  /** An ordinary car that stands where it always does, as far as possible from everybody, so nobody sees it go. */
  private spare() {
    const all_ = this.players(), town = parkedCars(), far = (c: Car) => Math.min(...all_.map((q) => Math.hypot(q.x - c.x, q.y - c.y)));
    return this.cars.filter((c) => town[c.id] && lookOf(town[c.id].color) && ![TAXI, STICKERS, COUPE].includes(town[c.id].color) && !this.owned.has(c.id) && !this.left.has(c.id) && Math.hypot(c.x - town[c.id].x, c.y - town[c.id].y) < 0.5 && !all_.some((q) => q.car === c.id)).sort((a, b) => far(b) - far(a))[0]?.id;
  }
  /** Room for a car on a street close by, along the way the street goes, and rather not in the way of the traffic. */
  private kerb(p: { x: number; y: number }) {
    const road = (x: number, y: number) => x > 0 && y > 0 && x < W && y < H && world.tiles[idx(Math.floor(x), Math.floor(y))] === T.Road, spots: { x: number; y: number; a: number; cost: number }[] = [];
    for (let j = -32; j <= 32; j += 2) for (let i = -32; i <= 32; i += 2) {
      const x = Math.floor(p.x) + i + 0.5, y = Math.floor(p.y) + j + 0.5, d = Math.hypot(x - p.x, y - p.y); if (d < 3.5 || d > 32 || !road(x, y)) continue;
      let a = 0, run = 0; for (let k = 0; k < 12; k++) { const q = (k * Math.PI) / 12, s = Math.sin(q), c = -Math.cos(q); let n = 0; for (const w of [1, -1]) for (let m = 1; m <= 10 && road(x + s * m * w, y + c * m * w); m++) n++; if (n > run) { run = n; a = q; } }
      if (run >= 9) spots.push({ x, y, a, cost: d + (inTheWay(x, y) ? 14 : 0) });
    }
    return spots.sort((a, b) => a.cost - b.cost).slice(0, 80).map(({ x, y, a }) => ({ x, y, a })).find(({ x, y, a }) => outline(x, y, a, 0.25).every(([u, v]) => !blocked(world, u, v)) && this.cars.every((c) => Math.hypot(c.x - x, c.y - y) > (isMoped(c.color) ? 3.4 : 5)));
  }
  /** The town has it back, as it was. */
  private giveBack(car: number) { if (!this.tow(car) && isMoped(this.cars[car].color)) { this.owned.set(car, ''); return; } /* a car would not fit where a moped stands: strays() tries again */ this.paint(car, townCars()[car].color, null); }
  /** Whose owner has left goes home, once nobody sits in it. */
  private strays() { for (const [car, who] of [...this.owned]) if (!this.locals.has(who) && !this.remotes.has(who) && !this.players().some((q) => q.car === car)) this.giveBack(car); }
  private pictures = new WeakMap<object, WeakMap<object, number>>();
  /** The photographer is paid for people they have not had in front of the camera for a while. */
  private pictured(l: Local, who: string[]) {
    if (!l.purse) return; let seen = this.pictures.get(l.purse), n = 0; if (!seen) this.pictures.set(l.purse, (seen = new WeakMap()));
    for (const id of who) { const u = this.locals.get(id)?.purse; if (!u || u === l.purse || this.now() - (seen.get(u) ?? -Infinity) < SHOT.again) continue; seen.set(u, this.now()); n++; }
    if (n) this.pay(l, n * SHOT.den, n * SHOT.xp, n > 1 ? `Слика со ${n} луѓе` : 'Добра слика');
  }
  /** Whatever the town gets, for everybody to see. Also for whoever writes other fines. */
  earn(den: number, what: Income) {
    if (den <= 0) return;
    if (this.chest.add(den, what)) this.toAll({ t: 'note', text: 'Касата на градот е полна: десет минути градот ги плаќа пијалаците на сите!' });
    this.toAll({ t: 'town', town: this.chest.read() });
  }
  /** Something to pay later, see law.ts. */
  bill(l: Local, den: number, what: string) { this.law.bill(l.p.id, den, what); }
  /** Something hurts, or does good (less than 0). */
  private hurt(l: Local, n: number, why?: string): boolean {
    const u = l.purse, t = this.now(), full = this.full(l); if (!u || !n) return false;
    const was = Math.min(full, u.hp ?? full), held = this.jobs.holds(l.p.id) || this.law.holds(l.p.id) === 'prison', hp = Math.max(held ? 1 : 0, Math.min(full, was - n)); if (n > 0) l.hurtAt = t; if (n > 0 && why && l.p.car == null) this.jobs.jolted(l.p.id); if (hp === was) return false;
    if (hp < full) u.hp = hp; else delete u.hp; this.purses.touch();
    if (hp > 0) { this.tellHealth(l, n > 0 ? why : undefined); return false; }
    // Nothing left: they wake up at Prolet, a little poorer
    u.hp = Math.round(full * AWAKE); l.faintAt = t; const p = l.p, den = Math.min(DOCTOR, u.coins);
    if (this.jobs.doing.has(p.id)) this.jobs.stop(p.id); if (p.car != null) this.alight(p); this.stand(p);
    this.place(p, SPAWN.x, SPAWN.y, 0); Object.assign(p, { moving: false, leash: false, hand: 0 }); l.hitAt = t; this.changed(l);
    if (l.conn) { this.tell(l.conn, { t: 'faint', x: p.x, y: p.y }); this.tellHealth(l); }
    if (den) { this.pay(l, -den, 0, 'Доктор'); this.earn(den, 'doctor'); }
    return true;
  }
  /** One strikes at whoever stands closest. People at a table, in a car or in the cell are left alone. */
  private strikes(l: Local) {
    const p = l.p, t = this.now(), free = (q: Player) => q.table === null && q.car == null && !this.jobs.holds(q.id) && this.law.holds(q.id) !== 'prison';
    if (!free(p) || t - (l.struckAt ?? -Infinity) < FIST.pause || t - (l.faintAt ?? -Infinity) < 3000) return;
    const row = t - (l.struckAt ?? -Infinity) < FIST.row ? (l.row ?? 0) + 1 : 1; l.struckAt = t;
    const far = (o: Local) => Math.hypot(o.p.x - p.x, o.p.y - p.y), o = [...this.locals.values()].filter((o) => o !== l && o.conn && o.purse && o.purse !== l.purse && free(o.p) && far(o) <= FIST.reach + 0.3).sort((a, b) => far(a) - far(b))[0]; if (!o) { l.row = 0; return; }
    if (t - (o.faintAt ?? -Infinity) < FIST.mercy) { l.row = 0; if (l.conn) this.tell(l.conn, { t: 'note', text: `${o.p.name} штотуку доаѓа од доктор. Остави на мира.` }); return; }
    const missed = t - (o.leapt ?? -Infinity) < FIST.dodge, strong = !missed && row % 3 === 0, n = missed ? 0 : blow(levelOf(l.purse?.xp ?? 0), this.dice(), strong), d = far(o) || 1, push = missed ? 0 : strong ? 4.5 : 2.2; l.row = missed ? 0 : row;
    this.law.fought(p.id); this.toNear(p, { t: 'punch', id: p.id, to: o.p.id, n, strong, dx: round(((o.p.x - p.x) / d) * push), dy: round(((o.p.y - p.y) / d) * push) });
    if (!n || !this.hurt(o, n, `${p.name} те удри!`)) return;
    // Knocked out. Beating the same one again and again makes nobody famous
    this.toAll({ t: 'note', text: `${p.name} нокаутира: ${o.p.name}` }); const k = o.p.id; if (t - (l.beat?.[k] ?? -Infinity) < FIST.again) return; (l.beat ??= {})[k] = t; this.pay(l, 0, FIST.xp, 'Победа во тепачка');
  }
  /** Everybody on foot whom a car just hit. */
  private runsOver() {
    const t = this.now(), fast = this.cars.filter((c) => Math.abs(c.v) >= 3); if (!fast.length) return;
    for (const l of [...this.locals.values()]) {
      const p = l.p; if (p.car != null || p.table !== null || t - (l.hitAt ?? -Infinity) < 3000) continue;
      const c = fast.find((c) => Math.abs(c.x - p.x) < 3 && Math.abs(c.y - p.y) < 3 && inCar(c, p.x, p.y, 0.2)); if (!c) continue;
      l.hitAt = t;
      // A knockout already moves the player to safety. Don't stagger at the respawn point.
      if (this.hurt(l, isMoped(c.color) ? Math.round(runOver(Math.abs(c.v)) / 2) : runOver(Math.abs(c.v)), isMoped(c.color) ? 'Те удри мопед!' : 'Те удри кола!')) continue;
      this.toNear(p, { t: 'carHit', id: p.id, vx: round(Math.sin(c.a) * c.v), vy: round(-Math.cos(c.a) * c.v) });
    }
  }
  /** Cars that rolled on without a driver: where they ended, somebody may have to pay for it. */
  private rolledOut() {
    for (const e of this.traffic.ends.splice(0)) {
      const l = this.locals.get(e.by);
      if (e.v > 1.5) {
        const vx = e.vx * 0.6, vy = e.vy * 0.6; if (e.o && e.o.id !== CHASER && !this.players().some((q) => q.car === e.o!.id)) this.traffic.hit(e.o, vx, vy, 0);
        if (e.o) this.shaken(e.o.id, e.v * 0.6);
        { const f = { x: Math.sin(e.car.a), y: -Math.cos(e.car.a) }; this.wrecks.hit(e.car.id, e.v, -f.x, -f.y, e.car.a); if (e.o) this.wrecks.hit(e.o.id, e.v * 0.8, e.vx, e.vy, e.o.a); }
        this.toNear(e.car, { t: 'crash', id: e.by, x: e.car.x, y: e.car.y, v: round(e.v), ...(e.o && { o: e.o.id }), vx: round(vx), vy: round(vy) });
        const den = Math.min(damage(e.v), l?.purse?.coins ?? 0); if (l && den > 0) { this.pay(l, -den, 0, 'Штета од судирот'); this.earn(den, 'repairs'); }
      }
      if (l && l.p.car == null && !l.duty) this.parked(l, e.car.id);
    }
  }
  /** Everybody in this car feels the blow. */
  private shaken(car: number, v: number) {
    const moped = isMoped(this.cars[car].color), off = moped && falls(v);
    // A small bump on a moped never knocks anybody out
    for (const l of [...this.locals.values()]) if (l.p.car === car) this.hurt(l, moped && !off ? Math.min(crashHurts(v), Math.max(0, (l.purse?.hp ?? this.full(l)) - 1)) : crashHurts(v), off ? 'Падна од мопедот!' : 'Тоа заболе!');
    if (off) this.thrown(car);
  }
  private toNear(at: { x: number; y: number }, m: ServerMsg, except?: Local) { const text = JSON.stringify(m); for (const q of this.locals.values()) if (q.conn && q !== except && Math.hypot(q.p.x - at.x, q.p.y - at.y) < 70) all(q.conn, text); }
  /** Something to eat or to drink, or the toilet. */
  private feels(l: Local, by: Needs) { if (!l.purse) return; l.purse.needs = plus(cleanNeeds(l.purse.needs), by); this.purses.touch(); this.tellNeeds(l); }
  private tellNeeds(l: Local, anyway = false) {
    const n = cleanNeeds(l.purse?.needs).map(Math.ceil) as Needs, sip = l.cup !== undefined, key = `${n.join()}${sip ? '+' : ''}`; if (!l.conn || !l.purse || (key === l.needs && !anyway)) return;
    l.needs = key; this.tell(l.conn, { t: 'needs', n, ...(sip && { sip: true as const }) });
  }
  private asksAt = 0;
  /** Everybody here gets a little hungrier. Whoever is in town twice only does so once. */
  private asks() {
    const t = this.now(), ms = t - this.asksAt; if (ms < 1000) return; this.asksAt = t; if (ms > 10_000) return; // the first time
    const done = new Set<Kept>();
    for (const l of [...this.locals.values()]) {
      const u = l.purse, p = l.p; if (!u || !l.conn || this.law.holds(p.id) === 'prison') continue; // there one is fed
      if (!done.has(u)) { done.add(u); u.needs = later(cleanNeeds(u.needs), ms, p.table !== null || p.car != null); this.purses.touch(); }
      const n = u.needs!, full = this.full(l);
      if ((n[EAT] <= 0 || n[SIP] <= 0) && t - (l.starvedAt ??= t) >= STARVES.every) { l.starvedAt = t; if ((u.hp ?? full) > full * STARVES.floor) this.hurt(l, STARVES.n); }
      if (n[WC] > 0) l.urgent = undefined;
      else if (t - (l.urgent ??= t) >= TOO_LATE) {
        l.urgent = undefined; u.needs = plus(n, [0, 0, 70, 0]); const den = Math.min(LAUNDRY, u.coins); if (den) this.pay(l, -den, 0, 'Перење');
        this.toNear(p, { t: 'note', text: `${p.name} не стигна до тоалет…` });
      }
      this.tellNeeds(l);
    }
  }
  /** Time heals, a chair faster than the street, and nobody who is starving. */
  private heals() {
    const t = this.now();
    for (const l of [...this.locals.values()]) if (l.conn && l.purse?.hp !== undefined && !(l.purse.needs && (l.purse.needs[EAT] <= 0 || l.purse.needs[SIP] <= 0)) && t - (l.hurtAt ?? -Infinity) >= QUIET && t - (l.betterAt ?? -Infinity) >= (l.p.table !== null || l.p.train ? 1000 : SLOWLY)) { l.betterAt = t; this.hurt(l, -1); }
  }
  /** Moves the cars that nobody sits in; several times a second while somebody is in town. */
  drive() {
    this.fishing.step(); this.oros.step(); this.gym.step(); this.newyear.step(); this.tabla.step(); this.football.step(); this.koleda.step(); this.ajvar.step(); this.stage.step(); this.ponikva.step(); this.online.step(); this.kitchen.step(); this.shifts.step(); this.orders.step(); this.events.step(); this.trades.step(); this.street.step(); this.duty.step(); this.weddings.step(); this.agenda.step();
    const t = this.now(), dt = Math.min(0.3, (t - this.droveAt) / 1000); this.droveAt = t;
    if (dt <= 0 || !this.locals.size || [...this.peers.keys()].some((k) => k < this.instance)) return;
    const all_ = this.players(), moved = this.traffic.step(dt, new Set(all_.flatMap((p) => (p.car == null ? [] : [p.car]))), [...all_.filter((p) => p.car == null && p.table === null), ...this.duty.courier.feet], all_.some((p) => p.siren) ? this.cars[PATROL.id] : this.patrol.after ? this.cars[CHASER] : undefined);
    for (const c of moved) { c.at = Math.max(t, c.at + 1); const s = step({ ...c, x: round(c.x), y: round(c.y), a: Math.round(c.a * 1000) / 1000, v: round(c.v) }); this.carSteps.set(c.id, s); if (this.peers.size) this.myCars.set(c.id, s); }
    if (this.patrol.step(dt)) { const c = this.cars[CHASER]; c.at = Math.max(t, c.at + 1); const s = step({ ...c, x: round(c.x), y: round(c.y), a: Math.round(c.a * 1000) / 1000, v: round(c.v) }); this.carSteps.set(CHASER, s); if (this.peers.size) this.myCars.set(CHASER, s); moved.push(c); }
    if (moved.length) this.soon();
    this.runsOver(); this.rolledOut();
  }
  /** A driver ran into something. */
  private crashed(l: Local, m: { v: unknown; o?: unknown }) {
    const p = l.p, c = p.car == null || p.carSeat !== 0 ? undefined : this.cars[p.car], t = this.now();
    if (!c || typeof m.v !== 'number' || !Number.isFinite(m.v) || t - (l.crashAt ?? -Infinity) < 450) return;
    const v = Math.min(engineOf(c.color).top, Math.abs(m.v)); if (v < 1.5) return;
    l.crashAt = t;
    const o = Number.isInteger(m.o) ? this.cars[m.o as number] : undefined, near = o && o !== c && Math.hypot(o.x - c.x, o.y - c.y) < 7 ? o : undefined; this.jobs.crashed(c, v, near);
    { const o = near && this.players().find((q) => q.car === near.id && q.carSeat === 0), theirs = !!o && Math.abs(near.v) > v; if (o && c.id !== PATROL.id && !theirs) this.street.crashed(o.id, p.id); this.street.crashed(p.id, theirs && near.id !== PATROL.id ? o.id : undefined); }
    let vx = 0, vy = 0;
    if (near) {
      // Pushed the way the blow went, and it turns when it was not hit in the middle
      const dir = Math.sign(m.v), fx = Math.sin(c.a) * dir, fy = -Math.cos(c.a) * dir, dx = near.x - c.x, dy = near.y - c.y, off = fx * dy - fy * dx, d = Math.hypot(dx, dy) || 1;
      vx = (fx * 0.7 + (dx / d) * 0.3) * v * 0.6; vy = (fy * 0.7 + (dy / d) * 0.3) * v * 0.6;
      if (near.id !== CHASER && !this.players().some((q) => q.car === near.id)) this.traffic.hit(near, vx, vy, Math.max(-1.6, Math.min(1.6, off * 0.12 * v)));
    }
    this.toNear(c, { t: 'crash', id: p.id, x: c.x, y: c.y, v: round(v), ...(near && { o: near.id }), vx: round(vx), vy: round(vy) }, l);
    const den = Math.min(damage(v), l.purse?.coins ?? 0);
    if (den > 0 && t - (l.costAt ?? -Infinity) > 8000) { l.costAt = t; this.pay(l, -den, 0, 'Штета од судирот'); this.earn(den, 'repairs'); }
    this.shaken(c.id, v); if (near) this.shaken(near.id, v * 0.6);
    { const dir = Math.sign(m.v); this.wrecks.hit(c.id, v, -Math.sin(c.a) * dir, Math.cos(c.a) * dir, c.a); if (near) this.wrecks.hit(near.id, v * 0.8, vx, vy, near.a); this.tellWear(); }
  }
  /** The driver got out: is it a place that costs something, or in everybody's way? */
  private parked(l: Local, car: number) {
    // A moped takes nobody's bay, so it never pays; it is only towed when it stands in the lane
    const c = this.cars[car], moped = isMoped(c.color), place = moped ? null : zoneAt(c.x, c.y), t = this.now(), den = this.council.parking; if ((l.drove ?? 0) < 8) return;
    if (!place && !inTheWay(c.x, c.y)) return;
    if (place && !den) { if (l.conn) this.tell(l.conn, { t: 'note', text: 'Денес паркингот е бесплатен за сите.' }); return; }
    this.left.set(car, { id: l.p.id, place, den, until: 0, look: t + 60_000 + this.dice() * 90_000 });
    if (l.conn) this.tell(l.conn, place ? { t: 'parked', place, den } : { t: 'note', text: moped ? 'Мопедот им пречи на сите. Ако остане таму, ќе го однесе пајакот.' : 'Колата им пречи на сите. Ако остане таму, ќе ја однесе пајакот.' });
  }
  private wardens() {
    const t = this.now();
    for (const [car, k] of this.left) {
      const l = this.locals.get(k.id); if (!l) { if (k.place) this.left.delete(car); else if (t >= k.look) this.tow(car); continue; } // nobody gets a bill while away
      if (t < Math.max(k.look, k.until && k.until + 30_000)) continue;
      if (k.place) { this.left.delete(car); this.bill(l, PARKING.ticket, `Казна за паркинг, ${k.place}`); } else { const moped = isMoped(this.cars[car].color); if (this.tow(car)) this.bill(l, PARKING.tow, moped ? 'Пајакот ти го однесе мопедот' : 'Пајакот ти ја однесе колата'); }
    }
  }
  /** Back to where it always stands, once that is free. */
  private tow(car: number) {
    const all = parkedCars(), home = all[car], c = this.cars[car], at = (o: Car, q?: Car) => !!q && Math.hypot(o.x - q.x, o.y - q.y) < 0.5; this.left.delete(car);
    if (isTraffic(car)) return !this.players().some((p) => p.car === car) && this.traffic.giveBack(car, this.players());
    if (!home || this.players().some((p) => p.car === car) || this.cars.some((o) => o !== c && !at(o, all[o.id]) /* its neighbour in the next bay */ && Math.hypot(o.x - home.x, o.y - home.y) < 4.5)) return false;
    Object.assign(c, { x: home.x, y: home.y, a: home.a, v: 0, at: Math.max(this.now(), c.at + 1) }); this.carMoved(c, true); return true;
  }
  private gives(l: Local, m: { to: unknown; den: unknown }) {
    const u = l.purse, den = m.den as number, t = this.now(); if (!u || !GIFTS.includes(den) || u.coins < den || l.chatTokens < 1) return;
    if (m.to === 'town') { l.chatTokens--; this.pay(l, -den, Math.round(den / 10), 'За градот'); this.standing.gave(l.p.id, den); this.power.gave(l.p.id, den); return this.earn(den, 'gifts'); }
    const i = m.to as number, a = Number.isInteger(i) ? ASKERS[i] : undefined; if (!a || Math.hypot(a.x - l.p.x, a.y - l.p.y) > ASK_REACH + 1) return;
    l.chatTokens--;
    const first = t - (l.helped?.[i] ?? -Infinity) > HELPED; (l.helped ??= {})[i] = t;
    this.pay(l, -den, first ? 4 + den / 5 : 0, `За ${a.name}`); this.did(l, 'give'); this.standing.gave(l.p.id, den);
    if (l.conn) this.tell(l.conn, { t: 'thanks', to: i, line: Math.floor(this.dice() * a.thanks.length) });
    if (first && this.dice() < 0.15) { this.pay(l, den * 2, 0, 'Некој те виде и ти враќа двојно'); }
  }
  private settles(l: Local, what: unknown) {
    const u = l.purse; if (!u) return;
    if (what === 'parking') {
      const k = [...this.left].find(([, k]) => k.id === l.p.id && k.place && !k.until)?.[1]; if (!k) return;
      if (u.coins < k.den) { if (l.conn) this.tell(l.conn, { t: 'note', text: 'Немаш доволно за паркинг.' }); return; }
      k.until = this.now() + PARKING.lasts; this.pay(l, -k.den, 0, 'Паркинг, десет минути'); return this.earn(k.den, 'parking');
    }
    if (what === 'bills') this.law.payAll(l.p.id);
  }

  /** A drink costs something, but nobody stays thirsty. */
  private charge(l: Local, drink: number) {
    const u = l.purse, t = this.now(); if (!u || drink < 0) return;
    if (l.paid && t - l.paid.at < 20_000) { if (l.paid.drink === drink) return; u.coins += l.paid.den; this.firms.sold(-l.paid.den); u.drinks[l.paid.drink] = Math.max(0, u.drinks[l.paid.drink] - 1); } // changed their mind
    const usual = usualOf(u.drinks), price = priceOf(drink, u.xp, usual), free = u.coins < price || this.chest.treating;
    l.paid = { den: free ? 0 : price, at: t, drink }; this.firms.sold(l.paid.den); u.drinks[drink]++;
    this.pay(l, free ? 0 : -price, 0, free ? (this.chest.treating ? 'Плаќа градот' : 'Куќата части') : price < PRICES[drink] ? 'Како и секогаш' : DRINKS[drink]);
  }

  /** Tells whoever counts what happens in town: only sums, never who. */
  counted: (what: Counted, n: number) => void = () => {};
  drank: (drink: number) => void = () => {};

  /** Everybody who sleeps is there again after a start. */
  settle(accounts: Accounts) {
    this.accounts = accounts;
    { const taken = new Set<string>(); for (const a of [...accounts.list()].sort((p, q) => p.made - q.made)) if (a.name) { const name = freeName(a.name, taken, MAX_NAME); if (name !== a.name) { a.name = name; accounts.touch(); } taken.add(nameKey(name)); } } // from before names had to be different
    for (const a of accounts.list()) if (a.place?.map === MAP && this.now() - a.place.at < SLEEPS) {
      const { x, y, dir, table, seat, drink, wear, at } = a.place, chair = table === null || seat === null || (seat >= AWAY && !this.chairs.back(table, seat, x, y)) ? undefined : this.chairs.seat(table, seat); if (table !== null && !chair) continue;
      if (table !== null && [...this.sleepers.values()].some((q) => q.table === table && q.seat === seat)) continue;
      const id = bodyOf(a), p: Player = { id, name: a.name || 'Гостин', look: lookFor(a.name, a.look), x, y, dir: dir as Dir, moving: false, table, seat, mic: false, drink, wear, level: townLevel(this.purses.ofAccount(a.id)), verified: true, asleep: at, since: at };
      this.sleepers.set(id, p);
    }
    this.fewer();
  }
  /** Where somebody with an account is, to go on from there. */
  private keepPlace(l: Local) {
    if (!l.acc) return; const out = this.homes.outside(l.p), p = out ? { ...l.p, ...out, table: null, seat: null } : l.p;
    l.acc.place = { map: MAP, at: this.now(), x: p.x, y: p.y, dir: p.dir, table: p.table, seat: p.seat, drink: p.table === null ? null : p.drink, wear: p.wear ?? 0 }; this.accounts.touch();
  }
  /** Before the server stops: whoever does not come back sleeps where they were. */
  rest() { for (const l of this.locals.values()) this.keepPlace(l); }
  private sleep(l: Local) {
    const p = l.p, t = this.now(); if (!l.acc) return false;
    if (p.table === null && inTheWay(p.x, p.y)) aside: for (let r = 1; r < 14; r++) for (let i = 0; i < 16; i++) { const x = round(p.x + Math.cos(i * 0.3927) * r), y = round(p.y + Math.sin(i * 0.3927) * r); if (x > 0 && y > 0 && x < W && y < H && !inTheWay(x, y) && !blocked(world, x, y)) { p.x = x; p.y = y; break aside; } } // not on the road
    this.keepPlace(l); this.accounts.save();
    const s: Player = { id: p.id, name: p.name, look: p.look, x: p.x, y: p.y, dir: p.dir, moving: false, table: p.table, seat: p.seat, mic: false, drink: p.table === null ? null : p.drink, wear: p.wear, level: p.level, verified: true, asleep: t, since: p.since };
    this.sleepers.set(p.id, s); this.toAll({ t: 'player', p: s }); this.fewer(); return true;
  }
  /** Out of sight, for a chair or after some days. Their place is still known. */
  private goHome(id: string) { if (this.sleepers.delete(id)) this.toAll({ t: 'left', id }); }
  private fewer() { if (this.sleepers.size > IN_SIGHT) for (const p of [...this.sleepers.values()].sort((a, b) => a.asleep! - b.asleep!).slice(0, this.sleepers.size - IN_SIGHT)) this.goHome(p.id); }
  /** A chair for somebody who is awake, even when all of them are slept on. */
  private wakeSeat(table: number, p: Player) {
    const seat = this.freeSeat(table, p); if (seat >= 0) return seat;
    const s = [...this.sleepers.values()].filter((q) => q.table === table).sort((a, b) => a.asleep! - b.asleep!)[0]; if (!s) return -1;
    this.goHome(s.id); return this.freeSeat(table, p);
  }

  get size() { return this.locals.size; }
  get connected() { return this.byConn.size; }
  players() { return [...[...this.locals.values()].map((l) => l.p), ...[...this.remotes.values()].map((r) => r.p)]; }

  /* ---------- sockets ---------- */

  message(conn: Conn, raw: string) {
    let m: unknown;
    try { m = JSON.parse(raw); } catch { return; }
    if (!isObj(m)) return;
    const id = this.byConn.get(conn);
    if (!id) { if (m.t === 'hello') this.hello(conn, m); return; }
    const l = this.locals.get(id);
    if (!l || l.conn !== conn) return;

    const t = this.now(), dt = Math.max(0, t - l.at) / 1000;
    l.at = t;
    l.tokens = Math.min(120, l.tokens + dt * 40);
    l.chatTokens = Math.min(5, l.chatTokens + dt);
    if (l.tokens < 1) return;
    l.tokens--;

    const p = l.p, held = this.jobs.holds(id); l.didAt = t;
    if (held === 'cell' && (m.t === 'sit' || m.t === 'chair' || m.t === 'board' || m.t === 'leash' || m.t === 'taxi')) return;
    if (this.law.stops(id, m) || this.homes.stops(id, m)) return;
    switch (m.t) {
      case 'move': {
        if (p.table !== null || p.car != null || !Number.isFinite(m.x) || !Number.isFinite(m.y) || (held === 'cell' && !inJail(Number(m.x), Number(m.y)))) return;
        if (up(Number(m.x)) !== up(p.x)) return; // sent just before the trip
        const [x, y] = [p.x, p.y];
        this.place(p, m.x, m.y, m.d); if (p.sled === 2) this.ponikva.moved(p);
        p.moving = m.m === true;
        { const d = Math.hypot(p.x - x, p.y - y); if (d < 3 && (p.sled ?? 0) < 2) { this.counted('walked', d); this.did(l, 'walk', d); } }
        this.stepped(p, true);
        return this.jobs.moved(p);
      }
      case 'sit': {
        const table = world.tables[m.table];
        if (!Number.isInteger(m.table) || !table || p.table !== null || p.car != null) return;
        const seat = this.wakeSeat(m.table, p);
        if (seat < 0) return this.tell(conn, { t: 'full', what: 'table' });
        this.seat(p, m.table, seat);
        p.mic = m.mic === true;
        p.drink = null;
        p.laptop = false;
        return this.changed(l);
      }
      case 'chair': if (m.take !== undefined) { if (this.chairs.take(p, m.take)) this.changed(l); } else this.chairs.put(p, m.put); return;
      case 'stand':
        if (p.table === null) return;
        if (l.v < 3) p.mic = false; // those pages switch it off by themselves
        this.stand(p);
        return this.changed(l);
      case 'order': {
        const drink = cleanDrink(m.drink);
        if (p.table === null || drink === null) return;
        p.drink = drink;
        this.charge(l, drink); this.ordered(l, drink); if (!world.tables[p.table].cafe) this.orders.thirst(id, drink);
        return this.changed(l);
      }
      case 'meal': {
        const food = cleanFood(m.food), u = l.purse;
        if (food === null || !u || p.table === null || world.tables[p.table].cafe || l.chatTokens < 1) return;
        l.chatTokens--; const no = (text: string) => this.tell(conn, { t: 'note', text });
        if (p.food != null) return no('Прво изеди го тоа што е во чинијата.');
        if (u.coins < FOOD_PRICES[food]) return no(`${FOODS[food]} чини ${FOOD_PRICES[food]} ден. Немаш толку.`);
        p.food = food; p.laptop = false; l.fedAt = this.now(); if (isOwner(p)) p.bank = false;
        this.pay(l, -FOOD_PRICES[food], 0, FOODS[food]); l.dish = { food, n: 0, by: [...MEALS[food]] }; this.did(l, 'meal'); this.kitchen.offer(id, p.name, food);
        return this.changed(l);
      }
      case 'swallow': return this.swallow(l, m.what);
      case 'wc': {
        if (!l.purse || p.table !== null || p.car != null || held || !toiletAt(p.x - OX, p.y - OY, 0.6) || t - (l.wcAt ?? -Infinity) < 3000) return;
        l.wcAt = t; return this.feels(l, [0, 0, 100, 0]);
      }
      case 'mic':
        if (m.on === true && p.gag) { this.hint(l); return this.changed(l); }
        p.mic = m.on === true;
        return this.changed(l);
      case 'reach': {
        const near = m.near === true;
        if (near === !!p.near || l.chatTokens < 1) return;
        l.chatTokens--;
        p.near = near;
        return this.changed(l);
      }
      case 'whisper': {
        const on = m.on === true && (p.table !== null || p.car != null);
        if (on === !!p.whisper || (on && l.chatTokens < 1)) return; // always possible to stop
        if (on) l.chatTokens--;
        p.whisper = on;
        return this.changed(l);
      }
      case 'laptop': {
        const on = m.on === true;
        if (p.table === null || on === !!p.laptop || l.chatTokens < 1) return;
        if (on && p.food != null) return this.tell(conn, { t: 'note', text: 'Чинијата ти е на маса. Прво изеди.' });
        l.chatTokens--;
        p.laptop = on;
        if (on && p.hand === GUITAR) p.hand = 0;
        if (!on && isOwner(p)) p.bank = false; // nothing left to charge
        return this.changed(l);
      }
      case 'bank': {
        const on = m.on === true;
        if (on === !!p.bank || l.chatTokens < 1) return;
        if (on && isOwner(p)) {
          if (!p.laptop) return;
          for (const q of this.players()) if (q.bank) this.dropBank(q); // it is his, so he may take it back
        } else if (on && (this.players().some((q) => q.bank) || !this.players().some((q) => isOwner(q) && inReach(p, q, 1)))) return;
        l.chatTokens--;
        p.bank = on;
        return this.changed(l);
      }
      case 'board': {
        const c = this.cars[m.c];
        if (m.c === CHASER) return; // the town's own police sits in it
        if (!Number.isInteger(m.c) || !c || p.table !== null || p.car != null || Math.hypot(c.x - p.x, c.y - p.y) > REACH + (isTraffic(c.id) ? 2.5 : 1.5)) return;
        if (t - (l.fellAt ?? -Infinity) < FALL.down) return;
        const seat = this.freeCarSeat(c.id, p.id);
        if (seat < 0) return this.tell(conn, isMoped(c.color) ? { t: 'note', text: c.color === WORK_MOPED ? 'Задното седиште го зеде кутијата.' : 'На мопедот има место само за двајца.' } : { t: 'full', what: 'car' });
        if (seat === 0 && owing(l.purse?.bills) >= CLAMP) return this.tell(conn, { t: 'note', text: `Имаш ${CLAMP} неплатени сметки. Плати ги на лентата под парите за пак да возиш.` });
        const whose = seat === 0 ? this.owned.get(c.id) : undefined;
        if (whose && whose !== id) return this.tell(conn, { t: 'note', text: `${isMoped(c.color) ? 'Овој мопед' : 'Оваа кола'} е на ${this.players().find((q) => q.id === whose)?.name ?? 'некој друг'}.` });
        if (seat === 0 && c.color === WORK_MOPED) { const no = this.mopeds.refuses(id); if (no) return this.tell(conn, { t: 'note', text: no }); this.mopeds.took(c.id, id); }
        if (seat === 0 && isTraffic(c.id) && !this.traffic.taken(c.id)) {
          if (Math.abs(c.v) > 5) return this.tell(conn, { t: 'note', text: 'Пребрзо се движи. Застани пред неа и ќе сопре.' });
          this.traffic.take(c.id); this.carMoved(c, true); this.jobs.lends(c);
        }
        this.board(p, c, seat);
        if (seat === 0) { l.fresh = true; l.drove = 0; this.left.delete(c.id); }
        this.changed(l);
        return this.jobs.boarded(p);
      }
      case 'alight': {
        if (p.car == null) return;
        if (held === 'car') return this.tell(conn, { t: 'note', text: 'Вратите се заклучени. Уапсен си.' });
        const moped = isMoped(this.cars[p.car]?.color), wheel = p.carSeat === 0 ? p.car : null, job = this.jobs.doing.get(id)?.k, v = this.cars[p.car]?.v ?? 0, rolls = wheel !== null && Math.abs(v) > 0.5;
        this.alight(p, rolls); l.hitAt = this.now(); l.duty = job === 'taxi' || job === 'police' || (wheel !== null && this.cars[wheel].color === WORK_MOPED);
        this.changed(l);
        if (rolls) this.traffic.roll(this.cars[wheel], v, id); else if (wheel !== null && !l.duty) this.parked(l, wheel);
        this.hurt(l, jumpHurts(Math.abs(v)), moped ? 'Скокна од мопед во движење!' : 'Скокна од кола во движење!');
        return this.jobs.alighted(p);
      }
      case 'drive': {
        const c = this.cars[m.c]; if (this.street.held(id)) return;
        if (!c || p.car !== m.c || p.carSeat !== 0 || ![m.x, m.y, m.a, m.v].every(Number.isFinite)) return;
        if (up(m.x) !== up(c.x) || (!up(m.x) && (m.x < 0 || m.y < 0 || m.x > W || m.y > H))) return; // only the road leads up the mountain
        if (!l.fresh && Math.hypot(m.x - c.x, m.y - c.y) > 10) return; // no jumping across town
        if (!l.fresh) { const far = Math.hypot(m.x - c.x, m.y - c.y); this.counted('driven', far); this.did(l, 'drive', far); l.drove = (l.drove ?? 0) + far; if (c.id !== PATROL.id && this.wrecks.drove(c.id, isMoped(c.color) ? far * SIPS_LESS : far, c.v)) this.tell(conn, { t: 'note', text: `Нема бензин! ${isMoped(c.color) ? 'Мопедот' : 'Колата'} едвај се движи. Полека до бензинска.` }); }
        l.fresh = false;
        const v = c.v, before = c.at, { top } = engineOf(c.color);
        Object.assign(c, { x: round(m.x), y: round(m.y), a: Math.round(m.a * 1000) / 1000, v: round(Math.max(-top, Math.min(top, m.v))), at: Math.max(Number.isFinite(m.k) ? (l.clock ??= new Beat()).at(m.k!, this.now()) : this.now(), c.at + 1) });
        this.carMoved(c, true);
        this.jobs.drove(p, c, v, c.at - before); if (c.id !== PATROL.id && !this.weddings.honks(c.id)) this.patrol.drove(id, c); this.street.drove(id, c);
        return;
      }
      case 'crash': return this.crashed(l, { v: m.v, o: m.o });
      case 'give': return this.gives(l, { to: m.to, den: m.den });
      case 'pay': return this.settles(l, m.what);
      case 'leash': {
        const on = m.on === true;
        if (on === !!p.leash || (on && (p.table !== null || p.car != null || this.players().some((q) => q.leash && q.id !== p.id)))) return;
        p.leash = on;
        if (on) p.hand = 0;
        this.changed(l);
        if (on) { if (l.purse) this.jobs.leashed(p); } else if (this.jobs.doing.get(id)?.k === 'dog') this.jobs.stop(id);
        return;
      }
      case 'takeaway': {
        const drink = cleanDrink(m.drink);
        if (p.table !== null || p.car != null || drink === null || drink < 0 || drink >= TO_GO || !(atStation(p.x, p.y, 1.5) || atBar(p.x, p.y, 1)) || l.chatTokens < 1) return;
        l.chatTokens--;
        p.drink = drink;
        p.hand = 0;
        this.charge(l, drink); this.ordered(l, drink);
        return this.changed(l);
      }
      case 'wear': {
        const wear = wears(l.purse, cleanWear(m.wear) & (isPress(p.look) ? ~JACKET : ~0)); // their shirt is always seen
        if (wear === (p.wear ?? 0) || l.chatTokens < 1) return;
        l.chatTokens--;
        p.wear = wear;
        return this.changed(l);
      }
      case 'hand': {
        const hand = cleanHand(m.hand);
        if (hand === (p.hand ?? 0) || handsFull(p, hand) || !holds(l.purse, hand) || l.chatTokens < 1) return;
        l.chatTokens--;
        p.hand = hand;
        if (hand && p.table === null) p.drink = null; // one hand, one thing
        return this.changed(l);
      }
      case 'deed': {
        const what = DEEDS.find((d) => d === m.what), price = what === 'firework' ? 2 : 1;
        if (!what || p.car != null || l.chatTokens < price || (what === 'timer' && !isPress(p.look))) return;
        if (what === 'eat' ? !isFood(p.hand ?? 0) : what === 'gift' && p.hand !== GIFT) return;
        let tx = p.x, ty = p.y;
        if (what === 'firework') {
          if (p.table !== null || indoors(p.x, p.y) || !Number.isFinite(m.dx) || !Number.isFinite(m.dy)) return;
          const far = Math.hypot(m.dx, m.dy), k = far > FLIGHT ? FLIGHT / far : 1;
          tx = round(Math.max(0, Math.min(W, p.x + m.dx * k))); ty = round(Math.max(0, Math.min(H, p.y + m.dy * k)));
        }
        l.chatTokens -= price;
        const uses = what === 'firework' ? 'rocket' : what === 'treat' ? 'treat' : what === 'photo' || what === 'timer' ? undefined : inHand(p.hand);
        if (l.purse?.bag && uses && !take(l.purse, uses)) return this.tell(conn, { t: 'note', text: `Веќе немаш: ${ITEMS[uses].name.toLowerCase()}` });
        if (what === 'firework') this.counted('rockets', 1);
        const who = isPress(p.look) && (what === 'photo' || what === 'timer') ? inPicture(p, Number(m.dx), Number(m.dy), this.players().filter((o) => o.car == null)).map((o) => o.id) : undefined;
        if (what === 'photo' && who) this.pictured(l, who);
        const did = { id, what, x: p.x, y: p.y, tx, ty, ...(who?.length && { who }) };
        this.toAll({ t: 'deed', ...did });
        this.emit({ k: 'deed', ...did });
        if (what === 'eat' && this.now() - (l.ateAt ?? -Infinity) > 5000) { l.ateAt = this.now(); this.hurt(l, -FOOD); if (p.hand && BITES[p.hand]) { this.feels(l, BITES[p.hand]); if (p.hand <= FLOSS) this.did(l, 'sweet'); } }
        if (what === 'eat' || what === 'gift') { p.hand = 0; this.changed(l); }
        if (l.purse?.bag && what === 'gift') { const [id, n] = unwrap(l.purse, this.dice); this.tell(conn, { t: 'note', text: `Внатре: ${ITEMS[id].name.toLowerCase()}${n > 1 ? `, ${n} парчиња` : ''}` }); }
        if (l.purse?.bag && uses) this.tellBag(l.purse);
        return;
      }
      case 'work':
        if (!l.purse || l.chatTokens < 1) return;
        l.chatTokens--;
        return m.k === 'waiter' ? this.jobs.startWaiter(p) : m.k === 'clean' ? this.jobs.startClean(p) : m.k === 'deliver' ? this.jobs.startDeliver(p) : this.events.work(p) || this.jobs.work(p);
      case 'quit': this.shifts.quit(id); this.events.quit(id); return this.jobs.quits(id);
      case 'event': if (!l.purse || l.chatTokens < 1) return; l.chatTokens--; return this.events.message(id, m);
      case 'shoot': if (m.do !== 'take') { if (l.chatTokens < 1) return; l.chatTokens--; } if (l.purse) this.events.shoot.message(id, m); return;
      case 'career': if (l.chatTokens < 1) return; l.chatTokens--; return m.do === 'drink' ? this.jobs.choose(p, m.c) : this.careers.message(id, m);
      case 'shift': if (m.do !== 'tap') { if (l.chatTokens < 1) return; l.chatTokens--; } return this.shifts.message(id, m);
      case 'food': if (l.chatTokens < 1) return; l.chatTokens--; return this.orders.message(id, m);
      case 'law': if (!/^(seen|tap|answer)$/.test(String(m.do))) { if (l.chatTokens < 1) return; l.chatTokens--; } return this.law.message(id, m);
      case 'firm': if (l.chatTokens < 1) return; l.chatTokens--; return this.firms.message(id, m);
      case 'side': if (l.chatTokens < 1) return; l.chatTokens--; return this.firms.side.message(id, m);
      case 'crew': if (l.chatTokens < 1) return; l.chatTokens--; return this.crews.message(id, m);
      case 'goods': if (l.chatTokens < 1) return; l.chatTokens--; return this.goods.message(id, m);
      case 'standing': if (l.chatTokens < 1) return; l.chatTokens--; return this.standing.message(id, m);
      case 'season': if (l.chatTokens < 1) return; l.chatTokens--; return this.seasons.message(id, m);
      case 'legacy': if (l.chatTokens < 1) return; l.chatTokens--; return this.legacy.message(id, m);
      case 'power': if (l.chatTokens < 1) return; l.chatTokens--; return this.power.message(id, m);
      case 'council': if (l.chatTokens < 1) return; l.chatTokens--; return this.council.message(id, m);
      case 'home': if (l.chatTokens < 1) return; l.chatTokens--; return this.homes.message(id, m);
      case 'fish': if (m.do === 'pull') return this.fishing.pull(id); if (!l.purse || held || l.chatTokens < 1) return; l.chatTokens--; return this.fishing.cast(p);
      case 'train': if (m.n === -1) return this.gym.off(id); if (l.chatTokens < 1) return; l.chatTokens--; return this.gym.join(id, m.n);
      case 'tabla': if (m.do === 'open' || m.do === 'house') { if (l.chatTokens < 1) return; l.chatTokens--; } return this.tabla.message(id, m);
      case 'football': if (m.do === 1 || m.do === 2 || m.do === 'off' || m.do === 'start') { if (l.chatTokens < 1) return; l.chatTokens--; } return this.football.message(id, m);
      case 'trip': if (l.chatTokens < 1) return; l.chatTokens--; return this.ponikva.trip(id, m);
      case 'sled': return this.ponikva.sled(id, m);
      case 'koleda': if (l.chatTokens < 1) return; l.chatTokens--; return this.koleda.message(id, m);
      case 'ajvar': if (/^(put|join|kit|sell|stock|pack)$/.test(String(m.do))) { if (l.chatTokens < 1) return; l.chatTokens--; } return this.ajvar.message(id, m);
      case 'stage': if (/^(quiz|karaoke|mic|tombola|party|dj|join|go|list|sing)$/.test(String(m.do))) { if (!l.purse || l.chatTokens < 1) return; l.chatTokens--; } return this.stage.message(id, m);
      case 'it': if (m.do !== 'answer') { if (l.chatTokens < 1) return; l.chatTokens--; } return this.online.message(id, m);
      case 'cook': if (m.do === 'take') { if (!l.purse || l.chatTokens < 1) return; l.chatTokens--; } return this.kitchen.message(id, m);
      case 'trade': if (!l.purse) return; if (/^(take|want|no|old|ask)$/.test(String(m.do))) { if (l.chatTokens < 1) return; l.chatTokens--; } return this.trades.message(id, m);
      case 'sparkler': if (l.chatTokens < 1) return; l.chatTokens--; return this.newyear.light(p);
      case 'oro': if (m.do === 'beat') return this.oros.beat(id); if (m.do === 'off') return this.oros.off(id); if (l.chatTokens < 1) return; l.chatTokens--; return this.oros.join(id);
      case 'agenda': if (!l.purse || l.chatTokens < 1) return; l.chatTokens--; return this.agenda.message(id, m);
      case 'wed': if (!l.purse || l.chatTokens < 1) return; l.chatTokens--; return this.weddings.message(id, m);
      case 'race2': if (!l.purse || l.chatTokens < 1) return; l.chatTokens--; return this.street.message(id, m);
      case 'race': if (!l.purse || l.chatTokens < 1 || this.street.racing(id)) return; l.chatTokens--; return this.jobs.startRace(p, m.n);
      case 'car': return m.do === 'buy' ? this.buys(l, m.n) : this.called(l, m.moped === true);
      case 'horn': if (p.car == null || p.carSeat !== 0 || !(isMoped(this.cars[p.car].color) || this.weddings.honks(p.car)) || t - (l.hornAt ?? -Infinity) < 450) return; l.hornAt = t; return this.toNear(p, { t: 'horn', id }, l);
      case 'siren': if (l.chatTokens < 1) return; l.chatTokens--; return this.siren(id, m.on === true);
      case 'taxi': if (!l.purse || !Number.isInteger(m.to) || l.chatTokens < 1) return; l.chatTokens--; return up(p.x) ? this.tell(conn, { t: 'note', text: 'Такси до градот има на паркингот на Пониква' }) : this.jobs.call(p, m.to);
      case 'buy': {
        const what = IDS.find((i) => i === m.id), stall = stallAt(p.x, p.y), den = stall && what ? STALLS[stall.v].sells.find(([i]) => i === what)?.[1] : undefined, price = what && den !== undefined ? priceNow(what, den, t) : undefined;
        if (!l.purse || !what || price === undefined || l.chatTokens < 1) return;
        l.chatTokens--;
        if (l.purse.bag && !hasRoom(l.purse, what)) return this.tell(conn, { t: 'note', text: 'Тоа веќе го имаш' });
        if (l.purse.coins < price) return this.tell(conn, { t: 'note', text: `Чини ${price} ден, а имаш ${l.purse.coins}. Во градот има работа!` });
        this.pay(l, -price, 0, ITEMS[what].name); put(l.purse, what); this.tellBag(l.purse);
        return this.tell(conn, { t: 'bought', id: what });
      }
      case 'round': {
        const table = this.players().filter((q) => q.table !== null && q.table === p.table), u = l.purse;
        if (!u || table.length < 2 || l.chatTokens < 1) return;
        if (t - (l.roundAt ?? -Infinity) < 60_000) return this.tell(conn, { t: 'note', text: 'Прво испијте! Следната тура е за една минута.' });
        l.chatTokens--;
        const cups = table.map((q) => ({ q, drink: q.drink !== null && q.drink >= 0 ? q.drink : usualOf(this.locals.get(q.id)?.purse?.drinks ?? [0]) ?? 0 })), price = cups.reduce((n, x) => n + PRICES[x.drink], 0);
        if (u.coins < price) return this.tell(conn, { t: 'note', text: `Турата чини ${price} ден, а имаш ${u.coins}.` });
        l.roundAt = t;
        this.pay(l, -price, 5 * (table.length - 1), 'Тура за масата');
        for (const { q, drink } of cups) { const o = this.locals.get(q.id); if (!o) continue; q.drink = drink; this.drank(drink); this.pour(o, drink); this.changed(o); if (o.conn && o !== l) this.tell(o.conn, { t: 'note', text: `${p.name} ја плаќа оваа тура. Наздравје!` }); }
        return this.toAll({ t: 'round', ids: cups.map((x) => x.q.id) });
      }
      case 'phone':
        if (p.gag && (m.do === 'call' || m.do === 'answer' || m.do === 'leave')) { if (m.do !== 'leave') this.hint(l); return m.do === 'answer' ? this.calls.end(id) : undefined; }
        if (m.do === 'answer') return this.calls.answer(id);
        if (m.do === 'end') return this.calls.end(id);
        if (m.do === 'never') return this.mails.never(id);
        if (m.do === 'leave') {
          const to = this.mails.leave(id, p.name, m.b, m.last === true); if (to === undefined) return;
          this.tell(conn, { t: 'phone', is: 'left', ok: to !== null }); if (to) this.tellMails(to, true); return;
        }
        if (m.do === 'hear') { if (l.chatTokens < 1) return; l.chatTokens--; const b = this.mails.hear(id, m.n); if (b) this.tell(conn, { t: 'phone', is: 'sound', n: m.n, b }); return this.tellMails(id); }
        if (m.do === 'drop') { this.mails.drop(id, m.n); return this.tellMails(id); }
        if (m.do !== 'call' || l.chatTokens < 1) return;
        l.chatTokens--; return this.calls.call(id, m.to);
      case 'five': {
        const other = this.find(m.to);
        if (!other || other === p || p.car != null || other.car != null || Math.hypot(p.x - other.x, p.y - other.y) > FIVE_REACH + 0.6 || l.chatTokens < 1) return;
        l.chatTokens--;
        if (this.five(id, other.id)) { this.counted('fives', 1); this.jobs.fived(id, other.id); }
        return this.emit({ k: 'five', a: id, b: other.id });
      }
      case 'act': if (l.chatTokens < 1) return; l.chatTokens--; return this.together.act(id, m);
      case 'reply': return this.together.reply(id, m);
      case 'pick': return this.together.pick(id, m);
      case 'part': return this.together.alone(id);
      case 'block': {
        if (typeof m.id !== 'string' || m.id.length > 64 || m.id === id) return;
        const q = this.find(m.id) ?? this.sleepers.get(m.id); this.safety.block(id, m.id, q?.name ?? '', m.on === true, MOST_BLOCKED); this.together.block(id, m);
        if (m.on === true && p.call === m.id) this.calls.end(id);
        if (l.acc) { l.acc.blocked = this.safety.blocksOf(id); this.accounts.touch(); this.tell(conn, { t: 'blocks', who: l.acc.blocked }); } return;
      }
      case 'report': {
        const q = this.find(m.id) ?? this.sleepers.get(m.id as string); if (!q || q === p || !isReason(m.why)) return;
        const o = this.locals.get(q.id), told = this.safety.report({ id, name: p.name, ...(l.net && { net: l.net }) }, { id: q.id, name: q.name, ...(o?.net && { net: o.net }) }, m.why, m.note);
        this.tell(conn, { t: 'reported', ok: told !== false }); if (told === 'hushed') this.gags(); return;
      }
      case 'say': {
        const what = cleanSay(m.what);
        if (!what || p.table !== null || !atBar(p.x, p.y, 1) || l.chatTokens < 1) return;
        l.chatTokens--;
        const said = { id, what, line: Math.floor(this.dice() * 1000) };
        this.toAll({ t: 'say', ...said });
        return this.emit({ k: 'say', ...said });
      }
      case 'yell': {
        // Every browser plays the dog by itself, so only the browser knows whether he is close
        if (l.chatTokens < 1 || t - this.yelledAt < YELL_PAUSE) return;
        l.chatTokens--;
        const line = Math.floor(this.dice() * YELLS.length);
        this.yelled(id, line);
        return this.emit({ k: 'yell', id, line });
      }
      case 'punch': return this.strikes(l);
      case 'service': {
        const c = p.car == null || p.carSeat !== 0 ? undefined : this.cars[p.car]; if (!c || !l.purse || Math.abs(c.v) > 1 || !stationAt(c.x, c.y) || (m.what !== 'fuel' && m.what !== 'fix')) return;
        if (l.purse.coins <= 0) return this.tell(conn, { t: 'note', text: 'Немаш пари. Заработи нешто, па врати се.' });
        const den = this.wrecks.serve(c.id, m.what, l.purse.coins); if (!den) return;
        this.pay(l, -den, 0, m.what === 'fuel' ? 'Гориво' : 'Поправка'); this.earn(den, 'repairs'); return this.tellWear();
      }
      case 'carRadio': {
        if (p.car == null || l.chatTokens < 1) return; const s = m.s === null ? null : cleanStation(m.s); if (m.s !== null && s === null) return; l.chatTokens--;
        if (s === null) this.carRadios.delete(p.car); else this.carRadios.set(p.car, s); return this.toAll({ t: 'carRadio', c: [[p.car, s]] });
      }
      case 'bump': { // only words between two bodies: whoever is run into gets a push
        const o = typeof m.to === 'string' ? this.locals.get(m.to) : undefined, v = Number(m.v); if (!o?.conn || o === l || !(v > 2) || t - (l.bumpedAt ?? -Infinity) < 600 || p.table !== null || p.car != null || o.p.table !== null || o.p.car != null || o.p.asleep) return;
        const d = Math.hypot(o.p.x - p.x, o.p.y - p.y); if (d > 2.6 || d < 0.01) return; l.bumpedAt = t; const k = Math.min(9, v) / d;
        return this.toNear(p, { t: 'bump', id, to: o.p.id, vx: round((o.p.x - p.x) * k), vy: round((o.p.y - p.y) * k) });
      }
      case 'jump': {
        if (p.table !== null || p.car != null || t - (l.climbed ?? -Infinity) < 400) return;
        const way = readOver(m.over), over = way && packOver(way);
        if (!over && t - (l.leapt ?? -Infinity) < LEAP - 200) return; // out of a jump one may still get hold of something
        l.leapt = t; if (over) l.climbed = t;
        this.leaps(id, over);
        return this.emit({ k: 'jump', id, ...(over && { over }) });
      }
      case 'radio': {
        const s = cleanStation(m.s);
        if (s === null || s === this.radio.s || p.table !== null || !atBar(p.x, p.y, 1) || l.chatTokens < 1) return;
        l.chatTokens--;
        const mad: Mad | null = this.dice() < MAD_CHANCE ? { who: this.dice() < 0.5 ? 'bartender' : 'waiter', line: Math.floor(this.dice() * 1000) } : null;
        const news = { s, at: Math.max(this.now(), this.radio.at + 1), by: p.name, mad };
        this.tune(news);
        return this.emit({ k: 'radio', ...news });
      }
      case 'chat': {
        const said = cleanText(m.text, MAX_CHAT), text = mild(said);
        if (!text || l.chatTokens < 1) return;
        l.chatTokens--;
        if (p.gag) return this.hint(l);
        this.safety.heard(id, said);
        // Whoever whispers also writes only to their own table or car
        const own = m.scope === 'table', table = own ? p.table : null, car = own && table === null ? p.car ?? null : null;
        if (own && table === null && car === null) return;
        this.chat(id, p.name, table, text, car);
        return this.emit({ k: 'chat', id, name: p.name, table, car, text });
      }
      case 'sig': {
        const other = this.find(m.to);
        if (!other || this.safety.apart(id, other.id) || !mayLink(p, other) || !(bound(p, other) || apart(p, other) < LINK || townwide(p, other)) || !validSignal(m.data)) return;
        const target = this.locals.get(m.to);
        if (target) { if (target.conn) this.tell(target.conn, { t: 'sig', from: id, data: m.data }); }
        else this.emit({ k: 'sig', from_: id, to: m.to, data: m.data });
        return;
      }
      case 'bye':
        this.byConn.delete(conn);
        return this.remove(l, true);
    }
  }

  /** Voice for people who should hear the speaker but have no direct connection. */
  sound(conn: Conn, data: Uint8Array) {
    const id = this.byConn.get(conn), l = id ? this.locals.get(id) : undefined;
    if (!id || !l || l.conn !== conn || !l.p.mic || l.p.gag) return;
    const t = this.now();
    l.soundTokens = Math.min(40, l.soundTokens + (Math.max(0, t - l.soundAt) / 1000) * 25);
    l.soundAt = t;
    const m = unpack(data);
    if (!m || l.soundTokens < 1) return;
    l.soundTokens--;
    const pass = this.crowded(l.p, m.sound, t);
    const packet = Buffer.concat([Buffer.from(id), m.sound]);
    const far: string[] = [];
    const skip = new Set(m.except);
    for (const to of m.to ? new Set(m.to) : this.players().map((q) => q.id)) {
      if (skip.has(to)) continue;
      const ear = this.find(to);
      if (to === id || !ear || loudness(ear, l.p) < WORTH || this.safety.apart(id, to) || !pass(ear)) continue;
      const near = this.locals.get(to);
      if (near) near.conn?.sound(packet); else far.push(to);
    }
    if (far.length) this.emit({ k: 'aud', id, to: far, b: Buffer.from(m.sound).toString('base64') });
  }

  /** Who talks right now: when they were last loud, and since when they have been talking. */
  private speakers = new Map<string, { p: Player; loud: number; since: number }>();
  /**
   * When many talk at once nobody could follow them all, nor could the line carry it. Then a listener gets
   * their own table first, after that the nearest voices, and whoever began first from the rest of the town.
   */
  private crowded(p: Player, sound: Uint8Array, t: number): (ear: Player) => boolean {
    if (!this.limits.voices) return () => true;
    for (const [id, q] of this.speakers) if (t - q.loud > HOLD || q.p !== this.find(id)) this.speakers.delete(id);
    const most = Math.max(3, Math.min(16, Math.floor(this.limits.voices / Math.max(1, this.players().length)))), known = this.speakers.get(p.id);
    let sum = 0;
    for (const v of decode(sound)) sum += v * v;
    if (!known) { if (this.speakers.size < 64) this.speakers.set(p.id, { p, loud: t, since: t }); } else if (Math.sqrt(sum / sound.length) > 0.012) known.loud = t; // a humming fan gives its place away
    if (this.speakers.size <= most) return () => true;
    const me = this.speakers.get(p.id);
    if (!me) return (ear) => bound(ear, p);
    const all = [...this.speakers.values()].filter((q) => q !== me);
    return (ear) => {
      if (bound(ear, p)) return true;
      const d = apart(ear, p), close = d < RANGE;
      let before = 0;
      for (const q of all) {
        if (q.p === ear || (q.p.whisper && !bound(ear, q.p))) continue;
        const e = apart(ear, q.p);
        if (bound(ear, q.p) || (close ? e < d || (e === d && q.p.id < p.id) : e < RANGE || (townwide(ear, q.p) && (q.since < me.since || (q.since === me.since && q.p.id < p.id))))) if (++before >= most) return false;
      }
      return true;
    };
  }

  /** Every instance sees both asks, in whatever order, and comes to the same end. */
  private five(a: string, b: string) {
    const t = this.now();
    for (const [id, f] of this.fives) if (t - f.at > FIVE_WAIT) this.fives.delete(id);
    const hit = this.fives.get(b)?.to === a;
    if (hit) { this.fives.delete(a); this.fives.delete(b); } else this.fives.set(a, { to: b, at: t });
    this.toAll({ t: 'five', from: a, to: b, hit });
    return hit;
  }

  closed(conn: Conn) {
    const id = this.byConn.get(conn);
    this.byConn.delete(conn);
    const l = id && this.locals.get(id);
    if (l && l.conn === conn) { this.gym.off(id); l.conn = null; l.goneAt = this.now(); l.p.moving = false; this.law.gone(id); this.ponikva.gone(id); }
  }

  private hello(conn: Conn, m: Record<string, any>) {
    this.tick();
    if (typeof m.key !== 'string' || !/^[\w-]{16,64}$/.test(m.key)) return conn.close(1008, 'bad key');
    if (m.map !== MAP) {
      if (Number(m.v) >= 4) this.tell(conn, { t: 'reload' });
      else { // pages from before the town grew only know these two messages
        this.tell(conn, { t: 'chat', id: '', name: 'Prolet', scope: 'all', text: 'Градот е обновен! Освежи ја страницата за да влезеш.' });
        this.tell(conn, { t: 'full', what: 'town' });
      }
      return conn.close(1008, 'old map');
    }
    // The key stays secret between one browser and the server; everyone else sees only the id.
    const guest = createHash('sha256').update(m.key).digest('base64url').slice(0, 12), acc = this.accounts.of(m.session), id = acc ? bodyOf(acc) : guest;
    const net = acc ? undefined : this.safety.net(conn.ip ?? ''), away = this.safety.away(id, net); if (away) { this.tell(conn, { t: 'barred', left: away }); return conn.close(1008, 'barred'); }
    if (acc) { const g = this.locals.get(guest); if (g) { if (g.conn) { this.byConn.delete(g.conn); g.conn.close(REPLACED, 'replaced'); } this.remove(g); } this.mails.moved(guest, id); } // they were a guest until just now
    const old = this.locals.get(id), before = old?.p ?? this.remotes.get(id)?.p;
    if (!before && this.players().length >= this.limits.players) { this.tell(conn, { t: 'full', what: 'town' }); return conn.close(1013, 'full'); }

    // An account goes on where it was: asleep, or awake in another window
    if (acc && m.wake === true && old?.p.car != null) this.alight(old.p);
    const slept = this.sleepers.get(id), kept = acc?.place?.map === MAP ? acc.place : undefined, was = acc && m.wake === true ? old?.p ?? slept ?? kept : undefined;
    if (was) Object.assign(m, { x: was.x, y: was.y, dir: was.dir, table: was.table, seat: was.seat, drink: was.table === null ? null : was.drink, food: null, laptop: false, car: null, carSeat: null, whisper: false, wear: was.wear ?? 0, hand: 0 });
    const indoors = this.homes.wakes(id, m);
    this.sleepers.delete(id);
    const typed = cleanText(m.name, MAX_NAME), asked = typed && decent(typed) ? typed : 'Гостин', name = this.ownName(asked, id, acc);
    const p: Player = {
      ...(acc && { verified: true }), id, name, look: lookFor(name, cleanLook(m.look)),
      x: SPAWN.x, y: SPAWN.y, dir: 0, moving: false, table: null, seat: null, mic: false, drink: null,
      since: Math.max(this.now(), (before?.since ?? 0) + 1),
    };
    if (Number.isFinite(m.x) && Number.isFinite(m.y)) this.place(p, m.x, m.y, m.dir);
    if (Number.isInteger(m.table) && world.tables[m.table]) {
      const taken = [...this.players(), ...this.sleepers.values()].some((q) => q.id !== id && q.table === m.table && q.seat === m.seat);
      const seat = !taken && Number.isInteger(m.seat) && (m.seat >= AWAY ? this.chairs.back(m.table, m.seat, m.x, m.y) : this.chairs.seat(m.table, m.seat)) ? m.seat : this.wakeSeat(m.table, p);
      if (seat >= 0) { this.seat(p, m.table, seat); p.mic = m.mic === true; p.drink = cleanDrink(m.drink); if (!world.tables[m.table].cafe) p.food = cleanFood(m.food); p.laptop = m.laptop === true && p.food == null; }
    } else {
      p.mic = m.mic === true;
      const c = Number.isInteger(m.car) ? this.cars[m.car] : undefined;
      if (c && Number.isInteger(m.carSeat) && m.carSeat >= 0 && m.carSeat < seatsOf(c.color) && !this.players().some((q) => q.id !== id && q.car === c.id && q.carSeat === m.carSeat)) {
        // After a restart every car is back in its place, but the driver remembers where this one was
        if (c.at === 0 && m.carSeat === 0 && Array.isArray(m.carAt) && m.carAt.length === 3 && m.carAt.every(Number.isFinite) && m.carAt[0] > 0 && m.carAt[1] > 0 && (m.carAt[0] < W || up(m.carAt[0])) && m.carAt[1] < H) { Object.assign(c, { x: round(m.carAt[0]), y: round(m.carAt[1]), a: Math.round(m.carAt[2] * 1000) / 1000, v: 0, at: this.now() }); this.carMoved(c, true); }
        this.board(p, c, m.carSeat);
      }
      else if (cleanDrink(m.drink) !== null && m.table == null) p.drink = cleanDrink(m.drink); // still holding a coffee to go
    }
    p.near = m.near === true;
    p.whisper = m.whisper === true && (p.table !== null || p.car != null);
    p.wear = cleanWear(m.wear) & (isPress(p.look) ? ~JACKET : ~0);
    p.hand = handsFull(p, cleanHand(m.hand)) ? 0 : cleanHand(m.hand);
    p.bank = m.bank === true && (!isOwner(p) || !!p.laptop) && !this.players().some((q) => q.id !== id && q.bank);

    if (this.quietOne(id, net, m.app === true && !acc)) { p.gag = true; p.mic = false; }
    if (acc?.blocked) this.safety.loadBlocks(id, acc.blocked);

    const l: Local = { ...(net && { net }), ...(m.app === true && { app: true }), ...(m.again === true && old?.didAt && { didAt: old.didAt }), fresh: p.carSeat === 0, v: Number(m.v) || 1, p, conn, goneAt: 0, tokens: 120, chatTokens: 5, at: this.now(), soundTokens: 40, soundAt: this.now() };
    if (acc) { l.acc = acc; if (acc.name !== p.name || String(acc.look) !== String(p.look)) { acc.name = p.name; acc.look = p.look; this.accounts.touch(); } }
    if (acc || (typeof m.purse === 'string' && /^[\w-]{16,64}$/.test(m.purse))) { l.purse = acc ? this.purses.ofAccount(acc.id) : this.purses.open(m.purse, m.had); p.level = townLevel(l.purse); if (l.purse.founder) p.founder = true; if (openBag(l.purse, m.bag, this.now())) this.purses.touch(); p.wear = wears(l.purse, p.wear); if (!holds(l.purse, p.hand)) p.hand = 0; }
    p.job = this.jobs.seen(id) ?? this.events.seen(id); p.call = this.calls.with(id);
    if (p.job?.k === 'dog') { if (p.table === null && p.car == null && !this.players().some((q) => q.id !== id && q.leash)) p.leash = true; else { this.jobs.stop(id); p.job = undefined; } } // still walking him after a refresh
    this.locals.set(id, l);
    this.remotes.delete(id);
    this.byConn.set(conn, id);
    if (old?.conn && old.conn !== conn) { this.byConn.delete(old.conn); old.conn.close(REPLACED, 'replaced'); }
    // Servers come and go every few minutes; the people in the bar remember what was on
    const on = m.radio, s = isObj(on) ? cleanStation(on.s) : null;
    if (isObj(on) && s !== null && Number.isFinite(on.at) && on.at > this.radio.at && on.at <= this.now() + 5000) { this.tune({ s, at: on.at }, id); this.emit({ k: 'radio', ...this.radio }); }
    this.tell(conn, { t: 'welcome', id, ...(was && { woke: true }), ...(m.session !== undefined && !acc && { out: true }), players: [...this.players(), ...this.sleepers.values()], ice: this.ice(), radio: this.radio, cars: this.cars.map(step), chairs: this.chairs.steps() });
    if (conn.bytes && this.nums.size) this.tell(conn, { t: 'who', n: [...this.nums].map(([a, b]) => [b, a]) });
    if (acc?.blocked) this.tell(conn, { t: 'blocks', who: acc.blocked });
    this.tell(conn, { t: 'town', town: this.chest.read() });
    { const w = this.wrecks.list(); if (w.length) this.tell(conn, { t: 'wear', w }); if (this.carRadios.size) this.tell(conn, { t: 'carRadio', c: [...this.carRadios] }); }
    if (name !== asked) this.tell(conn, { t: 'note', text: `Името „${asked}“ е зафатено. Сега се викаш „${name}“.` });
    this.tellHealth(l); this.tellNeeds(l, true); this.tellTasks(l);
    // After a restart the town has forgotten whose car this is
    { const color = m.own === 'moped' ? l.purse?.moped : m.own === true ? l.purse?.car : undefined; if (color !== undefined && p.car != null && p.carSeat === 0 && parkedCars()[p.car] && !this.owned.has(p.car) && this.carOf(id, isOwnMoped(color)) === undefined) this.paint(p.car, color, id); }
    if (this.owned.size) this.tell(conn, { t: 'paint', c: [...this.owned].map(([c, who]) => [c, this.cars[c].color, who]) });
    this.tellPurse(l); if (l.purse?.bag) this.tell(conn, { t: 'bag', items: l.purse.bag }); this.careers.came(id, m.again === true); this.firms.came(id); this.goods.came(id); this.homes.came(id, indoors); this.standing.came(id, m.again === true); this.seasons.came(id); this.legacy.came(id); this.together.back(id); this.tabla.back(id); this.football.back(id); this.koleda.back(id); this.ajvar.back(id); this.stage.back(id); this.online.back(id); this.kitchen.back(id); this.trades.back(id); this.shifts.back(id); this.orders.back(id); this.calls.back(id); if (this.mails.of(id).length) this.tellMails(id); this.tell(conn, { t: 'guests', g: this.jobs.list() });
    if (/^(taxi|police)$/.test(this.jobs.doing.get(id)?.k ?? '') && p.carSeat !== 0) this.jobs.stop(id); else this.jobs.tell(id);
    if (p.carSeat === 0) this.jobs.boarded(p);
    this.jobs.back(p); this.street.back(id); this.law.back(p); this.events.back(id); this.power.back(id, m.again === true); this.council.back(id, m.again === true); this.crews.back(id); this.weddings.back(id); this.agenda.back_(id);
    this.changed(l);
    if (!before && m.again !== true) this.counted('visits', 1);
  }
  /** No voice and no messages: after reports, or a guest in the app, where whoever talks has an account. */
  private quietOne(id: string, net: string | undefined, guest: boolean) { return guest || this.safety.quiet(id, net); }
  private hint(l: Local) { if (l.conn) this.tell(l.conn, { t: 'note', text: this.safety.quiet(l.p.id, l.net) ? 'Поради пријави, некое време не можеш да зборуваш и пишуваш.' : 'За глас, повици и пораки ти треба профил. Направи го во телефонот.' }); }
  /** Whoever has to be quiet from now on, may talk again, or has to leave. */
  private gags() {
    for (const l of [...this.locals.values()]) {
      const { p } = l, away = this.safety.away(p.id, l.net);
      if (away) { if (l.conn) { this.tell(l.conn, { t: 'barred', left: away }); this.byConn.delete(l.conn); l.conn.close(1008, 'barred'); l.conn = null; } this.remove(l); this.goHome(p.id); continue; }
      const gag = this.quietOne(p.id, l.net, !!l.app && !l.acc); if (gag === !!p.gag) continue;
      if (gag) { p.gag = true; p.mic = false; this.calls.end(p.id); this.hint(l); } else delete p.gag; this.changed(l);
    }
  }
  /** Somebody deletes their account: the body, the money, places, messages, blocks and reports all go, and cannot come back. */
  erase(acc: Account) {
    const id = bodyOf(acc), l = this.locals.get(id);
    if (l) { delete l.acc; l.purse = undefined; if (l.conn) { this.byConn.delete(l.conn); l.conn.close(REPLACED, 'deleted'); l.conn = null; } this.remove(l); }
    if (acc.name) this.ponikva.unname(acc.name); this.goHome(id); if (acc.name) this.stage.unname(id, acc.name); if (acc.name && this.chest.unname(acc.name)) this.toAll({ t: 'town', town: this.chest.read() });
    this.council.erased(`account:${acc.id}`, acc.name); this.purses.eraseAccount(acc.id); this.mails.erase(id); this.safety.erase(id); this.accounts.remove(acc);
    for (const a of this.accounts.list()) if (a.blocked?.some(([b]) => b === id)) { a.blocked = a.blocked.filter(([b]) => b !== id); this.accounts.touch(); }
  }
  /** Every name only once: the names of accounts are kept for them, also while they are away. The older account wins. */
  private ownName(name: string, id: string, acc: Account | null) {
    const mine = nameKey(name), taken = new Set([...this.players(), ...this.sleepers.values()].filter((q) => q.id !== id).map((q) => nameKey(q.name)));
    for (const a of this.accounts.list()) if (a !== acc && a.name && !(acc && nameKey(acc.name) === mine && nameKey(a.name) === mine && a.made > acc.made)) taken.add(nameKey(a.name));
    return freeName(name, taken, MAX_NAME);
  }
  /** Somebody asked for a drink; changing one's mind right away is not another one. */
  private ordered(l: Local, drink: number) { this.pour(l, drink); const t = this.now(); if (drink < 0 || t - (l.drankAt ?? -Infinity) < 20_000) return; l.drankAt = t; this.drank(drink); this.did(l, 'drink'); }
  /** A full cup for them; it does nothing before they drink. */
  private pour(l: Local, drink: number) { l.cup = drink >= 0 ? drink : undefined; this.tellNeeds(l); }
  /** What somebody has in the mouth now. */
  private swallow(l: Local, what: unknown) {
    if (what === 'drink' && l.cup !== undefined) { const drink = l.cup; l.cup = undefined; if (l.p.drink !== drink) return this.tellNeeds(l); this.hurt(l, -DRINK); this.feels(l, SIPS[drink]); }
    if (what === 'food' && l.dish && l.p.food === l.dish.food) this.bite(l, l.dish, 1);
  }
  private bite(l: Local, d: NonNullable<Local['dish']>, n: number) { if (!d.n) this.hurt(l, -MEAL_HEALS); this.feels(l, d.by.map((v) => (v * n) / (THIRDS - d.n)) as Needs); d.by = d.by.map((v) => v - (v * n) / (THIRDS - d.n)) as Needs; d.n += n; if (d.n >= THIRDS) l.dish = undefined; }

  /* ---------- other instances ---------- */

  onBus(m: BusMsg) {
    if (m.from === this.instance) return;
    const known = this.peers.has(m.from);
    this.peers.set(m.from, this.now());
    if (!known || m.k === 'hi') {
      if (m.k !== 'hi') this.emit({ k: 'beat' });
      for (const l of this.locals.values()) this.emit({ k: 'up', p: l.p });
      if (this.radio.at) this.emit({ k: 'radio', ...this.radio });
      const moved = this.cars.filter((c) => c.at > 0).map(step);
      if (moved.length) this.emit({ k: 'cars', c: moved });
      for (const [c, whose] of this.owned) if (this.locals.has(whose)) this.emit({ k: 'paint', c, color: this.cars[c].color, whose });
    }
    switch (m.k) {
      case 'up': {
        const l = this.locals.get(m.p.id);
        if (l) {
          if (l.p.since >= m.p.since) return;
          this.locals.delete(m.p.id);
          if (l.conn) { this.byConn.delete(l.conn); l.conn.close(REPLACED, 'replaced'); }
        }
        const r = this.remotes.get(m.p.id);
        if (r && r.p.since > m.p.since) return;
        this.forget(m.p.id);
        this.remotes.set(m.p.id, { p: m.p, from: m.from });
        if (m.p.bank) for (const q of this.players()) {
          if (q.id === m.p.id || !q.bank) continue;
          if (keepsBank(q, m.p)) m.p.bank = false; else this.dropBank(q);
        }
        this.toAll({ t: 'player', p: m.p });
        // Two instances gave away the same chair: the lower id keeps it
        if (m.p.table !== null) for (const x of this.locals.values()) {
          if (x.p.table !== m.p.table || x.p.seat !== m.p.seat || x.p.id < m.p.id) continue;
          const seat = this.freeSeat(m.p.table, x.p);
          if (seat >= 0) this.seat(x.p, m.p.table, seat); else this.stand(x.p);
          this.changed(x);
        }
        // Only one hand on the leash: the lower id keeps it
        if (m.p.leash) for (const x of this.locals.values()) if (x.p.leash && x.p.id > m.p.id) { x.p.leash = false; this.changed(x); }
        // ... and the same seat in a car
        if (m.p.car != null) for (const x of this.locals.values()) {
          if (x.p.car !== m.p.car || x.p.carSeat !== m.p.carSeat || x.p.id < m.p.id) continue;
          const seat = this.freeCarSeat(m.p.car, x.p.id);
          if (seat >= 0) this.board(x.p, this.cars[m.p.car], seat); else this.alight(x.p);
          this.changed(x);
        }
        return;
      }
      case 'left': {
        const r = this.remotes.get(m.id);
        if (!r || r.p.since !== m.since) return;
        this.remotes.delete(m.id);
        this.toAll({ t: 'left', id: m.id });
        return this.ownerLeft(r.p);
      }
      case 'move': {
        const r = this.remotes.get(m.id);
        if (!r || r.from !== m.from) return;
        Object.assign(r.p, { x: m.x, y: m.y, dir: m.d, moving: m.m });
        return this.stepped(r.p, false);
      }
      case 'moves':
        for (const [id, x, y, d, on] of m.m) {
          const r = this.remotes.get(id);
          if (!r || r.from !== m.from) continue;
          Object.assign(r.p, { x, y, dir: d, moving: on === 1 });
          this.stepped(r.p, false);
        }
        return;
      case 'chairs': return this.chairs.heard(m.c);
      case 'paint': if (this.cars[m.c]) this.paint(m.c, m.color, m.whose, false); return;
      case 'cars':
        for (const [i, x, y, a, v, at] of m.c) {
          const c = this.cars[i];
          if (!c || at <= c.at) continue;
          Object.assign(c, { x, y, a, v, at });
          this.carMoved(c, false);
        }
        return;
      case 'radio': if (m.at > this.radio.at) this.tune({ s: m.s, at: m.at, by: m.by, mad: m.mad }); return;
      case 'yell': return this.yelled(m.id, m.line);
      case 'jump': return this.leaps(m.id, m.over);
      case 'five': return this.five(m.a, m.b);
      case 'say': return this.toAll({ t: 'say', id: m.id, what: m.what, line: m.line });
      case 'deed': return this.toAll({ t: 'deed', id: m.id, what: m.what, x: m.x, y: m.y, tx: m.tx, ty: m.ty, ...(m.who && { who: m.who }) });
      case 'chat': return this.chat(m.id, m.name, m.table, m.text, m.car ?? null);
      case 'aud': {
        const data = Buffer.concat([Buffer.from(m.id), Buffer.from(m.b, 'base64')]), who = this.find(m.id);
        for (const to of m.to) { const l = this.locals.get(to); if (l && who && loudness(l.p, who) >= WORTH) l.conn?.sound(data); }
        return;
      }
      case 'sig': {
        const l = this.locals.get(m.to);
        if (l?.conn) this.tell(l.conn, { t: 'sig', from: m.from_, data: m.data });
      }
    }
  }

  /** Say hello to the other instances; called whenever the bus (re)connects. */
  announce() {
    this.emit({ k: 'hi' });
    for (const l of this.locals.values()) this.emit({ k: 'up', p: l.p });
  }

  /** Runs every second or so, and before anyone new is let in. */
  tick() {
    const t = this.now();
    for (const l of this.locals.values()) if (l.p.food != null && t - (l.fedAt ??= t) > PLATE) { if (l.dish?.food === l.p.food) this.bite(l, l.dish, THIRDS - l.dish.n); l.dish = undefined; l.p.food = null; l.fedAt = undefined; this.changed(l); }
    if (t - this.placedAt > 20_000) { this.placedAt = t; this.rest(); }
    for (const p of [...this.sleepers.values()]) if (t - p.asleep! > SLEEPS) this.goHome(p.id);
    if (t - this.mendAt > 5000) { this.mendAt = t; const used = new Set(this.players().flatMap((p) => (p.car == null ? [] : [p.car]))); this.wrecks.mend((id) => used.has(id)); for (const id of this.carRadios.keys()) if (!used.has(id)) { this.carRadios.delete(id); this.toAll({ t: 'carRadio', c: [[id, null]] }); } }
    for (const id of this.nums.keys()) if (!this.find(id)) this.nums.delete(id);
    for (const l of this.locals.values()) if (l.conn?.bytes && (l.owed?.size || l.owedCars?.size)) this.tellNear(l, [], []);
    this.tellWear();
    this.gags(); this.safety.tick(); this.accounts.tick(); this.jobs.tick(); this.law.tick(); this.chairs.tick(); this.together.tick(); this.firms.tick(); this.goods.tick(); this.homes.tick(); this.standing.tick(); this.seasons.tick(); this.legacy.tick(); this.power.tick(); this.council.tick(); this.crews.tick(); this.calls.tick(); this.mails.tick(); this.purses.tick(); this.chest.tick(); this.wardens(); this.heals(); this.asks(); this.strays(); this.mopeds.tick();
    for (const l of this.locals.values()) { const n = Math.round(this.jobs.heat.read(l.p.id) / 5) * 5; if (l.conn && n !== (l.heat ?? 0)) { l.heat = n; this.tell(l.conn, { t: 'heat', n }); } }
    if (t - this.paidAt >= 60_000) { this.paidAt = t; for (const u of new Set([...this.locals.values()].map((l) => l.purse))) if (u && u.coins < POOR) { u.coins = Math.min(POOR, u.coins + POCKET); this.purses.touch(); for (const l of this.locals.values()) if (l.purse === u) { this.tellPurse(l); break; } } }
    for (const l of [...this.locals.values()]) if (!l.conn && t - l.goneAt > GRACE) this.remove(l);
    for (const [from, at] of this.peers) {
      if (t - at < BEAT * 3) continue;
      this.peers.delete(from);
      for (const [id, r] of this.remotes) if (r.from === from) { this.remotes.delete(id); this.toAll({ t: 'left', id }); this.ownerLeft(r.p); }
    }
    if (t - this.lastBeat >= BEAT) { this.lastBeat = t; this.emit({ k: 'beat' }); }
  }

  /* ---------- helpers ---------- */

  private find(id: unknown) { return typeof id === 'string' ? this.locals.get(id)?.p ?? this.remotes.get(id)?.p : undefined; }

  private freeSeat(table: number, p: Player) {
    const taken = new Set([...this.players(), ...this.sleepers.values()].filter((q) => q.id !== p.id && q.table === table).map((q) => q.seat));
    for (const s of this.jobs.taken(table)) taken.add(s);
    let best = -1, dist = Infinity;
    this.chairs.at(table).forEach(([i, s]) => {
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (!taken.has(i) && d < dist) { best = i; dist = d; }
    });
    return best;
  }

  private freeCarSeat(car: number, id: string) {
    const taken = new Set(this.players().filter((q) => q.id !== id && q.car === car).map((q) => q.carSeat));
    for (let i = 0; i < seatsOf(this.cars[car].color); i++) if (!taken.has(i)) return i;
    return -1;
  }
  private board(p: Player, c: Car, seat: number) {
    Object.assign(p, { car: c.id, carSeat: seat, x: c.x, y: c.y, moving: false, table: null, seat: null, laptop: false, leash: false, hand: 0 });
    { const k = this.jobs.doing.get(p.id)?.k; if (k === 'waiter' || k === 'dog' || k === 'clean') this.jobs.stop(p.id); }
  }
  private alight(p: Player, rolls = false) {
    const c = p.car == null ? undefined : this.cars[p.car];
    if (!c) { p.car = p.carSeat = null; return; }
    const others = this.players().filter((q) => q.id !== p.id && q.car == null);
    const out = door(world, c, this.cars, p.carSeat ?? 0, (x, y) => !others.some((q) => Math.hypot(q.x - x, q.y - y) < 0.5));
    p.siren = undefined;
    if (!rolls && p.carSeat === 0 && c.v !== 0) { c.v = 0; c.at = Math.max(this.now(), c.at + 1); this.carMoved(c, true); }
    Object.assign(p, { car: null, carSeat: null, x: round(out.x), y: round(out.y), moving: false, whisper: false });
    if (blocked(world, p.x, p.y)) Object.assign(p, standPoint(world, world.tables[0], 0));
  }
  /** Everybody in it goes along, also those on other instances, and everyone hears about it in the next batch. */
  private carMoved(c: Car, local: boolean) {
    for (const p of this.players()) if (p.car === c.id) { p.x = c.x; p.y = c.y; this.forget(p.id); }
    this.carSteps.set(c.id, step(c));
    if (local && this.peers.size) this.myCars.set(c.id, step(c));
    this.soon();
  }
  private soon() {
    if (this.pacing) return;
    const wait = PACE + (this.crowd >= BUSY ? SLOWER : 0) - (this.now() - this.lastSteps);
    if (wait <= 0) return this.tellSteps();
    this.pacing = true;
    this.later(() => { this.pacing = false; this.tellSteps(); }, wait);
  }

  private seat(p: Player, table: number, seat: number) {
    const s = this.chairs.seat(table, seat)!;
    Object.assign(p, { table, seat, x: s.x, y: s.y, dir: s.dir, moving: false, leash: false, hand: p.hand === UMBRELLA ? 0 : p.hand });
    this.jobs.stop(p.id);
  }

  private stand(p: Player) {
    if (p.table === null || p.seat === null) return;
    Object.assign(p, standPoint(world, { ...world.tables[p.table], seats: [this.chairs.seat(p.table, p.seat) ?? { x: p.x, y: p.y, dir: p.dir }] }, 0), { table: null, seat: null, drink: null, food: null, laptop: false, whisper: false });
    if (isOwner(p)) p.bank = false;
  }

  private dropBank(p: Player) {
    p.bank = false;
    const l = this.locals.get(p.id);
    if (l) this.changed(l); else this.toAll({ t: 'player', p });
  }
  /** The power bank goes home with Emil. Every instance takes it from its own people. */
  private ownerLeft(gone: Player) {
    if (!isOwner(gone) || this.players().some(isOwner)) return;
    for (const l of [...this.locals.values()]) if (l.p.bank) this.dropBank(l.p);
  }

  private place(p: Player, x: number, y: number, d: unknown) {
    if (up(x)) { p.x = round(Math.min(PX + WALK.x1, Math.max(PX + WALK.x0, x))); p.y = round(Math.min(PY + WALK.y1, Math.max(PY + WALK.y0, y))); }
    else { p.x = round(Math.max(0, Math.min(W, x))); p.y = round(Math.max(0, Math.min(H, y))); }
    if (d === 0 || d === 1 || d === 2 || d === 3) p.dir = d;
  }

  /** Tells everyone about a step: at once when it is quiet, otherwise bundled with the others. */
  private stepped(p: Player, local: boolean) {
    const s: Step = [p.id, p.x, p.y, p.dir, p.moving ? 1 : 0];
    this.steps.set(p.id, s);
    if (local && this.peers.size) this.mine.set(p.id, s);
    if (this.pacing) return;
    const wait = PACE + (this.crowd >= BUSY ? SLOWER : 0) - (this.now() - this.lastSteps);
    if (wait <= 0) return this.tellSteps();
    this.pacing = true;
    this.later(() => { this.pacing = false; this.tellSteps(); }, wait);
  }
  private nums = new Map<string, number>(); private lastNum = 0;
  /** The short number of somebody; whoever listens learns it before its first use. */
  private numOf(id: string) {
    let n = this.nums.get(id); if (n !== undefined) return n; const taken = new Set(this.nums.values());
    do n = this.lastNum = (this.lastNum + 1) % 65536; while (taken.has(n));
    this.nums.set(id, n); const text = JSON.stringify({ t: 'who', n: [[n, id]] } satisfies ServerMsg); for (const l of this.locals.values()) if (l.conn?.bytes && l.v >= 8) l.conn.send(text);
    return n;
  }
  /** What one page needs to know of these steps: all that are near, the others now and then. */
  private tellNear(l: Local, steps: Step[], cars: CarStep[]) {
    const { x, y } = l.p, t = this.now(), owed = (l.owed ??= new Map()), owedCars = (l.owedCars ??= new Map()), people: NumStep[] = [], rides: CarStep[] = [], num = ([id, ...s]: Step): NumStep => [this.numOf(id), ...s];
    for (const s of steps) { if (s[0] === l.p.id) continue; if (Math.abs(s[1] - x) < NEAR && Math.abs(s[2] - y) < NEAR) { people.push(num(s)); owed.delete(s[0]); } else owed.set(s[0], s); }
    for (const c of cars) if (Math.abs(c[1] - x) < NEAR_CAR && Math.abs(c[2] - y) < NEAR_CAR) { rides.push(c); owedCars.delete(c[0]); } else owedCars.set(c[0], c);
    if ((owed.size || owedCars.size) && t - (l.owedAt ?? 0) >= REST) { l.owedAt = t; for (const s of owed.values()) people.push(num(s)); rides.push(...owedCars.values()); owed.clear(); owedCars.clear(); }
    if (people.length || rides.length) l.conn!.bytes!(packSteps(people, rides));
  }
  private tellSteps() {
    this.lastSteps = this.now();
    this.crowd = this.steps.size;
    if (this.steps.size || this.carSteps.size) { const m = [...this.steps.values()], c = [...this.carSteps.values()]; for (const l of this.locals.values()) if (l.conn?.bytes && l.v >= 8) this.tellNear(l, m, c); }
    if (this.steps.size) {
      const m = [...this.steps.values()], text = JSON.stringify({ t: 'moves', m } satisfies ServerMsg);
      this.steps.clear();
      let single: ServerMsg[] | undefined;
      for (const l of this.locals.values()) {
        if (!l.conn || (l.conn.bytes && l.v >= 8) || (m.length === 1 && m[0][0] === l.p.id)) continue;
        if (l.v >= 2) { all(l.conn, text); continue; }
        // Pages opened before the last update only know one step per message
        single ??= m.map(([id, x, y, d, on]) => ({ t: 'move', id, x, y, d, m: on === 1 }));
        for (const s of single) if (s.t === 'move' && s.id !== l.p.id) this.tell(l.conn, s);
      }
    }
    if (this.mine.size) { this.emit({ k: 'moves', m: [...this.mine.values()] }); this.mine.clear(); }
    if (this.carSteps.size) {
      const text = JSON.stringify({ t: 'cars', c: [...this.carSteps.values()] } satisfies ServerMsg);
      this.carSteps.clear();
      for (const l of this.locals.values()) if (l.conn && l.v >= 5 && !(l.conn.bytes && l.v >= 8)) all(l.conn, text);
    }
    if (this.myCars.size) { this.emit({ k: 'cars', c: [...this.myCars.values()] }); this.myCars.clear(); }
  }
  private forget(id: string) { this.steps.delete(id); this.mine.delete(id); for (const l of this.locals.values()) l.owed?.delete(id); }

  /** `bye`: they closed the page themselves. */
  private remove(l: Local, bye = false) {
    const c = l.p.carSeat === 0 && l.p.car != null ? this.cars[l.p.car] : undefined;
    if (c && c.v !== 0) { c.v = 0; c.at = Math.max(this.now(), c.at + 1); this.carMoved(c, true); } // nobody drives it now
    if (l.acc && l.p.car != null) this.alight(l.p); // nobody sleeps in a car that others need
    this.forget(l.p.id);
    this.jobs.left(l.p.id); this.events.left(l.p.id); this.stage.left(l.p.id); this.shifts.left(l.p.id); this.orders.left(l.p.id); this.street.left(l.p.id, bye); this.law.left(l.p.id); this.firms.left(l.p.id); this.homes.left(l.p); this.standing.left(l.p.id); this.patrol.forget(l.p.id); this.crews.left(l.p.id);
    this.locals.delete(l.p.id); this.together.left(l.p.id); this.safety.left(l.p.id); this.calls.left(l.p.id);
    if (!this.sleep(l)) this.toAll({ t: 'left', id: l.p.id });
    this.emit({ k: 'left', id: l.p.id, since: l.p.since });
    this.ownerLeft(l.p);
  }

  private changed(l: Local) {
    this.forget(l.p.id); // the whole person goes out now, an older step must not follow
    this.toAll({ t: 'player', p: l.p });
    this.emit({ k: 'up', p: l.p });
  }

  private tune(m: Tuned & { by?: string; mad?: Mad | null }, except?: string) {
    this.radio = { s: m.s, at: m.at };
    this.toAll({ t: 'radio', ...m }, except);
  }

  /** Only people who can see it hear of it. */
  private leaps(id: string, over?: number[]) {
    const p = this.find(id), text = JSON.stringify({ t: 'jump', id, ...(over && { over }) } satisfies ServerMsg);
    if (p) for (const l of this.locals.values()) if (l.conn && l.p !== p && Math.hypot(l.p.x - p.x, l.p.y - p.y) < LEAP_SEEN) all(l.conn, text);
  }
  private yelled(id: string, line: number) { this.yelledAt = this.now(); this.toAll({ t: 'yell', id, line }); }

  /** Without a table or a car the whole town hears it; otherwise only people sitting there. */
  private chat(id: string, name: string, table: number | null, text: string, car: number | null = null) {
    const own = table !== null || car !== null, msg: ServerMsg = { t: 'chat', id, name, scope: own ? 'table' : 'all', text };
    for (const l of this.locals.values()) if (l.conn && !this.safety.apart(l.p.id, id) && (!own || (table !== null ? l.p.table === table : l.p.car === car))) this.tell(l.conn, msg);
  }

  private tell(conn: Conn, m: ServerMsg) { conn.send(JSON.stringify(m)); }
  private toAll(m: ServerMsg, except?: string) {
    const text = JSON.stringify(m);
    for (const l of this.locals.values()) if (l.conn && l.p.id !== except) all(l.conn, text);
  }
  private emit(m: Unsent) { this.publish({ ...m, from: this.instance } as BusMsg); }
}

const all = (c: Conn, text: string) => (c.toMany ? c.toMany(text) : c.send(text));
/** One body for each account, whatever window it is open in. */
const bodyOf = (a: Account) => createHash('sha256').update(`account:${a.id}`).digest('base64url').slice(0, 12);
/** So many sleep in sight at most. */
const IN_SIGHT = 80;
const step = (c: Car): CarStep => [c.id, c.x, c.y, c.a, c.v, c.at];

function validSignal(d: unknown): d is Signal {
  if (!isObj(d)) return false;
  if (d.k === 'retry') return true;
  if (typeof d.s !== 'string' || d.s.length > 40) return false;
  if (d.k === 'ice') return isObj(d.c) && JSON.stringify(d.c).length < 2000;
  return (d.k === 'offer' || d.k === 'answer') && typeof d.sdp === 'string' && d.sdp.length < 20_000;
}
