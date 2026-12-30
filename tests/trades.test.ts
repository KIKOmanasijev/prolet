import { expect, test } from 'vitest';
import { cleanHairKept } from '../server/barber.js';
import { cleanWork } from '../server/career.js';
import type { Kept } from '../server/purse.js';
import { Room } from '../server/room.js';
import { BACK, barbered, cutGrade, cutsFor, GROWN, SPEED, STYLES, withHair } from '../shared/barber.js';
import { CAREERS, RANKS, tradeOf, type CareerTold } from '../shared/careers.js';
import { OPENS as LEVELS, xpFor } from '../shared/levels.js';
import type { Look } from '../shared/look.js';
import { atWorkshop, blowGrade, FAULTS, mechaniced, mudGrade, needle, nutFits, NUTS, oilGrade, PARTS, POUR, SHARE, SWING } from '../shared/mechanic.js';
import { SHOP, TOOLS } from '../shared/online.js';
import { MAP, type Player, type ServerMsg } from '../shared/protocol.js';
import { CASH, fits, givenFor, GOODS, sumOf } from '../shared/seller.js';
import { stuck } from '../shared/solid.js';
import { CRAFTS, inShop, SHOPS, together, type Craft, type Duty } from '../shared/trade.js';
import { NEW_CAR, STATIONS } from '../shared/wreck.js';
import { buildWorld } from '../shared/world.js';

