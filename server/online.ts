/** Working online: what clients want, what the place and the tools add, and where one buys them. The right answers never leave this file. */
import { townLevel } from '../shared/legacy.js';
import { wagePerk } from '../shared/standing.js';
import { bonusOf, CAREERS, TOOL, tradeOf, wageOf, type Grade } from '../shared/careers.js';
import { dayOf } from '../shared/clock.js';
import { inHub } from '../shared/greenhub.js';
import { inHome } from '../shared/homes.js';
import { levelOf } from '../shared/levels.js';
import { COUNTER_AT, CREW, HUB, INNO, isAt, LOAN, MONTH, placeBonus, SEEN_WORKING, SHOP, TEAM, TIME, TOOLS, TRIES, WORTH_IT, type OnlineTold, type Task, type Window } from '../shared/online.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { buildWorld } from '../shared/world.js';
import type { Careers } from './career.js';
import { faults, letters, pages, wishes } from './online-tasks.js';
import type { Kept } from './purse.js';

export interface Office {
  now(): number; dice(): number; /** whose browser is connected here */ mine(id: string): Player | undefined; here(): Player[]; purse(id: string): Kept | undefined; /** does other work */ busy(id: string): boolean;
  careers: Careers; tell(id: string, m: ServerMsg): void; touch(): void; pay(id: string, den: number, xp: number, what: string): void; /** a tool was bought, see seller.ts */ sold?(id: string, tool: string, den: number): void;
}
/** `right`: the order of the shown blocks, the wrong line, or how good each answer is. */
interface Open extends Window { right: number[]; why: string; grade: Grade | null }
interface Job { n: number; k: number; w: Open[]; at: number; until: number; taste: boolean }
interface Desk { job?: Job; next: number; last?: { g: number; who: string; why: string }; count: number; kind: number; gone: number }
interface Crew { id: number; ids: string[]; firm: string; n: number; by: Set<string>; since: number; /** in rhythm until then */ hot: number }

const IT = CAREERS.indexOf('it'), FROM = tradeOf(IT)!.from, SIZES = [pages.length, faults.length, letters.length], tables = buildWorld().tables;
/** The first desk there: a laptop to borrow stands on it. */
export const LOAN_DESK = tables.findIndex((t) => t.cafe === 'Green Hub');
/** Pauses, ms: after good work, after bad work (there is something to read), and how long one usually needs for a task. */
const REST = 4000, READS = 7000, QUICK = 10_000, AWAY = 15_000;
const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

