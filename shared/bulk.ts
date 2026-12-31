/** How big every car really is. Two cars can stand next to each other, but never in the same place. */
import { lookOf, sizeOf, type ModelId } from './cars.js';
import { isMoped } from './moped.js';

/** Length and width in metres, as they are drawn: see SPECS in src/three/models.ts. */
export const SIZES: Record<ModelId, [number, number]> = { golf: [4.204, 1.759], golf2: [3.985, 1.665], passat: [4.774, 1.82], a4: [4.703, 1.826], bmw3: [4.52, 1.817], cclass: [4.581, 1.77], astra: [4.249, 1.753], octavia: [4.569, 1.769], p206: [3.835, 1.652], clio: [3.986, 1.707], focus: [4.342, 1.8], punto: [3.84, 1.66], yugo: [3.49, 1.542], duster: [4.315, 1.822], yaris: [3.75, 1.695], c3: [3.85, 1.667], e92: [4.58, 1.782], p407: [4.676, 1.811], f11: [4.907, 1.86], giulia: [4.643, 1.86], eclass: [4.818, 1.822] };
/** The Peugeot 408s of the police and the GT. */
const OWN: [number, number] = [4.69, 1.85];
interface Spot { x: number; y: number; a: number }
export const halfOf = (color: number): [number, number] => { if (isMoped(color)) { const { l, w } = sizeOf(color); return [l, w]; } const l = lookOf(color), [a, b] = l ? SIZES[l.model] : OWN; return [a / 2, b / 2]; };
/** How deep two cars are inside each other, in metres; below zero: how far apart they are, at least. Turned boxes, compared along the four ways their sides face. */
export function depth(a: Spot, [al, aw]: [number, number], b: Spot, [bl, bw]: [number, number]) {
  const dx = b.x - a.x, dy = b.y - a.y; let least = Infinity;
  const as = Math.sin(a.a), ac = -Math.cos(a.a), bs = Math.sin(b.a), bc = -Math.cos(b.a);
  for (const [x, y] of [[as, ac], [-ac, as], [bs, bc], [-bc, bs]]) {
    const reach = al * Math.abs(as * x + ac * y) + aw * Math.abs(-ac * x + as * y) + bl * Math.abs(bs * x + bc * y) + bw * Math.abs(-bc * x + bs * y);
    least = Math.min(least, reach - Math.abs(dx * x + dy * y)); if (least < -2) return least;
  }
  return least;
}
