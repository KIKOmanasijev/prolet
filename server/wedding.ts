/**
 * Weddings: who asked whom, what was agreed and paid, and the one wedding that is on. The money of a wedding that has not come to its two yeses lies here, is saved in one
 * write with the purses (see Extra in purse.ts) and goes back whenever nothing comes of it.
 */
import { existsSync } from 'node:fs';
import { FLOWERS } from '../shared/bag.js';
import type { Car } from '../shared/cars.js';
import { dayOf, momentOf } from '../shared/clock.js';
import type { WedTold } from '../shared/agenda.js';
import { mayStart, nextFree, refusal, type Booked, type Evening } from '../shared/evening.js';
import { cleanLook, isGirl, type Look } from '../shared/look.js';
import { BAR } from '../shared/oro.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import {
  ALTAR, alongRoute, ARRIVED, atParty, BAND_FAR, CATCH, CATCH_FAR, CATCHERS, cannotAsk, DAILY, END, FACES, FLIES, GUEST_MOST, isSize, LENT, lengthOf, LONG, LUCKY, MARRIED, MISSING, NOES, NOTES, partsOf, PHASES, PROUD, REST, RICE_FAR, routeOf, shared, SIZES, SOON, STAGE, THROWS, TIE, VEIL, WAITS, wearOf, WEDDING_MOST,
  type Album, type Face, type Live, type Mine, type Phase, type Plan, type Size, type WeddingTold,
} from '../shared/wedding.js';
import { blocked, type World } from '../shared/world.js';
import { copy } from './career.js';
import { gave, tooMuch } from './gifts.js';
import type { Extra, Kept, Purses } from './purse.js';

/** What this needs from the town. */
export interface WeddingHost {
  now(): number; dice(): number; world: World; purses(): Purses; here(): Player[]; mine(id: string): Player | undefined; purse(id: string): Kept | undefined;
  tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void; near(p: { x: number; y: number }, m: ServerMsg): void; changed(id: string): void; pay(id: string, den: number, xp: number, what: string): void;
  blocked(by: string, whom: string): boolean; /** why they cannot come away now */ busy(id: string): string | undefined; /** stops everything and puts them there on their feet */ put(id: string, x: number, y: number, d: 0 | 1 | 2 | 3): void;
  car(n: number): Car | undefined; /** into this car; 0 drives */ ride(id: string, car: number, seat: number): boolean; /** a car close to this spot, facing this way: their own one, or one of the town */ lend(id: string | null, x: number, y: number, a: number): { car: number; own: boolean } | null; tow(car: number): void;
  /** into the circle */ dance(id: string): void; /** something else that has Prolet now */ evening(): Evening | null; /** and what people planned there for later */ booked(): Booked[];
}
interface Pair { id: number; key: [string, string]; name: [string, string]; /** what each wears: 1 veil, 2 bow tie */ dress: [number, number]; plan?: Plan; set?: { size: Size; at: number; parts: [number, number] }; /** both said yes: the money is spent, only the party is left */ said?: true; /** nobody begins again before */ rest?: number }
type Guest = Face & { key: string };
interface Couple { two: [Guest, Guest]; at: number; size: Size; guests: Guest[]; came: number; sum: number; lucky?: string; /** the day of their last bonus */ day?: number }
interface Run { pair: Pair; k: Phase; from: number; until: number; line: number[]; lent: Set<number>; said: [boolean, boolean]; sum: number; hot: number; given: Map<string, number>; guests: Map<string, Guest>; couple?: Couple; toss?: { by: 0 | 1; at: number; n: number }; throws: number; taps: Map<string, number>; /** since when one of the two is gone */ gone?: number; at: number }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), num = (v: unknown, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v))) : a), str = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 200;
const MOST = 500, LATE = 30 * 60_000, LAST = 1e15;
const guest = (v: unknown): Guest | null => (isObj(v) && typeof v.key === 'string' ? { key: v.key, name: cleanText(v.name, MAX_NAME), look: cleanLook(v.look) as Look, wear: num(v.wear, 0, 255) } : null);
const twoOf = <T>(v: unknown, f: (x: unknown) => T | null): [T, T] | null => { if (!Array.isArray(v) || v.length !== 2) return null; const a = f(v[0]), b = f(v[1]); return a !== null && b !== null ? [a, b] : null; };

export class Weddings implements Extra {
  readonly name = 'town:weddings'; dirty = false; /** false: the file could not be read, and nobody marries today */ on = false;
  pairs: Pair[] = []; couples: Couple[] = []; /** by key: no new marriage before */ private rest: Record<string, number> = {}; private odd: unknown[] = []; private more: Record<string, unknown> = {}; private next = 1;
  run: Run | null = null; private asks = new Map<string, { from: string; until: number; quiet: boolean }>(); private noes = new Map<string, { n: number; until: number }>(); private lucky = new Map<string, number>(); private looked = 0; private slow = 0;
  constructor(private h: WeddingHost) {}

