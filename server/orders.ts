/** Food by phone: a real cook has the first word, then a real courier, and residents do whatever nobody takes. Paid once, and the money comes back when the food does not. */
import { CALLED, type MealStage } from '../shared/acts.js';
import type { Grade } from '../shared/careers.js';
import { cleanFood, FOODS, FOOD_PRICES } from '../shared/food.js';
import { NAMES, STOPS } from '../shared/jobs.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
import type { Kept } from './purse.js';

/** An order in the hands of a cook, a waiter or a courier: what follows when it is done, or left. */
export interface Errand { /** whose it is; missing for a resident */ id?: string; name: string; /** may this one take it? */ ok(id: string): boolean; took(id: string): void; done(id: string, g: Grade): void; lost(): void }
export interface Parcel extends Errand { x: number; y: number; place: string; food: number }

export interface Counter {
  now(): number; dice(): number; mine(id: string): Player | undefined; here(): Player[]; purse(id: string): Kept | undefined; tell(id: string, m: ServerMsg): void; touch(): void; pay(id: string, den: number, xp: number, what: string): void;
  /** where one finds them: the front door of somebody who is at home */ where?(p: Player): { x: number; y: number }; /** too far for a courier: up on the mountain */ far?(p: Player): boolean;
  /** may not order: locked up, or on the way there */ held(id: string): boolean; /** this does them good */ eats(id: string, food: number, tasty: boolean): void; /** a real person was served at the table */ served(id: string): void; /** a real order was eaten and paid, see goods.ts */ sold?(food: number, by: Kept): void;
  /** who cooks here and may cook for real people */ cooks(): string[]; /** onto the board of the kitchen */ cook(food: number, e: Errand): void; /** couriers on duty who may bring it */ couriers(): string[];
  /** the resident courier takes it, if he can: who, and how many ms; `there` when he is at the door, see courier.ts */ walks?(to: { x: number; y: number }, food: number, there: () => void): { name: string; ms: number } | undefined;
  /** cooks well and delivers well */ both(id: string): boolean; /** out of the kitchen and on the way with it; false: not now */ carry(id: string, p: Parcel): boolean; count(what: string): void;
}
/** `u`: who paid; missing for a resident. */
interface Meal { n: number; u?: Kept; id?: string; name: string; food: number; x: number; y: number; place: string; at: number; stage: MealStage; until: number; who?: string; real?: true; tasty?: boolean; /** the cook who is asked to bring it, too */ asks?: string; /** really on foot: comes when he comes, and a little later at most */ foot?: true }
const den = (food: number) => FOOD_PRICES[food] + CALLED.fee;

export class Orders {
  private meals: Meal[] = []; private n = 0; private called = new Map<string, number>(); private thirsty = new Map<string, { drink: number; at: number }>(); private stepped = 0;
  constructor(private h: Counter) {}
  private note(id: string | undefined, text: string) { if (id) this.h.tell(id, { t: 'note', text }); }
  private pick<X>(l: readonly X[]) { return l[Math.floor(this.h.dice() * l.length) % l.length]; }
  private at(p: Player) { return this.h.where?.(p) ?? p; }
  private live(m: Meal) { return this.meals.includes(m); }
  private drop(m: Meal) { this.meals = this.meals.filter((q) => q !== m); if (m.id) this.tell(m.id); }
  private other(m: Meal, id: string) { const u = this.h.purse(id); return !!u && u !== m.u; }

