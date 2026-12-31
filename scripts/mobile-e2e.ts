/**
 * Every place and panel of the game on phones, by touch only: nothing may speak of keys, overlap, stick out or be too small to hit.
 * npx tsx scripts/mobile-e2e.ts <url> [map|3d] [tall|small|wide|low] [scene,scene] (uses the installed Chrome). Shots: snapshots/mobile-*.png
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { MAP } from '../shared/protocol.js';
import { parkedCars } from '../shared/cars.js';
import { OX, OY, STATION } from '../shared/world.js';

mkdirSync('snapshots', { recursive: true });
const [url, view = 'map', only = '', some = ''] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; if (!ok || process.env.ALL) console.log(ok ? 'ok  ' : 'FAIL', what); };
const SIZES = { tall: [390, 664], small: [320, 568], wide: [844, 390], low: [667, 331] } as const;
/** What a phone does not have: „Притисни E“, „со K“, „Q го вклучува“, „(Q)“, „[Y]“. */
const KEYS = /WASD|глушец|глувче|тастатур|стрелките|кликни|\b(?:shift|space|enter|esc)\b|\[[A-Z]\]|\([A-Z]\)|(?:притисни|држи|копчето|со|на)\s+[A-Z](?![\p{L}\d])|(?<![\p{L}\d])[EQKMBHLVRNYF]\s+(?:е|го|ја|ги|за|те|се)(?!\p{L})/iu;
/** Known flaws of the game itself: printed every time, but they do not fail the test. Take a line out when it is repaired. */
const KNOWN: [RegExp, string][] = [];
const noted = new Set<string>();
const cars = parkedCars();

