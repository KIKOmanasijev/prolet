/** Who trains on which machine in Premium Gym: one at a time, and what it does to them. */
import { MACHINES, machineAt, SWEAT } from '../shared/gym.js';
import type { Needs } from '../shared/needs.js';
import type { Player } from '../shared/protocol.js';

export interface Hall { now(): number; /** everybody in town */ players(): Player[]; /** somebody whose browser is connected here */ mine(id: string): Player | undefined; /** has something in the hands for a job */ busy(id: string): boolean; changed(id: string): void; note(id: string, text: string): void; feels(id: string, by: Needs): void }
const TAKEN = 'Справава е зафатена. Пробај друга.';
export class Gym {
  /** since when, for the next minute of sweat */ private in = new Map<string, number>();
  constructor(private h: Hall) {}
  join(id: string, n: unknown) {
    const { h } = this, p = h.mine(id); if (!p || typeof n !== 'number' || !Number.isInteger(n) || !MACHINES[n] || p.train || p.oro || p.table !== null || p.car != null || machineAt(p.x, p.y, (i) => i === n, 0.6) < 0) return;
    if (p.leash || p.job || p.drink !== null || h.busy(id)) return h.note(id, 'За вежбање ти требаат двете раце');
    if (h.players().some((q) => q.id !== id && q.train?.[0] === n)) return h.note(id, TAKEN);
    p.train = [n, h.now()]; p.hand = 0; p.laptop = false; p.moving = false; this.in.set(id, h.now()); h.changed(id);
  }
  off(id: string) { if (!this.in.delete(id)) return; const p = this.h.mine(id); if (p?.train) { delete p.train; this.h.changed(id); } }
  step() {
    const { h } = this, t = h.now();
    for (const [id, since] of [...this.in]) {
      const p = h.mine(id); if (!p?.train) { this.in.delete(id); continue; } const [n, at] = p.train;
      if (p.table !== null || p.car != null || p.leash || p.job || p.asleep || machineAt(p.x, p.y, (i) => i === n, 1.2) < 0 || h.busy(id)) { this.off(id); continue; }
      // Two who took it on different servers in the same moment: the earlier one stays
      if (h.players().some((q) => q.id !== id && q.train?.[0] === n && (q.train[1] < at || (q.train[1] === at && q.id < id)))) { this.off(id); h.note(id, TAKEN); continue; }
      if (t - since >= 60_000) { this.in.set(id, t); h.feels(id, SWEAT); }
    }
  }
}
