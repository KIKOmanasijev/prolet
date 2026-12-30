/** The stove at the hatch of Prolet's kitchen, for the map view. */
import { STOVE } from '../shared/kitchen.js';
import type { Ctx } from './canvas.js';
export const stove = (tile: number, rise: number) => {
  const x = STOVE.x + 0.3, y = STOVE.y - 0.4;
  return { x, y, draw: (c: Ctx) => {
    const r = (a: number, b: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round((x + a) * tile), Math.round((y - b * rise) * tile), Math.round(w * tile), Math.round(h * tile)); };
    r(-0.4, 0.95, 0.75, 0.95 * rise, '#1c1420'); r(-0.36, 0.92, 0.67, 0.3, '#d3d8dc'); r(-0.36, 0.6, 0.67, 0.55 * rise, '#9ea5ac'); r(-0.25, 0.5, 0.45, 0.3 * rise, '#ff9a3c'); r(-0.28, 0.92, 0.26, 0.2, '#2a2c30'); r(-0.22, 0.88, 0.14, 0.1, '#e79a22'); r(0.04, 0.92, 0.22, 0.2, '#5c6269');
  } };
};
