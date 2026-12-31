import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import type { Kept } from '../server/purse.js';
import { Purses } from '../server/purse.js';
import { QUESTIONS } from '../server/questions.js';
import { choose } from '../server/quiz.js';
import { Room } from '../server/room.js';
import { Chest } from '../server/town.js';
import { dayOf, momentOf } from '../shared/clock.js';
import { isFriday, mayStart } from '../shared/evening.js';
import { loudness, mayLink } from '../shared/hearing.js';
import { MAP, type Player, type ServerMsg } from '../shared/protocol.js';
import { bill, enough, HOUSE, MIC, MOST, nextBig, points, PRIZE, ROUNDS, score, SING, TIME, verdict, whenBig, type Show, type StageTold } from '../shared/quiz.js';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
type Told = StageTold & { t: 'stage' }; const secret = (n: string) => `purse-${n}`.padEnd(24, 'x');
/** 8 January 2027 is a Friday. */
const FRIDAY = dayOf(Date.UTC(2027, 0, 8, 12)), NOON = momentOf(FRIDAY - 1, 12);
function town(o: { purses?: Purses; chest?: Chest; at?: number } = {}) {
  let clock = o.at ?? NOON, seed = 7; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; };
  const room = new Room('a', () => {}, () => [], () => clock, dice); room.purses = o.purses ?? new Purses(undefined, () => clock); if (o.chest) { room.chest = o.chest; room.keeps(); } room.firms.start(); room.goods.start();
  const wait = (s: number, each?: () => void) => { for (let i = 0; i < Math.round(s * 8); i++) { clock += 125; room.drive(); each?.(); } };
  const enter = (name: string, table: number | null = null, x = OX + 12, y = OY + 0.4) => {
    const c = new Fake(), u: Kept = room.purses.open(secret(name)); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], x, y, dir: 0 }));
    const say = (m: object) => room.message(c, JSON.stringify(m)), act = (what: string, i?: number) => say({ t: 'stage', do: what, ...(i !== undefined && { i }) }), id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id; if (table !== null) say({ t: 'sit', table, mic: false });
    const told = () => c.got.filter((m) => m.t === 'stage') as Told[], last = () => told().filter((m) => m.s !== undefined).at(-1), show = (): Show => last()?.s as Show;
    /** What is right: looked up here, a browser could not. */
    const right = () => { const s = show(), q = QUESTIONS.find((q) => q[2] === s.q)!; return s.a!.indexOf(q[3]); };
    return { c, u, id, say, act, told, last, show, right, me: () => room.players().find((q) => q.id === id) as Player, notes: () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | '), leave: () => room.closed(c) };
  };
  return { room, wait, enter, now: () => clock, to: (ms: number) => { clock = ms; } };
}
type W = ReturnType<typeof town>; type P = ReturnType<W['enter']>;
const until = (w: W, p: P, ph: string, most = 200, each?: () => void) => { for (let i = 0; i < most * 8 && p.show()?.ph !== ph; i++) w.wait(0.125, each); expect(p.show()?.ph).toBe(ph); };
/** Plays to the end; `knows`: who picks the right one. */
const play = (w: W, l: P[], knows: (p: P, n: number) => boolean) => { let n = 0; while (l[0].show()?.ph !== 'end' && n < 40) { until(w, l[0], 'ask'); w.wait(1); for (const p of l) p.act('pick', knows(p, n) ? p.right() : (p.right() + 1) % 4); n++; w.wait(TIME.grace + TIME.late + 0.5); expect(['show', 'end']).toContain(l[0].show().ph); while (l[0].show().ph === 'show') w.wait(0.25); } return n; };

