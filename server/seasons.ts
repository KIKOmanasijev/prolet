/** Counts the season that is on, and closes the one before. Everything of one person lies in their purse, so it is saved with the money and goes when their account goes. */
import { createHash } from 'node:crypto';
import { MENTOR, type CareerId } from '../shared/careers.js';
import { dayOf } from '../shared/clock.js';
import { levelOf } from '../shared/levels.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { COUNTED, EARNED, groupOf, honourText, isFresh, leftOf, listOf, LISTS, NEW, PUPIL, SEASON, seasonName, seasonOf, startOf, TAUGHT, type Honour, type SeasonTold, type Standings } from '../shared/seasons.js';
import type { Kept, Purses } from './purse.js';

/** What a purse keeps of this; all of it may be missing. */
export interface SeasonKept {
  /** the season these numbers are of; by LISTS, points x 100 and den; the group it began in; newcomers they worked with, minutes */ n?: number; v?: number[]; g?: number; p?: Record<string, number>;
  /** honours, for ever; places of the season before, and whether they were told; the last season they were greeted in */ won?: Honour[]; was?: [number, number[]]; told?: 1; hi?: number;
}
const KNOWN = new Set(['n', 'v', 'g', 'p', 'won', 'was', 'told', 'hi', '__proto__']), RICH = 1_000_000_000, WON = 200, STAYS = 50, TOP = 5, HALL = 60;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), whole = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && (v as number) >= a && (v as number) <= b;
/** Out of the file: everything has a limit, and what another version put there stays. */
export function cleanSeason(v: unknown): SeasonKept | undefined {
  if (!isObj(v)) return undefined; const out: SeasonKept & Record<string, unknown> = Object.fromEntries(Object.entries(v).filter(([k]) => !KNOWN.has(k)));
  if (whole(v.n, 1, 1e5) && Array.isArray(v.v)) { out.n = v.n; out.v = Array.from({ length: Math.max(COUNTED, Math.min(20, v.v.length)) }, (_, i) => { const x = (v.v as unknown[])[i]; return typeof x === 'number' && x > 0 ? Math.min(RICH, Math.round(x)) : 0; }); if (whole(v.g, 0, 9)) out.g = v.g; }
  if (out.n && isObj(v.p)) { const p = Object.entries(v.p).filter((e): e is [string, number] => /^[\w-]{1,12}$/.test(e[0]) && e[0] !== '__proto__' && typeof e[1] === 'number' && e[1] > 0).slice(0, PUPIL.people).map(([k, n]): [string, number] => [k, Math.min(PUPIL.most, n)]); if (p.length) out.p = Object.fromEntries(p); }
  if (Array.isArray(v.won)) { const won = v.won.filter((x): x is Honour => Array.isArray(x) && x.length === 3 && whole(x[0], 1, 1e5) && whole(x[1], 0, 99) && whole(x[2], 1, 9)).slice(-WON).map((x): Honour => [x[0], x[1], x[2]]); if (won.length) out.won = won; }
  if (Array.isArray(v.was) && whole(v.was[0], 1, 1e5) && Array.isArray(v.was[1])) out.was = [v.was[0], v.was[1].slice(0, 20).map((x) => (whole(x, 0, 1e6) ? x : 0))];
  if (v.told) out.told = 1; if (whole(v.hi, 1, 1e5)) out.hi = v.hi; return Object.keys(out).length ? out : undefined;
}
/** What counts on a list, or 0 when they are not on it. */
export function scoreOf(u: Kept, list: number, n: number): number { const s = u.season; if (!s?.v || s.n !== n) return 0; return list === NEW ? (isFresh(u.since, n) ? s.v[0] + s.v[1] + s.v[2] : 0) : s.v[list] ?? 0; }
const unit = (list: number) => (LISTS[list].unit === 'den' ? 1 : 100);

export interface SeasonHost { now(): number; here(): Player[]; purse(id: string): Kept | undefined; purses(): Purses; tell(id: string, m: ServerMsg): void }
interface One { u: Kept; v: number }

export class Seasons {
  /** the season that was looked at last, in which purses */ private at = 0; private of: Purses | null = null;
  constructor(private h: SeasonHost) {}
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  /** The season of now, after everything before it is closed. 0: none, or the purses could not be read. */
  private season() { const n = seasonOf(dayOf(this.h.now())), p = this.h.purses(); if (n < 1 || p.broken) return 0; if (n !== this.at || p !== this.of) { this.closes(n); this.at = n; this.of = p; } return n; }
  /** Best first. In the list of wages only one group. */
  private ranked(list: number, n: number, g: number, all: Iterable<Kept> = this.h.purses().each()): One[] { const out: One[] = []; for (const u of all) { const v = scoreOf(u, list, n); if (v > 0 && (list !== EARNED || (u.season!.g ?? 0) === g)) out.push({ u, v }); } return out.sort((a, b) => b.v - a.v); }

