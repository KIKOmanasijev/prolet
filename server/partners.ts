/**
 * Together and against each other in business: parts of one place and what each of them brings, players who work for players, offers, contracts, and rivals who
 * react. All of it lies beside the places in the file, in the same write as the money. Money of an offer or a contract is set aside in it, and goes back or on, never both.
 */
import { weekOf } from '../shared/clock.js';
import { AWAY, clamp, DEAL, hash, normalOf, PROFIT_TAX, RESALE, servedOf, SUPPLY, TICKET, TIERS, valueOf, type Kind } from '../shared/economy.js';
import { nameOf, reaches, realOf, REAL, rivalOf, whereOf, WORDS } from '../shared/firms.js';
import { WAGE_MIN, CAREERS } from '../shared/careers.js';
import { levelOf } from '../shared/levels.js';
import { townLevel } from '../shared/legacy.js';
import { CARD, CHAIN, DUEL, FROM_LEVEL, GONE, GUILD, MOVES, MUSIC, musicCost, OFFER, OWNER_KEEPS, partPrice, POACH, SHARE, STAFF, SUPPLIERS, supplyBreak, TEN, topOf, WORK, type At, type BooksSide, type Offer } from '../shared/partners.js';
import { HELPER, NOTICE, severance } from '../shared/helpers.js';
import { FACTORY } from '../shared/factory.js';
import { POSTER_TOWN } from '../shared/power.js';
import { cleanText, MAX_NAME, type Player } from '../shared/protocol.js';
import { gave, tooMuch } from './gifts.js';
import type { Kept } from './purse.js';
import type { Firm, FirmHost, Firms } from './firms.js';

/** One holder: last day here, den that wait for them, holds since, name. */
export interface Cut { v: number; t: number; s: number; w: string }
/** Somebody who works there: key, name, percent on top, since, shifts in all, the day somebody else last asked them; a lower wage from that day on, and the day it was decided; leaves at that moment. */
export interface Hand { k: string; w: string; v: number; s: number; n: number; o?: number; lo?: [number, number, number]; z?: number }
/** What a place keeps of this; all of it may be missing. `cut` is there exactly when one person does not hold all ten parts. */
export interface FirmMore { cut?: Record<string, Cut>; staff?: Hand[]; /** a resident in a free spot */ help?: 1; want?: number; /** shifts of this day, by whom; good ones */ turn?: { d: number; g: number; l: [string, number][] }; /** supplier, last day */ sup?: [number, number]; card?: 1; /** the day with music */ mus?: number; /** spot of the rival, evenings for me, for them */ duel?: [number, number, number]; wins?: number }
interface Deal { id: string; what: Offer['what']; firm?: string; /** who made it, and for whom: keys, never sent to a browser */ a: string; an: string; b: string; bn: string; n: number; den: number; v: number; days: number; held: number; until: number; /** when somebody else's worker may answer; the place they work in; was the same offered */ open?: number; old?: string; same?: 1 }
interface Pact { id: string; firm: string; a: string; an: string; b: string; bn: string; n: number; left: number; den: number; paid: number; dep: number; until: number }
interface Guild { id: string; n: number; m: [string, string][] }
interface Move { m: number; to: number; by: string }

const DAY = 86_400_000, HOUR = 3_600_000, RICH = 1_000_000_000, MOST = 2000;
export const MORE_KEYS = ['cut', 'staff', 'help', 'want', 'turn', 'sup', 'card', 'mus', 'duel', 'wins'] as const;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), str = (v: unknown): v is string => typeof v === 'string' && v !== '' && v !== '__proto__' && v.length < 200, whole = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && (v as number) >= a && (v as number) <= b;
const num = (v: unknown, a: number, b: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : or), name = (v: unknown) => cleanText(v, MAX_NAME);
export const dots = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const days = (n: number) => (n === 1 ? '1 ден' : `${n} дена`), parts = (n: number) => (n === 1 ? '1 дел' : `${n} дела`), shifts = (n: number) => (n === 1 ? '1 смена' : `${n} смени`);
/** The parts of a place, or null when they cannot be right. */
export function cleanOwn(v: unknown): [string, number][] | null {
  if (!Array.isArray(v)) return null; const own = v.filter((o): o is [string, number] => Array.isArray(o) && str(o[0]) && typeof o[1] === 'number' && o[1] > 0).map(([k, n]): [string, number] => [k, n]);
  return own.length && own.every(([, n]) => Number.isInteger(n)) && new Set(own.map(([k]) => k)).size === own.length && own.reduce((s, [, n]) => s + n, 0) <= TEN ? own : null;
}
/** Out of the file: everything has a limit, and what is missing means nothing of it. */
export function cleanMore(v: Record<string, unknown>, own: [string, number][], kind: Kind): FirmMore {
  const out: FirmMore = {}, day = (x: unknown) => num(x, 0, 1e6, 0);
  if (own.length > 1 || own[0][1] < TEN) out.cut = Object.fromEntries(own.map(([k]) => { const c = isObj(v.cut) && isObj(v.cut[k]) ? v.cut[k] : {}; return [k, { v: 'v' in c ? day(c.v) : day(v.visit), t: num(c.t, 0, RICH, 0), s: 's' in c ? day(c.s) : day(v.open), w: name(c.w ?? v.who) }]; }));
  if (Array.isArray(v.staff)) { const l = v.staff.filter((h): h is Record<string, unknown> => isObj(h) && str(h.k)).slice(0, STAFF.most[kind]).map((h): Hand => ({ k: h.k as string, w: name(h.w), v: Math.round(num(h.v, 0, STAFF.steps.at(-1)!, 0)), s: day(h.s), n: Math.round(num(h.n, 0, 1e6, 0)), ...(day(h.o) && { o: day(h.o) }), ...(Array.isArray(h.lo) && h.lo.length === 3 && STAFF.steps.includes(h.lo[0]) && whole(h.lo[1], 0, 1e6) && whole(h.lo[2], 0, 1e6) && { lo: [h.lo[0], h.lo[1], h.lo[2]] as [number, number, number] }), ...(num(h.z, 1, 1e15, 0) > 0 && { z: num(h.z, 1, 1e15, 0) }) })); if (l.length) out.staff = l; } if (v.help && (out.staff?.length ?? 0) < STAFF.most[kind]) out.help = 1;
  if (STAFF.steps.includes(v.want as number)) out.want = v.want as number; if (isObj(v.turn) && whole(v.turn.d, 0, 1e6)) out.turn = { d: v.turn.d, g: Math.round(num(v.turn.g, 0, 99, 0)), l: (Array.isArray(v.turn.l) ? v.turn.l : []).filter((x): x is [string, number] => Array.isArray(x) && str(x[0]) && whole(x[1], 0, 99)).slice(0, 50).map(([k, n]) => [k, n]) };
  if (Array.isArray(v.sup) && whole(v.sup[0], 0, SUPPLIERS.length - 1) && whole(v.sup[1], 0, 1e6)) out.sup = [v.sup[0], v.sup[1]]; if (v.card) out.card = 1; if (whole(v.mus, 1, 1e6)) out.mus = v.mus;
  if (Array.isArray(v.duel) && v.duel.length === 3 && v.duel.every((x) => whole(x, 0, 99))) out.duel = [...v.duel] as [number, number, number]; if (whole(v.wins, 1, 1e6)) out.wins = v.wins; return out;
}

export class Partners {
  deals: Deal[] = []; pacts: Pact[] = []; guilds: Guild[] = []; /** by "kind-spot" */ moves: Record<string, Move> = {}; tired: Record<string, number> = {}; /** place of the week, by kind */ best: Record<string, string> = {};
  /** what this version cannot read: it goes back into the file as it was */ private odd: Record<string, unknown[]> = {}; private next = 1;
  constructor(private f: Firms, private h: FirmHost) {}