  /* ---------- ordering ---------- */
  message(id: string, m: { do?: unknown; food?: unknown }) {
    if (m.do === 'see') return this.tell(id); if (m.do === 'order') return this.order(id, m.food);
    const meal = this.meals.find((q) => q.asks === id); if (!meal) return; if (m.do === 'no') { meal.asks = undefined; return this.toCourier(meal, id); } if (m.do !== 'carry') return;
    if (!this.h.carry(id, this.parcel(meal))) return this.note(id, 'Прво тргни го тоа што е на оган'); meal.asks = undefined;
  }
  private order(id: string, v: unknown) {
    const { h } = this, food = cleanFood(v), p = h.mine(id), u = h.purse(id); if (food === null || !p || !u) return; if (this.meals.some((q) => q.u === u)) return this.tell(id);
    if (p.car != null) return this.note(id, 'Прво излези од колата, па нарачај'); if (h.held(id)) return this.note(id, 'Овде не доставуваат'); if (h.far?.(p)) return this.note(id, 'До горе курирот не стигнува. Нарачај кога ќе слезеш.'); if (u.coins < den(food)) return this.note(id, `Чини ${den(food)} ден со достава, а имаш ${u.coins}`);
    const { x, y } = this.at(p), [place] = [...STOPS].sort((a, b) => Math.hypot(a[1][0] + OX - x, a[1][1] + OY - y) - Math.hypot(b[1][0] + OX - x, b[1][1] + OY - y))[0];
    u.meal = den(food); h.pay(id, -den(food), 0, `${FOODS[food]} со достава`); h.count('order'); // both in one write: whatever happens, it can be given back
    this.start({ n: ++this.n, u, id, name: p.name, food, x, y, place: `кај ${place}`, at: h.now(), stage: 'cook', until: 0 });
  }
  private start(m: Meal) {
    const { h } = this; this.meals.push(m); const l = h.cooks().filter((id) => this.other(m, id)); if (!l.length) return this.house(m);
    m.stage = 'cook'; m.until = h.now() + (m.id ? CALLED.cook : CALLED.every); /* nobody real waits for a resident's */ h.cook(m.food, {
      id: m.id, name: m.name, ok: (id) => this.live(m) && m.stage === 'cook' && this.other(m, id),
      took: (id) => { m.stage = 'cooking'; m.who = h.mine(id)?.name; m.real = true; m.until = h.now() + 100_000; this.tell(m.id); },
      done: (id, g) => { if (!this.live(m) || m.stage !== 'cooking') return; if (g > 1) { this.note(m.id, 'Ова не испадна добро. Кујната прави ново.'); return this.house(m); } m.tasty = !g; this.cooked(m, id); },
      lost: () => { if (this.live(m) && (m.stage === 'cooking' || m.stage === 'cook')) this.house(m); },
    }); this.tell(m.id);
  }
  /** The kitchen of the house cooks it. */
  private house(m: Meal) { if (!m.id) return this.drop(m); m.stage = 'cooking'; m.who = this.pick(NAMES); m.real = undefined; m.until = this.h.now() + CALLED.stove; this.tell(m.id); }
  /** Off the stove. Whoever cooks and delivers is asked first. */
  private cooked(m: Meal, cook?: string) {
    if (cook && this.h.both(cook)) { m.stage = 'courier'; m.asks = cook; m.who = undefined; m.until = this.h.now() + CALLED.asks; this.h.tell(cook, { t: 'food', carry: { name: m.name, place: m.place, food: m.food, ms: CALLED.asks } }); return this.tell(m.id); }
    this.toCourier(m);
  }
  private toCourier(m: Meal, not?: string) {
    const l = this.h.couriers().filter((id) => id !== not && this.other(m, id)); if (!l.length) return this.neighbour(m); m.stage = 'courier'; m.who = undefined; m.until = this.h.now() + CALLED.courier; for (const id of l) this.note(id, `${m.name} чека храна ${m.place}. Нарачката е на шанк!`); this.tell(m.id);
  }
  private neighbour(m: Meal) {
    if (!m.id) return this.drop(m); const bar = { x: OX + 7.5, y: OY + 2.5 }; const walk = this.h.walks?.(m, m.food, () => { if (this.live(m) && m.stage === 'way' && m.foot) { delete m.foot; this.arrives(m); } }); m.stage = 'way'; m.who = walk?.name ?? this.pick(NAMES); m.real = undefined; if (walk) { m.foot = true; m.until = this.h.now() + walk.ms; return this.tell(m.id); } m.until = this.h.now() + Math.max(15_000, Math.min(60_000, (Math.hypot(m.x - bar.x, m.y - bar.y) / 5) * 1000)); this.tell(m.id);
  }
  private parcel(m: Meal): Parcel {
    return {
      id: m.id, name: m.name, x: m.x, y: m.y, place: m.place, food: m.food, ok: (id) => this.live(m) && m.stage === 'courier' && this.other(m, id),
      took: (id) => { m.stage = 'way'; m.who = this.h.mine(id)?.name; m.real = true; m.asks = undefined; m.until = m.at + CALLED.late; this.tell(m.id); },
      done: (_, g) => { if (!this.live(m) || m.stage !== 'way') return; if (g > 2) return this.back_(m, 'Нарачката не стигна како што треба'); if (g) m.tasty = false; this.arrives(m); },
      lost: () => { if (this.live(m) && m.stage === 'way') { this.note(m.id, 'Курирот се откажа. Доаѓа друг, со ново јадење.'); this.neighbour(m); } },
    };
  }
  /** What waits at the bar for a real courier. */
  next(id: string): Parcel | undefined { const m = this.meals.find((q) => q.stage === 'courier' && !q.asks && this.other(q, id)); return m && this.parcel(m); }

