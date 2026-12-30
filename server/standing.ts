/** Standing in town, what somebody has day by day, their diary and their skills. It only counts what is there: no money begins here. */
import { createHash } from 'node:crypto';
import { dayOf, weekOf } from '../shared/clock.js';
import { NAMES } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import { belongings, BEST_FROM, changeCost, CODE, DIARY, freePoints, giftsEnough, givenOf, GIVING, HIST, markOf, NAMES_OF, PEOPLE, PERK, peopleOf, pointsAt, reached, REAL, spentOf, standing, thinned, tipOf, type Dot, type Entry, type Person, type Place, type Row, type Score } from '../shared/standing.js';
import type { Firm } from './firms.js';
import type { Kept, Purses } from './purse.js';

/** What a purse keeps of this. All of it may be missing. */
export interface StandingKept {
  /** steps in each line, and the day they were changed last */ perk?: number[]; changed?: number; /** what they had in the morning */ hist?: Dot[]; diary?: Entry[];
  /** whom they served, and when last: a number for the invented ones, a short hash for players */ served?: Record<string, number>; /** gifts to the town by week */ given?: [number, number][];
  /** others may see what they have */ shown?: 1; /** what they are called in the list */ called?: string;
}
export const STANDING_KEYS = ['perk', 'changed', 'hist', 'diary', 'served', 'given', 'shown', 'called'];
const RICH = 1_000_000_000, whole = (v: unknown): v is number => Number.isInteger(v), day = (v: unknown): v is number => whole(v) && v >= 0 && v < 1e6;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Out of the file: what makes no sense is left out, everything has an end. */
export function cleanStanding(v: Record<string, unknown>): StandingKept {
  const out: StandingKept = {}, pair = (x: unknown): x is [number, number] => Array.isArray(x) && x.length === 2 && day(x[0]) && whole(x[1]) && Math.abs(x[1]) <= RICH;
  if (Array.isArray(v.perk)) { const p = Array.from({ length: PERK.lines }, (_, i) => { const n = (v.perk as unknown[])[i]; return whole(n) ? Math.max(0, Math.min(PERK.steps, n)) : 0; }); if (spentOf(p) && spentOf(p) <= PERK.all) out.perk = p; }
  if (day(v.changed)) out.changed = v.changed; if (Array.isArray(v.hist)) out.hist = v.hist.filter(pair).slice(-HIST.most).map(([d, n]) => [d, n]);
  if (Array.isArray(v.diary)) out.diary = v.diary.filter((x): x is Entry => Array.isArray(x) && x.length === 3 && day(x[0]) && whole(x[1]) && whole(x[2])).slice(0, DIARY).map(([d, c, n]) => [d, c, n]);
  if (isObj(v.served)) out.served = Object.fromEntries(Object.entries(v.served).filter((e): e is [string, number] => /^[\w-]{1,12}$/.test(e[0]) && day(e[1])).sort((a, b) => b[1] - a[1]).slice(0, PEOPLE.most));
  if (Array.isArray(v.given)) out.given = v.given.filter((x) => pair(x) && x[1] > 0).slice(-GIVING.weeks - 1).map(([w, n]) => [w, n]);
  if (v.shown) out.shown = 1; const called = cleanText(v.called, MAX_NAME); if (called) out.called = called; return out;
}

export interface StandingHost {
  now(): number; /** everybody whose browser is connected */ here(): Player[]; purse(id: string): Kept | undefined; purses(): Purses; firms(): { on: boolean; firms: Firm[]; /** money of this key in offers and contracts */ held?(key: string): number }; /** worth of the homes of this key, and the loans */ home?(key: string): [number, number] | undefined;
  tell(id: string, m: ServerMsg): void; /** the one way money moves */ pay(id: string, den: number, xp: number, what: string): void;
}
/** One of the list; `u` never leaves the server. */
interface Listed { u: Kept; name: string; all: number; worth: number; fresh: boolean }
const MINUTE = 60_000, AROUND = 10, /** days until somebody who sleeps leaves the list, and days one is new */ GONE = 30, NEW = 30, /** xp from which on somebody is more than a visitor */ STAYS = 50;

export class Standing {
  private list: Listed[] = []; private listAt = -Infinity; private minuteAt = -Infinity; /** the level at the last look */ private levels = new WeakMap<Kept, number>();
  constructor(private h: StandingHost) {}

