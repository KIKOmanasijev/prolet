import { expect, it } from 'vitest';
import { OX, OY } from '../shared/size';
import { STATION, buildWorld } from '../shared/world';

const world = buildWorld();
const free = (x: number, y: number) => !world.solid[Math.floor(y) * world.w + Math.floor(x)];

it('people walk from the bridge past River and its terrace, and reach its door', () => {
  const goal = [OX - 12, OY - 24], seen = new Set<string>(), todo = [[OX - 14, OY - 62]];
  while (todo.length) {
    const [x, y] = todo.pop()!;
    // only the strip between the river wall and the playground fence counts
    if (seen.has(`${x},${y}`) || x < OX - 24 || x > OX - 9 || y < OY - 64 || y > OY - 20 || !free(x, y)) continue;
    seen.add(`${x},${y}`);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const near = (x: number, y: number) => [...seen].some(k => { const [a, b] = k.split(',').map(Number); return Math.hypot(a - x, b - y) < 1.5; });
  expect(near(goal[0], goal[1])).toBe(true);
  expect(near(STATION.x, STATION.y)).toBe(true);
});