async function phone(name: string, size: keyof typeof SIZES, at: { x: number; y: number; table?: number }) {
  const [width, height] = SIZES[size], ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, permissions: ['microphone'] }), page = await ctx.newPage(), who = `${size} ${name}`;
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => check(false, `${who}: ${e.message}`));
  const me = { map: MAP, x: at.x, y: at.y, dir: 3, table: at.table ?? null, seat: at.table === undefined ? null : 0, drink: null, laptop: false, bank: false, wantMic: false };
  const put = JSON.stringify(JSON.stringify({ at: 0, me })), saved = JSON.stringify(JSON.stringify({ name, view, look: [1, 0, 0, 0, 1, 1, 0, 0], music: false }));
  // All words painted on the picture are kept too
  await page.addInitScript(`window.said = new Set(); { const was = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s, ...r) { said.add(String(s)); return was.call(this, s, ...r); }; }
    if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); localStorage.setItem('prolet', ${saved}); const r = JSON.parse(${put}); r.at = Date.now(); sessionStorage.setItem('prolet-resume', JSON.stringify(r)); }
    addEventListener('DOMContentLoaded', () => new MutationObserver(() => { for (const s of ['#toast', '#log', '#ask', '#stations', '#menu', '#bag', '#voice', '#sit', '#table-panel', '#blocker']) { const e = document.querySelector(s); if (e && !e.hidden) said.add(e.innerText); } }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] }));`);
  await page.goto(url, { waitUntil: 'commit', timeout: 60_000 }); await page.waitForSelector('#hud:not([hidden])', { timeout: 60_000 }); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 90_000 });
  await page.waitForTimeout(1200);
  const shot = (n: string) => page.screenshot({ path: `snapshots/mobile-${view}-${size}-${n}.png`, scale: 'css' });
  /** Nothing lies on something else, sticks out or is too small for a finger, and nothing speaks of keys. */
  const tidy = async (when: string) => {
    const r = await page.evaluate(`(() => {
      const out = [], shown = (e) => { const b = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true }) && b.width > 0; };
      const all = [...document.querySelectorAll('#hotbar .slot, #sit, #jump, #stick.rest, #mini, #purse, #job, #dash, #needs, #s-punch, #talk, #table-panel, #menu, #stations, #voice, #ask, #bag, #photo, #chat-form')].filter(shown).map((e) => ({ n: e.id || e.className, r: e.getBoundingClientRect() }));
      for (const a of all) if (a.r.left < -0.5 || a.r.top < -0.5 || a.r.right > innerWidth + 0.5 || a.r.bottom > innerHeight + 0.5) out.push(a.n + ' sticks out');
      all.forEach((a, i) => all.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) out.push(a.n + ' over ' + b.n); }));
      for (const b of document.querySelectorAll('#hud button, #hud a.btn')) if (shown(b) && getComputedStyle(b).pointerEvents !== 'none' && !b.getAnimations().length) { const q = b.getBoundingClientRect(); if (q.width < 36 || q.height < 36) out.push((b.id || (b.closest('#needs') ? 'need ' + [...b.parentElement.children].indexOf(b) : b.className + ' ' + b.textContent)) + ' only ' + Math.round(q.width) + 'x' + Math.round(q.height)); if (b.scrollWidth > b.clientWidth + 2) out.push((b.id || b.textContent) + ' text is cut'); if (q.left < -0.5 || q.right > innerWidth + 0.5) out.push((b.id || b.textContent) + ' sticks out'); }
      for (const p of document.querySelectorAll('.choices, #table-panel')) if (shown(p)) { if (p.scrollWidth > p.clientWidth + 1) out.push(p.id + ' is wider than its panel'); const x = p.querySelector(':scope > .btn.small'); if (x && x.getBoundingClientRect().bottom > innerHeight) out.push(p.id + ' has no way out in sight'); }
      for (const i of document.querySelectorAll('input[type=range]')) if (shown(i) && i.getBoundingClientRect().width < 90) out.push(i.id + ' is too short to slide');
      for (const i of document.querySelectorAll('input:not([type=range])')) if (shown(i) && parseFloat(getComputedStyle(i).fontSize) < 16) out.push(i.id + ' makes iPhones zoom in');
      if (document.documentElement.scrollWidth > innerWidth) out.push('the page is too wide');
      return out;
    })()`) as string[], fresh = r.filter((s) => { const k = KNOWN.find(([q]) => q.test(s)); if (k) noted.add(k[1]); return !k; });
    check(!fresh.length, `${who}, ${when}: ${fresh.join(', ') || 'tidy'}`);
    const words = (await page.evaluate('[...said]') as string[]).filter((s) => KEYS.test(s)); await page.evaluate('said.clear()');
    check(!words.length, `${who}, ${when}: speaks of keys: ${words.join(' | ').replace(/\s+/g, ' ')}`);
    await shot(`${name}-${when}`);
  };
  const seen = (sel: string) => page.waitForSelector(`${sel}:not([hidden])`, { timeout: 5000 }).then(() => true, () => false);
  /** The button above the thumbs does whatever can be done here. Somebody walking past may come first for a while. */
  const act = async (label: RegExp) => { const ok = await seen('#sit'); if (ok) await page.waitForFunction(`${label}.test(document.querySelector('#sit').textContent)`, null, { timeout: 20_000 }).catch(() => {}); const t = ok ? await page.textContent('#sit') ?? '' : 'no button'; check(label.test(t), `${who}: the button offers ${label}: ${t}`); if (ok) await page.tap('#sit'); return ok; };
  return { page, who, tidy, seen, act, width, height };
}
type Phone = Awaited<ReturnType<typeof phone>>;
/** One scene that breaks must not hide the others. */
const scene = async (size: keyof typeof SIZES, name: string, at: { x: number; y: number; table?: number }, play: (p: Phone) => Promise<unknown>) => { let p: Phone | null = null; try { p = await phone(name, size, at); await play(p); } catch (e) { check(false, `${size} ${name}: ${String((e as Error).message).split('\n')[0]}`); await p?.page.screenshot({ path: `snapshots/mobile-${view}-${size}-${name}-broken.png`, scale: 'css' }).catch(() => {}); } await p?.page.context().close(); };

