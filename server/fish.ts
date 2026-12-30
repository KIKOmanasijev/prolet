/** Whoever stands at the river with a rod. The server decides when it bites, and whether the pull came in time. */
import { ROD } from '../shared/bag.js';
import { BITES_AFTER, caught, FISH_REACH, FISHING, PULL } from '../shared/fish.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';

export interface River { now(): number; dice(): number; player(id: string): Player | undefined; tell(id: string, m: ServerMsg): void; changed(id: string): void; got(id: string, f: { what: number; kg: number; den: number }): void }
export class Fishing {
  private casts = new Map<string, { x: number; y: number; bites: number; bit?: boolean }>();
  constructor(private h: River) {}
  cast(p: Player) {
    if (this.casts.has(p.id) || p.table !== null || p.car != null || p.leash || !FISHING.some(({ at: [x, y] }) => Math.hypot(x + OX - p.x, y + OY - p.y) < FISH_REACH + 0.6)) return;
    const [a, b] = BITES_AFTER; this.casts.set(p.id, { x: p.x, y: p.y, bites: this.h.now() + a + this.h.dice() * (b - a) });
    p.hand = ROD; p.moving = false; this.h.changed(p.id); this.h.tell(p.id, { t: 'fish', is: 'cast' });
  }
  pull(id: string) {
    const c = this.casts.get(id), t = this.h.now(); if (!c) return;
    if (t < c.bites) return this.end(id, 'early'); if (t > c.bites + PULL + 400) return this.end(id, 'late'); // and a little for the way here
    this.end(id); this.h.got(id, caught(this.h.dice(), this.h.dice()));
  }
  private end(id: string, is?: 'early' | 'late' | 'off') {
    this.casts.delete(id); const p = this.h.player(id); if (p?.hand === ROD) { p.hand = 0; this.h.changed(id); }
    if (is) this.h.tell(id, { t: 'fish', is });
  }
  step() {
    const t = this.h.now();
    for (const [id, c] of [...this.casts]) {
      const p = this.h.player(id); if (!p || p.hand !== ROD || p.table !== null || p.car != null || Math.hypot(p.x - c.x, p.y - c.y) > 0.7) this.end(id, 'off');
      else if (!c.bit && t >= c.bites) { c.bit = true; this.h.tell(id, { t: 'fish', is: 'bite' }); } else if (t > c.bites + PULL + 400) this.end(id, 'late');
    }
  }
}
