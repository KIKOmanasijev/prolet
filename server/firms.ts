/**
 * Places that belong to somebody: carts, kiosks, shops, and in parts cafés and big houses. Nothing here runs live: whenever somebody looks, the hours since the last look are counted,
 * one by one, and the same hour is never counted twice. Money and places are saved in one write, see Extra in purse.ts.
 */
import { existsSync } from 'node:fs';
import { skopje } from '../shared/clock.js';
import { attention, AWAY, cashOf, clamp, CROWDED, DEAL, DEBT, FREE, FROM, GOODS, hash, IDLE, LETTER, likes, mixOf, night, normalOf, OPENING, POSTER, PRICE, priceOf, PRODUCTS, PROFIT_TAX, QUALITY, REP, RESALE, servedOf, SETS, slotsOf, starsOf, SUPPLY, TICKET, TIERS, tipOf, upCost, UPGRADE, valueOf, wealthTax, HOURS, type Kind, type Stand } from '../shared/economy.js';
import { ANSWER, COLORS, isName, KINDS, KINDS_MANY, nameOf, nearOf, reaches, realOf, RIVALS, rivalOf, STYLES_OF, whereOf, WORDS, type Books, type DayRow, type FirmTold, type Sums, type Task } from '../shared/firms.js';
import { tradeIn } from '../shared/garage.js';
import { NAMES } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import { townLevel } from '../shared/legacy.js';
import { FROM_LEVEL, GONE, PROLET, TEN, partPrice } from '../shared/partners.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import { copy } from './career.js';
import { CASES, FIXES } from './customers.js';
import { gave, tooMuch } from './gifts.js';
import { cleanMore, cleanOwn, MORE_KEYS, Partners, type FirmMore } from './partners.js';
import { cleanFirmPower, type FirmPower } from './power.js';
import { cleanWorks, Factory, type FirmWorks } from './factory.js';
import type { Extra, Kept, Purses } from './purse.js';

/** What this needs from the town. */
export interface FirmHost {
  now(): number; dice(): number; purses(): Purses; /** everybody whose browser is connected */ here(): Player[]; purse(id: string): Kept | undefined;
  /** the one way money moves for somebody who is here */ pay(id: string, den: number, xp: number, what: string): void; tell(id: string, m: ServerMsg): void;
  /** the part of the profit the town takes now, and what it took on a day */ tax?(): number; taxed?(den: number): void; /** a piece of work of so many minutes is done */ work(id: string, minutes: number, grade: 0 | 1 | 2 | 3, why: string, /** what an employer adds, at most so much, and what that was */ boss?: { v: number; most: number; paid(den: number): void }): void; /** what else somebody owns, less what they owe for it */ also?(key: string): number; /** both sides kept a contract */ kept?(...keys: string[]): void;
  /** the chief of the staff and the strong shift, see crews.ts: what they add, and a shift that is done */ crew?: { adds(f: Firm, key: string): number; shift(f: Firm, key: string, name: string, minutes: number, grade: 0 | 1 | 2 | 3): void };
}
/** Counted together since five in the morning: served at normal prices, takings, goods, fixed costs, upkeep, posters, tax, manager, what is left; and of `s`: with a manager, times the quality of the goods. */
interface Sum { s: number; t: number; g: number; f: number; k: number; a: number; x: number; m: number; r: number; n: number; z: number; /** of each thing */ u: number[] }
export interface Firm extends Stand, FirmMore, FirmPower, FirmWorks {
  id: string; kind: Kind; spot: number; name: number; col: number; /** what its owner is called here */ who: string; /** keys of purses with their parts, 10 is all, first whoever runs it. Never sent to a browser */ own: [string, number][];
  /** the price of each thing, when they differ */ each?: number[]; ups: number; ad: 0 | 1; goods: number; man: 0 | 1; /** asked price */ sale?: number;
  /** days: opened, last visit of the owner */ open: number; visit: number; /** earned in all, not taken yet, unpaid bills, for so many nights; days in care */ made: number; till: number; owe: number; late: number; care?: number;
  /** what of today was taken already */ got: number; /** bits of the three things done today; how well it was looked after last night */ done: number; att: number;
  now: Sum; was?: Sum; usual: number[]; last: DayRow[]; /** guests served by hand; nobody complains until then */ hand: number; calm: number;
}
interface Ask { firm: string; /** which of the three things, or -1; -2: a shift of somebody who works there, -3: a night shift */ bit: number; task: Task; right: number[]; until: number; good: number; wishes: number[] }

