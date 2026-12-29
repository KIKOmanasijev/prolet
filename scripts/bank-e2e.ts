/** Borrowing Emil's power bank, seen by a desktop and a phone: npx tsx scripts/bank-e2e.ts <url> (uses the installed Chrome) */
import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';
import { follow, toWindowTable } from './way.js';

mkdirSync('snapshots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function visitor(name: string, opts: object) {
  const page = await (await browser.newContext({ permissions: ['microphone'], ...opts })).newPage();
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript('Math.random = () => 0.5;'); // everybody starts on the same spot
  const at = follow(page); await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])');
  await page.fill('#name', name); await page.click('#enter');
  return { page, at, shot: (n: string) => page.screenshot({ path: `snapshots/bank-${n}.png` }) };
}
const reads = (p: Page, text: string) => p.waitForFunction((t) => document.querySelector('#log')!.textContent!.includes(t), text, { timeout: 5000 }).then(() => check(true, text), () => check(false, text));
const ana = await visitor('Ana', { viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
await ana.page.waitForTimeout(800);
check(!(await ana.page.isVisible('#s-bank')), 'nothing to borrow without Emil');
const emil = await visitor('Emil', { viewport: { width: 1280, height: 800 } });
await ana.page.waitForSelector('#s-bank:not([hidden])');
check(!(await emil.page.isVisible('#s-bank')), 'Emil has no laptop open yet');
await ana.page.tap('#s-bank');
await reads(emil.page, "Ana borrowed Emil's Anker 90W power bank"); await ana.page.waitForSelector('#s-bank.on'); await ana.shot('1-borrowed');
await ana.page.tap('#s-bank'); await reads(ana.page, 'Emil has the power bank back from you');
await ana.page.tap('#s-bank'); await ana.page.waitForSelector('#s-bank.on');

await toWindowTable(emil.page, emil.at); await emil.page.waitForSelector('#ask[open]'); await emil.page.click('#ask-quiet');
await emil.page.waitForSelector('#s-laptop:not([hidden])'); await emil.page.waitForTimeout(1500);
await emil.page.keyboard.press('KeyL'); await emil.page.waitForSelector('#s-bank:not([hidden])');
await emil.page.keyboard.press('KeyB'); await emil.page.waitForSelector('#s-bank.on');
await reads(ana.page, 'Emil plugged the Anker 90W power bank into a laptop'); await reads(ana.page, 'Emil has the power bank back from you');
await emil.page.waitForTimeout(600); await emil.shot('2-charging');
check(!(await ana.page.isVisible('#s-bank')), 'Ana is too far away now');
await emil.page.keyboard.press('KeyB'); await reads(ana.page, 'Emil unplugged the power bank');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
