/** A new version goes online while two friends sit at a table. npx vite build && npx vite preview --port <p>, then npx tsx scripts/update-e2e.ts http://localhost:<p> */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { chromium } from 'playwright-core';
import { OX, OY } from '../shared/world.js';
import { toWindowTable } from './way.js';
const root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
// A quiet microphone: ten seconds of silence, 16 bit mono
const wav = `${tmpdir()}/prolet-silence.wav`, n = 480_000 * 2, h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(48_000, 24); h.writeUInt32LE(96_000, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(n, 40);
writeFileSync(wav, Buffer.concat([h, Buffer.alloc(n)]));
const browser = await chromium.launch({ executablePath: exe, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const tag = process.pid % 1000;
async function person(name: string) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 1000, height: 640 } })).newPage(), at = { x: 14.5, y: -8 }, seen = { loads: 0 };
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  page.on('load', () => seen.loads++);
  page.on('websocket', (ws) => ws.on('framesent', (f) => { try { const m = JSON.parse(String(f.payload)); if (Number.isFinite(m.x)) Object.assign(at, { x: m.x - OX, y: m.y - OY }); } catch { /* sound */ } }));
  await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])'); await page.fill('#name', name); await page.click('#enter');
  await page.waitForFunction(() => /in town/.test(document.querySelector('#online')?.textContent ?? ''));
  await toWindowTable(page, at);
  if (!(await page.waitForSelector('#ask[open]', { timeout: 3000 }).then(() => true, () => false))) await page.keyboard.press('KeyE');
  await page.click('#ask-mic'); await page.waitForSelector('#table-panel:not([hidden])');
  return { page, seen };
}
const file = process.argv[3] ?? 'dist/version.json', was = readFileSync(file, 'utf8');
try {
  const a = await person(`Ana${tag}`), b = await person(`Bo${tag}`);
  check(await a.page.isVisible('#s-laptop'), 'the laptop has its own button at a table');
  await a.page.click('#s-laptop'); await a.page.waitForSelector('#s-laptop.on');
  const state = () => a.page.evaluate(() => ({ table: document.querySelector('#table-panel h2')!.textContent, mic: document.querySelector('#s-mic')!.classList.contains('on'), laptop: document.querySelector('#s-laptop')!.classList.contains('on') }));
  await a.page.waitForTimeout(6000);
  const before = await state(); await b.page.screenshot({ path: 'snapshots/update-1.png' });
  writeFileSync(file, JSON.stringify({ build: `next-${Date.now()}` }));
  // Looking at the tab again asks for the version at once instead of after 45 seconds
  await a.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const t = Date.now();
  await a.page.waitForFunction(() => /new version is here/.test(document.querySelector('#toast')!.textContent!), null, { timeout: 5000 });
  while (a.seen.loads < 2 && Date.now() - t < 20_000) await a.page.waitForTimeout(100);
  check(a.seen.loads === 2, `the page refreshed by itself after ${Math.round((Date.now() - t) / 100) / 10} s`);
  await a.page.waitForSelector('#table-panel:not([hidden])', { timeout: 15_000 }); await a.page.waitForTimeout(3500);
  const after = await state();
  check(JSON.stringify(before) === JSON.stringify(after) && after.mic && after.laptop, `same table, microphone and laptop: ${JSON.stringify(after)}`);
  check(!(await a.page.isVisible('#join')), 'no join screen');
  const log = await b.page.textContent('#log');
  check(!/went home/.test(log!), 'the friend saw nobody leave');
  await a.page.screenshot({ path: 'snapshots/update-2.png' });
  await a.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await a.page.waitForTimeout(6000);
  check(a.seen.loads === 2, 'and it does not refresh again for the same version');
} catch (e) { check(false, String(e)); } finally { writeFileSync(file, was); }
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
