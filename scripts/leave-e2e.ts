/** On a phone the X in the top row gets one up from a table and off a machine in the gym; a computer has none. npx tsx scripts/leave-e2e.ts <url> */
import { chromium } from 'playwright-core';
import { MACHINES, spotOf } from '../shared/gym.js';
import { MAP } from '../shared/protocol.js';
import { buildWorld } from '../shared/world.js';
const url = process.argv[2], browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function enter(name: string, phone: boolean, x: number, y: number) {
  const page = await (await browser.newContext({ viewport: { width: 740, height: 360 }, deviceScaleFactor: 2, ...(phone && { hasTouch: true, isMobile: true }), permissions: ['microphone'] })).newPage(); page.setDefaultTimeout(15_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: '${name}', view: 'map', music: false, picked: true })); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: '${name}', look: [0, 1, 1, 2, 0, 0, 0], map: ${MAP}, x: ${x}, y: ${y}, dir: 0, table: null, seat: null } }));`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); await page.waitForTimeout(1200); return page;
}
const seat = buildWorld().tables[0].seats[0], m = spotOf(0);
await Promise.all([
  (async () => {
    const p = await enter('Ana', true, seat.x, seat.y); check(!(await p.isVisible('#s-leave')), 'nothing to end, no X'); await p.tap('#sit'); await p.waitForSelector('#s-leave:not([hidden])'); check(/Стани/.test(await p.innerText('#s-leave')), 'at a table: an X that says so');
    await p.waitForTimeout(600); const [box, row] = [await p.locator('#s-leave').boundingBox(), await p.locator('#s-chat').boundingBox()]; check(!!box && !!row && Math.abs(box.y - row.y) < 3 && box.x + box.width < 740 - 130, 'in the top row, clear of the corner'); await p.screenshot({ path: 'snapshots/leave-table.png' });
    await p.tap('#s-leave'); await p.waitForSelector('#s-leave', { state: 'hidden' }); await p.waitForSelector('#sit:not([hidden])'); check(true, 'one tap and I stand');
    const up = () => p.evaluate(`document.querySelector('#phone').classList.contains('up')`); await p.tap('#s-phone'); await p.waitForTimeout(500); check(!!(await up()), 'the phone is out'); await p.tap('#phone header b'); await p.waitForTimeout(400); check(!!(await up()), 'a tap on it leaves it out'); await p.touchscreen.tap(60, 200); await p.waitForTimeout(500); check(!(await up()), 'a tap beside it puts it away'); await p.tap('#s-phone'); await p.waitForTimeout(400); check(!!(await up()), 'and it comes out again'); await p.screenshot({ path: 'snapshots/leave-phone.png' }); await p.tap('#phone .away'); await p.waitForTimeout(400); check(!(await up()), 'its X puts it away too');
  })(),
  (async () => { const p = await enter('Bobi', true, m.x, m.y); await p.tap('#gym'); await p.waitForSelector('#s-leave:not([hidden])'); await p.waitForTimeout(600); await p.screenshot({ path: 'snapshots/leave-gym.png' }); await p.tap('#s-leave'); await p.waitForSelector('#s-leave', { state: 'hidden' }); check(MACHINES.length > 0, 'in the gym too'); })().catch((e) => check(false, `gym: ${String(e).slice(0, 200)}`)),
  (async () => { const p = await enter('Cvetan', false, seat.x, seat.y + 0.2); await p.keyboard.press('KeyE'); await p.waitForTimeout(900); check(!(await p.isVisible('#s-leave')), 'a computer has no X'); })(),
]);
await browser.close(); console.log(bad ? `${bad} FAILED` : 'PASS'); process.exit(bad ? 1 : 0);
