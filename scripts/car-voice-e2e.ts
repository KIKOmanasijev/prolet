/** Two people talk in a car at full speed: npx tsx scripts/car-voice-e2e.ts <url of a dev server, freshly started> */
import { chromium } from 'playwright-core';
import { parkedCars } from '../shared/cars.js';
import { OX, OY } from '../shared/world.js';
import { follow, hold, speak } from './way.js';

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
const c0 = parkedCars()[0], cx = c0.x - OX, cy = c0.y - OY;
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function visitor(name: string) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 900, height: 600 } })).newPage(), at = follow(page);
  page.setDefaultTimeout(15_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`Math.random = () => 0.5; localStorage.setItem('prolet', '{"view":"map"}');`);
  await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])'); await page.fill('#name', name); await page.click('#enter'); await speak(page); await page.waitForTimeout(700);
  await hold(page, 'KeyS', () => at.y > -6.2); await page.keyboard.down('ShiftLeft'); await hold(page, 'KeyA', () => at.x < cx + 2); await hold(page, 'KeyS', () => at.y > cy - 2.5); await page.keyboard.up('ShiftLeft');
  await page.keyboard.press('KeyE'); await page.waitForTimeout(400);
  return page;
}
const driver = await visitor('Ana'), rider = await visitor('Bojan');
/** How loud the other one plays: directly, or -1 when there is no direct connection. */
const heard = (p: typeof rider) => p.evaluate(() => Math.max(-1, ...[...document.querySelectorAll('audio')].map((a) => (a.muted || a.paused ? 0 : a.volume))));
await rider.waitForFunction(() => document.querySelectorAll('audio').length > 0);
await rider.waitForTimeout(600); console.log('     standing still', await heard(rider), await heard(driver));
// Straight down the street at 14 m/s, through whatever is parked there
await driver.evaluate(`(() => { const c = window.town.cars.get(0), from = c.y, t0 = performance.now(); (function go() { const d = ((performance.now() - t0) / 1000) * 14; c.y = from + Math.min(40, d); c.v = d < 40 ? 14 : 0; if (d < 40) requestAnimationFrame(go); })(); })()`);
const low = { rider: 9, driver: 9 };
for (let i = 0; i < 14; i++) { await rider.waitForTimeout(300); low.rider = Math.min(low.rider, await heard(rider)); low.driver = Math.min(low.driver, await heard(driver)); }
console.log('     quietest while driving 40 m', low);
check(low.rider > 0.9, 'the passenger hears the driver all the way'); check(low.driver > 0.9, 'the driver hears the passenger all the way');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
