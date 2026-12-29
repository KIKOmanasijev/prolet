/** Browsers where something is missing or breaks: is there always a town to walk in, and a word about it? npx tsx scripts/weak-e2e.ts <url> */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium, type Page } from 'playwright-core';
const root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium-')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
const url = process.argv[2], only = process.argv[3]; let bad = 0;
const check = (ok: boolean, what: string) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
type Case = { name: string; soft?: boolean; before?: string; route?: [RegExp, 'fail' | 'hang']; then?: (p: Page) => Promise<void>; world: boolean; says?: RegExp };
const cases: Case[] = [
  { name: 'no WebGL 2', before: `const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); };`, world: false, says: /map/ },
  { name: 'no graphics card', soft: true, world: false, says: /map/ },
  { name: 'storage blocked', before: `for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('blocked', 'SecurityError'); } });`, world: true },
  { name: 'no sound', before: `window.AudioContext = function () { throw new Error('no audio device'); }; window.Audio = function () { throw new Error('no audio'); };`, world: true },
  { name: 'no 3D program', route: [/assets\/view-.*\.js/, 'fail'], world: false, says: /map/ },
  { name: 'bodies and furniture missing', route: [/\.glb/, 'fail'], world: true },
  { name: 'sky and surfaces never arrive', route: [/assets\/(first|sky)-/, 'hang'], world: false },
  { name: 'no workers', before: `window.Worker = function () { throw new Error('no workers'); };`, world: true },
  { name: 'graphics card lost and back', world: true, says: /graphics card/, then: async (p) => {
    await p.evaluate(() => { const gl = document.querySelector<HTMLCanvasElement>('#world')!.getContext('webgl2')!, x = gl.getExtension('WEBGL_lose_context')!; x.loseContext(); setTimeout(() => x.restoreContext(), 2500); }); await p.waitForTimeout(800);
  } },
];
for (const c of cases.filter((q) => !only || q.name.includes(only))) {
  const browser = await chromium.launch({ executablePath: exe, args: ['--headless=new', '--mute-audio', ...(c.soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal', '--ignore-gpu-blocklist'])] });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1000, height: 640 } })).newPage(), errors: string[] = [], said: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message)); await page.exposeFunction('__said', (t: string) => { said.push(t); });
  await page.addInitScript(`Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); ${c.before ?? ''}
    addEventListener('DOMContentLoaded', () => { const t = document.querySelector('#toast'); if (t) new MutationObserver(() => window.__said(t.textContent)).observe(t, { childList: true, characterData: true, subtree: true }); });`);
  if (c.route) await page.route(c.route[0], (r) => (c.route![1] === 'fail' ? r.fulfill({ status: 404, body: 'gone' }) : undefined));
  await page.goto(url, { waitUntil: 'commit' });
  const inside = await page.waitForSelector('#enter:not([disabled])', { timeout: 15_000 }).then(async () => { await page.fill('#name', 'Weak'); await page.click('#enter'); await page.waitForTimeout(6000); return page.evaluate(() => document.querySelector<HTMLElement>('#join')!.hidden); }).catch(() => false);
  await c.then?.(page);
  const seen = await page.evaluate(() => { const v = document.querySelector<HTMLElement>('#world')!, g = document.querySelector<HTMLCanvasElement>('#game')!, d = g.getContext('2d')!.getImageData(0, g.height >> 1, g.width, 1).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return { world: !v.hidden, map: n / (d.length / 4) }; });
  check(inside, `${c.name}: gets in`); check(seen.world === c.world && (c.world && !c.then ? true : seen.map > 0.9), `${c.name}: ${c.world ? '3D' : 'the map'} shows (map covers ${Math.round(seen.map * 100)}%)`);
  if (c.says) check(said.some((t) => c.says!.test(t)), `${c.name}: says so (${said.filter(Boolean).join(' | ')})`);
  if (c.then) { await page.waitForTimeout(4500); check(await page.evaluate(() => { const g = document.querySelector<HTMLCanvasElement>('#game')!, d = g.getContext('2d')!.getImageData(0, g.height >> 1, g.width, 1).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n < d.length / 8; }), `${c.name}: 3D comes back`); }
  if (errors.length) check(false, `${c.name}: ${[...new Set(errors)].join(' ; ').slice(0, 300)}`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${c.name.replace(/\W+/g, '-')}.png` });
  await browser.close();
}
console.log(bad ? `${bad} wrong` : 'all fine'); process.exit(bad ? 1 : 0);
