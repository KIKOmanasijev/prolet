import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { ALONE, BOARD, boardAt, cleanBall, COUNTDOWN, FIELD, Flight, GOAL, helped, kick, MATCH, MID, pack, still, type Ball6, type Seen } from '../shared/football.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';

const run = (f: Flight, ms: number) => { const heard: string[] = []; f.to(f.at + ms, (w) => heard.push(w)); return heard; };
const E = Math.PI / 2, W = -Math.PI / 2;
test('a pass stays on the ground and stops, the wire sends the ball back, and it never leaves the cage', () => {
  const pass = new Flight(kick(still(MID.x, MID.y), E, 0), 0); expect(run(pass, 6000)).toEqual([]); expect([pass.b.z, pass.b.vx]).toEqual([0, 0]); expect(pass.b.x - MID.x).toBeGreaterThan(8); expect(pass.b.x).toBeLessThan(FIELD.x1);
  for (let i = 0; i < 200; i++) { const f = new Flight(kick(still(FIELD.x0 + 1 + (i % 40), FIELD.y0 + 1 + (i % 18)), i * 0.7, (i % 11) / 10), 0); run(f, 9000); const { x, y } = f.b; expect(x > FIELD.x0 - 1 && x < FIELD.x1 + 1 && y >= FIELD.y0 && y <= FIELD.y1).toBe(true); expect(Math.hypot(f.b.vx, f.b.vy)).toBe(0); }
});
test('a goal is between the posts and under the bar; the ball stays in the net', () => {
  const f = new Flight(kick(still(MID.x + 8, MID.y), E, 0.4), 0); expect(run(f, 5000)).toContain('goal'); expect(f.b.in).toBe(2); expect(f.b.x).toBeGreaterThan(FIELD.x1);
  const w = new Flight(kick(still(MID.x - 8, MID.y), W, 0.4), 0); expect(run(w, 5000)).toContain('goal'); expect(w.b.in).toBe(1);
  const post = new Flight(kick(still(FIELD.x1 - 5, MID.y + GOAL.half), E, 0.2), 0); expect(run(post, 1500)).toContain('post'); expect(post.b.in).toBe(0);
  const high = new Flight({ ...still(FIELD.x1 - 1, MID.y), z: 2.6, vx: 15 }, 0); expect(run(high, 100)).toEqual(['wire']); const wide = new Flight(kick(still(FIELD.x1 - 5, MID.y + 5), E, 0.5), 0); expect(run(wide, 800)).toContain('wire'); expect(wide.b.in).toBe(0);
});
test('two pages that look at different times see the same ball', () => {
  const a = new Flight(kick(still(MID.x, MID.y), 1.1, 1), 0), b = new Flight(kick(still(MID.x, MID.y), 1.1, 1), 0); for (let t = 0; t <= 3000; t += 7) a.to(t); for (let t = 0; t <= 3000; t += 125) b.to(t); a.to(3000); expect(pack(a.b)).toEqual(pack(b.b));
});
test('the painted keeper stops what comes to it, and can be beaten', () => {
  const at = 5000, y = boardAt(at), f = new Flight(kick(still(BOARD.x - 1.5, y), E, 0.1), 0, -at); expect(run(f, 400)).toContain('board'); expect(f.b.vx).toBeLessThan(0);
  const g = new Flight(kick(still(BOARD.x - 1.5, y > MID.y ? MID.y - 1.4 : MID.y + 1.4), E, 0.5), 0, -at); expect(run(g, 1500)).toContain('goal');
  for (let t = 0; t < ALONE; t += 250) expect(Math.abs(boardAt(t) - MID.y)).toBeLessThan(GOAL.half);
});
test('help turns a shot only when it is nearly right, and nonsense from a page is refused', () => {
  const b = still(MID.x, MID.y); expect(helped(b, E, 1)).toBe(E); expect(Math.abs(helped(b, E + 0.2, 1) - E)).toBeLessThan(0.2); expect(helped(b, E + 1, 1)).toBe(E + 1); expect(helped(b, W, 2)).toBe(W);
  expect(cleanBall([MID.x, MID.y, 0, 100, 0, 0])!.vx).toBeCloseTo(24); for (const v of [null, [1, 2, 3], [0, 0, 0, 0, 0, 0], [MID.x, MID.y, NaN, 0, 0, 0], [MID.x, MID.y, 0, 0, 0, 50], ['a', 0, 0, 0, 0, 0]]) expect(cleanBall(v)).toBeNull();
});

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
function town() {
  let clock = 9_000_000; const room = new Room('a', () => {}, () => [], () => clock, () => 0.5), wait = (ms: number) => { for (let t = 0; t < ms; t += 125) { clock += 125; room.drive(); } };
  const join = (name: string, x: number, y: number) => {
    const c = new Fake(), say = (m: object) => room.message(c, JSON.stringify(m)); say({ t: 'hello', map: MAP, v: 9, key: name.padEnd(20, 'x'), purse: `purse-${name}`.padEnd(24, 'x'), name, look: [0, 0, 0, 0, 0, 0, 0, 0] }); const go = (a: number, b: number) => say({ t: 'move', x: a, y: b, d: 2, m: false }); go(x, y);
    const last = <T extends ServerMsg['t']>(t: T) => c.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: T }> | undefined; return { c, say, go, last, get g(): Seen { return last('football')!.g; }, get coins() { return last('purse')?.coins ?? 0; }, hit: (b: Ball6) => say({ t: 'football', do: 'touch', b }) };
  };
  return { room, wait, join };
}
test('two against each other: goals count, only players touch the ball, the winner gets more', () => {
  const t = town(), a = t.join('Ana', MID.x - 1, MID.y), b = t.join('Bojan', MID.x + 3, MID.y + 3), c = t.join('Cane', MID.x, MID.y + 1); t.wait(1500); expect(a.g.phase).toBe('free');
  a.say({ t: 'football', do: 1 }); b.say({ t: 'football', do: 2 }); t.wait(1200); expect(a.g.teams).toEqual([['Ana'], ['Bojan']]); const [ca, cb] = [a.coins, b.coins]; a.say({ t: 'football', do: 'start' }); t.wait(300); expect(a.g.phase).toBe('count');
  a.hit([MID.x, MID.y, 0, 9, 0, 0]); expect(a.last('ball')!.by).toBeUndefined(); t.wait(COUNTDOWN); expect(a.g.phase).toBe('play');
  c.hit([MID.x, MID.y, 0, 9, 0, 0]); expect(a.last('ball')!.b.slice(3)).toEqual([0, 0, 0]); // a guest on the pitch
  a.hit([MID.x + 6, MID.y, 0, 9, 0, 0]); expect(a.last('ball')!.b.slice(3)).toEqual([0, 0, 0]); // too far from the ball
  a.go(FIELD.x1 - 6, MID.y); a.hit(pack(kick(still(MID.x + 0.5, MID.y), E, 0.5))); expect(b.last('ball')!.by).toBeUndefined(); a.go(MID.x - 0.5, MID.y);
  t.wait(200); a.hit(pack(kick(still(MID.x, MID.y), E, 0.8))); expect(b.last('ball')!.by).toBeDefined(); t.wait(2000); expect(a.g.score).toEqual([1, 0]); expect(a.g.say).toBe('Гол на Ana!'); t.wait(2500); expect(a.g.phase).toBe('play'); expect(a.last('ball')!.b.slice(0, 2)).toEqual([MID.x + 2, MID.y]);
  t.wait(MATCH); expect(a.g.phase).toBe('over'); expect(a.g.say).toContain('црвените'); expect(a.coins - ca).toBe(20); expect(b.coins - cb).toBe(6); t.wait(9000); expect(a.g.phase).toBe('free'); expect(a.g.score).toEqual([0, 0]);
});
test('alone for a minute, and leaving the pitch ends it', () => {
  const t = town(), a = t.join('Ana', FIELD.x1 - 12, MID.y); a.say({ t: 'football', do: 1 }); t.wait(1500); const had = a.coins; a.say({ t: 'football', do: 'start' }); t.wait(COUNTDOWN + 250); expect([a.g.phase, a.g.alone]).toEqual(['play', true]);
  let goals = 0; for (let i = 0; i < 40 && a.g.phase !== 'over'; i++) { const [x, y] = a.last('ball')!.b; a.go(x - 0.5, y); const to = MID.y + (i % 2 ? 1.4 : -1.4); a.hit(pack(kick(still(x, y), Math.atan2(FIELD.x1 - x, to - y), 0.6))); t.wait(2500); goals = Math.max(goals, a.g.score[0]); if (a.last('ball')!.b[0] < FIELD.x1 - 13) break; }
  t.wait(ALONE); expect(goals).toBeGreaterThan(0); expect(a.g.phase === 'over' || a.g.phase === 'free').toBe(true); expect(a.coins - had).toBe(Math.min(12, goals)); expect(a.g.best).toEqual({ name: 'Ana', n: goals });
  t.wait(9000); a.say({ t: 'football', do: 'start' }); t.wait(4000); a.go(FIELD.x0 - 30, MID.y); t.wait(6500); expect(a.g.phase).toBe('free'); expect(a.g.teams).toEqual([[], []]);
});
test('a kick right after a step with the ball counts, a flood of them does not', () => {
  const t = town(), a = t.join('Ana', MID.x - 0.5, MID.y), b = t.join('Bojan', MID.x + 9, MID.y + 5); t.wait(1500); const n = () => b.c.got.filter((m) => m.t === 'ball' && m.by).length;
  a.hit([MID.x, MID.y, 0, 4, 0, 0]); a.hit([MID.x, MID.y, 0, 8.5, 0, 0]); expect(n()).toBe(2); expect(b.last('ball')!.b[3]).toBe(8.5);
  for (let i = 0; i < 40; i++) a.hit([MID.x, MID.y, 0, 1, 0, 0]); expect(n()).toBe(5); t.wait(1000); a.hit([MID.x, MID.y, 0, 1, 0, 0]); expect(n()).toBe(6);
});
