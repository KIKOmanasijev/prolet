import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { cleanAjvar } from '../server/ajvar.js';
import type { Kept } from '../server/purse.js';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { Chest } from '../server/town.js';
import { A_DAY, BURNT_MOST, HANDS, helped, JARS, KIT, mayStand, NEED, ownJars, PLACES, PRICE, ROAST, PEEL, spotFor, STIR, type AjvarTold, type PotTold } from '../shared/ajvar.js';
import { STALLS } from '../shared/bag.js';
import { BUYER, from, MARKET_STALLS } from '../shared/market.js';
import { MAP, type Player, type ServerMsg } from '../shared/protocol.js';
import { PX, PY } from '../shared/ponikva.js';
import { buildWorld, OX, OY, SPAWN } from '../shared/world.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
type Told = AjvarTold & { t: 'ajvar' }; const secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), world = buildWorld();
/** On the lawn south of the terraces: any free spot will do. */
const LAWN = (() => { for (let r = 6; r < 90; r += 1.5) for (let a = 0; a < 24; a++) { const p = { x: SPAWN.x + Math.cos(a * 0.262) * r, y: SPAWN.y + Math.sin(a * 0.262) * r }; const s = mayStand(world, p.x, p.y) && spotFor(world, p, 0, []); if (s) return p; } throw new Error('no room'); })();
function town(o: { purses?: Purses; chest?: Chest; at?: number } = {}) {
  let clock = o.at ?? Date.UTC(2026, 11, 30, 9), seed = 11; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; };
  const room = new Room('a', () => {}, () => [], () => clock, dice); room.purses = o.purses ?? new Purses(undefined, () => clock); if (o.chest) { room.chest = o.chest; room.keeps(); } room.firms.start(); room.goods.start();
  const wait = (s: number, each?: () => void) => { for (let i = 0; i < Math.round(s * 20); i++) { clock += 50; room.drive(); each?.(); } };
  const enter = (name: string, x = LAWN.x, y = LAWN.y) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(name)); const hello = () => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], bag: { ajvar: 50, peppers: 9 }, x, y, dir: 0 })); hello();
    const say = (m: object) => room.message(c, JSON.stringify(m)), told = () => c.got.filter((m) => m.t === 'ajvar') as Told[], act = (what: string, i?: number) => say({ t: 'ajvar', do: what, ...(i !== undefined && { i }) }), go = (a: number, b: number) => say({ t: 'move', x: a, y: b, d: 0, m: false }); go(x, y);
    const id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id, mine = () => told().filter((m) => m.mine !== undefined).at(-1)?.mine, pot = (): PotTold | undefined => { const l = new Map<number, PotTold>(); for (const m of told()) { if (m.pots) { l.clear(); for (const p of m.pots) l.set(p.i, p); } if (m.pot) l.set(m.pot.i, m.pot); if (m.gone !== undefined) l.delete(m.gone); } return [...l.values()].at(-1); };
    let sent = 0, trayAt = 0, held = false; const seen = { tray: undefined as number[] | undefined, n: 0 };
    /** Plays as a person does: a moment late, lets the arm rest, throws wood in between. */
    const play = (lag = 500) => {
      const l = told(); for (; seen.n < l.length; seen.n++) if (l[seen.n].mine !== undefined) { seen.tray = l[seen.n].mine?.tray; trayAt = clock; } const p = pot(), m = mine(); if (!p || !m || clock < sent) return;
      if (p.s === ROAST && seen.tray) { const i = seen.tray.findIndex((r) => clock > trayAt + r + lag); if (i >= 0) { act('take', i); sent = clock + 220; } } else if (p.s === PEEL) { act('peel'); sent = clock + 1500 + lag * 1.6; }
      else if (p.s === STIR) { if (p.by === id) { held = true; return; } if (held) { held = false; sent = clock + 200; return; } if (!m.out && !p.by) { act('stir'); sent = clock + 300; } else if (clock % 5000 < 60) act('wood'); }
    };
    return { c, u, id, say, act, go, told, mine, pot, play, hello, me: () => room.players().find((q) => q.id === id) as Player, leave: () => say({ t: 'bye' }), made: () => told().filter((m) => m.made).at(-1)?.made, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | ') };
  };
  return { room, wait, enter, now: () => clock, jump: (ms: number) => { clock += ms; } };
}
type W = ReturnType<typeof town>; type P = ReturnType<W['enter']>;
const kit = (u: Kept) => { u.bag ??= {}; for (const k of KIT) u.bag[k] = 1; };
const cook = (w: W, l: P[], most = 600) => { const t = w.now(); while (l[0].pot() && w.now() - t < most * 1000) w.wait(0.05, () => l.forEach((p) => p.play())); return (w.now() - t) / 60_000; };
const beside = (w: W, a: P, n: string) => { const p = a.pot()!, q = w.enter(n, a.me().x, a.me().y); q.act('join', p.i); return q; };
const COST = STALLS.slice(5).flatMap((s) => s.sells).filter(([id]) => (KIT as readonly string[]).includes(id)).reduce((s, [, d]) => s + d, 0);

