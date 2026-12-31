/**
 * Tables about every square metre of the map, small enough for a phone. What is only yes or no takes a bit instead of a byte, and what has
 * to be worked out is worked out where somebody is, one square of the map at a time: a bigger map then costs nothing more.
 */
import { H, W } from './size.js';

/** Yes or no for every square metre. */
export class Bits {
  private words: Uint32Array; readonly length: number;
  constructor(from: ArrayLike<number>) { this.length = from.length; this.words = new Uint32Array(Math.ceil(from.length / 32)); for (let i = 0; i < from.length; i++) if (from[i]) this.words[i >>> 5] |= 1 << (i & 31); }
  get(i: number) { return (this.words[i >>> 5] >>> (i & 31)) & 1; }
  set(i: number) { this.words[i >>> 5] |= 1 << (i & 31); }
  static empty(n: number) { return new Bits({ length: n }); }
}
export type Flags = Uint8Array | Bits;
/** Is it set here? For both kinds of tables. */
export const flag = (g: Flags, i: number) => (g instanceof Bits ? g.get(i) : g[i]);

const SIDE = 64, WIDE = Math.ceil(W / SIDE);
/** Worked out where it is asked for. fill: gets the first and the last column and row of a square, and a place for the answers, row by row. */
export class Sectors {
  private made = new Map<number, Uint8Array>();
  constructor(private fill: (x0: number, y0: number, x1: number, y1: number, out: Uint8Array) => void) {}
  /** The square this spot is in, and where in it. */
  at(x: number, y: number) {
    const i = x >> 6, j = y >> 6, k = j * WIDE + i; let s = this.made.get(k);
    if (!s) { s = new Uint8Array(SIDE * SIDE); this.fill(i * SIDE, j * SIDE, Math.min(W, (i + 1) * SIDE), Math.min(H, (j + 1) * SIDE), s); this.made.set(k, s); }
    return s;
  }
  get size() { return this.made.size; }
}
/** Where a spot lies in its square. */
export const spot = (x: number, y: number) => ((y & 63) << 6) | (x & 63);
