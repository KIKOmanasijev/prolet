/** Mopeds in the real page, on a desk and on a phone held sideways: from the side, from behind, in a bend, two on one, after a fall, on the map. It is the town itself, like power-e2e.ts; pictures land in snapshots/moped-*.png: TOWN=3121 npx tsx scripts/moped-e2e.ts http://localhost:5231 [desk wide] */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { createApp } from '../server/app.js';
import { SHOWN } from '../shared/cars.js';
import { CAREERS } from '../shared/careers.js';
import { xpFor } from '../shared/levels.js';
import { mopedColor, STANDS } from '../shared/moped.js';
import { MAP } from '../shared/protocol.js';
import { CHASER } from '../shared/traffic.js';
import { OX, OY } from '../shared/world.js';

mkdirSync('snapshots', { recursive: true }); const [, , url = 'http://localhost:5173', ...some] = process.argv, SIZES = { desk: [1512, 860], wide: [844, 390] } as const, want = (some.length ? some : ['desk', 'wide']) as (keyof typeof SIZES)[];
const secret = (n: string) => `purse-of-moped-${n}`.padEnd(24, 'x'), key = (n: string) => createHash('sha256').update(secret(n)).digest('base64url').slice(0, 22), file = join(mkdtempSync(join(tmpdir(), 'moped-')), 'purses.json');
let bad = 0; const check = (ok: boolean, what: string) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const ranks = CAREERS.map((c) => (c === 'courier' ? 2 : 1)), work = { s: CAREERS.map(() => 9), r: ranks, k: CAREERS.map(() => 0), t: CAREERS.map(() => 0), on: [CAREERS.indexOf('courier')] };
writeFileSync(file, JSON.stringify(Object.fromEntries(['desk', 'wide'].flatMap((n) => [n, `${n}2`]).map((n) => [key(n), { coins: 5000, xp: xpFor(12), drinks: [], seen: 1, needs: [90, 90, 90, 90], work }]))));
const app = createApp({ purses: file }), room = app.room as any; room.purses = new room.purses.constructor(file); await new Promise<void>((ok) => app.server.listen(Number(process.env.TOWN ?? 3101), ok));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
type Size = 'desk' | 'wide';
async function enter(size: Size, who: string, name: string, look: number[], x: number, y: number, view: 'map' | '3d') {
  const [width, height] = SIZES[size], page: Page = await (await browser.newContext({ viewport: { width, height }, ...(size === 'wide' && { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }) })).newPage(); page.setDefaultTimeout(15_000); page.on('pageerror', (e) => check(false, `${who}: ${e.message}`));
  const me = { map: MAP, x, y, dir: 3, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false };
  await page.addInitScript(`for (const k of ['grown', 'founder', 'hello', 'good', 'goal', 'other', 'taxi', 'later']) localStorage.setItem('prolet-step-' + k, '1'); localStorage.setItem('prolet-purse', '${secret(who)}'); localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view, look, music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); await page.waitForFunction('window.town?.me.x > 0'); return page;
}
const local = (name: string) => [...room.locals.values()].find((l: any) => l.p.name === name);
async function flow(size: Size, i: number) {
  const s = STANDS[i * 2], name = `Мила${i}`, page = await enter(size, size, name, [1, 0, 0, 1, 1, 0, 0, 0], OX + 6, OY + 2, '3d'), shot = async (n: string) => { await page.screenshot({ path: `snapshots/moped-${size}-${n}.png` }); };
  const run = <T>(js: string) => page.evaluate(js) as Promise<T>, wait = (ms: number) => page.waitForTimeout(ms), look = (yaw: number, pitch = 0.16) => run(`(() => { const v = town.view(); if (v) { v.drive = v.chase = () => {}; v.yaw = ${yaw}; v.pitch = ${pitch}; } })()`), put = (x: number, y: number) => { Object.assign(local(name).p, { x, y }); return run(`Object.assign(town.me, { x: ${x}, y: ${y}, vx: 0, vy: 0 }); town.others.forEach((p) => { if (p.name === '${name}') p.body.place(${x}, ${y}); })`); };
  try {
    await page.waitForFunction('!!town.view()', null, { timeout: 45_000 }); await wait(2500);
    // At the wrong moment nobody gets one
    await put(s.x, s.y + 1.7); await wait(700); await look(0.6); await wait(500); await shot('stand'); await page.keyboard.press('KeyE'); await wait(500); check(local(name).p.car == null, `${size}: not without work`);
    await put(OX + 7.5, OY + 4.5); await wait(600); room.jobs.startDeliver(local(name).p); await wait(400); if (!room.jobs.doing.has(local(name).p.id)) room.jobs.set(local(name).p.id, room.jobs.toBack()); check(room.jobs.doing.get(local(name).p.id)?.k === 'deliver', `${size}: delivers`);
    await put(s.x, s.y + 1.7); await wait(700); await page.keyboard.press('KeyE'); await page.waitForFunction('town.me.car !== null'); check(local(name).p.car === CHASER + 1 + i * 2, `${size}: on a work moped`); await wait(1500);
    await look(Math.PI / 2 + 0.12, 0.05); await wait(900); await shot('side'); await look(0.12 + Math.PI, 0.1); await wait(700); await shot('front'); await look(-0.12, 0.2); await wait(700); await shot('behind');
    await run('(() => { const v = town.view(); delete v.drive; delete v.chase; })()'); const c = `town.cars.get(town.me.car)`; await run(`Object.assign(${c}, { x: ${OX - 7}, y: ${OY + 5}, a: Math.PI, v: 0 })`); room.cars[CHASER + 1 + i * 2].x = OX - 7; room.cars[CHASER + 1 + i * 2].y = OY + 5; await wait(400);
    await page.keyboard.down('KeyW'); await wait(1900); const v = await run<number>(`${c}.v`); check(v > 8 && v < 13.7, `${size}: ${(v * 3.6).toFixed(0)} km/h after two seconds`); await shot('drive'); await page.keyboard.down('KeyD'); await wait(450); await shot('bend'); await page.keyboard.up('KeyD'); await page.keyboard.up('KeyW'); await page.keyboard.down('Space'); await wait(900); await page.keyboard.up('Space');
    await page.keyboard.press('KeyF'); await wait(150); await shot('stop');
    // A fall
    room.crashed(local(name), { v: 11 }); await wait(420); await shot('fall'); check(local(name).p.car == null, `${size}: off the moped`); check(local(name).purse.hp > 60, `${size}: a little hurt`); await wait(1600); await shot('after');
    // One's own, with somebody behind
    room.jobs.stop(local(name).p.id); const lot = SHOWN.findIndex((q) => q.color === mopedColor(i)), at = SHOWN[lot]; let spot = [at.x, at.y + 2.3]; await put(spot[0], spot[1]); local(name).p.x = spot[0]; local(name).p.y = spot[1]; await wait(1500); await look(0.3, 0.2); await wait(1200); await shot('lot'); room.message(local(name).conn, JSON.stringify({ t: 'car', do: 'buy', n: lot })); await wait(500); check(local(name).purse.moped === mopedColor(i), `${size}: bought one, ${local(name).purse.coins} den left`);
    const mine = room.carOf(local(name).p.id, true); check(mine !== undefined, `${size}: it waits on the street`); const m = room.cars[mine]; await put(m.x + 1, m.y); await wait(800); await page.keyboard.press('KeyE'); await wait(700);
    const other = await enter(size, `${size}2`, `Јане${i}`, [2, 4, 3, 4, 2, 0, 0, 0], m.x - 1, m.y + 0.5, 'map'); await wait(900); room.message(local(`Јане${i}`).conn, JSON.stringify({ t: 'board', c: mine })); await wait(2500); check(local(`Јане${i}`).p.carSeat === 1, `${size}: two on one`);
    await look(-m.a + Math.PI / 2, 0.06); await wait(900); await shot('two'); await other.screenshot({ path: `snapshots/moped-${size}-map.png` }); await page.keyboard.down('KeyW'); await wait(900); await other.screenshot({ path: `snapshots/moped-${size}-map2.png` }); await page.keyboard.up('KeyW'); await look(-m.a + 2.3, 0.1); await run('town.view().dist = 0.6'); await wait(900); await shot('close'); await run('(() => { const v = town.view(); v.dist = 3; delete v.drive; delete v.chase; town.night(1); })()'); await run(`Object.assign(${c}, { x: ${OX + 20}, y: ${OY + 78 + i * 3}, a: Math.PI / 2, v: 0 })`); Object.assign(m, { x: OX + 20, y: OY + 78 + i * 3 }); await wait(700); await page.keyboard.down('KeyW'); await wait(1100); await shot('night'); await page.keyboard.up('KeyW');
  } catch (e) { check(false, `${size}: ${(e as Error).message.split('\n').slice(0, 3).join(' ')}`); await shot('broken'); }
}
await Promise.all(want.map((s, i) => flow(s, i)));
console.log(bad ? `PROBLEMS: ${bad}` : 'all good'); await browser.close(); app.close(); process.exit(bad ? 1 : 0);
