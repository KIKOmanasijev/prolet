/** Two browsers against each other: a pass to the other one, a shot across the pitch, and both see the same goal: npx tsx scripts/football-two-e2e.ts <url> [3d|map] */
import { chromium, type Page } from 'playwright-core';
import WebSocket from 'ws';
import { MID, type Seen } from '../shared/football.js';
import { MAP } from '../shared/protocol.js';
const [url, view = 'map'] = process.argv.slice(2); let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
const open = async (name: string, x: number, dir: number) => {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 900, height: 600 } })).newPage(); page.setDefaultTimeout(20_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: '${name}', view: '${view}', music: false, picked: true })); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: '${name}', look: [1, 0, 0, 0, 1, 1, 0, 0], map: ${MAP}, x: ${x}, y: ${MID.y}, dir: ${dir}, table: null, seat: null, car: null } }));`);
  await page.goto(url); await page.waitForSelector('#football:not([hidden])', { timeout: 60_000 }); return page;
};
const s = new WebSocket(url.replace('http', 'ws') + '/api/ws', { origin: url }), touches: { by: string; b: number[] }[] = [], names = new Map<string, string>(); let g: Seen | null = null;
s.on('message', (raw, binary) => { if (binary) return; const m = JSON.parse(String(raw)); if (m.t === 'player') names.set(m.p.id, m.p.name); if (m.t === 'football') g = m.g; if (m.t === 'ball' && m.by) touches.push({ by: names.get(m.by) ?? '', b: m.b }); });
await new Promise((ok) => s.on('open', ok)); s.send(JSON.stringify({ t: 'hello', map: MAP, v: 9, key: 'Cane'.padEnd(20, 'x'), purse: 'purse-Cane'.padEnd(24, 'x'), name: 'Cane', look: [0, 1, 2, 0, 2, 0, 0, 0] })); const stay = setInterval(() => s.send(JSON.stringify({ t: 'move', x: MID.x, y: MID.y + 8, d: 3, m: false })), 1000);
const [a, b] = await Promise.all([open('Ana', MID.x - 3, 2), open('Bojan', MID.x + 7, 1)]), until = async (what: string, ok: () => boolean, ms = 6000) => { const end = Date.now() + ms; while (!ok() && Date.now() < end) await b.waitForTimeout(40); check(ok(), what); }, now = () => g!;
const hold = async (p: Page, keys: string[], ms: number) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys) await p.keyboard.up(k); };
await a.waitForTimeout(1200); await a.keyboard.press('Digit1'); await b.keyboard.press('Digit2'); await until('one in either team', () => !!now()?.teams[0].length && !!now()?.teams[1].length); await b.waitForSelector('#football [data-do="start"]'); await b.keyboard.press('KeyU'); await until('the match begins', () => now().phase === 'play' && !now().alone, 6000);
await hold(a, ['KeyD'], 1100); await until('Ana has the ball', () => touches.at(-1)?.by === 'Ana', 1500); await a.keyboard.press('KeyE', { delay: 30 }); await until('her pass arrives, and Bojan stops it', () => touches.at(-1)?.by === 'Bojan', 3000); console.log('   ', JSON.stringify(touches.map((t) => [t.by[0], ...t.b])));
await hold(a, ['Shift', 'KeyW'], 700); await b.keyboard.down('KeyE'); await hold(b, ['KeyA'], 700); await b.keyboard.up('KeyE'); await until('his shot goes across the pitch into her goal', () => now().score[1] === 1, 5000);
await a.waitForTimeout(400); const read = (p: Page) => p.evaluate(() => [...document.querySelectorAll('#football .score b')].map((e) => e.textContent).join(':') + ' ' + document.querySelector('#football small')!.textContent), [one, two] = await Promise.all([read(a), read(b)]); check(one === two && /^0:1 Гол на Bojan/.test(one), `both pages say the same: ${one}`);
await Promise.all([a.screenshot({ path: `snapshots/football-two-a.png` }), b.screenshot({ path: `snapshots/football-two-b.png` })]); await until('and it goes on from the middle', () => now().phase === 'play', 4000); await a.close(); await until('whoever is left alone after a moment wins nothing yet, but the match ends', () => now().phase !== 'play', 12_000);
clearInterval(stay); s.close(); console.log(bad ? `PROBLEMS: ${bad}` : 'PASS', touches.map((t) => t.by[0]).join('')); await browser.close(); process.exit(bad ? 1 : 0);