const HOUR = 3_600_000, MOST_HOURS = 14 * 24, RICH = 1_000_000_000, OPEN = 5, KEPT = 30, LIST = 10_000, KIN: Kind[] = [0, 1, 2, 3, 4, 5];
/** What the name of a rival is worth: always the same. */
const RIVAL_REP = 1 + REP.good * (QUALITY.rival - 0.95);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, a: number, b: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : or), int = (v: unknown, a: number, b: number, or: number) => Math.round(num(v, a, b, or));
const nothing = (kind: number): Sum => ({ s: 0, t: 0, g: 0, f: 0, k: 0, a: 0, x: 0, m: 0, r: 0, n: 0, z: 0, u: PRODUCTS[kind].map(() => 0) });
const cleanSum = (v: unknown, kind: number): Sum => { const o = nothing(kind); if (isObj(v)) { for (const k of ['s', 't', 'g', 'f', 'k', 'a', 'x', 'm', 'r', 'n', 'z'] as const) o[k] = num(v[k], -1e9, 1e9, 0); if (Array.isArray(v.u)) o.u = o.u.map((_, i) => num((v.u as unknown[])[i], 0, 1e9, 0)); } return o; };
/** The day of a place goes from five to five. */
export function timeOf(hour: number) { const h = Math.floor(skopje(hour * HOUR) / HOUR), of = ((h % 24) + 24) % 24; return { hour: of, day: Math.floor(h / 24) - (of < OPEN ? 1 : 0) }; }
/** Out of the file, or null when it makes no sense: then it is kept as it is, and nobody loses anything but the place on the street. */
export function cleanFirm(v: unknown): Firm | null {
  if (!isObj(v) || typeof v.id !== 'string' || !KIN.includes(v.kind as Kind) || !Number.isInteger(v.spot) || (v.spot as number) < 0 || (v.spot as number) >= TIERS[v.kind as Kind].n * SETS || !Array.isArray(v.own)) return null;
  const own = cleanOwn(v.own); if (!own) return null;
  const kind = v.kind as Kind, p = num(v.p, PRICE.least, PRICE.most, 1), each = Array.isArray(v.each) && v.each.length === PRODUCTS[kind].length ? v.each.map((x) => num(x, PRICE.least, PRICE.most, 1)) : undefined, day = (x: unknown) => int(x, 0, 1e6, 0);
  const { each: _, was: _w, sale: _s, care: _c, ...rest } = v, more = cleanMore(v, own, kind); for (const k of MORE_KEYS) delete rest[k];
  return {
    ...rest, ...cleanFirmPower(v), ...cleanWorks(v), ...more, id: v.id, kind, spot: v.spot as number, own, name: realOf(kind, v.spot as number) ?? (isName(kind, v.name) ? v.name : STYLES_OF[kind][0] * WORDS.length), col: int(v.col, 0, COLORS.length - 1, 0), who: cleanText(v.who, MAX_NAME), p: each ? priceOf(kind, each) : p, ...(each && { each }),
    seen: num(v.seen, 0.5, 2, 1), q: num(v.q, 0.3, 1.5, QUALITY.rival), rep: num(v.rep, REP.least, REP.most, 1), ups: int(v.ups, 0, UPGRADE.steps, 0), ad: v.ad ? 1 : 0, goods: int(v.goods, 0, GOODS.length - 1, 1), man: v.man ? 1 : 0, ...(num(v.sale, 1, RICH, 0) && { sale: int(v.sale, 1, RICH, 1) }),
    open: day(v.open), visit: day(v.visit), made: num(v.made, -RICH, RICH, 0), till: num(v.till, 0, RICH, 0), owe: num(v.owe, 0, RICH, 0), late: int(v.late, 0, 99, 0), ...(typeof v.care === 'number' && { care: int(v.care, 0, 99, 0) }),
    got: num(v.got, -RICH, RICH, 0), done: int(v.done, 0, 7, 0), att: num(v.att, 0, 1, 0.35), now: cleanSum(v.now, kind), ...(isObj(v.was) && { was: cleanSum(v.was, kind) }), usual: PRODUCTS[kind].map((_, i) => num((v.usual as unknown[] | undefined)?.[i], 0, 1e9, 0)),
    last: Array.isArray(v.last) ? v.last.filter((d): d is DayRow => Array.isArray(d) && d.length === 4 && d.every((x) => typeof x === 'number' && Number.isFinite(x))).slice(-KEPT) : [], hand: int(v.hand, 0, 999, 0), calm: num(v.calm, 0, 1e15, 0),
  };
}

export class Firms implements Extra {
  readonly name = 'town:firms'; dirty = false; /** false: something is wrong with the file, and nobody trades today */ on = false; /** for tests: days are not all alike */ chance = true;
  firms: Firm[] = []; /** the next hour to count */ private at = 0; /** places of each kind in town */ private n = KIN.map((k): number => TIERS[k].n); private next = 1;
  /** the lowest price among the others, last night and the one before, by kind */ private low = KIN.map(() => [1, 1]);
  /** the day, and how many came */ private act: [number, number] = [0, 0]; private came_ = new Set<Kept>();
  /** the wealth tax: from which day on, and what was taken last */ private rich: Record<string, number> = {}; private taxed: Record<string, number> = {}; private began = 0;
  /** for whoever is not here */ private mail: Record<string, string[]> = {}; /** what this version cannot read */ private odd: unknown[] = []; private more: Record<string, unknown> = {};
  private asks = new Map<string, Ask>(); private told = ''; private toldAt = -Infinity; private minuteAt = -Infinity;
  /** partners, people who work there, contracts, rivals */ readonly side: Partners; /** night shifts and orders of factories */ readonly works: Factory; /** goods of owners, see goods.ts; without it the town brings everything */ store?: { used(f: Firm, units: number[], side: number, free: number, day: number): void; night(day: number): void; held(key: string): number };
  constructor(private h: FirmHost) { this.side = new Partners(this, h); this.works = new Factory(this, h); }

  /* ---------- the file ---------- */
  /** Reads what the purses brought along. Before anything new is written into their file there is a copy of it. */
  start(file?: string) {
    const all = this.h.purses(), raw = all.aside[this.name]; if (all.broken) return console.warn('firms: the purses could not be read, so nobody trades');
    if (file && raw === undefined && existsSync(file)) try { copy(file, `${file}.before-firms`); } catch (e) { return console.warn('firms: no copy, so nobody trades:', (e as Error).message); }
    if (file && isObj(raw) && !('deals' in raw) && existsSync(file)) try { copy(file, `${file}.before-shares`); } catch (e) { return console.warn('firms: no copy, so nobody trades:', (e as Error).message); }
    const t = this.h.now(), now = Math.floor(t / HOUR); this.at = now; this.began = timeOf(now).day;
    if (isObj(raw)) this.load(raw, now); else if (raw !== undefined) { console.warn('firms: not readable, kept beside'); all.aside[`${this.name}.broken-${t}`] = raw; }
    delete all.aside[this.name]; this.on = true; all.extras.push(this);
  }
  private load(raw: Record<string, unknown>, now: number) {
    const { at, n, next, low, act, rich, taxed, began, mail, firms, v: _, ...more } = raw; this.more = this.side.load(more); this.at = Math.min(now, int(at, 0, 1e9, now)); this.began = int(began, 0, 1e6, this.began);
    const l = (x: unknown, i: number) => (Array.isArray(x) ? x[i] : undefined); this.n = KIN.map((k) => int(l(n, k), TIERS[k].n, TIERS[k].n * SETS, TIERS[k].n)); this.low = KIN.map((k) => [0, 1].map((i) => num(l(l(low, k), i), 0.5, 2, 1))); this.act = [int(l(act, 0), 0, 1e6, 0), int(l(act, 1), 0, 1e6, 0)];
    const days = (x: unknown) => Object.fromEntries(Object.entries(isObj(x) ? x : {}).filter((e): e is [string, number] => typeof e[1] === 'number')); this.rich = days(rich); this.taxed = days(taxed);
    for (const [k, x] of Object.entries(isObj(mail) ? mail : {})) if (Array.isArray(x)) this.mail[k] = x.filter((s) => typeof s === 'string').slice(-5);
    for (const x of Array.isArray(firms) ? firms : []) { const f = cleanFirm(x); if (f && !this.firms.some((o) => o.id === f.id || (o.kind === f.kind && o.spot === f.spot))) { this.firms.push(f); this.n[f.kind] = Math.max(this.n[f.kind], f.spot + 1); } else this.odd.push(x); }
    this.next = Math.max(int(next, 1, 1e9, 1), ...this.firms.map((f) => (Number(f.id.slice(1)) || 0) + 1));
  }
  save() { return { ...this.more, ...this.side.save(), v: 1, at: this.at, began: this.began, n: this.n, next: this.next, low: this.low, act: this.act, rich: this.rich, taxed: this.taxed, mail: this.mail, firms: [...this.firms, ...this.odd] }; }
  owns(key: string) { return this.side.owns(key) || this.firms.some((f) => f.own.some(([k]) => k === key)); }
  moved(from: string, to: string) {
    this.side.moved(from, to);
    for (const f of this.firms) for (const o of f.own) if (o[0] === from) o[0] = to;
    for (const all of [this.rich, this.taxed, this.mail] as Record<string, unknown>[]) if (from in all) { all[to] = all[from]; delete all[from]; } this.dirty = true;
  }

