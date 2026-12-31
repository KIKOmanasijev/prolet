/** The bars of the zebra crossings, for the 3D view and the pixel map alike: x0, y0, x1, y1 from Prolet, 0.48 m wide. */
import { CROSSINGS } from './looks.js';
import { zebraBars } from './mends.js';
import { STREETS } from './town.js';
import { ROADS } from './world.js';

/** Measured on the street pictures, its bars askew to the lane: from the kerb of the island to the paving in front of the long block. */
const SOUTH = { x: 92.2, y: 94.9, ux: 0.845, uy: 0.535, half: 2.15 };

export function stripes(road: (x: number, y: number) => boolean) {
  const out: [number, number, number, number][] = [];
  for (let k = -4; k <= 4; k++) { const { ux, uy, half } = SOUTH, x = SOUTH.x - uy * k * 0.95, y = SOUTH.y + ux * k * 0.95; out.push([x - ux * half, y - uy * half, x + ux * half, y + uy * half]); }
  for (const [cx, cy] of CROSSINGS) {
    let best = { d: 1e9, x: 0, y: 0, ux: 0, uy: 0, w: 6 };
    for (const [w, p] of [...ROADS, ...STREETS]) for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay), t = Math.max(0, Math.min(1, ((cx - ax) * (bx - ax) + (cy - ay) * (by - ay)) / (l * l))), x = ax + (bx - ax) * t, y = ay + (by - ay) * t, d = Math.hypot(x - cx, y - cy);
      if (d < best.d) best = { d, x, y, ux: (bx - ax) / l, uy: (by - ay) / l, w };
    }
    if (best.d > 5) continue;
    for (let s = -best.w / 2 - 1; s <= best.w / 2 + 1; s += 0.95) { const x = best.x - best.uy * s, y = best.y + best.ux * s, e = 1.5; if ([-e, 0, e].every((q) => road(x + best.ux * q, y + best.uy * q))) out.push([x - best.ux * e, y - best.uy * e, x + best.ux * e, y + best.uy * e]); }
  }
  return [...out, ...zebraBars(true)];
}
