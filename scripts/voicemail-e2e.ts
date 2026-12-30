/** Nobody picks up: the caller hears the voice, leaves a message, and the other one finds, hears and deletes it. npx tsx scripts/voicemail-e2e.ts <url> [folder for pictures] */
import { chromium, type Page } from 'playwright-core';
const [url, dir] = process.argv.slice(2), browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function enter(name: string) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 1100, height: 700 } })).newPage(); page.setDefaultTimeout(15_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`if (!localStorage.getItem('prolet')) localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view: 'map', music: false, picked: true }))})`);
  await page.goto(url); await page.waitForSelector('#enter:not([disabled])'); await page.click('#enter'); await page.waitForSelector('#hud:not([hidden])'); await page.waitForTimeout(1200); return page;
}
const shot = async (p: Page, n: string) => { if (dir) await p.screenshot({ path: `${dir}/vm-${n}.png` }); }, press = (p: Page, label: string) => p.locator(`#phone [aria-label="${label}"]`).first().evaluate((b) => (b as HTMLElement).click());
const says = async (p: Page, text: string, ms = 9000) => { try { await p.locator('#phone', { hasText: text }).waitFor({ timeout: ms }); return true; } catch { return false; } }, calls = async (p: Page) => { if (!(await p.locator('#phone.up').count())) await p.keyboard.press('p'); await p.waitForTimeout(400); if (await p.locator('#phone .app').count()) await p.locator('#phone .app').first().evaluate((b) => (b as HTMLElement).click()); await p.waitForTimeout(300); };
const mic = (p: Page) => p.evaluate(() => document.querySelector('#s-mic')!.classList.contains('on'));
const a = await enter('Ana'), b = await enter('Bo');
await calls(a); await press(a, 'Јави се: Bo'); await b.waitForTimeout(700); await b.keyboard.press('z');
check(await says(a, 'Говорна пошта'), 'the voice speaks'); await shot(a, 'greets'); check(await says(a, 'Зборувај', 15_000), 'then my turn'); await a.waitForTimeout(2800); await shot(a, 'records'); check(await mic(a), 'the microphone is on while I speak');
await press(a, 'Прати ја пораката'); check(await says(a, 'Пораката е оставена'), 'it is kept'); await a.waitForTimeout(2200); check(!(await mic(a)), 'the microphone is off again');
await calls(b); check(await says(b, 'Говорна пошта'), 'the other one finds it'); await shot(b, 'box'); await press(b, 'Слушни ја пораката од Ana'); await b.waitForTimeout(900); check(await b.locator('#phone .hear.on').count() === 1, 'and hears it'); await b.waitForTimeout(3500); check(await b.locator('#phone .hear.on').count() === 0, 'until it is over');
await press(b, 'Избриши ја пораката од Ana'); await b.waitForTimeout(500); check(await b.locator('#phone .mails').count() === 0, 'deleted');
await b.keyboard.press('Escape'); await b.keyboard.press('Escape'); await calls(a); await press(a, 'Јави се: Bo'); await b.waitForTimeout(700); await b.keyboard.press('z'); await says(a, 'Зборувај', 15_000); await a.waitForTimeout(1800); await a.keyboard.press('p'); await a.waitForTimeout(900); // hanging up leaves it, too
await calls(b); check(await b.locator('#phone .mails li').count() === 1, 'hanging up leaves what was said'); check(!(await mic(a)), 'and the microphone goes off');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
