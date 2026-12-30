/** The photographer in the real page: one look, the camera, films, the timer, and what the person in the picture sees. Pictures: snapshots/press-*.png. npx tsx scripts/press-e2e.ts <url> [3d|map] [phone] */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { MAP } from '../shared/protocol.js';
import { OX, OY } from '../shared/size.js';
mkdirSync('snapshots', { recursive: true });
const [url, view = '3d', phone = ''] = process.argv.slice(2), tag = `${view}${phone}`; let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
const open = async (name: string, x: number, y: number, dir: number, v: string, small: boolean) => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), page = await (await b.newContext(small ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1100, height: 700 } })).newPage(); page.setDefaultTimeout(20_000);
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && /3D|shader|THREE/i.test(m.text())) check(false, `${name}: ${m.text().slice(0, 300)}`); });
  const me = { map: MAP, x: OX + x, y: OY + y, dir, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false };
  await page.addInitScript(`localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view: v, look: [1, 0, 0, 0, 1, 0, 0, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (v === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 }); return { b, page };
};
const f = await open('Ana', 24, -14, 0, 'map', false), a = await open('vkr', 24, -10.5, 3, view, !!phone), p = a.page, shot = (n: string) => p.screenshot({ path: `snapshots/press-${tag}-${n}.png` }), press = (k: string, what: string) => (phone ? p.tap(`#finder [data-do=${what}]`) : p.keyboard.press(k));
await p.waitForTimeout(view === '3d' ? 7000 : 1500); await shot('back'); check(await p.isVisible('#s-cam'), 'there is a camera button'); check(!(await f.page.isVisible('#s-cam')), 'nobody else has it');
await (phone ? p.tap('#s-cam') : p.keyboard.press('KeyC')); await p.waitForTimeout(900); await shot('finder'); check(await p.isVisible('#finder'), 'looking through the camera'); check(/1 in the picture/.test(await p.textContent('#finder output') ?? ''), `the friend is in the picture: ${(await p.textContent('#finder output'))?.trim().replace(/\s+/g, ' ')}`);
for (let i = 0; i < 4; i++) await press('Equal', 'more'); await p.waitForTimeout(700); if (view === '3d') check(/2\.4×/.test(await p.textContent('#finder output') ?? ''), 'zooms');
await press('KeyF', 'look'); check(/Black and white/.test(await p.waitForFunction(`/Black/.test(document.querySelector('#finder output').textContent) && document.querySelector('#finder output').textContent`).then((h) => h.jsonValue()) as string), 'another film'); await shot('zoom');
await press('Space', 'shoot'); await p.waitForSelector('#photo:not([hidden])'); await p.waitForTimeout(300); await shot('photo'); check(await p.isVisible('#photo-save'), 'the picture can be kept'); check(/took a picture of you/.test(await f.page.textContent('#toast') ?? ''), 'the friend is told');
await p.evaluate(`(async () => { const i = document.querySelector('#photo-img'); await i.decode(); const c = document.createElement('canvas'); c.width = 40; c.height = 24; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 40, 18, 0, 0, 40, 18); const d = g.getImageData(0, 0, 40, 18).data; let s = 0; for (let k = 0; k < d.length; k += 4) s = Math.max(s, Math.abs(d[k] - d[k + 2])); window.tint = s; })()`); check((await p.evaluate('tint')) as number < 12, 'and is black and white');
await (phone ? p.tap('#photo-close') : p.click('#photo-close')); await p.waitForTimeout(700); await press('KeyT', 'timer'); await f.page.waitForTimeout(900); await f.page.screenshot({ path: `snapshots/press-${tag}-friend.png` }); check(/Smile/.test(await f.page.textContent('#toast') ?? ''), 'the friend hears about the timer');
await p.waitForSelector('#photo:not([hidden])', { timeout: 8000 }); check(true, 'three seconds later there is a picture'); await (phone ? p.tap('#photo-close') : p.click('#photo-close'));
await press('KeyC', 'close'); await p.waitForTimeout(700); check(!(await p.isVisible('#finder')) && await p.isVisible('#hud'), 'back to normal'); await shot('after');
await a.b.close(); await f.b.close(); console.log(bad ? `PROBLEMS: ${bad}` : 'all good'); process.exit(bad ? 1 : 0);
