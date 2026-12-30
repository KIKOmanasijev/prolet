/** The game on a phone, by touch only: npx tsx scripts/phone-e2e.ts <url>. Shots: snapshots/phone-*.png */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
import { OX, OY, SPAWN } from '../shared/world.js';
const root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function phone(name: string, width: number, height: number) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, permissions: ['microphone'] }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), at = { x: SPAWN.x, y: SPAWN.y };
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  page.on('websocket', (ws) => ws.on('framesent', (f) => { try { const m = JSON.parse(String(f.payload)); if (Number.isFinite(m.x)) Object.assign(at, { x: m.x, y: m.y }); } catch { /* sound */ } }));
  await page.addInitScript(() => { Math.random = () => 0.5; });
  await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])');
  const shot = (n: string) => page.screenshot({ path: `snapshots/phone-${name}-${n}.png`, scale: 'css' });
  await shot('0-title');
  await page.fill('#name', name); await page.tap('#enter'); await page.waitForTimeout(800);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...p: [number, number][]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  /** Pushes the stick until done. */
  const walk = async (dx: number, dy: number, done: () => boolean) => {
    const x = width * 0.4, y = height * 0.6;
    await touch('touchStart', [x, y]); await touch('touchMove', [x + dx * 45, y + dy * 45]);
    for (let i = 0; i < 160 && !done(); i++) await page.waitForTimeout(30);
    await touch('touchEnd');
  };
  /** Things on screen must not lie on each other or outside. */
  const tidy = async (when: string) => {
    const r = await page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>('#hotbar .slot, #jump, #stick, #sit, #mini, #talk, #table-panel, #menu, #stations, #voice, #ask, #bag')].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').filter((e) => e.getBoundingClientRect().width > 0).map((e) => ({ n: e.id, r: e.getBoundingClientRect() })), out: string[] = [];
      for (const a of all) { if (a.r.left < 0 || a.r.top < 0 || a.r.right > innerWidth + 0.5 || a.r.bottom > innerHeight + 0.5) out.push(`${a.n} sticks out`); if (/^s-|talk|jump/.test(a.n) && (a.r.width < 40 || a.r.height < 40)) out.push(`${a.n} too small`); }
      all.forEach((a, i) => all.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) out.push(`${a.n} over ${b.n}`); }));
      return out;
    });
    check(!r.length, `${name}, ${when}: nothing overlaps ${r.join(', ')}`);
  };
  return { page, at, shot, walk, touch, tidy };
}
await Promise.all(([['wide', 844, 390], ['small', 667, 331], ['pad', 768, 1024]] as const).map(async ([name, w, h]) => {
  const p = await phone(name, w, h);
  await p.shot('1-walk'); await p.tidy('walking');
  await p.walk(0, 1, () => p.at.y > OY - 0.4); await p.walk(1, 0, () => p.at.x > OX + 16.8);
  const offered = await p.page.waitForSelector('#sit:not([hidden])', { timeout: 4000 }).then(() => true, () => false);
  check(offered, `${name}: a table offers a chair with a button`); await p.shot('2-sit'); await p.tidy('beside a table');
  await p.page.tap('#sit'); await p.page.waitForTimeout(1500); check(!(await p.page.isVisible('#sit')), `${name}: and then the button is gone`);
  const open = () => p.page.isVisible('#table-panel');
  check(!(await open()), `${name}: the table panel starts closed`); await p.shot('3-seated'); await p.tidy('seated');
  await p.page.waitForSelector('#menu:not([hidden])', { timeout: 35_000 }); await p.page.waitForTimeout(500); await p.shot('4-menu'); await p.tidy('ordering');
  await p.page.tap('#menu-list .btn:nth-child(1)'); await p.page.waitForTimeout(300);
  await p.page.tap('#s-table'); await p.page.waitForTimeout(500); check(await open(), `${name}: the button opens it`); await p.shot('5-panel'); await p.tidy('panel open');
  await p.page.tap('#s-table'); await p.page.waitForTimeout(200); check(!(await open()), `${name}: and closes it`);
  const live = () => p.page.evaluate(() => document.querySelector('#talk')!.classList.contains('on')), was = await live();
  await p.page.tap('#talk'); await p.page.waitForTimeout(500); await p.shot('5b-voice'); await p.tidy('choosing who hears me'); await p.page.tap('#v-mic'); await p.page.waitForTimeout(700); check((await live()) !== was, `${name}: the talk button's menu switches the mic`);
  const size = () => p.page.evaluate(() => { const v = (window as any).town?.view(); return v ? -v.dist : JSON.parse(localStorage.getItem('prolet') ?? '{}').closer ?? 0; }), before = await size();
  await p.touch('touchStart', [w / 2 - 40, h / 2], [w / 2 + 40, h / 2]); for (let k = 1; k <= 6; k++) await p.touch('touchMove', [w / 2 - 40 - k * 12, h / 2], [w / 2 + 40 + k * 12, h / 2]); await p.touch('touchEnd'); await p.page.waitForTimeout(200);
  check((await size()) > before, `${name}: two fingers zoom in`);
  await p.page.tap('#mini'); await p.page.waitForTimeout(900); await p.shot('6a-map'); check(await p.page.isVisible('#atlas-map'), `${name}: tapping the map opens the big one`); await p.page.tap('#atlas-people'); await p.page.waitForTimeout(200); await p.shot('6-town'); check(await p.page.isVisible('#online .who'), `${name}: and People lists them`);
  await p.page.tap('#s-chat'); await p.page.waitForTimeout(200); await p.shot('7-chat'); check(await p.page.evaluate(() => { const r = document.querySelector('#chat-form')!.getBoundingClientRect(); return document.activeElement?.id === 'chat-text' && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), `${name}: chat opens and fits`);
  await p.page.fill('#chat-text', 'zdravo'); await p.page.tap('#chat-form .btn:last-child'); await p.page.waitForTimeout(400); check(await p.page.evaluate((n) => document.querySelector('#log')!.textContent!.includes(`<${n}> zdravo`), name), `${name}: a message is sent`);
  await p.page.tap('#s-table'); await p.page.tap('#t-close'); check(!(await open()), `${name}: X closes the panel`); await p.page.waitForTimeout(300);
  await p.page.tap('#s-table'); await p.page.tap('#t-leave'); await p.page.waitForTimeout(800); check(!(await open()), `${name}: leaving closes the panel`);
}));
{
  const { page, shot, touch } = await phone('up', 390, 780), sent: string[] = [], turned = () => page.isVisible('#turn');
  check(await turned(), 'upright: the phone is asked to be turned'); await shot('turn');
  await page.setViewportSize({ width: 780, height: 390 }); await page.waitForTimeout(400); check(!(await turned()), 'on its side: the town again');
  void sent; const x = () => page.evaluate(() => { const r = document.querySelector('#stick')!.getBoundingClientRect(); return r.width ? r.left + r.width / 2 : -1; });
  if ((await x()) > 0) check((await x()) < 390, 'the stick waits on the left');
  await page.tap('#talk'); await page.tap('#thumbs'); await page.tap('#voice-close'); await page.waitForTimeout(300); await shot('swapped');
  check(await page.evaluate(() => document.querySelector('#jump')!.getBoundingClientRect().left < 200), 'swapped thumbs: the buttons are on the left');
  void touch;
}
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