  private day() { return dayOf(this.h.now()); }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private place = (key: string) => (f: Firm): Place => ({ kind: f.kind, rep: f.rep, ups: f.ups, share: f.own.reduce((s, [k, n]) => (k === key ? s + n / 10 : s), 0), till: Math.max(0, f.till + f.now.r - f.got) + (f.cut?.[key]?.t ?? 0) / (f.own.reduce((s, [k, n]) => (k === key ? s + n / 10 : s), 0) || 1), owe: f.owe });
  private places(u: Kept): Place[] { const key = this.h.purses().keyOf(u); return key === undefined ? [] : this.h.firms().firms.filter((f) => f.own.some(([k]) => k === key)).map(this.place(key)); }
  /** With their homes, which are not kept in the purse. */
  private whole(u: Kept, key = this.h.purses().keyOf(u)): Person { const home = key === undefined ? undefined : this.h.home?.(key); const held = key === undefined ? 0 : this.h.firms().held?.(key) ?? 0; return home || held ? { ...u, ...(home && { home }), ...(held && { held }) } : u; }
  score(u: Kept, places = this.places(u)): Score { const d = this.day(); return standing(this.whole(u), places, d, weekOf(d)); }

  /* ---------- what happens in town ---------- */
  /** They did something for somebody: an invented one by name, or a player by id. One person counts once. */
  served(id: string, who: { name?: string; id?: string }) {
    const u = this.h.purse(id), v = who.id === undefined ? undefined : this.h.purse(who.id), n = NAMES.indexOf(who.name ?? ''); if (!u || v === u) return;
    const key = v ? this.h.purses().keyOf(v) : undefined, k = key !== undefined ? REAL + createHash('sha256').update(key).digest('base64url').slice(0, 9) : who.id === undefined && n >= 0 ? String(n) : ''; if (!k) return;
    const d = this.day(), all = (u.served ??= {}); if (all[k] === d) return; all[k] = d;
    const old = Object.entries(all).filter(([, x]) => d - x < PEOPLE.days + PERK.steps).sort((a, b) => b[1] - a[1]); if (old.length < Object.keys(all).length || old.length > PEOPLE.most) u.served = Object.fromEntries(old.slice(0, PEOPLE.most)); this.h.purses().touch();
  }
  /** Something for the town, or for somebody who asks. */
  gave(id: string, den: number) {
    const u = this.h.purse(id), w = weekOf(this.day()); if (!u || !(den > 0)) return; const l = (u.given ?? []).filter(([x]) => w - x < GIVING.weeks), last = l.at(-1);
    if (last?.[0] === w) last[1] = Math.min(RICH, last[1] + den); else l.push([w, den]); u.given = l; this.h.purses().touch();
  }

  /* ---------- day by day ---------- */
  /** The first look of a day writes down what they have; every look finds what is new for the diary. `quiet`: they are leaving. */
  look(id: string, quiet = false) {
    const u = this.h.purse(id); if (!u || !this.h.firms().on) return; const d = this.day(), places = this.places(u), s = this.score(u, places), touch = () => this.h.purses().touch(), hist = u.hist ?? [], last = hist.at(-1);
    if (!last || last[0] < d) { u.hist = thinned([...hist, [d, s.worth]], d); touch(); }
    const level = levelOf(u.xp), was = this.levels.get(u); this.levels.set(u, level); if (was !== undefined && pointsAt(level) > pointsAt(was) && freePoints(u) && !quiet) this.note(id, 'Доби поен за вештини! Избери каде оди во „Кариера“.');
    if (!u.diary) {
      // Whoever was here before begins today, with everything they already have
      u.diary = u.since === d && u.xp < STAYS ? [[d, CODE.hello, 0]] : [...reached(u, places, s, d).map(([c, n]): Entry => [0, c, n]), u.since === undefined ? [d, CODE.begun, 0] : [u.since, CODE.hello, 0]]; return touch();
    }
    const had = new Set(u.diary.map(([, c, n]) => markOf(c, n))), fresh = reached(u, places, s, d).filter(([c, n]) => !had.has(markOf(c, n)));
    for (const [c, n] of fresh) { if (u.diary.length >= DIARY) break; u.diary.push([d, c, n]); touch(); }
    const named = fresh.findLast(([c]) => c === CODE.named); if (named && !quiet) this.note(id, `Угледот ти порасна! Градот сега вели: „${NAMES_OF[named[1]]}“.`);
    // The best day so far is one entry that moves
    const more = s.worth - (u.hist!.at(-1)![0] === d ? u.hist!.at(-1)![1] : s.worth), best = u.diary.findIndex(([, c]) => c === CODE.best);
    if (more >= BEST_FROM && more > (best < 0 ? 0 : u.diary[best][2])) { if (best >= 0) u.diary.splice(best, 1); if (u.diary.length < DIARY) u.diary.push([d, CODE.best, more]); touch(); }
  }
  /** Names in the list are those one has in town. */
  came(id: string, again: boolean) {
    const u = this.h.purse(id), p = this.h.here().find((q) => q.id === id); if (!u || !p) return; const name = cleanText(p.name, MAX_NAME); if (u.called !== name) { u.called = name; this.h.purses().touch(); }
    this.look(id); const n = freePoints(u); if (n && !u.perk && !again) this.note(id, n === 1 ? 'Имаш поен за вештини. Избери каде оди во „Кариера“.' : `Имаш ${n} поени за вештини. Избери каде одат во „Кариера“.`);
  }
  left(id: string) { this.look(id, true); }
  tick() { const t = this.h.now(); if (t - this.minuteAt < MINUTE) return; this.minuteAt = t; for (const p of this.h.here()) this.look(p.id); }
  /** Accounts have a name from before; everybody else gets one with their next visit. */
  start(accounts: Iterable<{ id: string; name: string }>) { for (const a of accounts) { const u = this.h.purses().get(`account:${a.id}`), name = cleanText(a.name, MAX_NAME); if (u && !u.called && name) u.called = name; } }