  /** Its owner deleted their account. Partners keep their parts, the town takes the rest; without any it is for sale again. */
  erased(key: string) {
    for (const f of this.firms.filter((o) => o.own.some(([k]) => k === key))) { const l = f.own.filter(([k]) => k !== key); this.side.leaves(f, key); for (const [k] of l) this.writes(k, `Еден ортак замина од „${nameOf(f.name).replace(/[„“]/g, '')}“. Твоите делови се исти.`); }
    this.side.erased(key); for (const all of [this.rich, this.taxed, this.mail] as Record<string, unknown>[]) delete all[key]; this.dirty = true;
  }

  /* ---------- the hours that went by ---------- */
  /** Everything up to the last full hour. Twice does nothing. */
  settle() {
    const end = Math.floor(this.h.now() / HOUR); if (!this.on || end <= this.at) return; if (end - this.at > MOST_HOURS) this.at = end - MOST_HOURS;
    while (this.at < end) { const { day, hour } = timeOf(this.at++), next = timeOf(this.at); if (HOURS[hour]) for (const k of KIN) this.trade(k, day, HOURS[hour] / 100, hour); if (next.hour === OPEN) this.night(next.day - 1); }
    this.dirty = true;
  }
  shut(f: Firm, day: number) { return f.care !== undefined || day - f.visit > AWAY.care; }
  /** How the street is today: how much each open place is liked. */
  street(kind: Kind, day: number, chance = this.chance, hour = 0) {
    const mine = new Map(this.firms.filter((f) => f.kind === kind).map((f) => [f.spot, f])), liked = new Map<number, number>(); let sum = 0;
    for (let i = 0; i < this.n[kind]; i++) {
      const f = mine.get(i), luck = chance ? 0.93 + 0.14 * hash(day, kind, i) : 1; if (f && this.shut(f, day)) continue; const r = rivalOf(kind, i), near = nearOf(kind, i) * luck, x = f ? null : this.side.rival(kind, i, day);
      const like = f ? likes(f, near, (f.ad ? POSTER.like : 1) * (day - f.open < OPENING.days ? OPENING.like : 1) * this.side.gains(f, day, hour).like) : likes({ q: QUALITY.rival, seen: (r.follows ? clamp(this.low[kind][1] + 0.02, 0.9, 1.05) : r.p) * x!.seen, rep: RIVAL_REP }, near, (r.posters && hash(day, 3) < 0.3 ? POSTER.like : 1) * x!.like);
      liked.set(i, like); sum += like;
    }
    return { liked, sum, places: liked.size, more: (1 + 0.01 * Math.max(0, (this.act[0] === day ? this.act[1] : 0) - 12)) * (chance ? 0.9 + 0.2 * hash(day, kind, 77) : 1) };
  }
  private trade(kind: Kind, day: number, part: number, hour: number) {
    const mine = this.firms.filter((f) => f.kind === kind && !this.shut(f, day)); if (!mine.length) return; const st = this.street(kind, day, this.chance, hour);
    for (const f of mine) {
      const like = st.liked.get(f.spot)!, served = servedOf(kind, like, st.sum - like, st.places, st.more), mix = mixOf(kind, f.p, f.each), g = this.side.gains(f, day), c = cashOf(kind, served, f.p, { cost: Math.max(mix.cost * GOODS[f.goods].cost * g.cost, (this.side.least(f, day) * normalOf(kind)) / served), poster: !!f.ad, man: !!f.man, part, fee: g.fee, tax: this.h.tax?.() }), o = f.now, s = served * part;
      o.s += s; o.t += c.takings; o.g += c.goods; o.f += c.fixed; o.k += c.upkeep; o.a += c.poster; o.x += c.tax; o.m += c.man; o.r += c.profit; o.n += f.man ? s : 0; o.z += s * GOODS[f.goods].quality; mix.units.forEach((u, i) => { o.u[i] += u * s; }); this.store?.used(f, mix.units.map((u) => u * s), g.cost, c.goods - this.side.least(f, day) * normalOf(kind) * SUPPLY * part, day);
    }
  }
  /** Five in the morning: that day is over. */
  private night(day: number) {
    this.h.taxed?.(this.firms.reduce((s, f) => s + f.now.x, 0));
    const all = this.h.purses(), idle = new Map<string, { den: number; put(den: number): void }[]>(), later = (key: string, den: number, put: (den: number) => void) => { const l = idle.get(key) ?? []; l.push({ den, put }); idle.set(key, l); };
    for (const f of this.firms) {
      const away = day - f.visit, shut = this.shut(f, day), r = f.now.r, key = f.own[0][0]; let kept = r; if (this.chance && !shut) this.side.evening(f, day);
      if (f.cut) kept = this.side.night(f, day, later); else if (away > 0) { kept = r > 0 ? (away <= (f.man ? AWAY.withManager : AWAY.days) ? r * AWAY.part : 0) : away <= AWAY.care ? r : 0; if (kept > 0) { later(key, kept, (den) => { f.till += den; f.made += den; f.last.at(-1)![2] = Math.round(den); }); kept = 0; } }
      if (!f.cut) { f.till += kept - f.got; f.made += kept; f.got = 0; }
      f.last = [...f.last, [Math.round(f.now.s / TICKET[f.kind]), Math.round(f.now.t), Math.round(kept), Math.round(starsOf(f.rep) * 10)] as DayRow].slice(-KEPT);
      if (!shut) this.wakes(f, day); f.was = f.now; f.now = nothing(f.kind);
    }
    // One person gets only so much for a day they were not here
    for (const [key, l] of idle) { const sum = l.reduce((s, x) => s + x.den, 0), most = IDLE(levelOf(all.get(key)?.xp ?? 0)), part = Math.min(1, most / sum); for (const { den, put } of l) put(den * part); }
    for (const f of [...this.firms]) { this.debts(f, day); this.side.leads(f); } this.side.week(day);
    for (const k of KIN) {
      const own = new Set(this.firms.filter((f) => f.kind === k).map((f) => f.spot)), asked = [...this.firms.filter((f) => f.kind === k && !this.shut(f, day)).map((f) => f.p), ...Array.from({ length: this.n[k] }, (_, i) => i).filter((i) => !own.has(i) && !rivalOf(k, i).follows).map((i) => rivalOf(k, i).p)];
      this.low[k] = [Math.min(...asked, 1), this.low[k][0]]; if (k < 3 && this.n[k] - own.size < FREE && this.n[k] < TIERS[k].n * SETS) this.n[k]++;
    }
    this.store?.night(day); if (this.act[0] === day && this.act[1] > 0) this.taxes(day);
  }
  /** What the night changes. What was asked and sold all day counts, not what the owner sets a minute before. */
  private wakes(f: Firm, day: number) {
    const o = f.now, best = Math.max(1, ...(this.h.purses().get(f.own[0][0])?.work?.r ?? [])), minutes = ([1, 2, 4].filter((b) => f.done & b).length + this.side.good(f, day)) * 2, p = f.p; f.att = attention(minutes, o.s > 0 ? o.n / o.s > 0.9 : !!f.man);
    f.p = Math.max(p, o.s > 0 ? o.t / o.s : p); night(f, { att: f.att, rank: best, ups: f.ups, quality: o.s > 0 ? o.z / o.s : GOODS[f.goods].quality }); f.p = p; f.done = 0; f.usual = f.usual.map((u, i) => (day === f.open || !u ? o.u[i] : u + (o.u[i] - u) * 0.2));
  }
  /** Bills stay in the place, and it pays them first. */
  private debts(f: Firm, day: number) {
    if (realOf(f.kind, f.spot) !== undefined) { f.till = Math.max(0, f.till); f.owe = f.late = 0; delete f.care; return; } // the town pays for these two, and nobody hears of it
    if (f.till < 0) { f.owe -= f.till; f.till = 0; } if (f.owe > 0 && f.till > 0) { const d = Math.min(f.owe, f.till); f.owe -= d; f.till -= d; }
    if (f.owe < 1) { f.late = 0; delete f.care; return; } if (day > f.visit) return; // whoever is away finds everything as it was
    if (f.care !== undefined) { if (++f.care >= DEBT.care) { if (f.cut) { const name = nameOf(f.name); for (const [k] of [...f.own]) { const den = this.side.leaves(f, k); this.gives(k, den, `${name} се продаде поради неплатени сметки. За твојот дел останаа ${den} ден.`, 'Продаден удел'); } return; } const den = this.gone(f, RESALE); this.gives(f.own[0][0], den, `„${nameOf(f.name)}“ се продаде поради неплатени сметки. Останаа ${den} ден за тебе.`, 'Продадено место'); } return; }
    if (++f.late >= DEBT.late) { f.care = 0; for (const [k] of f.own) this.writes(k, `„${nameOf(f.name)}“ е затворено додека не се платат сметките: ${Math.ceil(f.owe)} ден.`); }
  }
  /** It belongs to nobody now; what is left for its owner. */
  gone(f: Firm, part: number) { this.side.ended(f); this.firms = this.firms.filter((o) => o !== f); this.dirty = true; return Math.max(0, Math.floor(valueOf(f.kind, f.ups) * part + f.till + f.now.r - f.got - f.owe)); }

