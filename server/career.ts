/** Careers: every piece of work ends here and becomes money, experience and a step forward or back. Nothing a browser says is believed. */
import { closeSync, copyFileSync, existsSync, fsyncSync, openSync, readFileSync, renameSync, statSync } from 'node:fs';
import { bonusOf, CAREERS, COMPANY, dismissed, examOf, fine, FIRED, FOUNDER, FOUNDER_UNTIL, FOUNDER_XP, GRADE, helpOf, MENTOR, NEUTRAL, pays, RACED, RANKS, RESTED, saved, BANK, SECOND, SHIFT, tradeOf, wageOf, WARN, weekly, XP, type CareerId, type CareerTold, type Exam, type Grade } from '../shared/careers.js';
import { dayOf, momentOf, weekOf } from '../shared/clock.js';
import { levelOf, xpFor } from '../shared/levels.js';
import { careerPerk, strikePerk, wagePerk } from '../shared/standing.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import type { Accounts } from './accounts.js';
import { Fair } from './fair.js';
import type { Kept, Purses } from './purse.js';
import type { Chest } from './town.js';

/** By career, in the order of CAREERS: rank (0: never begun), shifts x 100, strikes x 100, shifts x 100 to win back at double speed; dismissals [career, day]; shut out until; tools; and the careers that grow now. */
export interface WorkKept { r: number[]; s: number[]; k: number[]; b: number[]; f: [number, number][]; o: Record<number, number>; t: number[]; on: number[]; /** a desk in Green Hub is paid until then */ hub?: number }
/** Today: the day, minutes worked x 100, minutes in town, pieces forgiven, rested minutes x 100, the week and its minutes x 100, minutes of company, races, minutes of help x 100. */
export interface NowKept { d: number; w: number; a: number; n: number; r: number; wk: number; wm: number; c?: number; g?: number; m?: number; /** the day they paid for a desk in Green Hub, and for a team */ p?: number; i?: number; /** the roles done today, in bits, see calendar.ts */ e?: number }

const N = CAREERS.length, num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(max, fine(v)) : 0);
const list = (v: unknown, max: number) => Array.from({ length: Math.max(N, Array.isArray(v) ? Math.min(40, v.length) : 0) }, (_, i) => num(Array.isArray(v) ? v[i] : 0, max));
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export function cleanWork(v: unknown): WorkKept | undefined {
  if (!isObj(v)) return undefined;
  const o: Record<number, number> = {}; if (isObj(v.o)) for (const [c, until] of Object.entries(v.o)) if (/^\d{1,2}$/.test(c) && num(until, 1e15)) o[Number(c)] = num(until, 1e15);
  // What another version put there stays
  const { r: _r, s: _s, k: _k, b: _b, f: _f, o: _o, t: _t, on: _on, hub, ...more } = v;
  return {
    ...more, ...(num(hub, 1e15) && { hub: num(hub, 1e15) }), r: list(v.r, RANKS.length).map(Math.floor), s: list(v.s, 1e8), k: list(v.k, FIRED.at * 100), b: list(v.b, 1e6), t: list(v.t, 5).map(Math.floor), o,
    f: Array.isArray(v.f) ? v.f.filter((x): x is [number, number] => Array.isArray(x) && x.length === 2 && x.every(whole)).slice(-100).map(([c, d]) => [c, d]) : [], on: Array.isArray(v.on) ? [...new Set(v.on.filter(whole))].slice(0, 5) : [],
  };
}
export function cleanNow(v: unknown): NowKept | undefined {
  if (!isObj(v) || !whole(v.d)) return undefined;
  const n = (k: string, max = 1e7) => num(v[k], max);
  return { d: v.d, w: n('w'), a: n('a'), n: n('n'), r: n('r', RESTED.most * 100), wk: n('wk'), wm: n('wm'), ...(n('c') && { c: n('c') }), ...(n('g') && { g: n('g') }), ...(n('m') && { m: n('m') }), ...(n('p') && { p: n('p') }), ...(n('i') && { i: n('i') }), ...(n('e', 2 ** 31 - 1) && { e: Math.floor(n('e', 2 ** 31 - 1)) }) };
}

