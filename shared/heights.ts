/**
 * How high the ground is, in metres above the floor of Prolet. The town rises to the east and north: ул. АСНОМ beside
 * Тошо Комерц climbs ten metres in sixty. Real terrain from art/heights.ts, made level around Prolet itself.
 */
import { GRID, HEIGHTS } from './heights-data.js';
import { DEEP, FLOOR, FRONT, into } from './station.js';
import { OX, OY } from './world.js';

/** The table the game reads: a spot every CELL metres, in map coordinates. The 3D view gives the same one to the graphics card. */
export const CELL = 4, SIDE = 273, FROM = { x: OX + GRID.x + GRID.step, y: OY + GRID.y + GRID.step };
export const ground = (() => {
  const raw = Uint8Array.from(atob(HEIGHTS), (c) => c.charCodeAt(0)), cm = new Int16Array(raw.buffer), out = new Float32Array(SIDE * SIDE), k = GRID.step / CELL, { n } = GRID;
  // A smooth surface through the rough table: cubic B-splines
  const w = Array.from({ length: k }, (_, i) => { const t = i / k; return [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]; });
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const a = Math.floor(i / k), b = Math.floor(j / k), u = w[i % k], v = w[j % k]; let h = 0;
    for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) h += u[p] * v[q] * cm[Math.min(n - 1, b + q) * n + Math.min(n - 1, a + p)];
    const x = FROM.x + i * CELL - OX, y = FROM.y + j * CELL - OY, d = Math.hypot(Math.max(-6 - x, 0, x - 33), Math.max(-11 - y, 0, y - 15)), s = Math.max(0, Math.min(1, (d - 6) / 22));
    // The police station has one floor, so its plot is level too
    const [c, e] = into(x, y), p = Math.max(0, Math.min(1, (Math.hypot(Math.max(-c, 0, c - FRONT), Math.max(-e, 0, e - DEEP)) - 5.7) / 9)), q = p * p * (3 - 2 * p);
    out[j * SIDE + i] = FLOOR * (1 - q) + (h / 100) * s * s * (3 - 2 * s) * q;
  }
  return out;
})();
/** Metres above the floor of Prolet at a spot of the map; beyond the table it goes on level. */
export function heightAt(x: number, y: number) {
  const u = Math.max(0, Math.min(SIDE - 1.001, (x - FROM.x) / CELL)), v = Math.max(0, Math.min(SIDE - 1.001, (y - FROM.y) / CELL)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * SIDE + i;
  return (ground[k] * (1 - a) + ground[k + 1] * a) * (1 - b) + (ground[k + SIDE] * (1 - a) + ground[k + SIDE + 1] * a) * b;
}
/** How steep it is that way: 0.1 climbs one metre in ten. dx, dy: any length. */
export function slope(x: number, y: number, dx: number, dy: number) {
  const l = Math.hypot(dx, dy); if (!l) return 0;
  const ex = (dx / l) * 1.5, ey = (dy / l) * 1.5; return (heightAt(x + ex, y + ey) - heightAt(x - ex, y - ey)) / 3;
}
/** How much slower legs get uphill, and a little faster downhill: Tobler's measurements of hikers. */
export const legs = (grade: number) => Math.min(1.08, Math.exp(-3.5 * (Math.abs(grade + 0.05) - 0.05)));