test('what comes out of it: more with company, never nothing', () => {
  expect(ownJars(0, 0)).toBe(JARS.own); expect(ownJars(3, 0)).toBe(14); expect(ownJars(9, 0)).toBe(14); expect(ownJars(0, BURNT_MOST)).toBe(4); expect(ownJars(0, 0, 0.5)).toBe(4); expect([0, 0.03, 0.05, 0.2].map(helped)).toEqual([0, 0, 1, 3]);
  expect(cleanAjvar({ d: 5, n: 3, m: 1 })).toEqual({ d: 5, n: 3, m: 1 }); for (const v of [null, 3, {}, { d: 1, n: -1, m: 0 }, { d: 1, n: NaN, m: 0 }]) expect(cleanAjvar(v)).toBeUndefined();
});
test('a stove stands outside and on free ground only', () => {
  expect(mayStand(world, OX + 6, OY + 6)).toBe(false); expect(mayStand(world, PX, PY)).toBe(false); expect(mayStand(world, NaN, 3)).toBe(false); expect(mayStand(world, OX + 204, OY + 157)).toBe(false); const [x, y] = from(MARKET_STALLS[1], 0, 3); expect(mayStand(world, x + OX, y + OY)).toBe(false); expect(spotFor(world, LAWN, 0, [LAWN])).toBeNull();
});
test('alone: everything it takes goes into the pot, eight jars come out, and it is worth the time', () => {
  const w = town(), a = w.enter('Ana'); expect(a.u.bag?.ajvar).toBeUndefined(); /* what a browser claims */ a.act('put', 0); expect(a.pot()).toBeUndefined(); expect(a.notes()).toMatch(/гајба пиперки/); kit(a.u); a.act('put', 0); expect(a.u.bag?.peppers).toBeUndefined(); expect(a.pot()).toMatchObject({ s: 0, w: a.id, h: [a.id] }); expect(a.mine()?.tray).toHaveLength(PLACES);
  const min = cook(w, [a]); expect(a.made()).toEqual({ n: JARS.own, all: JARS.own, who: ['Ana'] }); expect(a.u.bag?.ajvar).toBe(JARS.own); expect(a.u.xp).toBeGreaterThan(20); expect(min).toBeGreaterThan(2); expect(min).toBeLessThan(5);
  const left = (JARS.own * PRICE - COST) / (min + 1.3); expect(left).toBeGreaterThan(80); expect(left).toBeLessThan(190); // about what the other work brings
});
test('together it goes faster and brings more for everybody, and the limit of the day holds', () => {
  const run = (n: number) => { const w = town(), a = w.enter('Ana'); kit(a.u); a.act('put', 0); const l = [a, ...Array.from({ length: n - 1 }, (_, i) => beside(w, a, `H${i}`))]; if (n === HANDS) { const e = beside(w, a, 'Eva'); expect(e.mine() ?? null).toBeNull(); expect(e.notes()).toMatch(/доволно раце/); } expect(a.pot()!.h).toHaveLength(n); const min = cook(w, l); return { min, own: a.made()!.n, help: l.slice(1).map((p) => p.made()!.n), rate: (a.made()!.n * PRICE - COST) / (min + 1.3) }; };
  const [one, two, four] = [run(1), run(2), run(4)]; console.log(one, two, four); expect(two.min).toBeLessThan(one.min * 0.8); expect(four.min).toBeLessThan(two.min); expect(two.own).toBe(JARS.own + 2); expect(two.help).toEqual([JARS.helper]); expect(four.own).toBe(14); expect(four.help).toEqual([3, 3, 3]); expect(two.rate).toBeGreaterThan(one.rate * 1.3);
  const w = town(), a = w.enter('Ana'), [x, y] = from(MARKET_STALLS.find((s) => s.v === BUYER)!, 0, 1.05); a.u.bag!.ajvar = 40; a.act('sell', 5); expect(a.u.bag!.ajvar).toBe(40); const b = w.enter('Bo', x + OX, y + OY), had = b.u.coins; b.u.bag!.ajvar = 40; for (const v of [NaN, -5, 1.5]) b.act('sell', v); expect(b.u.coins).toBeLessThanOrEqual(had + 3 * PRICE);
  for (let i = 0; i < 6; i++) { w.wait(5); b.act('sell', 99); } expect(b.u.coins).toBe(had + A_DAY * PRICE); expect(b.u.bag!.ajvar).toBe(40 - A_DAY); expect(b.notes()).toMatch(/Утре пак/); w.jump(86_400_000); w.wait(5); b.act('sell', 1); expect(b.u.coins).toBe(had + (A_DAY + 1) * PRICE); b.act('stock', 1); expect(b.notes()).toMatch(/нема полица/);
});
test('no shortcuts: nothing is ready before its time, and only one stirs', () => {
  const w = town(), a = w.enter('Ana'); kit(a.u); a.act('put', 0); for (let i = 0; i < 40; i++) a.act('take', i % 4); expect(a.pot()!.p).toBe(0); for (let i = 0; i < 40; i++) a.act('peel'); for (const v of [NaN, -1, 9, 1.5]) a.act('take', v); a.act('stir'); a.act('wood'); expect(a.pot()!.p).toBe(0); w.wait(30); a.act('take', 0); w.wait(1); expect(a.pot()!.p).toBe(0); // burnt
  while (a.pot()!.s < PEEL) w.wait(0.05, () => a.play()); for (let i = 0; i < 50; i++) a.act('peel'); w.wait(0.6); expect(a.pot()!.p).toBeCloseTo(1 / NEED[PEEL], 2); while (a.pot()!.s < STIR) w.wait(0.05, () => a.play());
  const b = beside(w, a, 'Bo'); a.act('stir'); b.act('stir'); w.wait(1); expect(a.pot()!.by).toBe(a.id); w.wait(9); expect(a.pot()!.by).toBeUndefined(); expect(a.mine()?.out).toBe(true); a.act('stir'); w.wait(0.5); expect(a.pot()!.by).toBeUndefined(); b.act('stir'); w.wait(1); expect(a.pot()!.by).toBe(b.id); b.act('rest'); w.wait(14); expect(a.pot()!.l).toBe(1); w.wait(120); expect(a.pot()!.l).toBeLessThanOrEqual(BURNT_MOST);
});
test('whoever walks away stops working; the owner leaves, a friend finishes, and both get their jars', () => {
  const w = town(), a = w.enter('Ana'); kit(a.u); a.act('put', 0); w.wait(6, () => a.play()); const b = beside(w, a, 'Bo'), had = a.u.bag?.ajvar ?? 0; b.go(LAWN.x + 9, LAWN.y); w.wait(0.5); expect(b.mine()).toBeNull(); expect(a.pot()!.h).toEqual([a.id]); b.go(LAWN.x, LAWN.y); b.act('join', a.pot()!.i);
  while (a.pot()!.s < PEEL) w.wait(0.05, () => { a.play(); b.play(); }); a.leave(); w.wait(1); expect(b.pot()!.h).toEqual([b.id]); cook(w, [b]); expect(b.made()!.n).toBe(JARS.helper); expect((a.u.bag?.ajvar ?? 0) - had).toBe(JARS.own + 2);
});
test('put away: untouched it goes back into the bag, half made it becomes fewer jars, and forgotten it is cleared', () => {
  const w = town(), a = w.enter('Ana'); kit(a.u); a.act('put', 0); a.act('pack'); expect(a.pot()).toBeUndefined(); for (const k of KIT) expect(a.u.bag?.[k]).toBe(1); a.act('put', 0); while (a.pot()!.s < STIR) w.wait(0.05, () => a.play()); const b = beside(w, a, 'Bo'); b.act('pack'); expect(a.pot()).toBeDefined(); a.act('pack'); expect(a.pot()).toBeUndefined(); expect(a.u.bag?.ajvar).toBe(5);
  kit(a.u); w.wait(5); a.act('put', 0); expect(a.pot()).toBeDefined(); a.act('off'); w.wait(1); for (let i = 0; i < 17; i++) { w.jump(60_000); w.wait(0.2); } expect(a.pot()).toBeUndefined(); expect(a.u.bag?.peppers).toBe(1);
});
test('after a restart the stove still stands there, as far as it was', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ajvar-')), file = join(dir, 'town.json'), money = join(dir, 'purses.json'), at = Date.UTC(2026, 11, 30, 9), w = town({ at, purses: new Purses(money, () => at), chest: new Chest(file, () => at) }), a = w.enter('Ana'); kit(a.u); a.act('put', 0); while (a.pot()!.s < PEEL) w.wait(0.05, () => a.play()); w.wait(9, () => a.play()); const was = a.pot()!; w.room.chest.save(); a.u.ajvar = { d: 1, n: 2, m: 3 }; w.room.purses.touch(); w.room.purses.save(); expect(JSON.parse(readFileSync(file, 'utf8')).ajvar).toHaveLength(1);
  const n = town({ at: at + 60_000, purses: new Purses(money, () => at), chest: new Chest(file, () => at) }), b = n.enter('Ana'); expect(b.u.ajvar).toEqual({ d: 1, n: 2, m: 3 }); const p = b.pot()!; expect(p).toMatchObject({ x: was.x, y: was.y, s: was.s, w: b.id, n: 'Ana' }); expect(p.p).toBeCloseTo(was.p, 1); b.act('join', p.i); cook(n, [b]); expect(b.made()!.n).toBe(JARS.own);
  const odd = new Chest(); odd.cooked = [null, 3, { k: 'nobody', x: 1, y: 1, s: 0 }, { k: 'x', x: 'a' }]; expect(() => town({ chest: odd })).not.toThrow();
  // A stove kept while the map was smaller (Prolet stood at 368, 350) is still the same place in town
  const raw = JSON.parse(readFileSync(file, 'utf8').replace(/"o":\[\d+,\d+\],/g, '')), old = Object.values(raw as Record<string, unknown>).flatMap((v) => (Array.isArray(v) ? v : [])).find((q) => q && typeof q === 'object' && 'k' in q && 'p' in q && 's' in q); Object.assign(old, { x: was.x - OX + 368, y: was.y - OY + 350 }); writeFileSync(file, JSON.stringify(raw));
  const m = town({ at: at + 60_000, purses: new Purses(money, () => at), chest: new Chest(file, () => at) }); { const q = m.enter('Ana').pot()!; expect(q.x).toBeCloseTo(was.x, 3); expect(q.y).toBeCloseTo(was.y, 3); }
});
