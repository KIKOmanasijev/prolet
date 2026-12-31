import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Accounts } from '../server/accounts.js';
import { createApp } from '../server/app.js';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { cleanMail, CODE_LASTS, CODE_WAIT, SLEEPS } from '../shared/account.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { inTheWay } from '../shared/traffic.js';
import { blocked, buildWorld, TOWN } from '../shared/world.js';

const world = buildWorld(), dir = mkdtempSync(join(tmpdir(), 'prolet-'));
let clock = 50_000_000_000;
class Fake { got: ServerMsg[] = []; shut = 0; send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close(c: number) { this.shut = c; } last<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t).at(-1) as Extract<ServerMsg, { t: K }> | undefined; } }
function office(file?: string) { const box: Record<string, string> = {}; return { box, acc: new Accounts(file, async (mail, code) => { box[mail] = code; }, () => clock) }; }
async function member(o: ReturnType<typeof office>, mail: string, m: object = {}, made?: Parameters<Accounts['login']>[2]) { clock += CODE_WAIT + 1; expect(await o.acc.code(mail, mail)).toEqual({ ok: true }); const r = o.acc.login({ mail, code: o.box[mail], ...m }, mail, made); if (!r.ok) throw new Error(r.why); return r; }
function town(o = office(), purses = new Purses(undefined, () => clock)) {
  const room = new Room('a', () => {}, () => [], () => clock, () => 0.5); room.purses = purses; room.settle(o.acc);
  const enter = (key: string, extra: object = {}) => {
    const c = new Fake(); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 6, key: key.padEnd(20, 'x'), purse: key.padEnd(24, 'x'), name: key, look: [], wake: true, ...extra }));
    const hi = c.last('welcome')!, me = () => room.players().find((p) => p.id === hi.id)!; return { c, hi, id: hi.id, me, say: (m: object) => { clock += 1500; room.message(c, JSON.stringify(m)); } };
  };
  return { room, enter, o };
}

test('an address is only taken when it can be one', () => {
  expect(cleanMail(' Ana.B+x@Primer.MK ')).toBe('ana.b+x@primer.mk');
  for (const bad of ['', 'ana', 'ana@', 'ana@mk', 'a b@c.mk', 'a@b.mk\nBcc: c@d.mk', 'a@-b.mk', `${'a'.repeat(65)}@b.mk`, 'a@b.mk,c@d.mk', 5, null]) expect(cleanMail(bad)).toBe('');
});

test('a code works once, for a while, and cannot be guessed', async () => {
  const o = office(), ip = '1'; expect(await o.acc.code('nobody', ip)).toEqual({ ok: false, why: 'mail' });
  await o.acc.code('a@b.mk', ip); expect(o.box['a@b.mk']).toMatch(/^\d{6}$/); expect(await o.acc.code('A@b.mk', ip)).toEqual({ ok: false, why: 'wait' });
  const right = o.box['a@b.mk'], wrong = right === '111111' ? '222222' : '111111';
  expect(o.acc.login({ mail: 'c@d.mk', code: right }, ip)).toEqual({ ok: false, why: 'old' });
  for (let i = 0; i < 4; i++) expect(o.acc.login({ mail: 'a@b.mk', code: wrong }, ip)).toEqual({ ok: false, why: 'code' });
  expect(o.acc.login({ mail: 'a@b.mk', code: wrong }, ip)).toEqual({ ok: false, why: 'old' }); expect(o.acc.login({ mail: 'a@b.mk', code: right }, ip)).toEqual({ ok: false, why: 'old' });
  clock += CODE_WAIT + 1; await o.acc.code('a@b.mk', ip); clock += CODE_LASTS + 1; expect(o.acc.login({ mail: 'a@b.mk', code: o.box['a@b.mk'] }, ip)).toEqual({ ok: false, why: 'old' });
  await o.acc.code('a@b.mk', ip); const code = o.box['a@b.mk'], r = o.acc.login({ mail: 'a@b.mk', code, name: 'Ana' }, ip); expect(r).toMatchObject({ ok: true, fresh: true, name: 'Ana' });
  expect(o.acc.login({ mail: 'a@b.mk', code }, ip)).toEqual({ ok: false, why: 'old' });
  for (let i = 0; i < 2; i++) { clock += CODE_WAIT + 1; expect((await o.acc.code('a@b.mk', ip)).ok).toBe(true); } clock += CODE_WAIT + 1; expect(await o.acc.code('a@b.mk', ip)).toEqual({ ok: false, why: 'many' });
  for (let i = 0; i < 20; i++) await o.acc.code(`x${i}@b.mk`, 'same'); expect(await o.acc.code('last@b.mk', 'same')).toEqual({ ok: false, why: 'many' });
});