export interface CareerHost {
  now(): number; players(): Player[]; purse(id: string): Kept | undefined;
  /** the one way money and xp move */ pay(id: string, den: number, xp: number, what: string): void;
  tell(id: string, m: ServerMsg): void; /** to everybody else */ news(id: string, text: string): void;
  /** something in a purse changed */ touch(): void;
  /** middle level of everybody who plays */ middle(): number;
  /** the names on the wall */ wall(): string[];
  /** in the middle of a piece of work? */ working?(id: string): boolean; /** slept well at home: so much more today */ rested?(id: string): number; /** what they keep of a pay */ earned?(id: string, den: number, c: CareerId): number;
  /** whom they did it for, see standing.ts */ served?(id: string, who: { name?: string; id?: string }): void;
  /** for the season: minutes that counted, times how good it was, and den of the town; work beside a newcomer */ season?(id: string, c: CareerId, points: number, den: number): void; taught?(id: string, to: string, minutes: number): void;
  /** is there room, see duty.ts: null, or why not. `loose`: only this one piece */ room?(id: string, c: CareerId, loose: boolean): string | null; /** a piece is done, for the crew there */ crew?(id: string, c: CareerId, credit: number, grade: Grade, fair: boolean): void;
  /** what this piece brings more, because of what is on in town */ extra?(id: string, c: CareerId, grade: Grade, neutral: boolean): number; /** an exam begins; how it ended */ exam?(id: string, c: number, to: number): void; examined?(id: string, c: number, passed: boolean): void; /** only sums, never who */ count(what: string, n: number): void;
}
/** Only until the next start. */
interface Memory { bank: number; at: number; exam?: Exam & { c: number; left: number }; last?: { x: number; y: number; at: number }; helps?: { id: string; day: number }; told?: boolean }

export class Careers {
  private mem = new WeakMap<Kept, Memory>(); private asked = new Map<string, { from: string; at: number }>(); private helped = new Set<string>(); private greeted = -Infinity;
  readonly fair: Fair;
  constructor(private h: CareerHost) { this.fair = new Fair(() => h.now()); }

  private memory(u: Kept) {
    const t = this.h.now(); let m = this.mem.get(u); if (!m) this.mem.set(u, (m = { bank: BANK.start, at: t }));
    m.bank = saved(m.bank, t - m.at); m.at = Math.max(m.at, t); return m;
  }
  private work(u: Kept) { return (u.work ??= cleanWork({})!); }
  /** What they have learned, begun when there is nothing yet. */ begun(u: Kept) { return this.work(u); }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  /** What counts today. The first call on a new day forgives, rests and begins again. */
  day(u: Kept): NowKept {
    const d = dayOf(this.h.now()), wk = weekOf(d), n = u.now;
    if (!n) return (u.now = { d, w: 0, a: 0, n: 0, r: RESTED.start * 100, wk, wm: 0 });
    if (n.d === d) return n;
    const gone = Math.max(0, d - n.d); if (u.work) u.work.k = u.work.k.map((k) => Math.max(0, fine(k - FIRED.night * 100 * gone)));
    this.h.touch(); return (u.now = { d, w: 0, a: 0, n: 0, r: Math.min(RESTED.most * 100, n.r + RESTED.perDay * 100 * gone), wk, wm: n.wk === wk ? n.wm : 0 });
  }
  rank(id: string, c: CareerId) { return Math.max(1, this.h.purse(id)?.work?.r[CAREERS.indexOf(c)] ?? 1); }
  /** What the next pieces must be like, while an exam runs. */
  mode(id: string, c: CareerId) { const u = this.h.purse(id), e = u && this.mem.get(u)?.exam; return e && e.c === CAREERS.indexOf(c) ? e.mode : undefined; }
  private shut(u: Kept, k: number) { return Math.max(0, (u.work?.o[k] ?? 0) - this.h.now()); }
  /** Sent home from this one, for now? */
  shuts(id: string, c: CareerId) { const u = this.h.purse(id); return !!u && this.shut(u, CAREERS.indexOf(c)) > 0; }
  private slots(u: Kept) { return levelOf(u.xp) < SECOND ? 1 : 2; }
  /** ms until a piece of so many minutes can be paid in full. */
  wait(id: string, min: number) { const u = this.h.purse(id); return u ? Math.max(0, min - this.memory(u).bank) * 60_000 : 0; }

