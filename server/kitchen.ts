/** The kitchen of Prolet: who cooks what, and when it came off the heat. The clock here decides, with a little patience for slow lines. */
import type { Grade } from '../shared/careers.js';
import { ashes, atStove, cooked, DISHES, dishOf, LAG, LAGMOST, OFFER, opened, PASS, REAL, saying, slipped, slips, STOVE, TWO, turned, verdict, WAITS, type Pan, type Verdict } from '../shared/kitchen.js';
import { HALL } from '../shared/crews.js';
import { NAMES } from '../shared/jobs.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { BAR } from '../shared/world.js';
import type { Careers } from './career.js';
import type { Errand } from './orders.js';

export interface Pantry {
  now(): number; dice(): number; /** whose browser is connected here */ mine(id: string): Player | undefined; here(): Player[]; tell(id: string, m: ServerMsg): void; changed(id: string): void; careers: Careers;
  /** at another piece of work, or with a chair in the hands */ busy(id: string): boolean; /** this meal does them more good than usual */ tasty(id: string, food: number): void;
  /** what the higher ranks bring, see shifts.ts: is there a panel now; one more round; the dish of the day; what this dish brings more */ act?(id: string): boolean; round?(id: string): void; dish?(id: string): number | undefined; more?(id: string, dish: number, phone: boolean): number;
}
interface Pot { dish: number; who: string; /** a real person, and what they ordered */ guest?: { id: string; food: number; /** by phone, see orders.ts */ errand?: Errand }; things: number[]; slips: number; t0?: number; /** the first side is done, or it was turned in the middle */ side?: 1; /** the worst so far, and why */ worst: Grade; /** how well it was turned in the middle */ mid?: Grade; is?: Verdict; early?: boolean; offAt?: number }
interface Cook { n: number; /** how much of what the dishes are worth this round pays: the clock gives no more */ share: number; pots: (Pot | null)[]; next: Pot[]; /** the next ones come then */ until?: number; of: number; at: number; tokens: number; tokensAt: number; /** the way there and back, in ms */ rtt: number; asked?: number; gone?: number }

const MOST = HALL, IDLE = 120_000, GONE = 20_000, BREATH = 2600, REST = 12_000, /** ms to put one dish together and serve it */ HANDS = 7000, /** ms after the last moment, for a press that is still on its way */ LATE = 700;

export class Kitchen {
  private cooks = new Map<string, Cook>(); private offers = new Map<string, { name: string; food: number; at: number; errand?: Errand }>(); private calls = 0;
  constructor(private h: Pantry) {}
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private rank(id: string) { return this.h.careers.rank(id, 'kitchen'); }
  /** Something of theirs is on the heat. */
  working(id: string) { return !!this.cooks.get(id)?.pots.some((p) => p?.t0 !== undefined); }
  /** A real person ordered this. They get it at once and for the usual price; whoever cooks may cook it too. */
  offer(id: string, name: string, food: number) { this.offers.set(id, { name, food, at: this.h.now() }); }
  /** The same by phone: it is brought to them, so it has to be cooked. */
  phoned(food: number, errand: Errand) { this.offers.set(`phone ${++this.calls}`, { name: errand.name, food, at: this.h.now(), errand }); }
  /** Who cooks here and may cook for real people. */
  chefs() { return [...this.cooks.keys()].filter((id) => this.rank(id) >= REAL); }
  cooking(id: string) { return this.cooks.has(id); }
  /** Between two rounds. */
  rests(id: string) { return this.cooks.get(id)?.until !== undefined; }
  /** Out of the kitchen, unless something is on the heat. */
  out(id: string) { if (this.working(id)) return false; this.leave(id); return true; }

