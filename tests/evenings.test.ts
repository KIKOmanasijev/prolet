/** Only one thing at a time in Пролет: a wedding and an evening with a quiz or karaoke keep out of each other's way. */
import { expect, test } from 'vitest';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { MIC, PLAN } from '../shared/quiz.js';
import { momentOf, dayOf } from '../shared/clock.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), MONDAY = Date.UTC(2027, 0, 4, 12), MIN = 60_000;
function town(at = MONDAY) {
  let clock = at, seed = 5; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; }, room = new Room('a', () => {}, () => [], () => clock, dice);
  room.purses = new Purses(undefined, () => clock); room.firms.start(); room.goods.start(); room.weddings.start(); const wait = (s: number) => { for (let i = 0; i < Math.round(s * 4); i++) { clock += 250; room.drive(); if (i % 4 === 0) room.tick(); } };
  const enter = (name: string, i: number) => {
    const c = new Fake(), u = room.purses.open(secret(name)); u.coins = 2000; u.xp = 60_000; room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], x: MIC.x - 1 - i * 0.8, y: MIC.y - 0.4, dir: 0 }));
    const id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id, say = (m: object) => { c.got.length = 0; room.message(c, JSON.stringify(m)); wait(0.6); }; return { id, say, stage: (what: string) => say({ t: 'stage', do: what }), wed: (what: string, more: object = {}) => say({ t: 'wed', do: what, ...more }), notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | ') };
  };
  const a = enter('Ana', 0), b = enter('Bojan', 1), c = enter('Cane', 2); a.wed('ask', { to: b.id }); b.wed('answer', { yes: true });
  /** The two agree on a wedding so many minutes from now. */
  const agree = (when: number) => { a.wed('plan', { size: 0, when }); const no = a.notes(), n = room.weddings['pairs'][0]?.plan?.n; if (n !== undefined) b.wed('agree', { n }); return no; };
  return { room, wait, a, b, c, agree, set: () => !!room.weddings['pairs'][0]?.set, now: () => clock };
}

test('no quiz and no karaoke while there is a wedding, or when one comes too soon', () => {
  const w = town(); w.agree(0); w.wait(3); expect(w.set() || w.room.weddings.evening).toBeTruthy(); for (const k of ['quiz', 'karaoke']) { w.c.stage(k); expect(w.c.notes()).toMatch(/свадба/); expect(w.room['stage'].evening).toBeNull(); }
  for (let i = 0; i < 60 && !w.room.weddings.evening; i++) w.wait(10); expect(w.room.weddings.evening?.kind).toBe('wedding'); w.c.stage('quiz'); expect(w.c.notes()).toMatch(/Во Пролет има свадба до/); expect(w.room['stage'].evening).toBeNull();
  for (let i = 0; i < 300 && w.room.weddings.evening; i++) w.wait(10); expect(w.room.weddings.evening).toBeNull(); w.c.stage('karaoke'); expect(w.room['stage'].evening?.kind).toBe('karaoke');
}, 90_000);
test('no wedding during a quiz or karaoke, but one afterwards', () => {
  for (const k of ['quiz', 'karaoke'] as const) {
    const w = town(); w.c.stage(k); const on = w.room['stage'].evening!; expect(on.kind).toBe(k); expect(on.until).toBeGreaterThan(w.now()); expect(w.agree(0)).toMatch(k === 'quiz' ? /Во Пролет има квиз до/ : /Во Пролет има караоке до/); expect(w.set()).toBe(false);
    w.agree(18 * 60); expect(w.set()).toBe(true); expect(w.room['stage'].evening?.kind).toBe(k); // later the same day is fine, and does not end the song
  }
}, 90_000);
test('the big Friday evening begins, and no wedding gets in between', () => {
  const f = dayOf(Date.UTC(2027, 0, 8, 12)), w = town(momentOf(f, PLAN.hour) - 6 * MIN); w.wait(90); expect(w.room['stage'].evening?.kind).toBe('quiz'); expect(w.agree(0)).toMatch(/Петок|квиз/); expect(w.set()).toBe(false);
}, 90_000);