/* ---------- the rules ---------- */
test('every counter can be reached, and opens at the level that the list promises', () => {
  const w = buildWorld(); for (const c of CRAFTS) { const s = SHOPS[c]; expect(stuck(w, s.x, s.y), c).toBe(false); expect(inShop(c, s)).toBe(true); expect(CRAFTS.filter((q) => inShop(q, s, SHOPS[q].leaves))).toEqual([c]); }
  const at = (c: Craft) => LEVELS[tradeOf(CAREERS.indexOf(SHOPS[c].career))!.from - 1]; for (const c of CRAFTS) expect(at(c).release).toBe(9); expect(at('barber').text).toContain('бербер'); expect(at('mechanic').text).toContain('механичар'); expect(at('seller').text).toContain('Сетек'); expect(Math.hypot(SHOP.x - SHOPS.seller.x, SHOP.y - SHOPS.seller.y)).toBeGreaterThan(SHOP.near + SHOPS.seller.near);
  for (const c of CRAFTS) expect(tradeOf(CAREERS.indexOf(SHOPS[c].career))!.ranks).toHaveLength(RANKS.length); expect(STATIONS.filter((s) => atWorkshop(s.x, s.y)).length).toBe(2);
});
test('parts of one piece: the middle counts, a lost one is poor, two are a failure', () => { expect(together([0, 0, 0])).toBe(0); expect(together([0, 1, 0])).toBe(0); expect(together([0, 1])).toBe(1); expect(together([0, 0, 3])).toBe(2); expect(together([3, 0, 3])).toBe(3); expect(together([3])).toBe(3); });
test('hair: how close, in which order, and only what a barber may touch', () => {
  expect([3, 3.5, 4.2, 5.5, 6].map((v) => cutGrade(v, 3))).toEqual([0, 0, 1, 2, 3]); const cuts = [{ z: 0, to: 3 }, { z: 1, to: 6 }], k = (len: number[], slips = 0) => barbered({ cuts, len: [...len, 10, 10], slips });
  expect(k([3, 6])).toMatchObject({ g: 0 }); expect(k([3, 6], 1)).toMatchObject({ g: 1, why: 'не беше по ред' }); expect(k([0, 6])).toMatchObject({ g: 2 }); expect(k([0, 6]).why).toContain('прекратко'); expect(k([10, 10])).toMatchObject({ g: 3 });
  const l: Look = [3, 1, 2, 4, 5, 1, 1, 0]; expect(withHair(l, [2, 5, 0])).toEqual([3, 2, 5, 4, 5, 0, 1, 0]); expect(withHair([0, 1, 2, 0, 0, 0, 0, 1], [2, 2, 1])[5]).toBe(0); for (const s of STYLES) expect(cutsFor(s, true)).toHaveLength(4); expect(STYLES).not.toContain(4); expect(STYLES).not.toContain(6);
  expect(cleanHairKept(undefined)).toBeUndefined(); expect(cleanHairKept({ old: [1, 2, 0], until: 5 })).toEqual({ old: [1, 2, 0], until: 5 }); for (const v of [{}, 'x', { old: [99, 0, 0], until: 5 }, { old: [1, 1, 1], until: 'x' }, { old: [1, 1, 1] }]) expect(cleanHairKept(v)).toBeUndefined();
});
test('nuts crosswise, the needle, oil, mud, and a fault for every sentence', () => {
  expect(nutFits([], 3)).toBe(true); expect(nutFits([0], 1)).toBe(false); expect(nutFits([0], 4)).toBe(false); expect(nutFits([0], 2)).toBe(true); expect(nutFits([0, 2], 0)).toBe(false);
  for (let a = 0; a < NUTS; a++) for (const step of [2, 3]) { const done = [a]; while (done.length < NUTS) { const n = (done.at(-1)! + step) % NUTS; expect(nutFits(done, n)).toBe(true); done.push(n); } }
  expect(blowGrade(SWING / 4, 1)).toBe(0); expect(blowGrade(0, 0.5)).toBe(2); expect(blowGrade(0, 0.9)).toBe(3); expect([0.6, 0.68, 0.75, 0.9].map((v) => oilGrade(v, 0.6))).toEqual([0, 1, 2, 3]); expect([0, 2, 5, 12].map(mudGrade)).toEqual([0, 1, 2, 3]);
  expect(new Set(FAULTS.map(([, p]) => p)).size).toBe(PARTS.length); expect(mechaniced(['nuts', 'wash'], [0, 2]).why).toBe('остана кал');
});
test('change: always some, always possible with what is in the till', () => {
  for (let n = 100; n < 60_000; n += 137) { let due = givenFor(n) - n; expect(due).toBeGreaterThan(0); const taps: number[] = []; CASH.forEach((c, i) => { while (due >= c) { due -= c; taps.push(i); } }); expect(taps.length).toBeLessThan(25); expect(sumOf(taps)).toBe(givenFor(n) - n); }
  for (const bad of [[], [9], [-1], [0.5], 'x', Array(50).fill(1)]) expect(sumOf(bad)).toBeNull(); for (const g of GOODS) expect(g.says.length).toBeGreaterThan(1);
});

