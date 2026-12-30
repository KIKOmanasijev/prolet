/** Who holds a sparkler on the square, and what everybody there gets when the countdown reaches zero. */
import { SPARKLER } from '../shared/bag.js';
import { BURN, festive, greeted, nextShow, onSquare, type Show } from '../shared/newyear.js';
import type { Player } from '../shared/protocol.js';

export interface Crowd { now(): number; /** everybody whose browser is connected here */ here(): Player[]; /** has something else in the hands */ busy(id: string): boolean; changed(id: string): void; note(id: string, text: string): void; pay(id: string, den: number, xp: number, what: string): void }
export class NewYear {
  private lit = new Map<string, number>(); private next: Show | null | undefined;
  constructor(private h: Crowd) {}
  light(p: Player) {
    const { h } = this, t = h.now(); if (!festive(t) || !onSquare(p.x, p.y, 26) || p.hand === SPARKLER || p.table !== null || p.car != null) return;
    if (p.leash || p.job || p.drink !== null || p.oro || p.train || h.busy(p.id)) return h.note(p.id, 'За прскалка ти треба слободна рака');
    p.hand = SPARKLER; this.lit.set(p.id, t + BURN); h.changed(p.id);
  }
  step() {
    const t = this.h.now(); this.next ??= nextShow(t); if (!this.lit.size && !(this.next && t >= this.next.at)) return;
    const here = this.h.here();
    if (this.next && t >= this.next.at) {
      const s = this.next; this.next = undefined; // whoever sleeps, or a town that was empty just now, gets nothing
      if (t - s.at < 5000) for (const p of here) if (!p.asleep && onSquare(p.x, p.y, 26)) { const { den, xp } = greeted(s, p.hand === SPARKLER); this.h.pay(p.id, den, xp, s.year ? 'Среќна Нова година' : 'Огномет'); }
    }
    for (const [id, until] of this.lit) { const p = here.find((q) => q.id === id); if (p?.hand === SPARKLER && t < until && p.table === null && p.car == null) continue; this.lit.delete(id); if (p?.hand === SPARKLER) { p.hand = 0; this.h.changed(id); } }
  }
}
