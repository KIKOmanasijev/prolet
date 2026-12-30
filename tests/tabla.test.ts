import { expect, test } from 'vitest';
import { Room } from '../server/room.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { apply, BAR, copy, diceOf, offOf, pips, played, start, steps, thinks, THINKS, type Men, type Move, type Seen, type Side } from '../shared/tabla.js';
import { buildWorld } from '../shared/world.js';

let seed = 7; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; }, die = () => 1 + Math.floor(dice() * 6);
const men = (a: Record<number, number>, b: Record<number, number>): Men => { const one = (r: Record<number, number>) => { const m = Array<number>(25).fill(0); for (const [k, v] of Object.entries(r)) m[Number(k)] = v; return m; }; return [one(a), one(b)]; };
const has = (l: Move[], f: number, d: number) => l.some(([a, b]) => a === f && b === d);

test('the board at the start, and what may not be done', () => {
  const m = start(); expect([pips(m, 0), pips(m, 1), offOf(m, 0)]).toEqual([167, 167, 0]);
  expect(has(steps(m, 0, [5, 3]), 23, 5)).toBe(false); // five of theirs stand there
  expect(played(m, 0, [3, 1], [[7, 3], [5, 1]])![0].slice(4, 8)).toEqual([2, 4, 0, 2]); expect(played(m, 0, [3, 1], [[7, 3]])).toBeNull(); expect(played(m, 0, [3, 1], [[7, 2], [5, 1]])).toBeNull(); expect(played(m, 0, [3, 1], 'x')).toBeNull(); expect(played(m, 0, [3, 1], [null])).toBeNull(); expect(m).toEqual(start());
});
test('hitting, coming back from the bar, and a closed home', () => {
  const m = men({ 10: 2 }, { 17: 1, 5: 2 }); expect(apply(m, 0, [10, 4])).toBe(true); expect(m[1][BAR]).toBe(1); expect(m[1][17]).toBe(0);
  expect(steps(m, 1, [3, 4]).every(([f]) => f === BAR)).toBe(true);
  const shut = men({ 0: 2, 1: 2, 2: 2, 3: 2, 4: 2, 5: 2 }, { [BAR]: 1, 3: 5 }); expect(steps(shut, 1, [6, 2])).toEqual([]); expect(played(shut, 1, [6, 2], [])).not.toBeNull();
});
test('as many dice as possible, and the bigger one when only one can be played', () => {
  // One man: 6 or 1 can be played, but never both
  const m = men({ 12: 1, 0: 2 }, { 17: 0, 18: 2, 12: 0 }); m[1][23 - 5] = 2; expect(steps(m, 0, [6, 1])).toEqual([[12, 6]]);
  // Only the 1 first lets the 6 be played as well
  const k = men({ 12: 1, 20: 1 }, { 17: 2, 4: 2, 9: 2, 10: 2 }); for (const s of steps(k, 0, [6, 1])) { const a = copy(k); apply(a, 0, s); expect(steps(a, 0, [7 - s[1]]).length).toBeGreaterThan(0); }
});
test('taking men off only when all are home, a big die takes the last one', () => {
  expect(has(steps(men({ 6: 1, 3: 2 }, {}), 0, [4]), 3, 4)).toBe(false); const m = men({ 3: 2, 1: 1 }, {}); expect(steps(m, 0, [6])).toEqual([[3, 6]]); expect(steps(m, 0, [3]).sort()).toEqual([[3, 3]]);
  expect(offOf(played(men({ 3: 2, 1: 1 }, {}), 0, [6, 6], [[3, 6], [3, 6], [1, 6]])!, 0)).toBe(15);
});
test('the house keeps to the rules, finishes every game and beats somebody who just does anything', () => {
  let won = 0; const N = 16; for (let g = 0; g < N; g++) {
    let m = start(), s = (g % 2) as Side, n = 0; for (;; n++) { expect(n).toBeLessThan(700); const d: [number, number] = [die(), die()]; let mv: Move[] = []; if (s === 0) mv = thinks(m, s, d); else { const a = copy(m); let left = diceOf(d); for (let l = steps(a, s, left); l.length; l = steps(a, s, left)) { const q = l[Math.floor(dice() * l.length)]; mv.push(q); apply(a, s, q); left = [...left.slice(0, left.indexOf(q[1])), ...left.slice(left.indexOf(q[1]) + 1)]; } } const after = played(m, s, d, mv); expect(after).not.toBeNull(); m = after!; for (const q of [0, 1] as const) expect(offOf(m, q)).toBeGreaterThanOrEqual(0); if (offOf(m, s) === 15) { won += s ? 0 : 1; break; } s = (1 - s) as Side; }
  } expect(won).toBeGreaterThan(N * 0.8);
}, 30_000);

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
const world = buildWorld(), table = world.tables.findIndex((t) => !t.cafe && !t.bench && !t.tall && t.seats.length > 2); let clock = 9_000_000;
function town() {
  const room = new Room('a', () => {}, () => [], () => clock, dice), wait = (ms: number) => { for (let t = 0; t < ms; t += 500) { clock += 500; room.drive(); } };
  const enter = (name: string, seat = 0) => {
    const c = new Fake(), hi = () => { const s = world.tables[table].seats[seat]; room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: `purse-${name}`.padEnd(24, 'x'), name, look: [], table, seat, x: s.x, y: s.y })); }; hi();
    const say = (m: object) => { clock += 1100; room.message(c, JSON.stringify(m)); room.drive(); }, g = () => (c.got.filter((m) => m.t === 'tabla').at(-1) as { g: Seen | null } | undefined)?.g, purse = () => c.got.filter((m) => m.t === 'purse').at(-1) as Extract<ServerMsg, { t: 'purse' }>;
    return { c, say, g, purse, close: () => room.closed(c), id: (c.got.find((m) => m.t === 'welcome') as { id: string }).id };
  };
  return { room, enter, wait };
}
/** Plays until somebody wins, both by the head of the house. */
function finish(a: ReturnType<ReturnType<typeof town>['enter']>, b: typeof a) { for (let i = 0; i < 700; i++) { const g = a.g()!; if (g.over) return g; (g.turn ? b : a).say({ t: 'tabla', do: 'play', n: g.n, moves: thinks(g.men, g.turn, g.dice) }); } throw new Error('no end'); }

