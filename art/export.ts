/** Hands the town to Blender: npx tsx art/export.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import clip from 'polygon-clipping';
import { BUILDINGS, buildWorld, H, layGround, OX, OY, ROOF, W, type Pt } from '../shared/world.js';
import { SIGNS } from '../shared/town.js';

const S = 16, RISE = Math.tan((40 * Math.PI) / 180), TALL = { shop: 3.4, house: 5, apartment: 7.8, public: 6.5 };
mkdirSync('.art', { recursive: true });
writeFileSync('.art/ground.bin', layGround(S).tiles);
const w = buildWorld();
const buildings = BUILDINGS.map(([style, tone, p]) => {
  const at = (dy: number): Pt[] => p.map(([x, y]) => [x + OX, y + OY + dy]);
  // Roofs are drawn further up the screen. Shrinking the base by that much keeps the whole house on its own plot.
  const base = clip.intersection([at(0)], [at(TALL[style] * RISE)]).map((q) => q[0].slice(0, -1));
  if (!base.length) console.log('no room for', style, JSON.stringify(p));
  return { style, tone, h: TALL[style], base };
});
writeFileSync('.art/town.json', JSON.stringify({ S, W, H, OX, OY, buildings, props: w.props, tables: w.tables, signs: SIGNS, roof: ROOF }));
console.log(buildings.map((b) => `${b.style} ${b.base.map((q) => q.length)}`).join(', '), w.props.length, 'props');
