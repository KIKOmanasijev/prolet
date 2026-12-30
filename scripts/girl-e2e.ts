/** Girls: chosen by name, by hand, and what others get to see: npx tsx scripts/girl-e2e.ts <url> (uses the installed Chrome) */
import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright-core';

mkdirSync('snapshots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const body = (p: Page) => p.textContent('#looks .look:first-child span');
async function open(size: { width: number; height: number }, map = true) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: size })).newPage(), looks = new Map<string, number[]>();
  page.on('pageerror', (e) => check(false, e.message));
  page.on('websocket', (ws) => ws.on('framereceived', (f) => { try { const m = JSON.parse(String(f.payload)); for (const p of m.players ?? (m.p ? [m.p] : [])) looks.set(p.name, p.look); } catch { /* sound */ } }));
  if (map) await page.addInitScript(() => { if (!localStorage.getItem('prolet')) localStorage.setItem('prolet', '{"view":"map"}'); }); // light to draw
  await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])', { timeout: 60_000 });
  return { page, looks };
}
const [a, b] = await Promise.all([open({ width: 1280, height: 800 }, false), open({ width: 740, height: 360 })]), { page } = a;
await page.fill('#name', 'Bojan'); check((await body(page)) === 'Boy', 'Bojan starts as a boy');
await page.fill('#name', 'Bojana'); check((await body(page))!.startsWith('Girl'), 'Bojana becomes a girl');
check(!(await page.isVisible('[aria-label="Next beard"]')), 'girls are not asked about a beard');
await page.fill('#name', 'Bojanko'); check((await body(page)) === 'Boy', 'typing on goes back to a boy');
await page.fill('#name', 'Бојана'); check((await body(page))!.startsWith('Girl'), 'the same in Cyrillic');
await page.screenshot({ path: 'snapshots/girl-1-picker.png' });
while ((await body(page)) !== 'Boy') await page.click('[aria-label="Next body"]');
await page.fill('#name', 'Bojana'); check((await body(page)) === 'Boy', 'what was picked by hand stays');
while ((await body(page)) !== 'Girl in a dress') await page.click('[aria-label="Next body"]');
await page.click('#enter'); await b.page.fill('#name', 'Emil'); await b.page.click('#enter');
for (let i = 0; i < 60 && !(b.looks.has('Bojana') && a.looks.has('Emil')); i++) await b.page.waitForTimeout(250);
await page.waitForTimeout(1500);
check(b.looks.get('Bojana')?.[7] === 3, `Emil sees Bojana in a dress: ${b.looks.get('Bojana')}`); check(a.looks.get('Emil')?.[7] === 0, `Bojana sees Emil as a boy: ${a.looks.get('Emil')}`);
await page.screenshot({ path: 'snapshots/girl-3-town.png' });
await page.reload(); await page.waitForSelector('#enter:not([disabled])', { timeout: 60_000 }); check((await body(page)) === 'Girl in a dress', 'remembered next time');
await a.page.close(); await b.page.close();
const c = await open({ width: 740, height: 360 }); await c.page.fill('#name', 'Bojana'); await c.page.click('#enter'); await c.page.waitForTimeout(500);
await c.page.reload(); await c.page.waitForSelector('#enter:not([disabled])', { timeout: 60_000 }); check((await body(c.page))!.startsWith('Girl'), 'a girl by name is remembered');
await c.page.fill('#name', 'Emil'); check((await body(c.page)) === 'Boy', 'another name after a reload is a boy again');
await c.page.screenshot({ path: 'snapshots/girl-2-phone.png' });
const last = await c.page.locator('#looks .look').last().boundingBox(); check(!!last && last.y + last.height <= 360, `all rows fit a phone on its side: ${last && last.y + last.height}`);
await c.page.fill('#name', 'Martin Dimitrov'); check((await body(c.page)) === 'Boy' && (await c.page.locator('#looks .look:visible').count()) === 8, 'Martin Dimitrov looks like everybody else before he enters'); await c.page.screenshot({ path: 'snapshots/pig-1-picker.png' });
// Whatever was saved or picked before
const looks = [[0, 1, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 1, 0, 0], [0, 1, 0, 0, 0, 0, 0, 3], [0, 0, 0, 0, 0, 0, 0, 4]];
for (const look of looks) {
  const e = await open({ width: 740, height: 360 }); await e.page.evaluate((s) => localStorage.setItem('prolet', s), JSON.stringify({ view: 'map', name: 'Martin Dimitrov', look, picked: true })); await e.page.reload(); await e.page.waitForSelector('#enter:not([disabled])', { timeout: 60_000 });
  const seen = [await body(e.page)]; for (let i = 0; i < 6; i++) { await e.page.click('[aria-label="Next body"]'); seen.push(await body(e.page)); } await e.page.click('#random'); seen.push(await body(e.page)); check(!seen.includes('Pig'), `nothing tells Martin Dimitrov, with ${look} saved: ${seen}`);
  await e.page.fill('#name', 'Emil'); check((await body(e.page)) !== 'Pig', 'Emil in the same browser is not'); await e.page.close();
}
// Nobody else can be one: not by choice, and not with a pig saved from before
const g = await open({ width: 740, height: 360 }); await g.page.evaluate(() => localStorage.setItem('prolet', JSON.stringify({ view: 'map', name: 'Kiko', look: [0, 0, 0, 0, 0, 0, 0, 4], picked: true }))); await g.page.reload(); await g.page.waitForSelector('#enter:not([disabled])', { timeout: 60_000 });
const offered = [await body(g.page)]; for (let i = 0; i < 4; i++) { await g.page.click('[aria-label="Next body"]'); offered.push(await body(g.page)); } check(offered.join() === 'Boy,Girl,Girl in a skirt,Girl in a dress,Boy', `what Kiko can choose: ${offered}`); await g.page.click('#enter');
const d = await open({ width: 1280, height: 800 }, false); await d.page.fill('#name', 'Мартин Димитров'); await Promise.all([c.page.click('#enter'), d.page.click('#enter')]);
for (let i = 0; i < 60 && !(c.looks.has('Мартин Димитров') && d.looks.has('Martin Dimitrov')); i++) await c.page.waitForTimeout(250);
check(c.looks.get('Мартин Димитров')?.[7] === 4 && d.looks.get('Martin Dimitrov')?.[7] === 4, 'others see the pig'); check(d.looks.get('Kiko')?.[7] === 0, 'Kiko is a boy for everybody'); await d.page.waitForTimeout(9000); await d.page.screenshot({ path: 'snapshots/pig-2-town.png' });
await c.page.screenshot({ path: 'snapshots/pig-3-map.png' });
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
