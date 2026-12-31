/**
 * Goods of owners: a store room, a warehouse, trade between owners, a kitchen that delivers, and prices that move every morning. All of it is one more entry in the
 * file of the purses, in the same write. A place without a store works exactly as before: the town brings everything at the usual price.
 * Money comes in here only in three ways: a place pays for goods it really used, what it would have paid the town; the town takes goods back below any price they are
 * ever sold at; and the kitchen sells boxes to residents and to whoever orders by phone.
 */
import { existsSync } from 'node:fs';
import { AWAY, clamp, DEBT, hash, valueOf } from '../shared/economy.js';
import { FOOD_PRICES } from '../shared/food.js';
import { atShed, type FieldTold } from '../shared/field.js';
import { backFor, BACK, BOX, boxes, boxProfit, buysAt, COOL, costOf, DAYS, dealAt, eaten, freshOf, FROM_STORE, KITCHEN, LORRY_COST, moved, NEEDS, paysAt, REAL_PART, RENT, SPOILT, WARES, type GoodsTold, type Shelf } from '../shared/goods.js';
import { levelOf } from '../shared/levels.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import { copy } from './career.js';
import { Paddy } from './field.js';
import type { Firm, Firms } from './firms.js';
import type { Extra, Kept, Purses } from './purse.js';

export interface GoodsHost { now(): number; purses(): Purses; here(): Player[]; purse(id: string): Kept | undefined; pay(id: string, den: number, xp: number, what: string): void; tell(id: string, m: ServerMsg): void; all(m: FieldTold): void; firms(): Firms }
/** Ware, how much, the day it came, den paid for one. */
type Lot = [number, number, number, number];
export interface Store {
  /** a number others may see */ n: number; /** their name here */ w: string; l: Lot[]; /** den that wait for them */ till: number; saved: number; /** the day, saved and used on it */ day: [number, number, number]; /** last visit */ v: number; /** the one place it serves */ at?: string;
  house?: 1; cool?: 1; lorry?: 1; kit?: 1; /** boxes and den of the last day */ box?: [number, number]; /** offered to others */ ask?: number[]; /** what this version cannot read */ odd?: unknown[];
}
const RICH = 1_000_000_000, MOST = 100_000, KEPT = 14, LITTLE = 0.05;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), num = (v: unknown, a: number, b: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : or), whole = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && (v as number) >= a && (v as number) <= b;
const two = (n: number) => Math.round(n * 100) / 100, dots = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'), much = (n: number, w: number) => `${(n < 10 ? Math.round(n * 10) / 10 : Math.round(n)).toString().replace('.', ',')} ${WARES[w].unit}`;
const lotOk = (x: unknown): x is Lot => Array.isArray(x) && x.length === 4 && x.every((v) => typeof v === 'number' && Number.isFinite(v)) && whole(x[0], 0, WARES.length - 1) && x[1] > 0 && x[1] <= MOST && whole(x[2], 0, 1e6) && x[3] >= 0 && x[3] <= 10_000;
/** Out of the file, or null when it makes no sense. */
export function cleanStore(v: unknown): Store | null {
  if (!isObj(v) || !whole(v.n, 1, 1e9)) return null; const { l, odd, at, ask, box, day, house, cool, lorry, kit, ...more } = v, list = Array.isArray(l) ? l : [], strange = [...(Array.isArray(odd) ? odd : []), ...list.filter((x) => !lotOk(x))].slice(0, 200), pair = (x: unknown): [number, number] | undefined => (Array.isArray(x) && x.length === 2 ? [num(x[0], 0, 1e6, 0), num(x[1], -RICH, RICH, 0)] : undefined);
  return { ...more, n: v.n, w: cleanText(v.w, MAX_NAME), l: list.filter(lotOk).slice(0, 500), till: num(v.till, 0, RICH, 0), saved: num(v.saved, -RICH, RICH, 0), day: Array.isArray(day) ? [num(day[0], 0, 1e6, 0), num(day[1], -RICH, RICH, 0), num(day[2], 0, RICH, 0)] : [0, 0, 0], v: Math.round(num(v.v, 0, 1e6, 0)), ...(typeof at === 'string' && at.length < 40 && { at }), ...(!!house && { house: 1 as const }), ...(!!cool && { cool: 1 as const }), ...(!!lorry && { lorry: 1 as const }), ...(!!kit && { kit: 1 as const }), ...(pair(box) && { box: pair(box) }), ...(Array.isArray(ask) && { ask: [...new Set(ask.filter((w) => whole(w, 0, WARES.length - 1)))] }), ...(strange.length && { odd: strange }) };
}

