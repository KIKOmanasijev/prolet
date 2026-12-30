/** People hear those around them, until they choose the whole town: npx tsx scripts/town-voice-e2e.ts <url> */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { follow, hold, speak } from './way.js';
mkdirSync('snapshots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function visitor(name: string) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 1100, height: 700 } })).newPage(), at = follow(page);
  page.setDefaultTimeout(12_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`Math.random = () => 0.5; localStorage.setItem('prolet', '{"view":"map"}');`);
  await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])'); await page.fill('#name', name); await page.click('#enter'); await speak(page); await page.waitForTimeout(700);
  return { page, at };
}
const [ana, bojan] = await Promise.all([visitor('Ana'), visitor('Bojan')]);
const heard = (p: typeof ana.page) => p.evaluate(() => Math.max(-1, ...[...document.querySelectorAll('audio')].map((a) => (a.muted || a.paused ? 0 : a.volume))));
await hold(bojan.page, 'KeyS', () => bojan.at.y > -6.2); await bojan.page.keyboard.down('ShiftLeft'); await hold(bojan.page, 'KeyA', () => bojan.at.x < -5); await bojan.page.keyboard.up('ShiftLeft'); await bojan.page.waitForTimeout(3500);
check((await ana.page.getAttribute('#v-near', 'aria-pressed')) === 'true' && (await heard(ana.page)) <= 0, `from the start only people around: far apart they are silent for each other (${await heard(ana.page)}, ${await ana.page.getAttribute('#v-near', 'aria-pressed')})`);
for (const p of [ana, bojan]) { await p.page.click('#mic-state'); await p.page.click('#v-all'); }
await ana.page.waitForTimeout(3500);
const far = Math.hypot(ana.at.x - bojan.at.x, ana.at.y - bojan.at.y);
check(far > 13 && (await heard(ana.page)) > 0.6 && (await heard(bojan.page)) > 0.6, `both hear each other ${far.toFixed(0)} m apart`);
await ana.page.click('#mic-state'); await ana.page.waitForTimeout(200); await ana.page.screenshot({ path: 'snapshots/voice-menu.png' });
check((await ana.page.getAttribute('#v-all', 'aria-pressed')) === 'true', 'everyone in town is chosen now');
await ana.page.click('#v-near');
const t0 = Date.now(); let left: number[] = [];
do { await ana.page.waitForTimeout(150); left = [await heard(ana.page), await heard(bojan.page)]; } while (Math.max(...left) > 0 && Date.now() - t0 < 5000);
console.log(`     silent after ${Date.now() - t0} ms`, left);
check(Math.max(...left) <= 0, 'after "people around me" they are silent for each other');
await ana.page.click('#mic-state'); await ana.page.keyboard.press('Digit3'); await ana.page.waitForTimeout(3500);
check((await heard(ana.page)) > 0.6 && (await heard(bojan.page)) > 0.6, 'back to everyone: they hear each other again');
await ana.page.keyboard.press('KeyK'); await ana.page.waitForTimeout(300);
check(await ana.page.evaluate(() => !document.querySelector('#s-mic')!.classList.contains('on')), 'K still turns the microphone off at once');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
