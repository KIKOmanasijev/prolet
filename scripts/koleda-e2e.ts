/** Wood for the fire and a song at a door, in Chrome: npx tsx scripts/koleda-e2e.ts <url> [3d|map] [phone]. The town's own clock must be between 28 December and 7 January; the song needs an evening. */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { evening, FIRES, season, stepOf, WOOD } from '../shared/koleda.js';
import { MAP } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
const [url, view = '3d', size = ''] = process.argv.slice(2), phone = size === 'phone'; mkdirSync('snapshots', { recursive: true });
if (!season(Date.now())) { console.log('PASS: not the season'); process.exit(0); }
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
const context = await browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 780, height: 360 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone });
async function enter([x, y]: [number, number], name: string) {
  const page = await context.newPage(); page.setDefaultTimeout(20_000); page.on('pageerror', (e) => check(false, e.message)); page.on('console', (m) => { if (m.type() === 'error' && /shader|3D|WebGL/i.test(m.text())) check(false, m.text()); });
  await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: '${name}', view: '${view}', music: false, picked: true })); if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: '${name}', look: [1, 0, 0, 0, 1, 1, 0], map: ${MAP}, x: ${x + OX}, y: ${y + OY}, dir: 3 } })); }`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 }); await page.waitForTimeout(1200); return page;
}
const shot = (p: Awaited<ReturnType<typeof enter>>, n: string) => p.screenshot({ path: `snapshots/koleda-${view}${phone ? '-phone' : ''}-${n}.png` });
const [fx, fy] = FIRES[0].at, near = WOOD.map((w) => [Math.hypot(w[0] - fx, w[1] - fy), w] as const).sort((a, b) => a[0] - b[0])[0][1];
const page = await enter([near[0], near[1] + 0.6], 'Ana'), act = () => (phone ? page.tap('#sit') : page.keyboard.press('KeyE'));
await shot(page, '1'); await act(); await page.waitForFunction(() => /Носиш 1/.test(document.querySelector('#koleda:not([hidden])')?.textContent ?? '')); check(true, `wood in my arms: ${await page.textContent('#koleda')}`); await page.waitForTimeout(500); await shot(page, '2');
await page.close();
const by = await enter([fx + 0.4, fy + 4.6], 'Bojan'); check(/Оган кај Пролет/.test((await by.textContent('#koleda'))!), `beside the fire: ${await by.textContent('#koleda')}`); await shot(by, '3');
await by.keyboard.down('KeyW'); await by.waitForTimeout(1500); await by.keyboard.up('KeyW'); await shot(by, '4');
const ms = await by.evaluate('new Promise((r) => { const l = []; let t = performance.now(); const f = (n) => { l.push(n - t); t = n; if (l.length < 90) requestAnimationFrame(f); else r(l.sort((a, b) => a - b)[45]); }; requestAnimationFrame(f); })') as number; check(ms < 40, `a picture takes ${ms.toFixed(1)} ms beside the fire`); await by.close();
if (evening(Date.now())) {
  const d = await enter(stepOf(0), 'Cane'), press = () => (phone ? d.tap('#sit') : d.keyboard.press('KeyE')); await shot(d, '5'); await press(); await d.waitForSelector('#koleda.song');
  // Sings with the light on the screen, as a player would
  await d.evaluate(`new Promise((r) => { let n = 0; const f = () => { const b = document.querySelector('#koleda.song b'), s = document.querySelectorAll('#koleda.song i'); if (!b) return r(n); if (s[n] && parseFloat(b.style.left) >= parseFloat(s[n].style.left) - 1) { n++; ${phone ? "document.querySelector('#koleda').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))" : "window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', key: 'e', bubbles: true }))"}; if (n === 4) window.four = document.querySelectorAll('#koleda i.hit').length; } requestAnimationFrame(f); }; f(); setTimeout(() => window.pic = 1, 3300); })`).then((n) => check(n === 6, `six beats, ${n} came`));
  check((await d.evaluate('window.four')) as number >= 3, `the first ones were hit: ${await d.evaluate('window.four')}`); await d.waitForTimeout(700); await shot(d, '6'); const text = await d.textContent('body'); check(/Коледе/.test(text!), 'the door opened'); await d.waitForTimeout(500); check(!(await d.isVisible('#koleda.song')), 'and the song is over');
  check(/Доби печени костени/.test((await d.textContent('body'))!), 'chestnuts from the house');
} else console.log('ok   not an evening, so no song');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
