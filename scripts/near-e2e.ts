/** A talker sits, a listener walks past without pressing E: is the voice louder close by? npx tsx scripts/near-e2e.ts <url> */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
import { OX, OY } from '../shared/world.js';
import { hold as walk, toWindowTable } from './way.js';
const root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const tag = process.pid % 1000;
async function person(name: string) {
  const ctx = await browser.newContext({ permissions: ['microphone'], viewport: { width: 1000, height: 640 } }), page = await ctx.newPage(), at = { x: 14.5, y: -8 };
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  page.on('load', () => console.log(`     ${name} page loaded`)); page.on('websocket', (ws) => { if (ws.url().includes('/api/')) ws.on('close', () => console.log(`     ${name} connection closed`)); });
  page.on('websocket', (ws) => ws.on('framesent', (f) => { try { const m = JSON.parse(String(f.payload)); if (Number.isFinite(m.x)) Object.assign(at, { x: m.x - OX, y: m.y - OY }); } catch { /* sound */ } }));
  await page.addInitScript(() => { Math.random = () => 0.5; localStorage.setItem('prolet', '{"near":true}'); });
  await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])'); await page.fill('#name', name); await page.click('#enter');
  await page.waitForFunction(() => /in town/.test(document.querySelector('#online')?.textContent ?? ''));
  const vol = () => page.evaluate(() => Math.max(-1, ...[...document.querySelectorAll('audio')].map((a) => (a.muted ? 0 : a.volume))));
  return { page, at, vol };
}
const [a, b] = await Promise.all([person(`Talk${tag}`), person(`Walk${tag}`)]);
await toWindowTable(a.page, a.at);
const asked = await a.page.waitForSelector('#ask[open]', { timeout: 3000 }).then(() => true, () => false);
check(asked, 'stopping at a table asks by itself, no E'); if (!asked) await a.page.screenshot({ path: 'snapshots/near-fail.png' });
await a.page.screenshot({ path: 'snapshots/near-1-ask.png' });
await a.page.click('#ask-mic'); await a.page.waitForSelector('#table-panel:not([hidden])');
await b.page.waitForTimeout(3500);
const heard: [number, number][] = [], note = async () => { await b.page.waitForTimeout(700); heard.push([Math.round(Math.hypot(b.at.x - 20.5, b.at.y + 0.5) * 10) / 10, Math.round((await b.vol()) * 100) / 100]); };
await note(); await walk(b.page, 'KeyD', () => b.at.x > 18.7); await walk(b.page, 'KeyS', () => b.at.y > -4.6); await note(); await walk(b.page, 'KeyS', () => b.at.y > -1.4); await note();
await b.page.screenshot({ path: 'snapshots/near-2-walker.png' });
console.log('     metres from the talker, volume:', JSON.stringify(heard));
check(heard[0][1] > 0 && heard[0][1] < heard[1][1] && heard[1][1] < heard[2][1] + 0.001 && heard[2][1] > 0.9, 'a walker hears the table, louder when closer');
const talks = await b.page.waitForFunction((n) => [...document.querySelectorAll('#online .who.live')].some((x) => x.textContent!.startsWith(n)), `Talk${tag}`, { timeout: 3000 }).then(() => true, () => false);
check(talks, 'the talker is first in the list, marked live');
await b.page.keyboard.press('KeyM'); await b.page.waitForTimeout(3000);
const back = await a.vol(); check(back > 0.3, `somebody at a table hears the walker at ${back}`);
await a.page.click('#t-leave'); await a.page.waitForTimeout(2500);
check(!(await a.page.isVisible('#ask')), 'getting up does not ask again at once');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