async function title(size: keyof typeof SIZES) {
  const [width, height] = SIZES[size], page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, permissions: ['microphone'] })).newPage();
  await page.addInitScript(`if (!localStorage.getItem('prolet')) localStorage.setItem('prolet', '{"view":"${view}"}')`);
  await page.goto(url, { waitUntil: 'commit', timeout: 60_000 }); await page.waitForSelector('#enter:not([disabled])', { timeout: 60_000 }); await page.waitForTimeout(500);
  const r = await page.evaluate(`(() => { const out = [], j = document.querySelector('#join'); for (const e of j.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.right > innerWidth + 0.5 || q.left < -0.5) out.push((e.id || e.className) + ' sticks out ' + Math.round(q.left) + '..' + Math.round(q.right)); }
    for (const b of j.querySelectorAll('button')) { const q = b.getBoundingClientRect(); if (q.height && (q.height < 24 || q.width < 36)) out.push((b.getAttribute('aria-label') || b.id) + ' only ' + Math.round(q.width) + 'x' + Math.round(q.height)); if (b.scrollWidth > b.clientWidth + 2) out.push(b.id + ' text is cut'); }
    const e = document.querySelector('#enter').getBoundingClientRect(); if (e.bottom > innerHeight) out.push('the enter button is below the screen by ' + Math.round(e.bottom - innerHeight)); return out; })()`) as string[];
  check(!r.length, `${size}, start page: ${r.join(', ') || 'tidy'}`); check(!KEYS.test(await page.innerText('#join')), `${size}, start page: speaks of keys`);
  await page.screenshot({ path: `snapshots/mobile-${view}-${size}-title.png`, scale: 'css' });
  await page.fill('#name', 'Ana'); await page.tap('#enter'); await page.waitForTimeout(900); await page.screenshot({ path: `snapshots/mobile-${view}-${size}-first.png`, scale: 'css' });
  check(!KEYS.test(await page.innerText('#log')), `${size}, the first words: speak of keys`);
  await page.context().close();
}

