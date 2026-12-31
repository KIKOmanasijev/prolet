/**
 * The chief of a shift, what a chief may do, the crew that may vote, and the owner above both. One more entry in the file of the purses, in the same write as the money.
 * Every weekly limit belongs to the place, not to whoever is chief, so changing chiefs brings nobody more. New money comes in only from the small weekly pool of a place of
 * the town; a pool in somebody's own place comes out of its till. Names in the book go with the account.
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { CAREERS, RANKS, tradeOf, type CareerId, type Grade } from '../shared/careers.js';
import { dayOf, momentOf, weekOf } from '../shared/clock.js';
import { CHIEF, chiefs, FROM, isPlace, leftover, PAIR, PLACE_IDS, placeOf, POOL, PRAISE, REMIND, REST, STRONG, strongNow, TIPS, trainee, VOTE, votesNeeded, type BookLine, type Candidate, type CrewPage, type CrewRow, type CrewTold, type LineKind, type Mate, type PlaceId } from '../shared/crews.js';
import { nameOf } from '../shared/firms.js';
import { levelOf } from '../shared/levels.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import { CODE, DIARY } from '../shared/standing.js';
import { poolTop } from '../shared/helpers.js';
import { copy } from './career.js';
import type { Duty } from './duty.js';
import type { Firm, Firms } from './firms.js';
import type { Extra, Kept, Purses } from './purse.js';

/** Somebody who worked here lately. `n`: the number others may see; `d`: day, good minutes and great ones x 100; `g`: when and how good the last ten pieces were. */
export interface Worker { n: number; w: string; d: [number, number, number][]; g: [number, Grade][] }
/** A line of the book: with keys, so that a name can go when the account goes. */
interface Line { at: number; k: LineKind; a: [string, string]; b?: [string, string]; n?: number }
export interface Crew {
  next: number; people: Record<string, Worker>; chief?: string; /** the last weeks: which one, and who */ row: [number, string][]; /** not chief until after this week */ off: [string, number][];
  hours?: number; /** the week it was chosen in */ set: number; /** what could be undone: when, what, whom, what it was */ undo?: { at: number; k: 'hours' | 'praise'; who?: string; was?: number };
  /** from, to, day, den: 0 is a praise */ gifts: [string, string, number, number][]; /** to, when */ minded: [string, number][]; asks: [string, number][]; first: [string, number][]; votes: string[];
  /** what the owner allows; den a week out of the till */ praise: boolean; strong: boolean; pool: number; /** the week the owner sent a chief away in */ drop: number; book: Line[]; more?: Record<string, unknown>;
}
export interface CrewHost {
  now(): number; purses(): Purses; here(): Player[]; mine(id: string): Player | undefined; purse(id: string): Kept | undefined; tell(id: string, m: ServerMsg): void; firms(): Firms; duty: Duty; /** something on their own page of careers changed */ career(id: string): void; /** the sign beside a name */ badge(id: string, on: boolean): void; count(what: string): void;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), str = (v: unknown): v is string => typeof v === 'string' && v !== '' && v !== '__proto__' && v.length < 200, whole = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && (v as number) >= a && (v as number) <= b;