  /** May they do this now? null, or why not. The first work somebody does becomes their career; anything else is a helping hand that pays, but does not grow. */
  begin(id: string, c: CareerId, loose = false): string | null {
    const u = this.h.purse(id), k = CAREERS.indexOf(c); if (!u) return null; const w = this.work(u), left = this.shut(u, k); this.day(u); this.memory(u); // the clock runs from here
    if (left) return `Уште си на одмор од оваа работа. Врати се за ${inWords(left)}.`;
    const full = this.h.room?.(id, c, loose); if (full) return full;
    if (w.on.includes(k)) return null;
    // Nothing learned yet in the old one: whoever only tries things out need not press anything
    const last = w.on.at(-1); if (w.on.length < this.slots(u)) w.on.push(k); else if (w.on.length === 1 && w.r[last!] <= 1 && w.s[last!] < 100) w.on = [k];
    if (w.on.includes(k)) { w.r[k] ||= 1; this.h.touch(); this.tell(id); return null; }
    const m = this.memory(u); if (!m.told) { m.told = true; this.note(id, 'Тука само помагаш. За да напредуваш, избери ја оваа работа во „Кариера“.'); }
    return null;
  }

  /** One piece is done. False when they may not go on. `pass`: good enough for the exam in other ways than its grade. */
  done(id: string, c: CareerId, min: number, grade: Grade, why: string, opt: { neutral?: boolean; bonus?: number; pass?: boolean; mode?: Exam['mode']; /** they walked away: it counts, but pays nothing */ unpaid?: boolean; /** what an employer adds, at most so much, and what that was */ boss?: { v: number; most: number; paid(den: number): void }; /** for whom: a guest by name, a player by id */ who?: { name?: string; id?: string } } = {}): boolean {
    const { h } = this, u = h.purse(id), k = CAREERS.indexOf(c); if (!u || (opt.unpaid && this.fair.calm?.())) return true;
    const w = this.work(u), n = this.day(u), m = this.memory(u), t = h.now(), grows = w.on.includes(k), rank = Math.max(1, w.r[k]), level = levelOf(u.xp);
    const credit = Math.min(min, m.bank), neutral = !!opt.neutral && grade > 1; m.bank -= credit; // nobody is faster than the clock
    const shutRank = Math.max(0, ...Object.keys(w.o).map(Number).filter((o) => o !== k && this.shut(u, o)).map((o) => w.r[o] ?? 0));
    const lively = opt.unpaid ? 0 : h.extra?.(id, c, grade, neutral) ?? 0; // once: it may count
    const piece = (more: number) => pays({ credit, wage: wageOf(rank, shutRank), worked: n.w / 100, inTown: n.a, bonus: bonusOf(w.t[k], more + (opt.bonus ?? 0) + wagePerk(u.perk) + (h.rested?.(id) ?? 0) + lively), grade, neutral, spent: n.n >= NEUTRAL, rested: n.r / 100, help: helpOf(level, h.middle()) }), p = piece(0), own = p.den;
    if (opt.boss && !opt.unpaid) { const den = Math.max(0, Math.min(Math.floor(opt.boss.most), piece(opt.boss.v).den - p.den)); p.den += den; opt.boss.paid(den); } // inside the same limit as every bonus
    if (opt.unpaid) p.den = p.xp = p.rest = 0;
    n.r = fine(n.r - p.rest * 100); n.w = fine(n.w + credit * 100); if (neutral) n.n++;
    const more = this.pair(id, u, credit), xp = Math.round(p.xp * (1 + more)); if (more && grade < 3 && !opt.unpaid) h.taught?.(id, m.helps!.id, credit);
    if (!opt.unpaid) h.season?.(id, c, credit * (neutral ? (n.n > NEUTRAL ? 0 : 0.5) : GRADE.pay[grade]), own);
    const wm = fine(n.wm + credit * 100), extra = weekly(n.wm / 100, wm / 100); n.wm = wm;

    const told: Extract<CareerTold, { t: 'graded' }> = { t: 'graded', c: k, g: grade, den: p.den, xp, why, ...(neutral && { fair: true }) };
    if (grows) {
      let gain = p.career * 100 * (p.career > 0 ? careerPerk(u.perk) : 1); const best = Math.max(...w.r);
      if (gain > 0) { if (w.b[k] > 0) { const twice = Math.min(w.b[k], gain / SHIFT); w.b[k] = fine(w.b[k] - twice); gain += twice * SHIFT; } else if (rank < best / 2) gain *= 2; }
      w.s[k] = Math.max(RANKS[rank - 1] * 100, fine(w.s[k] + gain / SHIFT)); // what a rank needed once stays
    }
    const strikes = w.r[k] ? Math.max(0, w.k[k] / 100 + p.strike * (p.strike > 0 ? strikePerk(u.perk) : 1)) : 0, was = w.k[k] / 100; w.k[k] = fine((rank <= FIRED.safe ? Math.min(FIRED.at - 1, strikes) : Math.min(FIRED.at, strikes)) * 100);
    if (!neutral && m.exam?.c === k && (!m.exam.mode || m.exam.mode === opt.mode)) {
      const e = m.exam;
      if (grade > (e.most ?? 1) || opt.pass === false || opt.unpaid) { m.exam = undefined; w.s[k] = Math.max(0, w.s[k] - 100); told.exam = 'failed'; }
      else if (--e.left > 0) told.exam = e.left; else { m.exam = undefined; w.r[k] = rank + 1; told.up = rank + 1; }
    }
    h.crew?.(id, c, opt.unpaid ? 0 : credit, grade, neutral); if (told.up || told.exam === 'failed') h.examined?.(id, k, !!told.up);
    if (opt.who && grade < 3 && !opt.unpaid) h.served?.(id, opt.who);
    if (p.den && h.earned) told.den = p.den = Math.max(0, Math.round(h.earned(id, p.den, c)));
    h.touch(); h.pay(id, p.den, xp, ''); h.tell(id, told);
    h.count(`${c}:${neutral ? 'fair' : grade}`, 1); h.count('minutes', credit);
    if (extra) h.pay(id, extra, 0, 'Вредна недела');
    if (strikes >= FIRED.at && rank > FIRED.safe) { this.fire(id, u, k); return false; }
    const step = WARN.findLastIndex((s) => was < s && strikes >= s); if (step >= 0 && (rank > FIRED.safe || !step)) this.note(id, ['Внимавај, шефот гледа.', 'Последна опомена е блиску.', 'Уште една грешка и готово е за денес.'][step]);
    m.last = { ...(this.h.players().find((q) => q.id === id) ?? { x: 0, y: 0 }), at: t }; this.tell(id); return true;
  }
  private fire(id: string, u: Kept, k: number) {
    const { h } = this, w = this.work(u), d = dayOf(h.now()), rank = w.r[k], times = w.f.filter(([c, day]) => c === k && d - day < FIRED.within).length, x = dismissed(rank, w.s[k] / 100);
    w.o[k] = momentOf(d + 1 + FIRED.days[Math.min(FIRED.days.length - 1, times)], 5); w.f = [...w.f.filter(([, day]) => d - day < FIRED.within), [k, d]];
    w.s[k] = fine(x.shifts * 100); w.r[k] = x.rank; w.b[k] = fine(w.b[k] + x.lost * 100); w.k[k] = 0; this.memory(u).exam = undefined;
    const level = levelOf(u.xp), lost = Math.min(u.xp - xpFor(level), Math.round(FIRED.town * (xpFor(level + 1) - xpFor(level)))); h.touch(); if (lost > 0) h.pay(id, 0, -lost, '');
    h.count('fired', 1); h.tell(id, { t: 'fired', c: k, rank: x.rank, lost: fine(x.lost), xp: Math.max(0, lost), back: this.shut(u, k) }); this.tell(id);
  }