/* ---------- in town ---------- */
class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
type Graded = Extract<CareerTold, { t: 'graded' }>;
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
function town() {
  let clock = Date.UTC(2026, 11, 30, 9), seed = 7; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; };
  const room = new Room('a', () => {}, () => [], () => clock, dice), wait = (s: number) => { for (let i = 0; i < Math.round(s * 20); i++) { clock += 50; room.drive(); } };
  const enter = (name: string, craft: Craft, rank = 1, look: number[] = [2, 1, 3, 4, 1, 1, 1, 0], purse = name) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(purse)), k = CAREERS.indexOf(SHOPS[craft].career), s = SHOPS[craft]; u.xp = Math.max(u.xp, xpFor(45)); u.work ??= cleanWork({ on: [k], r: CAREERS.map((_, i) => (i === k ? rank : 0)), s: CAREERS.map((_, i) => (i === k ? RANKS[rank - 1] * 100 : 0)) });
    const hello = (more = {}) => room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(purse), name, look, x: s.x, y: s.y, dir: 0, ...more })); hello();
    const say = (m: object) => room.message(c, JSON.stringify(m)), all = <T extends ServerMsg['t']>(t: T) => c.got.filter((m) => m.t === t) as Extract<ServerMsg, { t: T }>[], id = all('welcome')[0].id;
    const a = {
      c, u, id, k, hello, say, all, me: () => room.players().find((p) => p.id === id) as Player, duty: () => all('trade').filter((m) => 'n' in m).at(-1) as Duty & { n: number }, do: (what: string, more = {}) => say({ t: 'trade', c: craft, do: what, n: a.duty()?.n, ...more }),
      go: (x: number, y: number) => say({ t: 'move', x, y, d: 0, m: false }), graded: () => all('graded') as Graded[], notes: () => all('note').map((m) => m.text).join(' | '), take: () => { a.do('take'); a.ready(); }, ready: () => { for (let i = 0; i < 400 && a.duty().wait !== undefined; i++) wait(0.1); expect(a.duty().task).toBeDefined(); },
      /** the clipper on this place for so long */ cut: (z: number, s: number) => { a.do('down', { i: z }); wait(s); a.do('up', { s }); },
      /** a whole head; `off`: so much too long */ trim: (off = 0) => { const d = a.duty(); if (d.c !== 'barber') throw new Error(); for (const { z, to } of d.task!.cuts) a.cut(z, (GROWN - to - off) / SPEED); a.do('done'); },
      /** every step of a car */ fix: (good = true) => { const n = a.duty().n; for (let i = 0; i < 40 && a.duty().n === n && a.duty().task; i++) { const d = a.duty(); if (d.c !== 'mechanic') throw new Error(); const q = d.task!.now; wait(0.2); if (q.k === 'wash') { if (good) a.do('wipe', { o: q.mud }); else { a.do('wipe', { o: [] }); a.do('done'); } } else if (q.k === 'nuts') a.do('nut', { i: good ? (((q.done.at(-1) ?? -2) + 2) % NUTS) : q.done.length ? (q.done[0] + 1) % NUTS : 0 }); else if (q.k === 'dents') { let s = (q.at + 200) / 1000; if (good) { const mid = q.mids[q.hits.length]; let w = 0; while (Math.abs(needle(s) - mid) > 0.1 && w < 4) { s += 0.05; w += 0.05; } wait(w); } else { const mid = q.mids[q.hits.length]; let w = 0; while (Math.abs(needle(s) - mid) < 0.9 && w < 4) { s += 0.05; w += 0.05; } wait(w); } a.do('hit', { s }); } else if (q.k === 'fault') a.do('part', { i: good ? (FAULTS.find(([t]) => t === q.say)![1]) : q.parts.find((p) => !q.off.includes(p) && p !== FAULTS.find(([t]) => t === q.say)![1]) }); else { const s = (good ? q.line : 0.05) / POUR; a.do('down'); wait(s); a.do('up', { s }); } } },
      /** the whole sale */ sell: () => { let d = a.duty(); if (d.c !== 'seller') throw new Error(); d.task!.needs.forEach((n) => { const q = a.duty() as typeof d; a.do('give', { i: (q as Extract<Duty, { c: 'seller' }>).task!.boxes.findIndex((b) => fits(b, n) && !b.sold) }); }); d = a.duty(); const t = (d as Extract<Duty, { c: 'seller' }>).task!.till!; let due = t.given - t.den; const o: number[] = []; CASH.forEach((v, i) => { while (due >= v) { due -= v; o.push(i); } }); a.do('change', { o }); },
    }; return a;
  };
  const car = (who: ReturnType<typeof enter>, dents = 1) => { const p = who.me(), c = (room as any).cars[12], s = STATIONS.find((q) => atWorkshop(q.x, q.y))!; Object.assign(c, { x: s.x + 2, y: s.y, v: 0 }); Object.assign(p, { car: 12, carSeat: 0, x: c.x, y: c.y }); (room as any).wrecks.all.set(12, { d: [dents, dents, 0, 0], fuel: 0.5, at: clock }); return c; };
  return { room, enter, wait, car, dents: () => (room as any).wrecks.of(12).d as number[], cost: () => { const d = (room as any).wrecks.of(12).d as number[]; return Math.ceil(Math.min(1, d.reduce((x, y) => x + y, 0) / 2.4) * NEW_CAR); }, now: () => clock };
}