const BOOK = 40, SHOWN = 20, PEOPLE = 300, KEPT = 14, MOST = 600, DAY = 86_400_000, SOMEBODY = 'Некој', NOBODY: [string, string] = ['', ''];
const KINDS: LineKind[] = ['chief', 'town', 'hours', 'pool', 'left', 'praise', 'remind', 'first', 'voted', 'resign', 'drop', 'undo', 'propose', 'rest', 'talk', 'no', 'named', 'allow'];
const fresh = (): Crew => ({ next: 1, people: {}, row: [], off: [], set: 0, gifts: [], minded: [], asks: [], first: [], votes: [], praise: true, strong: true, pool: 0, drop: 0, book: [] });
/** Out of the file: everything has a limit, what is not known is kept. */
export function cleanCrew(v: unknown): Crew | null {
  if (!isObj(v)) return null; const { next, people, chief, row, off, hours, set, undo, gifts, minded, asks, first, votes, praise, strong, pool, drop, book, __proto__: _, ...more } = v, out = fresh(), list = (x: unknown) => (Array.isArray(x) ? x : []), time = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x < 1e15;
  const pair = (x: unknown): x is [string, number] => Array.isArray(x) && x.length === 2 && str(x[0]) && time(x[1]), who = (x: unknown): [string, string] | undefined => (Array.isArray(x) && typeof x[0] === 'string' && x[0].length < 200 ? [x[0], cleanText(x[1], MAX_NAME + 14)] : undefined);
  for (const [k, p] of Object.entries(isObj(people) ? people : {}).slice(0, PEOPLE)) if (str(k) && isObj(p) && whole(p.n, 1, 1e9)) out.people[k] = { n: p.n, w: cleanText(p.w, MAX_NAME), d: list(p.d).filter((x): x is [number, number, number] => Array.isArray(x) && x.length === 3 && whole(x[0], 0, 1e6) && whole(x[1], 0, 150_000) && whole(x[2], 0, 150_000)).slice(-KEPT), g: list(p.g).filter((x): x is [number, Grade] => Array.isArray(x) && x.length === 2 && time(x[0]) && whole(x[1], 0, 3)).slice(-REST.of) };
  out.next = Math.max(whole(next, 1, 1e9) ? next : 1, ...Object.values(out.people).map((p) => p.n + 1)); if (str(chief)) out.chief = chief; out.row = list(row).filter((x): x is [number, string] => Array.isArray(x) && x.length === 2 && whole(x[0], 0, 1e6) && str(x[1])).slice(-30); out.off = list(off).filter(pair).slice(-100);
  if (whole(hours, 0, STRONG.last)) out.hours = hours; if (whole(set, 0, 1e6)) out.set = set; if (whole(drop, 0, 1e6)) out.drop = drop; if (whole(pool, 0, 1e6)) out.pool = pool; out.praise = praise !== false; out.strong = strong !== false;
  if (isObj(undo) && time(undo.at) && (undo.k === 'hours' || undo.k === 'praise')) out.undo = { at: undo.at as number, k: undo.k, ...(str(undo.who) && { who: undo.who }), ...(whole(undo.was, -1, 1e6) && { was: undo.was }) };
  out.gifts = list(gifts).filter((x): x is [string, string, number, number] => Array.isArray(x) && x.length === 4 && str(x[0]) && str(x[1]) && whole(x[2], 0, 1e6) && whole(x[3], 0, 1e6)).slice(-MOST); out.minded = list(minded).filter(pair).slice(-MOST); out.asks = list(asks).filter(pair).slice(-20); out.first = list(first).filter(pair).slice(-20); out.votes = list(votes).filter((x): x is string => typeof x === 'string' && /^[\w-]{16}$/.test(x)).slice(0, PEOPLE);
  out.book = list(book).flatMap((x): Line[] => { const a = isObj(x) ? who(x.a) : undefined, b = isObj(x) ? who(x.b) : undefined; return isObj(x) && a && time(x.at) && KINDS.includes(x.k as LineKind) ? [{ at: x.at as number, k: x.k as LineKind, a, ...(b && { b }), ...(typeof x.n === 'number' && Number.isFinite(x.n) && { n: x.n }) }] : []; }).slice(-BOOK);
  if (Object.keys(more).length) out.more = more; return out;
}

export class Crews implements Extra {
  readonly name = 'town:crews'; dirty = false; /** false: nothing is known about chiefs today, and everybody just works */ on = false; crews: Record<string, Crew> = {}; week = 0;
  private odd: Record<string, unknown> = {}; private more: Record<string, unknown> = {}; private at = -Infinity; private badges = new Map<string, boolean>();
  constructor(private h: CrewHost) {}

  /* ---------- the file ---------- */
  start(file?: string) {
    const all = this.h.purses(), raw = all.aside[this.name]; if (all.broken) return console.warn('crews: the purses could not be read, so no chiefs today');
    if (file && raw === undefined && existsSync(file)) try { copy(file, `${file}.before-crews`); } catch (e) { return console.warn('crews: no copy, so no chiefs today:', (e as Error).message); }
    this.week = this.now_; if (isObj(raw)) this.load(raw); else if (raw !== undefined) { console.warn('crews: not readable, kept beside'); all.aside[`${this.name}.broken-${this.h.now()}`] = raw; }
    delete all.aside[this.name]; this.on = true; all.extras.push(this);
  }
  private load(raw: Record<string, unknown>) { const { week, crews, v: _, ...more } = raw; this.more = more; this.week = whole(week, 0, this.now_) ? week : this.now_; for (const [k, x] of Object.entries(isObj(crews) ? crews : {})) { if (k === '__proto__') continue; const c = isPlace(k) || /^f\d+$/.test(k) ? cleanCrew(x) : null; if (c) this.crews[k] = c; else this.odd[k] = x; } }
  save() { return { ...this.more, v: 1, week: this.week, crews: { ...this.odd, ...Object.fromEntries(Object.entries(this.crews).map(([k, { more, ...c }]) => [k, { ...more, ...c }])) } }; }
  owns(key: string) { return Object.values(this.crews).some((c) => c.chief === key); }
  moved(from: string, to: string) {
    const re = (k: string) => (k === from ? to : k); for (const [p, c] of Object.entries(this.crews)) {
      if (c.people[from]) { c.people[to] = c.people[from]; delete c.people[from]; } if (c.chief === from) c.chief = to; for (const x of c.row) x[1] = re(x[1]); for (const l of [c.off, c.minded, c.asks, c.first]) for (const x of l) x[0] = re(x[0]);
      for (const x of c.gifts) { x[0] = re(x[0]); x[1] = re(x[1]); } if (c.undo?.who) c.undo.who = re(c.undo.who); for (const x of c.book) { x.a[0] = re(x.a[0]); if (x.b) x.b[0] = re(x.b[0]); } const was = this.mark(p, from); c.votes = c.votes.map((v) => (v === was ? this.mark(p, to) : v)).sort();
    } this.dirty = true;
  }
  /** Their account is deleted: their work, their vote and their name are nowhere any more, and somebody else is chief. */
  erased(key: string) {
    const gone: string[] = []; for (const [p, c] of Object.entries(this.crews)) {
      delete c.people[key]; if (c.chief === key) { delete c.chief; gone.push(p); } c.row = c.row.filter(([, k]) => k !== key); for (const f of ['off', 'minded', 'asks', 'first'] as const) c[f] = c[f].filter(([k]) => k !== key); c.gifts = c.gifts.filter(([a, b]) => a !== key && b !== key); if (c.undo?.who === key) delete c.undo;
      for (const x of c.book) { if (x.a[0] === key) x.a = ['', SOMEBODY]; if (x.b?.[0] === key) x.b = ['', SOMEBODY]; } const m = this.mark(p, key); c.votes = c.votes.filter((v) => v !== m);
    } for (const p of gone) if (isPlace(p)) this.picks([p], true); this.dirty = true;
  }

