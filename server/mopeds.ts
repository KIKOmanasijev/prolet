/** The mopeds in front of Prolet: only for couriers from the second rank on, and back in their place by themselves. */
import type { Car } from '../shared/cars.js';
import { COURIER, STANDS } from '../shared/moped.js';
import { CHASER } from '../shared/traffic.js';

interface Rider { id: string; carSeat?: number | null }
export interface MopedHost {
  now(): number; car(n: number): Car; /** everybody on it */ riders(car: number): Rider[]; /** do they carry orders now? */ works(id: string): boolean; rank(id: string): number;
  /** is this spot free of walls, cars and people? */ room(c: Car, s: { x: number; y: number; a: number }): boolean; put(c: Car, s: { x: number; y: number; a: number }): void; off(id: string): void; note(id: string, text: string): void;
}
/** One that is away: who took it, since when the work is over, and since when nobody rides it. */
interface Out { id: string; over?: number; alone?: number }

export class Mopeds {
  private out = new Map<number, Out>();
  constructor(private h: MopedHost) {}
  /** Why somebody may not take one, or nothing. */
  refuses(id: string): string | undefined {
    if (this.h.rank(id) < COURIER.rank) return `Мопедите се за курири од ${COURIER.rank}. звање. До тогаш: лесна нога!`;
    if (!this.h.works(id)) return 'Мопедите се само за достава. Прво земи нарачка од шанкот.';
  }
  took(car: number, id: string) { this.out.set(car, { id }); }
  /** Every second or so. */
  tick() {
    const { h } = this, t = h.now();
    STANDS.forEach((home, i) => {
      const n = CHASER + 1 + i, c = h.car(n), on = h.riders(n), k = this.out.get(n) ?? { id: '' }, driver = on.find((q) => q.carSeat === 0);
      if (!on.length && Math.hypot(c.x - home.x, c.y - home.y) < 0.3) { this.out.delete(n); return; }
      this.out.set(n, k);
      if (driver) {
        k.alone = undefined; k.id = driver.id; if (!this.refuses(driver.id)) { k.over = undefined; return; }
        if (k.over === undefined) { k.over = t; h.note(driver.id, 'Доставата заврши. Застани, а мопедот сам ќе се врати пред Пролет.'); return; }
        if (t - k.over < (Math.abs(c.v) < 1 ? 3000 : COURIER.stop)) return;
      } else { k.alone ??= t; if (t - k.alone < (k.id && h.works(k.id) ? COURIER.left : 6000)) return; }
      for (const q of on) h.off(q.id);
      if (h.room(c, home)) { h.put(c, home); this.out.delete(n); }
    });
  }
}
