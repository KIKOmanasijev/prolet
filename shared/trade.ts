/** What the barber, the mechanic and the shop assistant have in common: where they work, how long a customer waits, and what goes over the wire. The little games are in barber.ts, mechanic.ts and seller.ts. */
import type { CareerId, Grade } from './careers.js';
import type { BarberTask, Hair } from './barber.js';
import { fromField, PADDY, type FieldTask } from './field.js';
import type { MechanicTask } from './mechanic.js';
import type { SellerTask } from './seller.js';
import { OX, OY } from './size.js';

export type Craft = 'barber' | 'mechanic' | 'seller' | 'field';
/** Behind a counter; and with the rice field, which works the same way. */
export const CRAFTS: Craft[] = ['barber', 'mechanic', 'seller'], COUNTERS: Craft[] = [...CRAFTS, 'field'];
export interface Shop { career: CareerId; name: string; /** what E says */ label: string; /** where one stands to work, in world metres; how close to begin; how far away one has left */ x: number; y: number; near: number; leaves: number; /** ms until a customer grows impatient; after twice as long they are gone */ patience: number; /** ms a piece usually takes */ takes: number; /** who runs it: name, look, where they stand */ boss: { name: string; look: [number, number, number, number, number, number, number, number]; x: number; y: number; dir: 0 | 1 | 2 | 3 } }
const at = (x: number, y: number) => ({ x: x + OX, y: y + OY });
/** The wall behind the barber's chair: its middle, and which way it looks. */
export const WALL = { ...at(28.9, 20), nx: 0, ny: -1 };
const front = (out: number, along: number) => ({ x: WALL.x + WALL.nx * out - WALL.ny * along, y: WALL.y + WALL.ny * out + WALL.nx * along });
export const CHAIR = front(1.15, 0);
export const SHOPS: Record<Craft, Shop> = {
  barber: { career: 'barber', name: 'Берберница', label: 'Берберница', ...front(1.9, -0.9), near: 1.7, leaves: 4.5, patience: 50_000, takes: 18_000, boss: { name: 'Мајстор Ванчо', look: [1, 0, 5, 6, 1, 1, 1, 0], ...front(0.75, 1.5), dir: 1 } },
  mechanic: { career: 'mechanic', name: 'Сервис', label: 'Работи во сервисот', ...at(-61.5, 180.9), near: 1.8, leaves: 5, patience: 60_000, takes: 20_000, boss: { name: 'Мајстор Трајче', look: [2, 4, 0, 5, 0, 1, 0, 0], ...at(-65, 181.8), dir: 2 } },
  seller: { career: 'setek', name: 'Сетек', label: 'Работи во Сетек', ...at(-52.6, 33.4), near: 1.4, leaves: 4, patience: 45_000, takes: 14_000, boss: { name: 'Лепа', look: [0, 1, 1, 1, 0, 0, 0, 1], ...at(-53, 32), dir: 2 } },
  /** begins and ends at its edge, see inShop */ field: { career: 'rice', name: 'Оризово поле', label: 'Работи на оризовото поле', ...at((PADDY.x0 + PADDY.x1) / 2, (PADDY.y0 + PADDY.y1) / 2), near: 0.9, leaves: 5, patience: 60_000, takes: 14_000, boss: { name: 'Дедо Трпе', look: [2, 4, 0, 2, 5, 1, 0, 0], ...at(-16.4, 259.4), dir: 3 } },
};
export const inShop = (c: Craft, p: { x: number; y: number }, r = SHOPS[c].near) => (c === 'field' ? fromField(p.x, p.y) : Math.hypot(p.x - SHOPS[c].x, p.y - SHOPS[c].y)) <= r;
/** Several parts of one piece of work: the middle counts; one that failed makes it poor at best, two are a failure. */
export function together(l: Grade[]): Grade {
  const lost = l.filter((g) => g === 3).length, mid = Math.round(l.reduce<number>((s, g) => s + g, 0) / Math.max(1, l.length)); return lost > 1 || (lost && l.length === 1) ? 3 : lost ? 2 : (mid as Grade);
}
/** Nothing went wrong: great; then one grade for each slip. */
export const slipped = (n: number) => Math.min(3, Math.max(0, n)) as Grade;
/** The longer it took, the worse. */
export const lateness = (ms: number, patience: number) => (ms > patience ? 1 : 0);

/* ---------- what goes over the wire ---------- */
/** For everybody behind a counter: begin; enough for today; an answer, to know how slow the line is. Barber: hold the clipper (`i`: where), let go after `s` seconds, dye, look at the wish again, done. Mechanic: a nut, a blow after `s` seconds, a part, fill and stop, wipe (`o`), done. Seller: this one (`i`), the change (`o`). Field: plant (hit), hold the gate (down, up), pull (part), reap (wipe, done).
 *  Customers: this hair please (`o`), I changed my mind, my old hair back, mend my car. `n`: which customer that is for */
export type TradeAsk = { t: 'trade'; c: Craft; do: 'take' | 'leave' | 'here' | 'down' | 'up' | 'dye' | 'peek' | 'done' | 'nut' | 'hit' | 'part' | 'wipe' | 'give' | 'change' | 'want' | 'no' | 'old' | 'ask'; n?: number; i?: number; s?: number; o?: number[] };
export interface TaskOf { barber: BarberTask; mechanic: MechanicTask; seller: SellerTask; field: FieldTask }
/** `left`: ms until they grow impatient, below 0 when they are; `real`: a player */
export type Duty = { [C in Craft]: { t: 'trade'; c: C; n: number; rank: number; who?: string; real?: true; left?: number; task?: TaskOf[C]; /** ms until the next customer, of how many */ wait?: number; of?: number; back?: true } }[Craft];
export type TradeTold = Duty
  | { t: 'trade'; c: Craft; n: -1 }
  /** I am the customer of this one; null: not any more */
  | { t: 'trade'; served: { c: Craft; by: string } | null }
  /** my hair now, when it changed, and for how many ms I may have the old one back */
  | { t: 'trade'; hair?: Hair; old: number };