  /* ---------- the file ---------- */
  /** Takes what is its own, and gives back the rest. */
  load(raw: Record<string, unknown>): Record<string, unknown> {
    const { deals, pacts, guilds, moves, tired, best, ...more } = raw, den = (v: unknown) => whole(v, 0, RICH), time = (v: unknown) => num(v, 1, 1e15, 0) > 0, two = (x: Record<string, unknown>) => str(x.id) && str(x.a) && str(x.b);
    const sort = <T>(k: string, v: unknown, read: (x: Record<string, unknown>) => T | null): T[] => (Array.isArray(v) ? v : []).flatMap((x) => { const o = isObj(x) ? read(x) : null; if (o) return [o]; (this.odd[k] ??= []).push(x); return []; });
    this.deals = sort('deals', deals, (x) => (two(x) && ['share', 'take', 'job', 'work', 'guild'].includes(x.what as string) && den(x.held) && den(x.den) && time(x.until) && whole(x.n, 0, 999) && whole(x.v, 0, 1e6) && whole(x.days, 0, 999) ? { ...x, an: name(x.an), bn: name(x.bn) } as unknown as Deal : null));
    this.pacts = sort('pacts', pacts, (x) => (two(x) && str(x.firm) && den(x.den) && den(x.paid) && den(x.dep) && (x.paid as number) <= (x.den as number) && time(x.until) && whole(x.n, 1, 999) && whole(x.left, 1, x.n as number) ? { ...x, an: name(x.an), bn: name(x.bn) } as unknown as Pact : null));
    this.guilds = sort('guilds', guilds, (x) => { const m = (Array.isArray(x.m) ? x.m : []).filter((p): p is [string, string] => Array.isArray(p) && str(p[0])).slice(0, GUILD.most).map(([k, n]): [string, string] => [k, name(n)]); return str(x.id) && whole(x.n, 0, WORDS.length - 1) && m.length ? { id: x.id, n: x.n, m } : null; });
    const at = <T>(v: unknown, ok: (x: unknown) => x is T) => Object.fromEntries(Object.entries(isObj(v) ? v : {}).filter((e): e is [string, T] => str(e[0]) && ok(e[1])));
    this.moves = at(moves, (x): x is Move => isObj(x) && whole(x.m, 0, MOVES.length - 1) && whole(x.to, 0, 1e6)); this.tired = at(tired, (x): x is number => whole(x, 0, 1e6)); this.best = at(best, str);
    this.next = 1 + Math.max(0, ...[...this.deals, ...this.pacts, ...this.guilds, ...Object.values(this.odd).flat()].map((x) => (isObj(x) && Number(String((x as { id?: unknown }).id).slice(1))) || 0)); return more;
  }
  save() { const all = (k: string, l: unknown[]) => [...l, ...(this.odd[k] ?? [])]; return { deals: all('deals', this.deals), pacts: all('pacts', this.pacts), guilds: all('guilds', this.guilds), moves: this.moves, tired: this.tired, best: this.best }; }
  owns(key: string) { return [...this.deals, ...this.pacts].some((d) => d.a === key || d.b === key); }
  moved(from: string, to: string) {
    for (const f of this.f.firms) { if (f.cut && from in f.cut) { f.cut[to] = f.cut[from]; delete f.cut[from]; } for (const s of f.staff ?? []) if (s.k === from) s.k = to; for (const l of f.turn?.l ?? []) if (l[0] === from) l[0] = to; }
    for (const d of [...this.deals, ...this.pacts]) { if (d.a === from) d.a = to; if (d.b === from) d.b = to; } for (const g of this.guilds) for (const m of g.m) if (m[0] === from) m[0] = to;
  }
  /** Their account is deleted: nobody waits for them, works with them or reads their name here. What others put in goes back to them. */
  erased(key: string) {
    for (const d of this.deals.filter((o) => o.a === key || o.b === key)) this.back(d); for (const x of this.pacts.filter((o) => o.a === key || o.b === key)) this.broken(x, x.a === key);
    for (const f of this.f.firms) { if (f.staff?.some((s) => s.k === key)) this.lets(f, key); if (f.turn) f.turn.l = f.turn.l.filter(([k]) => k !== key); if (f.cut) delete f.cut[key]; }
    for (const g of this.guilds) g.m = g.m.filter(([k]) => k !== key); this.guilds = this.guilds.filter((g) => g.m.length); this.f.dirty = true;
  }
  /** What lies in offers and contracts of theirs. */
  held(key: string) { return this.deals.reduce((s, d) => (d.a === key ? s + d.held : s), 0) + this.pacts.reduce((s, p) => s + (p.a === key ? p.den - p.paid : 0) + (p.b === key ? p.dep : 0), 0); }