export class Online {
  private desks = new Map<string, Desk>(); private seen = new WeakMap<Kept, number[][]>(); /** when they finished something */ private lately = new WeakMap<Kept, number>();
  private crews = new Map<number, Crew>(); private sent = new Map<string, string>(); private ids = 0; private toldAt = 0;
  constructor(private h: Office) {}
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private pick(n: number) { return Math.floor(this.h.dice() * n) % n; }
  private shuffled<T>(l: T[]) { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = this.pick(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /** In the middle of a task. */
  working(id: string) { return !!this.desks.get(id)?.job; }

  /* ---------- where they are and what that adds ---------- */
  private where(p: Player) { return p.table === null || tables[p.table]?.bench ? null : inHome(p.x, p.y) ? 'home' as const : inHub(p.x, p.y) ? 'hub' as const : 'cafe' as const; }
  private can(p: Player, u: Kept) { return (u.work?.t[IT] ?? 0) >= 1 ? 'own' as const : u.old ? 'old' as const : p.table === LOAN_DESK ? 'loan' as const : null; }
  /** Their desk in the hub: ms left of the month, 1 for the day, 0 without. */
  private paid(u: Kept) { const t = this.h.now(), d = dayOf(t); return Math.max(0, (u.work?.hub ?? 0) - t, u.now?.p === d ? 1 : 0); }
  /** Everybody else who does something in the hub now; one purse counts once. */
  private others(u: Kept) {
    const t = this.h.now(), all = new Set<Kept>();
    for (const q of this.h.here()) { const v = this.h.purse(q.id); if (v && v !== u && !q.asleep && this.where(q) === 'hub' && t - (this.lately.get(v) ?? -Infinity) <= SEEN_WORKING) all.add(v); }
    return all.size;
  }
  private crewOf(id: string) { return [...this.crews.values()].find((c) => c.ids.includes(id)); }
  /** The ones of the team who work beside them: all in the hub, or at one table. */
  private mates(c: Crew, id: string, p: Player) { return c.ids.filter((o) => { const q = o === id ? undefined : this.h.mine(o); return !!q && this.desks.has(o) && q.table !== null && (q.table === p.table || (this.where(q) === 'hub' && this.where(p) === 'hub')); }); }
  private bonus(id: string, p: Player, u: Kept) {
    const loan = this.can(p, u) === 'loan', where = this.where(p), c = this.crewOf(id), tools = u.work?.t[IT] ?? 0;
    const place = !where || (loan && !this.paid(u)) ? 0 : placeBonus(where, where === 'hub' ? this.others(u) : 0), team = c && c.hot > this.h.now() && this.mates(c, id, p).length ? TEAM : 0, more = place + team + (loan ? LOAN : 0);
    return { more, told: { tools: Math.round(TOOL * 100 * tools), place: Math.round(place * 100), team: Math.round(team * 100), loan: loan ? Math.round(LOAN * 100) : 0, ...(wagePerk(u.perk) && { perk: Math.round(wagePerk(u.perk) * 100) }), all: Math.round(bonusOf(tools, more + wagePerk(u.perk)) * 100) } };
  }

  /* ---------- telling ---------- */
  private state(id: string, p: Player, u: Kept): Extract<OnlineTold, { t: 'it' }> {
    const t = this.h.now(), d = this.desks.get(id), c = this.crewOf(id), where = this.where(p), b = this.bonus(id, p, u).told, j = d?.job, paid = this.paid(u), ranks = u.work?.r ?? CAREERS.map(() => 0);
    return {
      t: 'it', can: this.can(p, u), where, others: where === 'hub' ? this.others(u) : 0, ...(paid && { paid }), bonus: b, pay: Math.round(wageOf(this.h.careers.rank(id, 'it')) * (1 + b.all / 100)), tools: u.work?.t ?? CAREERS.map(() => 0), ranks, on: !!d,
      ...(j && { task: view(j, t) }), ...(d && !j && { next: Math.max(0, d.next - t) }), ...(d?.last && { last: d.last }), ...(c && { crew: { names: c.ids.map((o) => this.h.mine(o)?.name ?? '…'), firm: c.firm, n: c.n, rhythm: c.hot > t } }),
    };
  }
  tell(id: string) { const p = this.h.mine(id), u = this.h.purse(id); if (!p || !u) return; const m = this.state(id, p, u); this.sent.set(id, keyOf(m)); this.h.tell(id, m); }
  /** A new connection knows nothing yet. */
  back(id: string) { this.tell(id); }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; n?: unknown; c?: unknown; v?: unknown }) {
    const p = this.h.mine(id), u = this.h.purse(id); if (!p || !u) return;
    switch (m.do) {
      case 'see': return this.tell(id);
      case 'begin': return this.begin(id, p, u);
      case 'stop': return this.quit(id);
      case 'answer': return this.answer(id, p, u, m);
      case 'pass': case 'month': return this.rent(id, p, u, m.do === 'month');
      case 'tool': return this.buy(id, p, u, m.c, Array.isArray(m.v) ? m.v[0] : undefined);
      case 'team': return this.crew(id, p, u, m.c);
    }
  }
  /** Why they cannot work right here, or null. */
  private not(p: Player, u: Kept): string | null {
    const can = this.can(p, u), where = this.where(p);
    if (!where || !p.laptop || p.asleep) return 'Седни на маса и отвори го лаптопот';
    if (levelOf(u.xp) < FROM) return `Онлајн се работи од ниво ${FROM}`;
    if (!can) return 'За онлајн работа ти треба свој лаптоп. Го има во Сетек';
    return where === 'hub' && can !== 'loan' && !this.paid(u) ? 'За место во Green Hub ти треба дневна или месечна карта' : null;
  }
  private begin(id: string, p: Player, u: Kept) {
    if (this.desks.has(id)) return this.tell(id);
    const no = this.not(p, u) ?? (this.h.busy(id) ? 'Прво заврши ја другата работа' : null) ?? this.h.careers.begin(id, 'it'); if (no) return this.note(id, no);
    this.desks.set(id, { next: this.h.now(), count: 0, kind: -1, gone: 0 }); this.give(id, this.desks.get(id)!, u);
  }
  /** They walk away. Whatever was begun is poor work and pays nothing. */
  private quit(id: string) {
    const d = this.desks.get(id); if (!d) return; this.desks.delete(id);
    if (d.job && (this.h.now() - d.job.at > 3000 || d.job.w.some((w) => w.wrong))) this.h.careers.done(id, 'it', WORTH_IT[d.job.k], 2, 'Клиентот остана да чека', { unpaid: true, mode: this.h.careers.mode(id, 'it') });
    this.tell(id);
  }