  /** Out of it, whatever is on the heat, and nobody's fault. */
  drop(id: string) { const c = this.cooks.get(id); if (!c) return; for (let i = 0; i < c.pots.length; i++) { c.pots[i]?.guest?.errand?.lost(); c.pots[i] = null; } this.leave(id); }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; n?: unknown; i?: unknown; s?: unknown; o?: unknown }) {
    if (m.do === 'take') return this.take(id); const c = this.cooks.get(id), t = this.h.now(); if (!c) return void this.h.tell(id, { t: 'cook', n: -1 });
    c.tokens = Math.min(8, c.tokens + ((t - c.tokensAt) / 1000) * 4); c.tokensAt = t; if (c.tokens < 1) return; c.tokens--;
    if (m.do === 'here') { if (c.asked !== undefined) c.rtt = t - c.asked; c.asked = undefined; return; }
    c.at = t; if (m.do === 'leave') return this.leave(id, 'Доста за денес');
    const i = m.i as number, p = Number.isInteger(i) ? c.pots[i] : undefined; if (!p || m.n !== c.n) return this.tell(id);
    if (m.do === 'on' && p.t0 === undefined) { const n = slips(p.dish, m.o); if (n === null) return this.tell(id); p.slips = n; p.t0 = t; c.asked = t; return this.tell(id, true); }
    if (m.do === 'turn') this.turn(id, c, i, p, m.s); else if (m.do === 'off') this.off(id, c, i, p, m.s); else if (m.do === 'pass' && p.offAt !== undefined) this.serve(id, c, i, p); else this.tell(id);
  }
  private take(id: string) {
    const { h } = this, p = h.mine(id); if (this.cooks.has(id)) return this.tell(id); if (!p || p.table !== null || p.car != null || p.leash || p.asleep || !atStove(p, STOVE.near + 0.6)) return;
    if (h.busy(id)) return this.note(id, 'Прво заврши го тоа што го правиш'); if (this.cooks.size >= MOST) return this.note(id, 'Кујната е полна. Обиди се подоцна!');
    const no = h.careers.begin(id, 'kitchen'); if (no) return this.note(id, no); const t = h.now();
    this.cooks.set(id, { n: 0, share: 1, pots: [], next: [], of: 0, at: t, tokens: 8, tokensAt: t, rtt: 0 }); this.mark(p, true); this.pause(id);
  }
  private mark(p: Player, on: boolean) { if (!!p.cook === on) return; if (on) p.cook = 1; else delete p.cook; this.h.changed(p.id); }

  /* ---------- orders ---------- */
  private pick<X>(l: X[]) { return l[Math.floor(this.h.dice() * l.length) % l.length]; }
  private pot(dish: number, who: string, guest?: Pot['guest']): Pot {
    const n = DISHES[dish].things.length, things = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const k = Math.floor(this.h.dice() * (i + 1)) % (i + 1); [things[i], things[k]] = [things[k], things[i]]; }
    return { dish, who, ...(guest && { guest }), things, slips: 0, worst: 0 };
  }
  /** Meals of real people first, then somebody from the hall; the newest dish comes more often. */
  private orders(id: string): Pot[] {
    const rank = this.rank(id), can = opened(rank), out: Pot[] = [], used = new Set<string>(); let want = rank >= TWO ? 2 : 1;
    if (rank >= REAL) for (const [who, o] of this.offers) { const dish = dishOf(o.food); if (!want || who === id || !can.includes(dish) || (o.errand && !o.errand.ok(id))) continue; this.offers.delete(who); out.push(this.pot(dish, o.name, { id: o.errand ? o.errand.id ?? '' : who, food: o.food, ...(o.errand && { errand: o.errand }) })); o.errand?.took(id); used.add(o.name); want--; }
    const daily = this.h.dish?.(id);
    for (; want; want--) { const who = this.pick(NAMES.filter((x) => !used.has(x))); used.add(who); out.push(this.pot(daily !== undefined && this.h.dice() < 0.6 ? daily : this.h.dice() < 0.35 ? can.at(-1)! : this.pick(can), who)); }
    return out;
  }
  /** What a round is worth in minutes, and how much of that the clock will still be short of when it is done. */
  private round(id: string, l: Pot[]) { const min = l.reduce((s, p) => s + DISHES[p.dish].min, 0), heat = Math.max(...l.map((p) => DISHES[p.dish].s * (DISHES[p.dish].turn === 'sides' ? 2 : 1))) * 1000; return { min, short: Math.max(0, this.h.careers.wait(id, min) - heat - HANDS * l.length) }; }
  /** Nobody is faster than the clock, but nobody stands around for long either. */
  private pause(id: string) {
    const c = this.cooks.get(id)!, t = this.h.now(); c.pots = []; c.n++; c.next = this.orders(id);
    c.of = Math.max(BREATH, Math.min(REST, this.round(id, c.next).short)); c.until = t + c.of; this.tell(id);
  }
  private begin(id: string, c: Cook) {
    this.h.round?.(id); // A real person who ordered meanwhile goes first
    if (!c.next.some((p) => p.guest) && this.rank(id) >= REAL && this.offers.size) { const l = this.orders(id); if (l[0].guest) c.next = l; }
    const { min, short } = this.round(id, c.next); c.share = 1 - short / 60_000 / min; c.pots = c.next; c.next = []; c.until = undefined; c.at = this.h.now(); this.h.careers.fair.begin(id); this.tell(id);
  }

  /* ---------- on the heat ---------- */
  /** Seconds on the heat: what the browser saw, if that can be. */
  private seconds(c: Cook, p: Pot, s: unknown) { const own = (this.h.now() - p.t0!) / 1000; return typeof s === 'number' && Number.isFinite(s) && s >= 0 && Math.abs(s - own) * 1000 <= Math.min(LAGMOST, LAG + c.rtt / 2) ? s : own; }
  private judge(id: string, p: Pot, s: number) { const rank = this.rank(id), g = cooked(p.dish, rank, s); if (g >= p.worst || !p.is) { p.is = verdict(p.dish, rank, s); p.early = s < DISHES[p.dish].s; } p.worst = Math.max(p.worst, g) as Grade; return g; }
  private turn(id: string, c: Cook, i: number, p: Pot, s: unknown) {
    const { turn } = DISHES[p.dish]; if (!turn || p.side || p.t0 === undefined || p.offAt !== undefined) return this.tell(id); const sec = this.seconds(c, p, s); p.side = 1;
    if (turn === 'middle') { p.mid = turned(p.dish, this.rank(id), sec); return this.tell(id); }
    if (this.judge(id, p, sec) === 3) return this.spoilt(id, c, i, p); p.t0 = this.h.now(); this.tell(id);
  }
  private off(id: string, c: Cook, i: number, p: Pot, s: unknown) {
    if (p.t0 === undefined || p.offAt !== undefined) return this.tell(id); const { turn } = DISHES[p.dish];
    if (turn === 'sides' && !p.side) { p.worst = 3; p.is = 'raw'; return this.spoilt(id, c, i, p); }
    if (turn === 'middle') p.mid ??= turned(p.dish, 1);
    if (this.judge(id, p, this.seconds(c, p, s)) === 3) return this.spoilt(id, c, i, p); p.offAt = this.h.now(); this.tell(id);
  }
  private grade(p: Pot) { return Math.max(p.worst, slipped(p.slips), p.mid ?? 0) as Grade; }
  /** Raw or burnt: into the bin. */
  private spoilt(id: string, c: Cook, i: number, p: Pot) {
    if (p.is === 'burnt') for (const q of this.h.here()) if (q.x >= BAR.x0 && q.x <= BAR.x1 + 1 && q.y >= BAR.y0 && q.y <= BAR.y1 + 1) this.h.tell(q.id, { t: 'cook', smoke: p.dish });
    this.done(id, c, i, p, 3, `${DISHES[p.dish].name}: ${saying(p.is!, 3, false).toLowerCase().replace('!', '')}`);
  }
  private serve(id: string, c: Cook, i: number, p: Pot) {
    const late = this.h.now() - p.offAt! > PASS + LAG, own = this.grade(p), g = Math.min(3, own + (late ? 1 : 0)) as Grade, d = DISHES[p.dish];
    const why = late ? 'чекаше предолго на пултот' : own === p.worst ? saying(p.is!, p.worst, !!p.early).replace(/^./, (x) => x.toLowerCase()) : p.mid === own ? 'не се сврте навреме на половина' : 'состојките не беа по ред';
    this.done(id, c, i, p, g, `${d.name}: ${why}`);
  }
  private done(id: string, c: Cook, i: number, p: Pot, g: Grade, why: string) {
    const { careers } = this.h; c.pots[i] = null;
    const errand = p.guest?.errand; errand?.done(id, g);
    if (p.guest && !errand && g < 2) { const cook = this.h.mine(id)?.name; if (this.h.mine(p.guest.id)) { if (!g) this.h.tasty(p.guest.id, p.guest.food); if (cook) this.note(p.guest.id, g ? `Твоето јадење е од раката на ${cook}. Пријатно!` : `Твоето јадење е од раката на ${cook}. Одлично е и повеќе заситува!`); } }
    const on = careers.done(id, 'kitchen', DISHES[p.dish].min * c.share, g, why, { ...(p.guest && { who: p.guest.id ? { id: p.guest.id } : { name: p.who } }), bonus: this.h.more?.(id, p.dish, !!errand) ?? 0, neutral: g > 1 && careers.fair.excused(id) });
    if (!on) { this.lost(c); for (let k = 0; k < c.pots.length; k++) c.pots[k] = null; return this.leave(id); }
    if (c.pots.every((q) => !q)) this.pause(id); else this.tell(id);
  }
  /** Whoever ordered by phone is told that somebody else has to cook. */
  private lost(c: Cook) { for (const p of [...c.pots, ...c.next]) p?.guest?.errand?.lost(); }
  /** Enough. What is still on the heat is work left undone; before that nobody minds. */
  private leave(id: string, why = '') {
    const c = this.cooks.get(id); if (!c) return; this.cooks.delete(id); this.lost(c); const p = this.h.mine(id); if (p) this.mark(p, false); this.h.tell(id, { t: 'cook', n: -1 }); if (why) this.note(id, why);
    const min = c.pots.reduce((s, q) => s + (q?.t0 !== undefined ? DISHES[q.dish].min * c.share : 0), 0); if (min && p) this.h.careers.done(id, 'kitchen', min, 2, 'Јадењето остана на оган', { unpaid: true });
  }

  /* ---------- telling, and time ---------- */
  private tell(id: string, back = false) {
    const c = this.cooks.get(id), t = this.h.now(); if (!c) return void this.h.tell(id, { t: 'cook', n: -1 });
    const pans = (c.until === undefined ? c.pots : c.next).map((p): Pan | null => p && {
      dish: p.dish, who: p.who, ...(p.guest?.id && { real: true }), ...(p.guest?.errand && { phone: true }), things: p.things, ...(p.t0 !== undefined && p.offAt === undefined && { at: t - p.t0 }), ...(p.side && { side: 1 }),
      ...(p.offAt !== undefined && { pass: Math.max(0, p.offAt + PASS - t), g: this.grade(p), is: p.is, ...(p.early && { early: true }) }),
    });
    this.h.tell(id, { t: 'cook', n: c.n, rank: this.rank(id), pans, ...(c.until !== undefined && { wait: Math.max(0, c.until - t), of: c.of }), ...(back && { back: true }) });
  }
  /** A new connection knows nothing yet. */
  back(id: string) { this.tell(id); }
  /** Several times a second. */
  step() {
    const t = this.h.now(); for (const [id, o] of this.offers) if (t - o.at > (o.errand ? 3 * OFFER : OFFER)) this.offers.delete(id);
    for (const [id, c] of [...this.cooks]) {
      const p = this.h.mine(id); if (!p) { c.gone ??= t; this.h.careers.fair.lost(id); if (t - c.gone > GONE) { this.cooks.delete(id); this.lost(c); } } else c.gone = undefined;
      if (p) { this.mark(p, true); if (p.table !== null || p.car != null || p.leash || p.asleep || this.h.busy(id) || !atStove(p, STOVE.leaves)) { this.leave(id, 'Излезе од кујната'); continue; } }
      if (c.until !== undefined) { if (t >= c.until && p && !this.h.act?.(id)) this.begin(id, c); continue; }
      for (let i = 0; i < c.pots.length && this.cooks.get(id) === c; i++) {
        const q = c.pots[i]; if (!q || q.t0 === undefined) continue;
        if (q.offAt !== undefined) { if (t - q.offAt > WAITS) this.serve(id, c, i, q); } else if ((t - q.t0) / 1000 > ashes(q.dish, this.rank(id)) + (LATE + LAGMOST) / 1000) { this.judge(id, q, (t - q.t0) / 1000); this.spoilt(id, c, i, q); }
        if (c.until !== undefined) break; // the next round
      }
      if (this.cooks.get(id) === c && t - c.at > IDLE && !this.working(id)) this.leave(id, 'Кујната те чекаше предолго. Дојди пак кога ќе сакаш!');
    }
  }
}