export class Goods implements Extra {
  readonly name = 'town:goods'; dirty = false; on = false; stores: Record<string, Store> = {}; /** by ware: the price today, the last mornings, trade since then */ p = WARES.map((_, i) => 1 + Math.round((hash(i, 7) - 0.5) * 120) / 1000); was: number[][] = WARES.map(() => []); flow = WARES.map(() => 0);
  readonly paddy: Paddy; private odd: Record<string, unknown> = {}; private more: Record<string, unknown> = {}; private next = 1; private minuteAt = -Infinity;
  constructor(private h: GoodsHost) { this.paddy = new Paddy(() => h.now(), (m) => h.all(m)); }
  private get f() { return this.h.firms(); }

  /* ---------- the file ---------- */
  /** After the places: they ask here for goods. Without a copy of the file nothing changes for anybody. */
  start(file?: string) {
    const all = this.h.purses(), raw = all.aside[this.name]; if (all.broken || !this.f.on) return console.warn('goods: no places today, so no goods');
    if (file && raw === undefined && existsSync(file)) try { copy(file, `${file}.before-goods`); } catch (e) { return console.warn('goods: no copy, so the town brings everything:', (e as Error).message); }
    if (isObj(raw)) this.load(raw); else if (raw !== undefined) { console.warn('goods: not readable, kept beside'); all.aside[`${this.name}.broken-${this.h.now()}`] = raw; }
    delete all.aside[this.name]; this.on = true; all.extras.push(this); this.f.store = this;
  }
  private load(raw: Record<string, unknown>) {
    const { p, was, flow, stores, field, v: _, ...more } = raw, at = (x: unknown, i: number) => (Array.isArray(x) ? x[i] : undefined); this.more = more; this.p = WARES.map((_, i) => num(at(p, i), 0.8, 1.25, this.p[i])); this.was = WARES.map((_, i) => { const l = at(was, i); return Array.isArray(l) ? l.map((x) => num(x, 0.8, 1.25, 1)).slice(-KEPT) : []; }); this.flow = WARES.map((_, i) => num(at(flow, i), -1e9, 1e9, 0)); this.paddy.load(field);
    for (const [k, x] of Object.entries(isObj(stores) ? stores : {})) { if (k === '__proto__') continue; const s = cleanStore(x); if (s) this.stores[k] = s; else this.odd[k] = x; } this.next = 1 + Math.max(0, ...Object.values(this.stores).map((s) => s.n));
  }
  save() { this.paddy.dirty = false; return { ...this.more, v: 1, p: this.p, was: this.was, flow: this.flow.map(two), field: this.paddy.save(), stores: { ...this.odd, ...this.stores } }; }
  owns(key: string) { return key in this.stores || key in this.odd; }
  moved(from: string, to: string) { for (const all of [this.stores, this.odd] as Record<string, unknown>[]) if (from in all) { all[to] = all[from]; delete all[from]; } this.dirty = true; }
  /** Their account is deleted: their store and what they offered go, too. */
  erased(key: string) { delete this.stores[key]; delete this.odd[key]; this.dirty = true; }
  /** Once, for their worth: goods at what the town gives, money that waits, and half of a kitchen, a lorry and the cooling, like every upgrade. */
  held(key: string) { const s = this.stores[key]; return s ? Math.floor(s.l.reduce((a, [w, n]) => a + n * WARES[w].price * BACK, 0) + s.till) + ((s.kit ? KITCHEN.cost : 0) + (s.lorry ? LORRY_COST : 0) + (s.cool ? COOL.cost : 0)) / 2 : 0; }