  /** In the middle of a piece of work, or of an exam. */
  busy(id: string) { const u = this.h.purse(id); return !!this.h.working?.(id) || !!(u && this.mem.get(u)?.exam); }
  /** Nobody takes them for this until then. */
  close(id: string, c: CareerId, until: number) { const u = this.h.purse(id), k = CAREERS.indexOf(c); if (!u) return; this.work(u).o[k] = until; const m = this.memory(u); if (m.exam?.c === k) m.exam = undefined; this.h.touch(); this.tell(id); }

  /** What this race still pays, today. */
  raced(id: string) { const u = this.h.purse(id); if (!u) return 1; const n = this.day(u); n.g = (n.g ?? 0) + 1; this.h.touch(); return n.g > RACED.full ? RACED.then : 1; }
  /** Once a minute for everybody here. `alive`: they did something lately. */
  minute(id: string, company: boolean, alive: boolean) {
    const u = this.h.purse(id); if (!u || !alive) return; const n = this.day(u); n.a++; this.h.touch();
    if (!company || (n.c ?? 0) >= COMPANY.most) return; n.c = (n.c ?? 0) + 1;
    this.h.pay(id, 0, Math.round(XP.play * (1 + helpOf(levelOf(u.xp), this.h.middle())) * (n.a > XP.tired ? XP.less : 1)), '');
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; c?: unknown; id?: unknown }) {
    const u = this.h.purse(id), { h } = this; if (!u) return; const trade = tradeOf(m.c as number), k = trade?.c ?? -1, w = this.work(u); this.day(u);
    switch (m.do) {
      case 'see': return this.tell(id);
      case 'wall': return h.tell(id, { t: 'wall', names: h.wall() });
      case 'sign': { if (!u.founder) return; const p = h.players().find((q) => q.id === id); if (!p) return; if (u.wall) delete u.wall; else u.wall = cleanText(p.name, MAX_NAME); h.touch(); h.tell(id, { t: 'wall', names: h.wall() }); return this.tell(id); }
      case 'pick': {
        if (!trade || !u.pick || levelOf(u.xp) < trade.from) return; const rank = Math.min(3, u.pick);
        if (rank > w.r[k]) { w.r[k] = rank; w.s[k] = Math.max(w.s[k], RANKS[rank - 1] * 100); } delete u.pick; this.grow(u, k); h.touch(); return this.tell(id);
      }
      case 'start': if (!trade || w.on.includes(k)) return; if (levelOf(u.xp) < trade.from) return this.note(id, `Ова се отвора на ниво ${trade.from}`); w.r[k] ||= 1; this.grow(u, k); h.touch(); return this.tell(id);
      case 'exam': {
        const r = w.r[k], mem = this.memory(u); if (!trade || !r || mem.exam?.c === k) return; if (this.shut(u, k)) return this.note(id, 'Уште си на одмор од оваа работа.');
        if (!w.on.includes(k) || r >= RANKS.length || w.s[k] < RANKS[r] * 100) return;
        const e = examOf(k, r + 1); mem.exam = { ...e, c: k, left: e.n }; this.note(id, `Испит! ${e.text}`); h.exam?.(id, k, r + 1); return this.tell(id);
      }
      case 'mentor': return this.offer(id, u, m.id);
      case 'yes': return this.agree(id, m.id);
    }
  }
  /** This one grows from now on; without room the one that was chosen first rests, with all it has. */
  private grow(u: Kept, k: number) { const w = this.work(u); w.on = [...w.on.filter((c) => c !== k), k].slice(-this.slots(u)); const m = this.memory(u); if (m.exam && !w.on.includes(m.exam.c)) m.exam = undefined; }

  /* ---------- helping somebody new ---------- */
  private offer(id: string, u: Kept, to: unknown) {
    const { h } = this, v = typeof to === 'string' ? h.purse(to) : undefined, name = h.players().find((q) => q.id === id)?.name; if (!v || v === u || !name || typeof to !== 'string') return;
    if (levelOf(u.xp) < MENTOR.from) return this.note(id, `Да помагаш можеш од ниво ${MENTOR.from}`);
    if (levelOf(v.xp) >= MENTOR.below) return this.note(id, 'Веќе добро се снаоѓа без помош');
    if (this.helped.has(this.pairOf(id, to))) return this.note(id, 'Денес веќе си помагавте. Утре пак!');
    if (h.now() - (this.asked.get(to)?.at ?? -Infinity) < MENTOR.waits) return this.note(id, 'Веќе има една понуда за помош. Почекај малку.');
    this.asked.set(to, { from: id, at: h.now() }); h.tell(to, { t: 'mentor', id, name }); this.note(id, 'Понудата е пратена');
  }
  private pairOf(a: string, b: string) { return `${dayOf(this.h.now())} ${[a, b].sort().join()}`; }
  private agree(id: string, from: unknown) {
    const q = this.asked.get(id), { h } = this; if (!q || q.from !== from) return; this.asked.delete(id); if (h.now() - q.at > MENTOR.waits) return this.note(id, 'Предоцна. Понудата истече.');
    const a = h.purse(q.from), b = h.purse(id); if (!a || !b) return; const d = dayOf(h.now());
    for (const k of this.helped) if (!k.startsWith(`${d} `)) this.helped.delete(k); this.helped.add(this.pairOf(id, q.from));
    this.memory(a).helps = { id, day: d }; this.memory(b).helps = { id: q.from, day: d }; for (const who of [id, q.from]) this.note(who, 'Денес работите заедно: блиску еден до друг добивате 10 % повеќе поени.');
  }
  /** More xp while both of a pair finish work close to each other. */
  private pair(id: string, u: Kept, credit: number) {
    const { h } = this, m = this.memory(u), n = this.day(u); if (!m.helps || m.helps.day !== n.d || (n.m ?? 0) >= MENTOR.most * 100) return 0;
    const v = h.purse(m.helps.id), o = v && this.mem.get(v), p = h.players().find((q) => q.id === id); if (!p || !o?.last || o.helps?.id !== id || h.now() - o.last.at > 300_000 || Math.hypot(o.last.x - p.x, o.last.y - p.y) > MENTOR.near) return 0;
    n.m = fine((n.m ?? 0) + credit * 100); return MENTOR.xp;
  }

  /* ---------- telling ---------- */
  tell(id: string) {
    const u = this.h.purse(id); if (!u) return; const w = u.work ?? cleanWork({})!, n = this.day(u), out: Record<number, number> = {}, e = this.mem.get(u)?.exam;
    for (const k of Object.keys(w.o).map(Number)) { const left = this.shut(u, k); if (left) out[k] = left; else { delete w.o[k]; this.h.touch(); } }
    const mood = w.k.map((s, k) => (out[k] ? 3 : s >= WARN[1] * 100 && w.r[k] > FIRED.safe ? 2 : s >= WARN[0] * 100 ? 1 : 0));
    this.h.tell(id, { t: 'career', r: w.r, s: w.s, mood, out, rested: Math.round(n.r / 100), on: w.on, ...(e && { exam: { c: e.c, left: e.left, of: e.n } }), ...(u.founder && { founder: true }), ...(u.old && { old: true }), ...(u.pick && { pick: u.pick }), ...(u.wall && { signed: true }) });
  }
  /** Somebody is here, or here again. */
  came(id: string, again: boolean) {
    this.fair.back(id, again); const u = this.h.purse(id); if (!u) return; this.memory(u); this.tell(id); const t = this.h.now();
    if (again || u.xp > 0 || u.since !== dayOf(t) || t - this.greeted < 600_000) return; this.greeted = t; this.h.news(id, 'Ново лице во Пролет!');
  }
  left(id: string) { this.fair.forget(id); this.asked.delete(id); }
}
export function inWords(ms: number) { const min = Math.max(1, Math.ceil(ms / 60_000)), h = Math.round(min / 60), d = Math.round(h / 24); return min < 60 ? `${min} мин.` : h < 36 ? (h === 1 ? 'еден час' : `${h} часа`) : `${d} дена`; }

