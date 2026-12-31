/** Who dances in which circle, and what a round of it is worth. */
import { BAR, chainOf, CROWD, ENOUGH, JOINS, oroAt, oroPays, ROUND, ROUNDS } from '../shared/oro.js';
import { dayOf } from '../shared/tasks.js';
import type { Player, ServerMsg } from '../shared/protocol.js';

export interface Square { now(): number; /** everybody in town */ players(): Player[]; /** somebody whose browser is connected here */ mine(id: string): Player | undefined; /** has to let go: the police, a chair in the hands */ busy(id: string): boolean; changed(id: string): void; note(id: string, text: string): void; all(m: ServerMsg): void; near(p: Player, m: ServerMsg): void; pay(id: string, den: number, xp: number): void; /** is there a circle now? The one at weddings comes and goes */ open?(n: number): boolean }
const CALLS = 300_000;
export class Oros {
  private in = new Map<string, { since: number; hits: number; hitAt: number }>(); private called: number[] = []; private paid = new Map<string, { day: number; n: number }>();
  constructor(private h: Square) {}
  join(id: string) {
    const { h } = this, p = h.mine(id), n = p ? oroAt(p.x, p.y, JOINS + 0.6) : -1; if (!p || n < 0 || h.open?.(n) === false || p.oro || p.table !== null || p.car != null) return;
    if (p.leash || p.job || p.drink !== null || h.busy(id)) return h.note(id, 'За оро ти требаат двете раце');
    const others = chainOf(h.players(), n), t = h.now(); if (others.length >= CROWD) return h.note(id, 'Орото е полно. Почекај малку.');
    p.oro = [n, Math.max(t, (others.at(-1)?.oro![1] ?? 0) + 1)]; p.hand = 0; p.laptop = false; p.moving = false; this.in.set(id, { since: t, hits: 0, hitAt: -Infinity }); h.changed(id);
    if (!others.length && t - (this.called[n] ?? -Infinity) > CALLS) { this.called[n] = t; h.all({ t: 'oro', id, name: p.name, n }); }
  }
  off(id: string) { if (!this.in.delete(id)) return; const p = this.h.mine(id); if (p?.oro) { delete p.oro; this.h.changed(id); } }
  /** A jump on the first beat of a bar, says their browser: more than one in a bar cannot be. */
  beat(id: string) { const d = this.in.get(id), p = this.h.mine(id), t = this.h.now(); if (!d || !p?.oro || t - d.hitAt < BAR * 0.7) return; d.hitAt = t; d.hits++; this.h.near(p, { t: 'oro', id }); }
  step() {
    const t = this.h.now();
    for (const [id, d] of [...this.in]) {
      const p = this.h.mine(id); if (!p?.oro) { this.in.delete(id); continue; }
      const [x, y] = [p.x, p.y]; if (p.table !== null || p.car != null || p.leash || p.job || p.asleep || oroAt(x, y, JOINS + 3) !== p.oro[0] || this.h.open?.(p.oro[0]) === false || this.h.busy(id)) { this.off(id); continue; }
      if (t - d.since < ROUND * BAR) continue;
      const day = dayOf(t), had = this.paid.get(id), n = had?.day === day ? had.n : 0, earned = d.hits >= ENOUGH && n < ROUNDS; d.since = t; d.hits = 0;
      if (earned) { this.paid.set(id, { day, n: n + 1 }); const { den, xp } = oroPays(chainOf(this.h.players(), p.oro[0]).length); this.h.pay(id, den, xp); }
    }
    if (this.paid.size > 2000) this.paid.clear();
  }
}