  /* ---------- parts of one place ---------- */
  private n(f: Firm, key: string) { return f.own.find(([k]) => k === key)?.[1] ?? 0; }
  /** Nobody's. */
  free(f: Firm) { return TEN - f.own.reduce((s, [, n]) => s + n, 0); }
  /** What came in until now goes to whoever holds the place now, before anything changes hands. A loss stays in the place as a bill. */
  private opens(f: Firm) {
    f.cut ??= Object.fromEntries(f.own.map(([k]) => [k, { v: f.visit, t: 0, s: f.open, w: f.who }])); const den = f.till + f.now.r - f.got; f.got = f.now.r; f.till = 0;
    if (den < 0) f.owe -= den; else for (const [k, d] of this.splits(f, den)) f.cut[k].t += d; this.f.dirty = true;
  }
  /** Bills first; then a tenth for each part. The town's parts bring nobody anything. */
  private splits(f: Firm, den: number): [string, number][] { const d = Math.min(f.owe, den); f.owe -= d; return f.own.map(([k, n]) => [k, ((den - d) * n) / TEN]); }
  /** Afterwards: whoever holds nothing any more is paid, and somebody runs it. */
  private closes(f: Firm) {
    const cut = f.cut!; for (const k of Object.keys(cut)) if (!this.n(f, k)) { const d = Math.floor(cut[k].t); delete cut[k]; if (d > 0) this.f.gives(k, d, '', nameOf(f.name)); } this.leads(f);
    if (f.own.length === 1 && f.own[0][1] === TEN) { const c = cut[f.own[0][0]]; f.till = c.t; f.visit = c.v; delete f.cut; } else delete f.sale; this.f.dirty = true;
  }
  /** Most parts run it, the older one when it is the same; whoever was away for a week does not count. */
  leads(f: Firm) {
    const cut = f.cut; if (!cut || !f.own.length) return; const day = this.f.today(), was = f.own[0][0], here = f.own.filter(([k]) => day - cut[k].v < GONE.lead), l = [...(here.length ? here : f.own)].sort((a, b) => b[1] - a[1] || cut[a[0]].s - cut[b[0]].s), to = l[0][0]; f.visit = Math.max(...f.own.map(([k]) => cut[k].v));
    if (to !== was) { f.own.sort((a, b) => Number(b[0] === to) - Number(a[0] === to)); f.man = 0; for (const [k] of f.own) this.f.writes(k, k === to ? `Сега ти го водиш „${this.plain(f)}“.` : `„${this.plain(f)}“ сега го води ${cut[to].w}. Твоите делови се исти.`); this.f.dirty = true; } f.who = cut[to].w;
  }
  private plain(f: Firm) { return nameOf(f.name).replace(/[„“]/g, ''); }
  visited(f: Firm, key: string, day: number) { const c = f.cut?.[key]; if (!c || c.v >= day) return; c.v = day; this.leads(f); this.f.dirty = true; }
  /** Five in the morning, for a place with several: everybody gets their part, by the same rules as for a place of one's own. */
  night(f: Firm, day: number, idle: (key: string, den: number, put: (den: number) => void) => void) {
    const r = f.now.r, den = r - f.got; f.got = 0; f.made += r; if (den <= 0) f.till += den; else for (const [k, d] of this.splits(f, den)) { const c = f.cut![k], away = day - c.v; if (away <= 0) c.t += d; else if (away <= (f.man ? AWAY.withManager : AWAY.days)) idle(k, d * AWAY.part, (x) => { c.t += x; }); }
    return r;
  }
  /** Their money in this place, whole denars, out of it. */
  takes(f: Firm, key: string) { const c = f.cut?.[key]; if (!c) return 0; const d = Math.floor(c.t); c.t -= d; if (d) this.f.dirty = true; return d; }
  /** What the town pays for so many parts, less their part of the bills. */
  worthNow(f: Firm, n: number) { return Math.max(0, Math.floor((valueOf(f.kind, f.ups) * RESALE * n - f.owe * n) / TEN + 1e-6)); }
  /** So many parts of theirs go to the town. */
  leaves(f: Firm, key: string, n = this.n(f, key)) {
    this.opens(f); const den = this.worthNow(f, n), o = f.own.find(([k]) => k === key)!; f.owe = Math.max(0, f.owe * (1 - n / TEN)); o[1] -= n; f.own = f.own.filter(([, x]) => x > 0);
    if (f.own.length) { this.closes(f); return den; } const rest = Math.floor(f.cut![key].t); this.f.gone(f, 0); return den + rest;
  }
  /** Why they may not have so many more, or null. */
  private mayHold(u: Kept, key: string, f: { kind: Kind; own: [string, number][] }, n: number, off?: string): string | null {
    const t = TIERS[f.kind], had = f.own.find(([k]) => k === key)?.[1] ?? 0, level = townLevel(u); if (level < t.level) return `За ова треба ниво ${t.level}`; if (t.shares && had + n > SHARE.most) return `Еден човек може да има најмногу ${SHARE.most} од десет дела`;
    const top = Math.max(0, ...f.own.filter(([k]) => k !== key).map(([k, x]) => (k === off ? x - n : x))), leads = f.own[0]?.[0] === key; if (leads || had + n <= top) return null; const most = this.f.slots(level), mine = this.f.led(key).length; return mine >= most ? `Со ова водењето паѓа на тебе, а веќе водиш ${mine} од ${most}`: null;
  }
  /** One part of a big place, or what is left of a small one with partners. */
  private buys(id: string, u: Kept, key: string, p: Player, what: unknown, v: unknown) {
    const say = (t: string) => this.f.note(id, t), [n, asked] = Array.isArray(v) ? v : [], old = this.f.firms.find((f) => f.id === what), at = typeof what === 'string' ? /^([345])-(\d{1,2})$/.exec(what) : null, kind = (old?.kind ?? (at ? Number(at[1]) : undefined)) as Kind | undefined, spot = old?.spot ?? Number(at?.[2]); if (kind === undefined || !whole(n, 1, TEN)) return; const f = old ?? this.f.firms.find((o) => o.kind === kind && o.spot === spot); if (!f && spot >= TIERS[kind].n) return;
    const big = TIERS[kind].shares, price = partPrice(valueOf(kind, f?.ups ?? 0), n); if (asked !== price) { this.f.shows(id); return say(`Цената сега е ${dots(price)} ден`); } if (p.car != null || !reaches(kind, spot, p.x, p.y, 1)) return say('Дојди до местото за да купиш');
    if (!big && !this.n(f!, key)) return say('Во ова место влегуваш само со договор со газдата'); if (f && (f.owe >= 1 || f.care !== undefined)) return say('Местото има неплатени сметки. Прво нека се платат.'); if (!f && n !== SHARE.first) return say(`Ново место се почнува со ${SHARE.first} дела`);
    const why = this.mayHold(u, key, f ?? { kind, own: [] }, n); if (why) return say(why); const free = f ? this.free(f) : TEN, day = this.f.today(); if (u.coins < price) return say(`Чини ${dots(price)} ден, а имаш ${dots(u.coins)}`);
    if (free < n) {
      const gone = f && big && free === 0 ? f.own.find(([k, x]) => k !== key && x >= n && day - f.cut![k].v >= GONE.shares)?.[0] : undefined; if (!f || !gone) { this.f.shows(id); return say(free ? `Слободни се уште ${parts(free)}` : 'Нема слободни делови'); }
      this.h.pay(id, -price, 0, `Удел: ${nameOf(f.name)}`); this.opens(f); this.shifts(f, gone, key, n, p.name); this.f.gives(gone, price, `Те немаше ${days(day - (f.cut?.[gone]?.v ?? day - GONE.shares))}, па ${p.name} купи ${parts(n)} од „${this.plain(f)}“ по полна цена. Доби ${dots(price)} ден.`, 'Продаден удел');
    } else {
      if (big && free - n < SHARE.kept && this.f.firms.some((o) => TIERS[o.kind].shares && this.n(o, key))) return say(`Последните ${SHARE.kept} дела се чуваат за некој што сè уште нема удел никаде`);
      this.h.pay(id, -price, 0, `Удел: ${f ? nameOf(f.name) : whereOf(kind, spot)}`); if (!f) { const o = this.f.makes(kind, spot, key, n, p.name); this.opens(o); this.closes(o); } else { this.opens(f); this.adds(f, key, n, p.name); this.closes(f); for (const [k] of f.own) if (k !== key) this.f.writes(k, `${p.name} купи ${parts(n)} од „${this.plain(f)}“. Твоите делови се исти.`); }
    }
    this.f.dirty = true; this.h.purses().save(); this.f.shows(id); const o = this.f.firms.find((x) => x.kind === kind && x.spot === spot)!; say(`Честито! Имаш ${this.n(o, key)} од 10 дела во „${this.plain(o)}“.${o.own[0][0] === key ? ' Ти го водиш.' : ` Го води ${o.who}, а твојот дел те чека секое утро.`}`); this.f.books(id, o);
  }
  private adds(f: Firm, key: string, n: number, who: string) { const o = f.own.find(([k]) => k === key); if (o) o[1] += n; else { f.own.push([key, n]); f.cut![key] = { v: this.f.today(), t: 0, s: this.f.today(), w: name(who) }; } }
  /** From one to the other; between opens() and closes() of the same step. */
  private shifts(f: Firm, from: string, to: string, n: number, who: string) { const o = f.own.find(([k]) => k === from)!; o[1] -= n; this.adds(f, to, n, who); f.own = f.own.filter(([, x]) => x > 0); this.closes(f); }