  /* ---------- the file ---------- */
  start(file?: string) {
    const all = this.h.purses(), raw = all.aside[this.name]; if (all.broken) return console.warn('weddings: the purses could not be read, so nobody marries today');
    if (file && raw === undefined && existsSync(file)) try { copy(file, `${file}.before-weddings`); } catch (e) { return console.warn('weddings: no copy, so nobody marries today:', (e as Error).message); }
    if (isObj(raw)) this.load(raw); else if (raw !== undefined) { console.warn('weddings: not readable, kept beside'); all.aside[`${this.name}.broken-${this.h.now()}`] = raw; }
    delete all.aside[this.name]; this.on = true; all.extras.push(this); const t = this.h.now();
    // Whatever was on when the town went down begins again in a moment, or the money goes back
    for (const p of [...this.pairs]) if (p.set && p.set.at < t) { if (p.said ? t - p.set.at < 2 * LATE : t - p.set.at < LATE) p.set.at = t + (p.said ? 90_000 : MISSING); else { if (!p.said) this.refund(p); else this.pairs.splice(this.pairs.indexOf(p), 1); } this.dirty = true; }
  }
  private load(raw: Record<string, unknown>) {
    const { pairs, couples, rest, v: _, ...more } = raw; this.more = more;
    for (const x of Array.isArray(pairs) ? pairs : []) {
      const key = isObj(x) ? twoOf(x.key, (k) => (str(k) ? k : null)) : null; if (!isObj(x) || !key || key[0] === key[1]) { this.odd.push(x); continue; }
      const s = x.set, parts = isObj(s) ? twoOf(s.parts, (n) => num(n, 0, 1e6)) : null, name = twoOf(x.name, (n) => cleanText(n, MAX_NAME)) ?? ['', ''], dress = twoOf(x.dress, (n) => num(n, 0, 3)) ?? [1, 2];
      this.pairs.push({ id: this.next++, key, name, dress, ...(isObj(s) && parts && isSize(s.size) && { set: { size: s.size, at: num(s.at, 0, LAST), parts } }), ...(x.said === true && { said: true as const }) });
    }
    for (const x of Array.isArray(couples) ? couples : []) { const two = isObj(x) ? twoOf(x.two, guest) : null; if (!isObj(x) || !two) { this.odd.push(x); continue; } this.couples.push({ two, at: num(x.at, 0, LAST), size: x.size === 1 ? 1 : 0, guests: (Array.isArray(x.guests) ? x.guests : []).map(guest).filter((g) => g !== null).slice(0, FACES), came: num(x.came, 0, 1000), sum: num(x.sum, 0, 1e6), ...(str(x.lucky) && { lucky: cleanText(x.lucky, MAX_NAME) }), ...(x.day !== undefined && { day: num(x.day, 0, 1e6) }) }); }
    for (const [k, t] of Object.entries(isObj(rest) ? rest : {})) if (k !== '__proto__' && typeof t === 'number' && t > this.h.now()) this.rest[k] = t;
  }
  save() { return { ...this.more, v: 1, pairs: [...this.pairs.map(({ key, name, dress, set, said }) => ({ key, name, dress, ...(set && { set }), ...(said && { said }) })), ...this.odd], couples: this.couples, rest: this.rest }; }
  owns(key: string) { return this.pairs.some((p) => p.key.includes(key)) || this.couples.some((c) => c.two.some((g) => g.key === key)); }
  moved(from: string, to: string) {
    const re = (k: string) => (k === from ? to : k); for (const p of this.pairs) p.key = [re(p.key[0]), re(p.key[1])]; for (const c of this.couples) for (const g of [...c.two, ...c.guests]) g.key = re(g.key); if (this.rest[from]) { this.rest[to] = this.rest[from]; delete this.rest[from]; }
    if (this.run) { for (const g of this.run.guests.values()) g.key = re(g.key); const d = this.run.given.get(from); if (d) this.run.given.set(to, d); } this.dirty = true;
  }
  /** An account is deleted: nothing of it stays, also not on pictures of others. */
  erased(key: string) {
    for (const p of this.pairs.filter((q) => q.key.includes(key))) { if (this.run?.pair === p) this.finish(); if (p.set && !p.said) this.refund(p); this.pairs = this.pairs.filter((q) => q !== p); this.tellBoth(p); }
    for (const c of this.couples.filter((q) => q.two.some((g) => g.key === key))) { this.couples = this.couples.filter((q) => q !== c); for (const g of c.two) { const id = this.idOf(g.key); if (id) this.shows(id); } }
    for (const c of this.couples) c.guests = c.guests.filter((g) => g.key !== key); this.run?.guests.delete(key); delete this.rest[key]; this.dirty = true;
  }

