/**
 * How high the ground is, in metres above the floor of Prolet. The town rises to the east and north: ул. АСНОМ beside
 * Тошо Комерц climbs seven metres in thirty. Real terrain from art/heights.ts, made level around Prolet itself.
 */
import { GRID, HEIGHTS } from './heights-data.js';
import { DEEP, FLOOR, FRONT, into, rise as indoors } from './station.js';
import { tread } from './steps.js';
import { OX, OY } from './world.js';

/**
 * The satellites see hills but no streets, so the streets that were looked at from the ground are set here: x, y, height,
 * then how far to either side it is that high and over how many metres it goes back to the terrain. Later ones win.
 * Measured on the pictures of June 2026 (art/town-notes.md): Тодосија Паунов is level, ул. АСНОМ starts right at the crossing.
 */
export const WAYS: [[number, number, number][], number, number][] = [
  // South of the boulevard and behind the police station the satellites took blocks and trees for a hill of two metres: it is flat
  [[[-20, 112, -1.7], [50, 112, -1.15], [80, 122, -0.85], [130, 170, -0.45], [168, 208, -0.6]], 24, 18],
  [[[-66, 79, -1.98], [-30, 74, -1.75], [10, 74, -1.5], [50, 74, -1.3], [71, 74, -1.15], [84, 80, -1], [106, 96, -0.6], [150, 143, 0], [200, 197, 0.6]], 13, 24],
  [[[-12, -186, 2.1], [7, -155, 1], [24, -126, 0.5], [30, -116, 0.42], [32, -105, 0.38], [38, -75, 0.3], [46, -41, 0.24], [53, -9, 0.18], [58, 10, 0], [64, 28, -0.35], [67, 40, -0.7], [66, 57, -1.2]], 9, 20],
  [[[30, -116.7, 0.42], [34, -117, 0.55], [38, -117.2, 1.3], [44, -117.5, 2.75], [52, -117.9, 4.8], [60, -118.3, 6.8], [66, -118.6, 7.9], [74, -119, 8.9], [94, -120, 10.45]], 5, 13],
];

/** The table the game reads: a spot every CELL metres, in map coordinates. The 3D view gives the same one to the graphics card. */
export const CELL = 4, SIDE = 273, FROM = { x: OX + GRID.x + GRID.step, y: OY + GRID.y + GRID.step };
export const ground = (() => {
  const raw = Uint8Array.from(atob(HEIGHTS), (c) => c.charCodeAt(0)), cm = new Int16Array(raw.buffer), out = new Float32Array(SIDE * SIDE), k = GRID.step / CELL, { n } = GRID;
  // A smooth surface through the rough table: cubic B-splines
  const w = Array.from({ length: k }, (_, i) => { const t = i / k; return [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]; });
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const a = Math.floor(i / k), b = Math.floor(j / k), u = w[i % k], v = w[j % k]; let h = 0;
    for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) h += u[p] * v[q] * cm[Math.min(n - 1, b + q) * n + Math.min(n - 1, a + p)];
    const x = FROM.x + i * CELL - OX, y = FROM.y + j * CELL - OY; h /= 100;
    for (const [p, half, fade] of WAYS) {
      let near = 1e9, up = 0;
      for (let k = 1; k < p.length; k++) { const [ax, ay, a] = p[k - 1], [bx, by, b] = p[k], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))), d = Math.hypot(ax + ex * t - x, ay + ey * t - y); if (d < near) { near = d; up = a + (b - a) * t; } }
      const t = Math.max(0, Math.min(1, 1 - (near - half) / fade)); h += (up - h) * t * t * (3 - 2 * t);
    }
    const d = Math.hypot(Math.max(-6 - x, 0, x - 33), Math.max(-11 - y, 0, y - 15)), s = Math.max(0, Math.min(1, (d - 6) / 22));
    // The police station has one floor, so its plot is level too
    const [c, e] = into(x, y), g = Math.max(0, Math.min(1, (Math.hypot(Math.max(-c, 0, c - FRONT), Math.max(-e, 0, e - DEEP)) - 5.7) / 9)), q = g * g * (3 - 2 * g);
    out[j * SIDE + i] = FLOOR * (1 - q) + h * s * s * (3 - 2 * s) * q;
  }
  return out;
})();
/** Metres above the floor of Prolet at a spot of the map; beyond the table it goes on level. */
export function heightAt(x: number, y: number) {
  const u = Math.max(0, Math.min(SIDE - 1.001, (x - FROM.x) / CELL)), v = Math.max(0, Math.min(SIDE - 1.001, (y - FROM.y) / CELL)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * SIDE + i;
  return (ground[k] * (1 - a) + ground[k + 1] * a) * (1 - b) + (ground[k + SIDE] * (1 - a) + ground[k + SIDE + 1] * a) * b;
}
/** How far above that ground one stands: in the police station, or on the stairs beside the exchange office. */
export function rise(x: number, y: number) { const t = tread(x - OX, y - OY); return t === null ? indoors(x, y) : t - heightAt(x, y); }
/** How steep it is that way: 0.1 climbs one metre in ten. dx, dy: any length. */
export function slope(x: number, y: number, dx: number, dy: number) {
  const l = Math.hypot(dx, dy); if (!l) return 0;
  const ex = (dx / l) * 1.5, ey = (dy / l) * 1.5; return (heightAt(x + ex, y + ey) - heightAt(x - ex, y - ey)) / 3;
}
/** How much slower legs get uphill, and a little faster downhill: Tobler's measurements of hikers. */
export const legs = (grade: number) => Math.min(1.08, Math.exp(-3.5 * (Math.abs(grade + 0.05) - 0.05)));