test('a haircut: great when it is as they said, worse in the wrong order or too short, and nobody is faster than the clock', () => {
  const { enter, wait, now } = town(), t = now(), a = enter('Ana', 'barber'); a.take(); expect(a.me().trade).toBe('barber'); const had = a.u.coins; wait(20); a.trim(); expect(a.graded().at(-1)).toMatchObject({ c: a.k, g: 0, den: 70 }); expect(a.u.coins).toBe(had + 70);
  a.ready(); const d = a.duty() as Extract<Duty, { c: 'barber' }>; a.do('down', { i: d.task!.cuts[1].z }); a.trim(); expect(a.graded().at(-1)).toMatchObject({ g: 1 }); expect(a.graded().at(-1)!.why).toContain('по ред');
  a.ready(); a.trim(-6); expect(a.graded().at(-1)!.g).toBeGreaterThan(1); expect(a.graded().at(-1)!.why).toContain('прекратко'); for (let i = 0; i < 12; i++) { a.ready(); a.trim(); } expect(a.u.coins - had).toBeLessThanOrEqual(140 * ((now() - t) / 60_000 + 0.5) + 15);
});
test('a browser cannot say that it let go in time', () => { const { enter, wait } = town(), a = enter('Ana', 'barber'); a.take(); const z = (a.duty() as Extract<Duty, { c: 'barber' }>).task!.cuts[0].z; a.do('down', { i: z }); wait(3); a.do('up', { s: 1 }); expect((a.duty() as Extract<Duty, { c: 'barber' }>).task!.len[z]).toBeCloseTo(GROWN - 3 * SPEED, 0); });
test('a slow barber costs a grade, a very slow one the customer; before the first cut leaving is free, after it poor', () => {
  const { enter, wait } = town(), a = enter('Ana', 'barber'); a.take(); wait(SHOPS.barber.patience / 1000 + 1); a.trim(); expect(a.graded().at(-1)).toMatchObject({ g: 1 }); expect(a.graded().at(-1)!.why).toContain('долго'); a.ready(); a.cut(((a.duty() as Extract<Duty, { c: 'barber' }>).task!.cuts[0]).z, 1); wait(SHOPS.barber.patience / 500); expect(a.graded().at(-1)).toMatchObject({ g: 3, den: 0 });
  a.ready(); const n = a.graded().length; a.do('leave'); expect(a.graded()).toHaveLength(n); expect(a.me().trade).toBeUndefined(); wait(1); a.take(); a.do('down', { i: ((a.duty() as Extract<Duty, { c: 'barber' }>).task!.cuts[0]).z }); wait(1); a.go(SHOPS.barber.x - 8, SHOPS.barber.y); wait(0.2); expect(a.me().trade).toBeUndefined(); expect(a.graded().at(-1)).toMatchObject({ g: 2, den: 0 });
});
test('no look changes without a yes; with it only the hair, only when it went well, and the old one comes back exactly', () => {
  const { room, enter, wait, now } = town(), a = enter('Ana', 'barber', 2), b = enter('Bojan', 'barber'), old = [...b.me().look], coins = b.u.coins; a.take(); wait(2);
  // The barber cannot do anything to somebody who did not ask
  a.do('want', { o: [2, 3, 0] }); expect(b.me().look).toEqual(old); expect(a.me().look[1]).toBe(1);
  a.trim(); b.do('want', { o: [2, 3, 0] }); expect(b.all('trade').at(-1)).toMatchObject({ served: { c: 'barber', by: 'Ana' } }); expect(b.me().look).toEqual(old); a.ready(); expect(a.duty()).toMatchObject({ who: 'Bojan', real: true }); const d = a.duty() as Extract<Duty, { c: 'barber' }>; expect(d.task!.cuts).toHaveLength(4); wait(5); a.trim(); expect(a.graded().at(-1)!.g).toBe(0);
  expect(b.me().look).toEqual([2, 2, 3, 4, 1, 0, 1, 0]); expect(b.u.coins).toBe(coins); expect(b.u.hair).toMatchObject({ old: [1, 3, 1] }); expect(b.all('trade').at(-1)).toMatchObject({ hair: [2, 3, 0], old: BACK });
  // A second one by the house: the hair from before the first is still the old one
  a.do('leave'); wait(1); b.do('want', { o: [0, 3, 0] }); expect(b.me().look[1]).toBe(0); b.do('old'); expect(b.me().look).toEqual(old); expect(b.u.hair).toBeUndefined(); b.do('old'); expect(b.me().look).toEqual(old);
  wait(3); b.do('want', { o: [3, 3, 1] }); expect(b.me().look[1]).toBe(3); b.u.hair!.until = now() - 1; wait(1); b.do('old'); expect(b.me().look[1]).toBe(3); expect(room.players().find((p) => p.id === a.id)!.look[1]).toBe(1);
});
test('a failed cut, a change of mind and a barber who leaves all leave the hair alone', () => {
  const { enter, wait } = town(), a = enter('Ana', 'barber', 2), b = enter('Bojan', 'barber'), old = [...b.me().look]; a.take(); const ask = () => { wait(2); b.do('want', { o: [2, 3, 0] }); for (let i = 0; i < 400 && !(a.duty().real && a.duty().task); i++) { if (a.duty().task && !a.duty().real) a.trim(); wait(0.1); } expect(a.duty().who).toBe('Bojan'); };
  ask(); const cuts = (a.duty() as Extract<Duty, { c: 'barber' }>).task!.cuts; a.do('down', { i: cuts[1].z }); wait(1); for (const c of cuts) a.cut(c.z, c.to ? 5 : 0.2); a.do('done'); expect(a.graded().at(-1)!.g).toBe(3); expect(b.me().look).toEqual(old); expect(b.notes()).toContain('остана иста');
  ask(); const n = a.graded().length; b.do('no'); expect(a.graded()).toHaveLength(n); expect(b.me().look).toEqual(old); expect(a.duty().wait).toBeDefined(); ask(); a.cut(cuts[0].z, 1); a.do('leave'); expect(b.me().look).toEqual(old); expect(b.all('trade').at(-1)).toMatchObject({ served: null });
});
test('colours only from somebody who has learned them, no beard from nowhere, and nobody serves themselves', () => {
  const { enter, wait } = town(), a = enter('Ana', 'barber', 2), b = enter('Bojan', 'barber', 1, [2, 1, 3, 4, 1, 0, 1, 0]); a.take(); b.do('want', { o: [1, 5, 0] }); expect(b.me().look[2]).toBe(3); expect(b.notes()).toContain('Боја'); wait(1); b.do('want', { o: [2, 3, 1] }); expect(b.me().look[1]).toBe(1); for (const o of [null, [4, 3, 0], [99, 0, 0], [1, 2], 'x']) { wait(1); b.do('want', { o }); } expect(b.me().look.slice(0, 6)).toEqual([2, 1, 3, 4, 1, 0]);
  const twin = enter('Vera', 'barber', 1, [2, 1, 3, 4, 1, 0, 1, 0], 'Ana'); twin.do('want', { o: [2, 3, 0] }); expect(twin.all('trade').some((m) => 'served' in m)).toBe(false); expect(a.duty().real).toBeUndefined();
});