  /* ---------- a store ---------- */
  private level(key: string) { return levelOf(this.h.purses().get(key)?.xp ?? 0); }
  /** Places they run that use goods, the biggest first. */
  private places(key: string) { return this.f.led(key).filter((f) => NEEDS[f.kind].some((n) => n > 0)).sort((a, b) => valueOf(b.kind, b.ups) - valueOf(a.kind, a.ups)); }
  /** Those that this store serves: one, and from a level on all of them. */
  private served(key: string, s?: Store) { const l = this.places(key); return this.level(key) >= FROM_STORE.all ? l : l.filter((f) => f.id === s?.at).concat(l).slice(0, 1); }
  private kitchens() { const day = this.f.today(); return Object.entries(this.stores).filter(([k, s]) => s.kit && day - s.v <= AWAY.care && this.served(k, s).some((f) => KITCHEN.kind.includes(f.kind) && !this.f.shut(f, day))); }
  private needs(key: string, s?: Store) { const l = this.served(key, s), box = s?.kit ? Math.min(KITCHEN.most, KITCHEN.street / Math.max(1, this.kitchens().length)) : 0; return WARES.map((x, w) => l.reduce((a, f) => a + NEEDS[f.kind][w], 0) + (box * (BOX.find(([b]) => b === w)?.[1] ?? 0)) / x.price); }
  private days(s?: Store) { return !s?.house ? DAYS.shelf : s.lorry ? DAYS.lorry : DAYS.house; }
  have(s: Store | undefined, w: number) { return s?.l.reduce((a, l) => (l[0] === w ? a + l[1] : a), 0) ?? 0; }
  private room(key: string, s: Store | undefined, w: number, need = this.needs(key, s)[w]) { return Math.max(0, two(need * this.days(s) - this.have(s, w))); }
  private store(key: string, who: string) { const s = (this.stores[key] ??= { n: this.next++, w: cleanText(who, MAX_NAME), l: [], till: 0, saved: 0, day: [this.f.today(), 0, 0], v: this.f.today() }); this.dirty = true; return s; }
  /** Out of the store, the oldest first. Gives what was taken, with its day and price. */
  private out(s: Store, w: number, n: number): Lot[] { const got: Lot[] = []; for (const l of [...s.l].filter((x) => x[0] === w).sort((a, b) => a[2] - b[2])) { if (n < 1e-9) break; const q = Math.min(n, l[1]); n -= q; l[1] -= q; got.push([w, q, l[2], l[3]]); } s.l = s.l.filter((l) => l[1] > 1e-6); this.dirty = true; return got; }
  private put(s: Store, w: number, n: number, day: number, cost: number) { const l = s.l.find((x) => x[0] === w && x[2] === day); if (l) { l[3] = (l[3] * l[1] + cost * n) / (l[1] + n); l[1] += n; } else s.l.push([w, n, day, cost]); this.dirty = true; }
  private saves(s: Store, day: number, paid: number, cost: number) { if (s.day[0] !== day) s.day = [day, 0, 0]; s.saved += paid - cost; s.day[1] += paid - cost; s.day[2] += paid; s.till += paid; }