  /* ---------- small things ---------- */
  /** The day here goes from five to five, like at the places. */
  private get day() { return dayOf(this.h.now() - 5 * 3_600_000); }
  private get now_() { return weekOf(this.day); }
  private mark(p: string, key: string) { return createHash('sha256').update(`crew:${p}:${this.week}:${key}`).digest('base64url').slice(0, 16); }
  private crew(p: string) { return (this.crews[p] ??= fresh()); }
  private who(key: string, c?: Crew): [string, string] { const u = this.h.purses().get(key), id = u && this.idOf(u); return [key, (id && this.h.mine(id)?.name) || c?.people[key]?.w || u?.called || SOMEBODY]; }
  private idOf(u: Kept | undefined) { return u && this.h.here().find((p) => this.h.purse(p.id) === u)?.id; }
  private key(id: string) { const u = this.h.purse(id); return u && this.h.purses().keyOf(u); }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private writes(key: string, text: string) { this.h.firms().writes(key, text); }
  private line(c: Crew, k: LineKind, a: [string, string], b?: [string, string], n?: number) { c.book = [...c.book, { at: this.h.now(), k, a, ...(b && { b }), ...(n !== undefined && { n }) }].slice(-BOOK); this.dirty = true; }
  private career(p: string): CareerId { return isPlace(p) ? p : 'shop'; }
  private firm(p: string): Firm | undefined { return isPlace(p) ? undefined : this.h.firms().firms.find((f) => f.id === p); }
  private title(p: string) { const f = this.firm(p); return isPlace(p) ? placeOf(p).name : f ? nameOf(f.name) : ''; }
  /** Who stands above the chief: the one who runs the place. Nobody: the town. */
  owner(p: string): string | undefined { const l = this.h.firms().firms, f = isPlace(p) ? ('prolet' in placeOf(p) ? l.find((o) => o.kind === 3 && o.spot === 0) : undefined) : this.firm(p), k = f?.own[0]?.[0]; return k !== undefined && this.h.purses().get(k) ? k : undefined; }
  /** Good minutes since this day, before that one. */
  private minutes(w: Worker | undefined, from: number, to = Infinity) { return (w?.d.reduce((s, [d, n]) => (d >= from && d < to ? s + n : s), 0) ?? 0) / 100; }
  private monday(week: number) { return week * 7 - 3; }
  private rank(key: string, p: string) { return Math.max(1, this.h.purses().get(key)?.work?.r[CAREERS.indexOf(this.career(p))] ?? 1); }
  /** What one got from the pools this week, here or everywhere. */
  private got(key: string, c?: Crew, week = this.week) { const from = this.monday(week); return (c ? [c] : PLACE_IDS.flatMap((p) => this.crews[p] ?? [])).reduce((s, x) => s + x.gifts.reduce((a, [, to, d, den]) => (to === key && d >= from && d < from + 7 ? a + den : a), 0), 0); }
  private spent(c: Crew, week = this.week) { const from = this.monday(week); return c.gifts.reduce((s, [, , d, den]) => (d >= from && d < from + 7 ? s + den : s), 0); }
  private praised(c: Crew) { const from = this.monday(this.week); return c.gifts.filter(([, , d, den]) => !den && d >= from).length; }
  /** What two people gave each other lately, whoever it was and wherever: den, and praises. */
  private between(a: string, b: string) { let den = 0, n = 0; for (const c of Object.values(this.crews)) for (const [x, y, d, v] of c.gifts) if (((x === a && y === b) || (x === b && y === a)) && this.day - d < PAIR.days) { den += v; if (!v) n++; } return { den, n }; }

