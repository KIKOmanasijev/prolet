/** The bag, the Christmas market, the bartender and high fives, with two people in Chrome. npx tsx scripts/bag-e2e.ts <url> [3d|map] [people|market|bar] */
import { chromium, type Page } from 'playwright-core';
import { MAP } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
const [url, view = '3d', part = ''] = process.argv.slice(2), browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function person(name: string, x: number, y: number, dir = 0) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 1100, height: 700 } })).newPage(); page.setDefaultTimeout(12_000);
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  const me = { map: MAP, x: OX + x, y: OY + y, dir, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false };
  await page.addInitScript(`if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view, bag: { coins: 1000 }, look: name === 'Ana' ? [0, 1, 1, 2, 0, 0, 0] : [1, 0, 0, 0, 1, 1, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} })); }`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 });
  return page;
}
const shot = (p: Page, n: string) => p.screenshot({ path: `snapshots/bag-${view}-${n}.png` });
const use = async (p: Page, id: string) => { if (!(await p.isVisible('#bag'))) await p.keyboard.press('KeyQ'); await p.click(`[data-item=${id}]`); await p.waitForTimeout(250); };
const turn = async (p: Page, by: number) => { await p.mouse.move(550, 300); await p.mouse.down(); await p.mouse.move(550 + by, 300, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(500); };
const text = (p: Page, sel: string) => p.evaluate(`document.querySelector('${sel}').textContent`) as Promise<string>;
if (!part || part === 'people') {
const [a, b] = await Promise.all([person('Ana', 12, -7, 3), person('Bojan', 13.6, -7, 3)]);
await a.waitForTimeout(2500);

await a.keyboard.press('KeyQ'); check(await a.isVisible('#bag'), 'Q opens the bag');
await use(a, 'jacket'); check(await a.evaluate(`document.querySelector('[data-item=jacket]').getAttribute('aria-pressed') === 'true'`) as boolean, 'the jacket is on');
await use(a, 'umbrella'); await shot(a, '1-bag'); await a.keyboard.press('Escape'); await a.waitForTimeout(600); await shot(b, '2-umbrella'); await turn(a, 420); await shot(a, '2-jacket'); await turn(a, -420);
await use(a, 'guitar'); await a.keyboard.press('KeyQ'); await use(b, 'jacket'); await b.keyboard.press('KeyQ'); await a.waitForTimeout(700); await shot(b, '3-guitar');
await use(a, 'guitar'); await a.keyboard.press('KeyQ');

check(await b.isVisible('#s-five'), 'the high five button shows beside somebody');
await a.keyboard.press('KeyH'); await b.waitForTimeout(700); check(/Ana wants a high five/.test(await text(b, '#toast')), 'the other one is asked'); await shot(b, '4-asked');
await b.keyboard.press('KeyE'); await b.waitForTimeout(330); await Promise.all([shot(b, '5-clap'), shot(a, '5-clap-a')]);

await a.waitForTimeout(1500); await use(a, 'rocket'); await a.waitForTimeout(1900); await Promise.all([shot(a, '6-rocket'), shot(b, '6-rocket-b')]);
await a.waitForTimeout(1500); await use(a, 'camera'); await a.waitForSelector('#photo:not([hidden])'); await a.waitForTimeout(300); await shot(a, '7-photo'); await a.click('#photo-close');

await a.close(); await b.close();
}
// The market: straight to the stall with gifts
if (!part || part === 'market') {
const c = await person('Cveta', 6.5, -81.2, 3); await c.waitForTimeout(1500); await shot(c, '8-market');
await c.keyboard.press('KeyE'); await c.waitForSelector('#ask:not([hidden])'); await c.keyboard.press('Digit1'); await c.keyboard.press('Digit3'); await c.waitForTimeout(400);
check(/650 ден/.test(await text(c, '#ask-text')), `a hat and a gift are paid: ${await text(c, '#ask-text')}`); await shot(c, '9-stall');
await c.keyboard.press('Digit1'); check(/already/.test(await text(c, '#ask-text')), 'one hat is enough'); await c.keyboard.press('Escape');
await use(c, 'santa'); await use(c, 'shades').catch(() => {}); await c.keyboard.press('Escape'); await c.waitForTimeout(500); await shot(c, '10-santa'); await turn(c, 500); await shot(c, '10-santa-side');
await use(c, 'gift'); await c.waitForTimeout(500); check(!(await c.$('[data-item=gift]')), 'the gift is opened and gone'); check(/Inside/.test(await text(c, '#toast')), await text(c, '#toast'));
await c.reload(); await c.waitForSelector('#enter:not([disabled])'); await c.click('#enter'); await c.waitForSelector('#hud:not([hidden])'); await c.keyboard.press('KeyQ');
check(!!(await c.$('[data-item=santa][aria-pressed=true]')), 'the hat is still on after a reload'); check(/650/.test(await text(c, '#bag-coins')), 'and the money is what it was'); await c.close();
}

// The bartender
if (!part || part === 'bar') {
const d = await person('Dejan', 7.4, 5, 1); await d.waitForTimeout(1200);
await d.keyboard.press('KeyE'); await d.waitForSelector('#ask:not([hidden])'); await shot(d, '11-jovana'); await d.keyboard.press('Digit2'); await d.waitForTimeout(2300); await shot(d, '12-table');
await d.keyboard.press('KeyE'); await d.keyboard.press('Digit4'); await d.keyboard.press('Digit1'); await d.waitForTimeout(400); check(!(await d.isVisible('#ask')), 'the coffee is ordered');
await d.waitForTimeout(12_000); await shot(d, '13-togo');
await d.keyboard.press('KeyE'); await d.keyboard.press('Digit5'); check(await d.isVisible('#stations'), 'and she still changes the music');
}
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
