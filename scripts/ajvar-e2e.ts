/** Two people buy what it takes on the green market, make ајвар together and sell the jars, in Chrome: npx tsx scripts/ajvar-e2e.ts <url> [3d|map] [phone]. */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { mayStand, spotFor } from '../shared/ajvar.js';
import { BUYER, from, MARKET_GATE, MARKET_STALLS } from '../shared/market.js';
import { MAP } from '../shared/protocol.js';
import { buildWorld, OX, OY } from '../shared/world.js';
const [url, view = '3d', size = ''] = process.argv.slice(2), phone = size === 'phone'; mkdirSync('snapshots', { recursive: true });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
const make = () => browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 740, height: 360 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1 });
const contexts = [await make(), await make()]; type Page = Awaited<ReturnType<typeof enter>>;
async function enter(who: number, x: number, y: number, dir = 3) {
  const page = await contexts[who].newPage(), name = ['Ana', 'Bojan'][who]; page.setDefaultTimeout(30_000); page.on('pageerror', (e) => check(false, e.message)); page.on('console', (m) => { if (m.type() === 'error' && /shader|3D|WebGL/i.test(m.text())) check(false, m.text()); });
  await page.addInitScript(`if (!localStorage.getItem('prolet')) localStorage.setItem('prolet', JSON.stringify({ name: '${name}', view: '${view}', music: false, picked: true, bag: { coins: 1000, items: {} } })); if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: '${name}', look: [1, ${who}, ${who}, ${who * 2}, 1, 1, 0], map: ${MAP}, x: ${x}, y: ${y}, dir: ${dir} } })); }`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 90_000 }); await page.waitForTimeout(2500); return page;
}
const shot = (p: Page, n: string) => p.screenshot({ path: `snapshots/ajvar-${view}${phone ? '-phone' : ''}-${n}.png` }), act = (p: Page) => (phone ? p.tap('#sit') : p.keyboard.press('KeyE')), before = (v: number): [number, number] => { const [x, y] = from(MARKET_STALLS.find((s) => s.v === v)!, 0, 1.15); return [x + OX, y + OY]; };
const pick = async (p: Page, text: string) => { const b = p.locator('#ask-list button', { hasText: text }).first(); if (phone) await b.tap(); else await b.click(); await p.waitForTimeout(500); };
/** Plays as somebody does: takes what is ready, peels, holds on while stirring and lets go when tired. */
const plays = (p: Page) => p.evaluate(`(() => { let down = false; const box = document.querySelector('#ajvar'), b = document.querySelector('#ajvar .act'), w = document.querySelector('#ajvar .wood'), ev = (e, t) => e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true })); window.plays = setInterval(() => { if (box.hidden) return; if (box.dataset.stage !== '2') { ev(b, 'pointerdown'); ev(b, 'pointerup'); return; } if (b.disabled) { if (down) { down = false; ev(b, 'pointerup'); } if (!w.disabled) ev(w, 'pointerdown'); return; } if (!down) { down = true; ev(b, 'pointerdown'); } }, 260); })()`);

const world = buildWorld(), LAWN = (() => { for (let r = 3; r < 60; r += 1) for (let a = 0; a < 24; a++) { const p = { x: MARKET_GATE.x - 26 + Math.cos(a * 0.262) * r, y: MARKET_GATE.y - 26 + Math.sin(a * 0.262) * r }; if (mayStand(world, p.x, p.y) && spotFor(world, p, Math.PI, [])) return p; } throw new Error('no room'); })();
let a = await enter(0, MARKET_GATE.x - 3.5, MARKET_GATE.y - 2.3, 2); await shot(a, '1-gate'); await a.close();
a = await enter(0, ...before(5)); await shot(a, '2-stall'); await act(a); await a.waitForSelector('#ask:not([hidden])'); await shot(a, '3-shop'); await pick(a, 'Сè за ајвар'); await a.waitForTimeout(600); check(/Имаш сè за ајвар/.test((await a.textContent('body'))!), 'bought everything at once'); await a.close();
a = await enter(0, LAWN.x, LAWN.y); await shot(a, '4-lawn'); await act(a); await a.waitForSelector('#ajvar:not([hidden])'); check(true, 'the stove stands'); await a.waitForTimeout(5200); await shot(a, '5-roast');
const b = await enter(1, LAWN.x + 0.9, LAWN.y + 0.3); await shot(b, '6-beside'); await act(b); await b.waitForSelector('#ajvar:not([hidden])'); check(/Ana/.test((await b.textContent('#ajvar .who'))!), 'both are at it'); await plays(a); await plays(b);
await a.waitForSelector('#ajvar[data-stage="1"]', { timeout: 90_000 }); await a.waitForTimeout(900); await shot(a, '7-peel'); await a.waitForSelector('#ajvar[data-stage="2"]', { timeout: 90_000 }); await a.waitForTimeout(3000); await shot(a, '8-stir'); await shot(b, '9-stir');
const ms = await a.evaluate('new Promise((r) => { const l = []; let t = performance.now(); const f = (n) => { l.push(n - t); t = n; if (l.length < 90) requestAnimationFrame(f); else r(l.sort((a, b) => a - b)[45]); }; requestAnimationFrame(f); })') as number; check(ms < 40, `a picture takes ${ms.toFixed(1)} ms`);
await a.waitForSelector('#ajvar .made strong', { timeout: 120_000 }); await a.waitForTimeout(400); await shot(a, '10-made'); const mine = await a.textContent('#ajvar .made strong'), his = await b.textContent('#ajvar .made strong'); check(/^(8|9|10) тегли/.test(mine!) && /^(1|3) тег/.test(his!), `jars: ${mine}; ${his}`); await a.close(); await b.close();
a = await enter(0, ...before(BUYER)); await act(a); await a.waitForSelector('#ask:not([hidden])'); await shot(a, '11-sell'); const coins = () => a.evaluate(`Number((document.querySelector('#ask-text').textContent.match(/\\d+/) ?? [0])[0])`) as Promise<number>, had = await coins(); await pick(a, 'Продај тегла'); await a.waitForTimeout(500); await act(a).catch(() => {}); await a.waitForTimeout(300); if (await a.locator('#ask[hidden]').count()) await act(a); await a.waitForTimeout(400); check((await coins()) === had + 120, `sold: ${had} and then ${await coins()} den`); await a.close();
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