  /* ---------- the end of it ---------- */
  private arrives(m: Meal) {
    if (!m.id) return this.drop(m); const p = this.h.mine(m.id), q = p && this.at(p); if (q && Math.hypot(q.x - m.x, q.y - m.y) <= CALLED.near) return this.eats(m);
    m.stage = 'door'; m.until = this.h.now() + CALLED.door; this.note(m.id, `Храната стигна и те чека ${m.place}`); this.tell(m.id);
  }
  private eats(m: Meal) { if (m.u) { delete m.u.meal; this.h.sold?.(m.food, m.u); } this.h.touch(); this.drop(m); this.note(m.id, m.tasty ? `${FOODS[m.food]}, топло и одлично. Пријатно!` : `${FOODS[m.food]} стигна. Пријатно!`); this.h.eats(m.id!, m.food, !!m.tasty); }
  /** All of it goes back, once. */
  private back_(m: Meal, why: string) {
    const { u } = m; this.meals = this.meals.filter((q) => q !== m); if (u?.meal) { const n = u.meal; delete u.meal; this.h.touch(); if (m.id && this.h.purse(m.id) === u) this.h.pay(m.id, n, 0, 'Вратени пари'); else u.coins += n; } this.h.count('refund');
    if (m.id) { this.note(m.id, `${why}. Парите ти се вратени.`); this.tell(m.id); }
  }
  /** Here again; after a restart nobody remembers the order, but the purse does. */
  back(id: string) {
    const u = this.h.purse(id), m = u && this.meals.find((q) => q.u === u); if (u?.meal && !m) { const n = u.meal; delete u.meal; this.h.touch(); this.h.pay(id, n, 0, 'Вратени пари'); this.note(id, 'Нарачката не стигна. Парите ти се вратени.'); }
    this.tell(id); const c = this.meals.find((q) => q.asks === id); if (c) this.h.tell(id, { t: 'food', carry: { name: c.name, place: c.place, food: c.food, ms: Math.max(0, c.until - this.h.now()) } });
  }
  left(id: string) { this.called.delete(id); this.thirsty.delete(id); const m = this.meals.find((q) => q.id === id); if (m?.stage === 'door') { if (m.u) delete m.u.meal; this.h.touch(); this.drop(m); } else if (m) this.back_(m, 'Замина пред да стигне храната'); }
  private tell(id: string | undefined) {
    if (!id) return; const m = this.meals.find((q) => q.id === id), t = this.h.now(); this.h.tell(id, { t: 'food', on: m ? { food: m.food, stage: m.stage, place: m.place, ...(m.who && { who: m.who }), ...(m.real && { real: true as const }), ...(!(m.real && m.stage === 'way') && { ms: Math.max(0, m.until - t) }) } : null });
  }

  /* ---------- a real person at a table of Prolet ---------- */
  /** They have their drink already; whoever serves may still bring it to the table with a smile. */
  thirst(id: string, drink: number) { if (drink >= 0) this.thirsty.set(id, { drink, at: this.h.now() }); }
  guest(id: string): (Errand & { p: Player; drink: number }) | undefined {
    const { h } = this, t = h.now(), u = h.purse(id); for (const [who, o] of this.thirsty) {
      const p = h.mine(who); if (t - o.at > 30_000 || !p || p.table === null) { this.thirsty.delete(who); continue; } if (who === id || !u || h.purse(who) === u) continue; this.thirsty.delete(who);
      return { p, drink: o.drink, id: who, name: p.name, ok: () => true, took: () => {}, lost: () => {}, done: (by, g) => { if (g > 1 || h.mine(who)?.table !== p.table) return; h.served(who); this.note(who, `${h.mine(by)?.name ?? 'Келнерот'} ти го донесе пијалакот на маса. На здравје!`); } };
    } return undefined;
  }

  /* ---------- time ---------- */
  step() {
    const { h } = this, t = h.now(); if (t - this.stepped < 500) return; this.stepped = t;
    for (const m of [...this.meals]) {
      const p = m.id ? h.mine(m.id) : undefined; if (m.id && p && h.held(m.id)) { this.back_(m, 'Таму не доставуваат'); continue; }
      if (m.stage !== 'door' && t - m.at > CALLED.late) { if (m.id) this.back_(m, 'Чекаше предолго'); else this.drop(m); continue; }
      if (m.stage === 'door') { const q = p && this.at(p); if (q && Math.hypot(q.x - m.x, q.y - m.y) <= CALLED.take) this.eats(m); else if (t > m.until) { if (m.u) delete m.u.meal; h.touch(); this.drop(m); this.note(m.id, 'Храната чекаше предолго. Ја изеде Серџо.'); } continue; }
      if (t < m.until + (m.foot && m.stage === 'way' ? 30_000 : 0)) continue;
      if (m.stage === 'cook' || (m.stage === 'cooking' && m.real)) this.house(m); else if (m.stage === 'cooking') this.cooked(m); else if (m.stage === 'courier') { if (m.asks) { const who = m.asks; m.asks = undefined; this.toCourier(m, who); } else this.neighbour(m); } else if (!m.real) this.arrives(m);
    }
    // Alone in town the phone rings as well: residents call whoever cooks and delivers
    for (const id of h.cooks()) {
      if (!h.both(id) || this.meals.some((q) => !q.id)) continue; const was = this.called.get(id); if (was === undefined) { this.called.set(id, t - CALLED.every + 20_000); continue; } if (t - was < CALLED.every) continue; this.called.set(id, t);
      const [place, at] = this.pick(STOPS.filter(([, [x, y]]) => Math.hypot(x, y) > 45 && Math.hypot(x, y) < 200)); this.start({ n: ++this.n, name: this.pick(NAMES), food: Math.floor(h.dice() * FOODS.length) % FOODS.length, x: at[0] + OX, y: at[1] + OY, place: `кај ${place}`, at: t, stage: 'cook', until: 0 });
    }
  }
}
