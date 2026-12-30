/** Fines and sentences in the real page: the bar in every state on a desk and on phones, the pages, the officer, and the room. It is the town itself, like police-e2e.ts; pictures land in snapshots/law-*.png: TOWN=3105 npx tsx scripts/law-e2e.ts http://localhost:5215 [some of: desk wide low small room]; ONLY=red,seat for a few scenes */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { createApp } from '../server/app.js';
import { parkedCars, PATROL } from '../shared/cars.js';
import { MAP } from '../shared/protocol.js';
import { inPrison, PRISON } from '../shared/station.js';
import { OX, OY } from '../shared/world.js';

mkdirSync('snapshots', { recursive: true });
const [, , url = 'http://localhost:5173', ...some] = process.argv, secret = (n: string) => `purse-of-${n}`.padEnd(24, 'x'), file = join(mkdtempSync(join(tmpdir(), 'purses-')), 'purses.json'), now = Date.now(), H = 3_600_000, D = 24 * H, car = parkedCars().filter((c) => c.id !== PATROL.id)[4];
const fine = (den: number, step: number, due?: number, what = 'Казна за паркинг, Маршал Тито') => ({ den, what, k: 0, first: 60, step, at: now - D, ...(due && { due: now + due }) }), SIZES = { desk: [1512, 860], wide: [844, 390], low: [667, 331], small: [640, 360] } as const;
interface Scene { bills?: object[]; law?: object; coins?: number; car?: number; at?: [number, number]; run?: (p: Seen) => Promise<void> }
interface Seen { page: Page; name: string; last(t: string): any; me(): any; send(m: object): void; shot(n?: string): Promise<void>; id(): string }
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms)), until = async (ok: () => boolean, ms = 8000) => { for (let i = 0; i < ms / 100 && !ok(); i++) await pause(100); return ok(); };
let bad = 0; const check = (ok: boolean, what: string) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const term = { s: 3, most: 3, from: now - 4 * H, full: now + 8 * H, until: now + 6.8 * H, why: 'Неплатена казна', step: 3, cool: now + 7 * D + 8 * H }, SCENES: Record<string, Scene> = {
  blue: { bills: [fine(54, 0, 20 * H), fine(75, 2, 40 * H, 'Бегство од полиција')], run: async (s) => { await s.page.click('#due .text'); await s.page.waitForTimeout(500); await s.shot('page'); await s.page.locator('#law .row .btn', { hasText: 'Плати дел' }).first().click(); await s.shot('part'); } },
  fresh: { bills: [{ den: 60, what: 'Казна за паркинг' }], run: async (s) => { check(await until(() => !s.last('law').bills[0]?.fresh), `${s.name}: what lay on the screen counts as seen`); await s.page.click('#due .go'); check(await until(() => !s.last('law').bills.length), `${s.name}: one press pays it`); } },
  work: { bills: [fine(75, 2, 40 * H)], run: async (s) => { s.send({ t: 'work', k: 'waiter' }); await s.page.waitForTimeout(900); await s.shot('job'); } },
  drive: { bills: [fine(90, 3, 5 * H)], car: car.id, at: [car.x + 1.6, car.y], run: async (s) => { s.send({ t: 'board', c: car.id }); await s.page.waitForTimeout(900); await s.shot('car'); } },
  red: { bills: [fine(120, 4), fine(80, 0, 5 * D, 'Пајакот ти ја однесе колата')], coins: 30, run: async (s) => { await s.page.click('#s-phone'); await s.page.waitForTimeout(700); await s.shot('phone'); await s.page.keyboard.press('KeyP'); (app.room as any).law.asks((app.room as any).locals.get(s.id()).p, (app.room as any).locals.get(s.id()).purse, 'Полицаец Трајче'); await s.page.waitForSelector('#law[open]'); await s.page.waitForTimeout(1500); await s.shot('ask'); } },
  seat: { bills: [fine(90, 3, 20 * 60_000)], run: async (s) => { s.send({ t: 'sit', table: 0, mic: false }); await s.page.waitForTimeout(900); await s.shot('table'); } },
  clean: { law: { step: 1, cool: now + 3.2 * D } }, back: { bills: [fine(75, 2, 40 * H)], law: { here: now - 5 * D }, run: async (s) => { await s.page.waitForSelector('#law[open]'); await s.page.waitForTimeout(400); await s.shot('page'); } },
  cell: { law: term, coins: 40_000, bills: [{ den: 240, what: 'Остаток по казна', k: 2, first: 240, step: 0, at: now }], run: async (s) => { await s.page.click('#due .go'); await s.page.waitForTimeout(500); await s.shot('inside'); for (const [i, n] of ['подот', 'компирот', 'голем'].entries()) { s.send({ t: 'law', do: 'job', v: i }); (app.room as any).law.memory((app.room as any).locals.get(s.id()).purse).jobAt = 0; await s.page.waitForTimeout(400); await s.shot(`task${i}`); const m = (app.room as any).law.memory((app.room as any).locals.get(s.id()).purse); check(await s.page.locator('#law', { hasText: n }).isVisible(), `${s.name}: job ${i}`); m.task = undefined; } } },
};
const app = createApp({ purses: file }), want = some.length ? some : ['desk', 'wide', 'low', 'small', 'room'], key = (n: string) => createHash('sha256').update(secret(n)).digest('base64url').slice(0, 22), all: Record<string, object> = {};
for (const size of [...want, 'room']) for (const [n, { bills, law, coins = 500 }] of Object.entries(SCENES)) all[key(`${size}-${n}`)] = { coins, xp: 9000, drinks: [], seen: 1, needs: [90, 90, 90, 90], ...(bills && { bills }), ...(law && { law }) };
writeFileSync(file, JSON.stringify(all)); app.room.purses = new (app.room.purses.constructor as any)(file); await new Promise<void>((ok) => app.server.listen(Number(process.env.TOWN ?? 3101), ok));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
async function visit(size: keyof typeof SIZES | 'room', n: string, scene: Scene, view = 'map'): Promise<Seen> {
  const [width, height] = SIZES[size === 'room' ? 'desk' : size], small = !/desk|room/.test(size), name = `${size}-${n}`, me = { map: MAP, x: scene.at?.[0] ?? OX + 7.5, y: scene.at?.[1] ?? OY + 2.5, dir: 3, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false }, got: any[] = []; let line: any;
  const page = await (await browser.newContext({ viewport: { width, height }, ...(small && { hasTouch: true, isMobile: true }) })).newPage(); page.setDefaultTimeout(12_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.routeWebSocket(/api\/ws/, (ws) => { line = ws.connectToServer(); ws.onMessage((m) => line.send(m)); line.onMessage((m: any) => { try { got.push(JSON.parse(String(m))); } catch { /* sound */ } ws.send(m); }); });
  await page.addInitScript(`for (const k of ['grown', 'founder', 'hello', 'good', 'goal', 'other', 'taxi', 'later']) localStorage.setItem('prolet-step-' + k, '1'); localStorage.setItem('prolet-purse', '${secret(name)}'); localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view, look: [1, 0, 0, 1, 1, 0, 0, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); await until(() => got.some((m) => m.t === 'law'), 20_000); await page.waitForTimeout(view === '3d' ? 9000 : 1500); const id = () => got.filter((m) => m.t === 'welcome').at(-1).id;
  const s: Seen = { page, name, id, last: (t) => got.filter((m) => m.t === t).at(-1), me: () => app.room.players().find((p) => p.id === id()), send: (m) => line.send(JSON.stringify(m)), shot: async (k = 'bar') => { await page.screenshot({ path: `snapshots/law-${size}-${n}-${k}.png` }); } };
  await s.shot(); check(await page.locator('#due').isVisible(), `${name}: the bar is there`);
  /** Nothing one needs lies under the bar, and it does not stick out. */
  const over = async (when: string) => { const r = await page.evaluate(`(() => { const d = document.querySelector('#due').getBoundingClientRect(), out = d.left < 0 || d.right > innerWidth ? ['the edge'] : []; for (const q of ['#job', '#mini', '#dash', '#stick', '#jump', '#talk', '#hotbar .slot', '#purse', '#health', '#needs', '#sit', '#s-siren', '#on-call', '#phone', '#tabla-pill', '#table-panel', '#chat-form']) for (const e of document.querySelectorAll(q)) { const b = e.getBoundingClientRect(); if (e.checkVisibility({ visibilityProperty: true }) && b.width && b.left < d.right - 1 && b.right > d.left + 1 && b.top < d.bottom - 1 && b.bottom > d.top + 1) out.push(q); } const b = document.querySelector('#due .go').getBoundingClientRect(); if (b.width && b.height < 44) out.push('a small button'); return out; })()`) as string[]; check(!r.length, `${name}: ${when}, the bar is clear of everything${r.length ? `: ${r.join(' ')}` : ''}`); };
  await over('at first'); const was = s.shot; s.shot = async (k) => { await was(k); if (/job|car|table/.test(k ?? '')) await over(k!); }; try { await scene.run?.(s); } catch (e) { check(false, `${name}: ${(e as Error).message.split('\n')[0]}`); } return s;
}
for (const size of want.filter((q) => q !== 'room') as (keyof typeof SIZES)[]) { const l = Object.entries(SCENES).filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').includes(n)); for (let i = 0; i < l.length; i += 4) for (const s of await Promise.all(l.slice(i, i + 4).map(([n, c]) => visit(size, n, c)))) await s.page.context().close(); }
if (want.includes('room')) {
  const s = await visit('room', 'cell', { ...SCENES.cell, run: undefined }, '3d'), in_ = () => inPrison(s.me().x, s.me().y); check(in_(), 'whoever serves a sentence is in the room'); for (const k of ['KeyD', 'KeyW', 'KeyA', 'KeyS', 'KeyD']) { await s.page.keyboard.down(k); await pause(1500); await s.page.keyboard.up(k); } check(in_(), 'and walking does not lead out');
  await s.shot('walk'); s.send({ t: 'sit', table: (await import('../shared/world.js')).buildWorld().tables.find((t) => t.cafe === PRISON)!.id, mic: false }); await pause(2500); await s.shot('table'); check(s.me().table !== null, 'one can sit down there');
}
console.log(bad ? `PROBLEMS: ${bad}` : 'all good'); await browser.close(); app.close(); process.exit(bad ? 1 : 0);
