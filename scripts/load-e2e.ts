/** Opens the page many times with an empty cache: does everybody get in? npx tsx scripts/load-e2e.ts <url> [times] [at once] */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
const root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: exe }), [url, times = '24', at = '4'] = process.argv.slice(2), took: number[] = [];
let stuck = 0;
await Promise.all(Array.from({ length: Number(at) }, async (_, w) => {
  for (let i = w; i < Number(times); i += Number(at)) {
    const ctx = await browser.newContext(), page = await ctx.newPage(), open = new Map<string, number>(), said: string[] = [], t = Date.now();
    page.on('request', (r) => open.set(r.url(), Date.now())); page.on('requestfinished', (r) => open.delete(r.url()));
    page.on('requestfailed', (r) => { open.delete(r.url()); said.push(`failed ${r.url().split('/').pop()} ${r.failure()?.errorText}`); });
    page.on('response', (r) => { if (r.status() >= 400) said.push(`${r.status()} ${r.url().split('/').pop()}`); });
    page.on('console', (m) => { if (m.type() !== 'log') said.push(m.text().slice(0, 160)); }); page.on('pageerror', (e) => said.push(e.message));
    const ok = await page.goto(url).then(() => page.waitForSelector('#enter:not([disabled])', { timeout: 12_000 })).then(() => true, () => false);
    if (ok) took.push(Date.now() - t); else { stuck++; console.log(`#${i} STUCK`, await page.textContent('#enter').catch(() => '?'), '| still open:', [...open.keys()].map((u) => u.split('/').pop()).join(', ') || 'none', '|', said.join(' ; ') || 'silent'); }
    await ctx.close();
  }
}));
// Files of the page vanish for the first tries, as in the middle of a deploy
for (const [what, pattern, fails] of [['the program', /assets\/index-.*\.js/, 2], ['a picture', /assets\/ui-.*\.webp/, 2]] as const) {
  const page = await (await browser.newContext()).newPage(); let n = 0;
  await page.route(pattern, (r) => (n++ < fails ? r.fulfill({ status: 404, body: 'gone' }) : r.continue()));
  await page.goto(url).catch(() => {});
  const ok = await page.waitForSelector('#enter:not([disabled])', { timeout: 20_000 }).then(async () => { for (let i = 0; i < 60 && n <= fails; i++) await page.waitForTimeout(250); return n > fails; }, () => false); // people get in before the pictures: wait until they were asked for again
  if (!ok) stuck++;
  console.log(ok ? 'ok  ' : 'FAIL', `recovers when ${what} is missing ${fails} times (asked ${n} times)`);
}
took.sort((a, b) => a - b);
console.log(`${took.length} got in, half within ${took[took.length >> 1]} ms, slowest ${took.at(-1)} ms, ${stuck} stuck`);
await browser.close(); process.exit(stuck ? 1 : 0);
