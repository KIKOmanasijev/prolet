/** Entering with the microphone off, the arrow that recommends it, and the speed after something sweet, in Chrome: npx tsx scripts/sweet-e2e.ts <url> [3d|map] [phone] */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { follow } from './way.js';
const [url, view = '3d', size = ''] = process.argv.slice(2), phone = size === 'phone'; mkdirSync('snapshots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const page = await (await browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 780, height: 360 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone })).newPage(); page.setDefaultTimeout(12_000);
page.on('pageerror', (e) => check(false, e.message));
await page.addInitScript(`if (!localStorage.getItem('prolet')) localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name: 'Ana', view, bag: { coins: 300, items: { donut: 2 } }, picked: true }))});
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.asked = 0; navigator.mediaDevices.getUserMedia = (c) => { window.asked++; return real(c); };
  const query = navigator.permissions.query.bind(navigator.permissions); navigator.permissions.query = (d) => d.name === 'microphone' ? Promise.resolve({ state: 'prompt' }) : query(d);`);
const at = follow(page), sent: any[] = []; page.on('websocket', (ws) => ws.on('framesent', (f) => { try { sent.push(JSON.parse(String(f.payload))); } catch { /* sound */ } }));
const shot = (n: string) => page.screenshot({ path: `snapshots/sweet-${view}${phone ? '-phone' : ''}-${n}.png` });
await page.goto(url); await page.waitForSelector('#enter:not([disabled])'); await page.waitForTimeout(300);
check((await page.evaluate('window.asked')) === 1, 'the page asks for the microphone right away'); check(/off when you enter/.test((await page.textContent('#mic-note'))!), 'and says that it stays off');
if (phone) await page.tap('#enter'); else await page.click('#enter'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 }); await page.waitForTimeout(2500);
const on = () => page.evaluate((b) => document.querySelector(b)!.classList.contains('on'), phone ? '#talk' : '#s-mic');
check(!(await on()) && !sent.some((m) => m.t === 'mic' && m.on), 'the microphone is off'); check(await page.isVisible('#nudge'), 'an arrow recommends it'); await shot('1-arrow');
const gap = await page.evaluate((b) => { const a = document.querySelector('#nudge i')!.getBoundingClientRect(), r = document.querySelector(b)!.getBoundingClientRect(); return Math.abs(a.left + a.width / 2 - r.left - r.width / 2); }, phone ? '#talk' : '#s-mic'); check(gap < 8, `it points at the button: ${gap.toFixed(1)} px beside its middle`);
await page.locator('#nudge button').first()[phone ? 'tap' : 'click'](); await page.waitForTimeout(900); check(await on(), 'a click on it turns the microphone on'); check(!(await page.isVisible('#nudge')), 'and the arrow is gone');
if (!phone) {
  const fast = async () => { const n = sent.length, t = Date.now(), from = { ...at }; await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyS'); await page.waitForTimeout(1500); await page.keyboard.up('KeyS'); await page.keyboard.up('ShiftLeft'); await page.waitForTimeout(300); const m = sent.slice(n).filter((q) => q.t === 'move'); let most = 0; for (let i = 5; i < m.length; i++) most = Math.max(most, Math.hypot(m[i].x - m[i - 5].x, m[i].y - m[i - 5].y)); return { most, ms: Date.now() - t, from, moves: m.length }; };
  const usual = await fast(); await page.keyboard.press('KeyQ'); await page.waitForTimeout(300); await shot('2-bag');
  const donut = page.locator('#bag button', { hasText: 'Doughnut' }).first(), slot = (await donut.count()) ? donut : page.locator('#bag [aria-label*="Doughnut"]').first(); await slot.click(); await page.waitForTimeout(400); await slot.click(); await page.waitForTimeout(500);
  check(await page.isVisible('#rush'), 'super speed after a doughnut'); await page.keyboard.press('KeyQ'); await page.waitForTimeout(200); const quick = await fast(); await shot('3-fast');
  check(quick.most > usual.most * 1.6, `faster: ${usual.most.toFixed(2)} m, now ${quick.most.toFixed(2)} m in five steps`);
  await page.waitForTimeout(28_500); check(!(await page.isVisible('#rush')), 'and it ends');
}
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
