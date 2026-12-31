/** On the hill east of the centre: the two small towers of the chapel Свети Димитрија, the iron cross beside it. See shared/east.ts. */
import { IRON_CROSS } from '../../shared/east.js';
import { heightAt } from '../../shared/heights.js';
import type { Pt } from '../../shared/world.js';
import { levelled } from './land.js';
import { M, type Kit } from './south.js';

export function eastmarks(k: Kit, mine: (p: Pt) => boolean) {
  const level = (at: Pt, make: (x: number, z: number) => void) => { if (mine(at)) levelled(k.all, heightAt(...M(at)), () => make(...(M(at) as [number, number]))); };
  /* ---- the chapel: beige, a bell tower over the door and a small one behind it, both with red tiles ---- */
  for (const [p, r, y0, y1] of [[[846.6, -425], 1, 3, 6.2], [[853, -425], 0.8, 3.6, 5.6]] as [Pt, number, number, number][]) level(p, (x, z) => {
    k.hard.tint('#e8d4a6').box(x - r, y0, z - r, x + r, y1 - 1.3, z + r); for (const a of [-1, 1]) for (const b of [-1, 1]) k.hard.box(x + a * r * 0.8 - 0.14, y1 - 1.3, z + b * r * 0.8 - 0.14, x + a * r * 0.8 + 0.14, y1, z + b * r * 0.8 + 0.14);
    k.hard.tint('#b0492f').lathe(x, y1, z, [[r * 1.6, 0], [0, r * 1.15]], 4); k.shine.tint('#d8b44a').pipe([x, y1 + r, z], [x, y1 + r + 1.1, z], 0.035, 0.035, 5); k.shine.pipe([x, y1 + r + 0.75, z - 0.28], [x, y1 + r + 0.75, z + 0.28], 0.035, 0.035, 5);
  });
  /* ---- the cross: four legs of steel with struts between them ---- */
  level(IRON_CROSS, (x, z) => {
    k.hard.tint('#aaa599').box(x - 1.3, -0.4, z - 1.3, x + 1.3, 0.35, z + 1.3); k.shine.tint('#5f6a72'); const o = 0.3, H = 8.6, A = 6.3;
    for (const a of [-o, o]) for (const b of [-o, o]) { k.shine.pipe([x + a, 0.3, z + b], [x + a, H, z + b], 0.045, 0.045, 5); k.shine.pipe([x - 2.6, A + b, z + a], [x + 2.6, A + b, z + a], 0.045, 0.045, 5); }
    for (let y = 0.5, i = 0; y < H - 0.6; y += 0.6, i++) for (const b of [-o, o]) { const s = i % 2 ? o : -o; k.shine.pipe([x - s, y, z + b], [x + s, y + 0.6, z + b], 0.025, 0.025, 4); k.shine.pipe([x + b, y, z - s], [x + b, y + 0.6, z + s], 0.025, 0.025, 4); }
    for (let u = -2.6, i = 0; u < 2.4; u += 0.6, i++) for (const b of [-o, o]) { const s = i % 2 ? o : -o; k.shine.pipe([x + u, A - s, z + b], [x + u + 0.6, A + s, z + b], 0.025, 0.025, 4); }
  });
}
