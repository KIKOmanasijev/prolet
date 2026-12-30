import { expect, test } from 'vitest';
import { cleanBag, count, holds, openBag, wears } from '../server/bag.js';
import type { Kept } from '../server/purse.js';
import { Together, type Folk } from '../server/together.js';
import { PRICES } from '../shared/jobs.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { beats, cannot, FULL, THINK, WAITS } from '../shared/together.js';
import { OX, OY, STATION } from '../shared/world.js';

const player = (id: string, x: number, y: number): Player => ({ id, name: id, look: [0, 0, 0, 0, 0, 0, 0, 0], x, y, dir: 0, moving: false, table: null, seat: null, mic: false, drink: null, since: 0 });
const purse = (coins: number, bag: Kept['bag'] = {}, xp = 60): Kept => ({ coins, xp, drinks: PRICES.map(() => 0), seen: 0, bag });
function town(...folk: [string, Kept | undefined][]) {
  let clock = 1_000_000; const got = new Map<string, ServerMsg[]>(), all = new Map<string, Folk>();
  folk.forEach(([id, k], i) => { all.set(id, { p: player(id, OX - 30 + i, OY - 6), here: true, purse: k }); got.set(id, []); });
  const seats = { free: 1 };
  const blocks = new Set<string>(), t = new Together({
    blocked: (by, whom) => blocks.has(`${by} ${whom}`),
    now: () => clock, dice: () => 0.5, who: (id) => all.get(id as string), tell: (id, m) => { got.get(id)?.push(m); },
    near: (_, m) => { for (const l of got.values()) l.push(m); },
    pay: (id, den, xp) => { const k = all.get(id)?.purse; if (k) { k.coins = Math.max(0, k.coins + den); k.xp += xp; } }, bag: () => {}, held: () => false,
    seat: (id, table) => { if (!seats.free) return false; seats.free--; all.get(id)!.p.table = table; return true; }, ride: (id, car) => { all.get(id)!.p.car = car; return true; }, drink: (id, d) => { all.get(id)!.p.drink = d; },
  });
  const of = <K extends ServerMsg['t']>(id: string, k: K) => got.get(id)!.filter((m) => m.t === k) as Extract<ServerMsg, { t: K }>[];
  return { t, blocks, all, got, of, seats, wait: (ms: number) => { clock += ms; t.tick(); }, late: (ms: number) => { clock += ms; }, n: (id: string) => of(id, 'offer').at(-1)!.n, coins: () => [...all.values()].map((f) => f.purse?.coins) };
}

test('money goes from one to the other, once, and only what is there', () => {
  const w = town(['ana', purse(300, {}, 4000)], ['bojan', purse(50)]), give = (den: unknown, to: unknown = 'bojan') => { w.late(2000); w.t.act('ana', { what: 'money', to, den }); };
  give(100); expect(w.coins()).toEqual([200, 150]); expect(w.of('bojan', 'note').at(-1)!.text).toMatch(/100/); expect(w.of('bojan', 'act').at(-1)).toMatchObject({ what: 'give', a: 'ana', b: 'bojan' });
  for (const bad of [0, -50, 1.5, NaN, Infinity, '50', null, undefined, 201, 5001, 1e9, [50], {}]) give(bad); expect(w.coins()).toEqual([200, 150]);
  for (const to of ['ana', 'nobody', 7, null, '__proto__']) give(10, to); expect(w.coins()).toEqual([200, 150]);
  give(200); expect(w.coins()).toEqual([0, 350]); give(1); expect(w.coins()).toEqual([0, 350]);
});
test('a double click is one gift', () => {
  const w = town(['ana', purse(300)], ['bojan', purse(0)]); for (let i = 0; i < 5; i++) w.t.act('ana', { what: 'money', to: 'bojan', den: 50 }); expect(w.coins()).toEqual([250, 50]);
});
test('nothing to somebody far away, gone, without a purse, or to myself in another tab', () => {
  const mine = purse(300), w = town(['ana', mine], ['bojan', purse(0)], ['tab', mine], ['old', undefined]), give = (to: string) => { w.late(2000); w.t.act('ana', { what: 'money', to, den: 50 }); };
  w.all.get('bojan')!.p.x += 20; give('bojan'); w.all.get('bojan')!.p.x -= 20; w.all.get('bojan')!.here = false; give('bojan'); give('tab'); give('old'); expect(w.coins()).toEqual([300, 0, 300, undefined]); expect(w.of('ana', 'note')).toHaveLength(4);
  w.all.get('ana')!.here = false; w.all.get('bojan')!.here = true; give('bojan'); expect(w.coins()[1]).toBe(0);
});
test('newcomers cannot hand on all their first money', () => {
  const w = town(['ana', purse(1000, {}, 0)], ['bojan', purse(0)]), give = (den: number) => { w.late(2000); w.t.act('ana', { what: 'money', to: 'bojan', den }); }, last = () => w.of('ana', 'note').at(-1)!.text;
  for (let i = 0; i < 5; i++) give(45); expect(w.coins()).toEqual([910, 90]); w.late(86_400_000); for (let i = 0; i < 5; i++) give(45); expect(w.coins()).toEqual([820, 180]); expect(last()).toMatch(/остануваат 10 ден|денес уште 10/); w.late(86_400_000); give(45); expect(w.coins()).toEqual([820, 180]); expect(last()).toMatch(/вкупно 200/);
});
test('below level 10 a hundred a day goes out, also in many small gifts; from level 10 on there is no limit', () => {
  const w = town(['ana', purse(9000, {}, 3999)], ['bojan', purse(0)]), give = (den: number) => { w.late(2000); w.t.act('ana', { what: 'money', to: 'bojan', den }); }, last = () => w.of('ana', 'note').at(-1)!.text;
  give(101); expect(w.coins()[1]).toBe(0); for (let i = 0; i < 9; i++) give(30); expect(w.coins()[1]).toBe(90); expect(last()).toMatch(/денес уште 10/); give(10); give(1); expect(w.coins()[1]).toBe(100); expect(last()).toMatch(/Утре пак/);
  w.late(86_400_000); give(100); expect(w.coins()[1]).toBe(200); w.all.get('ana')!.purse!.xp = 4000; give(5000); expect(w.coins()[1]).toBe(5200);
});