  /** Every season that is over: honours for the first ones, and the numbers go. What was closed has no numbers any more, so twice does nothing. */
  private closes(now: number) {
    const old = new Map<number, Kept[]>(); for (const u of this.h.purses().each()) { const n = u.season?.n; if (n && n < now) { const l = old.get(n); if (l) l.push(u); else old.set(n, [u]); } } if (!old.size) return;
    for (const [n, all] of [...old].sort((a, b) => a[0] - b[0])) {
      const places = new Map(all.map((u) => [u, LISTS.map(() => 0)])), groups = new Set(all.map((u) => u.season!.g ?? 0));
      LISTS.forEach((l, i) => { for (const g of i === EARNED ? groups : [0]) { const r = this.ranked(i, n, g, all); let place = 0, last = NaN; r.forEach(({ u, v }, k) => { if (v !== last) { place = k + 1; last = v; } places.get(u)![i] = place; if (place <= SEASON.top && v >= l.least * unit(i)) (u.season!.won ??= []).push([n, i, place]); }); } });
      for (const u of all) { const s = u.season!; if (s.won && s.won.length > WON) s.won = s.won.slice(-WON); s.was = [n, places.get(u)!]; s.told = 1; delete s.n; delete s.v; delete s.g; delete s.p; }
    }
    this.h.purses().touch(); this.h.purses().save();
  }
  /** Their numbers of this season, begun with the first work. */
  private mine(u: Kept, n: number) { const s = (u.season ??= {}); if (s.n === n && s.v) return s as SeasonKept & { v: number[] }; if ((s.n ?? 0) > n) return null; s.n = n; s.v = Array.from({ length: COUNTED }, () => 0); s.g = Math.max(0, groupOf(levelOf(u.xp))); delete s.p; return s as SeasonKept & { v: number[] }; }
  private adds(v: number[], i: number, by: number) { v[i] = Math.min(RICH, (v[i] ?? 0) + Math.round(by)); }

  /* ---------- what happens in town ---------- */
  /** A piece of work: minutes that could be paid, times how good it was, and what the town paid for it. */
  count(id: string, c: CareerId, points: number, den: number) { const u = this.h.purse(id), n = this.season(); if (!u || !n || !(points > 0)) return; const s = this.mine(u, n); if (!s) return; this.adds(s.v, listOf(c), points * 100); if (den > 0) this.adds(s.v, EARNED, den); this.h.purses().touch(); }
  /** Work beside a newcomer whom they help today. */
  taught(id: string, to: string, minutes: number) {
    const u = this.h.purse(id), v = this.h.purse(to), n = this.season(), key = v && this.h.purses().keyOf(v); if (!u || !v || !n || u === v || key === undefined || !(minutes > 0) || levelOf(u.xp) < MENTOR.from || levelOf(v.xp) >= MENTOR.below) return; const s = this.mine(u, n); if (!s) return;
    const k = createHash('sha256').update(key).digest('base64url').slice(0, 10), p = (s.p ??= {}), had = p[k] ?? 0; if (!had && Object.keys(p).length >= PUPIL.people) return; const by = Math.min(minutes, PUPIL.most - had); if (by <= 0) return;
    p[k] = Math.round((had + by) * 100) / 100; this.adds(s.v, TAUGHT, by * 100); this.h.purses().touch();
  }
  tick() { const was = this.at, n = this.season(); if (n && was && n !== was) for (const p of this.h.here()) this.greets(p.id); }
  came(id: string) { if (this.season()) this.greets(id); }
  /** Once: how the last one ended, and that a new one is on. Whoever is here for the first time has enough to read. */
  private greets(id: string) {
    const u = this.h.purse(id), n = this.season(); if (!u || !n || u.xp < STAYS) return; const s = (u.season ??= {});
    if (s.told && s.was) { delete s.told; const won = (s.won ?? []).filter((x) => x[0] === s.was![0]), best = Math.min(...s.was[1].filter((x) => x > 0), Infinity); this.note(id, won.length ? `${seasonName(s.was[0])} заврши! Твоја почест: ${won.map((x) => honourText(x).replace(/^[^:]+: /, '')).join('; ')}.` : `${seasonName(s.was[0])} заврши.${best < Infinity ? ` Твоето најдобро место: ${best}.` : ''}`); this.h.purses().touch(); }
    if (s.hi !== n) { s.hi = n; this.h.purses().touch(); this.note(id, `Тече ${seasonName(n)}: сите почнаа од нула. Види каде си, во „Кариера“ под „Сезона“.`); }
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown }) { if (m.do === 'see') this.tell(id); }
  private table(u: Kept, list: number, n: number): Standings | null {
    if (list === NEW && !isFresh(u.since, n)) return null; const g = u.season?.n === n ? u.season.g ?? 0 : Math.max(0, groupOf(levelOf(u.xp))), l = this.ranked(list, n, g), by = unit(list), i = l.findIndex((x) => x.u === u), place = (v: number) => 1 + l.findIndex((x) => x.v === v), rows: Standings['rows'] = [];
    l.forEach((x, k) => { if (k < TOP || k === i || k === i - 1) rows.push([place(x.v), x.u.called ?? 'Гостин', Math.floor(x.v / by), ...(k === i ? [1 as const] : [])] as Standings['rows'][0]); }); return { v: i < 0 ? 0 : Math.floor(l[i].v / by), place: i < 0 ? 0 : place(l[i].v), of: l.length, rows };
  }
  private tell(id: string) {
    const u = this.h.purse(id), n = this.season(); if (!u || !n) return; const day = dayOf(this.h.now()), hall: SeasonTold['hall'] = []; for (const o of this.h.purses().each()) for (const x of o.season?.won ?? []) hall.push([...x, o.called ?? 'Гостин']);
    hall.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]); this.h.tell(id, { t: 'season', n, left: leftOf(day), last: startOf(n + 1) - 1, lists: LISTS.map((_, i) => this.table(u, i, n)), group: u.season?.n === n ? u.season.g ?? 0 : Math.max(0, groupOf(levelOf(u.xp))), won: u.season?.won ?? [], ...(u.season?.was && { was: u.season.was }), hall: hall.slice(0, HALL) });
  }
}
