/** Driving, riding along, coffee to go, the leash and the music volume, in two browsers: npx tsx scripts/drive-e2e.ts <url> (uses the installed Chrome).
 * Wants a freshly started town: cars stay where the last driver left them. */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { parkedCars } from '../shared/cars.js';
import { buildWorld, OX, OY } from '../shared/world.js';
import { Regulars } from '../src/bots.js';
import { Dog, ROUND } from '../src/dog.js';
import { follow, hold, inside, toBar } from './way.js';

mkdirSync('snapshots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function visitor(name: string, start = '') {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 1280, height: 800 } })).newPage();
  page.setDefaultTimeout(12_000);
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`Math.random = () => 0.5; ${start}`);
  const at = follow(page), sent: any[] = [], got: any[] = [];
  page.on('websocket', (ws) => {
    ws.on('framesent', (f) => { try { sent.push(JSON.parse(String(f.payload))); } catch { /* sound */ } });
    ws.on('framereceived', (f) => { try { got.push(JSON.parse(String(f.payload))); } catch { /* sound */ } });
  });
  await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])');
  await page.fill('#name', name); await page.click('#enter'); await page.waitForTimeout(800);
  return { page, at, sent, got, shot: (n: string) => page.screenshot({ path: `snapshots/drive-${n}.png` }) };
}
/** Long ways at a run. */
async function run(v: V, key: string, done: () => boolean) { await v.page.keyboard.down('ShiftLeft'); try { await hold(v.page, key, done); } catch (e) { throw new Error(`${(e as Error).message} at ${v.at.x.toFixed(1)}, ${v.at.y.toFixed(1)}`); } finally { await v.page.keyboard.up('ShiftLeft'); } }
type V = Awaited<ReturnType<typeof visitor>>;
const self = (v: V) => { const id = v.got.find((m) => m.t === 'welcome').id; return v.got.filter((m) => m.t === 'player' && m.p.id === id).at(-1)?.p; };
const c0 = parkedCars()[0], cx = c0.x - OX, cy = c0.y - OY;

