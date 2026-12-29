/** One headless visitor sits down, orders and drinks; screenshots land in snapshots/visit-*.png: npx tsx scripts/visit.ts <url> */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
import { follow, toWindowTable } from './way.js';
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
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { bad++; console.log(m.type(), m.text()); } });
page.on('response', (r) => { if (r.status() >= 400) { bad++; console.log(r.status(), r.url()); } });
await page.addInitScript(() => { Math.random = () => 0.5; });
const t0 = Date.now(), shot = (n: string) => page.screenshot({ path: `snapshots/visit-${n}.png` });
const at = follow(page); await page.goto(process.argv[2]);
await page.waitForSelector('#enter:not([disabled])');
console.log('ready after', Date.now() - t0, 'ms');
await page.waitForTimeout(700); await shot('1-title');
await page.fill('#name', `Visitor${process.pid % 1000}`); await page.click('#enter');
await page.waitForTimeout(600); await shot('2-walk'); await toWindowTable(page, at); await page.waitForSelector('#ask[open]'); await page.waitForTimeout(200); await shot('3-ask');
await page.click('#ask-quiet');
await page.waitForTimeout(350); await shot('4-walk-to-chair');
await page.waitForSelector('#menu:not([hidden])', { timeout: 20_000 }); await shot('5-waiter');
await page.keyboard.press('Digit4');
await page.waitForTimeout(6000); await shot('6-ordered');
await page.waitForTimeout(12000); await shot('7-served');
await page.keyboard.press('KeyE'); await page.waitForTimeout(700);
await page.keyboard.down('Shift'); await page.keyboard.down('KeyA'); await page.waitForTimeout(900); await shot('8-run');
const fps = await page.evaluate('new Promise((ok) => { let n = 0; const t = performance.now(); requestAnimationFrame(function f() { n++; if (performance.now() - t > 2000) ok(n / 2); else requestAnimationFrame(f); }); })');
console.log('frames per second', fps, bad ? `PROBLEMS: ${bad}` : 'no errors');
await browser.close();
process.exit(bad ? 1 : 0);
