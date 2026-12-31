/** Behind a counter: what the barber, the mechanic and the shop assistant have in common. Customers come one after the other, nobody is faster than the clock, and whoever walks away in the middle did poor work. */
import { tradeOf, CAREERS, type Grade } from '../shared/careers.js';
import { LAG, LAGMOST } from '../shared/kitchen.js';
import { HALL } from '../shared/crews.js';
import { NAMES } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { COUNTERS, inShop, lateness, SHOPS, type Craft, type Shop, type TaskOf } from '../shared/trade.js';
import type { Hair } from '../shared/barber.js';
import type { Careers } from './career.js';
import type { Kept } from './purse.js';

export interface Guild {
  now(): number; dice(): number; /** whose browser is connected here */ mine(id: string): Player | undefined; here(): Player[]; purse(id: string): Kept | undefined; careers: Careers; tell(id: string, m: ServerMsg): void; changed(id: string): void; touch(): void;
  /** at another piece of work, or not free */ busy(id: string): boolean;
  /** this hair from now on, also for the account */ hair(id: string, h: Hair): void;
  /** what mending this car costs now, for whoever sits at its wheel by the pumps; null when there is nothing to do */ damage(driver: string): { car: number; color: number; den: number } | null;
  /** the season on the rice field, see field.ts */ paddy?(): import('./field.js').Paddy;
  /** the driver pays for as much of it as `most` buys, the mechanic gets a part; gives what was paid */ mend(driver: string, car: number, most: number, mechanic: string): number;
}
export interface Desk<T> {
  n: number; /** the customer of now, or of next */ task: T; who: string; /** a player */ real?: string; min: number; /** the next one comes then */ until?: number; of: number; /** since when the present one is here; whether anything was done for them */ from: number; begun: boolean;
  at: number; tokens: number; tokensAt: number; /** the way there and back, in ms */ rtt: number; asked?: number; gone?: number;
}
type Press = { do?: unknown; n?: unknown; i?: unknown; s?: unknown; o?: unknown };
const MOST = HALL, IDLE = 180_000, GONE = 20_000, BREATH = 2400, REST = 12_000;

