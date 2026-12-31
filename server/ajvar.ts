/** Who makes ајвар where: the stoves in town, the work on them, the jars that come out, and what the stall on the green market pays. The server counts all of it. */
import { A_DAY, AGAIN, BURNS, BURNT_MOST, COLD, GOOD, GRACE, HANDS, helped, HELPED, IDLE, KIT, LEAVES, missing, MOST, NEED, ownJars, PEEL, PEELS, PLACES, PRICE, REACH, RESTS, RIPE, ROAST, SOOTHES, STIR, TIRES, WOOD, XP, XP_POTS, type AjvarTold, type PotTold } from '../shared/ajvar.js';
import { ITEMS, STALLS, type ItemId } from '../shared/bag.js';
import { dayOf } from '../shared/clock.js';
import { BUYER, inMarket, marketStallAt, priceNow } from '../shared/market.js';
import { cleanText, MAX_NAME, type Player } from '../shared/protocol.js';
import { count, put, take } from './bag.js';
import type { Kept } from './purse.js';
import { OX, OY } from '../shared/size.js';

/** Where Prolet was on the map when stoves were kept without it: the map can grow to the north and west, a stove stays where it stands. */
const BEFORE: [number, number] = [368, 350];

/** Which day it is, jars brought to the stall or the own shop, pots that brought experience. */
export interface AjvarKept { d: number; n: number; m: number }
export const cleanAjvar = (v: unknown): AjvarKept | undefined => { const o = v as AjvarKept | null; return o && typeof o === 'object' && [o.d, o.n, o.m].every((x) => Number.isInteger(x) && x >= 0 && x < 1e6) ? { d: o.d, n: o.n, m: o.m } : undefined; };

export interface Yard {
  now(): number; dice(): number; mine(id: string): Player | undefined; /** what else keeps their hands busy, or undefined */ busy(id: string): string | undefined;
  purse(id: string): Kept | undefined; keyOf(u: Kept): string | undefined; at(key: string): Kept | undefined; /** who is here with this purse */ idOf(u: Kept): string | undefined;
  note(id: string, text: string): void; tell(id: string, m: AjvarTold): void; all(m: AjvarTold): void; near(p: { x: number; y: number }, m: AjvarTold): void; pay(id: string, den: number, xp: number, what: string): void; /** the bag is another one now */ bag(u: Kept): void;
  /** a good spot in front of somebody who looks that way */ spot(p: Player, look: number, taken: { x: number; y: number }[]): { x: number; y: number } | null;
  /** how many jars fit on the shelves of their own place, 0 without one; and puts them there */ fits(id: string): number; shelve(id: string, jars: number): void;
}
interface Pot { i: number; u: Kept; name: string; x: number; y: number; s: number; p: number; burn: number; lost: number; by?: string; stirred: number; fire: number; at: number; /** how much of all the work each of them did */ share: Map<Kept, number>; seen: string }
interface Hand { pot: number; tray?: number[]; tired: number; out: boolean; peel: number; wood: number }
const num = (v: unknown, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a), two = (v: number) => Math.round(v * 100) / 100;

export class Ajvar {
  dirty = false; private pots = new Map<number, Pot>(); private hands = new Map<string, Hand>(); private next = 1; private at = 0; private toldAt = 0;
  constructor(private h: Yard) {}

  /* ---------- kept over a restart ---------- */
  save() { this.dirty = false; return [...this.pots.values()].flatMap((q) => { const k = this.h.keyOf(q.u); return k ? [{ k, n: q.name, x: q.x, y: q.y, o: [OX, OY], s: q.s, p: two(q.p), b: two(q.burn), l: q.lost, h: [...q.share].flatMap(([u, n]) => { const w = this.h.keyOf(u); return w ? [[w, Math.round(n * 1e4) / 1e4]] : []; }) }] : []; }); }
  load(v: unknown) {
    if (!Array.isArray(v)) return;
    for (const o of v.slice(0, MOST) as Record<string, unknown>[]) {
      const u = typeof o?.k === 'string' ? this.h.at(o.k) : undefined; if (!u || typeof o.x !== 'number' || typeof o.y !== 'number' || !Number.isFinite(o.x + o.y) || !Number.isInteger(o.s) || [...this.pots.values()].some((q) => q.u === u)) continue;
      const from = Array.isArray(o.o) && o.o.every((q) => Number.isFinite(q)) && o.o.length === 2 ? (o.o as [number, number]) : BEFORE;
      const s = num(o.s, 0, STIR), share = new Map<Kept, number>(); for (const [k, n] of Array.isArray(o.h) ? (o.h as [unknown, unknown][]) : []) { const w = typeof k === 'string' ? this.h.at(k) : undefined; if (w) share.set(w, num(n, 0, 1)); }
      const i = this.next++; this.pots.set(i, { i, u, name: cleanText(o.n, MAX_NAME), x: o.x + (OX - from[0]), y: o.y + (OY - from[1]), s, p: num(o.p, 0, NEED[s] - 0.01), burn: num(o.b, 0, 0.9), lost: Math.round(num(o.l, 0, BURNT_MOST)), stirred: -Infinity, fire: 0, at: this.h.now(), share, seen: '' });
    }
  }