  /* ---------- what the rest of the town asks ---------- */
  /** What a piece of this work brings more: for the chief, and in the strong shift. Inside the limit of every bonus. */
  extra(id: string, c: CareerId): number { if (!this.on || !isPlace(c)) return 0; const x = this.crews[c]; return x ? (x.chief !== undefined && x.chief === this.key(id) ? CHIEF.bonus : 0) + (strongNow(x.hours, this.h.now()) ? STRONG.bonus : 0) : 0; }
  /** The same at somebody's own place; the place pays for it, as for the rest of what an owner adds. */
  adds(f: Firm, key: string): number { const x = this.on ? this.crews[f.id] : undefined; return x && x.chief !== undefined && this.chiefOf(f.id, x) ? (x.chief === key ? CHIEF.bonus : 0) + (strongNow(x.hours, this.h.now()) ? STRONG.bonus : 0) : 0; }
  /** A piece of work is done. */
  piece(id: string, c: CareerId, credit: number, grade: Grade, fair: boolean) { this.h.duty.worked(id, c); if (isPlace(c)) this.counts(c, this.key(id), this.h.mine(id)?.name, credit, grade, fair); }
  /** A shift at somebody's place. */
  shift(f: Firm, key: string, name: string, minutes: number, grade: Grade) { if (this.crews[f.id]) this.counts(f.id, key, name, minutes, grade, false); }
  private counts(p: string, key: string | undefined, name: string | undefined, credit: number, grade: Grade, fair: boolean) {
    if (!this.on || key === undefined) return; const c = this.crew(p), w = this.worker(c, key, name), d = this.day; if (grade < 2 && credit > 0) { let t = w.d.at(-1); if (t?.[0] !== d) w.d.push((t = [d, 0, 0])); t[1] = Math.min(144_000, t[1] + Math.round(credit * 100)); if (!grade) t[2] = Math.min(144_000, t[2] + Math.round(credit * 100)); w.d = w.d.slice(-KEPT); }
    if (!fair) w.g = [...w.g, [this.h.now(), grade] as [number, Grade]].slice(-REST.of); this.dirty = true;
  }
  private worker(c: Crew, key: string, name?: string) {
    const w = (c.people[key] ??= { n: c.next++, w: '', d: [], g: [] }), called = cleanText(name, MAX_NAME); if (called) w.w = called;
    const l = Object.entries(c.people); if (l.length > PEOPLE) { const old = l.filter(([k]) => k !== key && k !== c.chief).sort((a, b) => (a[1].d.at(-1)?.[0] ?? 0) - (b[1].d.at(-1)?.[0] ?? 0))[0]; if (old) delete c.people[old[0]]; } return w;
  }

  /* ---------- who is chief ---------- */
  /** The chief, if there still is one: an account that is gone, or somebody who does not work there any more, is none. */
  private chiefOf(p: string, c = this.crews[p]) { if (!c || c.chief === undefined) return undefined; const f = this.firm(p); if (!this.h.purses().get(c.chief) || (!isPlace(p) && !f?.staff?.some((s) => s.k === c.chief)) || c.chief === this.owner(p)) { delete c.chief; this.dirty = true; return undefined; } return c.chief; }
  private candidates(p: PlaceId, week: number, later = false): Candidate[] {
    const c = this.crews[p]; if (!c) return []; const from = this.monday(week - 1), today = this.day, own = this.owner(p), held = (w: number, k: string) => c.row.some(([x, y]) => x === w && y === k);
    return Object.entries(c.people).flatMap(([key, w]) => {
      const u = this.h.purses().get(key); if (!u) return []; const days = new Set([...(u.hist ?? []).map(([d]) => d), ...w.d.map(([d]) => d)].filter((d) => d > today - CHIEF.of - 1 && d <= today)).size, minutes = this.minutes(w, from, from + 7), great = w.d.reduce((s, [d, , n]) => (d >= from && d < from + 7 ? s + n : s), 0) / 100;
      let row = 0; while (held(week - 1 - row, key)) row++; return [{ key, rank: this.rank(key, p), active: days, minutes, great: minutes ? great / minutes : 0, row, ...((key === own || c.off.some(([k, until]) => k === key && until >= week) || (later && held(week, key))) && { off: true }) }];
    });
  }
  /** `later`: in the middle of a week, because the last one is gone. */
  private picks(places: PlaceId[], later = false) {
    const taken = new Set(PLACE_IDS.filter((p) => !places.includes(p)).flatMap((p) => this.crews[p]?.chief ?? [])), all = chiefs(places.map((p) => [p, this.candidates(p, this.week, later)]), taken);
    for (const p of places) { const key = all.get(p), c = key !== undefined ? this.crew(p) : this.crews[p]; if (!c) continue; c.votes = []; c.asks = c.asks.slice(-20); if (key === undefined) { delete c.chief; if (c.people && Object.keys(c.people).length) this.line(c, 'town', NOBODY); continue; } this.enters(p, c, key); }
  }
  private enters(p: string, c: Crew, key: string) {
    c.chief = key; c.votes = []; if (!c.row.some(([w, k]) => w === this.week && k === key)) c.row = [...c.row, [this.week, key] as [number, string]].slice(-30); this.line(c, 'chief', this.who(key, c)); this.h.count('chief');
    const u = this.h.purses().get(key), n = CAREERS.indexOf(this.career(p)), id = this.idOf(u); if (u?.diary && u.diary.length < DIARY && isPlace(p) && !u.diary.some(([, k, x]) => k === CODE.chief && x === n)) { u.diary.push([dayOf(this.h.now()), CODE.chief, n]); this.h.purses().touch(); }
    if (isPlace(p)) this.writes(key, `Оваа недела ти си шеф на смена: ${this.title(p)}! Види што можеш, во „Кариера“, „Екипа“.`); if (id) this.shows(id);
  }
  private leaves(p: string, c: Crew, weeks: number) { const key = c.chief; if (key === undefined) return; delete c.chief; if (isPlace(p)) c.off = [...c.off.filter(([k]) => k !== key), [key, this.week + weeks] as [string, number]].slice(-100); const id = this.idOf(this.h.purses().get(key)); if (id) this.shows(id); if (isPlace(p)) this.picks([p], true); this.dirty = true; }