test('the file has neither addresses nor codes nor sessions in it, and brings accounts back', async () => {
  const file = join(dir, 'accounts.json'), o = office(file), a = await member(o, 'ana@primer.mk', { name: 'Ana' }), text = readFileSync(file, 'utf8');
  expect(text).not.toContain('primer'); expect(text).not.toContain(a.session!); expect(text).not.toContain(o.box['ana@primer.mk']);
  const again = office(file); expect(again.acc.of(a.session)?.name).toBe('Ana'); const b = await member(again, 'ana@primer.mk', { name: 'Other' }); expect(b).toMatchObject({ fresh: false, name: 'Ana' }); expect(again.acc.of(b.session)).toBe(again.acc.of(a.session));
  again.acc.out(a.session); expect(again.acc.of(a.session)).toBeNull(); expect(again.acc.of(b.session)).not.toBeNull(); expect(again.acc.of('x'.repeat(43))).toBeNull();
  expect(new Accounts(undefined, undefined).open).toBe(false);
});

test('a new account takes over what the guest earned, and nobody else can', async () => {
  const t = town(), ana = t.enter('Ana'); t.room.purses.open('Ana'.padEnd(24, 'x')).coins = 777;
  const a = await member(t.o, 'a@b.mk', { name: 'Ana' }, (acc) => t.room.purses.claim('Ana'.padEnd(24, 'x'), acc.id));
  const me = t.enter('Ana', { session: a.session, again: true, wake: false, x: ana.me().x, y: ana.me().y }); expect(ana.c.shut).toBeGreaterThan(0); expect(t.room.players().length).toBe(1);
  expect(me.id).not.toBe(ana.id); expect(me.me().verified).toBe(true); expect(me.c.last('purse')!.coins).toBe(777);
  const guest = t.enter('Bo', { purse: 'Ana'.padEnd(24, 'x') }); expect(guest.c.last('purse')!.coins).toBe(300); expect(guest.me().verified).toBeUndefined();
  expect(t.enter('Cy', { session: 'x'.repeat(43) }).hi.out).toBe(true); expect(t.enter('Di', { verified: true }).me().verified).toBeUndefined();
});

test('with an account one stays asleep at the table, cannot be touched, and goes on from there', async () => {
  const t = town(), a = await member(t.o, 'a@b.mk', { name: 'Ana' }), bo = t.enter('Bo'), ana = t.enter('Ana', { session: a.session });
  ana.say({ t: 'sit', table: 0, mic: true }); ana.say({ t: 'order', drink: 0 }); const at = { ...ana.me() }; ana.say({ t: 'bye' });
  expect(t.room.players().map((p) => p.name)).toEqual(['Bo']); const seen = bo.c.last('player')!.p; expect(seen).toMatchObject({ id: ana.id, table: 0, seat: at.seat, mic: false, verified: true }); expect(seen.asleep).toBe(clock); expect(bo.c.last('left')).toBeUndefined();
  bo.say({ t: 'phone', do: 'call', to: ana.id }); bo.say({ t: 'five', to: ana.id }); bo.say({ t: 'sit', table: 0, mic: false }); expect(bo.me().seat).not.toBe(at.seat);
  const back = t.enter('Other', { session: a.session, name: 'Ana' }); expect(back.id).toBe(ana.id); expect(back.hi.woke).toBe(true); expect(back.me()).toMatchObject({ table: 0, seat: at.seat, drink: 0 }); expect(back.me().asleep).toBeUndefined();
  // A guest just leaves
  bo.say({ t: 'bye' }); expect(back.c.last('left')!.id).toBe(bo.id); expect(back.c.last('welcome')!.players.length).toBe(2);
});

test('a lost connection falls asleep, too, and the page knows better where it is', async () => {
  const t = town(), a = await member(t.o, 'a@b.mk'), ana = t.enter('Ana', { session: a.session }); t.room.closed(ana.c); clock += 7000; t.room.tick(); expect(t.room.players()).toEqual([]);
  const { x, y } = world.tables[3].seats[0], back = t.enter('Ana', { session: a.session, wake: false, again: true, x, y, table: 3, seat: 0 }); expect(back.me()).toMatchObject({ table: 3, seat: 0 }); expect(back.hi.woke).toBeUndefined();
});

test('nobody sleeps on the road or in a car', async () => {
  const t = town(), a = await member(t.o, 'a@b.mk'); let spot: [number, number] | null = null; for (let x = TOWN.x + 20; x < TOWN.x + 200 && !spot; x++) for (let y = TOWN.y + 20; y < TOWN.y + 200; y++) if (inTheWay(x, y) && !blocked(world, x, y)) { spot = [x, y]; break; }
  const ana = t.enter('Ana', { session: a.session, wake: false, x: spot![0], y: spot![1] }); expect(inTheWay(ana.me().x, ana.me().y)).toBe(true); ana.say({ t: 'bye' });
  const seen = t.enter('Bo').hi.players.find((p) => p.asleep)!; expect(inTheWay(seen.x, seen.y)).toBe(false); expect(blocked(world, seen.x, seen.y)).toBe(false);
  const again = t.enter('Ana', { session: a.session, wake: false, x: 1, y: 1, car: 0, carSeat: 0 }); expect(again.me().car).toBe(0); again.say({ t: 'bye' }); expect(t.enter('Cy').hi.players.find((p) => p.asleep)!.car ?? null).toBeNull();
});

