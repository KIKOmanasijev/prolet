/** Two visitors: one walks to the bar and changes the station, both must hear it. npx tsx scripts/radio-e2e.ts <url> */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
import { OX, OY } from '../shared/world.js';
import { toBar } from './way.js';
const root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: ['--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
/** Listens at the point where the radio leaves the mixer. */
const SPY = `(() => { Math.random = () => 0.5; const P = AudioContext.prototype, make = P.createMediaElementSource; window.barks = 0;
  P.createMediaElementSource = function (el) { window.radio = el; return make.call(this, el); };
  const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.barks++; return start.apply(this, a); };
  const link = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...r) {
    if (this instanceof GainNode && to === this.context.destination && !window.tap) { window.tap = this.context.createAnalyser(); tap.fftSize = 32768; link.call(this, tap); }
    return link.call(this, to, ...r); };
  window.level = () => { if (!window.tap) return -99; const b = new Float32Array(32768); tap.getFloatTimeDomainData(b); return Math.round(10 * Math.log10(b.reduce((s, v) => s + v * v, 0) / b.length + 1e-10)); };
})()`;
async function visitor(name: string) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 2 }), at = { x: 14.5, y: -8 };
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  page.on('websocket', (ws) => ws.on('framesent', (f) => { try { const m = JSON.parse(String(f.payload)); if (Number.isFinite(m.x)) Object.assign(at, { x: m.x - OX, y: m.y - OY }); } catch { /* sound */ } }));
  await page.addInitScript(SPY);
  await page.goto(process.argv[2]);
  await page.waitForSelector('#enter:not([disabled])');
  await page.fill('#name', name); await page.click('#enter');
  const state = () => page.evaluate('({ src: window.radio?.currentSrc ?? "", playing: !!window.radio && !radio.paused && radio.currentTime > 0.3, level: level(), barks })') as Promise<{ src: string; playing: boolean; level: number; barks: number }>;
  const until = async (ok: (s: Awaited<ReturnType<typeof state>>) => boolean, ms = 15_000) => { for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(250)) if (ok(await state())) return true; return false; };
  return { page, at, state, until };
}
const [a, b] = await Promise.all([visitor('RadioA'), visitor('RadioB')]);
check(await a.until((s) => s.playing && s.level > -70), `music plays by itself: ${JSON.stringify(await a.state())}`);
await a.page.screenshot({ path: 'snapshots/radio-1-spawn.png' });
await a.page.waitForTimeout(2500); console.log('     loudness when settled, outside', (await a.state()).level, 'dB');
await toBar(a.page, a.at); console.log('     at', a.at.x, a.at.y);
await a.page.waitForTimeout(900);
await a.page.screenshot({ path: 'snapshots/radio-2-bar.png' });
await a.page.keyboard.press('KeyE'); await a.page.waitForSelector('#ask:not([hidden])'); await a.page.keyboard.press('Digit4'); await a.page.waitForTimeout(700);
check(await a.page.isVisible('#stations'), 'asking the bartender for music opens the stations');
await a.page.screenshot({ path: 'snapshots/radio-3-stations.png' });
const on = await a.page.evaluate(`[...document.querySelectorAll('#stations-list .btn')].findIndex((x) => x.getAttribute('aria-pressed') === 'true')`) as number;
const old = (await b.state()).src;
await a.page.keyboard.press(on === 2 ? 'Digit4' : 'Digit3'); await a.page.waitForTimeout(600);
await a.page.screenshot({ path: 'snapshots/radio-4-changed.png' });
check(await a.until((s) => s.src !== old && s.playing && s.level > -70), `new station for me: ${JSON.stringify(await a.state())}`);
check(await b.until((s) => s.src !== old && s.playing && s.level > -70), `and for my friend outside: ${JSON.stringify(await b.state())}`);
await a.page.waitForTimeout(2500); console.log('     loudness when settled, inside', (await a.state()).level, 'dB');
await b.page.keyboard.press('KeyR'); await b.page.waitForTimeout(1200);
const off = await b.state(); check(!off.playing && off.level < -80, `R turns it off: ${JSON.stringify(off)}`);
check((await a.state()).playing, 'only for the one who pressed it');
await b.page.keyboard.press('KeyR'); check(await b.until((s) => s.playing && s.level > -70), 'and on again');
// put the first station back
await a.page.keyboard.press('KeyE'); await a.page.waitForTimeout(300); await a.page.keyboard.press(`Digit${on + 1}`); await a.page.waitForTimeout(500);
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS');
await browser.close();
process.exit(bad ? 1 : 0);