test('a car of the town: well done, badly done, and the workshop pays by the clock', () => {
  for (const rank of [1, 2, 3, 4]) { const { enter, wait } = town(), a = enter('Ana', 'mechanic', rank); a.take(); wait(20); a.fix(); expect(a.graded().at(-1), `rank ${rank}`).toMatchObject({ c: a.k, g: 0 }); a.ready(); a.fix(false); expect(a.graded().at(-1)!.g, `rank ${rank}`).toBe(3); expect(a.graded().at(-1)!.den).toBe(0); }
});
test('a real car: never more than today, 60 % for the mechanic, the rest for the town', () => {
  const { room, enter, wait, car, dents, cost } = town(), a = enter('Ana', 'mechanic', 2), b = enter('Bojan', 'mechanic'); b.u.coins = 1000; a.take(); car(b); const price = cost(), chest = room.chest.read().coins; b.do('ask'); expect(b.u.coins).toBe(1000); expect(dents()[0]).toBe(1); a.do('leave'); wait(1); a.take(); b.do('ask');
  for (let i = 0; i < 300 && !(a.duty().real && a.duty().task); i++) { if (a.duty().task && !a.duty().real) a.fix(); wait(0.1); } expect(a.duty()).toMatchObject({ who: 'Bojan', real: true }); const had = a.u.coins; a.fix(); const g = a.graded().at(-1)!; expect(g.g).toBe(0); expect(1000 - b.u.coins).toBe(price); expect(a.u.coins - had - g.den).toBe(Math.round(price * SHARE)); expect(room.chest.read().coins - chest).toBe(price - Math.round(price * SHARE)); expect(dents()).toEqual([0, 0, 0, 0]);
});
test('a bad repair costs nothing, and whoever drives away owes nothing', () => {
  const { enter, wait, car, dents } = town(), a = enter('Ana', 'mechanic', 2), b = enter('Bojan', 'mechanic'); b.u.coins = 1000; a.take(); const c = car(b), real = () => { wait(1.5); b.do('ask'); for (let i = 0; i < 400 && !(a.duty().real && a.duty().task); i++) { if (a.duty().task && !a.duty().real) a.fix(); wait(0.1); } expect(a.duty().real).toBe(true); };
  real(); a.fix(false); expect(a.graded().at(-1)!.g).toBe(3); expect(b.u.coins).toBe(1000); expect(dents()[0]).toBe(1); real(); const n = a.graded().length; c.x += 40; wait(0.2); expect(a.duty().wait).toBeDefined(); expect(a.graded()).toHaveLength(n); expect(b.u.coins).toBe(1000); expect(a.notes()).toContain('Не е до тебе');
});
test('two who mend for each other in a circle only lose money, apart from the wage of the clock', () => {
  const { enter, wait, car } = town(), a = enter('Ana', 'mechanic', 2), b = enter('Bojan', 'mechanic', 2); a.u.coins = b.u.coins = 5000; let wages = 0, sum = 10_000;
  for (const [m, d] of [[a, b], [b, a]] as const) { m.do('take'); car(d); wait(1); d.do('ask'); for (let i = 0; i < 300 && !(m.duty().real && m.duty().task); i++) wait(0.1); m.fix(); wages += m.graded().at(-1)!.den; m.do('leave'); Object.assign(d.me(), { car: null, carSeat: null, x: SHOPS.mechanic.x, y: SHOPS.mechanic.y }); wait(1); const now = a.u.coins + b.u.coins - wages; expect(now).toBeLessThan(sum); sum = now; }
});

