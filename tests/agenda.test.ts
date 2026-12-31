/** Events that people plan in Пролет: only one thing at a time in every direction, the deposit, who may do what, and a restart in the middle. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { SAYS, Tombola, type Drum } from '../server/tombola.js';
import { calendar, comesBack, freeTimes, headline, HOSTED, icsOf, mayPlan, RULES, type AgendaTold, type Hosted } from '../shared/agenda.js';
import { dayOf, momentOf } from '../shared/clock.js';
import { hour, mayStart, nextFree, openUntil, type Kind } from '../shared/evening.js';
import { cardOf, hasRow, isFull, TOMBOLA, warmth, WINS } from '../shared/fun.js';
import { MAP, type Player, type ServerMsg } from '../shared/protocol.js';
import { MIC, PLAN } from '../shared/quiz.js';

class Fake { got: ServerMsg[] = []; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close() {} }
const secret = (n: string) => `purse-${n}`.padEnd(24, 'x'), MIN = 60_000, D = dayOf(Date.UTC(2027, 0, 4, 12)) /* a Monday */, NOON = momentOf(D, 12), at = (h: number, d = D) => momentOf(d, h);

function town(clock = NOON, file?: string) {
  let seed = 5; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; }, room = new Room('a', () => {}, () => [], () => clock, dice);
  room.purses = new Purses(file, () => clock); room.firms.start(); room.goods.start(); room.weddings.start(); room.agenda.start(file);
  const wait = (s: number) => { for (let i = 0; i < Math.round(s * 2); i++) { clock += 500; room.drive(); if (i % 2 === 0) room.tick(); } }, till = (t: number) => { if (t - clock > 90_000) clock = t - 30_000; wait(Math.max(0, t - clock) / 1000 + 1); };
  const enter = (name: string, i = 0, there = true, coins = 2000) => {
    const c = new Fake(), u = room.purses.open(secret(name)); if (coins >= 0) u.coins = coins; room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 7, key: name.padEnd(20, 'x'), purse: secret(name), name, look: [], x: there ? MIC.x - 1 - i * 0.8 : 0, y: there ? MIC.y - 0.4 : 0, dir: 0 }));
    const id = (c.got.find((m) => m.t === 'welcome') as Extract<ServerMsg, { t: 'welcome' }>).id, say = (m: object) => { c.got.length = 0; room.message(c, JSON.stringify(m)); wait(1); }, notes = () => c.got.flatMap((m) => (m.t === 'note' ? [m.text] : [])).join(' | ');
    const told = () => c.got.filter((m) => m.t === 'agenda') as ({ t: 'agenda' } & AgendaTold)[], hears: AgendaTold['say'][] = [];
    return { id, u, c, say, notes, told, hears, plan: (k: Hosted, t: number) => { say({ t: 'agenda', do: 'plan', k, at: t }); return notes(); }, act: (what: string, more: object = {}) => { say({ t: 'agenda', do: what, id: room.agenda.plans[0]?.id, ...more }); return notes(); }, stage: (what: string, i?: number) => { say({ t: 'stage', do: what, ...(i !== undefined && { i }) }); return notes(); }, wed: (what: string, more: object = {}) => { say({ t: 'wed', do: what, ...more }); return notes(); }, leave: () => room.closed(c) };
  };
  return { room, wait, till, enter, now: () => clock, on: () => room['stage'].evening, plans: () => room.agenda.plans };
}

