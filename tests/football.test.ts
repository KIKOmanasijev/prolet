import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { AFTER_GOAL, ALONE, BOARD, boardX, cleanBall, COUNTDOWN, FASTEST, FIELD, Flight, GOAL, GUARD, keeps, kick, lob, MATCH, MID, pack, pass, shot, still, STUN, type Ball6, type How, type Seen } from '../shared/football.js';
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
test('the painted keeper follows the ball, stops what comes to it, and can be beaten', () => {
  const f = new Flight(kick(still(boardX(1) - 3, MID.y), E, 0.1), 0, keeps(0, 1)); expect(run(f, 600)).toContain('board'); expect(f.b.vx).toBeLessThan(0);
  const w = new Flight(kick(still(boardX(0) + 3, MID.y), W, 0.1), 0, keeps(1, 1)); expect(run(w, 600)).toContain('board'); expect(new Flight(kick(still(boardX(0) + 3, MID.y), W, 0.1), 0, keeps(0, 1)).to(900).in).toBe(1);
  const far = new Flight(still(MID.x, FIELD.y1 - 1), 0, keeps(1, 1)); run(far, 4000); expect(far.k!.y).toEqual([MID.y + BOARD.far, MID.y + BOARD.far]);
});
test('a shot goes into the corner one steers to, hard, and curls; too much goes over', () => {
  for (const [team, side] of [[1, 1], [2, -1]] as const) for (const x of [7, 10, 14]) for (const y of [-5, 0, 5]) for (const off of [-0.6, 0.6]) for (const k of [0.4, 0.6, 0.85]) {
    const at = still(team === 1 ? FIELD.x1 - x : FIELD.x0 + x, MID.y + y), to = Math.atan2(side * x, -y), b = shot(at, to + off, k, team), f = new Flight({ ...b }, 0); let ended = 0; const south = (off > 0 ? -1 : 1) * side;
    f.to(4000, (h, q) => { if (h === 'goal' && !ended) ended = q.y; }); expect(Math.sign(ended - MID.y), `team ${team} from ${x}, ${y}, ${off}, ${k}`).toBe(south); expect(Math.abs(ended - MID.y)).toBeGreaterThan(0.8); expect(Math.abs(b.w)).toBeGreaterThan(0.5); expect(Math.hypot(b.vx, b.vy)).toBeGreaterThan(18);
  }
  const over = new Flight(shot(still(FIELD.x1 - 11, MID.y), E, 1, 1), 0); expect(Math.hypot(over.b.vx, over.b.vy)).toBeCloseTo(28); expect(run(over, 600)).toEqual(['wire']); expect(over.b.in).toBe(0);
  // From a distance the corner beats the keeper, the middle does not
  const go = (off: number) => { const f = new Flight(shot(still(FIELD.x1 - 9, MID.y), E + off, 0.8, 1), 0, keeps(1.15, 1.15)); return run(f, 1500); }; expect(go(0)).toContain('board'); expect(go(0.5)).toContain('goal'); expect(go(-0.5)).toContain('goal');
});
test('a pass arrives and can still be stopped; a high one comes down there', () => {
  for (const d of [4, 9, 16]) { const f = new Flight(pass(still(MID.x - 8, MID.y), MID.x - 8 + d, MID.y + 2), 0); let near = 99, v = 0; for (let t = 0; t < 3000; t += 17) { f.to(t); const q = Math.hypot(f.b.x - (MID.x - 8 + d), f.b.y - MID.y - 2); if (q < near) { near = q; v = Math.hypot(f.b.vx, f.b.vy); } } expect(near).toBeLessThan(0.3); expect(v).toBeGreaterThan(3); expect(v).toBeLessThan(6); }
  const l = new Flight(lob(still(MID.x - 8, MID.y), MID.x + 6, MID.y), 0); let first = 0, top = 0; l.to(3000, (h, b) => { if (h === 'bounce' && !first) first = b.x; }); const m = new Flight(lob(still(MID.x - 8, MID.y), MID.x + 6, MID.y), 0); for (let t = 0; t < 900; t += 17) top = Math.max(top, m.to(t).z); expect(Math.abs(first - MID.x - 6)).toBeLessThan(1.6); expect(top).toBeGreaterThan(1.8);
});
test('nonsense from a page is refused', () => {
  expect(cleanBall([MID.x, MID.y, 0, 100, 0, 0])!.vx).toBeCloseTo(FASTEST); for (const v of [null, [1, 2, 3], [0, 0, 0, 0, 0, 0], [MID.x, MID.y, NaN, 0, 0, 0], [MID.x, MID.y, 0, 0, 0, 50], ['a', 0, 0, 0, 0, 0], [MID.x, MID.y, 0, 5, 0, 0, 9]]) expect(cleanBall(v)).toBeNull();
});

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
function town() {
  let clock = 9_000_000; const room = new Room('a', () => {}, () => [], () => clock, () => 0.5), wait = (ms: number) => { for (let t = 0; t < ms; t += 125) { clock += 125; room.drive(); } };
  const join = (name: string, x: number, y: number) => {
    const c = new Fake(), say = (m: object) => room.message(c, JSON.stringify(m)); say({ t: 'hello', map: MAP, v: 9, key: name.padEnd(20, 'x'), purse: `purse-${name}`.padEnd(24, 'x'), name, look: [0, 0, 0, 0, 0, 0, 0, 0] }); const go = (a: number, b: number) => say({ t: 'move', x: a, y: b, d: 2, m: false }); go(x, y);
    const last = <T extends ServerMsg['t']>(t: T) => c.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: T }> | undefined; return { c, say, go, last, get g(): Seen { return last('football')!.g; }, get coins() { return last('purse')?.coins ?? 0; }, hit: (b: Ball6, how?: How) => say({ t: 'football', do: 'touch', b, how }), fell: () => c.got.filter((m) => m.t === 'feet').map((m) => (m as { k: string }).k) };
  };
  return { room, wait, join };
}
test('two against each other: goals count, only players touch the ball, the winner gets more', () => {
  const t = town(), a = t.join('Ana', MID.x - 1, MID.y), b = t.join('Bojan', MID.x + 3, MID.y + 3), c = t.join('Cane', MID.x, MID.y + 1); t.wait(1500); expect(a.g.phase).toBe('free');
  a.say({ t: 'football', do: 1 }); b.say({ t: 'football', do: 2 }); t.wait(1200); expect(a.g.teams).toEqual([['Ana'], ['Bojan']]); const [ca, cb] = [a.coins, b.coins]; a.say({ t: 'football', do: 'start' }); t.wait(300); expect(a.g.phase).toBe('count');
  a.hit([MID.x, MID.y, 0, 9, 0, 0]); expect(a.last('ball')!.by).toBeUndefined(); t.wait(COUNTDOWN); expect(a.g.phase).toBe('play');
  c.hit([MID.x, MID.y, 0, 9, 0, 0]); expect(a.last('ball')!.b.slice(3, 6)).toEqual([0, 0, 0]); // a guest on the pitch
  a.hit([MID.x + 6, MID.y, 0, 9, 0, 0]); expect(a.last('ball')!.b.slice(3, 6)).toEqual([0, 0, 0]); // too far from the ball
  a.go(FIELD.x1 - 6, MID.y); a.hit(pack(kick(still(MID.x + 0.5, MID.y), E, 0.5))); expect(b.last('ball')!.by).toBeUndefined(); a.go(MID.x - 0.5, MID.y);
  t.wait(200); let x = MID.x; for (; x < FIELD.x1 - 9; x += 1.2) { a.go(x - 0.5, MID.y); a.hit([x, MID.y, 0, 0, 0, 0]); expect(b.last('ball')!.by).toBeDefined(); t.wait(125); } a.hit(pack(shot(still(x - 1.2, MID.y), E - 0.4, 0.8, 1)), 'kick'); expect(b.last('ball')!.free).toBe(1); t.wait(2000); expect(a.g.score).toEqual([1, 0]); expect(a.g.say).toBe('Гол на Ana!'); t.wait(AFTER_GOAL - 1000); expect(a.g.phase).toBe('play'); expect(a.last('ball')!.b.slice(0, 2)).toEqual([MID.x, MID.y]); expect([Math.sign(a.last('kickoff')!.at[0] - MID.x), b.last('kickoff')!.at]).toEqual([-1, [MID.x + 1.1, MID.y]]); // whoever got the goal begins
  t.wait(MATCH); expect(a.g.phase).toBe('over'); expect(a.g.stats).toMatchObject({ shots: [1, 0], star: 'Ana' }); expect(a.g.say).toContain('црвените'); expect(a.coins - ca).toBe(20); expect(b.coins - cb).toBe(6); t.wait(9000); expect(a.g.phase).toBe('free'); expect(a.g.score).toEqual([0, 0]);
});
test('alone for a minute, and leaving the pitch ends it', () => {
  const t = town(), a = t.join('Ana', FIELD.x1 - 12, MID.y); a.say({ t: 'football', do: 1 }); t.wait(1500); const had = a.coins; a.say({ t: 'football', do: 'start' }); t.wait(COUNTDOWN + 250); expect([a.g.phase, a.g.alone]).toEqual(['play', true]);
  let goals = 0; for (let i = 0; i < 40 && a.g.phase !== 'over'; i++) { const [x, y] = a.last('ball')!.b; a.go(x - 0.5, y); a.hit(pack(shot(still(x, y), Math.atan2(FIELD.x1 - x, MID.y - y) + (i % 2 ? 0.4 : -0.4), 0.8, 1)), 'kick'); t.wait(2500); goals = Math.max(goals, a.g.score[0]); if (a.last('ball')!.b[0] < FIELD.x1 - 13) break; }
  t.wait(ALONE); expect(goals).toBeGreaterThan(0); expect(a.g.phase === 'over' || a.g.phase === 'free').toBe(true); expect(a.coins - had).toBe(Math.min(12, goals)); expect(a.g.best).toEqual({ name: 'Ana', n: goals });
  t.wait(9000); a.say({ t: 'football', do: 'start' }); t.wait(4000); a.go(FIELD.x0 - 30, MID.y); t.wait(6500); expect(a.g.phase).toBe('free'); expect(a.g.teams).toEqual([[], []]);
});
test('a kick right after a step with the ball counts, a flood of them does not', () => {
  const t = town(), a = t.join('Ana', MID.x - 0.5, MID.y), b = t.join('Bojan', MID.x + 9, MID.y + 5); t.wait(1500); const n = () => b.c.got.filter((m) => m.t === 'ball' && m.by).length;
  a.hit([MID.x, MID.y, 0, 4, 0, 0]); a.hit([MID.x, MID.y, 0, 8.5, 0, 0]); expect(n()).toBe(2); expect(b.last('ball')!.b[3]).toBe(8.5);
  for (let i = 0; i < 40; i++) a.hit([MID.x, MID.y, 0, 1, 0, 0]); expect(n()).toBe(5); t.wait(1000); a.hit([MID.x, MID.y, 0, 1, 0, 0]); expect(n()).toBe(6);
});
test('one can take the ball from whoever runs with it, but not through their back, nor in the middle of a turn', () => {
  const t = town(), a = t.join('Ana', MID.x - 0.6, MID.y), b = t.join('Bojan', MID.x + 9, MID.y), c = t.join('Cane', MID.x, MID.y + 9); a.say({ t: 'football', do: 1 }); b.say({ t: 'football', do: 2 }); c.say({ t: 'football', do: 1 }); t.wait(500); a.say({ t: 'football', do: 'start' }); t.wait(COUNTDOWN + 250);
  const by = () => a.last('ball')!.by, id = (n: string) => a.c.got.flatMap((m) => (m.t === 'player' ? [m.p] : [])).find((p) => p.name === n)?.id, feet = () => a.hit([MID.x, MID.y, 0, 0, 0, 0]);
  feet(); const ana = b.last('ball')!.by; b.go(MID.x - 1.6, MID.y); b.hit([MID.x, MID.y, 0, -4, 0, 0]); expect(b.last('ball')!.by).toBeUndefined(); expect(a.fell()).toEqual([]); // behind her
  feet(); a.say({ t: 'football', do: 'spin' }); b.go(MID.x + 0.4, MID.y); b.hit([MID.x, MID.y, 0, 4, 0, 0]); expect(b.last('ball')!.by).toBeUndefined(); // she turns around him
  t.wait(GUARD + 150); feet(); b.hit([MID.x, MID.y, 0, 4, 0, 0]); expect(by()).toBe(id('Bojan')); expect(a.fell()).toEqual(['spin', 'trip']); a.go(MID.x + 0.2, MID.y); feet(); expect(a.last('ball')!.by).toBeUndefined(); // for a moment she cannot get it back
  t.wait(STUN.trip + 250); c.go(MID.x + 1.4, MID.y); const at = a.last('ball')!; expect(at.b[0]).toBeGreaterThan(MID.x - 1); void ana;
});
test('a slide takes it from further away and sends them to the ground; without one nobody can say they slid', () => {
  const t = town(), a = t.join('Ana', MID.x - 0.6, MID.y), b = t.join('Bojan', MID.x + 9, MID.y); a.say({ t: 'football', do: 1 }); b.say({ t: 'football', do: 2 }); t.wait(500); a.say({ t: 'football', do: 'start' }); t.wait(COUNTDOWN + 250);
  a.hit([MID.x, MID.y, 0, 0, 0, 0]); b.go(MID.x + 1.4, MID.y); b.hit([MID.x, MID.y, 0, 7, 0, 0], 'tackle'); expect(b.last('ball')!.by).toBeUndefined(); b.say({ t: 'football', do: 'slide' }); b.hit([MID.x, MID.y, 0, 7, 0, 0], 'tackle'); expect(a.fell()).toEqual(['slide', 'fall']);
  t.wait(600); a.hit(a.last('ball')!.b); expect(a.last('ball')!.by).toBeUndefined();
});
test('whoever stands over the ball still has it: it has to be won, and the slide goes through', () => {
  const t = town(), a = t.join('Ana', MID.x - 0.6, MID.y), b = t.join('Bojan', MID.x + 9, MID.y); a.say({ t: 'football', do: 1 }); b.say({ t: 'football', do: 2 }); t.wait(500); a.say({ t: 'football', do: 'start' }); t.wait(COUNTDOWN + 250);
  a.hit([MID.x, MID.y, 0, 0, 0, 0]); t.wait(5000); b.go(MID.x - 1.5, MID.y); b.hit([MID.x, MID.y, 0, 4, 0, 0]); expect(b.last('ball')!.by).toBeUndefined(); b.go(MID.x + 0.5, MID.y); b.hit([MID.x, MID.y, 0, 4, 0, 0]); expect(a.fell()).toEqual(['trip']);
  t.wait(800); const q = a.last('ball')!.b; a.go(q[0] + 9, q[1]); b.go(q[0] + 9, q[1] + 2); t.wait(5000); const r = a.last('ball')!.b; a.go(r[0] - 0.3, r[1]); a.hit([r[0], r[1], 0, 0, 0, 0]); expect(a.fell()).toEqual(['trip']); // left behind, it is anybody's
});
