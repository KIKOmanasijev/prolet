/** What is nobody's fault: a line that hangs, or somebody who stands in the way. Remembers half a minute for each person. */
const SILENT = 2500, MEMORY = 30_000, STILL = 0.3, CLOSE = 1.2, MOST = 30_000, START = 60_000;
const WAYS = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // as in Dir
interface Track { /** last heard from while moving */ at: number; moving: boolean; /** where they were a second ago */ x: number; y: number; since: number; /** when the line hung last, and when somebody drove into them */ gap: number; pushed: number; /** when this piece of work began */ piece: number; /** given back for this piece */ given: number }

export class Fair {
  private all = new Map<string, Track>(); private spare = new Set<string>(); /** when the first one came after a start */ private began?: number;
  constructor(private now: () => number) {}
  private of(id: string) { let k = this.all.get(id); if (!k) this.all.set(id, (k = { at: this.now(), moving: false, x: NaN, y: NaN, since: this.now(), gap: -Infinity, pushed: -Infinity, piece: this.now(), given: 0 })); return k; }
  /** A new piece of work: what was before does not count. */
  begin(id: string) { const k = this.of(id); k.piece = this.now(); k.given = 0; }
  /** They are back after the town itself had to start again: one piece is forgiven. */
  back(id: string, again: boolean) { this.began ??= this.now(); if (again && this.now() - this.began < START) this.spare.add(id); }
  /** ms since the line hung, and since somebody else drove into them. */
  gap(id: string) { return this.now() - (this.all.get(id)?.gap ?? -Infinity); }
  pushed(id: string) { return this.now() - (this.all.get(id)?.pushed ?? -Infinity); }
  shoved(id: string) { this.of(id).pushed = this.now(); }
  /** The line is down. */
  lost(id: string) { this.of(id).gap = this.now(); }
  /** Whoever moves says so all the time, and says when they stop. Silence in between is the line. Somebody who only stands still is not excused. */
  heard(id: string, moving: boolean) { const k = this.of(id), t = this.now(); if (k.moving && t - k.at > SILENT) k.gap = t; k.at = t; k.moving = moving; }
  /** On foot: gives the ms to give back, when somebody stands in the way. */
  step(p: { id: string; x: number; y: number; dir: number; moving: boolean }, others: { x: number; y: number }[]) {
    this.heard(p.id, p.moving); const k = this.of(p.id), t = this.now();
    if (!p.moving || !(Math.hypot(p.x - k.x, p.y - k.y) < STILL)) { k.x = p.x; k.y = p.y; k.since = t; return 0; }
    if (t - k.since < 1000) return 0;
    const [dx, dy] = WAYS[p.dir] ?? WAYS[0], ms = Math.min(1500, t - k.since, MOST - k.given); k.since = t;
    if (ms <= 0 || !others.some((o) => { const x = o.x - p.x, y = o.y - p.y, d = Math.hypot(x, y); return d < CLOSE && x * dx + y * dy > d * 0.3; })) return 0;
    k.given += ms; return ms;
  }
  /** Set from outside: these minutes belong to everybody, see calendar.ts. */ calm?: () => boolean;
  /** Did something happen that excuses a bad result? A spare one is used up by asking. */
  excused(id: string) { if (this.calm?.()) return true; const k = this.of(id); return (k.gap >= k.piece && this.now() - k.gap < MEMORY) || this.spare.delete(id); }
  forget(id: string) { this.all.delete(id); this.spare.delete(id); }
}