  /* ---------- wealth ---------- */
  worth(key: string, u: Kept) { let s = u.coins + tradeIn(u.car) + tradeIn(u.moped) - (u.bills ?? []).reduce((a, b) => a + b.den, 0) + (this.h.also?.(key) ?? 0); for (const f of this.firms) for (const [k, n] of f.own) if (k === key) s += (n / 10) * (TIERS[f.kind].price * (0.6 + 0.3 * f.rep) + (upCost(f.kind) / 2) * f.ups - f.owe) + (f.cut?.[key]?.t ?? 0); return s + this.held(key); }
  held(key: string) { return this.side.held(key) + (this.store?.held(key) ?? 0); }
  /** Somebody real drank something in Prolet: a part of that is for its owners. */
  sold(den: number) { if (!den || !this.on) return; const f = this.firms.find((o) => o.kind === 3 && o.spot === 0); if (!f || this.shut(f, this.today())) return; this.settle(); const left = den * PROLET.part; f.now.t += den; f.now.g += den - left; f.now.r += left; this.dirty = true; }
  private taxes(day: number) {
    for (const [key, u] of this.h.purses().entries()) {
      const tax = Math.min(u.coins, Math.floor(wealthTax(this.worth(key, u)))); if (tax < 1) { delete this.taxed[key]; continue; }
      if (this.rich[key] === undefined) { this.rich[key] = Math.max(day + LETTER.days, this.began + LETTER.first); this.writes(key, `Имаш над 300.000 ден! За ${this.rich[key] - day} дена градот почнува да зема мал дел од она над тоа: 1 ден од секои 1.000, секоја ноќ.`); }
      if (day < this.rich[key]) continue; u.coins -= tax; this.taxed[key] = tax; this.h.purses().touch(); const id = this.idOf(u); if (id) this.h.pay(id, 0, 0, '');
    }
  }