test('a full table of sleepers makes room, and after some days they are out of sight; their place stays', async () => {
  const t = town(), n = world.tables[0].seats.length, all: string[] = [];
  for (let i = 0; i < n; i++) { const a = await member(t.o, `a${i}@b.mk`), p = t.enter(`P${i}`, { session: a.session }); p.say({ t: 'sit', table: 0, mic: false }); p.say({ t: 'bye' }); all.push(a.session!); }
  const bo = t.enter('Bo'); expect(bo.hi.players.filter((p) => p.asleep).length).toBe(n); bo.say({ t: 'sit', table: 0, mic: false }); expect(bo.me().table).toBe(0); expect(bo.c.got.filter((m) => m.t === 'left').length).toBe(1);
  clock += SLEEPS + 1; t.room.tick(); expect(t.enter('Cy').hi.players.filter((p) => p.asleep)).toEqual([]);
  expect(t.enter('P1', { session: all[1] }).me().table).toBe(0);
});

test('after a new start of the town everybody sleeps where they were', async () => {
  const file = join(dir, 'again.json'), o = office(file), t = town(o), a = await member(o, 'a@b.mk', { name: 'Ana' }), ana = t.enter('Ana', { session: a.session }); ana.say({ t: 'sit', table: 2, mic: false }); t.room.rest(); o.acc.save();
  const next = town(office(file)); expect(next.enter('Bo').hi.players.find((p) => p.asleep)).toMatchObject({ id: ana.id, name: 'Ana', table: 2 }); expect(next.enter('Ana', { session: a.session }).me().table).toBe(2);
});

test('over the web: only from our own page, and with nothing but the code', async () => {
  let code = ''; const app = createApp({ mail: async (_, c) => { code = c; } }); await new Promise<void>((r) => app.server.listen(0, r)); const at = `http://localhost:${(app.server.address() as { port: number }).port}`;
  const post = async (m: unknown, h: Record<string, string> = {}) => { const r = await fetch(`${at}/api/account`, { method: 'POST', headers: { origin: at, 'content-type': 'application/json', ...h }, body: typeof m === 'string' ? m : JSON.stringify(m) }); return [r.status, await r.json()] as const; };
  expect((await post({ do: 'code', mail: 'a@b.mk' }, { origin: 'https://other.example' }))[0]).toBe(403); expect((await post({ do: 'code', mail: 'a@b.mk' }, { 'content-type': 'text/plain' }))[0]).toBe(403); expect((await post('{'))[0]).toBe(400); expect((await post('x'.repeat(9000)).catch(() => [413]))[0]).toBe(413); expect(code).toBe('');
  expect(await post({ do: 'code', mail: 'a@b.mk' })).toEqual([200, { ok: true }]); expect((await post({ do: 'login', mail: 'a@b.mk', code }))[1]).toMatchObject({ ok: true, fresh: true });
  expect((await (await fetch(`${at}/api/stats`)).json()).accounts).toBe(true); app.close();
});

test('every name is there only once, and an account keeps its own', async () => {
  const o = office(), { room, enter } = town(o), names = () => room.players().map((p) => p.name);
  const a = enter('g1', { name: 'Кико' }), b = enter('g2', { name: 'kiko' }), c = enter('g3', { name: 'Кико' });
  expect(names()).toEqual(['Кико', 'kiko 2', 'Кико 3']); expect(b.c.last('note')!.text).toContain('kiko 2'); expect(a.c.last('note')).toBeUndefined();
  expect(enter('g1', { name: 'Кико' }).me().name).toBe('Кико'); expect(enter('g2', { name: 'kiko 2' }).me().name).toBe('kiko 2'); void c; // the same people again
  expect(enter('g4', { name: 'Александар Велики'.slice(0, 16) }).me().name).toBe('Александар Велик'); expect(enter('g5', { name: 'Александар Велик' }).me().name).toBe('Александар Вел 2');
  await member(o, 'e@f.mk', { name: 'Елена' }); expect(enter('g6', { name: 'Елена' }).me().name).toBe('Елена 2'); // away, still theirs
});

test('the people of the app stores get in without an email, and only they', async () => {
  const { box, acc } = office(); process.env.REVIEW_LOGIN = 'review@primer.mk:246810';
  try {
    expect(await acc.code('review@primer.mk', '9')).toEqual({ ok: true }); expect(box['review@primer.mk']).toBeUndefined();
    expect(acc.login({ mail: 'review@primer.mk', code: '111111' }, '9').ok).toBe(false); expect(acc.login({ mail: 'review@primer.mk', code: '246810' }, '9')).toMatchObject({ ok: true, fresh: true });
    await acc.code('ana@primer.mk', '9'); expect(box['ana@primer.mk']).toMatch(/^\d{6}$/);
  } finally { delete process.env.REVIEW_LOGIN; }
});