async function play(size: keyof typeof SIZES) {
  const n = Object.keys(SIZES).indexOf(size), s = (name: string, x: number, y: number, go: (p: Phone) => Promise<unknown>, table?: number): [string, () => Promise<unknown>] => [name, () => scene(size, name, { x, y, table }, go)];
  const wanted = (name: string) => !some || some.split(',').includes(name), jobs: [string, () => Promise<unknown>][] = [
    ['title', () => title(size)],
    s('walk', OX + 14.5, OY - 8, async (p) => {
      await p.tidy('walking');
      await p.page.tap('#s-phone'); await p.page.waitForTimeout(500); await p.page.tap('#phone .app:has-text("Торба")'); await p.page.waitForTimeout(300); await p.tidy('bag'); await p.page.tap('[data-item=jacket]'); await p.page.waitForTimeout(500); await p.tidy('bag used');
      await p.page.tap('#bag-close'); check(!(await p.page.isVisible('#bag')), `${p.who}: the bag closes`);
      await p.page.tap('#s-phone'); await p.page.waitForTimeout(500); await p.page.tap('#phone .app:has-text("Радио")'); await p.page.tap('#phone [role=switch]'); await p.page.tap('#phone [role=switch]'); await p.page.tap('#phone .home'); await p.page.tap('#phone .home'); await p.page.waitForTimeout(500);
      await p.page.tap('#talk'); check(await p.seen('#talk.on'), `${p.who}: the microphone goes on`); await p.tidy('microphone on'); await p.page.tap('#talk'); await p.page.waitForTimeout(300); check(!(await p.page.isVisible('#talk.on')), `${p.who}: and off again`);
      await p.page.tap('#s-chat'); await p.page.waitForTimeout(300); await p.tidy('chat'); await p.page.fill('#chat-text', 'zdravo'); await p.page.tap('#chat-form .btn'); await p.page.waitForTimeout(400);
      await p.page.tap('#mini'); await p.page.waitForTimeout(900); await p.tidy('map'); await p.page.tap('#atlas-people'); await p.page.waitForTimeout(300); await p.tidy('people');
    }),
    s('table', OX, OY, async (p) => {
      await p.tidy('seated'); await p.page.tap('#s-table'); await p.page.waitForTimeout(400); await p.tidy('panel');
      await p.page.tap('#t-laptop'); await p.page.waitForTimeout(600); await p.tidy('laptop'); /* its own window covers the panel */ if (await p.page.isVisible('.btn.x[aria-label=Затвори]')) { await p.page.tap('.btn.x[aria-label=Затвори]'); await p.page.waitForTimeout(400); } if (!(await p.page.isVisible('#table-panel'))) { await p.page.tap('#s-table'); await p.page.waitForTimeout(400); } await p.page.tap('#t-order'); await p.page.waitForTimeout(400); if (await p.page.isVisible('#table-panel')) await p.page.tap('#t-close');
      if (await p.page.waitForSelector('#menu:not([hidden])', { timeout: 30_000 }).then(() => true, () => false)) { await p.page.waitForTimeout(400); await p.tidy('menu'); await p.page.tap('#menu-list .btn'); } else check(false, `${p.who}: Andrej never came`);
      await p.page.tap('#s-table'); await p.page.tap('#t-leave'); await p.page.waitForTimeout(900); check(!(await p.page.isVisible('#table-panel')), `${p.who}: got up`);
    }, 1 + n),
    s('bar', OX + 7.9, OY + 5, async (p) => {
      await p.tidy('at the bar'); if (!(await p.act(/шанкер/i))) return; await p.page.waitForTimeout(300); await p.tidy('bartender');
      await p.page.tap('#ask-list .btn:has-text("За понеси")'); await p.page.waitForTimeout(300); await p.tidy('to go'); await p.page.tap('#ask-close'); await p.act(/шанкер/i); await p.page.tap('#ask-list .btn:has-text("Радио")'); await p.page.waitForTimeout(300); await p.tidy('stations'); await p.page.tap('#stations-close');
    }),
    s('market', OX + 6.5, OY - 81.2, async (p) => { await p.tidy('at the stall'); if (!(await p.act(/^Купи/))) return; await p.page.waitForTimeout(300); await p.page.tap('#ask-list .btn'); await p.page.waitForTimeout(400); await p.tidy('shopping'); await p.page.tap('#ask-close'); }),
    s('kiosk', STATION.x, STATION.y + 1, async (p) => { await p.tidy('at the kiosk'); if (!(await p.act(/кафе/i))) return; await p.page.waitForTimeout(300); await p.tidy('kiosk menu'); await p.page.tap('#menu-list .none'); }),
    s('car', cars[n].x + 1.7, cars[n].y, async (p) => {
      await p.tidy('beside a car'); if (!(await p.act(/^(Вози|Влези)/))) return; await p.page.waitForTimeout(900); await p.tidy('driving'); await p.page.waitForTimeout(3600); await p.tidy('still driving');
      const cdp = await p.page.context().newCDPSession(p.page), [x, y] = [p.width * 0.25, p.height * 0.55], thumb = (type: 'touchStart' | 'touchMove' | 'touchEnd', dy = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }] });
      let rolled = false; for (const dy of [-48, 48]) { await thumb('touchStart'); await thumb('touchMove', dy); for (let i = 0; i < 12 && !rolled; i++) { await p.page.waitForTimeout(100); rolled = !(await p.page.isVisible('#sit')) || /скокни надвор/i.test(await p.page.textContent('#sit') ?? ''); } await thumb('touchEnd'); if (rolled) break; }
      check(rolled, `${p.who}: the thumb drives, and out of a moving car one can only jump`);
      await p.page.waitForFunction(`document.querySelector('#sit').textContent === 'Излези'`, null, { timeout: 8000 }).catch(() => {}); await p.page.waitForTimeout(500); if (await p.act(/^Излези$/)) { await p.page.waitForTimeout(900); check(await p.page.textContent('#sit') !== 'Излези', `${p.who}: got out`); }
    }),
  ];
  // A few at a time: more would only wait for each other
  const rest = jobs.filter(([name]) => wanted(name)); await Promise.all([0, 1, 2].map(async () => { for (let j = rest.shift(); j; j = rest.shift()) await j[1](); }));
}
// Two of the same size never meet: they would stand on each other's spot
for (const size of (only ? [only] : ['wide', 'low'] /* upright the game asks to turn the phone */) as (keyof typeof SIZES)[]) await play(size);
for (const s of noted) console.log('NOTE known:', s);
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
