/** Small football in Chrome, against a painted keeper and with somebody who watches: npx tsx scripts/football-e2e.ts <url> [3d|map] [phone] */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import WebSocket from 'ws';
import { FIELD, MID, SPOT, type Seen } from '../shared/football.js';
import { MAP } from '../shared/protocol.js';
const [url, view = '3d', size = ''] = process.argv.slice(2), phone = size === 'phone'; mkdirSync('snapshots', { recursive: true });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
const page = await (await browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 780, height: 360 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone })).newPage(); page.setDefaultTimeout(20_000); page.on('pageerror', (e) => check(false, e.message));
const x = FIELD.x1 - SPOT - 3, y = MID.y;
await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: 'Ana', view: '${view}', music: false, picked: true })); if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: 'Ana', look: [1, 0, 0, 0, 1, 1, 0, 0], map: ${MAP}, x: ${x}, y: ${y}, dir: 2, table: null, seat: null, car: null } })); }`);
await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 });
const s = new WebSocket(url.replace('http', 'ws') + '/api/ws', { origin: url }), say = (m: object) => s.send(JSON.stringify(m)); let g: Seen | null = null, touches: number[][] = [], mine = '';
s.on('message', (raw, binary) => { if (binary) return; const m = JSON.parse(String(raw)); if (m.t === 'welcome') mine = m.id; if (m.t === 'football') g = m.g; if (m.t === 'ball' && m.by && m.by !== mine) touches.push(m.b); });
await new Promise((ok) => s.on('open', ok)); say({ t: 'hello', map: MAP, v: 9, key: 'Bojan'.padEnd(20, 'x'), purse: 'purse-Bojan'.padEnd(24, 'x'), name: 'Bojan', look: [0, 1, 2, 0, 2, 0, 0, 0] }); const stay = setInterval(() => say({ t: 'move', x: MID.x + 4, y: MID.y + 5, d: 3, m: false }), 1000); say({ t: 'move', x: MID.x + 4, y: MID.y + 5, d: 3, m: false });
const shot = (n: string) => page.screenshot({ path: `snapshots/football-${view}${phone ? '-phone' : ''}-${n}.png` }), press = (sel: string, k: string) => (phone ? page.tap(sel) : page.keyboard.press(k)), now = () => g!, until = async (what: string, ok: () => boolean, ms = 9000) => { const end = Date.now() + ms; while (!ok() && Date.now() < end) await page.waitForTimeout(50); check(ok(), what); };
await page.waitForSelector('#football:not([hidden])'); await page.waitForTimeout(1500); await shot('1'); await press('#football [data-do="1"]', 'Digit1'); await page.waitForSelector('#football .t1.on'); await until('in the red team, seen by others', () => now()?.teams[0][0] === 'Ana');
await press('#football [data-do="start"]', 'KeyU'); await until('it counts down', () => now().phase === 'count'); await page.waitForTimeout(700); await shot('2'); await until('and begins', () => now().phase === 'play', 5000);
// Run into the ball and along with it, then a shot
const ahead = 'KeyD', walk = async (ms: number) => { await page.keyboard.down('Shift'); await page.keyboard.down(ahead); await page.waitForTimeout(ms); await page.keyboard.up(ahead); await page.keyboard.up('Shift'); };
await walk(650); await until('the ball runs along at the feet', () => touches.length > 0, 1500); await shot('3'); const n = touches.length; console.log('   touches', n, JSON.stringify(touches.slice(0, 4)));
if (phone) { const k = page.locator('#kick'); await k.dispatchEvent('pointerdown', { pointerId: 9 }); await page.waitForTimeout(450); await shot('4'); await k.dispatchEvent('pointerup', { pointerId: 9 }); } else { await page.keyboard.down('KeyE'); await page.waitForTimeout(450); await shot('4'); await page.keyboard.up('KeyE'); }
await until('a shot leaves the foot, fast and off the ground', () => touches.slice(n).some((b) => Math.hypot(b[3], b[4]) > 13 && b[5] > 2), 1500); await page.waitForTimeout(350); await shot('5');
for (let i = 0; i < 9 && !now().score[0]; i++) { await walk(400); await page.keyboard.press('KeyE', { delay: 250 }); await page.waitForTimeout(500); } console.log('   goals', now().score[0]);
const over = await page.evaluate(`(() => { const out = []; for (const id of ['#football', '#kick']) { const n = document.querySelector(id).getBoundingClientRect(); for (const e of document.querySelectorAll('#needs, #job, #place, #talk, #jump, #health, #mini, .slot')) { if (!e.offsetWidth || getComputedStyle(e).opacity === '0' || e.closest('[hidden]')) continue; const r = e.getBoundingClientRect(); if (r.left < n.right && r.right > n.left && r.top < n.bottom && r.bottom > n.top) out.push(id + ' over #' + e.id); } } return out.join(', '); })()`); check(!over, `nothing lies on top of something else ${over}`);
await shot('6'); clearInterval(stay); s.close(); console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