  /* ---------- Monday, five in the morning ---------- */
  tick() {
    const t = this.h.now(); if (!this.on || t - this.at < 1000) return; this.at = t; if (this.now_ > this.week) this.turns();
    for (const [p, c] of Object.entries(this.crews)) {
      if (!isPlace(p) && !this.firm(p)) { delete this.crews[p]; this.dirty = true; continue; } if (c.chief !== undefined && this.chiefOf(p, c) === undefined && isPlace(p)) this.picks([p], true);
      for (const [key, at] of [...c.asks]) if (t - at > 3 * DAY || this.owner(p) === undefined) this.answers(p, c, key, 'town');
    }
    for (const p of this.h.here()) this.shows(p.id);
  }
  /** The week is over: what is left of each pool goes to those who worked, and the town looks who is chief. */
  private turns() {
    const was = this.week, from = this.monday(was), { h } = this; for (const p of PLACE_IDS) {
      const c = this.crews[p]; if (!c) continue; const left = POOL.den - this.spent(c, was), all = leftover(left, Object.entries(c.people).filter(([k]) => k !== c.chief && h.purses().get(k)).map(([key, w]) => ({ key, minutes: this.minutes(w, from, from + 7), here: this.got(key, c, was), all: this.got(key, undefined, was) })));
      for (const [key, den] of all) { c.gifts.push(['town', key, from + 6, den]); h.firms().gives(key, den, `Бонус од ${placeOf(p).name}: ${den} ден за добра недела.`, 'Бонус за екипата'); } if (all.size) this.line(c, 'left', NOBODY, undefined, [...all.values()].reduce((a, b) => a + b, 0));
    }
    this.week = this.now_; const today = this.day; for (const c of Object.values(this.crews)) {
      c.gifts = c.gifts.filter(([, , d]) => today - d < PAIR.days).slice(-MOST); c.minded = c.minded.filter(([, at]) => h.now() - at < REMIND.days * DAY); c.first = c.first.filter(([, d]) => today - d < 7); c.off = c.off.filter(([, w]) => w >= this.week); c.row = c.row.filter(([w]) => this.week - w < 8); c.votes = [];
      for (const [k, w] of Object.entries(c.people)) { w.d = w.d.filter(([d]) => today - d <= KEPT); if (!w.d.length && !(w.g.length && h.now() - w.g.at(-1)![0] < KEPT * DAY) && k !== c.chief) delete c.people[k]; }
    } this.picks(PLACE_IDS); this.dirty = true; h.purses().save();
  }

