/** Things to do, in Chrome: npx tsx scripts/todo-e2e.ts <url> fish|menus|car|race [3d|map] [phone]. Everybody here is new, so nobody has much money. */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { parkedCars, SHOWN } from '../shared/cars.js';
import { FISHING } from '../shared/fish.js';
import { forSaleAt } from '../shared/garage.js';
import { MAP } from '../shared/protocol.js';
import { atBar, blocked, buildWorld, OX, OY } from '../shared/world.js';
const [url, what, view = '3d', size = ''] = process.argv.slice(2), phone = size === 'phone', world = buildWorld(), car = parkedCars()[13]; mkdirSync('snapshots', { recursive: true });
const spots: Record<string, [number, number]> = { fish: [FISHING[0].at[0] + OX, FISHING[0].at[1] + OY], menus: [0, 0], car: [0, 0], race: [car.x - 1.8, car.y] };
for (let y = OY - 4; y < OY + 14 && !spots.menus[0]; y++) for (let x = OX - 4; x < OX + 23; x++) if (atBar(x + 0.5, y + 0.5) && !blocked(world, x + 0.5, y + 0.5)) spots.menus = [x + 0.5, y + 0.5];
for (const c of SHOWN) for (let k = 0; k < 24 && !spots.car[0]; k++) { const x = c.x + Math.cos(k / 4) * 2.2, y = c.y + Math.sin(k / 4) * 2.2; if (!blocked(world, x, y) && forSaleAt(x, y) >= 0) spots.car = [x, y]; }
const [x, y] = spots[what], browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
let bad = 0; const check = (ok: boolean, text: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', text); };
const page = await (await browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 780, height: 360 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone })).newPage(); page.setDefaultTimeout(20_000); page.on('pageerror', (e) => check(false, e.message));
await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: 'Ana', view: '${view}', music: false, picked: true })); if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: 'Ana', look: [1, 0, 0, 0, 1, 1, 0], map: ${MAP}, x: ${x}, y: ${y}, dir: 0, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false, car: null, carSeat: null } })); }`);
await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 }); await page.waitForSelector('#purse:not([hidden])'); await page.waitForTimeout(1500);
const shot = (n: string) => page.screenshot({ path: `snapshots/todo-${what}-${view}${phone ? '-phone' : ''}-${n}.png` }), use = () => (phone ? page.tap('#sit') : page.keyboard.press('KeyE')), ask = () => page.textContent('#ask'), toast = async () => (await page.textContent('#toast')) ?? '';
const app = async (name: string) => { if (phone) await page.tap('#s-phone, #t-phone').catch(() => page.evaluate(`document.querySelector('#s-phone').click()`)); else await page.keyboard.press('KeyP'); await page.waitForTimeout(700); const b = page.locator('#phone .app', { hasText: name }), box = await b.boundingBox(), scr = await page.locator('#phone').boundingBox(); check(!!box && !!scr && box.y >= 0 && box.y + box.height <= page.viewportSize()!.height, `${name} is on the phone, in sight`); await shot(`phone-${name === 'Задачи' ? 1 : 2}`); if (phone) await b.tap(); else await b.click(); await page.waitForSelector('#ask:not([hidden])'); await page.waitForTimeout(300); };
if (what === 'fish') {
  await use(); await page.waitForTimeout(900); await shot('1'); check(/Чекај/.test(await toast() + (await page.textContent('body'))), 'the line is in the water');
  await page.waitForFunction(`/Гризе/.test(document.querySelector('#toast').textContent)`, null, { timeout: 16_000 }); await shot('2'); await use(); await page.waitForTimeout(500); const t = await toast(); check(/кг|Барем|Обиди се пак/.test(t), `pulled out: ${t}`); await shot('3');
}
if (what === 'menus') {
  // Somebody who walks by would be offered instead of the bartender
  const hid = async () => { const n = await page.locator('#phone .app').count(), low = await page.locator('#phone .app').last().boundingBox(); check(n === 14 && !!low && low.y + low.height <= page.viewportSize()!.height, `all ${n} apps are in sight`); };
  await page.evaluate(`document.querySelector('#s-phone').click()`); await page.waitForTimeout(700); await hid(); await page.evaluate(`document.querySelector('#s-phone').click()`); await page.waitForTimeout(500);
  await app('Задачи'); check(/од 3/.test((await ask())!) && (await page.locator('#ask-list .btn').count()) === 3, 'three things for today'); await shot('tasks'); await page.click('#ask-close');
  await app('Гаража'); check(/Аутовелт/.test((await ask())!), 'the garage knows where to buy one'); await shot('garage'); await page.click('#ask-close');
  await page.evaluate(`document.querySelector('#purse').click()`); await page.waitForSelector('#ask:not([hidden])'); await shot('work'); check(['Достава', 'Риболов', 'Трка'].every((w) => page !== null && w) && /Достава.*Риболов.*Трка/s.test((await ask())!), 'the new work is on the list');
  await page.click('#todo nav .btn:nth-child(2)'); await page.locator('#todo .row', { hasText: 'Трки' }).click(); await page.waitForTimeout(300); check(/Западен круг/.test((await ask())!), 'the races'); await shot('races'); await page.click('#ask-close');
  console.log('button:', await page.locator('#sit').textContent()); await shot('bar'); for (let i = 0; i < 20 && !/шанкер/.test((await page.locator('#sit').textContent()) ?? '') && phone; i++) await page.waitForTimeout(500); await use(); await page.waitForTimeout(500); await shot('talk'); await page.waitForSelector('#ask:not([hidden])', { timeout: 5000 }); await page.locator('#ask-list .btn', { hasText: 'Достава' }).click(); await page.waitForSelector('#job:not([hidden])'); const j = await page.textContent('#job-text'); check(/^Однеси/.test(j!), `a parcel: ${j}`); await shot('parcel');
}
if (what === 'car') { await use(); await page.waitForSelector('#ask:not([hidden])'); check(/Купи за \d+ ден/.test((await ask())!), `for sale: ${(await page.textContent('#ask-title'))}`); await shot('1'); await page.locator('#ask-list .btn').first().click(); await page.waitForTimeout(700); check(/Ти требаат/.test(await toast()), `too poor: ${await toast()}`); }
if (what === 'race') {
  await use(); await page.waitForTimeout(1200); await page.evaluate(`document.querySelector('#purse').click()`); await page.click('#todo nav .btn:nth-child(2)'); await page.locator('#todo .row', { hasText: 'Трки' }).click(); await page.waitForTimeout(300); await page.locator('#ask-list .btn', { hasText: 'Круг околу' }).click();
  await page.waitForSelector('#job:not([hidden])'); check(/стартот/.test((await page.textContent('#job-text'))!), 'the way to the start is shown'); await shot('1');
}
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