  /* ---------- what is told ---------- */
  private crew(i: number) { return [...this.hands].filter(([, w]) => w.pot === i).map(([id]) => id); }
  private told(q: Pot): PotTold { const w = this.h.idOf(q.u); return { i: q.i, x: q.x, y: q.y, n: q.name, ...(w && { w }), s: q.s, p: Math.round((q.p / NEED[q.s]) * 1000) / 1000, b: two(q.burn), l: q.lost, ...(q.by && { by: q.by }), ...(q.fire > this.h.now() && { f: 1 as const }), h: this.crew(q.i) }; }
  private tellMine(id: string) { const w = this.hands.get(id), t = this.h.now(); this.h.tell(id, { mine: w ? { i: w.pot, ...(w.tray && { tray: w.tray.map((r) => Math.round(r - t)) }), tired: two(w.tired), out: w.out } : null }); }
  /** Everybody hears that a stove came, went or got further; how it goes in between only those close by. */
  private news(q: Pot) { const m = this.told(q); q.seen = JSON.stringify(m); this.h.all({ pot: m }); }
  back(id: string) { this.off(id); this.h.tell(id, { pots: [...this.pots.values()].map((q) => this.told(q)), mine: null, day: this.today(this.h.purse(id)) }); }
  private today(u: Kept | undefined) { return u?.ajvar?.d === dayOf(this.h.now()) ? u.ajvar.n : 0; }
  private diary(u: Kept) { const d = dayOf(this.h.now()); if (u.ajvar?.d !== d) u.ajvar = { d, n: 0, m: 0 }; return u.ajvar; }

  /* ---------- work ---------- */
  /** At a stove, with something to do there. */
  working(id: string) { return this.hands.has(id); }
  private trays(q: Pot, w: Hand) { if (q.s === ROAST) { const t = this.h.now(); w.tray = Array.from({ length: PLACES }, (_, i) => t + 700 + i * 650 + this.ripe()); } else delete w.tray; }
  private ripe() { return RIPE[0] + this.h.dice() * (RIPE[1] - RIPE[0]); }
  private did(q: Pot, u: Kept, n: number) { const left = Math.min(n, NEED[q.s] - q.p); q.p += left; q.share.set(u, (q.share.get(u) ?? 0) + left / NEED[q.s] / NEED.length); q.at = this.h.now(); this.dirty = true; if (q.p >= NEED[q.s] - 1e-6) this.further(q); }
  private further(q: Pot) {
    if (q.s === STIR) return this.done(q, 1); q.s++; q.p = 0; q.by = undefined; q.burn = 0; for (const id of this.crew(q.i)) { this.trays(q, this.hands.get(id)!); this.tellMine(id); } this.news(q);
  }
  /** It is ready, or put away half made: everybody gets their jars, also who left meanwhile. */
  private done(q: Pot, part: number) {
    this.pots.delete(q.i); this.dirty = true; const helpers = [...q.share].filter(([u, n]) => u !== q.u && helped(n)), many = helpers.filter(([, n]) => n >= HELPED).length, own = ownJars(many, q.lost, part), crew = this.crew(q.i);
    const gets = [[q.u, own, q.share.get(q.u) ?? 0], ...helpers.map(([u, n]) => [u, Math.floor(helped(n) * part + 1e-9), n])] as [Kept, number, number][], all = gets.reduce((s, [, n]) => s + n, 0), names = gets.flatMap(([u]) => { const id = this.h.idOf(u), p = id ? this.h.mine(id) : undefined; return p ? [p.name] : []; });
    for (const id of crew) this.hands.delete(id); this.h.all({ gone: q.i });
    for (const [u, n, share] of gets) {
      if (n) { put(u, 'ajvar', n); this.h.bag(u); } const id = this.h.idOf(u), d = this.diary(u); if (!id) continue;
      if (part >= 1 && d.m < XP_POTS && share > 0) { d.m++; this.h.pay(id, 0, Math.max(3, Math.min(XP, Math.round(XP * share * (1 + 0.25 * many)))), 'Ајвар'); }
      this.h.tell(id, { mine: null, made: { n, all, who: names } });
    }
    for (const id of crew) this.h.tell(id, { mine: null });
  }
  private off(id: string) { const w = this.hands.get(id); if (!w) return; this.hands.delete(id); const q = this.pots.get(w.pot); if (q) { if (q.by === id) q.by = undefined; this.news(q); } this.h.tell(id, { mine: null }); }
  private join(id: string, p: Player, q: Pot) {
    if (this.crew(q.i).length >= HANDS) return this.h.note(id, 'Тука веќе има доволно раце'); const no = this.h.busy(id); if (no) return this.h.note(id, no);
    this.off(id); const w: Hand = { pot: q.i, tired: 0, out: false, peel: 0, wood: 0 }; this.hands.set(id, w); this.trays(q, w); q.name = q.u === this.h.purse(id) ? p.name : q.name; this.tellMine(id); this.news(q);
  }