  /* ---------- offers ---------- */
  private p(id: string) { return this.h.here().find((q) => q.id === id); }
  private makes(d: Omit<Deal, 'id' | 'n' | 'den' | 'v' | 'days' | 'held' | 'until'> & Partial<Deal>, text: string) { const o: Deal = { n: 0, den: 0, v: 0, days: 0, held: 0, until: this.h.now() + OFFER.days * DAY, ...d, id: `d${this.next++}` }; this.deals.push(o); this.f.dirty = true; this.h.purses().touch(); this.f.writes(o.b, `${text} Види во „Мои места“.`); this.tells(o.a, o.b); return o; }
  /** Too many offers already? */
  private full(id: string, a: string, b: string, what: Offer['what'], firm?: string) {
    if (this.deals.some((d) => d.a === a && d.b === b && d.what === what && d.firm === firm)) return this.f.note(id, 'Веќе имаш таква понуда што чека одговор'), true; if (this.deals.filter((d) => d.a === a).length >= OFFER.mine) return this.f.note(id, `Најмногу ${OFFER.mine} понуди одеднаш. Почекај одговор.`), true;
    if (this.deals.filter((d) => d.b === b).length >= OFFER.theirs || this.deals.length >= MOST) return this.f.note(id, 'Веќе има премногу понуди. Пробај подоцна.'), true; return false;
  }
  /** Out of the list; what was set aside goes back. */
  private back(d: Deal, text = '') { this.deals = this.deals.filter((o) => o !== d); this.f.dirty = true; if (d.held) this.f.gives(d.a, d.held, '', 'Вратени пари од понуда'); if (text) this.f.writes(d.a, text); this.tells(d.a, d.b); }
  private player(to: unknown, key: string) { if (typeof to !== 'string') return null; const k = this.f.key(to), q = this.p(to), u = this.h.purse(to); return k === undefined || !q || !u || k === key ? null : { k, q, u }; }
  private offers(id: string, key: string, f: Firm, p: Player, to: unknown, v: unknown) {
    const say = (t: string) => this.f.note(id, t), u = this.h.purse(id)!, [n, den] = Array.isArray(v) ? v : [], q = this.player(to, key), mine = this.n(f, key), big = TIERS[f.kind].shares; if (!whole(n, 1, TEN - 1) || !whole(den, 1, RICH) || n > mine) return; if (!q) return say('Може само некој што е во градот и има паричник');
    if (levelOf(u.xp) < FROM_LEVEL.partner) return say(`Ортак земаш од ниво ${FROM_LEVEL.partner}`); if (!big && f.own[0][0] === key && mine - n < OWNER_KEEPS) return say(`Газдата задржува барем ${OWNER_KEEPS} од 10 дела`); if (f.owe >= 1 || f.care !== undefined) return say('Прво плати ги сметките: никој не купува туѓ долг');
    const worth = partPrice(valueOf(f.kind, f.ups), n); if (den < Math.floor(worth * DEAL[0]) || den > Math.ceil(worth * DEAL[1])) return say(`Цената мора да е меѓу ${dots(worth * DEAL[0])} и ${dots(worth * DEAL[1])} ден`); const why = this.mayHold(q.u, q.k, f, n, key); if (why) return say(`${q.q.name} сега не може: ${why.toLowerCase()}`);
    if (f.sale) return say('Прво повлечи ја продажбата на целото место'); if (this.full(id, key, q.k, 'share', f.id)) return; this.makes({ what: 'share', firm: f.id, a: key, an: name(p.name), b: q.k, bn: name(q.q.name), n, den }, `${p.name} ти нуди ${parts(n)} од „${this.plain(f)}“ за ${dots(den)} ден.`); say('Понудата е пратена. Ништо не се менува додека не стигне „да“.');
  }
  /** All of somebody's place, only if they say yes. The money is set aside at once, so the answer can come any day. */
  private asks(id: string, key: string, f: Firm, p: Player, den: unknown) {
    const say = (t: string) => this.f.note(id, t), u = this.h.purse(id)!, worth = valueOf(f.kind, f.ups); if (!whole(den, 1, RICH) || f.cut || TIERS[f.kind].shares || this.n(f, key)) return; if (levelOf(u.xp) < FROM_LEVEL.take) return say(`Понуда за цело место од ниво ${FROM_LEVEL.take}`);
    if (den < Math.floor(worth * DEAL[0]) || den > Math.ceil(worth * DEAL[1])) return say(`Цената мора да е меѓу ${dots(worth * DEAL[0])} и ${dots(worth * DEAL[1])} ден`); const why = this.mayHold(u, key, f, TEN); if (why) return say(why); if (u.coins < den) return say(`Ти требаат ${dots(den)} ден, а имаш ${dots(u.coins)}`); const owner = f.own[0][0]; if (this.full(id, key, owner, 'take', f.id)) return;
    this.h.pay(id, -den, 0, 'Оставено за понуда'); this.makes({ what: 'take', firm: f.id, a: key, an: name(p.name), b: owner, bn: f.who, n: TEN, den, held: den }, `${p.name} сака да го купи „${this.plain(f)}“ за ${dots(den)} ден. Ти одлучуваш.`); this.h.purses().save(); say(`Понудата е пратена. ${dots(den)} ден се настрана и се враќаат ако одговорот е „не“ или го нема ${OFFER.days} дена.`);
  }
  private answers(id: string, key: string, what: unknown, yes: boolean) {
    const d = this.deals.find((o) => o.id === what), say = (t: string) => this.f.note(id, t); if (!d || (d.a !== key && d.b !== key)) return this.tell(id); if (d.a === key) { if (!yes) this.back(d); return; }
    const f = d.firm === undefined ? undefined : this.f.firms.find((o) => o.id === d.firm); if (!yes) return this.back(d, `${d.bn}: „Не, фала.“ ${f ? `За „${this.plain(f)}“ ништо не се менува.` : ''}`); if (d.what !== 'guild' && !f) return this.back(d); const u = this.h.purse(id)!, p = this.p(id)!;
    if (d.what === 'guild') return this.joins(id, key, d, p); if (d.what === 'job') return this.starts(id, key, d, f!, p);
    if (f!.own[0][0] !== d.a && d.what === 'work') return this.back(d); if (d.what === 'work') return this.signs(id, key, u, d, f!, p);
    // Parts change hands. Everything is looked at again: days may have passed
    const seller = d.what === 'share' ? d.a : d.b, buyer = d.what === 'share' ? d.b : d.a, b = this.h.purses().get(buyer); if (!b || this.n(f!, seller) < d.n) return this.back(d), say('Понудата веќе не важи'); if (d.what === 'share' && (f!.owe >= 1 || f!.care !== undefined)) return say('Местото во меѓувреме има неплатени сметки. Прво нека се платат.');
    const why = this.mayHold(b, buyer, f!, d.n, seller); if (why) return say(d.what === 'share' ? why : 'Купувачот сега нема слободно место за уште еден бизнис'); if (d.what === 'share' && u.coins < d.den) return say(`Ти требаат ${dots(d.den)} ден, а имаш ${dots(u.coins)}`); const debt = Math.ceil(Math.max(0, f!.owe + Math.max(0, -(f!.till + f!.now.r - f!.got))) * (d.n / TEN)); if (debt > d.den) return say('Сметките се поголеми од цената');
    this.deals = this.deals.filter((o) => o !== d); if (d.what === 'share') this.h.pay(id, -d.den, 0, `Удел: ${nameOf(f!.name)}`); const who = d.what === 'share' ? p.name : d.an;
    if (d.n === TEN) this.ended(f!, seller); this.opens(f!); f!.owe = Math.max(0, f!.owe - debt); if (f!.owe < 1) { f!.owe = 0; f!.late = 0; delete f!.care; } this.shifts(f!, seller, buyer, d.n, who); if (d.n === TEN) Object.assign(f!, { man: 0, made: 0, done: 0 });
    this.f.gives(seller, d.den - debt, `Договорено! Доби ${dots(d.den - debt)} ден за ${d.n === TEN ? 'целото место' : parts(d.n)}${debt ? `, а ${dots(debt)} отидоа за сметките` : ''}.`, 'Продаден удел'); this.f.writes(buyer, `Договорено! ${d.n === TEN ? `„${this.plain(f!)}“ е твое.` : `Имаш ${this.n(f!, buyer)} од 10 дела во „${this.plain(f!)}“. Твојот дел од заработката те чека секое утро.`}`);
    this.h.purses().save(); this.tells(seller, buyer); for (const k of [seller, buyer]) { const i = this.f.idOf(this.h.purses().get(k)); if (i) this.f.shows(i); }
  }

