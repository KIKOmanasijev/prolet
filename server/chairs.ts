/** Who carries which chair, and when chairs go back by themselves. */
import { AWAY, Chairs, FAR, GRAB, SET, type ChairStep } from '../shared/chairs.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import type { World } from '../shared/world.js';

/** ms: an empty chair at a strange table is put back after this long. */
export const FORGOTTEN = 8 * 60_000;
interface Host { world: World; now: () => number; find: (id: string) => Player | undefined; used: (table: number, seat: number) => boolean; note: (id: string, text: string) => void; all: (m: ServerMsg) => void; share: (c: ChairStep[]) => void }

export class ChairKeeper extends Chairs {
  private since = new Map<number, number>();
  constructor(private h: Host) { super(h.world); }
  private tell(own = true) { const c = this.steps(); this.h.all({ t: 'chairs', c }); if (own) this.h.share(c); }

  take(p: Player, id: unknown) {
    if (typeof id !== 'number' || !this.homes[id] || p.table !== null || p.car != null || this.held(p.id) !== undefined) return false;
    const m = this.moved.get(id), h = this.homes[id], table = m && 'table' in m ? m.table : h.table, seat = m ? AWAY + id : h.seat, s = this.seat(table, seat);
    if (!s || Math.hypot(s.x - p.x, s.y - p.y) > GRAB + 0.6) return false;
    if (this.h.used(table, seat)) { this.h.note(p.id, 'Тука седи некој.'); return false; }
    if (p.job || p.leash || p.drink !== null) { this.h.note(p.id, 'Рацете ти се полни.'); return false; }
    this.moved.set(id, { by: p.id }); this.since.delete(id); p.hand = 0; this.tell(); return true;
  }
  /** At this table, or back where it belongs. */
  put(p: Player, table: unknown) {
    const id = this.held(p.id); if (id === undefined) return;
    if (table === undefined) return this.home(id);
    const t = typeof table === 'number' ? this.world_.tables[table] : undefined; if (!t || Math.hypot(Math.max(t.x - p.x, 0, p.x - t.x - t.w), Math.max(t.y - p.y, 0, p.y - t.y - t.h)) > SET + 0.6) return;
    const at = this.room(id, t.id, p); if (!at) return this.h.note(p.id, this.fits(id, t.id) ? 'Нема место за уште еден стол.' : 'Овој стол не оди на таа маса.');
    if (this.homes[id].table === t.id) return this.home(id);
    this.moved.set(id, { table: t.id, ...at }); this.since.set(id, this.h.now()); this.tell();
  }
  private get world_() { return this.h.world; }
  home(id: number) { this.since.delete(id); if (this.moved.delete(id)) this.tell(); }
  /** For whoever sat on it before a restart. */
  back(table: number, seat: number, x: number, y: number) {
    const id = seat - AWAY; if (this.seat(table, seat)) return true; if (!Number.isInteger(id) || !this.homes[id] || this.moved.has(id) || !this.world_.tables[table] || this.homes[id].table === table || !Number.isFinite(x) || !Number.isFinite(y)) return false;
    const h = this.homes[id], at = this.h.used(h.table, h.seat) ? null : this.room(id, table, { x, y }); if (!at || Math.hypot(at.x - x, at.y - y) > 0.8) return false;
    this.moved.set(id, { table, ...at }); this.since.set(id, this.h.now()); this.tell(); return true;
  }
  /** Another instance changed something. */
  heard(c: ChairStep[]) { this.read(c); this.tell(false); }
  tick() {
    let any = false;
    for (const [id, m] of [...this.moved]) {
      if ('by' in m) { const p = this.h.find(m.by), t = this.world_.tables[this.homes[id].table]; if (p && !p.asleep && p.table === null && p.car == null && Math.hypot(p.x - t.x, p.y - t.y) < FAR) continue; }
      else if (this.h.used(m.table, AWAY + id)) { this.since.set(id, this.h.now()); continue; }
      else if (this.h.now() - (this.since.get(id) ?? 0) < FORGOTTEN) continue;
      this.moved.delete(id); this.since.delete(id); any = true;
    }
    if (any) this.tell();
  }
}