test('behind the counter: the right box, the right change; too much is poor, three wrong boxes are the end', () => {
  for (const rank of [1, 2, 3, 4]) { const { enter, wait } = town(), a = enter('Ana', 'seller', rank); a.take(); for (let i = 0; i < 6; i++) { const d = a.duty() as Extract<Duty, { c: 'seller' }>; for (const n of d.task!.needs) expect(d.task!.boxes.filter((b) => fits(b, n))).toHaveLength(1); wait(10); a.sell(); expect(a.graded().at(-1), `rank ${rank}`).toMatchObject({ c: a.k, g: 0 }); a.ready(); } }
  const { enter } = town(), a = enter('Ana', 'seller'); a.take(); const at = () => (a.duty() as Extract<Duty, { c: 'seller' }>).task!, right = () => at().boxes.findIndex((b) => fits(b, at().needs[0])); a.do('give', { i: right() }); a.do('change', { o: [0, 0, 0] }); expect(a.graded().at(-1)).toMatchObject({ g: 2 }); expect(a.graded().at(-1)!.why).toContain('повеќе');
  a.ready(); const no = at().boxes.map((_, i) => i).filter((i) => i !== right()); for (const i of no.slice(0, 3)) a.do('give', { i }); expect(a.graded().at(-1)).toMatchObject({ g: 3, den: 0 }); a.ready(); a.do('give', { i: right() }); a.do('change', { o: [8] }); expect(at().says).toContain('фалат'); const t = at().till!; let due = t.given - t.den; const o: number[] = []; CASH.forEach((v, i) => { while (due >= v) { due -= v; o.push(i); } }); a.do('change', { o }); expect(a.graded().at(-1)).toMatchObject({ g: 1 });
});
test('a tool costs what it always did and is there at once; a seller of rank 5 wraps it', () => {
  const { enter, wait } = town(), a = enter('Ana', 'seller', 5), b = enter('Bojan', 'seller'); b.u.coins = 10_000; a.take(); b.go(SHOP.x, SHOP.y); wait(1); const it = CAREERS.indexOf('it'); b.say({ t: 'it', do: 'tool', c: it, v: [1] }); expect(b.u.coins).toBe(10_000 - TOOLS[0].price); expect(b.u.work!.t[it]).toBe(1);
  wait(1); a.sell(); a.ready(); expect(a.duty()).toMatchObject({ who: 'Bojan', real: true }); wait(20); const had = a.u.coins; a.sell(); expect(a.graded().at(-1)).toMatchObject({ g: 0 }); expect(a.u.coins - had).toBeLessThanOrEqual(Math.round(155 * 1.4)); expect(b.u.coins).toBe(10_000 - TOOLS[0].price); expect(b.notes()).toContain('Со среќа');
});