test('two at a table: one opens, the other joins for the same money, the winner takes it, and a third one sees all', () => {
  const { room, enter, wait } = town(), a = enter('Ana', 0), b = enter('Bojan', 1), c = enter('Cane', 2); room.drive(); for (const p of [a, b]) for (const l of (room as any).locals.values()) if (l.p.id === p.id) l.purse.xp = 60; // grown up: may play for money
  a.say({ t: 'tabla', do: 'open', stake: 50 }); expect(b.g()).toMatchObject({ stake: 50, ids: [a.id, null] }); b.say({ t: 'tabla', do: 'open', stake: 0 }); expect(b.g()!.ids[1]).toBeNull(); b.say({ t: 'tabla', do: 'open', stake: 50 }); expect(c.g()!.names).toEqual(['Ana', 'Bojan']);
  const g = a.g()!, slow = g.turn ? a : b; expect(g.dice[0]).not.toBe(g.dice[1]); slow.say({ t: 'tabla', do: 'play', n: g.n, moves: [] }); expect(a.g()!.n).toBe(g.n); (g.turn ? b : a).say({ t: 'tabla', do: 'play', n: g.n, moves: [[0, 6]] }); expect(a.g()!.n).toBe(g.n); c.say({ t: 'tabla', do: 'quit' }); expect(a.g()!.over).toBeUndefined();
  const was = [a, b].map((p) => p.purse().coins), end = finish(a, b), win = end.over!.win; expect(offOf(end.men, win)).toBe(15); expect([a, b].map((p, i) => p.purse().coins - was[i])).toEqual(win ? [-50, 50] : [50, -50]); expect(c.g()!.over).toEqual(end.over);
  wait(1000); a.say({ t: 'tabla', do: 'open', stake: 0 }); expect(b.g()).toMatchObject({ n: 0, ids: [a.id, null] });
});
test('against the house; standing up ends it, too much money is refused', () => {
  const { enter, wait } = town(), a = enter('Dita'); a.say({ t: 'tabla', do: 'open', stake: 7 }); expect(a.g()).toBeUndefined(); a.say({ t: 'tabla', do: 'house' }); expect(a.g()!.names[1]).toBe('Томица');
  for (let i = 0; i < 700 && !a.g()!.over; i++) { const g = a.g()!; if (g.turn) wait(1000); else a.say({ t: 'tabla', do: 'play', n: g.n, moves: thinks(g.men, 0, g.dice) }); } expect(a.g()!.over).toBeDefined();
  a.say({ t: 'tabla', do: 'house' }); a.say({ t: 'stand' }); wait(3000); expect(a.g()?.over).toMatchObject({ win: 1, quit: true });
});
test('whoever is away for a moment comes back to the same board, whoever stays away has lost, and time runs out', () => {
  const { enter, wait } = town(), a = enter('Ena', 0), b = enter('Filip', 1); a.say({ t: 'tabla', do: 'open', stake: 0 }); b.say({ t: 'tabla', do: 'open', stake: 0 }); const g = a.g()!; b.close(); wait(8000); const again = enter('Filip', 1); wait(500); expect(again.g()).toMatchObject({ men: g.men, dice: g.dice, ids: g.ids });
  wait(THINKS + 3000); expect(a.g()!.n).toBeGreaterThan(g.n); again.close(); wait(62_000); expect(a.g()!.over).toMatchObject({ win: 0, quit: true });
});
test('a restart of the server does not end a game', () => {
  const { room, enter } = town(), a = enter('Goca', 0), b = enter('Hari', 1); a.say({ t: 'tabla', do: 'open', stake: 0 }); b.say({ t: 'tabla', do: 'open', stake: 0 }); const g = a.g()!, kept = JSON.parse(JSON.stringify((room as any).tabla.save()));
  const next = town(); (next.room as any).chest.kept = [...kept, null, { table }, { ...kept[0], dice: [9, 9] }]; next.room.keeps(); const c = next.enter('Goca', 0), d = next.enter('Hari', 1); next.wait(1000); expect(d.g()).toMatchObject({ men: g.men, dice: g.dice, turn: g.turn, names: g.names }); expect(finish(c, d).over).toBeDefined();
});
