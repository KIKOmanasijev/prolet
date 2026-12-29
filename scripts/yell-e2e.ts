/** Laptops, the microphone that starts on, and yelling at Serdzho, seen by a desktop and a phone: npx tsx scripts/yell-e2e.ts <url> */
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
const browser = await chromium.launch({ executablePath: exe, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function visitor(name: string, opts: object) {
  const page = await (await browser.newContext({ permissions: ['microphone'], ...opts })).newPage();
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`Math.random = () => 0.5; const real = Date.now, shift = ${when - 32_000} - ${Date.now()}; Date.now = () => real() + shift; window.sounds = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.sounds.push(this.buffer.duration > 1 ? 'whine' : 'bark'); return start.apply(this, a); };`);
  const at = follow(page); await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])');
  await page.screenshot({ path: `snapshots/yell-${name}-0-title.png` });
  await page.fill('#name', name); await page.click('#enter');
  await page.waitForTimeout(1200);
  const mic = () => page.evaluate(() => document.querySelector('#talk')!.classList.contains('on'));
  check(await mic(), `${name}: the microphone is on after entering`);
  await toWindowTable(page, at); await page.waitForSelector('#ask[open]');
  await page.click('#ask-mic');
  return { page, mic, log: () => page.evaluate(() => document.querySelector('#log')!.textContent!), sounds: () => page.evaluate('window.sounds.join()') as Promise<string>, shot: (n: string) => page.screenshot({ path: `snapshots/yell-${name}-${n}.png` }) };
}
const [d, m] = await Promise.all([visitor('Desk', { viewport: { width: 1280, height: 800 } }), visitor('Phone', { viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })]);
await d.page.waitForTimeout(1500); await d.page.keyboard.press('KeyL');
await m.page.tap('#s-table'); await m.page.tap('#t-laptop'); await d.page.waitForTimeout(500);
check((await d.page.textContent('#t-laptop')) === 'Close laptop', 'Desk: L opens the laptop'); check((await m.page.textContent('#t-laptop')) === 'Close laptop', 'Phone: the panel button opens it');
await m.shot('1-panel'); await m.page.tap('#s-table'); await d.shot('1-laptops');
for (const v of [d, m]) void v.page.waitForSelector('#menu:not([hidden])', { timeout: 40_000 }).then(() => v.page.click('#menu-list .btn:nth-child(2)')).catch(() => {});
await d.page.waitForFunction('window.sounds.length > 0', null, { timeout: 45_000 }).catch(() => check(false, 'he barks'));
await m.page.waitForSelector('#s-yell:not([hidden])', { timeout: 4000 }).catch(() => {}); 
check(await d.page.isVisible('#s-yell') && await m.page.isVisible('#s-yell'), 'both can yell while he barks');
await Promise.all([d.shot('2-bark'), m.shot('2-bark')]);
await m.page.tap('#s-yell'); await d.page.waitForTimeout(900); await Promise.all([d.shot('3-sad'), m.shot('3-sad')]);
for (const v of [d, m]) check((await v.sounds()).endsWith('whine'), `he whines: ${await v.sounds()}`);
check((await d.log()).includes('Phone yelled at Serdzho') && (await m.log()).includes('You yelled at Serdzho'), 'both read who yelled'); check(!(await d.page.isVisible('#s-yell')), 'nobody can yell while he is sad');
await d.page.waitForTimeout(3600); await d.shot('4-slinks'); check((await d.sounds()).split('whine').at(-1) === '', 'no more barking');
await d.page.keyboard.press('KeyL'); await d.page.waitForTimeout(500); check((await d.page.textContent('#t-laptop')) === 'Take out laptop', 'L puts it away');
await d.page.keyboard.press('KeyE'); await d.page.waitForTimeout(1200); check(await d.mic(), 'the microphone stays on after getting up');
await d.page.keyboard.press('KeyM'); await d.page.waitForTimeout(300); check(!(await d.mic()), 'M switches it off');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
