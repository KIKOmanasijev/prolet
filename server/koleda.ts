/** The fires of Коледе, who carries wood to them, and who sang at which door tonight. */
import { WOOD as ARMS, type ItemId } from '../shared/bag.js';
import { AGAIN, doorAt, evening, eveningOf, fireAt, FIRES, FULL, gifts, HOLDS, left, PIECE, season, SONG, TOGETHER, tonight, WARM, woodAt, type News } from '../shared/koleda.js';
import type { Player } from '../shared/protocol.js';

export interface Hearth {
  now(): number; here(): Player[]; mine(id: string): Player | undefined; /** has something else in the hands */ busy(id: string): boolean; /** the same for one person however often they come back */ who(id: string): object | undefined;
  changed(id: string): void; note(id: string, text: string): void; tell(id: string, m: News): void; all(m: News): void; near(p: Player, m: News): void;
  pay(id: string, den: number, xp: number, what: string): void; give(id: string, item: ItemId): boolean; warm(id: string): void;
}
interface Fire { logs: number; at: number; total: number }
export class Koleda {
  dirty = false; private fires: Fire[] = FIRES.map(() => ({ logs: 8, at: 0, total: 0 })); private gone = new Map<number, number>(); private arms = new Map<string, number>();
  private songs = new Map<string, { door: number; at: number }>(); private sung = new WeakMap<object, { day: number; doors: Set<number> }>(); private warmed = 0;
  constructor(private h: Hearth) {}
  /** After a restart. */
  load(v: unknown) { if (Array.isArray(v)) FIRES.forEach((_, i) => { const [logs, at, total] = Array.isArray(v[i]) ? v[i] : []; if ([logs, at, total].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0)) this.fires[i] = { logs: Math.min(FULL, logs), at, total: Math.round(total) }; }); }
  save() { this.dirty = false; return this.fires.map((f) => [f.logs, f.at, f.total]); }
  private burns(f: Fire) { return left(f.logs, this.h.now() - f.at); }
  private news(): News { return { fires: this.fires.map((f) => [Math.round(this.burns(f) * 10) / 10, f.total]), gone: [...this.gone.keys()] }; }
  private doors(id: string) { const k = this.h.who(id), day = eveningOf(this.h.now()); if (!k) return new Set<number>(); let s = this.sung.get(k); if (s?.day !== day) this.sung.set(k, (s = { day, doors: new Set() })); return s.doors; }
  back(id: string) { if (season(this.h.now())) this.h.tell(id, { ...this.news(), mine: this.arms.get(id) ?? 0, done: [...this.doors(id)] }); }
  message(id: string, m: { do?: unknown; hits?: unknown }) {
    const { h } = this, p = h.mine(id), t = h.now(); if (!p || !season(t) || p.asleep || p.table !== null || p.car != null) return;
    if (m.do === 'take') {
      const i = woodAt(p.x, p.y, (n) => this.gone.has(n), 2.2), n = this.arms.get(id) ?? 0; if (i < 0 || n >= HOLDS) return;
      if (!n && (p.leash || p.job || p.drink !== null || p.oro || p.train || p.team || h.busy(id))) return h.note(id, 'За дрва ти требаат слободни раце');
      this.gone.set(i, t + AGAIN); this.arms.set(id, n + 1); if (p.hand !== ARMS) { p.hand = ARMS; h.changed(id); } h.tell(id, { mine: n + 1 }); return h.all({ gone: [...this.gone.keys()] });
    }
    if (m.do === 'feed') {
      const i = fireAt(p.x, p.y, 3.8), n = this.arms.get(id) ?? 0; if (i < 0 || !n || p.hand !== ARMS) return;
      const f = this.fires[i]; f.logs = Math.min(FULL, this.burns(f) + n); f.at = t; f.total += n; this.dirty = true; this.drop(id); h.all(this.news()); return h.pay(id, PIECE.den * n, PIECE.xp * n, 'Дрва за огнот');
    }
    if (m.do === 'sing') {
      const d = doorAt(p.x, p.y, 2.2); if (d < 0 || !evening(t)) return; if (this.doors(id).has(d)) return h.note(id, 'Тука веќе пееше вечерва');
      this.songs.set(id, { door: d, at: t }); return h.near(p, { sings: [id, d] });
    }
    if (m.do === 'sung') {
      const s = this.songs.get(id), hits = Number.isInteger(m.hits) ? Math.max(0, Math.min(6, m.hits as number)) : 0; this.songs.delete(id); if (!s || t - s.at < SONG - 900 || t - s.at > SONG + 6000 || doorAt(p.x, p.y, 2.6) !== s.door) return;
      const doors = this.doors(id); if (doors.has(s.door)) return; if (hits < 2) return h.note(id, 'Никој не отвори. Пробај пак, погласно!');
      doors.add(s.door); const [x, y] = [p.x, p.y], others = h.here().filter((q) => q.id !== id && !q.asleep && Math.hypot(q.x - x, q.y - y) < TOGETHER && this.lately(q.id, s.door)).length; this.done.set(id, { door: s.door, at: t });
      const g = gifts(hits, others, tonight(t), s.door), got = g.item && h.give(id, g.item); h.tell(id, { done: [...doors] }); h.near(p, { open: [id, s.door] }); h.pay(id, g.den, g.xp, others ? `Коледе, ${others + 1} гласа` : 'Коледе');
      if (got) h.note(id, g.item === 'ginger' ? 'Доби медењак. Во ранецот е' : 'Доби печени костени. Во ранецот се');
    }
  }
  /** Who sang there a moment ago, or still does. */
  private done = new Map<string, { door: number; at: number }>();
  private lately(id: string, door: number) { return this.songs.get(id)?.door === door || (this.done.get(id)?.door === door && this.h.now() - this.done.get(id)!.at < 8000); }
  private drop(id: string) { this.arms.delete(id); const p = this.h.mine(id); if (p?.hand === ARMS) { p.hand = 0; this.h.changed(id); } this.h.tell(id, { mine: 0 }); }
  step() {
    const t = this.h.now(); let grown = false; for (const [i, at] of this.gone) if (t >= at) { this.gone.delete(i); grown = true; } if (grown) this.h.all({ gone: [...this.gone.keys()] });
    // Whoever sat down, got into a car, took something else or left has let go of it
    for (const id of this.arms.keys()) { const p = this.h.mine(id); if (p && p.hand === ARMS && p.table === null && p.car == null && !p.asleep && season(t)) continue; this.drop(id); }
    if (t - this.warmed < 10_000) return; this.warmed = t; if (!season(t)) return;
    for (const p of this.h.here()) if (!p.asleep && p.car == null && fireAt(p.x, p.y, WARM) >= 0) this.h.warm(p.id);
  }
}