  /* ---------- the tasks ---------- */
  private give(id: string, d: Desk, u: Kept) {
    const t = this.h.now(), rank = this.h.careers.rank(id, 'it'), own = Math.min(4, rank), taste = rank < 4 && d.count % 3 === 2 && this.h.careers.mode(id, 'it') !== 'own';
    let k = own; if (!taste) { const l = Array.from({ length: own }, (_, i) => i).filter((i) => own < 2 || i !== d.kind); k = l[this.pick(l.length)]; }
    const kinds = k < 3 ? [k] : this.shuffled([0, 1, 2]).slice(0, 2);
    d.kind = k; d.count++; d.last = undefined; d.job = { n: ++this.ids, k, w: kinds.map((q) => this.make(q, u)), at: t, until: t + TIME, taste }; this.tell(id);
  }
  /** Something they have not had for a while. */
  private fresh(k: number, u: Kept) { let s = this.seen.get(u); if (!s) this.seen.set(u, (s = [[], [], []])); const l = Array.from({ length: SIZES[k] }, (_, i) => i).filter((i) => !s[k].includes(i)), i = l[this.pick(l.length)]; s[k] = [...s[k], i].slice(-30); return i; }
  private make(k: number, u: Kept): Open {
    const i = this.fresh(k, u), base = { k, off: [], kept: [], wrong: 0, grade: null };
    if (k === 0) { const e = pages[i], [ask, order] = wishes[this.pick(wishes.length)], look = this.shuffled([0, 1, 2, 3]); return { ...base, who: e.who, ask, show: look.map((l) => e.parts[l]), look, right: order.map((l) => look.indexOf(l)), why: `Договорено: ${ask}` }; }
    if (k === 1) { const e = faults[i], show = this.shuffled([...e.good, e.bad]); return { ...base, who: e.who, ask: 'Еден ред е погрешен. Кој?', show, right: [show.indexOf(e.bad)], why: `„${e.bad}“ ${e.why}.` }; }
    const e = letters[i], mix = this.shuffled([0, 1, 2]); return { ...base, who: e.who, ask: e.text, mood: e.mood, show: mix.map((a) => e.says[a]), right: mix, why: `Најдобро: „${e.says[0]}“` };
  }
  private answer(id: string, p: Player, u: Kept, m: { n?: unknown; c?: unknown; v?: unknown }) {
    const d = this.desks.get(id), j = d?.job, w = j?.w[m.c === undefined ? 0 : (m.c as number)], v = m.v; if (!d || !j || !w || j.n !== m.n || w.grade !== null || this.not(p, u)) return this.tell(id);
    if (!Array.isArray(v) || !v.every((x) => Number.isInteger(x) && x >= 0 && x < w.show.length)) return this.tell(id);
    if (w.k === 0) {
      if (v.length !== 4 || new Set(v).size !== 4) return this.tell(id);
      const good = w.right.findIndex((r, i) => r !== v[i]); if (good < 0) w.grade = Math.min(3, w.wrong) as Grade; else { w.wrong++; w.kept = w.right.slice(0, Math.max(good, w.kept.length)); }
    } else if (v.length !== 1 || w.off.includes(v[0])) return this.tell(id);
    else if (w.k === 2) w.grade = ([0, 2, 3] as const)[w.right[v[0]]];
    else if (v[0] === w.right[0]) w.grade = Math.min(3, w.wrong) as Grade; else { w.wrong++; w.off.push(v[0]); }
    if (w.grade === null && w.wrong >= TRIES) w.grade = 3;
    if (w.grade === 3 || j.w.every((x) => x.grade !== null)) return this.finish(id, d, j, u); this.tell(id);
  }
  private finish(id: string, d: Desk, j: Job, u: Kept) {
    const t = this.h.now(), late = t > j.until, p = this.h.mine(id)!, worst = Math.max(...j.w.map((w) => w.grade ?? 3)), grade = Math.min(3, worst + (late ? 1 : 0)) as Grade, w = j.w.find((x) => (x.grade ?? 3) === worst)!;
    const more = this.bonus(id, p, u).more, min = WORTH_IT[j.k]; d.job = undefined; d.last = { g: grade, who: w.who, why: grade ? w.why : 'Клиентот е пресреќен.' };
    if (grade < 3) { this.lately.set(u, t); this.delivered(id, p); }
    if (!this.h.careers.done(id, 'it', min, grade, `${late ? 'Доцна: ' : ''}${w.who}`, { bonus: more, mode: this.h.careers.mode(id, 'it') })) this.desks.delete(id);
    // The next client writes when a minute is worth a minute again
    d.next = t + Math.max(grade ? READS : REST, this.h.careers.wait(id, WORTH_IT[0]) - QUICK); this.tell(id);
  }

