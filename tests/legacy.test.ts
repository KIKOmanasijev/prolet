import { expect, test } from 'vitest';
import { cleanFirm } from '../server/firms.js';
import { cleanLegacy } from '../server/legacy.js';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { CAREERS } from '../shared/careers.js';
import { momentOf } from '../shared/clock.js';
import { frontOf } from '../shared/firms.js';
import { AGAIN, LINES, PAGE, pageXp, PLAQUE, shineOf, shineShort, shineWords, STAYS, townLevel, toStar } from '../shared/legacy.js';
import { levelOf, LIVE, OPENS, STAR, starsOf, xpFor } from '../shared/levels.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { freePoints } from '../shared/standing.js';
import { cleanWork } from '../server/career.js';
import { carved } from '../src/legacy.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }>; } }
const clock = { t: momentOf(20_817, 12) };
function town() {
  const room = new Room('a', () => {}, () => [], () => clock.t); room.firms.start(); room.firms.chance = false;
  const enter = (name: string, level: number, coins = 5_000_000) => { const c = new Fake(), purse = name.padEnd(24, 'x'), u = room.purses.open(purse); Object.assign(u, { coins, xp: xpFor(level) }); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse, name, look: [] })); const id = c.last('welcome').id; return { c, id, u, key: room.purses.keyOf(u)!, say: (m: object) => { clock.t += 1100; room.message(c, JSON.stringify(m)); }, me: () => room.players().find((p) => p.id === id)!, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | ') }; };
  return { room, enter };
}
test('levels promise only what is there', () => {
  expect(LIVE.has(14)).toBe(true); expect(LIVE.has(17)).toBe(false); expect(OPENS.filter((o) => o.release === 14).map((o) => o.level)).toEqual([85, 87, 88, 105, 106, 110, 111, 113, 114, 115, 116, 117, 119, 120]); for (const l of [...LINES.flat(), ...STAYS, ...AGAIN]) expect(l).toMatch(/^[^a-zA-Z]{8,}$/);
});
test('a star every 12,000 points, over all pages', () => { const top = xpFor(120); expect([top - 1, top, top + STAR - 1, top + STAR, top + 5 * STAR].map(starsOf)).toEqual([0, 0, 0, 1, 5]); expect(toStar(top)).toBe(STAR); expect(toStar(top + 1)).toBe(STAR - 1); expect(toStar(top - 10)).toBe(10); });
test('a new page: only from level 110, only with the word, and everything but the number stays', () => {
  const { room, enter } = town(), a = enter('Ana', 109), b = enter('Bo', 5); a.u.work = cleanWork({ r: CAREERS.map((_, i) => (i < 2 ? 10 : 0)), s: CAREERS.map((_, i) => (i < 2 ? 40_000 : 0)), t: [3], on: [0, 1] }); a.u.perk = [10, 5, 6]; const f = cleanFirm({ id: 'f1', kind: 2, spot: 1, own: [[a.key, 10]], who: 'Ana', open: room.firms.today() - 20, visit: room.firms.today(), man: 1 })!; room.firms.firms.push(f);
  a.say({ t: 'legacy', do: 'page', v: 'НОВА' }); expect(a.notes()).toMatch(/од ниво 110/); a.u.xp = xpFor(112) + 7; for (const v of [undefined, '', 'NOVA', 5, ['НОВА']]) a.say({ t: 'legacy', do: 'page', v }); expect(a.u.legacy).toBeUndefined();
  const was = JSON.parse(JSON.stringify({ ...a.u, needs: 0, now: 0 })), firm = JSON.stringify(f.own); a.say({ t: 'legacy', do: 'page', v: ' нова ' }); expect(a.u.legacy).toEqual({ turn: 1, base: xpFor(112) + 7, lines: [-1, -1] }); const now = JSON.parse(JSON.stringify({ ...a.u, needs: 0, now: 0 })); delete now.legacy; expect(now).toEqual(was); expect(JSON.stringify(f.own)).toBe(firm); // money, points, careers, tools, skills, diary, places
  expect(townLevel(a.u)).toBe(1); expect(levelOf(a.u.xp)).toBe(112); expect(a.me().level).toBe(1); expect(a.me().shine).toMatchObject({ t: 1, m: [0, 1] }); expect(a.c.last('purse')).toMatchObject({ xp: a.u.xp, base: a.u.legacy!.base, turn: 1 }); expect(freePoints(a.u)).toBe(22 - 21); expect(b.notes()).toMatch(/отвори нова страница/);
  a.say({ t: 'legacy', do: 'page', v: 'НОВА' }); expect(a.u.legacy!.turn).toBe(1); // not twice in a row
  // What was open stays open; a new place asks for the level again
  a.say({ t: 'firm', do: 'manager', id: 'f1', v: 0 }); expect(f.man).toBe(0); a.say({ t: 'firm', do: 'manager', id: 'f1', v: 1 }); expect(f.man).toBe(1); const at = frontOf(0, 3)!; a.say({ t: 'move', x: at.x, y: at.y, d: 0, m: false }); a.say({ t: 'firm', do: 'buy', id: '0-3', v: 12_000 }); expect(a.notes()).toMatch(/Тезги се купуваат од ниво 12/); expect(room.firms.led(a.key)).toHaveLength(1);
  a.c.got.length = 0; (room as any).pay((room as any).locals.get(a.id), 0, 60, ''); expect(a.me().level).toBe(2); expect(a.notes()).toMatch(/стигна до ниво 2/); a.say({ t: 'standing', do: 'see' }); expect(a.c.last('standing').diary.map((d) => d[1])).toContain(14);
});
test('the plaque: from level 105 a sentence of the list, a second from 114, and off again', () => {
  const { enter } = town(), a = enter('Ana', 104), b = enter('Bo', 120); a.say({ t: 'legacy', do: 'sign', v: [1, 1] }); expect(a.u.legacy).toBeUndefined(); a.u.xp = xpFor(PLAQUE.from); a.say({ t: 'legacy', do: 'sign', v: [1, 1] }); expect(a.u.legacy).toEqual({ turn: 0, base: 0, lines: [1, -1] }); for (const v of ['x', undefined, 4]) a.say({ t: 'legacy', do: 'sign', v }); a.say({ t: 'legacy', do: 'sign', v: [99, 'x'] }); expect(a.u.legacy!.lines).toEqual([-1, -1]);
  b.say({ t: 'legacy', do: 'sign', v: [0, 2] }); const m = b.c.last('legacy').plaque; expect(m.map((c) => c.name)).toEqual(['Bo', 'Ana']); expect(carved(m[0])).toBe(`Bo, легенда на Кочани: ${LINES[0][0]} ${LINES[1][2]}`); a.say({ t: 'legacy', do: 'off' }); expect(a.u.legacy).toBeUndefined(); expect(a.c.last('legacy').plaque).toHaveLength(1);
});
test('out of the file: limits, what is unknown stays, and an older purse is as before', () => {
  expect(cleanLegacy(undefined, 5)).toBeUndefined(); for (const bad of [5, [], 'x', {}, { turn: -1, base: 9 }]) expect(cleanLegacy(bad, 5)).toBeUndefined(); expect(cleanLegacy({ turn: 2, base: 900, lines: [3, 'x'], later: 1 }, 500)).toEqual({ turn: 2, base: 500, lines: [3, -1], later: 1 }); expect(pageXp({ xp: 100 })).toBe(100); expect(pageXp({ xp: 100, base: 400 })).toBe(0);
  const p = new Purses(); expect(shineOf(p.open('somebody-1234567890'))).toBeUndefined(); expect(shineShort({ s: 2, t: 1, w: 3 })).toBe('★2 📖2 🏆3'); expect(shineWords({ s: 2, m: [0, 1] })).toBe('ѕвезди: 2 · мајстор: Пролет, Кујна'); expect(PAGE.from).toBe(110);
});
