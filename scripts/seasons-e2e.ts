/** Seasons, the time after the highest level and a factory in the real page, on a desk and on a phone held sideways; it is the town itself, like power-e2e.ts. Pictures land in snapshots/seasons-*.png: TOWN=3111 npx tsx scripts/seasons-e2e.ts http://localhost:5221 [desk wide street] */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { createApp } from '../server/app.js';
import { cleanFirm } from '../server/firms.js';
import { dayOf } from '../shared/clock.js';
import { frontOf } from '../shared/firms.js';
import { xpFor } from '../shared/levels.js';
import { MAP } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
import { seasonOf } from '../shared/seasons.js';

mkdirSync('snapshots', { recursive: true }); const [, , url = 'http://localhost:5173', ...some] = process.argv, SIZES = { desk: [1512, 860], wide: [844, 390] } as const, want = (some.length ? some : ['desk', 'wide']).filter((s) => s in SIZES) as (keyof typeof SIZES)[];
const secret = (n: string) => `purse-of-season-${n}`.padEnd(24, 'x'), key = (n: string) => createHash('sha256').update(secret(n)).digest('base64url').slice(0, 22), file = join(mkdtempSync(join(tmpdir(), 'season-')), 'purses.json'), today = dayOf(Date.now()), n = seasonOf(today), seen = Math.floor(Date.now() / 86_400_000);
let bad = 0; const check = (ok: boolean, what: string) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const rest = { drinks: [], seen, needs: [90, 90, 90, 90] }, work = { r: [10, 10, 4], s: [40_000, 41_000, 5000], t: [2], on: [0, 1] }, OTHERS = ['Марија', 'Стојан', 'Елена', 'Никола', 'Ивана', 'Борис', 'Сања'];
writeFileSync(file, JSON.stringify(Object.fromEntries([
  ...OTHERS.map((name, i) => [key(name), { ...rest, coins: 500, xp: xpFor(8 + i * 9), called: name, since: today - i, season: { n, g: 1, v: [9000 - i * 900, 3000 + i * 700, i * 1500, i * 800, 4000 + i * 900], ...(i < 3 && { won: [[n, i, 1], [n, 4, i + 1]] }) }, ...(i > 5 && { legacy: { turn: 1, base: 9000, lines: [1, 2] } }) }]),
  ...['desk', 'wide'].map((s) => [key(s), { ...rest, coins: 900_000, xp: xpFor(120) + 30_000, work, called: 'Мила', season: { n, g: 1, v: [6200, 0, 1000, 0, 7000], hi: n, won: [[n, 0, 2], [n, 1, 1]], was: [n, [2, 1, 0, 0, 4, 0]] } }]), [key('new'), { ...rest, coins: 400, xp: 300, called: 'Нова', since: today }],
])));
const app = createApp({ purses: file }), { room } = app; room.purses = new (room.purses.constructor as any)(file); const { firms } = room; if (!firms.on) firms.start(file); await new Promise<void>((ok) => app.server.listen(Number(process.env.TOWN ?? 3101), ok));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
async function open(size: keyof typeof SIZES, who: string, at: { x: number; y: number }, view = 'map') {
  const [width, height] = SIZES[size], page: Page = await (await browser.newContext({ viewport: { width, height }, ...(size === 'wide' && { hasTouch: true, isMobile: true }) })).newPage(); page.setDefaultTimeout(8000); page.on('pageerror', (e) => check(false, `${size}: ${e.message}`)); const me = { map: MAP, x: at.x, y: at.y, dir: 3, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false };
  await page.addInitScript(`for (const k of ['grown', 'founder', 'hello', 'good', 'goal', 'other', 'taxi', 'later']) localStorage.setItem('prolet-step-' + k, '1'); localStorage.setItem('prolet-purse', '${secret(who)}'); localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name: who === 'new' ? 'Нова' : `Мила ${size}`, view, look: [1, 0, 0, 1, 1, 0, 0, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); await page.waitForTimeout(1500); return page;
}
async function flow(size: keyof typeof SIZES, spot: number) {
  const day = firms.today(), f = cleanFirm({ id: `f9${spot}`, kind: 5, spot, name: (12 + spot) * 60 + 12 + spot, col: spot, who: 'Мила', own: [[key(size), 4], [key('Марија'), 3]], p: 1, seen: 1, q: 1, rep: 1.05, open: day - 20, visit: day, cut: { [key(size)]: { v: day, t: 5200, s: day - 20, w: 'Мила' }, [key('Марија')]: { v: day, t: 0, s: day - 19, w: 'Марија' } }, last: Array.from({ length: 14 }, (_, i) => [60 + i, 127_000, 20_000 + i * 300, 42]) })!; firms.firms.push(f);
  const page = await open(size, size, frontOf(5, spot)!);
  const shot = async (box: string, name: string, to?: string) => { if (to) await page.locator(`${box} ${to}`).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await page.screenshot({ path: `snapshots/seasons-${size}-${name}.png` }); const out = await page.evaluate(`(() => { const d = document.querySelector('${box}'); if (!d) return 'gone'; const r = d.getBoundingClientRect(), b = d.querySelector('.body') ?? d; return [r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight ? 'the window sticks out' : '', b.scrollWidth > b.clientWidth + 1 ? 'the page is too wide' : '', ...[...d.querySelectorAll('.btn')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => 'cut: ' + e.textContent)].filter(Boolean).join(', '); })()`); check(!out, `${size} ${name}: fits ${out}`); };
  const press = async (box: string, t: string) => { await page.locator(`${box} .btn:visible`, { hasText: t }).first().click(); await page.waitForTimeout(500); }, app = async (name: string) => { if (await page.locator('#s-phone').isVisible()) await page.click('#s-phone'); else await page.keyboard.press('KeyP'); await page.waitForTimeout(600); await page.locator('button:visible', { hasText: name }).first().click(); await page.waitForTimeout(700); };
  try {
    await app('Кариера'); await shot('#career', 'me'); await press('#career nav', 'Сезона'); await shot('#career', 'season'); await press('#career', 'Гости'); await shot('#career', 'list'); await shot('#career', 'hall', '.card:last-of-type');
    await press('#career nav', 'Јас'); await shot('#career', 'plaque', '.le-plaque, select'); await press('#career', 'Што останува'); await shot('#career', 'page1', '.le-ask .row'); await press('#career', 'Сакам нова'); await page.locator('#career .le-ask input').fill('нова'); await shot('#career', 'page2', '.le-ask .row'); await press('#career', 'Отвори нова'); await page.waitForTimeout(600); check(room.purses.get(key(size))!.legacy?.turn === 1, `${size}: a new page`); await page.locator('#career .body').evaluate((e) => (e.scrollTop = 0)); await shot('#career', 'after'); await page.locator('#career > .btn').click();
    await app('Луѓе'); await shot('#board', 'board'); await page.locator('#board header .btn').click(); await app('Мои места'); await shot('#firms', 'factory'); await shot('#firms', 'factory-cards', '.card:has-text("Нарачка за извоз")'); await press('#firms', 'Прифати нарачка'); check(!!f.exp, `${size}: an order`); f.exp![1] = 5; await shot('#firms', 'order', '.card:has-text("Ноќна смена")'); await press('#firms', 'Други места'); await press('#firms', 'Удели'); await press('#firms', 'Фабрики'); await shot('#firms', 'shares');
  } catch (e) { check(false, `${size}: ${(e as Error).message.split('\n').slice(0, 3).join(' ')}`); await page.screenshot({ path: `snapshots/seasons-${size}-broken.png` }); }
}
await Promise.all(want.map((s, i) => flow(s, i)));
{ const p = await open('desk', 'new', { x: OX - 161.5, y: OY - 252.4 }); await p.keyboard.press('KeyE'); await p.waitForTimeout(1200); await p.screenshot({ path: 'snapshots/seasons-fountain.png' }); check(await p.locator('#ask-text').innerText().then((t) => t.includes('страница')), 'the plaque at the fountain'); await p.context().close(); }
// Each factory in the street, and the plaque at the fountain
if (!some.length || some.includes('street')) await Promise.all([0, 1, 2].map(async (s) => { const p = await open('desk', 'new', frontOf(5, s)!, 'deep'); await p.waitForTimeout(8000); if (s === 1) { await p.mouse.move(300, 400); await p.mouse.down(); await p.mouse.move(1200, 400, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(800); } await p.screenshot({ path: `snapshots/seasons-street-${s}.png` }); await p.context().close(); }));
console.log(bad ? `PROBLEMS: ${bad}` : 'all good'); await browser.close(); app.close(); process.exit(bad ? 1 : 0);