/* ---------- once, for everybody who was here before ---------- */
/** The parcel for the first ones. `founder` is the lock: it goes wherever the purse goes. */
export function founds(u: Kept) { if (u.founder) return false; u.founder = 1; u.coins += FOUNDER; return true; }
/** An account that is made while the first ones are still counted. */
export function foundsNew(purses: Purses, a: { id: string; made: number }) { if (a.made < FOUNDER_UNTIL && founds(purses.ofAccount(a.id))) { purses.touch(); purses.save(); } }

/** A copy that is whole or not there at all. */
export function copy(from: string, to: string) {
  if (existsSync(to)) return;
  const part = `${to}.part`; copyFileSync(from, part); const f = openSync(part, 'r+'); try { fsyncSync(f); } finally { closeSync(f); }
  if (statSync(part).size !== statSync(from).size || !readFileSync(part).equals(readFileSync(from))) throw new Error('the copy differs');
  renameSync(part, to);
}
/**
 * Everybody who played before there were careers. The file is copied first; without a copy nothing happens and the next start tries again.
 * Twice, or killed in the middle, it does no harm: a purse is marked in the same write that brings its money, and new ones are told by `since`.
 */
export function welcomeOld(purses: Purses, accounts: Accounts, chest: Chest, file?: string): boolean {
  if (chest.levels) return false;
  if (purses.broken || accounts.broken) { console.warn('levels: the purses or accounts could not be read, nothing was carried over'); return false; }
  if (file && existsSync(file)) try { copy(file, `${file}.before-levels`); } catch (e) { console.warn('levels: no copy, nothing was carried over:', (e as Error).message); return false; }
  for (const u of purses.each()) {
    if (u.since !== undefined || u.old) continue;
    u.old = 1; const level = levelOf(u.xp); if (u.xp >= FOUNDER_XP) founds(u); if (level >= 4) u.pick = Math.max(1, Math.min(3, Math.floor(level / 3)));
  }
  for (const a of accounts.list()) if (a.made < FOUNDER_UNTIL) founds(purses.ofAccount(a.id, true));
  purses.touch(); if (!purses.save()) { console.warn('levels: the purses could not be written, the next start tries again'); return false; }
  chest.levels = 1; chest.touch(); chest.save(); return true;
}