  /* ---------- players who work there ---------- */
  private worksAt(key: string) { return this.f.firms.find((f) => f.staff?.some((s) => s.k === key)); }
  private hand(f: Firm, key: string) { return f.staff?.find((s) => s.k === key); }
  /** Today's shifts. */
  private turn(f: Firm) { const d = this.f.today(); return f.turn?.d === d ? f.turn : (f.turn = { d, g: 0, l: [] }); }
  good(f: Firm, day: number) { return f.turn?.d === day ? Math.min(STAFF.shifts, f.turn.g) : 0; }
  did(f: Firm, key: string) { return f.turn?.d === this.f.today() ? f.turn.l.find(([k]) => k === key)?.[1] ?? 0 : 0; }
  /** One more shift of today, by whom; good ones help the place. */
  works(f: Firm, key: string, grade: number) { const t = this.turn(f), l = t.l.find(([k]) => k === key); if (l) l[1]++; else t.l.push([key, 1]); if (grade < 2) t.g++; this.f.dirty = true; }
  private employs(f: Firm, key: string, who: string, v: number) { (f.staff ??= []).push({ k: key, w: name(who), v, s: this.f.today(), n: 0 }); if (f.staff.length >= STAFF.most[f.kind]) { delete f.want; if (f.help) { delete f.help; this.f.writes(f.own[0][0], `${who} го зема местото на помошникот во „${this.plain(f)}“.`); } } this.f.dirty = true; }
  private lets(f: Firm, key: string) { f.staff = f.staff?.filter((s) => s.k !== key); if (!f.staff?.length) delete f.staff; this.f.dirty = true; }
  /** Wages that go down from today on, and people whose last day is over. */
  private dues(f: Firm) { const day = this.f.today(), t = this.h.now(); for (const s of [...(f.staff ?? [])]) { if (s.lo && s.v > s.lo[0] && day >= s.lo[1]) { s.v = s.lo[0]; this.f.dirty = true; } if (s.z && t >= s.z) { this.lets(f, s.k); this.f.writes(s.k, `Работата во „${this.plain(f)}“ заврши. Звањето и сè што заработи се твои.`); this.f.writes(f.own[0][0], `${s.w} веќе не работи во „${this.plain(f)}“.`); this.tells(s.k, f.own[0][0]); } } }
  private room(id: string, f: Firm) { if ((f.staff?.length ?? 0) < STAFF.most[f.kind]) return true; this.f.note(id, `Тука има работа за најмногу ${STAFF.most[f.kind]}`); return false; }
  private hires(id: string, key: string, f: Firm, p: Player, to: unknown, v: unknown) {
    const say = (t: string) => this.f.note(id, t), q = this.player(to, key), u = this.h.purse(id)!, level = levelOf(u.xp); if (!STAFF.steps.includes(v as number)) return; if (level < FROM_LEVEL.hire) return say(`Вработуваш од ниво ${FROM_LEVEL.hire}`); if (!q) return say('Може само некој што е во градот и има паричник'); if (levelOf(q.u.xp) < FROM_LEVEL.worker) return say(`Работа во дуќан се зема од ниво ${FROM_LEVEL.worker}`); if (!this.room(id, f)) return;
    if (this.n(f, q.k) && f.own[0][0] === q.k) return; const old = this.worksAt(q.k); if (old === f) return say('Веќе работи кај тебе'); const h = old && this.hand(old, q.k)!, t = this.h.now(), day = this.f.today();
    if (old && h) { if (level < FROM_LEVEL.poach) return say(`${q.q.name} веќе работи за друг. Понуда за туѓ вработен од ниво ${FROM_LEVEL.poach}.`); if ((v as number) <= h.v) return say(`Сега добива +${h.v} %. Понуди повеќе.`); if (h.o !== undefined && day - h.o < POACH.rest) return say(`Неодамна доби понуда. Пак за ${days(POACH.rest - day + h.o)}.`); }
    if (this.full(id, key, q.k, 'job', f.id)) return; if (h) h.o = day; this.makes({ what: 'job', firm: f.id, a: key, an: name(p.name), b: q.k, bn: name(q.q.name), v: v as number, ...(old && { old: old.id, open: t + POACH.match * HOUR, until: t + POACH.open * HOUR }) }, `${p.name} ти нуди работа во „${this.plain(f)}“: +${v} % на платата.`);
    if (old) { this.f.writes(old.own[0][0], `${p.name} нуди работа на ${q.q.name} од „${this.plain(old)}“: +${v} %. Имаш ${POACH.match} часа да го понудиш истото, во „Мои места“.`); this.tells(old.own[0][0]); } say('Понудата е пратена');
  }
  private starts(id: string, key: string, d: Deal, f: Firm, p: Player) {
    const say = (t: string) => this.f.note(id, t), old = this.worksAt(key); if (d.open && this.h.now() < d.open && !d.same && old) return say('Сегашниот газда има уште време да одговори. Почекај малку.'); if (f.own[0][0] !== d.a || old === f || f.own[0][0] === key || (f.staff?.length ?? 0) >= STAFF.most[f.kind]) return this.back(d), say('Ова место веќе е пополнето');
    if (old) { this.lets(old, key); this.f.writes(old.own[0][0], `${p.name} премина да работи во „${this.plain(f)}“.`); } this.deals = this.deals.filter((o) => o !== d); this.employs(f, key, p.name, d.v); this.f.writes(d.a, `${p.name} прифати! Од денес работи во „${this.plain(f)}“.`); say(`Добредојде на работа! „${this.plain(f)}“: до ${STAFF.shifts} смени на ден, на самото место.`); this.tells(d.a, key, old?.own[0][0]);
  }
  /** A shift begins: three guests, like for the owner. */
  private shift(id: string, key: string, f: Firm, p: Player) {
    const say = (t: string) => this.f.note(id, t); if (!this.hand(f, key) && !this.pacts.some((x) => x.b === key && x.firm === f.id)) return; if (this.f.shut(f, this.f.today())) return say('Местото е затворено'); if (this.did(f, key) >= STAFF.shifts) return say('Трите смени за денес се готови. Утре пак!');
    if (p.car != null || !reaches(f.kind, f.spot, p.x, p.y, 1)) return say(`Се работи на самото место: ${whereOf(f.kind, f.spot)}`); this.f.serves(id, f);
  }
  shifted(id: string, f: Firm, grade: 0 | 1 | 2 | 3) {
    const key = this.f.key(id); if (key === undefined || this.did(f, key) >= STAFF.shifts) return; const h = this.hand(f, key), x = this.pacts.find((o) => o.b === key && o.firm === f.id); if (!h && !x) return; this.works(f, key, grade); if (h) h.n++; this.f.works.counts(f, grade); const more = h ? h.v / 100 + (this.h.crew?.adds(f, key) ?? 0) : 0; if (h) this.h.crew?.shift(f, key, h.w, STAFF.minutes, grade);
    this.h.work(id, STAFF.minutes, grade, 'Смена во дуќан', more > 0 ? { v: more, most: topOf(f.kind), paid: (den) => { f.now.f += den; f.now.r -= den; } } : undefined);
    if (x && grade < 3) { const den = x.left === 1 ? x.den - x.paid : Math.floor(x.den / x.n); x.paid += den; x.left--; this.h.pay(id, den, 0, 'Договор'); if (!x.left) { this.pacts = this.pacts.filter((o) => o !== x); this.f.gives(key, x.dep, 'Договорот е исполнет! И капарот ти е вратен.', 'Вратен капар'); this.f.writes(x.a, `${x.bn} го исполни договорот: ${shifts(x.n)} во „${this.plain(f)}“.`); this.h.kept?.(x.a, key); } this.h.purses().save(); }
    this.tells(key, f.own[0][0]);
  }

  /* ---------- contracts for shifts ---------- */
  private contracts(id: string, key: string, f: Firm, p: Player, to: unknown, v: unknown) {
    const say = (t: string) => this.f.note(id, t), u = this.h.purse(id)!, [n, one, d] = Array.isArray(v) ? v : [], q = this.player(to, key); if (!whole(n, 1, WORK.shifts) || !whole(one, WORK.least, WORK.most) || !whole(d, 1, WORK.days) || n > d * STAFF.shifts) return; const den = n * one; if (levelOf(u.xp) < FROM_LEVEL.work) return say(`Договор со играч од ниво ${FROM_LEVEL.work}`);
    if (!q) return say('Може само некој што е во градот и има паричник'); if (levelOf(q.u.xp) < FROM_LEVEL.worker) return say(`Работа во дуќан се зема од ниво ${FROM_LEVEL.worker}`); if (u.coins < den) return say(`Треба да оставиш ${dots(den)} ден, а имаш ${dots(u.coins)}`); if (this.pacts.some((x) => x.b === q.k && x.firm === f.id)) return say('Веќе имате договор за ова место'); if (this.full(id, key, q.k, 'work', f.id)) return;
    this.h.pay(id, -den, 0, 'Оставено за договор'); this.makes({ what: 'work', firm: f.id, a: key, an: name(p.name), b: q.k, bn: name(q.q.name), n, den, days: d, held: den }, `${p.name} ти нуди договор: ${shifts(n)} во „${this.plain(f)}“ за ${dots(den)} ден, рок ${days(d)}.`); this.h.purses().save(); say(`Понудата е пратена, а ${dots(den)} ден се настрана.`);
  }
  private signs(id: string, key: string, u: Kept, d: Deal, f: Firm, p: Player) {
    const say = (t: string) => this.f.note(id, t), dep = Math.ceil(d.den * WORK.broken), why = tooMuch(u, dep, this.h.now()); if (u.coins < dep) return say(`Капарот е ${dots(dep)} ден, а имаш ${dots(u.coins)}`); if (why || f.own[0][0] === key || this.pacts.some((x) => x.b === key && x.firm === f.id)) return say(why ?? 'Веќе имате договор за ова место');
    this.deals = this.deals.filter((o) => o !== d); if (dep) this.h.pay(id, -dep, 0, 'Капар за договор'); this.pacts.push({ id: `p${this.next++}`, firm: f.id, a: d.a, an: d.an, b: key, bn: name(p.name), n: d.n, left: d.n, den: d.den, paid: 0, dep, until: this.h.now() + d.days * DAY }); this.f.dirty = true; this.h.purses().save();
    this.f.writes(d.a, `${p.name} го потпиша договорот за „${this.plain(f)}“.`); say(`Потпишано: ${shifts(d.n)}, рок ${days(d.days)}. Секоја смена се плаќа веднаш.`); this.tells(d.a, key);
  }
  /** Somebody did not keep it: a fifth of the rest goes to the other one, everything else back to where it came from. */
  private broken(x: Pact, byA: boolean) {
    this.pacts = this.pacts.filter((o) => o !== x); const rest = x.den - x.paid, fine = Math.min(byA ? rest : x.dep, Math.floor(rest * WORK.broken)), a = byA ? rest - fine : rest + fine, b = byA ? x.dep + fine : x.dep - fine; this.f.dirty = true;
    this.f.gives(x.a, a, byA ? `Договорот со ${x.bn} е прекинат од твоја страна. Се враќаат ${dots(a)} ден.` : `${x.bn} не го исполни договорот. Се враќаат ${dots(a)} ден, со отштета.`, 'Прекинат договор'); this.f.gives(x.b, b, byA ? `Договорот со ${x.an} пропадна без твоја вина. Доби ${dots(b)} ден: капарот и отштета.` : `Договорот со ${x.an} не е исполнет. Од капарот се враќаат ${dots(b)} ден.`, 'Прекинат договор'); this.h.purses().save(); this.tells(x.a, x.b);
  }
  /** This place is gone, or `from` does not run it any more: nobody waits for anything there. */
  ended(f: Firm, from?: string) {
    for (const x of this.pacts.filter((o) => o.firm === f.id && (from === undefined || o.a === from))) this.broken(x, true); for (const d of this.deals.filter((o) => o.firm === f.id || o.old === f.id)) if (d.firm === f.id) this.back(d, d.held ? `Понудата за „${this.plain(f)}“ веќе не важи. Парите ти се вратени.` : ''); else { delete d.old; delete d.open; }
    for (const s of f.staff ?? []) { this.f.writes(s.k, `„${this.plain(f)}“ има нов газда, па твојата работа таму заврши.`); } const l = f.staff?.map((s) => s.k) ?? []; delete f.staff; delete f.help; delete f.want; delete f.sup; delete f.duel; this.f.dirty = true; this.tells(...l);
  }
  /** Offers and contracts whose time is over. */
  settle() {
    for (const f of this.f.firms) if (f.staff) this.dues(f); const t = this.h.now(); for (const d of this.deals.filter((o) => t >= o.until)) this.back(d, `Нема одговор од ${d.bn}. Понудата истече${d.held ? ' и парите се вратени' : ''}.`);
    for (const x of this.pacts.filter((o) => t >= o.until)) { const f = this.f.firms.find((o) => o.id === x.firm); this.broken(x, !f || this.f.shut(f, this.f.today())); }
  }

