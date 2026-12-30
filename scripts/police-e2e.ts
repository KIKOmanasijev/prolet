/** Two people in the real page: one drives the patrol car, the other one speeds and ends up in the cell. It is the town itself, like jobs-e2e.ts; pictures land in snapshots/police-*.png: TOWN=3401 npx tsx scripts/police-e2e.ts <url> [3d|map] [phone] */
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { createApp } from '../server/app.js';
import { parkedCars, PATROL } from '../shared/cars.js';
import { inJail } from '../shared/station.js';
import { MAP } from '../shared/protocol.js';

const [, , url = 'http://localhost:5173', view = '3d', phone = ''] = process.argv, secret = (n: string) => `purse-of-${n}`.padEnd(24, 'x'), file = join(mkdtempSync(join(tmpdir(), 'purses-')), 'purses.json');
writeFileSync(file, JSON.stringify({ [createHash('sha256').update(secret('Officer')).digest('base64url').slice(0, 22)]: { coins: 500, xp: 410, drinks: [], seen: 1 } }));
const app = createApp({ purses: file }); await new Promise<void>((ok) => app.server.listen(Number(process.env.TOWN ?? 3101), ok));
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
let bad = 0; const check = (ok: boolean, what: string) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const near = parkedCars().filter((c) => c.id !== PATROL.id).sort((a, b) => Math.hypot(a.x - PATROL.x, a.y - PATROL.y) - Math.hypot(b.x - PATROL.x, b.y - PATROL.y))[0];
async function visitor(name: string, car: { id: number; x: number; y: number; a: number }, map: boolean, small = false) {
  const me = { map: MAP, x: car.x + Math.cos(car.a) * 1.6, y: car.y + Math.sin(car.a) * 1.6, dir: 3, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false };
  const page = await (await browser.newContext(small ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1000, height: 640 } })).newPage(), got: any[] = []; page.setDefaultTimeout(40_000);
  page.on('pageerror', (e) => { bad++; console.log('ERROR', name, e.message); });
  page.on('websocket', (w) => w.on('framereceived', (f) => { try { got.push(JSON.parse(String(f.payload))); } catch { /* sound */ } }));
  await page.routeWebSocket(/./, (ws) => { const server = ws.connectToServer(); sockets.set(name, server); ws.onMessage((m) => { const t = String(m); if (hush.has(name) && /"t":"(drive|move)"/.test(t)) return; server.send(m); }); });
  await page.addInitScript(`localStorage.setItem('prolet-purse', '${secret(name)}'); localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, ...(map && { view: 'map' }), look: [1, 0, 0, 1, 1, 0, 0, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await page.goto(url); for (let i = 0; i < 100 && !got.some((m) => m.t === 'welcome'); i++) await page.waitForTimeout(300);
  const last = (t: string) => got.filter((m) => m.t === t).at(-1), id = () => last('welcome').id, mine = () => got.filter((m) => m.t === 'player' && m.p.id === id()).at(-1)?.p;
  return { page, got, last, mine, send: (m: object) => sockets.get(name)!.send(JSON.stringify(m)) };
}
const sockets = new Map<string, { send(m: string): void }>(), hush = new Set<string>();
const until = async (p: Page, ok: () => boolean, ms = 8000) => { for (let i = 0; i < ms / 100 && !ok(); i++) await p.waitForTimeout(100); return ok(); };

const cop = await visitor('Officer', PATROL, view === 'map', !!phone), fast = await visitor('Speedy', near, true); await cop.page.waitForTimeout(view === 'map' || phone ? 3000 : 9000);
cop.send({ t: 'board', c: PATROL.id }); fast.send({ t: 'board', c: near.id });
check(await until(cop.page, () => cop.last('job')?.job?.k === 'police'), 'getting into the patrol car starts the shift'); check(await cop.page.isVisible('#s-siren'), 'there is a button for the siren');
await cop.page.waitForTimeout(700); await cop.page.screenshot({ path: `snapshots/police${phone && '-phone'}-1-call.png` });
if (phone) await cop.page.tap('#s-siren'); else await cop.page.keyboard.press('KeyF');
check(await until(cop.page, () => !!cop.mine()?.siren), phone ? 'the button turns the siren on' : 'F turns the siren on');
for (let i = 0; i < 3; i++) { await cop.page.waitForTimeout(110); await cop.page.screenshot({ path: `snapshots/police${phone && '-phone'}-2-siren${i}.png` }); }
hush.add('Speedy'); hush.add('Officer');
for (let i = 0; i < 32 && !cop.last('job')?.job?.text.includes('speeding'); i++) { fast.send({ t: 'drive', c: near.id, x: near.x, y: near.y, a: near.a, v: 13 }); await fast.page.waitForTimeout(150); }
check(/Speedy is speeding|Stay close to Speedy/.test(cop.last('job').job.text), `the patrol car is told: ${cop.last('job').job.text}`);
check(await until(cop.page, () => cop.last('job')?.job?.text.startsWith('Take Speedy') || inJail(fast.mine()?.x, fast.mine()?.y)), 'staying close catches them'); check(await until(fast.page, () => fast.mine()?.car === PATROL.id), 'they sit in the patrol car'); await cop.page.screenshot({ path: `snapshots/police${phone && '-phone'}-3-arrest.png` });
await cop.page.waitForTimeout(3200); cop.send({ t: 'drive', c: PATROL.id, x: PATROL.x, y: PATROL.y, a: PATROL.a, v: 0 });
check(await until(fast.page, () => fast.last('jail')?.left > 0), 'at the station they go into the cell'); hush.delete('Speedy'); await fast.page.waitForTimeout(700);
await fast.page.keyboard.down('KeyW'); await fast.page.waitForTimeout(1500); await fast.page.keyboard.up('KeyW'); await fast.page.keyboard.down('KeyD'); await fast.page.waitForTimeout(1500); await fast.page.keyboard.up('KeyD');
const moves = fast.got.filter((m) => m.t === 'player' && m.p.id === fast.last('welcome').id).at(-1).p; check(inJail(moves.x, moves.y), 'walking does not get them out'); await fast.page.screenshot({ path: `snapshots/police${phone && '-phone'}-4-cell.png` });
check(cop.last('purse').got?.what === 'Speedy is behind bars', `the officer is paid: ${JSON.stringify(cop.last('purse').got)}`);
check(await until(fast.page, () => fast.last('jail')?.left === 0, 32_000), 'after half a minute they are free');
console.log(bad ? `PROBLEMS: ${bad}` : 'all good'); await browser.close(); process.exit(bad ? 1 : 0);
