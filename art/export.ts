/** Hands the town to Blender: npx tsx art/export.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import clip from 'polygon-clipping';
import { BUILDINGS, buildWorld, layGround, OX, OY, ROOF, T, type Pt, TOWN } from '../shared/world.js';
import { SIGNS } from '../shared/town.js';
import { lookOf, STEPS } from '../shared/looks.js';
import { stripes } from '../shared/stripes.js';

const { w: W, h: H } = TOWN;

const S = 16, RISE = Math.tan((40 * Math.PI) / 180), TALL = (floors: number) => 3.4 + Math.min(floors - 1, 5) * 1.3; // flatter than real ones, or they would hide the street behind
mkdirSync('.art', { recursive: true });
const ground = layGround(S).tiles; writeFileSync('.art/ground.bin', ground);
const w = buildWorld();
const buildings = BUILDINGS.map(([style, tone, p, id]) => {
  const culture = id === 'w37879846', look = culture ? { ...lookOf(id, style, p), floors: 3, wall: '#f2f1ec', base: '#e9e8e2', plinth: '#7c7a86', trim: '#8e8e95', tiles: '#7ba888', roof: 'flat' as const, up: 'w', ground: 'w', awning: undefined } : lookOf(id, style, p), h = TALL(look.floors);
  const at = (dy: number): Pt[] => p.map(([x, y]) => [x + OX, y + OY + dy]);
  // Roofs are drawn further up the screen. Shrinking the base by that much keeps the whole house on its own plot.
  const base = clip.intersection([at(0)], [at(h * RISE)]).map((q) => q[0].slice(0, -1));
  if (!base.length) base.push(at(0)); // smaller than its roof is high: the kiosk on the corner
  return { style, tone, h, base, floors: look.floors, wall: look.wall, low: look.base ?? look.wall, plinth: look.plinth, trim: look.trim, tiles: look.tiles, roof: look.roof, shop: /[SDgAV]/.test(look.ground), rail: /[BLGRC]/.test([look.up].flat().join('')), awning: [look.awning].flat().find(Boolean) ?? undefined };
});
writeFileSync('.art/town.json', JSON.stringify({ S, W, H, OX, OY, buildings, props: w.props, tables: w.tables, signs: SIGNS, roof: ROOF, steps: STEPS, stripes: stripes((x, y) => ground[Math.floor((y + OY) * S) * W * S + Math.floor((x + OX) * S)] === T.Road) }));
console.log(buildings.map((b) => `${b.style} ${b.base.map((q) => q.length)}`).join(', '), w.props.length, 'props');
