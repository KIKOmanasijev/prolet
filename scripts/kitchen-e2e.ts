/** The kitchen in Chrome, from the hatch to the pay: npx tsx scripts/kitchen-e2e.ts <url> [3d|map] [phone|tall] [purse]: phone lies on its side, tall is turned upright once the kitchen is open; with a purse of rank 3 or more only pictures of two pans */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { DISHES, STOVE } from '../shared/kitchen.js';
import { MAP } from '../shared/protocol.js';
const [url, view = '3d', size = '', purse = ''] = process.argv.slice(2), touch = size !== ''; mkdirSync('snapshots', { recursive: true });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--use-angle=metal', '--enable-gpu'] });
const page = await (await browser.newContext({ viewport: touch ? { width: 844, height: 390 } : { width: 1512, height: 860 }, hasTouch: touch, isMobile: touch })).newPage(); page.setDefaultTimeout(12_000); page.on('pageerror', (e) => check(false, e.message));
await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: 'Ana', view: '${view}', music: false, picked: true })); localStorage.setItem('prolet-step-hello', '1'); if ('${purse}') localStorage.setItem('prolet-purse', '${purse}'); if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: 'Ana', look: [1, 0, 0, 0, 1, 1, 0], map: ${MAP}, x: ${STOVE.x - 0.4}, y: ${STOVE.y}, dir: 2, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false, car: null, carSeat: null } })); }`);
await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 90_000 }); await page.waitForTimeout(2500);
const shot = (n: string) => page.screenshot({ path: `snapshots/kitchen-${view}${size && `-${size}`}-${n}.png` }), press = (sel: string) => page.locator(sel).first().boundingBox().then((b) => (touch ? page.touchscreen.tap(b!.x + b!.width / 2, b!.y + b!.height / 2) : page.mouse.click(b!.x + b!.width / 2, b!.y + b!.height / 2))), word = () => page.textContent('#kitchen .word');
await shot('0'); if (touch) await page.tap('#sit'); else await page.keyboard.press('KeyE'); await page.waitForSelector('#kitchen:not([hidden])'); if (size === 'tall') { await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300); } await shot('1');
const box = (await page.locator('#kitchen').boundingBox())!, vp = page.viewportSize()!; check(box.x >= 0 && box.y >= 0 && box.x + box.width <= vp.width && box.y + box.height <= vp.height, 'the panel fits');
if (purse) {
  await page.waitForSelector('#kitchen .two .things'); await shot('two-1'); const big = (await page.locator('#kitchen').boundingBox())!; check(big.y >= 0 && big.y + big.height <= vp.height, 'two pans fit'); const pans = page.locator('#kitchen .pan'), names = await page.locator('#kitchen .pan header b').allTextContents();
  for (const i of [0, 1]) { const d = DISHES.find((q) => q.name === names[i])!; for (const t of d.things) await press(`#kitchen .pan:nth-child(${i + 1}) .things .btn:has-text("${t}")`); await press(`#kitchen .pan:nth-child(${i + 1}) .fire`); if (!i) await page.waitForTimeout(1500); }
  await page.waitForTimeout(3500); await shot('two-2'); const d = DISHES.find((q) => q.name === names[1])!; await page.waitForTimeout(Math.max(0, (d.turn === 'middle' ? d.s / 2 : d.s) * 1000 - 3700)); await press('#kitchen .pan:nth-child(2) .act'); await page.waitForTimeout(300); await shot('two-3'); check(await pans.count() === 2, 'two pans'); await browser.close(); process.exit(bad ? 1 : 0);
}
const prepare = async (slip = false) => {
  await page.waitForSelector('#kitchen .things .btn'); const name = (await page.textContent('#kitchen .pan header b'))!, d = DISHES.find((q) => q.name === name)!; if (slip) await press(`#kitchen .things .btn:has-text("${d.things[1]}")`);
  await shot(slip ? '2b' : '2'); for (const t of d.things) await press(`#kitchen .things .btn:has-text("${t}")`); if (touch) await press('#kitchen .fire'); else await page.keyboard.press('Space'); const t0 = Date.now(), at = (s: number) => page.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0))); return { d, at };
};
{ const { d, at } = await prepare(); await at(d.s * 0.4); await shot('3'); await at(d.s - 1.4); await shot('4'); await at(d.s); if (touch) await press('#kitchen .off'); else await page.keyboard.press('Space'); await page.waitForTimeout(350); check(/Точно навреме/.test((await word())!), 'in time'); await shot('5'); await press('#kitchen .go'); await page.waitForSelector('#graded'); await page.waitForTimeout(400); check(/Одлично/.test((await page.textContent('#graded'))!), 'great'); await shot('6'); }
{ const { d, at } = await prepare(true); await at(d.s + 2.6); await shot('7'); await at(d.s + 4.9); check(/Изгоре/.test((await word())!), 'burnt'); await shot('8'); await page.waitForTimeout(1500); await shot('9'); }
await press('#kitchen .top .btn'); await page.waitForSelector('#kitchen', { state: 'hidden' }); await page.waitForTimeout(400); await shot('10');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