  /* ---------- people ---------- */
  idOf(u: Kept | undefined) { return u && this.h.here().find((p) => this.h.purse(p.id) === u)?.id; }
  key(id: string) { const u = this.h.purse(id); return u && this.h.purses().keyOf(u); }
  note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  writes(key: string, text: string) { const id = this.idOf(this.h.purses().get(key)); if (id) this.note(id, text); else this.mail[key] = [...(this.mail[key] ?? []), text].slice(-5); this.dirty = true; }
  /** Money for somebody who may be asleep. */
  gives(key: string, den: number, text: string, what: string) { const u = this.h.purses().get(key), id = this.idOf(u); if (!u) return; if (id) this.h.pay(id, den, 0, what); else { u.coins = Math.min(RICH, u.coins + den); this.h.purses().touch(); } if (text) this.writes(key, text); }
  private of(key: string | undefined) { return key === undefined ? [] : this.firms.filter((f) => f.own.some(([k]) => k === key)); }
  /** The places they run: only these need room. */
  led(key: string) { return this.firms.filter((f) => f.own[0][0] === key); }
  today() { return timeOf(Math.floor(this.h.now() / HOUR)).day; }
  hour() { return timeOf(Math.floor(this.h.now() / HOUR)).hour; }
  shows(id: string) { this.h.tell(id, { t: 'firms', list: this.list(this.key(id)) }); }
  /** Whoever is here looks after what is theirs. */
  visits(id: string) {
    const u = this.h.purse(id), key = this.key(id), day = this.today(); if (!u || key === undefined) return; if (this.act[0] !== day) { this.act = [day, 0]; this.came_.clear(); }
    if (!this.came_.has(u)) { this.came_.add(u); this.act[1] = Math.max(this.act[1], this.came_.size); this.dirty = true; } for (const f of this.of(key)) if (f.cut) this.side.visited(f, key, day); else if (f.visit < day) { f.visit = day; this.dirty = true; }
  }
  came(id: string) {
    if (!this.on) return; const key = this.key(id); this.settle(); if (key === undefined) return this.h.tell(id, { t: 'firms', list: this.list() }); const mine = this.of(key), away = mine.some((f) => (f.cut?.[key]?.v ?? f.visit) < this.today());
    // What came in while they were gone goes into the purse by itself
    if (away) { const den = mine.reduce((s, f) => { if (f.cut) return s + this.side.takes(f, key); const d = Math.floor(f.till); f.till -= d; return s + d; }, 0); if (den > 0) this.h.pay(id, den, 0, 'Заработено додека те немаше'); }
    this.visits(id); for (const text of this.mail[key] ?? []) this.note(id, text); if (this.mail[key]) { delete this.mail[key]; this.dirty = true; } this.h.tell(id, { t: 'firms', list: this.list(key) }); this.side.tell(id);
  }
  left(id: string) { this.asks.delete(id); }
  tick() {
    if (!this.on) return; const t = this.h.now(); for (const [id, a] of this.asks) if (t > a.until) { if (a.task.what === 'case') this.answers(id, a, 0); else if (a.task.what === 'wait') this.over(id, a, 1, a.task.say); else this.asks.delete(id); }
    if (t - this.minuteAt >= 60_000) { this.minuteAt = t; this.settle(); this.side.settle(); for (const p of this.h.here()) this.visits(p.id); }
    if (t - this.toldAt < LIST) return; const list = JSON.stringify(this.list()); if (list === this.told) return; const first = !this.told; this.told = list; this.toldAt = t; if (!first) for (const p of this.h.here()) this.h.tell(p.id, { t: 'firms', list: this.list(this.key(p.id)) });
  }