  /* ---------- owners together ---------- */
  private guild(key: string) { return this.guilds.find((g) => g.m.some(([k]) => k === key)); }
  private united(key: string) { const g = this.guild(key); return g && g.m.length > 1 ? g : undefined; }
  private joins(id: string, key: string, d: Deal, p: Player) {
    const g = this.guild(d.a); if (!g || g.m.length >= GUILD.most || this.guild(key) || !this.f.led(key).length) { this.back(d); return this.f.note(id, g && g.m.length >= GUILD.most ? 'Еснафот е полн' : 'Поканата веќе не важи за тебе'); }
    this.deals = this.deals.filter((o) => o !== d); g.m.push([key, name(p.name)]); this.f.dirty = true; for (const [k] of g.m) { if (k !== key) this.f.writes(k, `${p.name} влезе во „${WORDS[g.n]}“.`); this.tells(k); } this.f.note(id, `Добредојде во еснафот „${WORDS[g.n]}“!`);
  }

  /* ---------- what a place gets from all this ---------- */
  private twins(f: Firm) { const key = f.own[0][0]; return f.name < REAL && levelOf(this.h.purses().get(key)?.xp ?? 0) >= FROM_LEVEL.chain && this.f.led(key).some((o) => o !== f && o.name % WORDS.length === f.name % WORDS.length && o.name < REAL); }
  /** How much more it is liked, what the goods cost against the usual, and what card and dues take, as part of a normal day. */
  gains(f: Firm, day: number, hour = 0) { const g = this.united(f.own[0][0]); return { like: (f.card ? CARD.like : 1) * (g ? GUILD.like : 1) * (this.twins(f) ? CHAIN : 1) * (1 + STAFF.like * this.good(f, day)) * (f.help && day <= f.visit ? 1 + HELPER.like : 1) * (f.mus === day && hour >= MUSIC.from && hour < MUSIC.to ? MUSIC.like : 1) * (f.flyer !== undefined && f.flyer >= day ? POSTER_TOWN.like : 1), cost: (g ? GUILD.goods : 1) * (f.sup && f.sup[1] >= day ? 1 - SUPPLIERS[f.sup[0]].off : 1), fee: (f.card ? CARD.fee : 0) + (g ? GUILD.fee : 0) + (f.help ? HELPER.fee : 0) }; }
  /** Goods that have to be taken today, as part of a normal day at normal cost. */
  least(f: Firm, day: number) { return f.sup && f.sup[1] >= day ? SUPPLIERS[f.sup[0]].least * (1 - SUPPLIERS[f.sup[0]].off) : 0; }

  /* ---------- rivals who react ---------- */
  /** What an invented one does now, on top of who they are. */
  rival(kind: number, spot: number, day: number, still = false) { const k = `${kind}-${spot}`, m = still ? undefined : this.moves[k], on = m && m.to >= day ? MOVES[m.m] : undefined; return { seen: on?.seen ?? 1, like: (on?.like ?? 1) * ((this.tired[k] ?? -1) >= day ? DUEL.tired : 1) }; }
  /** Every evening counts: who had more guests, me or the one across the street? Before the day is put away. */
  evening(f: Firm, day: number) {
    const st = this.f.street(f.kind, day), taken = (s: number) => realOf(f.kind, s) !== undefined || (this.tired[`${f.kind}-${s}`] ?? -1) >= day || this.f.firms.some((o) => o.kind === f.kind && o.spot === s); if (!f.duel || taken(f.duel[0]) || !st.liked.has(f.duel[0])) { const l = [...st.liked].filter(([s]) => !taken(s)).sort((a, b) => b[1] - a[1])[0]; if (!l) { delete f.duel; return; } f.duel = [l[0], 0, 0]; }
    const d = f.duel, k = `${f.kind}-${d[0]}`, like = st.liked.get(d[0])!, him = servedOf(f.kind, like, st.sum - like, st.places, st.more), won = f.now.s > him, who = rivalOf(f.kind, d[0]).name, key = f.own[0][0], id = this.f.idOf(this.h.purses().get(key)); d[won ? 1 : 2]++;
    if (d[1] >= DUEL.wins) { f.wins = (f.wins ?? 0) + 1; this.tired[k] = day + DUEL.rest; delete this.moves[k]; delete f.duel; this.f.writes(key, `Победа! „${this.plain(f)}“ имаше ${DUEL.wins} подобри вечери од ${who}. Една недела соперникот ќе се одмора од тебе, а гостите доаѓаат кај другите.`); return; }
    if (d[2] >= DUEL.wins) { f.duel = [d[0], 0, 0]; if (id) this.f.note(id, `${who} оваа рунда имаше повеќе гости. Почнува нова, од нула.`); return; }
    if (won && (this.moves[k]?.to ?? -1) <= day && hash(day, f.kind, d[0], 9) < 0.5) { const m = Math.floor(hash(day, d[0], f.kind, 11) * MOVES.length) % MOVES.length; this.moves[k] = { m, to: day + MOVES[m].days, by: f.id }; if (id) this.f.note(id, `${who} ${MOVES[m].say}, заради „${this.plain(f)}“! Види во книгите што можеш.`); }
  }
  /** After the last day of a week: the place with most guests of its kind, if it did at least as well as usual. */
  week(day: number) {
    for (const [k, to] of Object.entries(this.moves)) if (to.to < day) delete this.moves[k]; for (const [k, to] of Object.entries(this.tired)) if (to < day) delete this.tired[k]; if (weekOf(day + 1) === weekOf(day)) return; this.best = {};
    for (const kind of [0, 1, 2, 3, 4, 5]) { const l = this.f.firms.filter((f) => f.kind === kind && f.last.length >= 7).map((f) => ({ f, n: f.last.slice(-7).reduce((s, d) => s + d[0], 0) })).sort((a, b) => b.n - a.n)[0]; if (l && l.n >= (7 * normalOf(kind)) / TICKET[kind]) { this.best[kind] = l.f.id; for (const [k] of l.f.own) this.f.writes(k, `„${this.plain(l.f)}“ е место на неделата! Најмногу гости од сите: ${dots(l.n)}.`); } }
  }