export abstract class Bench<C extends Craft> {
  protected desks = new Map<string, Desk<TaskOf[C]>>(); readonly shop: Shop; /** in words: they waited too long; nobody waits any more */ protected bored = 'му здодеа да чека'; protected gone = 'Муштериите си отидоа. Дојди пак кога ќе сакаш!';
  constructor(protected h: Guild, readonly craft: C) { this.shop = SHOPS[craft]; }
  protected note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  protected rank(id: string) { return this.h.careers.rank(id, this.shop.career); }
  protected pick<X>(l: readonly X[]) { return l[Math.floor(this.h.dice() * l.length) % l.length]; }
  protected shuffled<X>(l: readonly X[]) { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(this.h.dice() * (i + 1)) % (i + 1); [a[i], a[k]] = [a[k], a[i]]; } return a; }
  on(id: string) { return this.desks.has(id); }
  /** In the middle of a customer. */
  working(id: string) { const d = this.desks.get(id); return !!d && d.until === undefined && d.begun; }

  /* ---------- what each of the three does in its own way ---------- */
  /** The next customer: a real one first, else somebody of the town. */
  protected abstract next(id: string): Pick<Desk<TaskOf[C]>, 'task' | 'who' | 'real' | 'min'>;
  /** Something was pressed for the present customer. */
  protected abstract press(id: string, d: Desk<TaskOf[C]>, m: Press): void;
  /** The task as the browser may see it. */
  protected view(d: Desk<TaskOf[C]>): TaskOf[C] { return d.task; }
  /** The present customer got what they came for; the grade is final. */
  protected settled(_id: string, _d: Desk<TaskOf[C]>, _g: Grade) {}
  /** They go without it, and it is nobody's fault, or the one behind the counter left. */
  protected dropped(_d: Desk<TaskOf[C]>) {}
  /** Is the real one still there? */
  protected stays(_d: Desk<TaskOf[C]>) { return true; }
  /** A real one waits, who could be next. */
  protected waiting(_id: string) { return false; }

  /* ---------- the shift ---------- */
  take(id: string) {
    const { h, shop } = this, p = h.mine(id), u = h.purse(id); if (this.desks.has(id)) return this.tell(id); if (!p || !u || p.table !== null || p.car != null || p.leash || p.asleep || !inShop(this.craft, p, shop.near + 0.6)) return;
    const from = tradeOf(CAREERS.indexOf(shop.career))!.from; if (levelOf(u.xp) < from) return this.note(id, `Оваа работа се отвора на ниво ${from}`);
    if (h.busy(id)) return this.note(id, 'Прво заврши го тоа што го правиш'); if (this.desks.size >= MOST) return this.note(id, 'Тука е полно. Обиди се подоцна!');
    const no = h.careers.begin(id, shop.career); if (no) return this.note(id, no); const t = h.now();
    this.desks.set(id, { n: 0, ...this.next(id), of: 0, from: t, begun: false, at: t, tokens: 12, tokensAt: t, rtt: 0 }); this.mark(p, true); this.pause(id, true);
  }
  private mark(p: Player, on: boolean) { const v = on ? this.craft : undefined; if (p.trade === v || (!on && p.trade !== this.craft)) return; if (v) p.trade = v; else delete p.trade; this.h.changed(p.id); }
  /** Until the next one; as long as the clock needs, but nobody stands around for long. */
  private pause(id: string, first = false) {
    const d = this.desks.get(id)!, t = this.h.now(); if (!first) Object.assign(d, { real: undefined }, this.next(id)); d.n++; d.begun = false;
    d.of = Math.max(BREATH, Math.min(REST, this.h.careers.wait(id, d.min) - this.shop.takes)); d.until = t + d.of; this.tell(id);
  }
  private begin(id: string, d: Desk<TaskOf[C]>) {
    if (!d.real && this.waiting(id)) Object.assign(d, { real: undefined }, this.next(id)); d.until = undefined; d.from = d.at = this.h.now(); this.h.careers.fair.begin(id); this.began(d); this.tell(id, true);
  }
  protected began(_d: Desk<TaskOf[C]>) {}
  message(id: string, m: Press) {
    if (m.do === 'take') return this.take(id); const d = this.desks.get(id), t = this.h.now(); if (!d) return void this.h.tell(id, { t: 'trade', c: this.craft, n: -1 });
    d.tokens = Math.min(12, d.tokens + ((t - d.tokensAt) / 1000) * 6); d.tokensAt = t; if (d.tokens < 1) return; d.tokens--;
    if (m.do === 'here') { if (d.asked !== undefined) d.rtt = t - d.asked; d.asked = undefined; return; }
    d.at = t; if (m.do === 'leave') return this.leave(id, 'Доста за денес'); if (d.until !== undefined || m.n !== d.n) return this.tell(id); this.press(id, d, m);
  }
  /** Seconds since `from`: what the browser saw, if that can be. */
  protected seconds(d: Desk<TaskOf[C]>, from: number, s: unknown) { const own = (this.h.now() - from) / 1000; return typeof s === 'number' && Number.isFinite(s) && s >= 0 && Math.abs(s - own) * 1000 <= Math.min(LAGMOST, LAG + d.rtt / 2) ? s : own; }
  /** The customer is done, well or badly. */
  protected finish(id: string, d: Desk<TaskOf[C]>, g: Grade, why: string) {
    const { careers } = this.h, late = lateness(this.h.now() - d.from, this.shop.patience), all = Math.min(3, g + late) as Grade; this.settled(id, d, all);
    const on = careers.done(id, this.shop.career, d.min, all, `${d.who}: ${late && g < 3 ? 'долго чекаше' : why.replace(/^./, (c) => c.toLowerCase())}`, { ...(d.real && { who: { id: d.real } }), neutral: all > 1 && careers.fair.excused(id) });
    if (!on) { this.desks.delete(id); this.end(id); } else if (this.desks.get(id) === d) this.pause(id);
  }
  /** The customer went away by themselves: nobody's fault, and nothing counts. */
  protected cancel(id: string, why: string) { const d = this.desks.get(id); if (!d) return; this.dropped(d); this.note(id, why); this.pause(id); }
  private end(id: string) { const p = this.h.mine(id); if (p) this.mark(p, false); this.h.tell(id, { t: 'trade', c: this.craft, n: -1 }); }
  /** Enough. Whoever sits there half done is work left undone; before that nobody minds. `quiet`: it was not their choice. */
  leave(id: string, why = '', quiet = false) {
    const d = this.desks.get(id); if (!d) return; const half = d.until === undefined && d.begun; this.desks.delete(id); this.dropped(d); this.end(id); if (why) this.note(id, why);
    if (half && !quiet && this.h.mine(id)) this.h.careers.done(id, this.shop.career, d.min, 2, `${d.who} остана на половина`, { unpaid: true });
  }
  protected someone() { return this.pick(NAMES); }

  /* ---------- telling, and time ---------- */
  protected tell(id: string, back = false) {
    const d = this.desks.get(id), t = this.h.now(); if (!d) return void this.h.tell(id, { t: 'trade', c: this.craft, n: -1 }); if (back) d.asked = t;
    this.h.tell(id, { t: 'trade', c: this.craft, n: d.n, rank: this.rank(id), who: d.who, ...(d.real && { real: true }), ...(d.until !== undefined ? { wait: Math.max(0, d.until - t), of: d.of } : { left: d.from + this.shop.patience - t, task: this.view(d) }), ...(back && { back: true }) } as ServerMsg);
  }
  /** A new connection knows nothing yet. */
  back(id: string) { if (this.desks.has(id)) this.tell(id); }
  /** Several times a second. */
  step() {
    const { h, shop } = this, t = h.now();
    for (const [id, d] of [...this.desks]) {
      const p = h.mine(id); if (!p) { d.gone ??= t; h.careers.fair.lost(id); if (t - d.gone > GONE) { this.desks.delete(id); this.dropped(d); } continue; }
      if (d.gone !== undefined) { const ms = t - d.gone; d.gone = undefined; d.from += ms; if (d.until !== undefined) d.until += ms; } this.mark(p, true);
      if (p.table !== null || p.car != null || p.leash || p.asleep || h.busy(id) || !inShop(this.craft, p, shop.leaves)) { this.leave(id, 'Излезе од работа'); continue; }
      if (d.real && !this.stays(d)) { this.cancel(id, `${d.who} си отиде. Не е до тебе!`); continue; }
      if (d.until !== undefined) { if (t >= d.until) this.begin(id, d); continue; }
      this.runs(id, d); if (this.desks.get(id) !== d || d.until !== undefined) continue;
      if (t - d.from > shop.patience * 2) { if (d.begun) this.finish(id, d, 3, this.bored); else this.leave(id, this.gone); } else if (t - d.at > IDLE) this.leave(id, 'Те чекаа предолго. Дојди пак кога ќе сакаш!');
    }
  }
  /** What goes on by itself, like a clipper that nobody stops. */
  protected runs(_id: string, _d: Desk<TaskOf[C]>) {}
  /** Players who work here now, closest to this spot first; not the same person in another window. */
  protected free(who: string, rank: number) {
    const u = this.h.purse(who); return [...this.desks].filter(([id, d]) => id !== who && !d.real && this.h.mine(id) && this.h.purse(id) !== u && this.rank(id) >= rank).sort((a, b) => Number(a[1].until === undefined) - Number(b[1].until === undefined)).map(([id]) => id);
  }
}
export const isCraft = (c: unknown): c is Craft => COUNTERS.includes(c as Craft);
