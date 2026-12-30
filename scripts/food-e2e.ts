/** Something to eat in Prolet, from the menu to the empty plate, in Chrome: npx tsx scripts/food-e2e.ts <url> [3d|map] [0|1|2: which dish] [phone] */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { FOODS } from '../shared/food.js';
import { MAP } from '../shared/protocol.js';
import { buildWorld } from '../shared/world.js';
const [url, view = '3d', which = '0', size = ''] = process.argv.slice(2), phone = size === 'phone', world = buildWorld(), table = world.tables.findIndex((t) => !t.cafe && !t.tall && t.seats.length > 2); mkdirSync('snapshots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
/** Somebody at the table who orders this. */
async function guest(food: number) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 780, height: 360 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone })).newPage(), name = ['Ana', 'Bo', 'Cy'][food], s = world.tables[table].seats[food]; page.setDefaultTimeout(25_000);
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view, music: false }))}); if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: '${name}', look: [${food}, 0, 0, 0, 1, ${food}, 0], map: ${MAP}, x: ${s.x}, y: ${s.y}, dir: ${s.dir}, table: ${table}, seat: ${food}, drink: null, laptop: false, bank: false, wantMic: false } })); }`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 }); await page.waitForTimeout(1500);
  const shot = (n: string) => page.screenshot({ path: `snapshots/food-${view}${phone ? '-phone' : ''}-${food}-${n}.png` });
  await page.evaluate(`document.querySelector('#t-order').click()`); await page.waitForSelector('#menu:not([hidden])'); await page.waitForTimeout(500); await shot('1-menu');
  const all = await page.locator('#menu-list .btn:visible').count(), box = await page.locator('#menu').boundingBox(), high = page.viewportSize()!.height; { check(all === 12, `${all} choices`); check(!!box && box.y >= 0 && box.y + box.height <= high + 1, `the menu fits: ${Math.round(box!.y)} to ${Math.round(box!.y + box!.height)} of ${high}`); }
  if (phone) await page.tap(`#menu-list .food >> nth=${food}`); else await page.keyboard.press(['KeyX', 'KeyC', 'KeyV'][food]);
  await page.waitForTimeout(700); check(!(await page.isVisible('#menu')), `${name} orders ${FOODS[food]}`); check(!/300/.test((await page.textContent('#purse'))!), `and pays: ${await page.textContent('#purse')}`); return { page, shot };
}
const all = await Promise.all([Number(which)].map(guest));
for (let i = 0; i < 5; i++) { await all[0].page.waitForTimeout(9000); await Promise.all(all.map((g) => g.shot(`2-${i}`))); }
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
