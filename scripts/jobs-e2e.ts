/** Money, levels and the three jobs, played in Chrome. It is the town itself, so none may run on this port: TOWN=3401 npx tsx scripts/jobs-e2e.ts <url> [3d|map] [waiter|dog|taxi|phone|clean|take] */
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { createApp } from '../server/app.js';
import { parkedCars, TAXIS } from '../shared/cars.js';
import { TIDY } from '../shared/jobs.js';
import { CHASER, FIRST, ways } from '../shared/traffic.js';
import { MAP } from '../shared/protocol.js';
import { atBar, blocked, buildWorld, OX, OY, parkBins } from '../shared/world.js';
const [url, view = '3d', part = ''] = process.argv.slice(2), world = buildWorld(), secret = (n: string) => `purse-of-${n}`.padEnd(24, 'x');
const file = join(mkdtempSync(join(tmpdir(), 'purses-')), 'purses.json');
writeFileSync(file, JSON.stringify({ [createHash('sha256').update(secret('Toni')).digest('base64url').slice(0, 22)]: { coins: 500, xp: 410, drinks: [5], seen: 1 } }));
const app = createApp({ purses: file }); await new Promise<void>((ok) => app.server.listen(Number(process.env.TOWN ?? 3101), ok));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
/** Somebody standing at this spot; again with the same page is a refresh somewhere else. */
async function put(name: string, x: number, y: number, old?: Page, phone = false) {
  const page = old ?? await (await browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 780, height: 360 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone })).newPage(); page.setDefaultTimeout(15_000);
  if (!old) page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  const me = JSON.stringify(JSON.stringify({ name, look: [1, 0, 0, 0, 1, 1, 0], map: MAP, x, y, dir: 0, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false }));
  if (!old) await page.addInitScript(`{ const send = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { if (d !== '{"t":"bye"}') send.call(this, d); }; }`); // like the refresh for a new version, which says no goodbye
  if (!old) await page.addInitScript(`localStorage.setItem('prolet-purse', '${secret(name)}'); if (!localStorage.getItem('prolet')) localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view, look: [1, 0, 0, 0, 1, 1, 0], music: false }))});`);
  await page.addInitScript(`sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: JSON.parse(${me}) }));`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 }); await page.waitForTimeout(1200);
  return page;
}
const text = (p: Page, sel: string) => p.evaluate(`document.querySelector('${sel}').textContent`) as Promise<string>;
const shot = (p: Page, n: string) => p.screenshot({ path: `snapshots/jobs-${view}-${n}.png` });
const spots: { x: number; y: number }[] = []; for (let y = OY - 12; y < OY + 14; y++) for (let x = OX - 6; x < OX + 24; x++) if (!blocked(world, x + 0.5, y + 0.5)) spots.push({ x: x + 0.5, y: y + 0.5 });
const bar = spots.find((s) => atBar(s.x, s.y))!, beside = (x: number, y: number) => [...spots].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
/** Where the job of the only worker is, as the town knows it. */
const goal = () => [...(app.room as unknown as { jobs: { doing: Map<string, { x: number; y: number; stage: string; spots?: unknown[] }> } }).jobs.doing.values()].at(-1)!;

