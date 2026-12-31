/**
 * Phones end a page that takes too much memory, and Safari opens it again by itself: then it ends again, and so on. The page cannot notice
 * its own end, but the next one can: the note of the last one says it was still playing. Each fall starts the game a step lighter, and the
 * last step is the map, which every phone can show.
 */
import type { Level } from './three/quality.js';

export interface Note { /** version of the game: a new one starts anew */ v: string; /** the 3D view was on the screen */ open: boolean; /** when this visit began, and the last sign of life */ from: number; at: number; /** how often in a row it fell */ n: number }
const KEY = 'prolet-fall', FRESH = 5 * 60_000, WELL = 4 * 60_000, REST = 24 * 3600_000;
export const BEAT = 4000, MOST = 3;
/** How often it fell by now, seen from the start of a new page. */
export function falls(last: Note | null, v: string, now: number): number {
  if (!last || last.v !== v || now - last.at > REST || !(now >= last.at)) return 0;
  const before = last.at - last.from > WELL ? 0 : last.n; // a long good visit makes up for it
  return last.open && now - last.at < FRESH ? before + 1 : before;
}
/** The best level this phone may still try, or 'map'. */
export const limit = (n: number): Level | 'map' => (n <= 0 ? 'high' : n === 1 ? 'middle' : n < MOST ? 'light' : 'map');
const RANK: Level[] = ['light', 'middle', 'high'];
export const lower = (a: Level, b: Level): Level => (RANK.indexOf(a) < RANK.indexOf(b) ? a : b);

function read(): Note | null { try { const n = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Note | null; return n && typeof n.v === 'string' && [n.from, n.at, n.n].every(Number.isFinite) ? n : null; } catch { return null; } }
function write(n: Note) { try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* storage blocked */ } }

/** Keeps the note while the 3D view is there. */
export class Falls {
  readonly n: number; private note: Note; private on = false;
  constructor(v: string, now = Date.now()) { this.n = falls(read(), v, now); this.note = { v, open: false, from: now, at: now, n: this.n }; write(this.note); }
  /** The heavy part begins. From now on an end without a goodbye is a fall. */
  start() {
    if (this.on) return; this.on = true; this.note.from = Date.now(); this.tell();
    setInterval(() => this.tell(), BEAT); for (const e of ['pagehide', 'freeze']) window.addEventListener(e, () => { this.on = false; this.tell(); });
    window.addEventListener('pageshow', () => { this.on = true; this.tell(); }); document.addEventListener('visibilitychange', () => this.tell());
  }
  /** Phones also end pages that nobody looks at: that is no fall. */
  private tell() { this.note.open = this.on && !document.hidden; this.note.at = Date.now(); write(this.note); }
  /** The graphics card was taken away while somebody was looking: as good as a fall. */
  count() { this.note.n++; this.note.from = Date.now(); this.on = false; this.tell(); }
}
