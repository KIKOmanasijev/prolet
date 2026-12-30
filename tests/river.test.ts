import { expect, it } from 'vitest';
import { OX, OY } from '../shared/size';
import { beside, NEIGHBOUR, RIVER_HOUSE } from '../shared/walk';
import { Boom } from '../src/three/boom';
import { STATION, blocked, buildWorld } from '../shared/world';

const world = buildWorld();
const free = (x: number, y: number) => !blocked(world, x, y);

it('people walk from the bridge past River and its terrace, and reach its door', () => {
  const goal = [OX - 12, OY - 24], seen = new Set<string>(), todo = [[OX - 14, OY - 62]], step = 0.5;
  while (todo.length) {
    const [x, y] = todo.pop()!;
    // only the strip between the river wall and the playground fence counts
    if (seen.has(`${x},${y}`) || x < OX - 24 || x > OX - 9 || y < OY - 64 || y > OY - 20 || !free(x, y)) continue;
    seen.add(`${x},${y}`);
    todo.push([x + step, y], [x - step, y], [x, y + step], [x, y - step]);
  }
  const near = (x: number, y: number) => [...seen].some(k => { const [a, b] = k.split(',').map(Number); return Math.hypot(a - x, b - y) < 1.5; });
  expect(near(goal[0], goal[1])).toBe(true);
  expect(near(STATION.x, STATION.y)).toBe(true);
});

it('the camera stays out of both houses', () => {
  const boom = new Boom(world);
  for (const { at, e, s } of [RIVER_HOUSE, NEIGHBOUR]) for (const along of [s[0] + 0.3, 0, s[1] - 0.3]) {
    const [x, y] = beside(at, e[1] + 1, along), [ix, iy] = beside(at, e[1] - 0.5, along);
    boom.around(x + OX, 1.64, y + OY, ix + OX, iy + OY);
    expect(boom.hits(ix + OX, 1.64, iy + OY, true)).toBe(true);
    expect(boom.hits(x + OX, 1.64, y + OY, true)).toBe(false);
  }
});