  /* ---------- buying ---------- */
  private afford(id: string, u: Kept, price: number) { if (u.coins >= price) return true; this.note(id, `Чини ${den(price)} ден, а имаш ${den(u.coins)}`); return false; }
  private rent(id: string, p: Player, u: Kept, month: boolean) {
    const t = this.h.now(); if (!inHub(p.x, p.y) || (p.table === null && !isAt(p, COUNTER_AT, 1))) return;
    if ((u.work?.hub ?? 0) > t || (!month && this.paid(u))) return this.note(id, 'Веќе имаш место во Green Hub'); const price = month ? HUB.month : HUB.pass; if (!this.afford(id, u, price)) return;
    const n = this.h.careers.day(u); if (month) { this.h.careers.begun(u).hub = t + MONTH; } else n.p = n.d;
    this.h.touch(); this.h.pay(id, -price, 0, month ? 'Green Hub, 30 дена' : 'Green Hub, до полноќ'); this.tell(id);
  }
  private buy(id: string, p: Player, u: Kept, c: unknown, step: unknown) {
    const trade = tradeOf(c as number); if (!trade || p.table !== null || p.car != null || !isAt(p, SHOP, 1.5)) return; const w = this.h.careers.begun(u), had = w.t[trade.c], next = TOOLS[had], name = next?.names[CAREERS[trade.c]];
    if (!next || !name || step !== had + 1) return this.tell(id); // pressed twice, or an old list
    if (townLevel(u) < next.level) return this.note(id, `„${name}“ се купува од ниво ${next.level}`); if (!this.afford(id, u, next.price)) return;
    w.t[trade.c] = had + 1; this.h.touch(); this.h.pay(id, -next.price, 0, name); this.h.sold?.(id, name, next.price); this.note(id, trade.c === IT && !had ? 'Честито! Седни на маса, отвори го лаптопот и почни да работиш.' : `Честито! „${name}“ носи +${Math.round(TOOL * 100)} % на секоја работа во „${trade.name}“.`); this.tell(id);
  }