test('a thing has one owner at any time', () => {
  const w = town(['ana', purse(0, { donut: 1 })], ['bojan', purse(0)], ['vesna', purse(0)]), [a, b, v] = ['ana', 'bojan', 'vesna'].map((id) => w.all.get(id)!.purse!), sum = () => [a, b, v].reduce((n, k) => n + count(k, 'donut'), 0);
  w.t.act('ana', { what: 'thing', to: 'bojan', item: 'donut' }); const n = w.n('bojan'); expect([count(a, 'donut'), count(b, 'donut')]).toEqual([1, 0]);
  w.t.reply('vesna', { n, yes: true }); w.t.reply('ana', { n, yes: true }); expect(count(b, 'donut')).toBe(0); // only the one who was asked
  w.t.reply('bojan', { n, yes: true }); w.t.reply('bojan', { n, yes: true }); w.t.reply('bojan', { n, yes: false }); expect([count(a, 'donut'), count(b, 'donut'), sum()]).toEqual([0, 1, 1]);
  w.t.act('ana', { what: 'thing', to: 'bojan', item: 'donut' }); expect(w.of('bojan', 'offer')).toHaveLength(1); // nothing left to offer
  // Eaten while the other one was thinking
  w.t.act('bojan', { what: 'thing', to: 'vesna', item: 'donut' }); delete b.bag!.donut; w.t.reply('vesna', { n: w.n('vesna'), yes: true }); expect(sum()).toBe(0);
});
test('offering the same thing to two people gives it to one', () => {
  const w = town(['ana', purse(0, { gift: 1 })], ['bojan', purse(0)], ['vesna', purse(0)]);
  w.t.act('ana', { what: 'thing', to: 'bojan', item: 'gift' }); const n = w.n('bojan'); w.t.act('ana', { what: 'thing', to: 'vesna', item: 'gift' }); expect(w.of('bojan', 'offered').at(-1)).toMatchObject({ n, how: 'gone' });
  w.t.reply('bojan', { n, yes: true }); w.t.reply('vesna', { n: w.n('vesna'), yes: true }); expect(['ana', 'bojan', 'vesna'].map((id) => count(w.all.get(id)!.purse, 'gift'))).toEqual([0, 0, 1]);
});
test('a full bag, a second hat, a no, a disconnect: everything stays where it was', () => {
  const w = town(['ana', purse(0, { donut: 2, santa: 1 })], ['bojan', purse(0, { donut: FULL, santa: 1 })]), kept = () => ['ana', 'bojan'].map((id) => JSON.stringify(w.all.get(id)!.purse!.bag)), was = kept();
  w.t.act('ana', { what: 'thing', to: 'bojan', item: 'donut' }); w.t.act('ana', { what: 'thing', to: 'bojan', item: 'santa' }); expect(w.of('bojan', 'offer')).toHaveLength(0); expect(kept()).toEqual(was);
  w.all.get('bojan')!.purse!.bag = {}; const now = kept();
  w.t.act('ana', { what: 'thing', to: 'bojan', item: 'donut' }); w.t.reply('bojan', { n: w.n('bojan'), yes: false }); expect(w.of('ana', 'offered').at(-1)!.how).toBe('no'); expect(kept()).toEqual(now);
  w.t.act('ana', { what: 'thing', to: 'bojan', item: 'donut' }); expect(w.of('bojan', 'offer')).toHaveLength(1); // not again right away
  w.wait(9000); w.t.act('ana', { what: 'thing', to: 'bojan', item: 'donut' }); w.all.get('ana')!.here = false; w.t.reply('bojan', { n: w.n('bojan'), yes: true }); expect(kept()).toEqual(now); expect(w.of('bojan', 'offered').at(-1)!.how).toBe('gone');
  w.all.get('ana')!.here = true; w.t.act('ana', { what: 'thing', to: 'bojan', item: 'donut' }); const n = w.n('bojan'); w.t.left('ana'); w.all.delete('ana'); w.t.reply('bojan', { n, yes: true }); expect(count(w.all.get('bojan')!.purse, 'donut')).toBe(0);
  for (const item of ['laptop', 'gold', undefined, 5, 'constructor']) w.t.act('bojan', { what: 'thing', to: 'ana', item });
});