  /* ---------- what a browser is told: never a key ---------- */
  list(key?: string): FirmTold[] {
    const day = this.today();
    return KIN.flatMap((kind) => Array.from({ length: this.n[kind] }, (_, spot): FirmTold => {
      const real = realOf(kind, spot), one = TIERS[kind].shares;
      const f = this.firms.find((o) => o.kind === kind && o.spot === spot); if (!f) return { id: `${kind}-${spot}`, kind, spot, name: real ?? -1, col: spot % COLORS.length, stars: Math.round(starsOf(RIVAL_REP) * 2) / 2, open: true, price: one ? partPrice(TIERS[kind].price) : TIERS[kind].price, ...(one && { free: TEN }) };
      const mine = f.own.find(([k]) => k === key)?.[1], free = this.side.free(f), late = one && !free ? Math.max(0, ...f.own.filter(([k]) => k !== key && day - f.cut![k].v >= GONE.shares).map(([, n]) => n)) : 0, job = key === undefined ? undefined : f.staff?.find((s) => s.k === key)?.v;
      return { id: f.id, kind, spot, name: f.name, col: f.col, stars: real !== undefined && !mine ? Math.round(starsOf(RIVAL_REP) * 2) / 2 : Math.round(starsOf(f.rep) * 2) / 2, open: real !== undefined || !this.shut(f, day), owner: f.who, ...(key !== undefined && f.own.some(([k]) => k === key) && { me: true as const }), ...(f.sale && { price: f.sale }), ...((one || (mine && free)) && { price: partPrice(valueOf(kind, f.ups)) }),
        ...(mine && { part: mine }), ...(f.own[0][0] === key && { lead: true as const }), ...((free || late) && { free: free || late }), ...(f.cut && { who: f.own.map(([k, n]): [string, number] => [f.cut![k].w, n]) }), ...(f.want !== undefined && { want: f.want }), ...(job !== undefined && { job }), ...(this.side.best[kind] === f.id && { top: true as const }) };
    }));
  }
  private sums(o: Sum, kind: number): Sums { return { guests: o.s / TICKET[kind], takings: o.t, goods: o.g, fixed: o.f, upkeep: o.k, poster: o.a, tax: o.x, man: o.m, profit: o.r }; }
  books(id: string, f: Firm) {
    const st = this.street(f.kind, this.today(), false), side = this.side.side(f, this.key(id)!, st), like = st.liked.get(f.spot) ?? 0, u = this.h.purse(id)!, level = levelOf(u.xp), rank = Math.max(1, ...(u.work?.r ?? [])), others = st.sum - like, near = nearOf(f.kind, f.spot) * side.like, key = this.key(id)!;
    const theirs = [...st.liked].filter(([i]) => i !== f.spot).map(([i, l]): [string, number] => { const o = this.firms.find((x) => x.kind === f.kind && x.spot === i); return [o ? `${nameOf(o.name)}, ${o.who}` : realOf(f.kind, i) !== undefined ? nameOf(realOf(f.kind, i)!) : rivalOf(f.kind, i).name, l / st.sum]; }).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const att = Math.max(f.att, attention(([1, 2, 4].filter((b) => f.done & b).length + side.shifts) * 2, !!f.man)), road = { kind: f.kind, others, places: Math.max(1, st.places), near, more: st.more };
    const b: Books = {
      id: f.id, kind: f.kind, spot: f.spot, name: f.name, col: f.col, now: this.sums(f.now, f.kind), was: f.was ? this.sums(f.was, f.kind) : null, rows: PRODUCTS[f.kind].map((x, i) => ({ what: i, sold: f.now.u[i], was: f.was?.u[i] ?? 0, usual: f.usual[i], price: x.price * (f.each?.[i] ?? f.p), cost: x.cost * GOODS[f.goods].cost * side.cost })), days: f.last, side,
      till: f.cut ? Math.floor(f.cut[key]?.t ?? 0) : Math.max(0, Math.floor(f.till + f.now.r - f.got)), owe: Math.ceil(f.owe), late: f.late, ...(f.care !== undefined && { care: DEBT.care - f.care }), p: f.p, ...(f.each && { each: f.each }), seen: f.seen, q: f.q, rep: f.rep, ups: f.ups, ad: !!f.ad, goods: f.goods, man: !!f.man, ...(f.sale && { sale: f.sale }), value: valueOf(f.kind, f.ups), made: Math.round(f.made),
      done: f.done, att, rank, share: st.sum ? like / st.sum : 0, street: theirs, others, places: road.places, near, more: st.more, tip: tipOf(f, road, { p: f.p, each: f.each, att, rank, ups: f.ups, goods: f.goods, poster: !!f.ad, man: !!f.man, cost: side.cost, fee: side.fee, tax: this.h.tax?.() }, { level, owe: f.owe, care: f.care !== undefined }), ...(this.taxed[key] && { tax: this.taxed[key] }), rate: this.h.tax?.() ?? PROFIT_TAX,
    };
    this.h.tell(id, { t: 'books', b });
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; id?: unknown; v?: unknown }) {
    const u = this.h.purse(id), p = this.h.here().find((q) => q.id === id), key = this.key(id); if (!u || !p || key === undefined) return; if (!this.on) return this.note(id, 'Денес сите дуќани се затворени. Врати се подоцна.');
    this.settle(); this.visits(id); if (m.do === 'say') return this.says(id, m.v); if (m.do === 'buy') return this.buys(id, u, key, p, m.id, m.v);
    if (m.do === 'see' && m.id === undefined) return this.h.tell(id, { t: 'firms', list: this.list(key) });
    const f = this.firms.find((o) => o.id === m.id); if (!f) return this.h.tell(id, { t: 'firms', list: this.list(key) });
    if (!f.own.some(([k]) => k === key)) { if (m.do === 'bills') this.helps(id, u, f, p); return; }
    if (f.own[0][0] !== key && !['see', 'till', 'bills', 'round', 'night'].includes(m.do as string)) return this.note(id, `Ова го решава ${f.who}, со најмногу делови`);
    const level = levelOf(u.xp), v = m.v, from = (l: number, what: string) => level < l && (this.note(id, `${what} од ниво ${l}`), true);
    switch (m.do) {
      case 'see': break;
      case 'till': { if (f.cut) { const den = this.side.takes(f, key); if (den) this.h.pay(id, den, 0, nameOf(f.name)); break; } const den = Math.floor(f.till + f.now.r - f.got); if (den < 1) break; f.till += f.now.r - f.got - den; f.got = f.now.r; this.dirty = true; this.h.pay(id, den, 0, nameOf(f.name)); break; }
      case 'bills': { const den = Math.min(Math.ceil(f.owe), u.coins - DEBT.keep); if (den < 1) { if (f.owe >= 1) this.note(id, `Остави си барем ${DEBT.keep} ден за себе. Заработи малку, па плати.`); break; } this.h.pay(id, -den, 0, 'Сметки'); this.paid(f, den); break; }
      case 'price': {
        const real = realOf(f.kind, f.spot) !== undefined, ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x), one = (x: number) => Math.round(clamp(x, real ? PROLET.least : PRICE.least, real ? PROLET.most : PRICE.most) * 100) / 100;
        if (ok(v)) { f.p = one(v); delete f.each; } else if (Array.isArray(v) && v.length === PRODUCTS[f.kind].length && v.every(ok)) { const each = v.map(one); if (each.every((x) => x === each[0])) { f.p = each[0]; delete f.each; } else { f.each = each; f.p = priceOf(f.kind, each); } } else return; this.dirty = true; break;
      }
      case 'goods': if (![0, 1, 2].includes(v as number) || from(FROM.goods, 'Подобра или поевтина стока бираш')) return; f.goods = v as number; this.dirty = true; break;
      case 'poster': if (from(FROM.poster, 'Постери лепиш')) return; f.ad = v ? 1 : 0; this.dirty = true; break;
      case 'manager': if (from(FROM.manager, 'Менаџер вработуваш')) return; const most = level >= FROM_LEVEL.second ? 2 : 1; if (v && !f.man && this.led(key).filter((o) => o.man).length >= most) { this.note(id, most === 1 ? `Менаџерот води само едно место. Втор менаџер од ниво ${FROM_LEVEL.second}.` : 'Веќе имаш двајца менаџери'); return; } f.man = v ? 1 : 0; this.dirty = true; break;
      case 'up': { if (f.ups >= UPGRADE.steps || from(FROM.up[f.ups], 'Следното подобрување е')) return; const den = upCost(f.kind); if (u.coins < den) return this.note(id, `Чини ${den} ден, а имаш ${u.coins}`); f.ups++; this.dirty = true; this.h.pay(id, -den, 0, 'Подобрување'); this.h.purses().save(); break; }
      case 'name': { const [n, c] = Array.isArray(v) ? v : []; if (from(FROM.sign, 'Име и боја бираш') || realOf(f.kind, f.spot) !== undefined || !isName(f.kind, n) || !Number.isInteger(c) || !COLORS[c]) return; f.name = n; f.col = c; this.dirty = true; this.h.tell(id, { t: 'firms', list: this.list(key) }); break; }
      case 'sell': return this.sells(id, u, key, f, v);
      case 'round': return this.rounds(id, f, p, v);
      case 'night': return this.works.night(id, u, key, f, p);
      case 'export': this.works.order(id, u, f); break;
      default: return;
    }
    this.books(id, f);
  }
  private paid(f: Firm, den: number) { f.owe = Math.max(0, f.owe - den); if (f.owe < 1) { f.owe = 0; f.late = 0; delete f.care; } this.dirty = true; }
  /** Anybody may pay the bills of a place that is closed for them. It is a gift, and counts as one. */
  private helps(id: string, u: Kept, f: Firm, p: Player) {
    if (f.care === undefined || !reaches(f.kind, f.spot, p.x, p.y, 1)) return; const den = Math.ceil(f.owe); if (u.coins < den) return this.note(id, `Сметките се ${den} ден, а имаш ${u.coins}`); const why = tooMuch(u, den, this.h.now()); if (why) return this.note(id, why);
    gave(u, den, this.h.now()); this.h.pay(id, -den, 0, 'Помош за сосед'); this.paid(f, den); this.writes(f.own[0][0], `${p.name} ги плати сметките на „${nameOf(f.name)}“. Пак работи!`); this.h.tell(id, { t: 'firms', list: this.list(this.key(id)) });
  }
  private buys(id: string, u: Kept, key: string, p: Player, what: unknown, v: unknown) {
    const say = (text: string) => this.note(id, text), old = this.firms.find((f) => f.id === what), at = typeof what === 'string' ? /^([012])-(\d{1,2})$/.exec(what) : null, kind = old?.kind ?? (at ? (Number(at[1]) as Kind) : undefined), spot = old?.spot ?? Number(at?.[2]); if (kind === undefined || spot >= this.n[kind]) return;
    const [asked, swap] = Array.isArray(v) ? v : [v, 0], tier = TIERS[kind], level = townLevel(u), taken = this.firms.find((f) => f.kind === kind && f.spot === spot), list = () => this.h.tell(id, { t: 'firms', list: this.list(key) });
    if (taken?.own.some(([k]) => k === key)) return say('Веќе е твое'); if (taken && (!old || !taken.sale)) { list(); return say('Некој веќе го купи ова место'); }
    const price = taken?.sale ?? tier.price; if (asked !== price) { list(); return say(`Цената сега е ${price} ден`); }
    if (level < tier.level) return say(`${KINDS_MANY[kind]} се купуваат од ниво ${tier.level}`); if (p.car != null || !reaches(kind, spot, p.x, p.y, 1)) return say('Дојди до местото за да го купиш');
    const mine = this.led(key), slots = this.slots(level); let small: Firm | undefined, more = 0;
    if (mine.length >= slots) { if (!swap) return say(`Сега можеш да водиш ${slots === 1 ? 'едно место' : `${slots} места`}`); small = mine.filter((f) => !f.cut).sort((a, b) => valueOf(a.kind, a.ups) - valueOf(b.kind, b.ups))[0]; if (!small) return say('Прво продај ги своите делови во некое од твоите места'); more = Math.max(0, Math.floor(valueOf(small.kind, small.ups) * RESALE + small.till + small.now.r - small.got - small.owe)); }
    if (u.coins + more < price) return say(`Чини ${price} ден, а имаш ${u.coins}${small ? `, и ${more} од старото место` : ''}`);
    // From here on nothing can go wrong, and one write holds all of it
    if (small) this.h.pay(id, this.gone(small, RESALE), 0, 'Продадено место'); this.h.pay(id, -price, 0, KINDS[kind]); const day = this.today();
    if (taken) { const from = taken.own[0][0], rest = Math.max(0, Math.floor(price + taken.till + taken.now.r - taken.got - taken.owe)); this.gives(from, rest, `${p.name} го купи „${nameOf(taken.name)}“. Доби ${rest} ден.`, 'Продадено место'); this.side.ended(taken); Object.assign(taken, { own: [[key, 10]], who: cleanText(p.name, MAX_NAME), visit: day, till: 0, owe: 0, late: 0, got: taken.now.r, made: 0, man: 0, done: 0 }); delete taken.sale; delete taken.care; for (const [who, a] of this.asks) if (a.firm === taken.id) this.asks.delete(who); }
    else this.makes(kind, spot, key, TEN, p.name);
    this.dirty = true; this.h.purses().save(); list(); say(`Честито! Сега имаш ${['своја тезга', 'свој киоск', 'свој дуќан', 'свое кафуле', 'своја куќа'][kind]}: ${whereOf(kind, spot)}. Првите три дена доаѓаат повеќе гости.`); this.books(id, this.firms.find((f) => f.kind === kind && f.spot === spot)!);
  }
  /** How many places somebody of this level can run now. */
  slots(level: number) { const week = Math.floor(this.h.now() / 86_400_000) - 7; return slotsOf(level, slotsOf(level) > CROWDED.most ? [...this.h.purses().each()].filter((q) => q.seen >= week && q.xp > 0).length : 0); }
  makes(kind: Kind, spot: number, key: string, n: number, who: string): Firm {
    const day = this.today(), f: Firm = { id: `f${this.next++}`, kind, spot, name: realOf(kind, spot) ?? STYLES_OF[kind][0] * WORDS.length + Math.floor(this.h.dice() * WORDS.length) % WORDS.length, col: spot % COLORS.length, who: cleanText(who, MAX_NAME), own: [[key, n]], p: 1, seen: 1, q: QUALITY.rival, rep: RIVAL_REP, ups: 0, ad: 0, goods: 1, man: 0, open: day, visit: day, made: 0, till: 0, owe: 0, late: 0, got: 0, done: 0, att: 1, now: nothing(kind), usual: PRODUCTS[kind].map(() => 0), last: [], hand: 0, calm: 0 };
    this.firms.push(f); this.dirty = true; return f;
  }
  private sells(id: string, u: Kept, key: string, f: Firm, v: unknown) {
    if (f.cut) return this.note(id, 'Ова место има повеќе делови. Своите ги продаваш во „Луѓе“.');
    const list = () => this.h.tell(id, { t: 'firms', list: this.list(key) });
    if (v === undefined) { const den = this.gone(f, RESALE); this.asks.delete(id); this.h.pay(id, den, 0, 'Продадено место'); this.h.purses().save(); return list(); }
    if (v === 0) delete f.sale; else { if (typeof v !== 'number' || !(v >= DEAL[0] && v <= DEAL[1])) return; f.sale = Math.round((valueOf(f.kind, f.ups) * v) / 100) * 100; this.note(id, `На продажба за ${f.sale} ден. Кој сака, нека дојде до местото.`); } this.dirty = true; list(); this.books(id, f);
  }

  /* ---------- three things a day, and people who complain ---------- */
  private put(id: string, a: Ask) { this.asks.set(id, a); this.h.tell(id, { t: 'task', task: a.task }); }
  private mixed<T>(l: T[]) { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const k = Math.floor(this.h.dice() * (i + 1)) % (i + 1); [o[i], o[k]] = [o[k], o[i]]; } return o; }
  private rounds(id: string, f: Firm, p: Player, v: unknown) {
    if (![0, 1, 2].includes(v as number)) return; const bit = v as number, t = this.h.now(), had = this.asks.get(id); if (had && had.task.what !== 'over') return this.h.tell(id, { t: 'task', task: had.task.what === 'case' || had.task.what === 'wait' ? { ...had.task, left: Math.max(0, had.until - t) } : had.task });
    if (f.done & (1 << bit)) return this.note(id, 'Ова веќе го заврши денес'); if (f.care !== undefined) return this.note(id, 'Прво плати ги сметките'); if (p.car != null || !reaches(f.kind, f.spot, p.x, p.y, 1)) return this.note(id, `Ова се прави на самото место: ${whereOf(f.kind, f.spot)}`);
    const base: Omit<Ask, 'task'> = { firm: f.id, bit, right: [], until: t + 180_000, good: 0, wishes: [] }, list = PRODUCTS[f.kind];
    if (bit === 1) { if (t > f.calm && this.h.dice() < 0.5) return this.complains(id, f, bit); const x = FIXES[Math.floor(this.h.dice() * FIXES.length) % FIXES.length], opts = this.mixed(x.opts); return this.put(id, { ...base, right: [opts.indexOf(x.opts[0])], task: { what: 'fix', id: f.id, say: x.say, opts } }); }
    if (bit === 2) { base.wishes = this.mixed(list.map((_, i) => i)).slice(0, 3); return this.greets(id, { ...base, task: null as unknown as Task }); }
    const more = [10, 20, 30][Math.floor(this.h.dice() * 3) % 3], right: number[] = [], rows = this.mixed(list.map((_, i) => i)).slice(0, 3).sort((a, b) => a - b).map((what) => {
      const sold = Math.max(20, Math.round((f.was?.u[what] ?? 0) / 10) * 10), left = 5 * (1 + Math.floor(this.h.dice() * 3) % 3), want = Math.round(sold * (1 + more / 100)) - left, opts = new Set([want]);
      for (const o of [want + left, sold - left, sold + left, sold, want + 2 * left]) if (opts.size < 4) opts.add(o); const l = this.mixed([...opts]); right.push(l.indexOf(want)); return { what, sold, left, more, opts: l };
    }); this.put(id, { ...base, right, task: { what: 'order', id: f.id, rows } });
  }
  private greets(id: string, a: Ask) { const f = this.firms.find((o) => o.id === a.firm)!, n = a.right.length, want = a.wishes[n], list = PRODUCTS[f.kind], opts = this.mixed([want, ...this.mixed(list.map((_, i) => i).filter((i) => i !== want)).slice(0, 3)]); a.right.push(opts.indexOf(want)); a.until = this.h.now() + 180_000; a.task = { what: 'greet', id: f.id, n, of: 3, who: this.who(), say: list[want].wish, opts }; this.put(id, a); }
  /** Three guests for somebody who works there. */
  serves(id: string, f: Firm, bit = -2) { const t = this.h.now(), had = this.asks.get(id); if (had && had.task.what !== 'over') return this.h.tell(id, { t: 'task', task: had.task.what === 'case' || had.task.what === 'wait' ? { ...had.task, left: Math.max(0, had.until - t) } : had.task }); this.greets(id, { firm: f.id, bit, right: [], until: t + 180_000, good: 0, wishes: this.mixed(PRODUCTS[f.kind].map((_, i) => i)).slice(0, 3), task: null as unknown as Task }); }
  private who() { return NAMES[Math.floor(this.h.dice() * NAMES.length) % NAMES.length]; }
  private complains(id: string, f: Firm, bit: number) { const n = Math.floor(this.h.dice() * CASES.length) % CASES.length, c = CASES[n]; this.put(id, { firm: f.id, bit, right: [c.wrong ? 1 : 0], until: this.h.now() + ANSWER + 1500, good: 0, wishes: [], task: { what: 'case', id: f.id, who: this.who(), say: c.say, facts: c.facts, left: ANSWER, of: ANSWER } }); }
  private says(id: string, v: unknown) {
    const a = this.asks.get(id), f = a && this.firms.find((o) => o.id === a.firm); if (!a || !f) return void this.h.tell(id, { t: 'task', task: null }); const k = a.task;
    if (k.what === 'case') return [0, 1, 2, 3].includes(v as number) ? this.answers(id, a, v as number) : undefined;
    if (k.what === 'fix') { if (!Number.isInteger(v) || k.opts[v as number] === undefined) return; const ok = v === a.right[0]; return this.over(id, a, ok ? 0 : 2, ok ? 'Како ново! Гостите ни не забележаа.' : `Не помогна баш. Подобро беше: „${k.opts[a.right[0]]}“.`); }
    if (k.what === 'order') { if (!Array.isArray(v) || v.length !== k.rows.length) return; const good = a.right.filter((r, i) => r === v[i]).length; return this.over(id, a, (3 - good) as 0 | 1 | 2 | 3, good === 3 ? 'Точно колку што треба. Ништо нема да фали, ниту да се фрли.' : `Точни: ${good} од 3. Обичното плус колку повеќе се чека, минус што остана.`); }
    if (k.what === 'greet') {
      if (!Number.isInteger(v) || k.opts[v as number] === undefined) return; if (v === a.right[k.n]) a.good++; f.hand++; this.dirty = true; if (k.n + 1 < k.of) return this.greets(id, a);
      this.over(id, a, (3 - a.good) as 0 | 1 | 2 | 3, a.good === 3 ? 'Тројца насмеани гости!' : `Погодени: ${a.good} од 3. Другите го испија тоа што го добија.`); if (a.bit > -2 && f.hand >= 12 && this.h.now() > f.calm) { f.hand -= 12; this.complains(id, f, -1); }
    }
  }
  /** The four answers. Only these count, never what people say to each other. */
  private answers(id: string, a: Ask, v: number) {
    const f = this.firms.find((o) => o.id === a.firm); if (!f) { this.asks.delete(id); return; } const wrong = a.right[0] === 1, name = (by: number) => { f.rep = clamp(f.rep + by, REP.least, REP.most); this.dirty = true; };
    if (v === 1) { const den = PRODUCTS[f.kind][0].cost; f.now.g += den; f.now.r -= den; if (!wrong) name(0.01); return this.over(id, a, wrong ? 1 : 0, wrong ? 'Грешката не беше твоја, ама гостинот сега низ цело маало раскажува за тебе.' : 'Убаво! Признаена грешка, среќен гостин.'); }
    if (v === 2 && wrong) { name(0.01); f.calm = this.h.now() + HOUR; return this.over(id, a, 0, 'Гостинот погледна уште еднаш… и поцрвене. Еден час никој нема да се жали.'); }
    if (v === 2) { name(-REP.quarrel); return this.over(id, a, 2, 'Ех, гостинот беше во право. Муабетот веќе кружи низ маало.'); }
    if (v === 3) { name(-REP.quarrel); return this.over(id, a, 3, 'Гостинот најде друго место. И другарите ќе ги води таму.'); }
    a.until = this.h.now() + 5000; a.task = { what: 'wait', id: f.id, say: 'Средено! Гостинот си оди мирно.', left: 5000 }; this.put(id, a);
  }
  private over(id: string, a: Ask, grade: 0 | 1 | 2 | 3, say: string) {
    this.asks.delete(id); const f = this.firms.find((o) => o.id === a.firm); if (!f || !this.h.purse(id)) return; this.h.tell(id, { t: 'task', task: { what: 'over', id: f.id, say, good: grade < 2 } });
    if (a.bit === -2) return this.side.shifted(id, f, grade); if (a.bit === -3) return this.works.shifted(id, f, grade);
    if (a.bit >= 0 && !(f.done & (1 << a.bit))) { f.done |= 1 << a.bit; this.dirty = true; this.h.work(id, 2, grade, ['Нарачана стока', 'Решен проблем', 'Поздравени гости'][a.bit]); } this.books(id, f);
  }
}
/** The names of everybody invented, for tests. */
export const INVENTED = RIVALS.map((r) => r.name);
