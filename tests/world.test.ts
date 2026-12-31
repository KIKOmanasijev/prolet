import { expect, test } from 'vitest';
import { SIGNS } from '../shared/town.js';
import { BAR, blocked, buildWorld, COUNTER, DOOR, H, idx, INNER_DOOR, OX, OY, SPAWN, standPoint, T, W } from '../shared/world.js';

const world = buildWorld();
const seen = new Uint8Array(H * 2 * 10000 + 10000);
{
  const step = 0.5, id = (x: number, y: number) => Math.round(y / step) * 10000 + Math.round(x / step);
  const queue: [number, number][] = [[SPAWN.x, SPAWN.y]];
  seen[id(SPAWN.x, SPAWN.y)] = 1;
  while (queue.length) {
    const [x, y] = queue.pop()!;
    for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = x + dx, ny = y + dy, k = id(nx, ny);
      if (!seen[k] && !blocked(world, nx, ny)) { seen[k] = 1; queue.push([nx, ny]); }
    }
  }
}
const reach = (x: number, y: number, r = 1.5) => {
  for (let j = -r; j <= r; j += 0.5) for (let i = -r; i <= r; i += 0.5) if (seen[Math.round((y + j) / 0.5) * 10000 + Math.round((x + i) / 0.5)]) return true;
  return false;
};

test('every client builds the same town', () => {
  const b = buildWorld();
  expect(b.tiles).toEqual(world.tiles);
  expect(b.props).toEqual(world.props);
});
/** The rooms of Green Hub are only reached through a door that leads upstairs: tests/greenhub.test.ts walks there. */
const onFoot = world.tables.filter((t) => t.turn === undefined);
test('every table can be walked to from the start', () => { for (const t of onFoot) expect(reach(t.x + 1, t.y, 1.5), t.name).toBe(true); });
test('the bar is laid out like the drawing', () => {
  const tall = onFoot.filter((t) => t.tall), smoke = world.tables.filter((t) => t.smoke), low = world.tables.filter((t) => !t.tall && !t.smoke && !t.cafe);
  expect([tall.length, smoke.length, low.length]).toEqual([8, 5, 6]);
  for (const t of smoke) expect(t.x + t.w).toBeLessThan(COUNTER.x0 + 1);
  const named = (n: string) => world.tables.find((t) => t.name === n)!;
  for (const n of ['Прва маса', 'Последна маса']) expect(named(n).x).toBeGreaterThan(DOOR.x1); // left of the door
  for (const t of tall) { expect(t.x).toBeLessThan(DOOR.x0); if (t.look === 'round') { expect(t.x).toBeGreaterThan(COUNTER.x1); expect(t.x - COUNTER.x1).toBeLessThan(7); } }
  for (const t of world.tables) for (const s of t.seats) for (const u of world.tables) if (u !== t) for (const q of u.seats) expect(Math.hypot(s.x - q.x, s.y - q.y), `${t.name} and ${u.name}`).toBeGreaterThan(0.39);
  expect(SPAWN.y).toBeLessThan(BAR.y0); // people start outside, in front
});
test('one door in the north, and one between the hall and the smoking area', () => {
  const walls = new Set<number>(world.solid);
  expect(walls.size).toBe(2);
  const open = (x: number, y: number) => !blocked(world, x + 0.5, y + 0.9);
  const border: string[] = [];
  for (let x = BAR.x0; x <= BAR.x1; x++) { if (open(x, BAR.y0)) border.push(`n${x - OX}`); if (open(x, BAR.y1)) border.push(`s${x - OX}`); }
  for (let y = BAR.y0; y <= BAR.y1; y++) { if (open(BAR.x0, y)) border.push(`w${y - OY}`); if (open(BAR.x1, y)) border.push(`e${y - OY}`); }
  expect(border).toEqual(['n14', 'n15']);
  const inner = []; for (let y = BAR.y0 + 2; y < BAR.y1; y++) if (open(INNER_DOOR.x, y)) inner.push(y);
  expect(inner).toEqual([INNER_DOOR.y0]);
});
test('the WC is reached, through its door in the west', () => {
  expect(reach(OX + 18.5, OY + 7.7, 0.4)).toBe(true); expect(reach(OX + 17.5, OY + 9.5, 0.5)).toBe(true);
});
test('names stand on the walls of real houses, boards on open pavement', () => {
  for (const s of SIGNS) {
    const at = (dy: number) => world.tiles[idx(Math.floor(OX + s.x), Math.floor(OY + s.y + dy))];
    if (s.stand) expect(reach(OX + s.x, OY + s.y, 2), s.text).toBe(true);
    else { expect(at(-1.5), s.text).toBe(T.Building); expect(at(1.5), s.text).not.toBe(T.Building); expect(reach(OX + s.x, OY + s.y + 2, 1.5), s.text).toBe(true); }
  }
});
test('landmarks, the post office and the far streets are reachable over the bridges', () => {
  for (const [x, y] of [[17, -30], [-13, 40], [-38, 0], [20, 63], [1, -72], [-70, 1], [-7, -96], [98, 36], [3, 127], [-131, -133], [-118, 105], [98, -80]]) expect(reach(OX + x, OY + y, 2), `${x},${y}`).toBe(true);
});
test('nobody can walk on water or behind the bar', () => {
  const wet: string[] = []; // one check at the end: hundreds of thousands of them take longer than the test may
  for (const k of seen) {
    const x = (k % 10000) / 2, y = Math.floor(k / 10000) / 2;
    if (x < W && y < H && world.tiles[idx(Math.floor(x), Math.min(H - 1, Math.floor(y - 0.01)))] === T.Water) wet.push(`${x} ${y}`);
  }
  expect(wet).toEqual([]);
  expect(reach(OX + 5.5, OY + 6, 0.5)).toBe(false);
});
test('standing up always ends on free ground near the chair', () => {
  for (const t of onFoot) t.seats.forEach((s, i) => {
    const p = standPoint(world, t, i);
    expect(blocked(world, p.x, p.y)).toBe(false);
    expect(Math.hypot(p.x - s.x, p.y - s.y)).toBeLessThan(2.5);
    expect(reach(p.x, p.y, 0.5)).toBe(true);
  });
});
test('the cafés in the centre have tables one can walk to from Prolet, and their guests order for themselves', () => {
  const out = onFoot.filter((t) => t.cafe), seen = new Uint8Array(W * H), todo = [idx(Math.floor(SPAWN.x), Math.floor(SPAWN.y))]; seen[todo[0]] = 1;
  while (todo.length) { const k = todo.pop()!, x = k % W, y = Math.floor(k / W); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, q = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || seen[q] || blocked(world, X + 0.5, Y + 0.85)) continue; seen[q] = 1; todo.push(q); } }
  expect(new Set(out.map((t) => t.cafe)).size).toBeGreaterThanOrEqual(5);
  for (const t of out) expect(t.seats.some((s) => [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].some(([a, b]) => seen[idx(Math.floor(s.x) + a, Math.floor(s.y) + b)])), `${t.cafe} ${t.id}`).toBe(true);
});