  message(id: string, m: { do?: unknown; i?: unknown }) {
    const { h } = this, p = h.mine(id), u = h.purse(id), t = h.now(); if (!p || !u || p.asleep) return; if (m.do === 'off') return this.off(id); if (p.table !== null || p.car != null) return;
    const w = this.hands.get(id), q = w && this.pots.get(w.pot);
    switch (m.do) {
      case 'kit': case 'sell': case 'stock': return this.trades(id, p, u, m.do, m.i);
      case 'put': {
        const lack = missing((k) => count(u, k)); if (lack.length) return h.note(id, `За ајвар ти треба уште: ${lack.map((k) => ITEMS[k].name.toLowerCase()).join(', ')}`); const no = h.busy(id); if (no) return h.note(id, no);
        const own = [...this.pots.values()].find((x) => x.u === u); if (own) return h.note(id, 'Веќе имаш шпорет. Прво заврши го тој ајвар!'); if (this.pots.size >= MOST) return h.note(id, 'Низ градот веќе се прави многу ајвар. Помогни некому!');
        const s = h.spot(p, typeof m.i === 'number' && Number.isFinite(m.i) ? m.i : 0, [...this.pots.values()]); if (!s) return h.note(id, 'Тука нема место за шпорет. Најди рамно и слободно место надвор');
        for (const k of KIT) take(u, k); h.bag(u); const i = this.next++, fresh: Pot = { i, u, name: p.name, ...s, s: ROAST, p: 0, burn: 0, lost: 0, stirred: 0, fire: 0, at: t, share: new Map(), seen: '' }; this.pots.set(i, fresh); this.dirty = true; return this.join(id, p, fresh);
      }
      case 'join': { const x = this.pots.get(m.i as number); if (x && Math.hypot(x.x - p.x, x.y - p.y) <= REACH + 0.6 && w?.pot !== x.i) this.join(id, p, x); return; }
      case 'pack': { const x = q ?? [...this.pots.values()].find((o) => o.u === u); if (!x || x.u !== u || Math.hypot(x.x - p.x, x.y - p.y) > LEAVES + 1) return; return this.away(x); }
      case 'take': {
        const i = m.i as number; if (!w?.tray || !q || q.s !== ROAST || !Number.isInteger(i) || i < 0 || i >= PLACES || t < w.tray[i] - GRACE) return; const good = t <= w.tray[i] + GOOD + GRACE;
        w.tray[i] = t + this.ripe(); h.tell(id, { took: [i, good] }); if (good) this.did(q, u, 1); if (this.hands.get(id)?.tray) this.tellMine(id); return;
      }
      case 'peel': if (!w || !q || q.s !== PEEL || t - w.peel < PEELS) return; w.peel = t; return this.did(q, u, 1);
      case 'stir': if (!w || !q || q.s !== STIR || w.out || (q.by && q.by !== id)) return; if (!q.by) { q.by = id; q.stirred = t; this.news(q); } return;
      case 'rest': if (q?.by === id) { q.by = undefined; this.news(q); this.tellMine(id); } return;
      case 'wood': if (!w || !q || q.s !== STIR || q.by === id || t - w.wood < WOOD.every * 1000) return; w.wood = t; q.fire = t + WOOD.lasts * 1000; this.did(q, u, WOOD.worth); if (this.pots.has(q.i)) this.news(q); return;
    }
  }
  /** Put away: nothing done yet, then it goes back into the bag; otherwise jars for what is done. */
  private away(q: Pot) {
    if (!q.share.size) { this.pots.delete(q.i); this.dirty = true; for (const k of KIT) put(q.u, k); this.h.bag(q.u); for (const id of this.crew(q.i)) { this.hands.delete(id); this.h.tell(id, { mine: null }); } const id = this.h.idOf(q.u); if (id) this.h.note(id, 'Сè е повторно во твојот ранец'); return this.h.all({ gone: q.i }); }
    this.done(q, (q.s + q.p / NEED[q.s]) / NEED.length);
  }