  /* ---------- small things ---------- */
  private key(id: string) { const u = this.h.purse(id); return u && this.h.purses().keyOf(u); }
  private idOf(key: string) { const u = this.h.purses().get(key); return u && this.h.here().find((p) => this.h.purse(p.id) === u)?.id; }
  private note(id: string | undefined, text: string) { if (id) this.h.tell(id, { t: 'note', text }); }
  private say(id: string | undefined, m: object) { if (id) this.h.tell(id, { t: 'wed', ...m } as { t: 'wed' } & WeddingTold); }
  private pairOf(key: string | undefined) { return key === undefined ? undefined : this.pairs.find((p) => p.key.includes(key)); }
  private coupleOf(key: string | undefined) { return key === undefined ? undefined : this.couples.find((c) => c.two.some((g) => g.key === key)); }
  private both(p: Pair) { return p.key.map((k) => this.idOf(k)) as [string | undefined, string | undefined]; }
  private hour(ms: number) { const m = Math.round((ms - momentOf(dayOf(ms), 0)) / 60_000); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  /** What the others see of it on somebody. */
  private wedOf(id: string) {
    const key = this.key(id), r = this.run, i = r && key !== undefined ? r.pair.key.indexOf(key) : -1, d = r && i >= 0 && r.k !== 'waits' ? r.pair.dress[i] : 0;
    return (this.coupleOf(key) ? MARRIED : 0) | (d & 1 ? VEIL : 0) | (d & 2 ? TIE : 0) | ((this.lucky.get(id) ?? 0) > this.h.now() ? LUCKY : 0);
  }
  private shows(id: string, quiet = false) { const p = this.h.mine(id); if (!p) return; const w = this.wedOf(id); if ((p.wed ?? 0) === w) return; if (w) p.wed = w; else delete p.wed; if (!quiet) this.h.changed(id); }
  private mineOf(key: string | undefined): Mine | null {
    const p = this.pairOf(key), c = this.coupleOf(key);
    if (p && !p.said) { const i = p.key.indexOf(key!) as 0 | 1; return { i, with: p.name[1 - i], ...(p.plan && { plan: p.plan }), ...(p.set && { set: { size: p.set.size, at: p.set.at, part: p.set.parts[i] } }) }; }
    if (c) { const i = c.two.findIndex((g) => g.key === key) as 0 | 1; return { i, with: c.two[1 - i].name, since: c.at }; } return null;
  }
  private tellMine(id: string | undefined) { if (id) this.say(id, { mine: this.mineOf(this.key(id)) }); }
  private tellBoth(p: Pair) { for (const id of this.both(p)) this.tellMine(id); }
  private told(): WeddingTold {
    const r = this.run, n = this.pairs.filter((p) => p.set && p !== r?.pair).sort((a, b) => a.set!.at - b.set!.at)[0], ids = r && this.both(r.pair).map((x) => x ?? null) as [string | null, string | null];
    const live: Live | null = r && { names: r.pair.name, ids: ids!, size: r.pair.set!.size, k: r.k, from: r.from, until: r.until, line: r.line, said: r.said, sum: r.sum, hot: r.hot, ...(r.toss && { toss: r.toss }) };
    return { t: 'wed', now: this.h.now(), live, ...(n && { next: { names: n.name, at: n.set!.at } }) };
  }
  private tellAll() { this.h.all(this.told() as ServerMsg); }
  /** What has Prolet while a wedding is on, see evening.ts. */
  get evening(): Evening | null { const r = this.run; return r && r.k !== 'waits' ? { kind: 'wedding', until: this.ends(r) } : null; }
  /** The next wedding that would be in the way of something between these two moments. */
  between(from: number, until: number): Evening | null { const e = this.evening; if (e && e.until > from) return e; const p = this.pairs.find((q) => q.set && q.set.at < until && q.set.at + lengthOf(q.set.size) > from); return p ? { kind: 'wedding', until: p.set!.at + lengthOf(p.set!.size) } : null; }
  /** All that have a time, for the calendar and for whoever else wants the place. The town was told of each. */
  list(): WedTold[] { return this.pairs.flatMap((p) => (p.set ? [{ names: p.name, from: p.set.at, until: this.run?.pair === p && this.run.k !== 'waits' ? this.ends(this.run) : p.set.at + lengthOf(p.set.size) }] : [])); }
  private ends(r: Run) { const i = PHASES.indexOf(r.k); return r.until + PHASES.slice(i + 1).reduce((s, k) => s + (k === 'waits' ? 0 : LONG[k][r.pair.set!.size]), 0) * 1000; }
  honks(car: number | null | undefined) { return car != null && !!this.run && (this.run.k === 'gather' || this.run.k === 'drive') && this.run.line.includes(car); }
  /** The circle in front of Prolet is only there while they dance. */ get dancing() { return this.run?.k === 'oro'; }

  /** Somebody came, or came back. Told before the others hear of them. */
  back(id: string) { this.shows(id, true); this.h.tell(id, this.told() as ServerMsg); this.tellMine(id); const a = this.asks.get(id), from = a && this.h.mine(a.from); if (a && from && !a.quiet) this.say(id, { ask: { from: a.from, name: from.name, for: a.until - this.h.now() } }); }

  /* ---------- the question ---------- */
  message(id: string, m: Record<string, unknown>) {
    const me = this.h.mine(id), key = this.key(id); if (!me || key === undefined) return; if (!this.on) return this.note(id, 'Денес нема свадби. Пробај подоцна.');
    switch (m.do) {
      case 'ask': return this.asked(id, key, m.to); case 'answer': return this.answered(id, m.yes === true);
      case 'plan': return this.plans(id, key, m); case 'agree': return this.agrees(id, key, m.n); case 'off': return this.off(id, key);
      case 'dress': { const p = this.pairOf(key); if (!p || !Number.isInteger(m.as) || (m.as as number) < 0 || (m.as as number) > 3) return; p.dress[p.key.indexOf(key)] = m.as as number; this.dirty = true; return this.shows(id); }
      case 'come': return this.comes(id, key, m.how); case 'next': return this.skips(key); case 'yes': return this.yes(id, key);
      case 'rice': { const r = this.run; if (r?.k !== 'rice' || r.pair.key.includes(key) || me.car != null || Math.hypot(me.x - ALTAR[0], me.y - ALTAR[1]) > RICE_FAR + 2) return; this.guest(id); return this.h.near(me, { t: 'wed', rice: id } as ServerMsg); }
      case 'note': return this.notes(id, key, m.den, m.k); case 'throw': return this.throws(key); case 'catch': return this.catches(id, key, m.off);
      case 'album': return this.say(id, { album: this.album(key) }); case 'part': return this.parts(id, key);
    }
  }
  private asked(id: string, key: string, to: unknown) {
    const me = this.h.mine(id)!, you = typeof to === 'string' ? this.h.mine(to) : undefined, t = this.h.now(); if (!you || to === id) return; const yours = this.key(you.id); if (yours === undefined) return;
    if (yours === key) return this.note(id, 'Со себе си веќе доволно близок. Најди некој друг.'); const no = cannotAsk(me, you); if (no) return this.note(id, no);
    if (this.pairOf(key)) return this.note(id, `Веќе имаш договор со ${this.mineOf(key)!.with}`); if (this.pairOf(yours)) return this.note(id, `${you.name} веќе се спрема за свадба`);
    if ((this.rest[key] ?? 0) > t || (this.rest[yours] ?? 0) > t) return this.note(id, 'По развод се чека еден ден до нова свадба'); if (this.asks.has(you.id) || [...this.asks.values()].some((a) => a.from === id)) return this.note(id, 'Едно прашање веќе чека одговор');
    const n = this.noes.get(`${key}>${yours}`); if (n && n.until > t) return this.note(id, `${you.name} веќе ти одговори. Почекај малку.`);
    if (this.pairs.length + this.couples.length > MOST * 10) return; const quiet = this.h.blocked(you.id, id); this.asks.set(you.id, { from: id, until: t + WAITS, quiet });
    this.h.tell(id, { t: 'note', text: `Клекна со прстен пред ${you.name}. Се чека одговор…` }); if (!quiet) this.say(you.id, { ask: { from: id, name: me.name, for: WAITS } });
  }
  private refuse(from: string, to: string, text: string, counts: boolean) {
    const a = this.key(from), b = this.key(to); this.asks.delete(to); this.say(to, { ask: null }); this.note(from, text); if (!counts || a === undefined || b === undefined) return;
    const k = `${a}>${b}`, n = (this.noes.get(k)?.n ?? 0) + 1; this.noes.set(k, { n, until: this.h.now() + NOES[Math.min(NOES.length, n) - 1] }); if (this.noes.size > 2000) this.noes.clear();
  }
  private answered(id: string, yes: boolean) {
    const a = this.asks.get(id), me = this.h.mine(id)!, from = a && this.h.mine(a.from); if (!a || a.quiet) return; if (!from) return this.refuse(a.from, id, '', false);
    if (!yes) return this.refuse(a.from, id, `${me.name} вели: „Ајде да останеме пријатели.“ И тоа е убаво.`, true);
    const ka = this.key(a.from), kb = this.key(id); this.asks.delete(id); this.say(id, { ask: null }); if (ka === undefined || kb === undefined || ka === kb || this.pairOf(ka) || this.pairOf(kb) || this.coupleOf(ka) || this.coupleOf(kb)) return this.note(id, 'Некој побрза. Сега не може.');
    const wears = (p: Player) => (isGirl(p.look) ? 1 : 2), p: Pair = { id: this.next++, key: [ka, kb], name: [from.name, me.name], dress: [wears(from), wears(me)] }; this.pairs.push(p); this.dirty = true;
    this.h.all({ t: 'wed', yes: [a.from, id] } as ServerMsg); this.tellBoth(p);
  }

  /* ---------- the plan and the money ---------- */
  private when(when: number) { const t = this.h.now(); return when === 0 ? t + SOON : when === 10 ? t + 600_000 : momentOf(dayOf(t), when / 60); }
  /** Why Prolet is not free then, or null. */
  private clash(p: Pair, size: Size, at: number): string | null {
    const end = at + lengthOf(size), t = this.h.now(), on = this.h.evening(), all = this.h.booked(), no = mayStart('wedding', at, end, on, all); if (no) return refusal(no, nextFree('wedding', Math.max(at, t), lengthOf(size) + SOON, on, [...all, ...this.list().map((w) => ({ kind: 'wedding' as const, from: w.from, until: w.until }))], (q) => dayOf(q) === dayOf(t)), t); const o = this.pairs.find((q) => q !== p && q.set && at < q.set.at + lengthOf(q.set.size) + SOON && end + SOON > q.set.at);
    return o ? `Во ${this.hour(o.set!.at)} веќе има свадба во Пролет` : this.run && this.run.pair !== p && this.ends(this.run) + SOON > at ? `Сега има свадба до ${this.hour(this.ends(this.run))}` : null;
  }
  private coins(key: string) { return this.h.purses().get(key)?.coins ?? 0; }
  private plans(id: string, key: string, m: Record<string, unknown>) {
    const p = this.pairOf(key), t = this.h.now(), when = m.when as number; if (!p || p.set || !isSize(m.size) || !Number.isInteger(when) || !(when === 0 || when === 10 || (when >= 60 && when < 1440))) return;
    if ((p.rest ?? 0) > t) return this.note(id, `Прво малку одмор: пак може во ${this.hour(p.rest!)}`); const at = this.when(when); if (when > 10 && at < t + 60_000) return this.note(id, 'Тоа време веќе помина');
    const no = this.clash(p, m.size, at); if (no) return this.note(id, no); const parts = partsOf(SIZES[m.size].den, this.coins(p.key[0]), this.coins(p.key[1])); if (!parts) return this.note(id, `За ${SIZES[m.size].name.toLowerCase()} заедно ви недостигаат ${SIZES[m.size].den - this.coins(p.key[0]) - this.coins(p.key[1])} ден`);
    p.plan = { size: m.size, at, when, parts, by: p.key.indexOf(key) as 0 | 1, n: (p.plan?.n ?? 0) + 1 }; this.tellBoth(p); const [a, b] = this.both(p); this.note(a === id ? b : a, `${this.h.mine(id)!.name} предложи план за свадбата. Погледни и потврди.`);
  }
  private agrees(id: string, key: string, n: unknown) {
    const p = this.pairOf(key), q = p?.plan; if (!p || !q || p.set || n !== q.n || p.key[q.by] === key) return; const at = q.when > 10 ? q.at : this.when(q.when), late = q.when > 10 && at < this.h.now(), no = late ? 'Тоа време веќе помина' : this.clash(p, q.size, at);
    if (no) { delete p.plan; this.tellBoth(p); for (const x of this.both(p)) this.note(x, no); return; }
    const [a, b] = this.both(p); if (!a || !b) return this.note(id, `${p.name[q.by]} не е тука. Договорот чека.`);
    if (this.coins(p.key[0]) < q.parts[0] || this.coins(p.key[1]) < q.parts[1]) { delete p.plan; this.tellBoth(p); for (const x of [a, b]) this.note(x, 'Парите се сменија. Направете нов план.'); return; }
    p.set = { size: q.size, at, parts: [...q.parts] }; delete p.plan; this.dirty = true; [a, b].forEach((x, i) => { if (q.parts[i]) this.h.pay(x, -q.parts[i], 0, 'Свадба'); }); this.tellBoth(p); this.tellAll();
    this.h.all({ t: 'note', text: `Свадба! ${p.name[0]} и ${p.name[1]} ${q.when === 0 ? 'се венчаваат сега' : `во ${this.hour(at)}`}. Целиот град е на гости!` });
  }
  /** Everything back to whoever paid it, also when they are not here. */
  private refund(p: Pair) { const s = p.set; if (!s || p.said) return; delete p.set; p.key.forEach((k, i) => { const den = s.parts[i], id = this.idOf(k), u = this.h.purses().get(k); if (!den || !u) return; if (id) this.h.pay(id, den, 0, 'Свадба: вратено'); else { u.coins += den; this.h.purses().touch(); } }); this.dirty = true; }
  private off(id: string, key: string) {
    const p = this.pairOf(key), r = this.run; if (!p) return; if (p.said) return this.note(id, 'Веќе рековте „Да!“'); const [a, b] = this.both(p), me = this.h.mine(id)!.name;
    if (r?.pair === p) return this.cancel(`${me} ја откажа свадбата. Парите се вратени.`);
    if (p.set) { this.refund(p); this.tellBoth(p); this.tellAll(); for (const x of [a, b]) this.note(x, x === id ? 'Свадбата е откажана. Парите се вратени.' : `${me} ја откажа свадбата. Парите се вратени.`); return; }
    this.pairs = this.pairs.filter((q) => q !== p); this.dirty = true; for (const x of [a, b]) { this.tellMine(x); this.note(x, x === id ? 'Договорот е прекинат. Останувате пријатели.' : `${me} се предомисли. Останувате пријатели.`); }
  }
  /** The wedding that is on stops before the two yeses. */
  private cancel(text: string) { const r = this.run; if (!r || r.pair.said) return; const p = r.pair; if (r.k !== 'waits') p.rest = this.h.now() + NOES[0]; this.finish(); this.refund(p); this.tellBoth(p); this.h.all({ t: 'note', text }); this.tellAll(); }

  /* ---------- the day ---------- */
  step() {
    const t = this.h.now(); if (!this.on || t - this.looked < 200) return; this.looked = t; for (const [to, a] of [...this.asks]) if (t > a.until || !this.h.mine(a.from) || !this.h.mine(to)) this.refuse(a.from, to, 'Одговор нема. Можеби друг пат.', false);
    if (t - this.slow > 5000) { this.slow = t; this.daily(t); for (const [id, until] of [...this.lucky]) if (t > until) { this.lucky.delete(id); this.shows(id); } }
    const r = this.run; if (r) return this.goes(r, t);
    const p = this.pairs.find((q) => q.set && q.set.at - SOON <= t); if (!p) return; const on = this.h.evening(); if (on && on.until > p.set!.at) { p.set!.at = on.until + SOON; this.dirty = true; return; } // only when the server was away: never two at once
    this.run = { pair: p, k: 'waits', from: t, until: p.set!.at, line: [], lent: new Set(), said: [false, false], sum: 0, hot: 0, given: new Map(), guests: new Map(), throws: 0, taps: new Map(), at: 0 }; this.tellAll();
  }
  private go(k: Phase) {
    const r = this.run!, t = this.h.now(), s = r.pair.set!, size = s.size; if (k === 'waits') return; r.k = k; r.from = t; r.until = t + LONG[k][size] * 1000; delete r.gone; const two = this.both(r.pair);
    if (k === 'gather') {
      r.at = 0; const way = routeOf(size), c = this.h.lend(null, way[0][0], way[0][1], this.aims(way, 0)); if (c) { r.line = [c.car]; r.lent.add(c.car); } for (const id of two) if (id) this.shows(id);
    }
    if (k === 'rite') this.arrive(r);
    if (k === 'rice') { this.married(r); for (const id of two) if (id) this.tellMine(id); }
    if (k === 'oro') two.forEach((id, i) => { if (!id || this.h.busy(id)) return; this.place(id, STAGE[0] - 4.4, STAGE[1] + (i ? 1.2 : 0), 3); /* looking north: from the other side a fir hides everything */ this.h.dance(id); });
    if (k === 'bouquet') { r.throws = 0; delete r.toss; two.forEach((id, i) => { if (id && !this.h.busy(id)) this.place(id, ALTAR[0], ALTAR[1] + (i ? 1 : 0), 1); }); }
    if (k === 'after') { const c = r.couple; if (c) { c.sum = r.sum; c.came = r.guests.size; c.guests = [...r.guests.values()].slice(0, FACES); this.dirty = true; } }
    this.tellAll();
  }
  private aims(way: [number, number][], i: number) { const a = way[Math.min(i, way.length - 3)], b = way[Math.min(i + 2, way.length - 1)]; return Math.atan2(b[0] - a[0], -(b[1] - a[1])); }
  private goes(r: Run, t: number) {
    const two = this.both(r.pair), size = r.pair.set!.size, all = two[0] && two[1]; if (r.k !== 'waits') for (const p of this.h.here()) if (p.car != null ? r.line.includes(p.car) : atParty(p.x, p.y) && PHASES.indexOf(r.k) > 2) this.guest(p.id);
    if (r.pair.said && r.k === 'waits') { if (t >= r.until) this.go('rice'); return; }
    // Before the two yeses both have to be here; whoever lost the line has time to come back
    if (!r.pair.said && !all) { r.gone ??= t; if (t - Math.max(r.gone, r.from) > MISSING && t > r.until) return this.cancel('Свадбата се одложува: еден од двајцата го нема. Парите се вратени.'); if (r.k !== 'drive') return; } else if (r.gone !== undefined) { delete r.gone; if (r.k === 'rite') { r.until = Math.max(r.until, t + 45_000); this.tellAll(); } }
    if (r.k === 'waits') { if (t >= r.until) this.go('gather'); return; }
    if (r.k === 'gather') { if (t >= r.until) this.go('drive'); return; }
    if (r.k === 'drive') {
      const c = this.h.car(r.line[0]), way = routeOf(size); if (c) r.at = alongRoute(way, c.x, c.y, r.at); const near = (x: number, y: number, d: number) => Math.hypot(x - END[0], y - END[1]) < d;
      if (t >= r.until || (c && this.h.here().some((p) => p.car === c.id && r.pair.key.includes(this.key(p.id)!)) && near(c.x, c.y, ARRIVED)) || (all && two.every((id) => { const p = this.h.mine(id!)!; return p.car == null ? atParty(p.x, p.y) : near(p.x, p.y, ARRIVED); }))) this.go('rite'); return;
    }
    if (r.k === 'rite') { if (t >= r.until) this.cancel('Без две „Да“ нема свадба. Можеби друг пат. Парите се вратени.'); return; }
    if (r.k === 'bouquet') return this.flies(r, t);
    if (t < r.until) return; const i = PHASES.indexOf(r.k); if (r.k === 'after') this.finish(true); else this.go(PHASES[i + 1]);
  }
  private skips(key: string) {
    const r = this.run; if (!r || !r.pair.key.includes(key) || this.h.now() - r.from < 3000 || !(r.k === 'gather' || r.k === 'drive' || r.k === 'rice' || r.k === 'oro' || (r.k === 'bouquet' && !r.toss) || r.k === 'after')) return;
    if (r.k === 'after') return this.finish(true); if (!r.pair.said && this.both(r.pair).some((x) => !x)) return; this.go(PHASES[PHASES.indexOf(r.k) + 1]);
  }
  /** Over, one way or the other: veils off, and the town has its cars back. */
  private finish(done = false) {
    const r = this.run; if (!r) return; this.run = null; for (const c of r.lent) this.h.tow(c); if (done || r.pair.said) this.pairs = this.pairs.filter((p) => p !== r.pair); this.dirty = true; for (const id of this.both(r.pair)) if (id) { this.shows(id); this.tellMine(id); } this.tellAll();
  }

  /* ---------- the convoy ---------- */
  private place(id: string, x: number, y: number, d: 0 | 1 | 2 | 3) { this.h.put(id, x, y, d); this.say(id, { put: [x, y, d] }); }
  /** A free spot around the two, or where the bouquet comes down. */
  private spot(at: [number, number], from: number, to: number): [number, number, 0 | 1 | 2 | 3] {
    const all = this.h.here(); for (let r = from; r <= to; r += 0.8) for (let i = 0, n = Math.max(1, Math.round(r * 5)); i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.6, x = at[0] + Math.cos(a) * r, y = at[1] + Math.sin(a) * r; if (blocked(this.h.world, x, y) || blocked(this.h.world, x + 0.25, y) || blocked(this.h.world, x - 0.25, y) || all.some((p) => p.car == null && Math.hypot(p.x - x, p.y - y) < 0.75)) continue; const dx = ALTAR[0] - x, dy = ALTAR[1] - y; return [x, y, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3]; }
    return [at[0] + 3, at[1], 1];
  }
  private comes(id: string, key: string, how: unknown) {
    const r = this.run, me = this.h.mine(id)!; if (!r || r.k === 'waits') return; const no = this.h.busy(id); if (no) return this.note(id, no); const mine = r.pair.key.includes(key), rolls = r.k === 'gather' || r.k === 'drive';
    if (!rolls || (how === 'walk' && !mine)) { if (mine && r.k === 'rite') return this.stands(r, id); this.place(id, ...(r.k === 'bouquet' ? ([...this.spot(CATCHERS, 0, 3.2).slice(0, 2), 1] as [number, number, 1]) : r.k === 'oro' ? this.spot(STAGE, 5.4, 7.5) : this.spot(ALTAR, 2.8, 6))); return this.guest(id); }
    if (mine) { if (me.car === r.line[0] && r.line.length) return; const seat = r.line.length ? [0, 1, 2, 3].find((s) => !this.h.here().some((p) => p.car === r.line[0] && p.carSeat === s)) : undefined; if (seat === undefined || !this.h.ride(id, r.line[0], seat)) this.note(id, 'Колата е полна. Почекај малку.'); return; }
    if (me.car != null && r.line.includes(me.car)) return;
    if (how === 'drive') {
      const c = me.car != null && me.carSeat === 0 ? this.h.car(me.car) : undefined; if (c) { r.line.push(c.id); this.guest(id); return this.tellAll(); }
      if (r.lent.size <= LENT) { const way = routeOf(r.pair.set!.size), i = Math.max(0, r.at - 14), l = this.h.lend(id, way[i][0], way[i][1], this.aims(way, i)); if (l && this.h.ride(id, l.car, 0)) { r.line.push(l.car); if (!l.own) r.lent.add(l.car); this.guest(id); return this.tellAll(); } }
    }
    for (const n of [...r.line.slice(1), ...r.line.slice(0, 1)]) { const on = this.h.here().filter((p) => p.car === n); if (!on.some((p) => p.carSeat === 0) && n !== r.line[0]) continue; const seat = (n === r.line[0] ? [2, 3] : [1, 2, 3]).find((s) => !on.some((p) => p.carSeat === s)); if (seat !== undefined && this.h.ride(id, n, seat)) return this.guest(id); }
    this.note(id, 'Сите коли се полни. Те чекаме пред Пролет.'); this.place(id, ...this.spot(ALTAR, 2.8, 6)); this.guest(id);
  }
  private stands(r: Run, id: string) { const i = r.pair.key.indexOf(this.key(id)!); this.place(id, ALTAR[0] + (i ? 0.55 : -0.55), ALTAR[1], i ? 1 : 2); }
  /** Everybody out of the cars and in front of Prolet. */
  private arrive(r: Run) {
    const two = this.both(r.pair); for (const id of two) if (id && !this.h.busy(id)) this.stands(r, id);
    for (const p of this.h.here()) if (p.car != null && r.line.includes(p.car) && !two.includes(p.id) && !this.h.busy(p.id)) this.place(p.id, ...this.spot(ALTAR, 2.8, 6)); for (const c of r.lent) this.h.tow(c); r.lent.clear(); r.line = [];
  }
  private guest(id: string) { const r = this.run, key = this.key(id), p = this.h.mine(id); if (!r || key === undefined || !p || r.pair.key.includes(key) || r.guests.has(key) || r.guests.size >= 200) return; r.guests.set(key, { key, name: p.name, look: p.look, wear: p.wear ?? 0 }); }

  /* ---------- in front of Prolet ---------- */
  private yes(id: string, key: string) {
    const r = this.run, i = r ? r.pair.key.indexOf(key) : -1, me = this.h.mine(id)!; if (!r || i < 0 || r.k !== 'rite' || r.said[i]) return; if (Math.hypot(me.x - ALTAR[0], me.y - ALTAR[1]) > 8 || me.car != null) return this.stands(r, id);
    r.said[i] = true; if (r.said[0] && r.said[1]) return this.go('rice'); this.tellAll();
  }
  private married(r: Run) {
    if (r.pair.said) { r.couple = this.coupleOf(r.pair.key[0]); return; } const s = r.pair.set!, face = (i: 0 | 1): Guest => { const id = this.idOf(r.pair.key[i]), p = id ? this.h.mine(id) : undefined, d = r.pair.dress[i]; if (p) r.pair.name[i] = p.name; return { key: r.pair.key[i], name: r.pair.name[i], look: p?.look ?? cleanLook([]), wear: ((p?.wear ?? 0) & 7) | wearOf((d & 1 ? VEIL : 0) | (d & 2 ? TIE : 0)) }; };
    r.pair.said = true; this.couples.push((r.couple = { two: [face(0), face(1)], at: this.h.now(), size: s.size, guests: [...r.guests.values()].slice(0, FACES), came: r.guests.size, sum: 0, day: dayOf(this.h.now()) })); this.dirty = true; for (const id of this.both(r.pair)) if (id) this.shows(id);
    this.h.all({ t: 'note', text: `${r.pair.name[0]} и ${r.pair.name[1]} се во брак! Да ни се живи и здрави!` });
  }
  private notes(id: string, key: string, den: unknown, k: unknown) {
    const r = this.run, me = this.h.mine(id)!, u = this.h.purse(id), t = this.h.now(); if (!r || r.k !== 'oro' || !u || !NOTES.includes(den as number)) return; const n = den as number, had = r.given.get(key) ?? 0;
    if (r.pair.key.includes(key)) return this.note(id, 'Вечерва другите китат, не вие'); if (me.car != null || Math.hypot(me.x - STAGE[0], me.y - STAGE[1]) > BAND_FAR + 1) return this.note(id, 'Приближи се до дувачите');
    if (u.coins < n) return this.note(id, `Имаш ${u.coins} ден`); if (had + n > GUEST_MOST) return this.note(id, `Доста од тебе: на една свадба најмногу ${GUEST_MOST} ден`); if (r.sum + n > WEDDING_MOST) return this.note(id, 'Дувачите веќе немаат каде да закачат!'); const no = tooMuch(u, n, t); if (no) return this.note(id, no);
    const { each } = shared(n); this.h.pay(id, -n, 0, 'За музиката'); gave(u, n, t); r.given.set(key, had + n); r.sum += n; this.guest(id);
    for (const q of r.pair.key) { const to = this.idOf(q), v = this.h.purses().get(q); if (to) this.h.pay(to, each, 0, 'Свадбен дар'); else if (v) { v.coins += each; this.h.purses().touch(); } }
    if (r.couple) r.couple.sum = r.sum; this.dirty = true; r.hot = (Math.floor(Math.max(t, r.hot - BAR) / BAR) + 4) * BAR; if (r.hot > t + 8 * BAR) r.hot = t + 8 * BAR;
    this.h.near({ x: STAGE[0], y: STAGE[1] }, { t: 'wed', note: { id, name: me.name, den: n, k: [0, 1, 2, 3].includes(k as number) ? (k as number) : 0 } } as ServerMsg); this.tellAll();
  }

  /* ---------- the bouquet ---------- */
  private ready(r: Run) { return this.h.here().filter((p) => p.car == null && p.table === null && !r.pair.key.includes(this.key(p.id) ?? '') && Math.hypot(p.x - CATCHERS[0], p.y - CATCHERS[1]) <= CATCH_FAR); }
  private throws(key: string) { const r = this.run, i = r ? r.pair.key.indexOf(key) : -1; if (r && i >= 0 && r.k === 'bouquet' && !r.toss && this.h.now() - r.from > 2000) this.toss(r, i as 0 | 1); }
  private toss(r: Run, by: 0 | 1) { const t = this.h.now(); r.taps.clear(); r.throws++; r.toss = { by, at: t + FLIES + Math.round(this.h.dice() * 900), n: r.throws }; r.until = Math.max(r.until, r.toss.at + 8000); this.tellAll(); }
  /** off: how late their hand closed, by their own clock. It has to fit to when the message came. */
  private catches(id: string, key: string, off: unknown) {
    const r = this.run, q = r?.toss, t = this.h.now(); if (!r || !q || r.pair.key.includes(key) || r.taps.has(id) || typeof off !== 'number' || !Number.isFinite(off) || !this.ready(r).some((p) => p.id === id)) return; const late = t - (q.at + off);
    r.taps.set(id, late < -250 || late > 1200 ? t - q.at : off);
  }
  private flies(r: Run, t: number) {
    const q = r.toss; if (!q) { if (r.throws >= THROWS || r.throws < 0) { if (t >= r.until) this.go('after'); return; } if (t >= r.until - 40_000 || (r.throws && t >= r.until)) this.toss(r, r.pair.dress[1] & 1 && !(r.pair.dress[0] & 1) ? 1 : 0); return; }
    if (t < q.at + CATCH + 900) return; delete r.toss; const won = [...r.taps].filter(([id, off]) => Math.abs(off) <= CATCH && this.h.mine(id)).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))[0]?.[0], p = won === undefined ? undefined : this.h.mine(won), say = (m: object) => this.h.all({ t: 'wed', ...m } as ServerMsg);
    if (p) { this.lucky.set(p.id, t + PROUD); if (r.couple) r.couple.lucky = p.name; if (!p.job && p.drink === null && !p.leash) p.hand = FLOWERS; this.dirty = true; const w = this.wedOf(p.id); p.wed = w; this.h.changed(p.id); say({ lucky: { id: p.id, name: p.name } }); }
    else if (this.ready(r).length && r.throws < THROWS) { say({ lucky: null, again: true }); r.until = t + 48_000; return this.tellAll(); } else say({ lucky: null, dog: true });
    r.throws = -1; r.until = t + 5000; this.tellAll();
  }

  /* ---------- afterwards ---------- */
  private album(key: string): Album | null { const c = this.coupleOf(key), f = ({ name, look, wear }: Guest): Face => ({ name, look, wear }); return c ? { two: [f(c.two[0]), f(c.two[1])], at: c.at, size: c.size, guests: c.guests.map(f), came: c.came, sum: c.sum, ...(c.lucky && { lucky: c.lucky }) } : null; }
  private parts(id: string, key: string) {
    const c = this.coupleOf(key); if (!c) return; if (this.run?.couple === c || this.pairOf(key)?.said) return this.note(id, 'Свадбата сѐ уште трае!'); const t = this.h.now(), me = this.h.mine(id)!.name; this.couples = this.couples.filter((q) => q !== c); this.dirty = true;
    for (const g of c.two) { this.rest[g.key] = t + REST; const x = this.idOf(g.key); if (!x) continue; this.shows(x); this.tellMine(x); this.note(x, x === id ? 'Се разделивте како пријатели. Среќно и на двајцата!' : `${me} реши да сте само пријатели. Среќно и на двајцата!`); }
  }
  /** Once a day, when they meet. */
  private daily(t: number) {
    const day = dayOf(t); for (const [k, u] of Object.entries(this.rest)) if (u < t) { delete this.rest[k]; this.dirty = true; } if (!this.couples.length) return; const by = new Map(this.h.here().map((p) => [this.key(p.id), p]));
    for (const c of this.couples) { if (c.day === day) continue; const a = by.get(c.two[0].key), b = by.get(c.two[1].key); if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) > DAILY.near) continue; c.day = day; this.dirty = true; for (const p of [a, b]) this.h.pay(p.id, DAILY.den, DAILY.xp, 'Заедно сте убави'); this.h.near(a, { t: 'act', what: 'nice', a: a.id, b: b.id, line: 0 } as ServerMsg); }
  }
}