  /* ---------- teams ---------- */
  private crew(id: string, p: Player, u: Kept, c: unknown) {
    const mine = this.crewOf(id); if (c === -1) { if (mine) this.leaves(mine, id); return this.tell(id); }
    if (!isAt(p, INNO, 1.5)) return; const n = this.h.careers.day(u), paid = n.i === n.d;
    if (Number.isInteger(c) && !mine) {
      const into = c ? this.crews.get(c as number) : undefined; if (c && !into) return this.list(id, paid);
      if (!into && levelOf(u.xp) < CREW.from) return this.note(id, `Свој тим водиш од ниво ${CREW.from}`); if (levelOf(u.xp) < FROM) return this.note(id, `Онлајн се работи од ниво ${FROM}`);
      if (into && (into.ids.length >= CREW.most || into.ids.some((o) => this.h.purse(o) === u))) return this.note(id, 'Тимот е полн');
      if (!paid) { if (!this.afford(id, u, CREW.pass)) return; n.i = n.d; this.h.touch(); this.h.pay(id, -CREW.pass, 0, 'InnoVerse, до полноќ'); }
      if (into) { into.ids.push(id); for (const o of into.ids) if (o !== id) { this.note(o, `${p.name} е во твојот тим`); this.tell(o); } } else { const k = ++this.ids; this.crews.set(k, { id: k, ids: [id], firm: this.firm(), n: 0, by: new Set(), since: 0, hot: 0 }); }
      this.tell(id);
    }
    this.list(id, n.i === n.d);
  }
  private list(id: string, paid: boolean) { this.h.tell(id, { t: 'crews', paid, mine: this.crewOf(id)?.id ?? 0, list: [...this.crews.values()].map((c) => ({ id: c.id, names: c.ids.map((o) => this.h.mine(o)?.name ?? '…') })) }); }
  private leaves(c: Crew, id: string) { c.ids = c.ids.filter((o) => o !== id); c.by.delete(id); if (!c.ids.length) this.crews.delete(c.id); else for (const o of c.ids) this.tell(o); }
  private firm() { return pages[this.pick(pages.length)].who; }
  /** One more piece for the contract. In time, and each of them one: the rhythm brings more for as long again. */
  private delivered(id: string, p: Player) {
    const c = this.crewOf(id), t = this.h.now(), l = c ? this.mates(c, id, p) : []; if (!c || !l.length) return;
    if (!c.since || t - c.since > CREW.time) { c.since = t; c.n = 0; c.by.clear(); } c.n++; c.by.add(id);
    if (c.n < CREW.pieces || ![id, ...l].every((o) => c.by.has(o))) return;
    c.hot = t + CREW.time; for (const o of [id, ...l]) this.note(o, `Договорот за ${c.firm} е предаден! Тимот е во ритам: +${Math.round(TEAM * 100)} %.`); c.firm = this.firm(); c.n = c.since = 0; c.by.clear();
  }

  /** Several times a second. */
  step() {
    const { h } = this, t = h.now();
    for (const [id, d] of [...this.desks]) {
      const p = h.mine(id), u = h.purse(id);
      if (!p || !u) { d.gone ||= t; if (t - d.gone > AWAY) this.desks.delete(id); continue; } // a line that hangs is nobody's fault
      if (d.gone) { const ms = t - d.gone; d.gone = 0; if (d.job) { d.job.until += ms; d.job.at += ms; } }
      if (p.table === null || !p.laptop || p.asleep) { this.quit(id); continue; }
      const j = d.job; if (j) { if (t <= j.until + TIME) continue; this.desks.delete(id); h.careers.done(id, 'it', WORTH_IT[j.k], 3, `${j.w[0].who} не доби одговор`, { mode: h.careers.mode(id, 'it') }); this.tell(id); continue; }
      if (t < d.next) continue; const no = this.not(p, u); if (no) { this.desks.delete(id); this.note(id, no); this.tell(id); } else this.give(id, d, u);
    }
    if (t - this.toldAt < 500) return; this.toldAt = t; const here = h.here(), now = new Set(here.map((p) => p.id));
    for (const id of [...this.sent.keys()]) if (!now.has(id)) this.sent.delete(id);
    for (const c of [...this.crews.values()]) for (const id of c.ids) if (!now.has(id) && !h.mine(id) && !h.purse(id)) this.leaves(c, id); // left town
    for (const p of here) { const u = p.laptop ? h.purse(p.id) : undefined; if (!u) continue; const m = this.state(p.id, p, u), k = keyOf(m); if (this.sent.get(p.id) === k) continue; this.sent.set(p.id, k); h.tell(p.id, m); }
  }
}
/** What the browser may know of a task. */
function view(j: Job, t: number): Task {
  return { n: j.n, k: j.k, left: j.until - t, ...(j.taste && { taste: true }), w: j.w.map(({ k, who, ask, mood, show, look, off, kept, wrong, grade }) => ({ k, who, ask, ...(mood && { mood }), show, ...(look && { look }), off, kept, wrong, ...(grade !== null && { done: true }) })) };
}
/** The same picture, whatever the clocks say. */
const keyOf = (m: Extract<OnlineTold, { t: 'it' }>) => JSON.stringify({ ...m, paid: !!m.paid, next: 0, ...(m.task && { task: { ...m.task, left: 0 } }) });
