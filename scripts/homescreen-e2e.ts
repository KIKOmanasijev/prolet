/** On an iPhone the first page and the page that asks to turn the phone show how to play without the bar of Safari; nowhere else. npx tsx scripts/homescreen-e2e.ts <url> */
import { chromium } from 'playwright-core';
const url = process.argv[2], browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
async function look(name: string, o: { ua?: string; standalone?: boolean; w: number; h: number }) {
  const page = await (await browser.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: o.ua, permissions: ['microphone'] })).newPage(); page.setDefaultTimeout(12_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  if (o.ua) await page.addInitScript(`Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${!!o.standalone} });`);
  await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: 'Ana', view: 'map', music: false, picked: true }))`);
  await page.goto(url); await page.waitForSelector('#enter:not([disabled])'); return page;
}
const fits = `(() => { const r = document.querySelector('#home-how').getBoundingClientRect(), b = document.querySelector('#home-how .btn').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && b.bottom <= innerHeight; })()`;
await Promise.all([
  (async () => {
    const p = await look('tall', { ua: UA, w: 393, h: 700 }); check(await p.isVisible('#home-open'), 'iPhone: the button is on the first page'); await p.locator('#home-open').scrollIntoViewIfNeeded(); await p.screenshot({ path: 'snapshots/home-first.png' });
    await p.tap('#home-open'); check(await p.isVisible('#home-how') && !!(await p.evaluate(fits)), 'and shows how, inside the screen'); await p.screenshot({ path: 'snapshots/home-how.png' }); await p.tap('#home-how .btn'); check(!(await p.isVisible('#home-how')), 'and closes');
    await p.tap('#enter'); await p.waitForSelector('#hud:not([hidden])'); await p.waitForTimeout(900); check(await p.isVisible('#turn-full'), 'in town, held upright: the same button'); await p.screenshot({ path: 'snapshots/home-turn.png' }); await p.tap('#turn-full'); check(await p.isVisible('#home-how'), 'opens it too');
  })(),
  (async () => { const p = await look('wide', { ua: UA, w: 740, h: 300 }); await p.locator('#home-open').scrollIntoViewIfNeeded(); await p.tap('#home-open'); await p.screenshot({ path: 'snapshots/home-wide.png' }); check(!!(await p.evaluate(fits)), 'iPhone on its side: everything is inside the screen'); })(),
  (async () => { const p = await look('app', { ua: UA, standalone: true, w: 844, h: 390 }); check(!(await p.locator('#home-open').count()), 'opened from the Home Screen: no button'); })(),
  (async () => { const p = await look('android', { w: 393, h: 700 }); check(!(await p.locator('#home-open').count()), 'other phones: no button'); const j = await p.evaluate(`fetch('/app.json').then((r) => r.json())`) as { icons: { src: string }[] }; const s = await Promise.all([...j.icons.map((i) => i.src), '/icon-180.png'].map((u) => p.evaluate(`createImageBitmap(await (await fetch('${u}')).blob()).then((b) => b.width)`.replace(/^/, '(async () => ').replace(/$/, ')()')))); check(s.join() === '192,512,512,180', `the icons load: ${s}`); })(),
]);
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