  /* ---------- the green market ---------- */
  private trades(id: string, p: Player, u: Kept, what: 'kit' | 'sell' | 'stock', n: unknown) {
    const { h } = this;
    if (what === 'kit') {
      if (!inMarket(p.x, p.y, 1)) return; const lack = missing((k) => count(u, k)), t = h.now(), den = lack.reduce((s, k) => s + priceOf(k, t), 0); if (!lack.length) return h.note(id, 'Имаш сè за ајвар');
      if (u.coins < den) return h.note(id, `Чини ${den} ден, а имаш ${u.coins}. Во градот има работа!`); h.pay(id, -den, 0, 'За ајвар'); for (const k of lack) put(u, k); h.bag(u); return h.note(id, 'Имаш сè за ајвар. Најди убаво место надвор и стави го шпоретот!');
    }
    if (marketStallAt(p.x, p.y, 2.6)?.v !== BUYER) return; const d = this.diary(u), left = A_DAY - d.n, have = count(u, 'ajvar'), fits = what === 'stock' ? h.fits(id) : Infinity, k = Math.min(Number.isInteger(n) && (n as number) > 0 ? (n as number) : 1, have, left, fits);
    if (!have) return h.note(id, 'Немаш ајвар. Направи го, сам или со друштво!'); if (left < 1) return h.note(id, `Доста за денес: ${A_DAY} тегли на ден. Утре пак!`); if (fits < 1) return h.note(id, 'Твоето место нема полица за ајвар, или веќе е полна'); if (k < 1) return;
    for (let i = 0; i < k; i++) take(u, 'ajvar'); d.n += k; h.bag(u); if (what === 'sell') h.pay(id, k * PRICE, 0, k > 1 ? `Ајвар, ${k} тегли` : 'Ајвар'); else { h.shelve(id, k); h.note(id, `${k > 1 ? `${k} тегли се` : 'Теглата е'} на твоите полици`); } h.tell(id, { day: d.n });
  }

  /* ---------- time ---------- */
  step() {
    const t = this.h.now(), dt = Math.min(0.5, (t - this.at) / 1000); this.at = t; if (dt <= 0 || (!this.pots.size && !this.hands.size)) return;
    for (const [id, w] of [...this.hands]) { const p = this.h.mine(id), q = this.pots.get(w.pot); if (!q || !p || p.asleep || p.table !== null || p.car != null || p.job || Math.hypot(p.x - q.x, p.y - q.y) > LEAVES) this.off(id); }
    const mine = new Set<string>();
    for (const q of [...this.pots.values()]) {
      if (q.s === STIR) {
        const u = q.by ? this.h.purse(q.by) : undefined;
        if (q.by && u) { const id = q.by, w = this.hands.get(id)!; w.tired += dt / TIRES; q.stirred = t; q.burn = Math.max(0, q.burn - dt / SOOTHES); if (w.tired >= 1) { w.tired = 1; w.out = true; q.by = undefined; mine.add(id); } this.did(q, u, dt * (q.fire > t ? WOOD.faster : 1)); if (!this.pots.has(q.i)) continue; }
        else if (t - q.stirred < COLD * 1000 && q.lost < BURNT_MOST && this.crew(q.i).length) { q.burn += dt / BURNS; if (q.burn >= 1) { q.burn = 0.3; q.lost++; q.stirred = t; this.dirty = true; for (const id of this.crew(q.i)) this.h.note(id, 'Загоре малку на дното: една тегла помалку. Мешај!'); } }
      }
      if (t - q.at > IDLE && !this.crew(q.i).length) { const id = this.h.idOf(q.u); this.away(q); if (id) this.h.note(id, 'Твојот шпорет предолго чекаше, па соседите го спакуваа'); }
    }
    for (const [id, w] of this.hands) { const q = this.pots.get(w.pot); if (q?.s !== STIR || q.by === id) continue; if (w.tired > 0) { w.tired = Math.max(0, w.tired - dt / RESTS); if (w.out && w.tired <= AGAIN) { w.out = false; mine.add(id); } } }
    for (const id of mine) this.tellMine(id);
    if (t - this.toldAt < 400) return; this.toldAt = t;
    for (const q of this.pots.values()) { const m = this.told(q), key = JSON.stringify(m); if (key === q.seen) continue; q.seen = key; this.h.near(q, { pot: m }); if (q.s === STIR) for (const id of m.h) this.tellMine(id); }
  }
}
const priceOf = (id: ItemId, clock: number) => { for (const s of STALLS) for (const [k, den] of s.sells) if (k === id) return priceNow(id, den, clock); return 0; };