/* ---------- the one rule ---------- */
test('one place: every kind refuses every other, before, inside and across, and says when it is free', () => {
  const kinds: Kind[] = [...HOSTED, 'wedding'], from = at(18), until = at(19);
  for (const a of kinds) for (const b of kinds) {
    const there = [{ kind: b, from, until }]; for (const [x, y] of [[17.5, 18.25], [18.25, 18.5], [18.75, 19.5], [17, 20]]) expect(mayStart(a, at(x), at(y), null, there), `${a} ${b}`).toMatch(/Од 18:00 до 19:00/);
    expect(mayStart(a, at(17), at(18), null, there)).toBeNull(); expect(mayStart(a, at(19), at(20), null, there)).toBeNull(); expect(mayStart(a, at(18.5), at(20), { kind: b, until })).toMatch(/до 19:00/);
  }
  const free = nextFree('party', at(17.5), 45 * MIN, null, [{ kind: 'quiz', from, until }]); expect(hour(free!)).toBe('19:00');
  for (const a of kinds) expect(mayStart(a, at(20, D + 4), at(21, D + 4), null)).toMatch(/Петок/); expect(openUntil(at(17), [{ kind: 'mic', from, until }])).toBe(from); expect(openUntil(at(19, D + 4), [])).toBe(at(20.5, D + 4));
});
test('only quarters, within the hours, not too soon and not too far, and New Year belongs to the square', () => {
  const l = freeTimes('karaoke', D, NOON, null, []); expect(hour(l[0])).toBe('12:15'); expect(hour(l[l.length - 1])).toBe('23:15'); expect(l.every((t) => t % (15 * MIN) === 0)).toBe(true);
  expect(mayPlan('quiz', at(18) + MIN, NOON, null, [])).toBeTruthy(); expect(mayPlan('quiz', at(9, D + 1), NOON, null, [])).toBeTruthy(); expect(mayPlan('quiz', at(18, D + 8), NOON, null, [])).toBeTruthy(); expect(mayPlan('quiz', at(18, D + 7), NOON, null, [])).toBeNull();
  const eve = dayOf(Date.UTC(2026, 11, 31, 12)); expect(freeTimes('party', eve, momentOf(eve, 12), null, []).map(hour).at(-1)).toBe('22:45'); expect(comesBack(at(18), at(17.5))).toBe(true); expect(comesBack(at(18), at(17.5) + 1)).toBe(false);
});
test('the calendar has eight days, Friday, and what is on stands first', () => {
  const told = { plans: [{ id: 1, k: 'tombola' as const, at: at(12), until: at(12.5), who: 'Ана', n: 1, names: ['Ана'], st: 'on' as const }, { id: 2, k: 'mic' as const, at: at(20, D + 1), until: at(20.75, D + 1), who: 'Ана', n: 0, names: [] }], weds: [{ names: ['Ана', 'Бојан'] as [string, string], from: at(18), until: at(18.3) }] }, c = calendar(told, NOON + MIN);
  expect(c.length).toBe(8); expect(c[0].list[0]).toMatchObject({ name: 'Томбола со Ана', on: true }); expect(c[0].list.some((e) => e.wed)).toBe(true); expect(c.flatMap((d) => d.list).filter((e) => e.big).length).toBe(1); expect(headline(told, NOON + MIN)?.on).toBe(true); expect(headline({ ...told, plans: [] }, NOON)?.wed).toBe(true); expect(headline({ plans: [], weds: [] }, NOON)).toBeNull();
  const ics = icsOf({ id: 'e1', at: at(20), until: at(21), name: 'Томбола; со Ана, и друштво', about: 'Бесплатна картичка за секого, а потоа уште една долга линија за да се прекрши', url: 'https://example.org/?nastan=1' }, NOON); expect(ics).toMatch(/DTSTART:20270104T190000Z/); expect(ics).toMatch(/\\;/); for (const l of ics.split('\r\n')) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
});