async function toCar(v: V) { await hold(v.page, 'KeyS', () => v.at.y > -6.2); /* below the lamps */ await run(v, 'KeyA', () => v.at.x < cx + 2); await run(v, 'KeyS', () => v.at.y > cy - 2.5); await v.page.waitForTimeout(300); }
async function driving() {
  const [ana, bojan] = await Promise.all([visitor('Ana'), visitor('Bojan')]);
  await toCar(ana); await ana.shot('1-beside'); await ana.page.keyboard.press('KeyE'); await ana.page.waitForTimeout(500);
  check(self(ana)?.carSeat === 0, 'Ana sits behind the wheel');
  await toCar(bojan); await bojan.page.keyboard.press('KeyE'); await bojan.page.waitForTimeout(500);
  check(self(bojan)?.carSeat === 1, 'Bojan is a passenger');
  const drives = (v: V) => v.sent.filter((m) => m.t === 'drive');
  const press = async (v: V, keys: string[], ms: number) => { for (const k of keys) await v.page.keyboard.down(k); await v.page.waitForTimeout(ms); for (const k of keys) await v.page.keyboard.up(k); await v.page.waitForTimeout(200); };
  await press(bojan, ['KeyS'], 500); check(drives(bojan).length === 0, 'the passenger cannot drive');
  await press(ana, ['KeyS'], 1500); const back = drives(ana).at(-1);
  check(!!back && Math.hypot(back.x - c0.x, back.y - c0.y) > 1.5 && drives(ana).some((d) => d.v < -1), 'S reverses the car');
  await press(ana, ['Space'], 500);
  await ana.shot('2-reversed'); await bojan.shot('3-passenger');
  await press(ana, ['KeyW', 'KeyA'], 900); check(drives(ana).some((d) => d.v > 1) && drives(ana).at(-1).a !== back.a, 'W goes forward and A steers');
  await press(ana, ['Space'], 900); check(Math.abs(drives(ana).at(-1).v) < 0.1, 'Space stops it');
  await bojan.page.waitForTimeout(500); const seen = bojan.got.filter((m) => m.t === 'cars').at(-1)?.c.find((s: number[]) => s[0] === 0), last = drives(ana).at(-1);
  check(!!seen && Math.hypot(seen[1] - last.x, seen[2] - last.y) < 0.3, 'Bojan sees the car where Ana left it');
  await ana.shot('4-steered');
  await bojan.page.keyboard.press('KeyE'); await ana.page.keyboard.press('KeyE'); await ana.page.waitForTimeout(500);
  check(self(ana)?.car == null && self(bojan)?.car == null, 'E gets both of them out'); await ana.shot('5-out');
}
async function coffee() {
  const cof = await visitor('Vesna');
  await hold(cof.page, 'KeyS', () => cof.at.y > -5.4); await run(cof, 'KeyA', () => cof.at.x < -7); await hold(cof.page, 'KeyA', () => cof.at.x < -10.3); await hold(cof.page, 'KeyW', () => cof.at.y < -12); await hold(cof.page, 'KeyD', () => cof.at.x > -9.72); /* between the sunshades and the park */ await run(cof, 'KeyW', () => cof.at.y < -34); await hold(cof.page, 'KeyA', () => cof.at.x < -11.2); await hold(cof.page, 'KeyW', () => cof.at.y < -37.3); await hold(cof.page, 'KeyA', () => cof.at.x < -16.3);
  await cof.page.keyboard.press('KeyE'); await cof.page.waitForTimeout(400); await cof.shot('6-kiosk');
  await cof.page.keyboard.press('Digit1'); await cof.page.waitForTimeout(500);
  check(typeof self(cof)?.drink === 'number' && self(cof).table === null, 'Vesna walks off with a coffee'); await cof.shot('7-coffee');
}
async function music() {
  const mus = await visitor('Goran');
  await toBar(mus.page, mus.at); await mus.page.waitForTimeout(300); await mus.shot('8-inside'); await mus.page.keyboard.press('KeyE'); await mus.page.waitForSelector('#ask:not([hidden])'); await mus.page.keyboard.press('Digit4'); await mus.page.waitForSelector('#stations', { state: 'visible' });
  check((await mus.page.inputValue('#volume')) === '10', 'music starts at 10%');
  await mus.page.fill('#volume', '35'); await mus.shot('9-volume');
  check(await mus.page.evaluate(() => Object.values(localStorage).some((v) => /"volume":0\.35/.test(v))), 'the volume is remembered');
}
/** From which moment on does Serdzho linger at this spot in the hall some 12 to 22 seconds later? He goes by the clock and by where he was when the page opened. */
function dogComes(x: number, y: number) {
  const world = buildWorld(), from = Math.floor(Date.now() / ROUND) * ROUND;
  for (let k = 0; k < 1200; k++) {
    const t0 = from + k * 4000, dog = new Dog(world, t0), regulars = new Regulars(world, t0);
    for (let t = 0, close = 0; t < 26_000; t += 50) {
      regulars.update(0.05, t, t0 + t, new Set());
      dog.update(0.05, t, t0 + t, regulars.list.filter((q) => q.table !== null && q.body.down >= 1).map((q) => ({ id: q.id, table: q.table!, x: q.body.x, y: q.body.y })));
      close = t > 12_000 && Math.hypot(dog.x - OX - x, dog.y - OY - y) < 1.4 ? close + 50 : 0;
      if (close > 6000) return t0;
    }
  }
  throw new Error('he never comes here');
}
async function leash() {
  const when = dogComes(11, 8);
  const v = await visitor('Dana', `const real = Date.now, shift = ${when} - real(); Date.now = () => real() + shift;`);
  await inside(v.page, v.at); await hold(v.page, 'KeyS', () => v.at.y > 3.6); await hold(v.page, 'KeyA', () => v.at.x < 10.8); await hold(v.page, 'KeyS', () => v.at.y > 7.8);
  await v.page.hover('#s-table'); // the slot says what E does right now
  for (let i = 0; i < 250 && !(await v.page.textContent('#slot-name'))!.includes('Serdzho'); i++) { await v.page.waitForTimeout(80); await v.page.dispatchEvent('#s-table', 'pointerenter'); }
  await v.page.keyboard.press('KeyE'); await v.page.waitForTimeout(500);
  check(self(v)?.leash === true, 'Dana has Serdzho on the leash');
  await hold(v.page, 'KeyW', () => v.at.y < 1.2, v.at); await hold(v.page, 'KeyD', () => v.at.x > 11.4, v.at); await hold(v.page, 'KeyW', () => v.at.y < -5.5, v.at); await v.page.waitForTimeout(500); await v.shot('10-leash');
  await v.page.keyboard.press('KeyE'); await v.page.waitForTimeout(500); check(!self(v)?.leash, 'and lets him go');
  check(/^v\d+\.\d+\.\d+/.test(await v.page.textContent('#version') ?? ''), 'the version is in the corner');
}
// They do not need each other, so they go at the same time
await Promise.all([driving, coffee, music, leash].filter((p) => !process.argv[3] || p.name === process.argv[3]).map((part) => part().catch((e) => check(false, `${part.name}: ${e.message}`))));
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
