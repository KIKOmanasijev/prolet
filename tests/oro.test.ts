import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { tones } from '../src/oro.js';
import { APART, BAR, chainOf, CROWD, ENOUGH, JOINS, offBeat, oroPays, OROS, ROUND, spotIn, stepAt } from '../shared/oro.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
const world = buildWorld(); let clock = 9_000_000;
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5);
  const enter = (name: string) => {
    const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: `purse-${name}`.padEnd(24, 'x'), name, look: [] }));
    const id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id, say = (m: object, ms = 300) => { clock += ms; room.message(c, JSON.stringify(m)); };
    const me = () => c.got.flatMap((m) => (m.t === 'player' && m.p.id === id ? [m.p] : [])).at(-1)!, coins = () => (c.got.filter((m) => m.t === 'purse').at(-1) as Extract<ServerMsg, { t: 'purse' }>).coins;
    return { c, id, say, me, coins, go: (n: number, off = 3) => say({ t: 'move', x: OROS[n].at[0] + OX + off, y: OROS[n].at[1] + OY, d: 0, m: false }), told: () => c.got.flatMap((m) => (m.t === 'oro' ? [m] : [])) };
  };
  return { room, enter };
}

test('the whole circle fits on the square, however many dance and wherever it has turned', () => {
  for (let v = 0; v < OROS.length; v++) for (const n of [1, 2, 7, 15, CROWD]) for (let t = 0; t < 60 * BAR; t += 700) for (let i = 0; i < n; i++) { const { x, y } = spotIn(v, i, n, t); expect(blocked(world, x, y), `${OROS[v].name} ${n}/${i}`).toBe(false); expect(Math.hypot(x - OX - OROS[v].at[0], y - OY - OROS[v].at[1])).toBeLessThan(JOINS); }
});
test('neighbours can reach each other\'s hands, nobody jumps ahead, and all look to the middle', () => {
  for (const n of [2, 5, 12, CROWD]) for (let t = 0; t < 40 * BAR; t += 510) {
    const l = Array.from({ length: n }, (_, i) => spotIn(0, i, n, t)); for (let i = 1; i < n; i++) { const d = Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y); expect(d).toBeGreaterThan(APART * 0.7); expect(d).toBeLessThan(APART * 1.1); }
    const q = spotIn(0, 0, n, t + 16); expect(Math.hypot(q.x - l[0].x, q.y - l[0].y)).toBeLessThan(0.08);
    const mid = [OROS[0].at[0] + OX - l[0].x, OROS[0].at[1] + OY - l[0].y], r = Math.hypot(...mid); expect((mid[0] * Math.sin(l[0].angle) + mid[1] * Math.cos(l[0].angle)) / r).toBeGreaterThan(0.99);
  }
});
test('the beat: three steps a bar, and early is not late', () => {
  expect(offBeat(BAR * 5)).toBe(0); expect(offBeat(BAR * 5 + 100)).toBe(100); expect(offBeat(BAR * 5 - 100)).toBe(-100); expect([0, 3.1 / 7, 5.1 / 7, 1].map((b) => stepAt(b).n)).toEqual([0, 1, 2, 3]);
});
test('the tune has no gaps and no doubles, whichever way the time is cut', () => {
  const whole = tones(0, 16 * BAR), parts = Array.from({ length: 64 }, (_, i) => tones((i * BAR) / 4, ((i + 1) * BAR) / 4)).flat(), key = (l: typeof whole) => l.map((n) => `${Math.round(n.at)} ${n.name}`).sort(); expect(key(parts)).toEqual(key(whole)); expect(new Set(key(whole)).size).toBe(whole.length); expect(new Set(whole.map((n) => n.name)).size).toBeLessThan(60);
  for (const n of whole.slice(0, 12)) { const d = n.make(24_000); expect(d.every((v) => Math.abs(v) < 1.6 && !Number.isNaN(v))).toBe(true); expect(Math.abs(d.at(-1)!)).toBeLessThan(0.05); }
});
test('one begins, the town hears it, others join behind, and only jumping on the beat pays', () => {
  const { room, enter } = town(), a = enter('Ana'), b = enter('Bojan'), c = enter('Cane'); clock += 20_000;
  a.say({ t: 'oro', do: 'in' }); expect(a.me()?.oro).toBeUndefined(); // not from anywhere
  a.go(0); a.say({ t: 'oro', do: 'in' }); expect(a.me().oro![0]).toBe(0); expect(b.told()).toEqual([{ t: 'oro', id: a.id, name: 'Ana', n: 0 }]);
  b.go(0, -3); b.say({ t: 'oro', do: 'in' }); expect(chainOf([b.me(), a.me()], 0).map((p) => p.name)).toEqual(['Ana', 'Bojan']); expect(c.told()).toHaveLength(1);
  const had = [a.coins(), b.coins()]; for (let i = 0; i < ROUND + 1; i++) { a.say({ t: 'oro', do: 'beat' }, BAR); a.say({ t: 'oro', do: 'beat' }, 1); room.drive(); }
  expect(b.told().filter((m) => m.id === a.id && !m.name).length).toBe(ROUND + 1); expect(a.coins() - had[0]).toBe(oroPays(2).den); expect(b.coins()).toBe(had[1]); expect(ENOUGH).toBeLessThan(ROUND);
  a.say({ t: 'oro', do: 'off' }); expect(a.me().oro).toBeUndefined(); b.say({ t: 'move', x: OX, y: OY, d: 0, m: false }); room.drive(); expect(b.me().oro).toBeUndefined();
});