  /* ---------- the places ask ---------- */
  /** One hour of a place: `den` of each thing sold at usual prices, what contracts take off, and what of its goods it need not buy elsewhere. */
  used(f: Firm, units: number[], side: number, free: number, day: number) {
    const key = f.own[0][0], s = this.stores[key]; if (!s?.l.length || !(free > 0) || !this.served(key, s).includes(f)) return; const pays = paysAt(f.goods, side);
    eaten(f.kind, units).forEach((den, w) => { if (!den || !this.have(s, w)) return; const q = Math.min(den / WARES[w].price, free / (WARES[w].price * pays)), got = this.out(s, w, q); let n = 0, cost = 0; for (const [, a, , c] of got) { n += a; cost += a * c; } const paid = n * WARES[w].price * pays; free -= paid; this.saves(s, day, paid, cost); });
  }
  /** Five in the morning, after the places. */
  night(day: number) {
    const cooks = this.kitchens(); cooks.forEach(([, s], i) => {
      const n = boxes(day, cooks.length, i); let own = 0, cost = 0; for (const [w, den] of BOX) for (const [, q, , c] of this.out(s, w, (n * den) / WARES[w].price)) { own += q * WARES[w].price; cost += q * c; }
      const left = boxProfit(n); this.saves(s, day, own, cost); s.till += left; s.box = [Math.round(n), Math.round(left)];
    });
    for (const [key, s] of Object.entries(this.stores)) {
      // Whoever is away long enough for the places to rest finds the goods as they were
      if (day - s.v > AWAY.care) { for (const l of s.l) l[2]++; continue; } const need = this.needs(key, s), bad: string[] = [], soon: string[] = [];
      WARES.forEach((x, w) => {
        const keeps = freshOf(w, !!s.cool && !!s.house); if (keeps === Infinity) return; const old = s.l.filter((l) => l[0] === w && day + 1 - l[2] >= keeps).reduce((a, l) => a + l[1], 0); if (old) { this.out(s, w, old); s.till += old * x.price * SPOILT; if (old > LITTLE) bad.push(`${x.name.toLowerCase()} ${much(old, w)}`); }
        // Two days before: only what the places will not use by then
        const late = s.l.filter((l) => l[0] === w && day + 1 - l[2] >= keeps - 2).reduce((a, l) => a + l[1], 0) - need[w] * 2; if (late > Math.max(0.2, need[w] * 0.1)) soon.push(`${x.name.toLowerCase()} ${much(late, w)}`);
      });
      if (bad.length) this.f.writes(key, `Се расипа: ${bad.join(', ')}. Соседот го зеде за прасињата и остави нешто ситно.`); if (soon.length) this.f.writes(key, `Внимавај, за два дена се расипува: ${soon.join(', ')}. Градот го откупува во „Стока“.`);
      if (s.house) { const u = this.h.purses().get(key), from = Math.min(s.till, RENT), rest = Math.ceil(RENT - from); if (rest > 0 && (!u || u.coins - rest < DEBT.keep)) { delete s.house; this.f.writes(key, 'Немаше за кирија, па магацинот се врати кај градот. Стоката ти е на полиците.'); } else { s.till -= from; if (rest > 0) this.f.gives(key, -rest, '', 'Кирија за магацин'); } }
    }
    this.p = this.p.map((p, w) => { this.was[w] = [...this.was[w], p].slice(-KEPT); return moved(p, day, w, this.flow[w], this.paddy.reaped); }); this.flow = WARES.map(() => 0); this.paddy.reaped = 0; this.dirty = true;
  }
  /** Somebody real ate what was ordered by phone: one of the kitchens cooked it. Nobody earns from their own order. */
  sold(food: number, by: Kept) { if (!this.on) return; const l = this.kitchens().filter(([k]) => this.h.purses().get(k) !== by); if (!l.length) return; const [key, s] = l[Math.floor(hash(Math.floor(this.h.now() / 1000), food) * l.length) % l.length], den = Math.floor((FOOD_PRICES[food] ?? 0) * REAL_PART); s.till += den; this.dirty = true; const id = this.f.idOf(this.h.purses().get(key)); if (id) this.f.note(id, `Вистинска нарачка од твојата кујна! Тебе ти остануваат ${den} ден.`); }

  /** Jars of ајвар that still fit on the shelves of a place of their own, `kilos` of greens each; and puts them there. */
  fits(id: string, kilos: number) { const key = this.f.key(id); return !this.on || key === undefined || !this.places(key).length ? 0 : Math.floor(this.room(key, this.stores[key], 5) / kilos + 1e-6); }
  shelve(id: string, n: number) { const key = this.f.key(id); if (key === undefined) return; this.put(this.store(key, this.h.here().find((p) => p.id === id)?.name ?? ''), 5, n, this.f.today(), 0); this.tell(id); }