/* ---------- planning and money ---------- */
test('a deposit goes in and comes back, never twice, and nobody goes below zero', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1), poor = w.enter('Cveta', 2, true, 99); expect(poor.plan('quiz', at(18))).toMatch(/депозит/); expect(poor.u.coins).toBe(99); expect(w.plans().length).toBe(0);
  a.plan('tombola', at(18)); expect(w.plans()[0]).toMatchObject({ k: 'tombola', den: 100 }); expect(a.u.coins).toBe(1900); expect(a.plan('quiz', at(21))).toMatch(/Веќе имаш/); expect(a.u.coins).toBe(1900);
  expect(b.act('off')).toBe(''); expect(w.plans()[0].st).toBeUndefined(); expect(a.act('off')).toMatch(/вратен/); expect(a.u.coins).toBe(2000); a.act('off'); expect(a.u.coins).toBe(2000);
  b.plan('mic', at(12.25)); expect(b.u.coins).toBe(1900); expect(b.act('off')).toMatch(/само 30 минути/); expect(b.u.coins).toBe(1900);
});
test('one coming event for a person, so many a day, and the next free time when it is taken', () => {
  const w = town(); w.enter('P0').plan('party', at(18)); expect(w.enter('P1', 1).plan('karaoke', at(18.5))).toMatch(/Од 18:00 до 18:45 во Пролет има журка.*Слободно е денес во 18:45/); for (let i = 1; i < RULES.aDay; i++) w.enter(`P${i}`, i).plan('quiz', at(18 + i)); expect(w.plans().length).toBe(RULES.aDay); expect(w.enter('P9', 9).plan('quiz', at(14))).toMatch(/полн/); expect(w.enter('P9', 9).plan('quiz', at(14, D + 1))).not.toMatch(/полн/);
}, 30_000);

/* ---------- it takes place ---------- */
test('it begins by itself with two people, brings the deposit back, and the organiser ends it', () => {
  const w = town(at(17.5)), a = w.enter('Ana'), b = w.enter('Bojan', 1); a.plan('mic', at(18)); b.act('going'); expect(w.plans()[0].going.length).toBe(2); expect(a.act('begin')).toMatch(/најрано во 17:50/); w.till(at(18)); expect(w.on()).toMatchObject({ kind: 'mic', until: at(18.75) }); expect(a.u.coins).toBe(2000);
  expect(b.c.got.some((m) => m.t === 'agenda' && m.say?.is === 'now')).toBe(true); b.act('end'); expect(w.room['stage']['kara']!.closes).toBeGreaterThan(w.now()); a.act('end'); w.wait(12); expect(w.on()).toBeNull(); expect(w.plans()[0].st).toBe('over');
});
test('early only with people, handed over to somebody who is there', () => {
  const w = town(at(17.5)), a = w.enter('Ana'); a.plan('party', at(18)); w.till(at(17.85)); expect(a.act('begin')).toMatch(/уште еден/); const b = w.enter('Bojan', 1), far = w.enter('Cane', 0, false); a.act('hand', { to: far.id }); expect(w.plans()[0].name).toBe('Ana'); a.act('hand', { to: b.id }); expect(w.plans()[0].name).toBe('Bojan'); expect(a.u.coins).toBe(2000); expect(b.u.coins).toBe(2000);
  a.act('begin'); expect(w.on()).toBeNull(); b.act('begin'); expect(w.on()?.kind).toBe('party'); expect(b.u.coins).toBe(2000);
});
test('nobody comes: it falls out after ten minutes; the deposit stays with an organiser who was there', () => {
  for (const there of [true, false]) { const w = town(at(17.5)), a = w.enter('Ana', 0, there); a.plan('quiz', at(18)); w.till(at(18)); expect(w.plans()[0].st).toBeUndefined(); w.till(at(18) + 11 * MIN); expect(w.plans()[0].st).toBe('fell'); expect(w.on()).toBeNull(); expect(a.u.coins).toBe(there ? 2000 : 1900); }
});
test('a quarter of an hour before only those who come hear of it', () => {
  const w = town(at(17.5)), a = w.enter('Ana'), b = w.enter('Bojan', 1); a.plan('quiz', at(18)); a.c.got.length = b.c.got.length = 0; w.till(at(17.75)); const soon = (p: typeof a) => p.c.got.some((m) => m.t === 'agenda' && m.say?.is === 'soon'); expect(soon(a)).toBe(true); expect(soon(b)).toBe(false);
});

