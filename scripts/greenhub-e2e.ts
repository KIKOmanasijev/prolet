/** Green Hub in the real page: from the street up to the second floor, a desk, the laptop, and back down. npx tsx scripts/greenhub-e2e.ts <url> [map|3d] */
import { chromium } from 'playwright-core';
import { DESKS, DOOR, out } from '../shared/greenhub.js';
import { MAP } from '../shared/protocol.js';
import { OX, OY } from '../shared/size.js';
const [, , url, view = 'map'] = process.argv, bad: string[] = [], check = (ok: boolean, what: string) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad.push(what); };
setTimeout(() => { console.log('FAIL time is up'); process.exit(1); }, 85_000).unref();
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
/** Opens the page standing at this spot of the house. */
const open = async (name: string, [x, y]: readonly [number, number]) => {
  const p = await (await b.newContext({ viewport: { width: 1100, height: 700 } })).newPage(), me = { map: MAP, x: OX + x, y: OY + y, dir: 3, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false }; p.setDefaultTimeout(20_000); p.on('pageerror', (e) => check(false, e.message));
  await p.addInitScript(`localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view, look: [1, 0, 0, 0, 1, 0, 0, 0], music: false }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: ${JSON.stringify(me)} }));`);
  await p.goto(url); await p.waitForSelector('#hud:not([hidden])'); if (view === '3d') await p.waitForSelector('#world:not([hidden])', { timeout: 60_000 }); await p.waitForTimeout(1500); return p;
};
type Page = Awaited<ReturnType<typeof open>>;
/** Waits until the page shows this text. */
const shows = (p: Page, text: string) => p.waitForFunction(`document.body.innerText.includes(${JSON.stringify(text)})`, undefined, { timeout: 8000 }).then(() => true, () => false);

const street = async () => { const p = await open('Ана', DOOR); await p.keyboard.press('KeyE'); check(await shows(p, 'Стигна: Green Hub, втор кат'), 'the door in the street leads up'); await p.waitForTimeout(1200); await p.screenshot({ path: 'snapshots/greenhub/e2e-hall.png' }); await p.keyboard.press('KeyE'); check(await shows(p, 'Стигна: пред Green Hub'), 'and the one upstairs back down'); };
const work = async () => {
  const d = DESKS[5], p = await open('Боја', out(d.seats[3][0] + 0.75, d.seats[3][1])); await p.keyboard.press('KeyE'); check(await shows(p, `Green Hub: ${d.name}`), 'one can sit at a desk'); await p.waitForTimeout(800);
  await p.keyboard.press('Digit9'); await p.waitForTimeout(500); if (!(await shows(p, 'Затвори лаптоп'))) await p.keyboard.press('KeyL'); check(await shows(p, 'Затвори лаптоп'), 'and open the laptop'); await p.screenshot({ path: 'snapshots/greenhub/e2e-desk.png' });
};
if (view === 'map') await Promise.all([street(), work()]); else { await street(); await work(); }
console.log(bad.length ? `${bad.length} failed` : 'all good'); await b.close(); process.exit(bad.length ? 1 : 0);
