/** Remembers the dents and the petrol of every car, as long as the server runs. Only cars that differ from how they stood there first are in here. */
import { burns, dentOf, fixCosts, fresh, fuelCosts, sideOf, step, type Wear, type WearStep } from '../shared/wreck.js';

/** ms: somebody comes for a car that nobody drives and mends it. */
export const MENDED = 10 * 60_000;
export class Wrecks {
  private all = new Map<number, Wear & { at: number }>(); private news = new Set<number>(); private told = new Map<number, string>();
  constructor(private now: () => number) {}
  of(id: number): Wear { return this.all.get(id) ?? fresh(id); }
  private open(id: number) { let w = this.all.get(id); if (!w) this.all.set(id, (w = { ...fresh(id), at: 0 })); w.at = this.now(); this.news.add(id); return w; }
  /** v: how hard; vx, vy: where the blow pushes this car, which points to a. */
  hit(id: number, v: number, vx: number, vy: number, a: number) { const n = dentOf(v); if (!n) return; const w = this.open(id), k = sideOf(vx, vy, a); w.d[k] = Math.min(1, w.d[k] + n * (1 - w.d[k] * 0.35)); }
  /** It drove so far, this fast. Gives true when the last drop is gone just now. */
  drove(id: number, metres: number, v: number) { const w = this.open(id), had = w.fuel > 0; w.fuel = Math.max(0, w.fuel - burns(metres, v)); return had && w.fuel === 0; }
  /** Petrol or a mechanic, for as much as somebody can pay. Gives what it costs, 0 when there is nothing to do. */
  serve(id: number, what: 'fuel' | 'fix', coins: number) {
    const w = this.of(id), all = what === 'fuel' ? fuelCosts(w) : fixCosts(w), den = Math.min(all, coins); if (den <= 0) return 0;
    const o = this.open(id), k = den / all; if (what === 'fuel') o.fuel = Math.min(1, o.fuel + (1 - o.fuel) * k); else o.d = o.d.map((v) => (k === 1 ? 0 : v * (1 - k))) as Wear['d'];
    return den;
  }
  /** All dents are out; the tank stays as it is. */
  mends(id: number) { if (this.all.has(id)) this.open(id).d = [0, 0, 0, 0]; }
  /** A different car took this one's place. */
  renew(id: number) { if (this.all.delete(id)) this.news.add(id); }
  /** Cars that nobody needed for a while are as good as before. */
  mend(busy: (id: number) => boolean) { const t = this.now(); for (const [id, w] of this.all) { if (busy(id)) w.at = t; else if (t - w.at > MENDED) { this.all.delete(id); this.news.add(id); } } }
  /** What changed since the last time, as browsers see it. */
  changes(): WearStep[] { const out: WearStep[] = []; for (const id of this.news) { const s = step(id, this.of(id)), k = s.join(); if (this.told.get(id) !== k) { this.told.set(id, k); out.push(s); } } this.news.clear(); return out; }
  list(): WearStep[] { return [...this.all].map(([id, w]) => step(id, w)); }
}