test('the questions: enough of them, four different answers, short enough for a phone', () => {
  expect(QUESTIONS.length).toBeGreaterThanOrEqual(120); expect(new Set(QUESTIONS.map((q) => q[2])).size).toBe(QUESTIONS.length);
  for (const q of QUESTIONS) { expect(new Set([q[3], q[4], q[5], q[6]]).size, q[2]).toBe(4); expect(q[2].length, q[2]).toBeLessThanOrEqual(105); for (const a of [q[3], q[4], q[5], q[6]]) expect(a.length, a).toBeLessThanOrEqual(32); expect(`${q}`).not.toMatch(/[ыэъёщюяьй]/i); }
});
test('no question twice in an evening, nor soon again', () => {
  let asked: number[] = []; for (let i = 0; i < 10; i++) { const l = choose(false, asked, Math.random); expect(l).toHaveLength(ROUNDS.small); expect(new Set(l).size).toBe(l.length); for (const q of l) expect(asked.slice(-24)).not.toContain(q); asked = [...asked.filter((q) => !l.includes(q)), ...l].slice(-110); }
  const l = choose(true, asked, Math.random); expect(new Set(l).size).toBe(ROUNDS.big);
});
test('what a table says, what it is worth, and what a round costs', () => {
  expect(verdict([])).toBeNull(); expect(verdict([{ a: 1, at: 5 }, { a: 2, at: 3 }, { a: 2, at: 9 }])).toEqual({ a: 2, at: 3 }); expect(verdict([{ a: 1, at: 5 }, { a: 2, at: 3 }])).toEqual({ a: 2, at: 3 });
  expect(points(1)).toBe(150); expect(points(0)).toBe(100); expect(points(-3)).toBe(100); expect(bill([0, 0], 2, 60)).toBe(40); expect(bill([7, 7, 7, 7], 1, 60)).toBe(60); expect(bill([1], 0, 60)).toBe(0); expect(enough(1)).toBe(2); expect(enough(9)).toBe(5); expect(score(5, 1)).toBeLessThan(score(22, 5));
});
test('Friday at nine belongs to the big evening', () => {
  const b = nextBig(NOON); expect(isFriday(dayOf(b.at))).toBe(true); expect(b.at).toBe(momentOf(FRIDAY, 21)); expect(nextBig(b.at + 60_000).at).toBe(b.at); expect(nextBig(b.last).at).toBe(momentOf(FRIDAY + 7, 21));
  expect(whenBig(NOON)).toBe('утре во 21:00'); expect(whenBig(b.at - 3_600_000)).toBe('вечерва во 21:00'); expect(whenBig(b.last)).toBe('петок, 15.1. во 21:00');
  expect(mayStart('wedding', momentOf(FRIDAY, 20), momentOf(FRIDAY, 20.6), null)).toMatch(/Петок/); expect(mayStart('wedding', NOON, NOON + 1, { kind: 'quiz', until: NOON + 60_000 })).toMatch(/квиз до/);
});
test('the stage is free floor, and nobody sits on it', () => {
  const w = buildWorld(); expect(blocked(w, MIC.x, MIC.y)).toBe(false); for (const t of w.tables) for (const s of t.seats) expect(Math.hypot(s.x - MIC.x, s.y - MIC.y)).toBeGreaterThan(1.5);
});
test('a small quiz with two tables: secret until the time is up, the last one pays, the first one drinks', () => {
  const w = town(), a = w.enter('Ana', 0), b = w.enter('Boro', 0), c = w.enter('Cane', 1); w.wait(1); const had = [a, b, c].map((p) => p.u.coins); a.act('quiz'); w.wait(1); expect(a.show()).toMatchObject({ k: 'quiz', ph: 'join' }); expect(c.notes()).toMatch(/почнува квиз/); b.act('join'); c.act('join'); w.wait(1); expect(a.show().teams!.map((t) => t.t)).toEqual([0, 1]);
  a.act('begin'); until(w, a, 'ask'); expect(a.show().right).toBeUndefined(); expect(JSON.stringify(a.show())).not.toMatch(/"right"|"got"/); b.act('pick', 2); w.wait(0.5); expect(a.last()!.me!.picks).toEqual([[b.id, 2]]); expect(c.last()!.me!.picks).toEqual([]); expect(c.show().teams!.find((t) => t.t === 0)).toMatchObject({ in: 1 }); expect(c.show().teams!.find((t) => t.t === 0)!.a).toBeUndefined();
  play(w, [a, b, c], (p) => p !== c); const s = a.show(); expect(s).toMatchObject({ ph: 'end', won: [0], lost: 1, each: MOST.small }); expect(s.teams![0].p).toBeGreaterThan(ROUNDS.small * 100); expect(s.teams![1].p).toBe(0);
  expect(c.u.coins).toBe(had[2] - MOST.small); expect(a.u.coins).toBe(had[0]); expect(a.u.xp).toBeGreaterThanOrEqual(PRIZE.small); expect(a.me().drink).not.toBeNull(); expect(a.c.got.some((m) => m.t === 'round')).toBe(true); w.wait(TIME.end + 1); expect(a.show()).toBeNull();
});
test('alone against the regulars; nobody goes below zero, and small ones do not make rich', () => {
  const w = town(), a = w.enter('Ana'); w.wait(0.5); a.act('quiz'); w.wait(0.5); expect(a.me().table).not.toBeNull(); a.u.coins = 7; a.act('begin'); until(w, a, 'ask'); expect(a.show().teams!.map((t) => t.t).sort()).toEqual([HOUSE, a.me().table]); play(w, [a], () => false); expect(a.show().lost).toBe(a.me().table); expect(a.u.coins).toBe(0);
  a.u.coins = 100; const xp = a.u.xp; for (let i = 0; i < 5; i++) { w.wait(TIME.end + 2); a.act('quiz'); w.wait(0.5); a.act('begin'); play(w, [a], () => true); expect(a.show().won).toEqual([a.me().table]); } expect(a.u.coins).toBeLessThanOrEqual(100 + 10 * 30 /* what everybody poor gets */); expect(a.u.xp - xp).toBeLessThanOrEqual(PRIZE.small * PRIZE.aDay + 60);
});
test('leaving: whoever quits or closes the page still pays with the table; when all are gone it ends', () => {
  const w = town(), a = w.enter('Ana', 0), b = w.enter('Boro', 1), c = w.enter('Cane', 1); w.wait(1); a.act('quiz'); b.act('join'); c.act('join'); w.wait(0.5); a.act('begin'); until(w, a, 'ask'); const had = [b.u.coins, c.u.coins]; b.act('quit'); c.leave(); play(w, [a], () => true); expect(a.show().lost).toBe(1); expect(b.u.coins).toBe(had[0] - a.show().each!); expect(c.u.coins).toBeLessThan(had[1]);
  w.wait(TIME.end + 2); a.act('quiz'); w.wait(0.5); a.act('begin'); until(w, a, 'ask'); a.say({ t: 'stand' }); w.wait(80); expect(a.show()).toBeNull();
});
test('the big evening comes by itself, with a prize, a cup for a week, and karaoke after it', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'prolet-')), 'town.json'), purses = new Purses(), w = town({ at: nextBig(NOON).call - 30_000, purses, chest: new Chest(file) }), a = w.enter('Ana', 0), far = w.enter('Dona', null, OX + 5, OY - 60); w.wait(1); a.act('quiz'); w.wait(0.5); expect(a.notes()).toMatch(/големата вечер/); w.wait(35); expect(far.told().some((m) => m.call === 1)).toBe(true);
  w.to(nextBig(NOON).doors); w.wait(1); expect(far.show()).toMatchObject({ k: 'quiz', big: 1, ph: 'join' }); expect(far.show().teams).toBeUndefined(); expect(far.told().some((m) => m.call === 2)).toBe(true); far.act('join'); w.wait(0.5); expect(far.me().table).not.toBeNull(); a.act('join'); w.to(nextBig(NOON).first - 1000); w.wait(3); expect(a.show().ph).toBe('ask'); const had = a.u.coins, lost = far.u.coins; expect(play(w, [a, far], (p) => p === a)).toBe(ROUNDS.big);
  expect(a.u.coins).toBe(had + PRIZE.den); expect(far.u.coins).toBeGreaterThanOrEqual(lost - MOST.big); expect(a.me().cup).toBe(1); w.wait(TIME.end + 1); expect(a.show()).toMatchObject({ k: 'karaoke', big: 1, ph: 'open' }); expect(a.last()!.week!.quiz!.names).toEqual(['Ana']);
  w.wait(4); w.room.chest.save(); const again = town({ at: w.now() + 5000, purses, chest: new Chest(file) }), b = again.enter('Ana', 0); again.wait(1); expect(b.show()).toMatchObject({ k: 'karaoke', big: 1 }); expect(b.me().cup).toBe(1); // a new version came out meanwhile
  again.to(nextBig(NOON).last + 1000); again.wait(20); expect(b.show()).toBeNull(); again.wait(20); expect(b.show()).toBeNull(); b.act('quiz'); again.wait(1); expect(b.show()).toMatchObject({ ph: 'join' });
});
test('nobody at a table on Friday: the quiz waits, then the microphone is open', () => {
  const w = town({ at: nextBig(NOON).doors }), a = w.enter('Ana'); w.wait(60 * 7); expect(a.show()).toMatchObject({ k: 'quiz', ph: 'join' }); w.wait(60 * 15); expect(a.show()).toMatchObject({ k: 'karaoke', ph: 'open' });
});
test('karaoke: a list, only the singer turns on the microphone, stars, and the way back to the chair', () => {
  const w = town(), a = w.enter('Ana', 0), b = w.enter('Boro'), far = w.enter('Dona', null, OX + 5, OY - 60); w.wait(1); b.act('karaoke'); w.wait(0.5); a.act('list'); w.wait(2); expect(a.show()).toMatchObject({ ph: 'ready', who: b.id }); b.act('sing', 3); w.wait(0.5);
  expect(b.me()).toMatchObject({ sings: true, mic: false }); expect(a.show()).toMatchObject({ ph: 'sing', beat: 3, name: 'Boro' }); expect(Math.hypot(b.me().x - MIC.x, b.me().y - MIC.y)).toBeLessThan(0.1);
  expect(loudness(a.me(), b.me())).toBe(1); expect(loudness(far.me(), b.me())).toBe(0); expect(mayLink(far.me(), b.me())).toBe(false); far.act('tune', 1); w.wait(0.5); expect(loudness(far.me(), b.me())).toBe(1); expect(far.show()).toMatchObject({ ph: 'sing' });
  far.act('react', 0); expect(a.told().some((m) => m.re?.[1] === 0)).toBe(true); b.act('react', 0); expect(a.told().filter((m) => m.re)).toHaveLength(1); w.wait(10); b.act('stop'); w.wait(0.5); expect(b.me().sings).toBeUndefined(); expect(a.show().ph).toBe('stars'); a.act('stars', 5); far.act('stars', 4); b.act('stars', 5); w.wait(2); expect(a.show()).toMatchObject({ ph: 'open', got: { name: 'Boro', s: 4.5, n: 2 } });
  until(w, a, 'ready'); a.act('sing', 0); w.wait(0.5); expect(a.me().table).toBeNull(); w.wait(ENOUGH); b.act('enough'); w.wait(0.5); expect(a.show().ph).toBe('sing'); far.act('enough'); w.wait(0.5); expect(a.show().ph).toBe('stars'); expect(a.me().table).toBe(0); expect(a.notes()).toMatch(/следна песна/);
  w.wait(SING.idle + 60); expect(a.show()).toBeNull(); expect(far.me().tunes).toBeUndefined();
});
const ENOUGH = 21;
test('karaoke: no-shows are skipped, walking away ends the song, whoever is gone too', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Boro'); w.wait(1); a.act('karaoke'); b.act('list'); w.wait(2); expect(a.show().who).toBe(a.id); w.wait(SING.ready + 6); expect(a.show()).toMatchObject({ ph: 'ready', who: b.id }); b.act('sing', 1); w.wait(1); b.say({ t: 'sit', table: 0, mic: false }); w.wait(1); expect(a.show().ph).toBe('open'); expect(b.me().sings).toBeUndefined();
  b.act('quiz'); w.wait(0.5); expect(b.notes()).toMatch(/караоке до/); b.act('list'); until(w, a, 'ready'); b.act('sing', 1); w.wait(12); b.leave(); w.wait(9); expect(a.show().ph).not.toBe('sing');
});
