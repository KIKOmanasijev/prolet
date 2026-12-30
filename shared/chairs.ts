/**
 * Chairs can be carried from one table to another of the same place. Every loose chair has a number; at another table its seat number is
 * AWAY + that. Where it came from nobody can sit until it is back. The server decides, the pages only repeat what it tells them.
 */
import { blocked, onBench, type Dir, type Seat, type Table, type World } from './world.js';

export const AWAY = 1000, /** metres: to take one, to put it down at a table */ GRAB = 1.7, SET = 2.4, /** nobody carries one further from where it belongs */ FAR = 45;
/** What a body holds that carries one, next to the things from the bag. */
export const CHAIR = 20;
export interface Home { id: number; table: number; seat: number }
/** at a table, or in somebody's hands; as a message: [id, table, x, y, a] or [id, who] */
export type Moved = { table: number; x: number; y: number; a: number } | { by: string };
export type ChairStep = [number, number, number, number, number] | [number, string];

/** Benches, booths and the seats around them stay where they are. */
export const loose = (t: Table, seat: number) => !t.bench && t.turn === undefined && !!t.seats[seat] && !onBench(t, t.seats[seat].dir);
const dirOf = (a: number): Dir => { const s = Math.sin(a), c = Math.cos(a); return Math.abs(s) > Math.abs(c) ? (s > 0 ? 2 : 1) : c > 0 ? 0 : 3; };

export class Chairs {
  readonly homes: Home[] = [];
  readonly moved = new Map<number, Moved>();
  private ids = new Map<string, number>();
  constructor(private world: World) { for (const t of world.tables) t.seats.forEach((_, seat) => { if (loose(t, seat)) { this.ids.set(`${t.id}:${seat}`, this.homes.length); this.homes.push({ id: this.homes.length, table: t.id, seat }); } }); }

  idOf(table: number, seat: number) { return seat >= AWAY ? seat - AWAY : this.ids.get(`${table}:${seat}`); }
  /** A seat, if one can sit there right now. */
  seat(table: number, seat: number): Seat | undefined {
    if (seat >= AWAY) { const m = this.moved.get(seat - AWAY); return m && 'table' in m && m.table === table ? { x: m.x, y: m.y, dir: dirOf(m.a), a: m.a } : undefined; }
    const id = this.ids.get(`${table}:${seat}`); return id !== undefined && this.moved.has(id) ? undefined : this.world.tables[table]?.seats[seat];
  }
  /** All of them at a table: seat numbers and places. */
  at(table: number): [number, Seat][] {
    const out: [number, Seat][] = []; this.world.tables[table].seats.forEach((_, i) => { const s = this.seat(table, i); if (s) out.push([i, s]); });
    for (const [id, m] of this.moved) if ('table' in m && m.table === table) out.push([AWAY + id, this.seat(table, AWAY + id)!]); return out;
  }
  held(who: string) { for (const [id, m] of this.moved) if ('by' in m && m.by === who) return id; }
  /** Of the same kind and the same place: bar stools at high tables, chairs at low ones. */
  fits(id: number, table: number) { const h = this.homes[id], a = h && this.world.tables[h.table], b = this.world.tables[table]; return !!a && !!b && !b.bench && a.tall === b.tall && a.cafe === b.cafe; }

  /** Where one more chair has room at a table, the closest to somebody first; every chair keeps its own place free, also while it is away. */
  room(id: number, table: number, near: { x: number; y: number }): { x: number; y: number; a: number } | null {
    if (!this.fits(id, table)) return null; const t = this.world.tables[table], home = this.homes[id]; if (home.table === table) { const s = t.seats[home.seat]; return { x: s.x, y: s.y, a: [0, -Math.PI / 2, Math.PI / 2, Math.PI][s.dir] }; }
    const off = t.look === 'round' ? 0.5 : t.look === 'booth' ? 0.32 : 0.36; let best: { x: number; y: number; a: number } | null = null, least = Infinity;
    const others = this.world.tables.filter((q) => !q.bench && Math.abs(q.x - t.x) < 6 && Math.abs(q.y - t.y) < 6), taken = others.flatMap((q) => [...q.seats, ...this.at(q.id).map(([, s]) => s)]);
    const spot = (x: number, y: number, a: number) => {
      const d = Math.hypot(x - near.x, y - near.y), bx = x - Math.sin(a) * 0.45, by = y - Math.cos(a) * 0.45; if (d >= least) return;
      if (taken.some((s) => Math.hypot(s.x - x, s.y - y) < 0.62) || blocked(this.world, bx, by)) return;
      if (others.some((q) => q !== t && x > q.x - 0.25 && x < q.x + q.w + 0.25 && y > q.y - 0.25 && y < q.y + q.h + 0.25)) return;
      least = d; best = { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, a };
    };
    // Along the four sides. Two share a short one, each turned a little to the middle; a round table has room for one there
    const slots = (l: number) => (l > 1 ? Array.from({ length: Math.round((l - 0.6) / 0.35) + 1 }, (_, i) => [0.3 + i * 0.35, 0]) : t.look === 'round' ? [[0.5, 0]] : [[0.12, 0.3], [0.88, -0.3]]);
    for (const [k, turn] of slots(t.w)) { spot(t.x + k, t.y - off, turn); spot(t.x + k, t.y + t.h + off, Math.PI - turn); }
    for (const [k, turn] of slots(t.h)) { spot(t.x - off, t.y + k, Math.PI / 2 - turn); spot(t.x + t.w + off, t.y + k, -Math.PI / 2 + turn); }
    return best;
  }

  steps(): ChairStep[] { return [...this.moved].map(([id, m]) => ('by' in m ? [id, m.by] : [id, m.table, m.x, m.y, m.a])); }
  /** What the server said last is all there is. */
  read(list: ChairStep[]) { this.moved.clear(); for (const s of list) this.moved.set(s[0], s.length === 2 ? { by: s[1] } : { table: s[1], x: s[2], y: s[3], a: s[4] }); }
}
