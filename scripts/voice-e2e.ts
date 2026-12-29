/** Two real Chromium players sit down and talk: npx tsx scripts/voice-e2e.ts <url> [blocked] */
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { chromium } from 'playwright-core';
import { follow, toWindowTable } from './way.js';

const [url, blocked] = process.argv.slice(2), root = `${homedir()}/Library/Caches/ms-playwright`;
const find = (dir: string, depth = 6): string | undefined => {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isFile() && /^(Google Chrome for Testing|Chromium|chrome-headless-shell|headless_shell)$/.test(f.name)) return p;
    if (f.isDirectory() && depth && !/Frameworks|Resources/.test(f.name)) { const r = find(p, depth - 1); if (r) return r; }
  }
};
const exe = readdirSync(root).filter((d) => d.startsWith('chromium')).map((d) => find(`${root}/${d}`)).find((p) => p && existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: [
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required',
  ...(blocked ? ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--webrtc-ip-handling-policy=disable_non_proxied_udp'] : []),
] });
const t0 = Date.now(), log = (...a: unknown[]) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s`, ...a);

const places = new Map<unknown, { x: number; y: number }>();
async function player(name: string) {
  const ctx = await browser.newContext({ permissions: ['microphone'], viewport: { width: 800, height: 480 } }), page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() !== 'log') log(name, m.type(), m.text().slice(0, 200)); });
  page.on('pageerror', (e) => log(name, 'ERROR', e.message));
  await page.addInitScript(() => {
    const w = window as any, Real = window.RTCPeerConnection;
    w.pcs = [];
    window.RTCPeerConnection = class extends Real {
      constructor(c?: RTCConfiguration) { super(c); w.pcs.push(this); }
    };
    Math.random = () => 0.5; // always start on the same spot
  });
  places.set(page, follow(page));
  await page.goto(url);
  await page.fill('#name', name);
  await page.click('#enter');
  await page.waitForFunction(() => /in town/.test(document.querySelector('#online')?.textContent ?? ''));
  return page;
}
const tag = `${blocked ? 'B' : 'O'}${process.pid % 1000}`, names = [`Ana-${tag}`, `Bojan-${tag}`];
const a = await player(names[0]), b = await player(names[1]);
async function sit(p: typeof a) {
  await toWindowTable(p, places.get(p)!); await p.waitForSelector('#ask[open]', { timeout: 5000 });
  await p.click('#ask-mic');
  await p.waitForSelector('#table-panel:not([hidden])');
}
await sit(a); await sit(b);
log('seated:', await a.textContent('#table-panel h2'), '/', await b.textContent('#table-panel h2'));
let ok = false, last = '';
while (Date.now() - t0 < 45_000 && !ok) {
  const rows = await Promise.all([a, b].map((p, i) => p.$$eval('#table-panel li', (l, other) => l.filter((x) => x.querySelector('b')?.textContent === other).map((x) => `${x.textContent}${x.classList.contains('talking') ? ' *TALKING*' : ''}`).join(','), names[1 - i])));
  if (rows.join(' | ') !== last) log(last = rows.join(' | '));
  ok = rows.every((r) => r.includes('*TALKING*'));
  await a.waitForTimeout(150);
}
for (const p of [a, b]) log(await p.evaluate(() => (window as any).pcs.map((c: RTCPeerConnection) => `${c.connectionState}/${c.iceConnectionState}/${c.signalingState}/cands:${(c.localDescription?.sdp.match(/a=candidate/g) ?? []).length}`)));
if (ok) {
  // Muting must silence the friend for me only
  const talking = (p: typeof a, who: string) => p.$$eval('#table-panel li', (l, n) => l.some((x) => x.querySelector('b')?.textContent === n && x.classList.contains('talking')), who);
  const count = async (p: typeof a, who: string) => { let n = 0; for (let i = 0; i < 20; i++) { if (await talking(p, who)) n++; await p.waitForTimeout(100); } return n; };
  await a.click('#table-panel .btn.mute'); await a.waitForTimeout(600);
  const [silenced, other] = await Promise.all([count(a, names[1]), count(b, names[0])]);
  const els = await a.$$eval('audio', (l) => l.map((x) => (x as HTMLAudioElement).muted)), label = await a.textContent('#table-panel li:nth-child(2)');
  await a.screenshot({ path: `snapshots/e2e${blocked ? '-blocked' : ''}.png` });
  await a.click('#table-panel .btn.mute'); await a.waitForTimeout(900);
  const back = await count(a, names[1]);
  log('muted:', label, '| frames heard by me', silenced, 'by the other', other, '| audio elements muted', els, '| after unmute', back);
  ok = silenced === 0 && other > 0 && back > 0 && els.every(Boolean);
}
log(ok ? 'PASS: both hear each other, and mute works' : 'FAIL: no voice');
await browser.close();
process.exit(ok ? 0 : 1);
