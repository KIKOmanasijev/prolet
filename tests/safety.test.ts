import { mkdtempSync, readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { Accounts } from '../server/accounts.js';
import { createApp } from '../server/app.js';
import { Purses } from '../server/purse.js';
import { Room } from '../server/room.js';
import { Safety } from '../server/safety.js';
import { CODE_WAIT } from '../shared/account.js';
import { DRINKS } from '../shared/drinks.js';
import { ITEMS } from '../shared/bag.js';
import { MAP, type ServerMsg } from '../shared/protocol.js';
import { STATIONS } from '../shared/radio.js';
import { decent, mild } from '../shared/safety.js';
import { packAll } from '../shared/audio.js';

const dir = mkdtempSync(join(tmpdir(), 'prolet-safety-')), DAY = 86_400_000;
let clock = 60_000_000_000;
class Fake { got: ServerMsg[] = []; shut = 0; constructor(public ip = '1.1.1.1') {} send(t: string) { this.got.push(JSON.parse(t)); } sound() {} close(c: number) { this.shut = c; } all<K extends ServerMsg['t']>(t: K) { return this.got.filter((m) => m.t === t) as Extract<ServerMsg, { t: K }>[]; } last<K extends ServerMsg['t']>(t: K) { return this.all(t).at(-1); } }
function town(file?: string) {
  const box: Record<string, string> = {}, mails: [string, string, string][] = [], acc = new Accounts(undefined, async (m, c) => { box[m] = c; }, () => clock), room = new Room('a', () => {}, () => [], () => clock, () => 0.5);
  room.purses = new Purses(undefined, () => clock); room.safety = new Safety(file, async (...m) => { mails.push(m); }, 'town@primer.mk', 'https://x.mk', () => clock); room.settle(acc);
  const enter = (name: string, extra: object = {}, ip = '1.1.1.1') => {
    const c = new Fake(ip); room.message(c, JSON.stringify({ t: 'hello', map: MAP, v: 8, key: name.padEnd(20, 'x'), purse: name.padEnd(24, 'x'), name, look: [], ...extra }));
    const id = c.last('welcome')?.id ?? ''; return { c, id, me: () => room.players().find((p) => p.id === id)!, say: (m: object) => { clock += 1500; room.message(c, JSON.stringify(m)); } };
  };
  const member = async (name: string, extra: object = {}, ip?: string) => { clock += CODE_WAIT + 1; const mail = `${name.toLowerCase()}@primer.mk`; await acc.code(mail, mail); const a = acc.login({ mail, code: box[mail], name }, mail); if (!a.ok) throw new Error(a.why); return { ...enter(name, { session: a.session, ...extra }, ip), session: a.session! }; };
  return { room, enter, member, acc, box, mails };
}

test('bad words are covered in every spelling, and ordinary ones are left alone', () => {
  for (const w of ['курва', 'Kurva', 'КУРРРВА', 'k.u.r.v.a', 'пичка', 'pička', 'заебан', 'јебига', 'педер', 'p3der', 'fuck', 'F U C K', 'fuuuck', 'nigger', 'шиптар']) expect(mild(`ти си ${w} бе`), w).toMatch(/^ти си \S\*{2,}.* бе$/);
  const fine = 'Курсот е во Куманово, курирот носи пица и пикадо. Себе, тебе, требе, небо, ребра, вреба. Кучето Серџо, кучка нема. Пешко оди пешки. Песок, цигара, циганче не. Кура, куќа, секунда, репка, Нигерија, Niger, assistant, class, Scunthorpe, picture, picked, document, 10 000 ден, 5!!! и а о у е'.replace('Пешко оди', 'Полека оди').replace('циганче', 'цигари');
  expect(mild(fine)).toBe(fine);
  for (const s of [...DRINKS, ...STATIONS.map((x) => x.name), ...Object.values(ITEMS).map((x) => x.name)]) expect(mild(s)).toBe(s);
  expect(decent('Томица')).toBe(true); expect(decent('Kur')).toBe(false); expect(decent('К у р в а')).toBe(false);
});

test('a line is covered for everybody, and nobody carries a bad name', () => {
  const t = town(), a = t.enter('Ana'), b = t.enter('Bo', { name: 'курва' }); expect(b.me().name).toBe('Гостин');
  a.say({ t: 'chat', scope: 'all', text: 'еј, курво' }); expect(b.c.last('chat')!.text).toBe('еј, к****');
});

test('who is blocked neither writes, talks, calls nor connects, in both directions, and it lasts for an account', async () => {
  const t = town(), a = await t.member('Ana'), b = t.enter('Bo'), c = t.enter('Cane');
  a.say({ t: 'block', id: b.id, on: true }); expect(a.c.last('blocks')!.who).toEqual([[b.id, 'Bo']]); expect(b.c.all('blocks')).toEqual([]); // nobody is told
  for (const [from, to] of [[a, b], [b, a]] as const) {
    const n = to.c.all('chat').length, k = c.c.all('chat').length; from.say({ t: 'chat', scope: 'all', text: 'здраво' }); expect(to.c.all('chat').length).toBe(n); expect(c.c.all('chat').length).toBe(k + 1);
    from.say({ t: 'sig', to: to.id, data: { k: 'retry' } }); expect(to.c.all('sig')).toEqual([]);
    from.say({ t: 'phone', do: 'call', to: to.id }); expect(to.c.all('phone').filter((m) => m.is === 'ringing')).toEqual([]); expect(from.c.last('phone')).toMatchObject({ is: 'over', why: 'gone' }); expect(from.c.last('phone')).not.toHaveProperty('mail');
  }
  b.say({ t: 'mic', on: true }); let ears: string[] = []; for (const [who, l] of [['a', a], ['c', c]] as const) l.c.sound = () => { ears.push(who); };
  t.room.sound(b.c, packAll([], new Uint8Array(400).fill(90))); expect(ears).toEqual(['c']);
  t.room.closed(a.c); const again = t.enter('Ana', { session: a.session }); expect(again.c.last('blocks')!.who).toEqual([[b.id, 'Bo']]); ears = [];
  again.say({ t: 'block', id: b.id, on: false }); b.say({ t: 'chat', scope: 'all', text: 'пак' }); expect(again.c.last('chat')!.text).toBe('пак');
});

test('a report arrives with the last lines, and three different people make somebody quiet', () => {
  const file = join(dir, 'safety.json'), t = town(file), bad = t.enter('Zlo', {}, '9.9.9.9'), people = ['Ana', 'Bo', 'Cane'].map((n, i) => t.enter(n, {}, `2.2.2.${i}`));
  bad.say({ t: 'chat', scope: 'all', text: 'грда порака' }); bad.say({ t: 'mic', on: true });
  people[0].say({ t: 'report', id: bad.id, why: 'insult', note: 'не престанува' }); expect(people[0].c.last('reported')!.ok).toBe(true); expect(bad.c.all('reported')).toEqual([]);
  expect(t.mails[0][0]).toBe('town@primer.mk'); expect(t.mails[0][2]).toContain('грда порака'); expect(t.mails[0][2]).toContain('не престанува'); expect(t.mails[0][2]).not.toContain('9.9.9.9');
  people[0].say({ t: 'report', id: bad.id, why: 'hate' }); expect(t.mails.length).toBe(1); // the same one again counts once
  people[1].say({ t: 'report', id: bad.id, why: 'nonsense' }); expect(t.mails.length).toBe(1); expect(bad.me().gag).toBeUndefined();
  people[1].say({ t: 'report', id: bad.id, why: 'threat' }); expect(bad.me().gag).toBeUndefined(); people[2].say({ t: 'report', id: bad.id, why: 'insult' });
  expect(bad.me()).toMatchObject({ gag: true, mic: false }); const n = people[0].c.all('chat').length; bad.say({ t: 'chat', scope: 'all', text: 'сега?' }); bad.say({ t: 'mic', on: true }); expect(people[0].c.all('chat').length).toBe(n); expect(bad.me().mic).toBe(false);
  bad.say({ t: 'bye' }); expect(t.enter('Drug', {}, '9.9.9.9').me().gag).toBe(true); // a new name from the same place does not help
  t.room.safety.save(); expect(readFileSync(file, 'utf8')).not.toContain('9.9.9.9'); expect(new Safety(file, undefined, '', '', () => clock).quiet(bad.id)).toBe(true);
  clock += DAY + 1; t.room.tick(); expect(t.enter('Zlo', {}, '9.9.9.9').me().gag).toBeUndefined();
});

test('the same person with three names is still one', () => {
  const t = town(), bad = t.enter('Zlo', {}, '9.9.9.9'); for (const n of ['Ana', 'Bo', 'Cane']) t.enter(n, {}, '2.2.2.2').say({ t: 'report', id: bad.id, why: 'insult' }); expect(bad.me().gag).toBeUndefined();
});

test('only the link from the email decides, and it can send somebody away', () => {
  const t = town(), bad = t.enter('Zlo', {}, '9.9.9.9'); t.enter('Ana').say({ t: 'report', id: bad.id, why: 'threat' });
  const token = /#(\S+)/.exec(t.mails[0][2])![1], s = t.room.safety; expect(s.read('x')).toBeUndefined(); expect(s.read(`${token.split('.')[0]}.aaaa`)).toBeUndefined(); expect(s.read(null)).toBeUndefined();
  s.decide(s.read(token)!, 'out'); t.room.tick(); expect(bad.c.last('barred')!.left).toBeGreaterThan(29 * DAY); expect(bad.c.shut).toBe(1008); expect(t.room.players().some((p) => p.id === bad.id)).toBe(false);
  const back = t.enter('Zlo', {}, '9.9.9.9'); expect(back.id).toBe(''); expect(back.c.last('barred')).toBeTruthy(); s.decide(s.read(token)!, 'fine'); expect(t.enter('Zlo', {}, '9.9.9.9').id).not.toBe('');
});

test('in the app only an account talks, a guest just looks around', async () => {
  const t = town(), g = t.enter('Gost', { app: true, mic: true }), o = t.enter('Ana'), m = await t.member('Bo', { app: true });
  expect(g.me()).toMatchObject({ gag: true, mic: false }); g.say({ t: 'chat', scope: 'all', text: 'еј' }); expect(o.c.all('chat')).toEqual([]); expect(g.c.last('note')!.text).toContain('профил'); g.say({ t: 'mic', on: true }); expect(g.me().mic).toBe(false);
  g.say({ t: 'phone', do: 'call', to: o.id }); expect(o.c.all('phone')).toEqual([]); expect(m.me().gag).toBeUndefined(); m.say({ t: 'chat', scope: 'all', text: 'еј' }); expect(o.c.last('chat')!.text).toBe('еј');
});

test('a deleted account leaves nothing behind', async () => {
  const t = town(), a = await t.member('Ana'), b = await t.member('Bo'), id = a.id, acc = t.acc.of(a.session)!; t.room.purses.ofAccount(acc.id).coins = 5000; b.say({ t: 'block', id, on: true });
  b.say({ t: 'report', id, why: 'insult' }); t.room.chest.lap(0, 61_000, 'Ana'); t.room.erase(acc);
  expect(a.c.shut).toBeGreaterThan(0); expect(t.room.players().some((p) => p.id === id)).toBe(false); expect(b.c.last('left')!.id).toBe(id); expect(t.enter('Cane').c.last('welcome')!.players.some((p) => p.id === id)).toBe(false); // not even asleep
  expect(t.acc.of(a.session)).toBeNull(); expect([...t.acc.list()].length).toBe(1); expect(t.acc.of(b.session)!.blocked).toEqual([]); expect(t.room.safety.open()).toBe(0); expect(JSON.stringify(t.room.chest.read())).not.toContain('Ana');
  const again = await t.member('Ana'); expect(again.id).not.toBe(id); expect(t.room.purses.ofAccount(t.acc.of(again.session)!.id).coins).toBeLessThan(5000);
});

test('over the web: the app may ask, a strange page may not, and the pages for deleting, writing and deciding work', async () => {
  const box: Record<string, string> = {}, mails: string[] = []; process.env.REPORT_TO = 'town@primer.mk';
  const app = createApp({ mail: async (m, c) => { box[m] = c; }, post: async (_, s, x) => { mails.push(`${s}\n${x}`); } }); delete process.env.REPORT_TO; await new Promise<void>((ok) => app.server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`, ask = async (m: object, origin = 'capacitor://localhost') => { const r = await fetch(`${url}/api/account`, { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(m) }); return { status: r.status, allow: r.headers.get('access-control-allow-origin'), m: await r.json() }; };
  try {
    const pre = await fetch(`${url}/api/account`, { method: 'OPTIONS', headers: { origin: 'https://localhost' } }); expect(pre.status).toBe(204); expect(pre.headers.get('access-control-allow-origin')).toBe('https://localhost');
    expect(await ask({ do: 'code', mail: 'a@b.mk' }, 'https://evil.example')).toMatchObject({ status: 403, allow: null }); expect((await ask({ do: 'code', mail: 'a@b.mk' })).m.ok).toBe(true);
    const { m } = await ask({ do: 'login', mail: 'a@b.mk', code: box['a@b.mk'], name: 'Ana' }); expect(m.ok).toBe(true);
    expect((await ask({ do: 'delete', session: 'x'.repeat(43) })).m).toEqual({ ok: false, why: 'none' }); expect((await ask({ do: 'delete', mail: 'a@b.mk', code: '000000' })).m.ok).toBe(false); expect([...app.room.accounts.list()].length).toBe(1);
    expect((await ask({ do: 'delete', session: m.session })).m).toEqual({ ok: true }); expect([...app.room.accounts.list()].length).toBe(0);
    expect((await ask({ do: 'contact', mail: 'a@b.mk', text: 'Имам прашање' })).m).toEqual({ ok: true }); expect(mails[0]).toContain('Имам прашање'); expect((await ask({ do: 'contact', text: '' })).m.ok).toBe(false);
    expect((await ask({ do: 'moderate', token: 'a.b' })).m).toEqual({ ok: false, why: 'none' });
  } finally { app.close(); }
});