  /* ---------- the list ---------- */
  /** Everybody, best first; counted once a minute at most. */
  private all() {
    const t = this.h.now(); if (t - this.listAt < MINUTE) return this.list; this.listAt = t; const d = this.day(), w = weekOf(d), today = Math.floor(t / 86_400_000), own = new Map<string, Firm[]>();
    for (const f of this.h.firms().firms) for (const [k] of f.own) { const l = own.get(k); if (l) l.push(f); else own.set(k, [f]); }
    this.list = []; for (const [key, u] of this.h.purses().entries()) if (u.called && u.xp >= STAYS && today - u.seen < GONE) { const s = standing(this.whole(u, key), (own.get(key) ?? []).map(this.place(key)), d, w); this.list.push({ u, name: u.called, all: s.all, worth: s.worth, fresh: this.isNew(u, d) }); }
    this.list.sort((a, b) => b.all - a.all || b.u.xp - a.u.xp); return this.list;
  }
  private isNew(u: Kept, d: number) { return u.since !== undefined && d - u.since < NEW; }
  /** Ten of them with me in the middle, or as close to it as the ends allow. Mine is always as it is now. */
  private around(u: Kept, name: string, s: Score, fresh = false): Row[] {
    const l = this.all().filter((x) => x.u !== u && (!fresh || x.fresh)), at = l.findIndex((x) => x.all <= s.all), n = at < 0 ? l.length : at; l.splice(n, 0, { u, name, all: s.all, worth: s.worth, fresh });
    const from = Math.max(0, Math.min(n - AROUND / 2, l.length - AROUND)); return l.slice(from, from + AROUND).map((x, i) => ({ n: from + i + 1, name: x.name, all: x.all, ...(x.u === u && { me: true as const }), ...(x.u.shown && { den: x.worth }) }));
  }

  /* ---------- what people ask for ---------- */
  private wait(u: Kept) { return u.changed === undefined ? 0 : Math.max(0, u.changed + PERK.rest - this.day()); }
  message(id: string, m: { do?: unknown; v?: unknown }) {
    const u = this.h.purse(id), touch = () => this.h.purses().touch(); if (!u) return;
    switch (m.do) {
      case 'see': break;
      case 'perk': { const i = m.v as number, p = u.perk ?? Array.from({ length: PERK.lines }, () => 0); if (!whole(i) || i < 0 || i >= PERK.lines || p[i] >= PERK.steps || !freePoints(u)) break; u.perk = p.map((n, k) => (k === i ? n + 1 : n)); touch(); break; }
      case 'reset': {
        const den = changeCost(u.perk), wait = this.wait(u); if (!den) break; if (wait) { this.note(id, wait === 1 ? 'Вештините пак можеш да ги смениш утре.' : `Вештините пак можеш да ги смениш за ${wait} дена.`); break; }
        if (u.coins < den) { this.note(id, `Промената чини ${den} ден, а имаш ${u.coins}`); break; } delete u.perk; u.changed = this.day(); this.h.pay(id, -den, 0, 'Промена на вештини'); break;
      }
      case 'show': if (m.v) u.shown = 1; else delete u.shown; touch(); break;
      default: return;
    }
    this.look(id); this.tell(id, u);
  }
  private tell(id: string, u: Kept) {
    const d = this.day(), w = weekOf(d), places = this.places(u), s = this.score(u, places), name = u.called ?? '', l = this.all(), perk = u.perk ?? Array.from({ length: PERK.lines }, () => 0), fresh = this.isNew(u, d) ? this.around(u, name, s, true) : undefined;
    this.h.tell(id, {
      t: 'standing', parts: s.parts, all: s.all, tip: tipOf(this.whole(u), places, d, w), have: belongings(this.whole(u), places), worth: s.worth, hist: u.hist ?? [], day: d, diary: u.diary ?? [], around: this.around(u, name, s), of: l.length + (l.some((x) => x.u === u) ? 0 : 1), ...(fresh && { fresh }),
      perk, free: freePoints(u), cost: changeCost(perk), wait: this.wait(u), shown: !!u.shown, people: peopleOf(u, d), given: givenOf(u, w), enough: giftsEnough(u),
    });
  }
}