if (!part || part === 'waiter') {
  let a = await put('Ana', bar.x, bar.y); check(/300/.test(await text(a, '#purse')), `money under the map: ${await text(a, '#purse')}`);
  await a.keyboard.press('KeyJ'); await shot(a, '1-work'); await a.keyboard.press('Escape');
  await a.keyboard.press('KeyE'); await a.waitForSelector('#ask:not([hidden])'); await shot(a, '2-bartender'); await a.keyboard.press('Digit3'); await a.waitForSelector('#job:not([hidden])');
  check(/wants to order/.test(await text(a, '#job')), await text(a, '#job')); const s = beside(goal().x, goal().y);
  a = await put('Ana', s.x, s.y, a); check(await a.isVisible('#job'), 'a refresh keeps the job'); await shot(a, '3-guest'); await a.keyboard.press('KeyE'); await a.waitForTimeout(500); check(/from the bar/.test(await text(a, '#job')), await text(a, '#job')); await shot(a, '4-order');
  const b = goal(); a = await put('Ana', b.x, b.y, a); await a.keyboard.press('KeyE'); await a.waitForFunction(`/fresh/.test(document.querySelector('#job').textContent)`, undefined, { timeout: 25_000 }); check(true, 'the bartender made it'); await shot(a, '5-tray');
  a = await put('Ana', s.x, s.y, a); await a.keyboard.press('KeyE'); await a.waitForTimeout(700); await shot(a, '6-served'); check(Number(/\d+/.exec(await text(a, '#purse'))![0]) >= 340, `paid: ${await text(a, '#purse')}, ${await text(a, '#gains')}`);
  await a.click('#job-quit'); await a.waitForTimeout(400); check(!(await a.isVisible('#job')), 'Stop ends it'); await a.close();
}
if (!part || part === 'dog') {
  const d = await put('Dora', OX + 14.5, OY - 8); // He wanders about, so go to him until he is on the leash
  for (let i = 0; i < 10 && !(await d.isVisible('#job')); i++) {
    await d.keyboard.press('KeyJ'); await d.keyboard.press('Digit2'); await d.waitForTimeout(250); if (!i) { check(await d.isVisible('#atlas-go'), 'the panel shows the way to Serdzho'); await shot(d, '7-guide'); }
    await d.click('#atlas-yes', { timeout: 1500 }).catch(() => {}); await d.waitForTimeout(250); await d.keyboard.press('KeyE'); await d.waitForTimeout(500);
    if (!(await d.isVisible('#job'))) { await d.keyboard.press('Escape'); if (!(await d.evaluate(`document.querySelector('#table-panel').hidden`))) await d.keyboard.press('KeyE'); await d.waitForTimeout(300); }
  }
  check(/sniff/.test(await text(d, '#job')), await text(d, '#job')); await shot(d, '8-walk'); await d.close();
}
if (!part || part === 'taxi') {
  const c = parkedCars()[TAXIS[0]], side = [2, -2].map((k) => ({ x: c.x + Math.cos(c.a) * k, y: c.y + Math.sin(c.a) * k })).find((q) => !blocked(world, q.x, q.y))!;
  const t = await put('Toni', side.x, side.y); await shot(t, '9-taxi'); check(/Level 5/.test(await text(t, '#purse')), await text(t, '#purse')); await t.keyboard.press('KeyE'); await t.waitForSelector('#job:not([hidden])'); await t.waitForTimeout(500);
  check(/Pick up/.test(await text(t, '#job')), await text(t, '#job')); await shot(t, '10-shift'); await t.keyboard.press('KeyM'); await t.waitForTimeout(500); await shot(t, '11-map'); await t.keyboard.press('KeyM'); await t.close();
}
const near = (x: number, y: number, from = 0.6) => { for (let r = from; r < 2.4; r += 0.2) for (let k = 0; k < 16; k++) { const q = { x: x + Math.sin((k * Math.PI) / 8) * r, y: y + Math.cos((k * Math.PI) / 8) * r }; if (!blocked(world, q.x, q.y)) return q; } throw new Error('shut in'); };
if (!part || part === 'clean') {
  const b = parkBins(world)[2], q = near(b.x, b.y, 1); let a = await put('Lena', q.x, q.y); await a.keyboard.press('KeyJ'); await a.waitForTimeout(300); await shot(a, 'c0-work'); await a.keyboard.press('Escape'); await a.waitForTimeout(300); await shot(a, 'c1-bin');
  await a.keyboard.press('KeyE'); await a.waitForSelector('#job:not([hidden])'); check(/litter/.test(await text(a, '#job')), await text(a, '#job'));
  for (let i = 0; i < TIDY.things; i++) { const g = goal(), s = near(g.x, g.y, 1.4); a = await put('Lena', s.x, s.y, a); if (i < 3) await shot(a, `c2-litter${i}`); await a.keyboard.press('KeyE'); await a.waitForTimeout(400); }
  check(/bin/.test(await text(a, '#job')), await text(a, '#job')); const g = goal(), s = near(g.x, g.y, 1); a = await put('Lena', s.x, s.y, a); await a.keyboard.press('KeyE'); await a.waitForTimeout(500);
  check(/380/.test(await text(a, '#purse')), `paid: ${await text(a, '#purse')}, ${await text(a, '#gains')}`); await a.close();
}
if (!part || part === 'take') {
  type Moving = { id: number; x: number; y: number; a: number; v: number }; const room = app.room as unknown as { cars: Moving[]; players(): { name: string; car?: number | null }[] }, w = ways[0];
  // On the street along the park, in the way of whatever comes
  let k = 0; w.x.forEach((x, i) => { if (Math.hypot(x - OX - 53, w.y[i] - OY + 9) < Math.hypot(w.x[k] - OX - 53, w.y[k] - OY + 9)) k = i; });
  const t = await put('Vera', w.x[k], w.y[k]), mine = () => room.players().find((p) => p.name === 'Vera')?.car ?? null; let c: Moving | undefined;
  for (let i = 0; i < 200 && !c; i++) { await t.waitForTimeout(250); c = room.cars.find((o) => o.id >= FIRST && o.id < CHASER && o.v === 0 && Math.hypot(o.x - w.x[k], o.y - w.y[k]) < 6); }
  check(!!c, `a car stops for somebody in its way`); await t.waitForTimeout(600); await shot(t, 't1-stopped'); await t.keyboard.press('KeyE'); await t.waitForTimeout(900); check(mine() === c?.id, `takes it over: ${mine()}`); await shot(t, 't2-mine');
  const from = { x: c!.x, y: c!.y }; await t.keyboard.down('KeyW'); await t.waitForTimeout(2500); await t.keyboard.up('KeyW'); check(Math.hypot(c!.x - from.x, c!.y - from.y) > 8, `and drives it: ${Math.round(Math.hypot(c!.x - from.x, c!.y - from.y))} m`); await shot(t, 't3-drives'); await t.close();
}
if (!part || part === 'phone') {
  let p = await put('Fani', bar.x, bar.y, undefined, true); await p.tap('#purse'); await p.waitForTimeout(400); await shot(p, '12-phone-work'); await p.tap('#todo > .btn'); await p.tap('#sit'); await p.waitForSelector('#ask:not([hidden])'); await p.tap('#ask-list .btn:nth-child(3)'); await p.waitForSelector('#job:not([hidden])'); await p.waitForTimeout(500); await shot(p, '13-phone-job');
  const s = beside(goal().x, goal().y); p = await put('Fani', s.x, s.y, p, true); check(/Take the order/.test(await text(p, '#sit')), `the button says: ${await text(p, '#sit')}`); await shot(p, '14-phone-guest'); await p.close();
}
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); app.close(); process.exit(bad ? 1 : 0);
