/** One visitor sits down just before Serdzho's next visit: npx tsx scripts/dog-e2e.ts <url> */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
import { follow, toWindowTable } from './way.js';
import { buildWorld } from '../shared/world.js';
import { Dog, ROUND } from '../src/dog.js';
// When does he bark next at somebody at the window table? Move the page's clock to just before that.
const world = buildWorld(), from = Math.floor(Date.now() / ROUND) * ROUND, seat = { id: 'x', table: 0, ...world.tables[0].seats[2] };
let when = 0;
for (let r = 0; r < 20 && !when; r++) { const d = new Dog(world, from + r * ROUND, () => { when ||= from + r * ROUND + t; }); let t = 0; for (; t < ROUND && !when; t += 50) d.update(0.05, t, from + r * ROUND + t, [seat]); }
const root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: exe }), page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
let bad = 0;
page.on('pageerror', (e) => { bad++; console.log('ERROR', e.message); });
await page.addInitScript(`Math.random = () => 0.5; const real = Date.now, shift = ${when - 26_000} - real(); Date.now = () => real() + shift; window.barks = 0; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.barks++; return start.apply(this, a); };`);
const at = follow(page); await page.goto(process.argv[2]);
await page.waitForSelector('#enter:not([disabled])');
await page.fill('#name', 'DogFriend'); await page.click('#enter');
const near = () => page.evaluate(() => document.querySelector('#s-table')!.classList.contains('on'));
await toWindowTable(page, at); for (let i = 0; i < 20 && !(await near()); i++) await page.waitForTimeout(100);
await page.waitForSelector('#ask[open]'); await page.click('#ask-quiet');
await page.waitForSelector('#menu:not([hidden])', { timeout: 20_000 }).catch(async (e) => { await page.screenshot({ path: 'snapshots/dog-fail.png' }); throw e; }); await page.screenshot({ path: 'snapshots/dog-0-menu.png' }); await page.keyboard.press('Digit9');
const barks = () => page.evaluate('barks') as Promise<number>;
for (let i = 0; i < 200 && !(await barks()); i++) await page.waitForTimeout(150);
await page.screenshot({ path: 'snapshots/dog-1-bark.png' }); await page.waitForTimeout(2300); await page.screenshot({ path: 'snapshots/dog-2-sit.png' });
await page.waitForTimeout(6500); await page.screenshot({ path: 'snapshots/dog-3-leaves.png' });
const n = await barks(); console.log(n >= 5 && !bad ? `PASS: ${n} barks` : `FAIL: ${n} barks, ${bad} errors`);
await browser.close();
process.exit(n >= 5 && !bad ? 0 : 1);