  /* ---------- what a browser is told: never a key ---------- */
  private at(f: Firm): At { return { id: f.id, kind: f.kind, spot: f.spot, name: f.name }; }
  side(f: Firm, key: string, st: ReturnType<Firms['street']>): BooksSide {
    const day = this.f.today(), g = this.gains(f, day), d = f.duel, k = d && `${f.kind}-${d[0]}`, m = k ? this.moves[k] : undefined, on = m && m.to >= day ? m : undefined, hour = this.f.hour(); let lost = 0;
    if (d && on) { const x = this.rival(f.kind, d[0], day), like = st.liked.get(d[0]) ?? 0, plain = (like / x.like) * x.seen ** 1.8 * this.rival(f.kind, d[0], day, true).like, mine = st.liked.get(f.spot) ?? 0, now = servedOf(f.kind, mine, st.sum - mine, st.places, st.more), was = servedOf(f.kind, mine, st.sum - mine - like + plain, st.places, st.more); lost = (was - now) * (f.p - SUPPLY) * (1 - (this.h.tax?.() ?? PROFIT_TAX)); }
    return {
      part: this.n(f, key), lead: f.own[0][0] === key, free: this.free(f), holders: f.own.map(([o, n]) => [f.cut?.[o].w ?? f.who, n, Math.max(0, day - (f.cut?.[o].v ?? f.visit))]), staff: (f.staff ?? []).map((s) => [s.w, s.v, this.did(f, s.k), s.n, ...((s.lo && s.lo[0] < s.v) || s.z ? [s.lo && s.lo[0] < s.v ? s.lo[0] : -1, ...(s.z ? [Math.max(0, s.z - this.h.now())] : [])] : [])] as BooksSide['staff'][0]), ...(f.help && { help: true as const }), ...(f.want !== undefined && { want: f.want }), shifts: this.good(f, day),
      ...(f.sup && f.sup[1] >= day && { sup: { k: f.sup[0], days: f.sup[1] - day + 1 } }), card: !!f.card, music: f.mus === day ? 'on' : hour >= MUSIC.from ? 'late' : 'no', ...(this.united(f.own[0][0]) && { guild: WORDS[this.united(f.own[0][0])!.n] }), chain: this.twins(f), ...g, ...(f.kind === FACTORY && { works: this.f.works.told(f, key) }),
      ...(d && { rival: { name: rivalOf(f.kind, d[0]).name, me: d[1], him: d[2], ...(on && { move: on.m, days: on.to - day + 1, lost: Math.max(0, lost) }) } }), wins: f.wins ?? 0, rests: Object.entries(this.tired).filter(([x, to]) => to >= day && x.startsWith(`${f.kind}-`)).map(([x, to]) => ({ name: rivalOf(f.kind, Number(x.split('-')[1])).name, days: to - day + 1 })),
    };
  }
  private tells(...keys: (string | undefined)[]) { for (const k of new Set(keys)) { const id = k === undefined ? undefined : this.f.idOf(this.h.purses().get(k)); if (id) this.tell(id); } }
  tell(id: string) {
    const key = this.f.key(id), u = this.h.purse(id), t = this.h.now(); if (key === undefined || !u) return; const g = this.guild(key), of = (x?: string) => this.f.firms.find((f) => f.id === x), rank = Math.max(1, u.work?.r[CAREERS.indexOf('shop')] ?? 1);
    const offers = this.deals.filter((d) => d.a === key || d.b === key || (d.old && !d.same && of(d.old)?.own[0][0] === key)).map((d): Offer => {
      const f = of(d.firm), mine = d.a === key, match = !mine && d.b !== key, l = f?.last.slice(-7) ?? [], was = of(d.old)?.staff?.find((s) => s.k === d.b)?.v;
      return { id: d.id, what: d.what, mine, who: mine ? d.bn : d.an, left: Math.max(0, d.until - t), ...(f && { at: this.at(f) }), ...(d.n && { n: d.n }), ...(d.den && { den: d.den }), ...(d.days && { days: d.days }), ...(d.what === 'job' && { v: d.v }), ...(d.what === 'work' && { dep: Math.ceil(d.den * WORK.broken) }), ...(d.what === 'guild' && g?.n === undefined && { name: WORDS[this.guild(d.a)?.n ?? 0] }),
        ...(f && (d.what === 'share' || d.what === 'take') && { ...(l.length && { brings: Math.round(((l.reduce((s, x) => s + x[2], 0) / l.length) * d.n) / TEN) }), worth: partPrice(valueOf(f.kind, f.ups), d.n), owe: Math.ceil((f.owe * d.n) / TEN) }), ...(was !== undefined && { was }), ...(d.open && !d.same && t < d.open && { wait: d.open - t }), ...(match && { match: true as const, name: d.bn }) };
    });
    const pacts = this.pacts.filter((x) => x.a === key || x.b === key).flatMap((x) => { const f = of(x.firm); return f ? [{ id: x.id, mine: x.a === key, who: x.a === key ? x.bn : x.an, at: this.at(f), n: x.n, left: x.left, den: x.den, paid: x.paid, dep: x.dep, ms: Math.max(0, x.until - t) }] : []; });
    const jobs = this.f.firms.filter((f) => this.hand(f, key) || this.pacts.some((x) => x.b === key && x.firm === f.id)).map((f) => ({ at: this.at(f), who: f.who, v: this.hand(f, key)?.v ?? -1, today: this.did(f, key), wage: WAGE_MIN[rank - 1] * STAFF.minutes, top: topOf(f.kind), open: !this.f.shut(f, this.f.today()), ...(this.hand(f, key)?.z && { out: Math.max(0, this.hand(f, key)!.z! - t) }) }));
    this.h.tell(id, { t: 'side', offers, pacts, jobs, ...(g && { guild: { name: WORDS[g.n], who: g.m.map(([, w]) => w) } }) });
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; id?: unknown; to?: unknown; v?: unknown }) {
    const u = this.h.purse(id), p = this.p(id), key = this.f.key(id); if (!u || !p || key === undefined) return; if (!this.f.on) return this.f.note(id, 'Денес сите дуќани се затворени. Врати се подоцна.'); this.f.settle(); this.settle(); this.f.visits(id);
    const say = (t: string) => this.f.note(id, t), v = m.v, level = levelOf(u.xp), from = (l: number, what: string) => level < l && (say(`${what} од ниво ${l}`), true);
    switch (m.do) {
      case 'see': return this.tell(id);
      case 'buy': return this.buys(id, u, key, p, m.id, v);
      case 'yes': case 'no': return this.answers(id, key, m.id, m.do === 'yes');
      case 'match': { const d = this.deals.find((o) => o.id === m.id), f = d?.old ? this.f.firms.find((o) => o.id === d.old) : undefined, h = f && this.hand(f, d!.b); if (!d || !f || !h || d.same || f.own[0][0] !== key) return this.tell(id); h.v = Math.max(h.v, d.v); d.same = 1; this.f.dirty = true; this.f.writes(d.b, `И „${this.plain(f)}“ ти нуди +${h.v} %. Ти бираш каде ќе работиш.`); say('Понудено е истото. Сега бира вработениот.'); return this.tells(d.a, d.b, key); }
      case 'break': { const x = this.pacts.find((o) => o.id === m.id && (o.a === key || o.b === key)); if (x) this.broken(x, x.a === key); return this.tell(id); }
      case 'guild': { if (from(FROM_LEVEL.guild, 'Еснаф основаш') || !whole(v, 0, WORDS.length - 1)) return; if (this.guild(key)) return say('Веќе си во еснаф'); if (!this.f.led(key).length) return say('Прво ти треба свое место'); this.guilds.push({ id: `g${this.next++}`, n: v, m: [[key, name(p.name)]] }); this.f.dirty = true; return this.tell(id); }
      case 'invite': { const g = this.guild(key), q = this.player(m.to, key); if (!g || from(FROM_LEVEL.guild, 'Во еснаф каниш')) return; if (!q) return say('Може само некој што е во градот и има паричник'); if (g.m.length >= GUILD.most) return say(`Најмногу ${GUILD.most} во еден еснаф`); if (this.guild(q.k) || !this.f.led(q.k).length || levelOf(q.u.xp) < FROM_LEVEL.guild) return say(`${q.q.name} мора да води свое место, да е на ниво ${FROM_LEVEL.guild} и да не е во друг еснаф`); if (this.full(id, key, q.k, 'guild')) return; this.makes({ what: 'guild', a: key, an: name(p.name), b: q.k, bn: name(q.q.name) }, `${p.name} те кани во еснафот „${WORDS[g.n]}“.`); return say('Поканата е пратена'); }
      case 'leave': { const g = this.guild(key); if (!g) return this.tell(id); g.m = g.m.filter(([k]) => k !== key); if (!g.m.length) this.guilds = this.guilds.filter((o) => o !== g); for (const [k] of g.m) this.f.writes(k, `${p.name} излезе од „${WORDS[g.n]}“.`); for (const d of this.deals.filter((o) => o.what === 'guild' && o.a === key)) this.back(d); this.f.dirty = true; return this.tells(key, ...g.m.map(([k]) => k)); }
    }
    const f = this.f.firms.find((o) => o.id === m.id); if (!f) return this.f.shows(id); const lead = f.own[0][0] === key, mine = this.n(f, key);
    switch (m.do) {
      case 'take': return this.asks(id, key, f, p, v);
      case 'shift': return this.shift(id, key, f, p);
      case 'apply': {
        if (lead || f.want === undefined || (f.staff?.length ?? 0) >= STAFF.most[f.kind]) { this.f.shows(id); return say('Ова место веќе е пополнето'); } if (from(FROM_LEVEL.worker, 'Работа во дуќан се зема') || this.hand(f, key)) return; const old = this.worksAt(key); if (old) return say(`Веќе работиш во „${this.plain(old)}“. Прво дај отказ таму.`);
        const pct = f.want; this.employs(f, key, p.name, pct); this.f.writes(f.own[0][0], `${p.name} се вработи во „${this.plain(f)}“ со +${pct} %.`); say(`Добредојде на работа! До ${STAFF.shifts} смени на ден, на самото место.`); this.f.shows(id); return this.tells(key, f.own[0][0]);
      }
      case 'quit': if (!this.hand(f, key)) return this.tell(id); this.lets(f, key); this.f.writes(f.own[0][0], `${p.name} веќе не работи во „${this.plain(f)}“.`); this.f.shows(id); return this.tells(key, f.own[0][0]);
      case 'out': { if (!f.cut || !whole(v, 1, mine)) return; const who = f.cut[key].w, den = this.leaves(f, key, v); this.h.pay(id, den, 0, 'Продаден удел'); for (const [k] of f.own) if (k !== key) this.f.writes(k, `${who} му продаде ${parts(v)} од „${this.plain(f)}“ на градот. Твоите делови се исти.`); this.h.purses().save(); say(`Продадено. Доби ${dots(den)} ден.`); this.f.shows(id); if (this.f.firms.includes(f) && this.n(f, key)) this.f.books(id, f); return; }
      case 'offer': return mine ? this.offers(id, key, f, p, m.to, v) : undefined;
    }
    if (!lead) return mine ? say(`Ова го решава ${f.who}, со најмногу делови`) : undefined; if (f.care !== undefined) return say('Прво плати ги сметките');
    switch (m.do) {
      case 'want': if (v === -1) delete f.want; else { if (from(FROM_LEVEL.hire, 'Вработуваш') || !STAFF.steps.includes(v as number) || !this.room(id, f)) return; f.want = v as number; say(`Огласот е пуштен: +${v} % на платата. Секој во градот може да се јави.`); } break;
      case 'hire': return this.hires(id, key, f, p, m.to, v);
      case 'raise': { const [i, pct] = Array.isArray(v) ? v : [], h = f.staff?.[i as number]; if (!h || !STAFF.steps.includes(pct) || (pct <= h.v && !(h.lo && h.lo[0] < h.v && pct === h.v))) return; h.v = pct; if (h.lo && h.lo[0] < pct) h.lo[0] = pct; this.f.writes(h.k, `Подобра плата во „${this.plain(f)}“: сега +${pct} %.`); this.tells(h.k); break; }
      // One step, once a week, and from tomorrow on: whoever is in the middle of a shift is paid as agreed
      case 'lower': { const h = f.staff?.[v as number], day = this.f.today(), at = h ? STAFF.steps.indexOf(h.v) : -1; if (!whole(v, 0, 9) || !h || at < 1) return; if (h.lo && day - h.lo[2] < NOTICE.lower) return say(`Платата се намалува најмногу еднаш неделно. Пак за ${days(NOTICE.lower - day + h.lo[2])}.`); h.lo = [STAFF.steps[at - 1], day + 1, day]; this.f.writes(h.k, `Платата во „${this.plain(f)}“ од утре е +${h.lo[0]} %. Денешните смени се по старо.`); this.tells(h.k); break; }
      // A day's notice, or the shifts of this day paid at once; -1: it was not meant like that
      case 'fire': {
        const [i, now] = Array.isArray(v) ? v : [v, 0], h = f.staff?.[i as number]; if (!whole(i, 0, 9) || !h) return;
        if (now === -1) { if (!h.z) return; delete h.z; this.f.writes(h.k, `Сепак остануваш во „${this.plain(f)}“!`); this.tells(h.k); break; }
        if (now !== 1) { if (h.z) return; h.z = this.h.now() + NOTICE.ms; this.f.writes(h.k, `Работата во „${this.plain(f)}“ завршува за 24 часа. Дотогаш смените ти се плаќаат, а звањето останува твое.`); this.tells(h.k); break; }
        const den = severance(this.h.purses().get(h.k)?.work?.r[CAREERS.indexOf('shop')] ?? 1, this.did(f, h.k), h.v), t = this.h.now(), why = den ? tooMuch(u, den, t) : null; if (u.coins < den) return say(`За веднаш треба да ги платиш денешните смени: ${dots(den)} ден, а имаш ${dots(u.coins)}`); if (why) return say('Толку одеднаш денес не може. Може со најава од 24 часа.');
        if (den) { gave(u, den, t); this.h.pay(id, -den, 0, 'Платени смени'); } this.lets(f, h.k); this.f.gives(h.k, den, `Работата во „${this.plain(f)}“ заврши. ${den ? `Доби ${dots(den)} ден за денешните смени. ` : ''}Звањето останува твое.`, 'Платени смени'); this.h.purses().save(); this.tells(h.k); break;
      }
      case 'helper': if (!v) { if (!f.help) return; delete f.help; } else { if (f.help || realOf(f.kind, f.spot) !== undefined || !this.room(id, f)) return; f.help = 1; say('Помошникот почнува веднаш. Помага само во деновите кога и ти наминуваш.'); } break;
      case 'work': return this.contracts(id, key, f, p, m.to, v);
      case 'supply': {
        const day = this.f.today(), had = f.sup && f.sup[1] >= day ? f.sup : undefined; if (v === -1) { if (!had) return; const den = supplyBreak(f.kind, had[0], had[1] - day + 1); if (u.coins < den) return say(`Прекинот чини ${dots(den)} ден, а имаш ${dots(u.coins)}`); if (den) this.h.pay(id, -den, 0, 'Прекинат договор'); delete f.sup; break; }
        if (from(FROM_LEVEL.supply, 'Договор за набавка') || !whole(v, 0, SUPPLIERS.length - 1)) return; if (had) return say('Веќе имаш договор за набавка'); f.sup = [v, day + SUPPLIERS[v].days - 1]; break;
      }
      case 'card': if (from(FROM_LEVEL.card, 'Картичка за верни гости')) return; if (v) f.card = 1; else delete f.card; break;
      case 'music': { const day = this.f.today(), den = musicCost(f.kind); if (from(FROM_LEVEL.music, 'Вечер со музика') || f.kind < MUSIC.kind || f.mus === day) return; if (this.f.hour() >= MUSIC.from) return say('Доцна е за вечерва. Утре музичарите се слободни до 18 часот.'); if (f.owe >= 1) return say('Прво плати ги сметките'); f.mus = day; f.now.a += den; f.now.r -= den; say('Договорено! Од 18 до 22 часот свири жива музика.'); break; }
      default: return;
    }
    this.f.dirty = true; this.f.books(id, f); this.tell(id);
  }
}