/* ---------- all directions ---------- */
test('a planned event keeps weddings and small evenings away, and the other way round', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1), c = w.enter('Cane', 2); a.wed('ask', { to: b.id }); b.wed('answer', { yes: true }); c.plan('party', at(18));
  expect(a.wed('plan', { size: 0, when: 18 * 60 + 15 })).toMatch(/има журка.*Слободно/); a.wed('plan', { size: 0, when: 20 * 60 }); b.wed('agree', { n: w.room.weddings.pairs[0].plan!.n }); expect(w.room.weddings.pairs[0].set).toBeTruthy(); const d = w.enter('Dana', 3); expect(d.plan('quiz', at(20))).toMatch(/свадба.*Слободно/); expect(d.plan('quiz', at(20.25))).toMatch(/свадба|^$/); 
  w.till(at(17.95)); for (const k of HOSTED) { expect(d.stage(k), k).toMatch(/Од 18:00/); expect(w.on()).toBeNull(); }
}, 60_000);
test('what runs on the spot ends before a planned one, and never on a Friday evening', () => {
  const w = town(at(17.5)), a = w.enter('Ana'), b = w.enter('Bojan', 1); a.plan('quiz', at(18)); b.stage('karaoke'); const on = w.on(); expect(on?.kind).toBe('karaoke'); expect(on!.until).toBeLessThanOrEqual(at(18));
  const f = town(momentOf(D + 4, 19.75)), c = f.enter('Cane'); f.enter('Dana', 1); c.stage('party'); expect(f.on()!.until).toBeLessThanOrEqual(at(20.5, D + 4)); expect(c.plan('mic', at(20.25, D + 4))).toMatch(/Петок/); f.till(at(PLAN.hour, D + 4) - 4 * MIN); expect(f.on()?.kind).toBe('quiz');
}, 60_000);

/* ---------- a restart ---------- */
test('plans, names and deposits are still there after a restart, also in the middle of one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agenda-')), file = join(dir, 'purses.json');
  try {
    let w = town(at(17.5), file), a = w.enter('Ana'), b = w.enter('Bojan', 1); a.plan('tombola', at(18)); b.act('going'); w.room.purses.touch(); w.room.purses.save();
    w = town(at(17.95), file); expect(w.plans()[0]).toMatchObject({ k: 'tombola', name: 'Ana', den: 100 }); expect(w.plans()[0].going.length).toBe(2); a = w.enter('Ana', 0, true, -1); b = w.enter('Bojan', 1, true, -1); expect(a.u.coins).toBe(1900); w.till(at(18)); expect(w.on()?.kind).toBe('tombola'); expect(a.u.coins).toBe(2000); w.room.purses.touch(); w.room.purses.save();
    w = town(at(18.1), file); expect(w.plans()[0].st).toBe('on'); expect(w.on()).toBeNull(); a = w.enter('Ana', 0, true, -1); w.wait(3); expect(w.on()?.kind).toBe('tombola'); expect(w.on()!.until).toBeLessThanOrEqual(at(18.5)); expect(a.u.coins).toBe(2000);
    w.room.purses.touch(); w.room.purses.save(); w = town(at(19), file); w.wait(3); expect(w.plans()[0].st).toBe('over');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 30_000);
