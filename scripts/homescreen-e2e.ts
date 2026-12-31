/** Phones in a browser are first shown how to put the game on the home screen, each in its own way; computers and the installed game are not. npx tsx scripts/homescreen-e2e.ts <url> */
import { chromium } from 'playwright-core';
const url = process.argv[2], browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
async function look(name: string, o: { ua?: string; standalone?: boolean; w: number; h: number }) {
  const page = await (await browser.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: o.ua, permissions: ['microphone'] })).newPage(); page.setDefaultTimeout(12_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  if (o.ua && /iPhone/.test(o.ua)) await page.addInitScript(`Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${!!o.standalone} });`);
  await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: 'Ana', view: 'map', music: false, picked: true }))`);
  await page.goto(url); await page.waitForSelector('#enter:not([disabled])'); return page;
}
const fits = `(() => { const r = document.querySelector('#home-how').getBoundingClientRect(), all = [...document.querySelectorAll('#home-how .btn')].filter((b) => b.offsetWidth), b = all.at(-1).getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && b.bottom <= innerHeight; })()`;
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const later = '#home-stay', text = (p: Awaited<ReturnType<typeof look>>) => p.innerText('#home-how');
await Promise.all([
  (async () => {
    const p = await look('tall', { ua: UA, w: 393, h: 700 }); check(await p.isVisible('#home-how') && !!(await p.evaluate(fits)), 'iPhone: the guide comes first, inside the screen'); check(/Допри ги цртичките/.test(await text(p)) && /три точки/.test(await text(p)), 'with the film of Safari and what differs here'); await p.waitForFunction(`(() => { const v = document.querySelector('#home-how video'); return v.currentTime > 0.3 && !v.paused; })()`); check(true, 'the film plays by itself'); await p.tap('#home-how .dots button:nth-child(4)'); await p.waitForFunction(`document.querySelector('#home-how figcaption').textContent.includes('Add to Home Screen') && document.querySelector('#home-how video').currentTime > 10`); check(true, 'a dot leads to its step'); await p.screenshot({ path: 'snapshots/home-how.png' });
    await p.tap(later); check(!(await p.isVisible('#home-how')), 'and closes'); await p.locator('#home-open').scrollIntoViewIfNeeded(); await p.screenshot({ path: 'snapshots/home-first.png' });
    await p.tap('#home-open'); check(await p.isVisible('#home-how'), 'the button on the first page opens it again'); await p.tap(later);
    await p.tap('#enter'); await p.waitForSelector('#hud:not([hidden])'); await p.waitForTimeout(900); await p.tap('#turn-full'); check(await p.isVisible('#home-how'), 'held upright in town: the button there opens it too'); await p.tap(later);
    await p.reload(); await p.waitForSelector('#enter:not([disabled])', { state: 'attached' }); check(!(await p.isVisible('#home-how')), 'whoever said not now is left alone after a refresh');
  })(),
  (async () => { const p = await look('wide', { ua: UA, w: 740, h: 300 }); await p.locator(later).scrollIntoViewIfNeeded(); await p.screenshot({ path: 'snapshots/home-wide.png' }); check(!!(await p.evaluate(fits)), 'iPhone on its side: everything can be reached'); })(),
  (async () => { const p = await look('app', { ua: UA, standalone: true, w: 844, h: 390 }); check(!(await p.locator('#home-open').count()) && !(await p.locator('#home-how').count()), 'opened from the home screen: nothing'); })(),
  (async () => { const p = await look('insta', { ua: `${UA} Instagram 400.0`, w: 393, h: 700 }); check(/Safari/.test(await text(p)) && /линкот/.test(await text(p)), 'inside another app: the way to the browser'); await p.screenshot({ path: 'snapshots/home-inside.png' }); })(),
  (async () => {
    const p = await look('android', { ua: ANDROID, w: 393, h: 700 }); await p.evaluate(`(() => { window.installer = undefined; dispatchEvent(new Event('installer')); })()`); check(/трите точки/.test(await text(p)) && !!(await p.evaluate(fits)), 'Android: the steps of Chrome'); await p.screenshot({ path: 'snapshots/home-android.png' });
    await p.evaluate(`(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.asked = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); })()`); await p.screenshot({ path: 'snapshots/home-button.png' });
    await p.tap('#home-how .btn.big'); await p.waitForTimeout(200); check(!!(await p.evaluate('window.asked')) && /Готово/.test(await text(p)), 'or one button, when Chrome can do it by itself'); check(!(await p.isVisible('#home-how video')), 'without the film');
  })(),
  (async () => { const p = await look('desk', { w: 1200, h: 700 }); check(!(await p.locator('#home-how').count()), 'computers: nothing'); const j = await p.evaluate(`fetch('/app.json').then((r) => r.json())`) as { icons: { src: string }[] }; const s = await Promise.all([...j.icons.map((i) => i.src), '/icon-180.png'].map((u) => p.evaluate(`createImageBitmap(await (await fetch('${u}')).blob()).then((b) => b.width)`.replace(/^/, '(async () => ').replace(/$/, ')()')))); check(s.join() === '192,512,512,180', `the icons load: ${s}`); })(),
]);
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
