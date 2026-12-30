/** Shares, people who work for others, contracts and rivals in the real page, on a desk and on a phone held sideways. It is the town itself, like law-e2e.ts; pictures land in snapshots/firms-*.png: TOWN=3107 npx tsx scripts/firms-e2e.ts http://localhost:5217 [desk wide sign] */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { createApp } from '../server/app.js';
import { cleanFirm } from '../server/firms.js';
import { frontOf, SPOTS } from '../shared/firms.js';
import { xpFor } from '../shared/levels.js';
import { MAP } from '../shared/protocol.js';

mkdirSync('snapshots', { recursive: true }); const [, , url = 'http://localhost:5173', ...some] = process.argv, want = some.length ? some : ['desk', 'wide', 'sign'], SIZES = { desk: [1512, 860], wide: [844, 390] } as const;
const latin: Record<string, string> = { ДеМила: 'dm', ДеГоран: 'dg', ШиМила: 'wm', ШиГоран: 'wg' }, secret = (n: string) => `purse-of-${latin[n] ?? `sign${n.slice(2)}`}`.padEnd(24, 'x'), key = (n: string) => createHash('sha256').update(secret(n)).digest('base64url').slice(0, 22), file = join(mkdtempSync(join(tmpdir(), 'firms-')), 'purses.json');
let bad = 0; const check = (ok: boolean, what: string) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const NAMES = ['desk-Мила', 'desk-Горан', 'wide-Мила', 'wide-Горан', 'sign-0'].map((n) => n.replace('desk-', 'Де').replace('wide-', 'Ши').replace('sign-', 'Та')), all: Record<string, object> = {}; for (const n of NAMES) all[key(n)] = { coins: 900_000, xp: xpFor(60), drinks: [], seen: 1, needs: [90, 90, 90, 90] };
writeFileSync(file, JSON.stringify(all)); const app = createApp({ purses: file }); app.room.purses = new (app.room.purses.constructor as any)(file); const firms = app.room.firms; if (!firms.on) firms.start(file); await new Promise<void>((ok) => app.server.listen(Number(process.env.TOWN ?? 3101), ok));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
async function visit(size: 'desk' | 'wide', name: string, at: { x: number; y: number }, view = 'map', dir = 3) {
  const [width, height] = SIZES[size], page: Page = await (await browser.newContext({ viewport: { width, height }, ...(size === 'wide' && { hasTouch: true, isMobile: true }) })).newPage(); page.setDefaultTimeout(8000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`)); const me = { map: MAP, x: at.x, y: at.y, dir, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false };
  if (view === '3d') await page.addInitScript(`Object.defineProperty(navigator, 'webdriver', { get: () => false })`); // then the camera looks where I look
  await page.addInitScript(`for (const k of ['grown', 'founder', 'hello', 'good', 'goal', 'other', 'taxi', 'later']) localStorage.setItem('prolet-step-' + k, '1'); localStorage.setItem('prolet-purse', '${secret(name)}'); localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view, look: [1, 0, 0, 1, 1, 0, 0, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); await page.waitForTimeout(view === '3d' ? 7500 : 1500); return page;
}
const tab = (p: Page, t: string) => p.locator('#firms nav .btn', { hasText: t }).click(), press = async (p: Page, t: string) => { await p.locator('#firms .body .btn', { hasText: t }).first().click(); await p.waitForTimeout(350); };
const phone = async (p: Page) => { if (await p.locator('#s-phone').isVisible()) await p.click('#s-phone'); else await p.keyboard.press('KeyP'); await p.waitForTimeout(600); await p.locator('button:visible', { hasText: 'Мои места' }).first().click(); await p.waitForSelector('#firms[open]'); await p.waitForTimeout(400); };
async function flow(size: 'desk' | 'wide', spot: number) {
  const pre = size === 'desk' ? 'Де' : 'Ши', cafe = frontOf(3, spot)!, a = await visit(size, `${pre}Мила`, cafe), b = await visit(size, `${pre}Горан`, { x: cafe.x, y: cafe.y + 0.8 }), shot = async (p: Page, n: string) => { await p.waitForTimeout(250); await p.screenshot({ path: `snapshots/firms-${size}-${n}.png` }); const out = await p.evaluate(`(() => { const d = document.querySelector('#firms'), r = d.getBoundingClientRect(), b = d.querySelector('.body'); return [r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight ? 'the window sticks out' : '', b.scrollWidth > b.clientWidth + 1 ? 'the page is too wide' : ''].filter(Boolean).join(', '); })()`); check(!out, `${size} ${n}: fits ${out}`); };
  try {
    await phone(a); await tab(a, 'Удели'); await a.waitForSelector('#firms[open]'); await shot(a, 'shares'); await press(a, 'Почни со 3 дела'); await shot(a, 'buy'); await press(a, 'Купи 3 дела'); await a.waitForTimeout(500);
    const f = firms.firms.find((x) => x.kind === 3 && x.spot === spot)!; check(!!f, `${size}: three parts are bought`); const shop = cleanFirm({ id: `f9${spot}`, kind: 2, spot, name: 4 * 60 + spot, col: 2, who: `${pre}Мила`, own: [[key(`${pre}Мила`), 10]], p: 1, seen: 1, q: 1, rep: 1.05, open: firms.today() - 20, visit: firms.today(), duel: [spot + 3, 3, 2], wins: 1, last: Array.from({ length: 14 }, (_, i) => [110 + i * 2, 14_000, 2600 + i * 60, 42]) })!; firms.firms.push(shop); firms.side.moves[`2-${spot + 3}`] = { m: 0, to: firms.today() + 1, by: shop.id }; f.last = shop.last.map((d) => [d[0], d[1], 5200, 40]);
    await shot(a, 'cafe'); await tab(a, 'Луѓе'); await shot(a, 'people'); await press(a, 'Продај дел на играч'); await a.locator('#firms select').selectOption({ label: `${pre}Горан` }); await shot(a, 'sell'); await press(a, 'Прати понуда'); await a.waitForTimeout(400); check(firms.side.deals.length > 0, `${size}: the offer is on its way`);
    await phone(b); await b.waitForTimeout(500); await shot(b, 'offer'); await press(b, 'Купи за'); await b.waitForTimeout(500); check(f.own.length === 2, `${size}: two partners`); await shot(b, 'partner');
    await tab(a, 'Други места'); await a.waitForTimeout(400); firms.shows([...firms['h'].here()].find((p: any) => p.name === `${pre}Мила`)!.id); await a.waitForTimeout(400); await shot(a, 'mine'); await a.locator('#firms section', { hasText: 'Дуќан' }).locator('.btn').first().click(); await a.waitForTimeout(500); await a.locator('#firms h3', { hasText: 'Соперници' }).scrollIntoViewIfNeeded(); await shot(a, 'rival');
    await tab(a, 'Уреди'); await shot(a, 'more'); await tab(a, 'Луѓе'); await press(a, 'Пушти оглас за работа'); await shot(a, 'want'); await press(a, 'Пушти оглас'); await press(a, 'Договор за повеќе смени'); await a.locator('#firms select').selectOption({ label: `${pre}Горан` }); await shot(a, 'pact'); await press(a, 'Прати понуда'); await tab(a, 'Договори'); await a.waitForTimeout(300); await shot(a, 'deals');
    await tab(b, 'Работа'); await b.waitForTimeout(400); await shot(b, 'work'); await press(b, 'Потпиши'); await b.locator('#firms section', { hasText: `газда: ${pre}Мила` }).locator('.btn', { hasText: 'Почни да работиш' }).click(); await b.waitForTimeout(400); await shot(b, 'job'); check(shop.staff?.length === 1 && firms.side.pacts.length > 0, `${size}: one works for the other`);
  } catch (e) { check(false, `${size}: ${(e as Error).message.split('\n').slice(0, 3).join(' ')}`); await a.screenshot({ path: `snapshots/firms-${size}-broken-a.png` }); await b.screenshot({ path: `snapshots/firms-${size}-broken-b.png` }); }
}
await Promise.all((['desk', 'wide'] as const).filter((s) => want.includes(s)).map((s, i) => flow(s, i + 1)));
if (want.includes('sign')) { // every café and big house, from five metres in front of it
  const l = [3, 4].flatMap((k) => SPOTS[k].map((o, i) => ({ k, i, o }))).filter(({ k, i }) => !process.env.ONLY || process.env.ONLY.split(',').includes(`${k}-${i}`));
  for (let n = 0; n < l.length; n += 5) await Promise.all(l.slice(n, n + 5).map(async ({ k, i, o }, m) => { const x = Math.sin(o.a), y = Math.cos(o.a), at = frontOf(k, i)!, p = await visit('desk', `Та${n + m}`, { x: at.x + x * 4, y: at.y + y * 4 }, '3d', Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 2) : y > 0 ? 3 : 0); await p.screenshot({ path: `snapshots/firms-sign-${k}-${String(i).padStart(2, '0')}.png` }); await p.context().close(); }));
}
console.log(bad ? `PROBLEMS: ${bad}` : 'all good'); await browser.close(); app.close(); process.exit(bad ? 1 : 0);