  /* ---------- the owner answers ---------- */
  /** A day of rest is only possible after enough poor work, whoever is asked; and never for somebody who is new. */
  private poor(p: string, w: Worker | undefined, key: string) { return !!w && w.g.filter(([, g]) => g > 1).length >= REST.poor && w.g.length >= REST.of && !trainee(this.rank(key, p), levelOf(this.h.purses().get(key)?.xp ?? 0)); }
  private answers(p: string, c: Crew, key: string, by: 'rest' | 'talk' | 'no' | 'town', from: [string, string] = NOBODY) {
    c.asks = c.asks.filter(([k]) => k !== key); this.dirty = true; const w = c.people[key], u = this.h.purses().get(key), rest = this.poor(p, w, key), what = by === 'town' ? (rest ? 'rest' : 'no') : by === 'rest' && !rest ? 'no' : by; if (!w || !u) return; c.minded = c.minded.filter(([k]) => k !== key); this.line(c, what, from, this.who(key, c));
    if (what === 'talk') this.writes(key, `${this.title(p)}: ајде да се договориме како понатаму. Никој не ти се лути.`);
    if (what !== 'rest') return; w.g = []; if (u.work) { const k = CAREERS.indexOf(this.career(p)); u.work.o[k] = Math.max(u.work.o[k] ?? 0, momentOf(dayOf(this.h.now()) + 1, 5)); this.h.purses().touch(); } this.writes(key, `${this.title(p)}: земи си слободен ден. Утре од пет часот пак си на работа, со истото звање.`); const id = this.idOf(u); if (id) this.h.career(id);
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; p?: unknown; n?: unknown; v?: unknown }) {
    const { h } = this, u = h.purse(id), key = this.key(id), p = m.p, v = m.v; if (!u || key === undefined || !h.mine(id)) return;
    if (m.do === 'come') return h.duty.come(id); if (m.do === 'out') { h.duty.out(id); return isPlace(p) ? this.page(id, p) : this.rows(id); } if (m.do === 'line') { if (isPlace(p)) h.duty.join(id, p); return this.rows(id); }
    if (m.do === 'see' && p === undefined) return this.rows(id); if (!str(p) || (!isPlace(p) && !this.firm(p))) return; if (!this.on) return isPlace(p) ? this.page(id, p) : undefined;
    const say = (text: string) => this.note(id, text), owner = this.owner(p) === key, chief = this.crews[p] && this.chiefOf(p, this.crews[p]) === key, staff = this.firm(p)?.staff?.some((s) => s.k === key); if (!isPlace(p) && !owner && !staff) return; if (m.do === 'see') return this.page(id, p);
    const c = this.crew(p), me = this.who(key, c), at = Object.entries(c.people).find(([, w]) => w.n === m.n), them = at && this.who(at[0], c);
    if (chief) this.leads(id, key, p, c, m.do, at?.[0], them, v, me); if (owner) this.rules(key, p, c, m.do, at?.[0], them, m.n, v, me, say);
    if (m.do === 'vote' && isPlace(p) && c.chief !== undefined) {
      const crew = this.voters(c), mark = this.mark(p, key); if (!crew.includes(key) || chief || crew.length < VOTE.crew) say('Гласаат тие што работеа тука последнава недела, кога се барем тројца.'); else if (c.votes.includes(mark)) say('Веќе гласаше. Нов глас има следната недела.');
      else { c.votes = [...c.votes, mark].sort(); this.dirty = true; if (this.votes(p, c, crew) >= votesNeeded(crew.length)) { const old = this.who(c.chief, c); this.line(c, 'voted', NOBODY, old); this.writes(c.chief, `Екипата сака друг шеф: ${this.title(p)}. Звањето и заработеното ти остануваат.`); this.leaves(p, c, CHIEF.out); } else say('Гласот е даден. Никој не гледа чиј е.'); }
    }
    this.page(id, p);
  }
  /** Those who worked here a while in the last seven days. */
  private voters(c: Crew) { const from = this.day - 6; return Object.entries(c.people).filter(([k, w]) => this.minutes(w, from) >= VOTE.minutes && this.h.purses().get(k)).map(([k]) => k); }
  /** Only votes of those who still belong to the crew. */
  private votes(p: string, c: Crew, crew: string[]) { const all = new Set(crew.map((k) => this.mark(p, k))); return c.votes.filter((v) => all.has(v)).length; }
  private worked(c: Crew, key: string) { return this.minutes(c.people[key], this.day - 6); }
  /** Den that one person may still get from this pool now. */
  private room(p: string, c: Crew, from: string, to: string) {
    const f = this.firm(p), all = f ? c.pool : POOL.den, till = f ? Math.floor(f.till + f.now.r - f.got) : Infinity; if (to === from || to === this.owner(p) || (f && !f.staff?.some((s) => s.k === to)) || (!f && this.minutes(c.people[to], this.monday(this.week)) < POOL.minutes)) return 0;
    return Math.max(0, Math.floor(Math.min(all - this.spent(c), all * POOL.part - this.got(to, c), f ? till : POOL.all - this.got(to), PAIR.den - this.between(from, to).den) / 50) * 50);
  }
  private praises(p: string, c: Crew, from: string, to: string) { const mon = this.monday(this.week), k = CAREERS.indexOf(this.career(p)), w = this.h.purses().get(to)?.work; return c.praise && to !== from && to !== this.owner(p) && this.praised(c) < PRAISE.week && this.between(from, to).n < PRAISE.pair && !Object.values(this.crews).some((x) => x.gifts.some(([, t, d, den]) => t === to && !den && d >= mon)) && this.worked(c, to) >= (isPlace(p) ? PRAISE.minutes : 2) && !!w && w.r[k] >= 1 && w.r[k] < RANKS.length && w.s[k] < RANKS[w.r[k]] * 100; }
  private minds(c: Crew, from: string, to: string) { const t = this.h.now(), g = c.people[to]?.g ?? []; return to !== from && g.some(([at, x]) => x > 1 && t - at < REMIND.within) && !c.minded.some(([k, at]) => k === to && t - at < 7 * DAY); }
  private proposes(c: Crew, from: string, to: string) { const t = this.h.now(); return to !== from && c.minded.filter(([k, at]) => k === to && t - at < REMIND.days * DAY).length >= REMIND.propose && !c.asks.some(([k]) => k === to); }
  private leads(id: string, key: string, p: string, c: Crew, what: unknown, to: string | undefined, them: [string, string] | undefined, v: unknown, me: [string, string]) {
    const { h } = this, day = this.day, say = (text: string) => this.note(id, text);
    switch (what) {
      case 'hours': if (!c.strong || !whole(v, 0, STRONG.last)) return; if (c.set >= this.week) return say('Силната смена се бира еднаш неделно.'); c.undo = { at: h.now(), k: 'hours', was: c.hours ?? -1 }; c.hours = v; c.set = this.week; return this.line(c, 'hours', me, undefined, v);
      case 'pool': { if (to === undefined || !whole(v, 50, 1e6) || v % 50) return; if (v > this.room(p, c, key, to)) return say('Толку не може. Бонусот е за повеќе луѓе.'); const f = this.firm(p); if (f) { f.now.f += v; f.now.r -= v; h.firms().dirty = true; } c.gifts.push([key, to, day, v]); this.line(c, 'pool', me, them, v); h.firms().gives(to, v, `${me[1]} ти даде бонус од ${this.title(p)}: ${v} ден. Заслужено!`, 'Бонус за екипата'); h.purses().save(); return; }
      case 'praise': { if (to === undefined || !this.praises(p, c, key, to)) return; const k = CAREERS.indexOf(this.career(p)), w = h.purses().get(to)!.work!, was = w.s[k]; w.s[k] = Math.min(RANKS[w.r[k]] * 100, was + 100); c.gifts.push([key, to, day, 0]); c.undo = { at: h.now(), k: 'praise', who: to, was: w.s[k] - was }; h.purses().touch(); this.line(c, 'praise', me, them); this.writes(to, `${me[1]} те пофали: ${this.title(p)}. Една смена поблиску си до следното звање!`); const o = this.idOf(h.purses().get(to)); if (o) h.career(o); return; }
      case 'remind': if (to === undefined || !this.minds(c, key, to)) return; c.minded.push([to, h.now()]); this.line(c, 'remind', me, them); return this.writes(to, `${me[1]} има совет за тебе: „${TIPS[whole(v, 0, TIPS.length - 1) ? v : 0]}“`);
      case 'propose': if (to === undefined || !this.proposes(c, key, to)) return; this.line(c, 'propose', me, them); c.asks.push([to, h.now()]); { const own = this.owner(p); if (own === undefined) return this.answers(p, c, to, 'town'); return this.writes(own, `Шефот на смена има предлог: ${this.title(p)}. Одговори во „Екипа“.`); }
      case 'first': { if (!isPlace(p) || !whole(v, 0, 99)) return; const q = h.duty.waiting(p)[v], k = q && h.purses().keyOf(q.u); if (!q || k === undefined || k === key) return; if (c.first.some(([, d]) => d === day)) return say('Денес веќе пушти некого напред.'); if (c.first.some(([x, d]) => x === k && day - d < 7)) return say('Истиот човек само еднаш неделно.'); if (!h.duty.first(q.u)) return; c.first.push([k, day]); return this.line(c, 'first', me, this.who(k, c)); }
      case 'resign': this.line(c, 'resign', me); return this.leaves(p, c, 0);
    }
  }
  private rules(key: string, p: string, c: Crew, what: unknown, to: string | undefined, them: [string, string] | undefined, n: unknown, v: unknown, me: [string, string], say: (text: string) => void) {
    const { h } = this, f = this.firm(p);
    switch (what) {
      case 'allow': if (n === 0) c.praise = !!v; else if (n === 1) { c.strong = !!v; if (!v) delete c.hours; } else if (n === 2 && f && whole(v, 0, poolTop(f.kind))) c.pool = v; else return; return this.line(c, 'allow', me);
      case 'drop': { if (this.chiefOf(p, c) === undefined) return; if (isPlace(p) && c.drop >= this.week) return say('Оваа недела веќе разреши еден шеф. Почекај до понеделник.'); c.drop = this.week; const old = this.who(c.chief!, c); this.line(c, 'drop', me, old); this.writes(old[0], `${this.title(p)}: веќе не си шеф на смена. Работата, звањето и заработеното ти остануваат.`); return this.leaves(p, c, 1); }
      case 'name': { if (!f || (f.staff?.length ?? 0) < 2) return; for (const s of f.staff!) this.worker(c, s.k, s.w); const k = to ?? Object.entries(c.people).find(([, w]) => w.n === n)?.[0]; if (k === undefined || k === key || !f.staff!.some((s) => s.k === k) || c.chief === k) return; this.line(c, 'named', me, this.who(k, c)); this.enters(p, c, k); return this.writes(k, `${me[1]} те избра за шеф на смена: ${this.title(p)}!`); }
      case 'undo': {
        const x = c.undo; if (!x || h.now() - x.at > DAY) return; delete c.undo; if (x.k === 'hours') { if (x.was === undefined || x.was < 0) delete c.hours; else c.hours = x.was; }
        else { const w = x.who === undefined ? undefined : h.purses().get(x.who)?.work, k = CAREERS.indexOf(this.career(p)); if (w && w.r[k] >= 1) { w.s[k] = Math.max(RANKS[w.r[k] - 1] * 100, w.s[k] - (x.was ?? 0)); h.purses().touch(); } } return this.line(c, 'undo', me);
      }
      case 'answer': if (to === undefined || !c.asks.some(([k]) => k === to) || !['rest', 'talk', 'no'][v as number]) return; void them; return this.answers(p, c, to, (['rest', 'talk', 'no'] as const)[v as number], me);
    }
  }

  /* ---------- telling ---------- */
  /** The sign beside the name, for as long as it lasts. */
  private shows(id: string) { const k = this.key(id), on = k !== undefined && Object.values(this.crews).some((c) => c.chief === k); if ((this.badges.get(id) ?? false) === on) return; this.badges.set(id, on); this.h.badge(id, on); }
  back(id: string) { this.badges.delete(id); this.h.duty.back(id); if (this.on) this.shows(id); }
  left(id: string) { this.badges.delete(id); }
  private chiefName(p: PlaceId): { name: string; res?: true } { const k = this.on ? this.chiefOf(p) : undefined; return k !== undefined ? { name: this.who(k, this.crews[p])[1] } : { name: `${placeOf(p).boss}, ${FROM}`, res: true }; }
  private rows(id: string) { const u = this.h.purse(id), { duty } = this.h; this.h.tell(id, { t: 'crew', all: PLACE_IDS.map((p): CrewRow => { const q = duty.waiting(p), i = q.findIndex((x) => x.u === u), { name, res } = this.chiefName(p); return { p, on: duty.spots(p).length, most: placeOf(p).most, chief: name, ...(res && { res }), line: q.length, ...(duty.isNew(id, p) && { new: true as const }), ...(i >= 0 && { mine: i + 1 }) }; }) } satisfies CrewTold); }
  /** Everything about one place, for whoever asks. Never a key. */
  page(id: string, p: string) {
    const { h } = this, { duty } = h, t = h.now(), u = h.purse(id), key = this.key(id), place = isPlace(p) ? p : undefined, f = this.firm(p), c = this.crews[p] ?? fresh(), chief = this.on ? this.chiefOf(p, c) : undefined, own = this.owner(p), mine = chief !== undefined && chief === key, isOwn = this.on && own !== undefined && own === key, line = place ? duty.waiting(place) : [], i = line.findIndex((q) => q.u === u), mon = this.monday(this.week);
    if (f && isOwn) for (const s of f.staff ?? []) this.worker(this.crew(p), s.k, s.w); const cr = this.crews[p] ?? c, on = place ? duty.at(place) : [], all = f ? cr.pool : POOL.den, near = (k: string) => (f ? f.staff?.some((s) => s.k === k) : this.minutes(cr.people[k], mon) > 0 || on.some((s) => h.purses().keyOf(s.u) === k) || (mine && this.worked(cr, k) > 0));
    const crew = Object.entries(cr.people).filter(([k]) => near(k)).map(([k, w]): Mate => { const den = mine && this.on ? this.room(p, cr, key!, k) : 0, can = mine ? { ...(this.praises(p, cr, key!, k) && { praise: true as const }), ...(this.minds(cr, key!, k) && { remind: true as const }), ...(this.proposes(cr, key!, k) && { propose: true as const }), ...(den && { den }) } : {}, got = this.got(k, cr); return { n: w.n, name: this.who(k, cr)[1], min: Math.round(this.minutes(w, mon)), ...(on.some((s) => h.purses().keyOf(s.u) === k) && { duty: true as const }), ...(k === key && { me: true as const }), ...(got && { den: got }), ...(Object.keys(can).length && { can }) }; }).sort((a, b) => b.min - a.min).slice(0, 30);
    const voters = place && chief !== undefined ? this.voters(cr) : [], undo = isOwn && cr.undo && t - cr.undo.at <= DAY ? cr.undo : undefined; let weeks = 0; if (chief !== undefined) while (cr.row.some(([w, k]) => w === this.week - weeks && k === chief)) weeks++;
    const page: CrewPage = {
      p, name: place ? tradeOf(CAREERS.indexOf(place))!.name : this.title(p), on: on.map((s) => h.mine(s.id)?.name ?? SOMEBODY), most: place ? placeOf(place).most : 0, residents: place ? duty.residents(place) : [], line: line.map((q, n) => ({ n, name: h.mine(q.id)?.name ?? SOMEBODY })), ...(i >= 0 && { mine: i + 1 }), ...(on.some((s) => s.u === u) && { duty: true as const }),
      chief: chief !== undefined ? { name: this.who(chief, cr)[1], ...(mine && { me: true as const }), weeks: Math.max(1, weeks) } : place ? { ...this.chiefName(place), weeks: 0 } : null, ...(cr.hours !== undefined && { hours: cr.hours }), ...(strongNow(cr.hours, t) && { strong: true as const }), pool: { den: all, left: Math.max(0, all - this.spent(cr)) }, crew, now: t,
      book: cr.book.slice(-SHOWN).reverse().map((x): BookLine => [x.at, x.k, x.a[1], ...(x.b || x.n !== undefined ? [x.b?.[1] ?? ''] : []), ...(x.n !== undefined ? [x.n] : [])] as BookLine),
      ...(mine && { lead: { praise: Math.max(0, PRAISE.week - this.praised(cr)), hours: cr.strong && cr.set < this.week, pool: all - this.spent(cr) >= 50, first: !cr.first.some(([, d]) => d === this.day), praises: cr.praise } }),
      ...(voters.length >= VOTE.crew && key !== undefined && { vote: { crew: voters.length, need: votesNeeded(voters.length), votes: this.votes(p, cr, voters), may: !mine && voters.includes(key), done: cr.votes.includes(this.mark(p, key)) } }),
      ...(own !== undefined && { owner: this.who(own, cr)[1] }), ...(isOwn && { own: { praise: cr.praise, hours: cr.strong, ...(f && { pool: cr.pool, top: poolTop(f.kind) }), drop: chief !== undefined && (!place || cr.drop < this.week), asks: cr.asks.flatMap(([k]) => { const w = cr.people[k]; return w ? [{ n: w.n, name: this.who(k, cr)[1], rest: this.poor(p, w, k) }] : []; }), ...(undo && { undo: { what: undo.k, ...(undo.who && { whom: this.who(undo.who, cr)[1] }) } }), ...(f && (f.staff?.length ?? 0) > 1 && { names: f.staff!.flatMap((s) => { const w = cr.people[s.k]; return w && s.k !== chief ? [{ n: w.n, name: s.w }] : []; }) }) } }),
    };
    h.tell(id, { t: 'crew', page } satisfies CrewTold);
  }
}