test('away over the whole time: nobody loses the deposit; a deleted account leaves nothing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agenda-')), file = join(dir, 'purses.json');
  try {
    let w = town(at(17.5), file), a = w.enter('Ana'); a.plan('quiz', at(18)); w.room.purses.touch(); w.room.purses.save(); w = town(at(19), file); w.wait(3); expect(w.plans()[0].st).toBe('fell'); a = w.enter('Ana', 0, true, -1); expect(a.u.coins).toBe(2000);
    a.plan('quiz', at(20)); const b = w.enter('Bojan', 1); b.say({ t: 'agenda', do: 'going', id: w.plans().at(-1)!.id }); w.room.agenda.erased(w.room.purses.keyOf(a.u)!); expect(JSON.stringify(w.room.agenda.save())).not.toMatch(/Ana/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 30_000);

/* ---------- the new ones ---------- */
test('томбола: cards, marks and shouts are checked, and prizes have an end', () => {
  expect(SAYS.length).toBe(TOMBOLA.most); expect(new Set(SAYS).size).toBe(TOMBOLA.most); let seed = 9; const dice = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return ((seed >> 8) % 100_000) / 100_000; };
  for (let i = 0; i < 40; i++) { const c = cardOf(dice); expect(new Set(c).size).toBe(15); c.forEach((n, k) => expect(Math.floor((n - 1) / 12)).toBe(k % 5)); } expect(hasRow(new Set([5, 6, 7, 8, 9]))).toBe(true); expect(hasRow(new Set([4, 5, 6, 7, 8]))).toBe(false); expect(isFull(new Set(Array.from({ length: 15 }, (_, i) => i)))).toBe(true);
  let t = 0; const heard: string[] = [], won: number[] = [], h: Drum = { now: () => t, dice, mine: (id) => ({ id }) as Player, tell: (_, x) => { heard.push(x); }, around: (x) => { heard.push(x); }, prize: (_, den) => { won.push(den); return den; }, inside: () => true }, g = new Tombola(h, 1e9, false); for (const p of ['a', 'b', 'c']) g.join(p, p.toUpperCase());
  t = TOMBOLA.join * 1000; g.step(); expect(g.ph).toBe('call'); g.shout('a', 'row'); expect(heard.at(-1)).toMatch(/Уште не/); g.shout('a', 'full'); expect(heard.at(-1)).toMatch(/Полека/); for (let i = 0; i < 15; i++) g.mark('a', i); expect(g.mine('a').marks!.length).toBe(g.mine('a').card!.filter((n) => g.show().drawn!.includes(n)).length);
  for (let k = 0; k < 70 && g.ph === 'call'; k++) { t += TOMBOLA.call * 1000; g.step(); for (let i = 0; i < 15; i++) g.mark('b', i); const m = new Set(g.mine('b').marks); if (hasRow(m) && !g.show().row) g.shout('b', 'row'); if (isFull(m)) g.shout('b', 'full'); } expect(g.show()).toMatchObject({ ph: 'end', row: 'B', full: 'B' }); expect(won).toEqual([WINS.row.den, WINS.full.den]);
  t += TOMBOLA.end * 1000; g.step(); expect(g.over).toBe(true); expect(warmth(0)).toBeLessThan(0); expect(warmth(6)).toBeGreaterThan(warmth(2));
});
test('томбола never pays more than so much a day, and nothing for two', () => {
  const w = town(), a = w.enter('Ana'), s = w.room['stage']; let sum = 0; for (let i = 0; i < 9; i++) sum += s['prize'](a.id, WINS.full.den, 0, 'Томбола'); expect(sum).toBe(WINS.aDay); expect(a.u.coins).toBe(2000 + WINS.aDay); const kept = JSON.parse(JSON.stringify(s.save())); s.load(kept); expect(s['prize'](a.id, 10, 0, 'Томбола')).toBe(0);
});
test('party: one DJ, the meter grows with dancers, and somebody else takes over', () => {
  const w = town(), a = w.enter('Ana'), b = w.enter('Bojan', 1); a.stage('party'); const p = () => w.room['stage']['party']!; expect(p().show().name).toBe('Ana'); b.stage('beat', 4); expect(p().show().beat).toBe(2); a.stage('beat', 4); expect(p().show().beat).toBe(4); expect(b.stage('dj')).toMatch(/Диџеј е Ana/);
  const was = p().show().mood!; for (let i = 0; i < 20; i++) b.say({ t: 'stage', do: 'move', i: 1, hit: 1 }); expect(p().show().dancers).toBe(1); expect(p().show().mood!).toBeGreaterThan(was); expect(a.c.got.some((m) => m.t === 'stage' && m.mv)).toBe(true); a.leave(); w.wait(14); expect(p().show().name).toBeUndefined(); b.stage('dj'); expect(p().show().name).toBe('Bojan');
}, 30_000);
