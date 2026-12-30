import { expect, it } from 'vitest';
import { PITCH } from '../shared/football.js';
import { FOOTBRIDGE, GOCO, KIRIL_PITCH, LOWER } from '../shared/karev.js';
import { DOWN2, LAZAR, MAK_CANOPY, UP2 } from '../shared/karev-south.js';
import { stationAt } from '../shared/wreck.js';
import { across, blocked, buildWorld, idx, OX, OY, RIVER, RIVER_END, T } from '../shared/world.js';

const world = buildWorld(), tile = (x: number, y: number) => world.tiles[idx(Math.floor(x + OX), Math.floor(y + OY))];
/** Can one get from a to b on foot without leaving this box? */
function way(a: [number, number], b: [number, number], [x0, y0, x1, y1]: number[]) {
  const seen = new Set<string>(), todo = [a];
  while (todo.length) { const [x, y] = todo.pop()!, k = `${x},${y}`; if (seen.has(k) || x < x0 || x > x1 || y < y0 || y > y1 || blocked(world, x + OX, y + OY)) continue; if (Math.hypot(x - b[0], y - b[1]) < 1) return true; seen.add(k); todo.push([x + 0.5, y], [x - 0.5, y], [x, y + 0.5], [x, y - 0.5]); }
  return false;
}
it('one walks from the roundabout along the river to the schools, and through both gates onto the pitch', () => {
  expect(way([-52, 96], [-84, 150], [-90, 90, -45, 160])).toBe(true);
  expect(way([-74, 118], [-128, 132], [-156, 112, -70, 160])).toBe(true);
  expect(way([-98, 156], [-128, 132], [-156, 119, -92, 164])).toBe(true);
  expect(way([-171, 208], [-180, 185], [-195, 178, -160, 214])).toBe(true);
});
it('the footbridge leads over the river to Никола Карев', () => { expect(way([-76, 136], [-45, 145], [-80, 133, -42, 148])).toBe(true); });
it('the pitch is green turf that nothing stands on but its own wire', () => {
  const xs = KIRIL_PITCH.map((p) => p[0]), ys = KIRIL_PITCH.map((p) => p[1]);
  for (let y = Math.min(...ys) + 1; y < Math.max(...ys) - 0.5; y++) for (let x = Math.min(...xs) + 1; x < Math.max(...xs) - 0.5; x++) { expect(tile(x, y)).toBe(T.Pitch); expect(blocked(world, x + OX, y + OY), `${x}, ${y}`).toBe(x >= PITCH.x1 || y >= PITCH.y1); }
});
it('the river goes on below the boulevard, open to the sky, and nobody walks in it', () => {
  for (let y = 92; y < 250; y += 2) { const [a, b] = across(RIVER, y); expect(b - a, `at ${y}`).toBeGreaterThan(8); const x = (a + b) / 2; if (Math.abs(y - 140) < 6) continue; expect([T.Bank, T.Water], `at ${y}`).toContain(tile(x, y)); expect(blocked(world, x + OX, y + OY)).toBe(true); }
  expect(RIVER_END).toBeLessThan(LOWER.west.at(-1)![1]); expect(FOOTBRIDGE[0][0]).toBeLessThan(across(RIVER, FOOTBRIDGE[0][1])[0]);
});
it('no lamp, tree or fence stands on the street of the schools', () => {
  for (let i = 1; i < GOCO.length; i++) { const [a, b] = [GOCO[i - 1], GOCO[i]]; for (let t = 0; t < 1; t += 0.1) for (const o of [-1.6, 0, 1.6]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / l) * o, y = a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * o; expect(world.solid[idx(Math.floor(x + OX), Math.floor(y + OY))], `${x.toFixed(1)}, ${y.toFixed(1)}`).toBe(0); } }
});

/** Is this whole line free, as wide as a car? */
const free = (p: readonly (readonly [number, number])[], half: number, off = 0) => { const bad: string[] = []; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < l; s += 0.5) for (const o of [off - half, off, off + half]) { const x = a[0] + ((b[0] - a[0]) * s - (b[1] - a[1]) * o) / l, y = a[1] + ((b[1] - a[1]) * s + (b[0] - a[0]) * o) / l; if (blocked(world, x + OX, y + OY)) bad.push(`${x.toFixed(1)}, ${y.toFixed(1)}`); } } return bad; };
it('ул. Никола Карев and ул. Лазар Андонов are free from end to end, over the rails too', () => { expect(free(DOWN2, 1.2, 0.7)).toEqual([]); expect(free(UP2, 1.2, 0.7)).toEqual([]); expect(free(LAZAR.slice(1, -1), 1.2)).toEqual([]); });
it('one gets to the pumps of Макпетрол, the court, the school and its courts, and into the yard of Монопол', () => {
  expect(way([-41, 178], [-48, 172], [-70, 140, -30, 200])).toBe(true); expect(stationAt(MAK_CANOPY.pumps[0][0] + OX + 2, MAK_CANOPY.pumps[0][1] + OY)?.name).toBe('Макпетрол');
  expect(way([-43, 230], [-60, 229], [-110, 180, -30, 262])).toBe(true); expect(way([-15, 146.5], [17, 175], [-40, 128, 60, 215])).toBe(true);
  expect(way([17, 175], [62, 175], [0, 128, 110, 236])).toBe(true); expect(way([-6, 400], [2, 402], [-20, 380, 10, 420])).toBe(true);
});