  /* ---------- people ---------- */
  private visits(id: string) { const u = this.h.purse(id), key = this.f.key(id), s = key === undefined ? undefined : this.stores[key], day = this.f.today(); if (!u || !s) return; const name = cleanText(this.h.here().find((p) => p.id === id)?.name, MAX_NAME); if (s.v !== day || (name && s.w !== name)) { s.v = day; s.w = name || s.w; this.dirty = true; } const den = Math.floor(s.till); if (den > 0) { s.till -= den; this.dirty = true; this.h.pay(id, den, 0, 'Стока за твоето место'); } }
  came(id: string) { if (!this.on) return; this.h.tell(id, this.paddy.seen()); this.visits(id); this.tell(id); }
  tick() { if (!this.on) return; this.paddy.step(); if (this.paddy.dirty) this.dirty = true; const t = this.h.now(); if (t - this.minuteAt < 60_000) return; this.minuteAt = t; for (const p of this.h.here()) this.visits(p.id); }
  private terms(id: string, key: string, s?: Store) { const p = this.h.here().find((q) => q.id === id); return { direct: !!p && p.car == null && this.level(key) >= FROM_STORE.direct && atShed(p, 1), lorry: !!s?.lorry }; }
  tell(id: string) {
    const key = this.f.key(id); if (!this.on || key === undefined) return; const s = this.stores[key], at = this.served(key, s), need = this.needs(key, s), t = this.terms(id, key, s), day = this.f.today(), place = (f: Firm) => ({ id: f.id, kind: f.kind, spot: f.spot, name: f.name }), main = at[0], pays = main ? paysAt(main.goods, this.f.side.gains(main, day).cost) : 1;
    const shelves = WARES.map((x, w): Shelf => { const keeps = freshOf(w, !!s?.cool && !!s.house), old = s?.l.filter((l) => l[0] === w).sort((a, b) => a[2] - b[2])[0], ask = s?.ask?.includes(w); return { n: two(this.have(s, w)), need: two(need[w]), room: this.room(key, s, w, need[w]), price: x.price * buysAt(this.p[w], w, t), pays: x.price * pays, was: this.was[w].slice(-7), ...(old && keeps < Infinity && { bad: [Math.max(0, keeps - (day - old[2])), two(old[1])] as [number, number] }), ...(ask && { ask: true as const }) }; });
    const offers = Object.entries(this.stores).filter(([k]) => k !== key).flatMap(([, o]) => (o.ask ?? []).flatMap((w) => { const have = Math.floor(this.have(o, w) * 10) / 10; return have > 0 ? [{ n: o.n, who: o.w, ware: w, have, price: WARES[w].price * dealAt(this.p[w]) }] : []; })).slice(0, 40), now = s?.day[0] === day ? s.day : [0, 0, 0];
    const m: GoodsTold = { t: 'goods', ...(main && { at: place(main) }), all: this.level(key) >= FROM_STORE.all, places: this.places(key).map(place), shelves, offers, saved: Math.round(s?.saved ?? 0), today: Math.round(now[1]), used: Math.round(now[2]), house: !!s?.house, cool: !!s?.cool, lorry: !!s?.lorry, kitchen: !!s?.kit, boxes: s?.box ?? [0, 0], kitchens: this.kitchens().length, direct: t.direct }; this.h.tell(id, m);
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; id?: unknown; v?: unknown }) {
    const u = this.h.purse(id), p = this.h.here().find((q) => q.id === id), key = this.f.key(id), say = (t: string) => this.f.note(id, t); if (!u || !p || key === undefined) return; if (!this.on) return say('Денес нема набавка. Градот ти носи сè, како и секогаш.');
    this.f.settle(); this.visits(id); const level = levelOf(u.xp), v = m.v, l = Array.isArray(v) ? (v as unknown[]) : [], from = (n: number, what: string) => level < n && (say(`${what} од ниво ${n}`), true), had = this.stores[key], at = this.served(key, had);
    if (m.do === 'see') return this.tell(id); if (!at.length && m.do !== 'back') { say('Прво ти треба свое место: тезга, киоск, дуќан или кафуле'); return this.tell(id); }
    switch (m.do) {
      case 'at': { const f = this.places(key).find((o) => o.id === m.id); if (f) this.store(key, p.name).at = f.id; break; }
      case 'buy': {
        const [w, n, seen] = l; if (!whole(w, 0, WARES.length - 1) || typeof n !== 'number' || !(n > 0) || typeof seen !== 'number') return; const q = two(Math.min(n, this.room(key, had, w))); if (q < LITTLE) { say('Полиците се полни'); break; }
        const den = costOf(w, q, buysAt(this.p[w], w, this.terms(id, key, had))); if (den > seen) { say(`Цената сега е ${dots(den)} ден`); break; } if (u.coins < den) { say(`Чини ${dots(den)} ден, а имаш ${dots(u.coins)}`); break; } this.h.pay(id, -den, 0, `Стока: ${WARES[w].name.toLowerCase()}`); this.gets(key, p.name, w, q, den); break;
      }
      case 'fill': { // everything that is cheaper than what the places pay now, in one go
        if (from(FROM_STORE.all, 'Една набавка за сите места')) return; const pays = Math.min(...at.map((f) => paysAt(f.goods, this.f.side.gains(f, this.f.today()).cost))), terms = this.terms(id, key, had), list = WARES.flatMap((_, w) => { const part = buysAt(this.p[w], w, terms), q = this.room(key, had, w); return part < pays - 1e-9 && q >= LITTLE ? [{ w, q, den: costOf(w, q, part) }] : []; }), den = list.reduce((s, x) => s + x.den, 0);
        if (!list.length) { say('Денес ништо не е поевтино, или полиците се полни'); break; } if (typeof v !== 'number' || den > v * 1.03 + 5) { say(`Сè заедно сега чини ${dots(den)} ден`); break; } if (u.coins < den) { say(`Чини ${dots(den)} ден, а имаш ${dots(u.coins)}`); break; } this.h.pay(id, -den, 0, 'Стока за сите места'); for (const x of list) this.gets(key, p.name, x.w, x.q, x.den); break;
      }
      case 'back': { const w = l[0] ?? v; if (!whole(w, 0, WARES.length - 1) || !had) return; const n = this.have(had, w), den = backFor(w, n); if (n <= 0) break; const cost = this.out(had, w, n).reduce((s, x) => s + x[1] * x[3], 0); had.saved += den - cost; this.flow[w] -= n * WARES[w].price; if (den) this.h.pay(id, den, 0, `Откуп: ${WARES[w].name.toLowerCase()}`); break; }
      case 'ask': { const w = v; if (from(FROM_STORE.sell, 'Стока на други газди продаваш') || !whole(w, 0, WARES.length - 1)) return; const s = this.store(key, p.name); s.ask = s.ask?.includes(w) ? s.ask.filter((x) => x !== w) : [...(s.ask ?? []), w]; break; }
      case 'deal': this.deals(id, u, key, p, l); break;
      case 'house': { if (from(FROM_STORE.house, 'Мал магацин')) return; const s = this.store(key, p.name); if (s.house) delete s.house; else { if (u.coins < RENT + DEBT.keep) { say('Остави си нешто и за кирија'); break; } s.house = 1; } break; }
      case 'cool': case 'lorry': case 'kitchen': {
        const k = m.do === 'kitchen' ? 'kit' : m.do, cost = { cool: COOL.cost, lorry: LORRY_COST, kit: KITCHEN.cost }[k]; if (had?.[k]) break; if (from({ cool: FROM_STORE.house, lorry: FROM_STORE.lorry, kit: FROM_STORE.kitchen }[k], { cool: 'Ладилник во магацинот', lorry: 'Свој камион', kit: 'Своја кујна за достава' }[k])) return;
        if (k !== 'kit' && !had?.house) { say('Прво изнајми магацин'); break; } if (k === 'kit' && !at.some((f) => KITCHEN.kind.includes(f.kind))) { say('Кујна за достава се отвора во дуќан или кафуле'); break; } if (u.coins < cost) { say(`Чини ${dots(cost)} ден, а имаш ${dots(u.coins)}`); break; }
        this.h.pay(id, -cost, 0, { cool: 'Ладилник', lorry: 'Камион', kit: 'Кујна за достава' }[k]); this.store(key, p.name)[k] = 1; break;
      }
      default: return;
    }
    this.h.purses().save(); this.tell(id);
  }
  private gets(key: string, who: string, w: number, n: number, den: number) { this.put(this.store(key, who), w, n, this.f.today(), den / n); this.flow[w] += n * WARES[w].price; }
  /** From one owner to another, at the price of today. The goods stay as old as they are. */
  private deals(id: string, u: Kept, key: string, p: Player, l: unknown[]) {
    const [no, w, n, seen] = l, say = (t: string) => this.f.note(id, t), found = Object.entries(this.stores).find(([, s]) => s.n === no); if (!found || found[0] === key || !whole(w, 0, WARES.length - 1) || typeof n !== 'number' || !(n > 0) || typeof seen !== 'number') return; const [seller, s] = found; if (!s.ask?.includes(w)) return say('Веќе не се продава');
    const q = two(Math.min(n, this.have(s, w), this.room(key, this.stores[key], w))); if (q < LITTLE) return say(this.have(s, w) < LITTLE ? 'Веќе е продадено' : 'Полиците се полни'); const den = costOf(w, q, dealAt(this.p[w])); if (den > seen) return say(`Цената сега е ${dots(den)} ден`); if (u.coins < den) return say(`Чини ${dots(den)} ден, а имаш ${dots(u.coins)}`);
    this.h.pay(id, -den, 0, `Стока од ${s.w}`); let cost = 0; const mine = this.store(key, p.name); for (const [, a, day, c] of this.out(s, w, q)) { cost += a * c; this.put(mine, w, a, day, den / q); } s.saved += den - cost; this.f.gives(seller, den, `${p.name} купи ${much(q, w)} ${WARES[w].name.toLowerCase()} од тебе за ${dots(den)} ден.`, 'Продадена стока'); say(`Договорено! ${much(q, w)} се веќе на твоите полици.`); const other = this.f.idOf(this.h.purses().get(seller)); if (other) this.tell(other);
  }
}