test('one job at a time, and prison ends it without a mark', () => {
  const { room, enter, wait } = town(), a = enter('Ana', 'barber'); a.take(); a.cut((a.duty() as Extract<Duty, { c: 'barber' }>).task!.cuts[0].z, 1); expect((room as any).trades.working(a.id)).toBe(true); wait(1); a.do('take', { c: 'seller' }); expect(a.duty().c).toBe('barber'); const n = a.graded().length;
  (room as any).trades.drop(a.id); wait(0.5); expect(a.graded()).toHaveLength(n); expect(a.me().trade).toBeUndefined(); expect(a.duty().n).toBe(-1);
  a.u.xp = xpFor(3); wait(2); a.do('take'); expect(a.duty().n).toBe(-1); expect(a.notes()).toContain('ниво 7'); a.u.xp = xpFor(9); a.u.work!.o[a.k] = Date.UTC(2027, 1, 1); wait(2); a.do('take'); expect(a.duty().n).toBe(-1); expect(a.notes()).toContain('на одмор');
});
test('a line that breaks is nobody’s fault, and nonsense does nothing', () => {
  const { room, enter, wait } = town(), a = enter('Ana', 'barber'); a.take(); a.cut((a.duty() as Extract<Duty, { c: 'barber' }>).task!.cuts[0].z, 1); room.closed(a.c); wait(5); a.hello({ again: true }); wait(0.2); expect(a.duty().task).toBeDefined(); a.trim(); expect(a.graded()).toHaveLength(1);
  for (const m of [{}, { c: 'x', do: 'take' }, { c: '__proto__', do: 'down' }, { c: 'barber', do: 'down', i: 99 }, { c: 'barber', do: 'up', s: 'x' }, { c: 'mechanic', do: 'wipe', o: 7 }, { c: 'seller', do: 'change', o: [1e9] }]) { wait(1); a.say({ t: 'trade', n: a.duty().n, ...m }); } expect(a.graded()).toHaveLength(1);
});
