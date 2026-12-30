/** Trust, an inspection and what follows in the real page, on a desk and on a phone held sideways. It is the town itself, like firms-e2e.ts; pictures land in snapshots/power-*.png: TOWN=3109 npx tsx scripts/power-e2e.ts http://localhost:5219 [desk wide] */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { createApp } from '../server/app.js';
import { cleanFirm } from '../server/firms.js';
import { WRONG } from '../server/inspectors.js';
import { frontOf } from '../shared/firms.js';
import { xpFor } from '../shared/levels.js';
import { MAP } from '../shared/protocol.js';

mkdirSync('snapshots', { recursive: true }); const [, , url = 'http://localhost:5173', ...some] = process.argv, SIZES = { desk: [1512, 860], wide: [844, 390] } as const, want = (some.length ? some : ['desk', 'wide']) as (keyof typeof SIZES)[];
const secret = (n: string) => `purse-of-power-${n}`.padEnd(24, 'x'), key = (n: string) => createHash('sha256').update(secret(n)).digest('base64url').slice(0, 22), file = join(mkdtempSync(join(tmpdir(), 'power-')), 'purses.json');
let bad = 0; const check = (ok: boolean, what: string) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
writeFileSync(file, JSON.stringify(Object.fromEntries(['desk', 'wide'].map((n) => [key(n), { coins: 60_000, xp: xpFor(64), drinks: [], seen: 1, needs: [90, 90, 90, 90] }])))); const app = createApp({ purses: file }), { room } = app; room.purses = new (room.purses.constructor as any)(file); const { firms } = room; if (!firms.on) firms.start(file); await new Promise<void>((ok) => app.server.listen(Number(process.env.TOWN ?? 3101), ok));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
async function flow(size: 'desk' | 'wide', spot: number) {
  const [width, height] = SIZES[size], at = frontOf(2, spot)!, day = firms.today(), page: Page = await (await browser.newContext({ viewport: { width, height }, ...(size === 'wide' && { hasTouch: true, isMobile: true }) })).newPage(); page.setDefaultTimeout(8000); page.on('pageerror', (e) => check(false, `${size}: ${e.message}`));
  const shop = cleanFirm({ id: `f9${spot}`, kind: 2, spot, name: 4 * 60 + spot, col: 2, who: 'Мила', own: [[key(size), 10]], p: 1, seen: 1, q: 1, rep: 1.05, open: day - 20, visit: day, insp: [4, day], last: Array.from({ length: 14 }, (_, i) => [110 + i * 2, 14_000, 2600 + i * 60, 42]) })!; firms.firms.push(shop);
  const cafe = cleanFirm({ ...JSON.parse(JSON.stringify(shop)), id: `f8${spot}`, kind: 3, spot: spot + 1, own: [[key(size), 6]], usual: [], each: undefined, name: 4 * 60 + spot + 9 })!; firms.firms.push(cafe);
  const me = { map: MAP, x: at.x, y: at.y, dir: 3, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false };
  await page.addInitScript(`for (const k of ['grown', 'founder', 'hello', 'good', 'goal', 'other', 'taxi', 'later']) localStorage.setItem('prolet-step-' + k, '1'); localStorage.setItem('prolet-purse', '${secret(size)}'); localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name: 'Мила', view: 'map', look: [1, 0, 0, 1, 1, 0, 0, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); await page.waitForTimeout(1500); const u = room.purses.get(key(size))!, power = room.power as any, id = firms.idOf(u)!, k = u.power!;
  const shot = async (n: string, to?: string) => { if (to) await page.locator(`#firms ${to}`).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await page.screenshot({ path: `snapshots/power-${size}-${n}.png` }); const out = await page.evaluate(`(() => { const d = document.querySelector('#firms'); if (!d.open) return ''; const r = d.getBoundingClientRect(), b = d.querySelector('.body'); return [r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight ? 'the window sticks out' : '', b.scrollWidth > b.clientWidth + 1 ? 'the page is too wide' : '', ...[...d.querySelectorAll('.btn')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => 'cut: ' + e.textContent)].filter(Boolean).join(', '); })()`); check(!out, `${size} ${n}: fits ${out}`); };
  const press = async (t: string) => { await page.locator('#firms .body .btn', { hasText: t }).first().click(); await page.waitForTimeout(400); }, phone = async () => { if (await page.locator('#s-phone').isVisible()) await page.click('#s-phone'); else await page.keyboard.press('KeyP'); await page.waitForTimeout(600); await page.locator('button:visible', { hasText: 'Мои места' }).first().click(); await page.waitForSelector('#firms[open]'); await page.waitForTimeout(500); };
  const opens = (w: number) => { firms.dirty = true; delete k.case; power.opens(id, k, key(size), shop, firms.today()); k.case!.w = w; power.tell(id); };
  try {
    check(!!k, `${size}: a trust card`); k.trust = 35; k.inf = 43; shop.was = { ...shop.now, r: 3100, s: 14_000, t: 14_000 }; power.tell(id); await phone(); await shot('mine'); await page.locator('#firms section', { hasText: 'Дуќан' }).locator('.btn').first().click(); await page.waitForTimeout(500); await shot('books'); await press('Контроли'); await shot('quiet'); await shot('quiet-end', '.col:last-child > :last-child');
    await press('Води двојни'); await shot('two', '.fold'); await press('Да, ризикувам'); check(k.two?.[0] === shop.id, `${size}: two sets of books`); await press('Чесно: 900'); check(!!k.bid, `${size}: an offer`); await shot('bid'); await page.locator('#firms > .btn').click();
    opens(3); await page.waitForTimeout(400); await shot('called'); await phone(); await shot('case'); await shot('ways', '.ways'); await shot('ways-end', '.tip'); await press('Понуди плик'); await shot('plik', '.fold .bad'); await press('Напиши жалба'); await shot('talk', '.fold'); await press(`${WRONG[3].facts[WRONG[3].right!].join(': ')}`); check(k.last?.[0] === 2, `${size}: the complaint is right`); await shot('won');
    opens(9); await page.waitForTimeout(300); await press('Понуди плик'); await press('Да, ризикувам'); check(k.plik?.length === 1, `${size}: taken`); await page.locator('#firms .body').evaluate((e) => (e.scrollTop = 0)); await shot('taken'); await shot('trace', '.col .bad'); power.caught(id, k, 7, 7600, 'Плик', firms.today()); await page.waitForTimeout(1200); await shot('prison');
  } catch (e) { check(false, `${size}: ${(e as Error).message.split('\n').slice(0, 3).join(' ')}`); await page.screenshot({ path: `snapshots/power-${size}-broken.png` }); }
}
room['dice'] = () => 0.5; await Promise.all(want.map((s, i) => flow(s, i * 2 + 1)));
console.log(bad ? `PROBLEMS: ${bad}` : 'all good'); await browser.close(); app.close(); process.exit(bad ? 1 : 0);