test('ask, answer, time out', () => {
  const w = town(['ana', purse(0)], ['bojan', purse(0)]);
  w.t.act('ana', { what: 'dance', to: 'bojan' }); w.t.act('ana', { what: 'dance', to: 'bojan' }); expect(w.of('bojan', 'offer')).toHaveLength(1); expect(w.of('bojan', 'act')).toHaveLength(0);
  w.t.reply('bojan', { n: w.n('bojan'), yes: true }); expect(w.of('ana', 'act').at(-1)).toMatchObject({ what: 'dance', a: 'ana', b: 'bojan' });
  w.t.act('ana', { what: 'hug', to: 'bojan' }); const n = w.n('bojan'); w.wait(WAITS + 1); expect(w.of('ana', 'offered').at(-1)).toMatchObject({ n, how: 'late' }); w.t.reply('bojan', { n, yes: true }); expect(w.of('ana', 'act')).toHaveLength(1);
  // Late, before the next tick saw it
  w.t.act('ana', { what: 'hug', to: 'bojan' }); w.late(WAITS + 1); w.t.reply('bojan', { n: w.n('bojan'), yes: true }); expect(w.of('ana', 'act')).toHaveLength(1);
  // Both ask for the same
  w.t.act('ana', { what: 'shake', to: 'bojan' }); w.t.act('bojan', { what: 'shake', to: 'ana' }); expect(w.of('ana', 'act').at(-1)!.what).toBe('shake'); expect(w.of('bojan', 'offered').at(-1)!.how).toBe('yes');
  // Walked away before the yes
  w.t.act('ana', { what: 'hug', to: 'bojan' }); w.all.get('ana')!.p.x -= 30; w.t.reply('bojan', { n: w.n('bojan'), yes: true }); expect(w.of('ana', 'act')).toHaveLength(2);
  for (const m of [{}, { n: 'x' }, { n: {}, yes: true }, { n: -1, yes: true }]) w.t.reply('bojan', m); for (const m of [{}, { what: 'kick', to: 'bojan' }, { what: 'toString', to: 'bojan' }, { what: 'hug' }]) w.t.act('ana', m);
});
test('blocked people get no answer, and nobody is told', () => {
  const w = town(['ana', purse(100)], ['bojan', purse(0)]); w.blocks.add('bojan ana'); w.t.block('bojan', { id: 'ana', on: true });
  w.t.act('ana', { what: 'hug', to: 'bojan' }); expect(w.of('ana', 'offer')).toHaveLength(1); expect(w.of('bojan', 'offer')).toHaveLength(0); w.t.reply('bojan', { n: w.n('ana'), yes: true }); w.wait(WAITS + 1); expect(w.of('ana', 'offered').at(-1)!.how).toBe('late');
  w.t.act('ana', { what: 'money', to: 'bojan', den: 10 }); w.t.act('ana', { what: 'wave', to: 'bojan' }); expect(w.coins()).toEqual([100, 0]); expect(w.of('bojan', 'act').at(-1)!.b).toBeUndefined();
  w.blocks.clear(); w.t.act('ana', { what: 'hug', to: 'bojan' }); expect(w.of('bojan', 'offer')).toHaveLength(1);
});
test('a coffee is paid when it is taken, and only once', () => {
  const w = town(['ana', purse(100)], ['bojan', purse(0)]); w.t.act('ana', { what: 'drink', to: 'bojan', drink: 0 }); expect(w.of('bojan', 'offer')).toHaveLength(0); // not out here
  for (const id of ['ana', 'bojan']) Object.assign(w.all.get(id)!.p, { x: STATION.x, y: STATION.y + 1 });
  w.t.act('ana', { what: 'drink', to: 'bojan', drink: 7 }); w.t.act('ana', { what: 'drink', to: 'bojan', drink: 99 }); expect(w.of('bojan', 'offer')).toHaveLength(0);
  w.t.act('ana', { what: 'drink', to: 'bojan', drink: 0 }); expect(w.coins()).toEqual([100, 0]); const n = w.n('bojan'); w.t.reply('bojan', { n, yes: true }); w.t.reply('bojan', { n, yes: true }); expect(w.coins()).toEqual([100 - PRICES[0], 0]); expect(w.all.get('bojan')!.p.drink).toBe(0);
  w.t.act('ana', { what: 'drink', to: 'bojan', drink: 0 }); w.all.get('ana')!.purse!.coins = 5; w.t.reply('bojan', { n: w.n('bojan'), yes: true }); expect(w.coins()).toEqual([5, 0]);
});
test('rock, paper, scissors', () => {
  expect([beats(1, 0), beats(0, 2), beats(2, 1), beats(0, 1), beats(2, 2)]).toEqual([1, 1, 1, -1, 0]);
  const w = town(['ana', purse(0)], ['bojan', purse(0)], ['vesna', purse(0)]); w.t.act('ana', { what: 'rps', to: 'bojan' }); w.t.reply('bojan', { n: w.n('bojan'), yes: true });
  const n = w.of('ana', 'duel')[0].n; w.t.pick('vesna', { n, hand: 1 }); w.t.pick('ana', { n, hand: 7 }); w.t.pick('ana', { n, hand: 1 }); w.t.pick('ana', { n, hand: 2 }); expect(w.of('ana', 'act')).toHaveLength(0); // no changing one's mind
  w.t.pick('bojan', { n, hand: 0 }); expect(w.of('vesna', 'act')[0]).toMatchObject({ what: 'rps', v: [1, 0] });
  w.t.act('ana', { what: 'rps', to: 'bojan' }); w.t.reply('bojan', { n: w.n('bojan'), yes: true }); w.t.pick('ana', { n: w.of('ana', 'duel')[1].n, hand: 0 }); w.wait(THINK + 2000); expect(w.of('ana', 'act')[1].v).toEqual([0, 1]); // luck chooses for who does not
  w.t.act('ana', { what: 'rps', to: 'bojan' }); w.t.reply('bojan', { n: w.n('bojan'), yes: true }); w.t.left('bojan'); expect(w.of('ana', 'note').at(-1)!.text).toMatch(/заврши/);
});
test('a walk ends when somebody has had enough, and chairs are not made up', () => {
  const w = town(['ana', purse(0)], ['bojan', purse(0)]), ask = (what: string) => { w.t.act('ana', { what, to: 'bojan' }); w.t.reply('bojan', { n: w.n('bojan'), yes: true }); };
  ask('walk'); expect(w.of('ana', 'walk').at(-1)).toMatchObject({ lead: 'ana', who: 'bojan', on: true }); w.t.part('bojan'); expect(w.of('ana', 'walk').at(-1)!.on).toBe(false);
  ask('walk'); w.all.get('ana')!.p.car = 3; w.wait(1000); expect(w.of('bojan', 'walk').at(-1)!.on).toBe(false);
  ask('car'); expect(w.all.get('bojan')!.p.car).toBe(3);
  for (const id of ['ana', 'bojan']) w.all.get(id)!.p.car = null; w.all.get('ana')!.p.table = 2; w.seats.free = 0; ask('table'); expect(w.all.get('bojan')!.p.table).toBeNull(); expect(w.of('bojan', 'note').at(-1)!.text).toMatch(/зафатени/);
  w.seats.free = 1; ask('table'); expect(w.all.get('bojan')!.p.table).toBe(2);
  expect(cannot('hug', w.all.get('ana')!.p, w.all.get('bojan')!.p)).toMatch(/стани/);
});
test('the bag moves to the server once, and only what is possible', () => {
  expect(cleanBag({ donut: 5000, santa: 4, laptop: 3, treat: -1, rocket: 1.5, wine: '3', x: 1 })).toEqual({ donut: FULL, santa: 1 }); expect(cleanBag([1])).toEqual({});
  const k = purse(0, undefined); delete k.bag; expect(openBag(k, undefined, 0)).toBe(false); expect(k.bag).toBeUndefined(); expect(holds(k, 5)).toBe(true); expect(wears(k, 7)).toBe(7);
  openBag(k, { donut: 2, rocket: 1 }, 10_000_000); expect(k.bag).toEqual({ donut: 2, rocket: 1, treat: 3 }); openBag(k, { donut: 90 }, 20_000_000); expect(count(k, 'donut')).toBe(2);
  expect(holds(k, 3)).toBe(false); expect(holds(k, 5)).toBe(true); expect(wears(k, 7)).toBe(1);
});
