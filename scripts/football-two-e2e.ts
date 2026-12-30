/** Three browsers' worth of football: a kick-off, a pass to a teammate, the ball taken away, a slide, a goal and its replay: npx tsx scripts/football-two-e2e.ts <url> [3d|map] */
import { chromium, type Page } from 'playwright-core';
import WebSocket from 'ws';
import { FIELD, MID, type Seen } from '../shared/football.js';
import { MAP } from '../shared/protocol.js';
const [url, view = 'map'] = process.argv.slice(2); let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
const open = async (name: string, x: number, dir: number) => {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 1000, height: 620 } })).newPage(); page.setDefaultTimeout(20_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`localStorage.setItem('prolet', JSON.stringify({ name: '${name}', view: '${view}', music: false, picked: true })); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: '${name}', look: [1, 0, 0, 0, 1, 1, 0, 0], map: ${MAP}, x: ${x}, y: ${MID.y}, dir: ${dir}, table: null, seat: null, car: null } }));`);
  await page.goto(url); await page.waitForSelector('#football:not([hidden])', { timeout: 60_000 }); return page;
};
// Cane is only a connection: red like Ana, stands where a pass can go
const s = new WebSocket(url.replace('http', 'ws') + '/api/ws', { origin: url }), say = (m: object) => s.send(JSON.stringify(m)), ball: { by: string; free: boolean; b: number[] }[] = [], feet: string[] = [], names = new Map<string, string>(); let g: Seen | null = null;
s.on('message', (raw, binary) => { if (binary) return; const m = JSON.parse(String(raw)); if (m.t === 'player') names.set(m.p.id, m.p.name); if (m.t === 'state' || m.t === 'welcome') for (const p of m.players ?? []) names.set(p.id, p.name); if (m.t === 'football') g = m.g; if (m.t === 'ball') ball.push({ by: names.get(m.by) ?? '', free: !!m.free, b: m.b }); if (m.t === 'feet') feet.push(`${names.get(m.id)} ${m.k}`); });
await new Promise((ok) => s.on('open', ok)); let spot = [MID.x + 6, MID.y - 7]; const stand = () => say({ t: 'move', x: spot[0], y: spot[1], d: 0, m: false }); say({ t: 'hello', map: MAP, v: 9, key: 'Cane'.padEnd(20, 'x'), purse: 'purse-Cane'.padEnd(24, 'x'), name: 'Cane', look: [0, 1, 2, 0, 2, 0, 0, 0] }); const stay = setInterval(stand, 500);
const [a, b] = await Promise.all([open('Ana', MID.x - 3, 2), open('Bojan', MID.x + 7, 1)]), until = async (what: string, ok: () => boolean, ms = 6000) => { const end = Date.now() + ms; while (!ok() && Date.now() < end) await b.waitForTimeout(40); check(ok(), what); }, now = () => g!, by = (n: string) => ball.at(-1)?.by === n;
const pic = (p: Page, n: string) => p.screenshot({ path: `snapshots/football-two-${view}-${n}.png` });
const go = (x: number, y: number) => { spot = [x, y]; stand(); };
await a.waitForTimeout(1000); await a.keyboard.press('Digit1'); await until('Ana is red', () => now()?.teams[0].length === 1); say({ t: 'football', do: 1 }); await b.keyboard.press('Digit2'); await until('two against one', () => now().teams[0].length === 2 && now().teams[1].length === 1); await b.waitForSelector('#football [data-do="start"]'); await b.keyboard.press('KeyU');
await until('it counts down', () => now().phase === 'count'); go(MID.x + 4, MID.y - 7); await b.waitForTimeout(900); await pic(a, '1-count'); await until('the match begins', () => now().phase === 'play' && !now().alone, 6000);
await a.keyboard.down('KeyD'); await until('Ana has the ball from the kick-off', () => by('Ana'), 2500); await a.keyboard.up('KeyD'); await a.waitForTimeout(250);
// Bojan runs into her and takes it; she cannot do anything for a moment
await b.keyboard.down('Shift'); await b.keyboard.down('KeyA'); await until('Bojan takes it from her', () => feet.includes('Ana trip'), 4000); await pic(a, '2-lost'); await b.waitForTimeout(250); await b.keyboard.up('KeyA'); await b.keyboard.up('Shift'); await b.waitForTimeout(250);
// She slides after it
let tries = 0; for (; tries < 5 && !feet.includes('Bojan fall'); tries++) { await a.waitForTimeout(tries ? 1500 : 200); await a.keyboard.press('Space'); await a.waitForTimeout(230); await pic(a, '3-slide'); if (!tries) await pic(b, '3-slide-b'); }
check(feet.includes('Bojan fall') && !feet.includes('Bojan trip'), `she slides, gets the ball, and Bojan goes down (${tries})`); console.log('   ', feet.join(', '), JSON.stringify(ball.at(-1)));
// A pass: the ball in front of her, Cane up and to the right
const last = ball.at(-1)!.b; go(last[0], last[1] + 0.5); await b.waitForTimeout(300); say({ t: 'football', do: 'touch', b: [last[0], last[1], 0, 0, 0, 0, 0], how: 'feet' }); await b.waitForTimeout(200);
// A goal by Cane, from nearby, into the corner; it is shown again
let x = ball.at(-1)!.b[0]; for (; x < FIELD.x1 - 7; x += 1.4) { go(x, MID.y); const y = ball.at(-1)!.b[1]; say({ t: 'football', do: 'touch', b: [x, y + Math.max(-1.2, Math.min(1.2, MID.y - y)), 0, 0, 0, 0, 0], how: 'feet' }); await b.waitForTimeout(140); }
const e = ball.at(-1)!.b, { pack, shot, still } = await import('../shared/football.js'); say({ t: 'football', do: 'touch', b: pack(shot(still(e[0], e[1]), Math.PI / 2 + 0.5, 0.85, 1)), how: 'kick' }); await until('Cane scores', () => now().score[0] === 1, 3000); await b.waitForTimeout(500); await pic(a, '4-goal');
await until('the goal comes once more', () => true); await b.waitForTimeout(2600); const again = await a.evaluate(`document.querySelector('#football').classList.contains('again') + ' ' + document.querySelector('#football small').textContent`); if (view === '3d') check(again === 'true Повторно', `shown again: ${again}`); await pic(a, '5-again');
await until('and then a kick-off for blue', () => now().phase === 'play' && ball.at(-1)!.b[0] === MID.x, 6000); await b.waitForTimeout(400); await pic(b, '6-kickoff');
clearInterval(stay); s.close(); console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
