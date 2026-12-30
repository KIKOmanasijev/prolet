/** Two people who both switched their microphone off talk on the phone: it comes on for the call and goes off after it. npx tsx scripts/call-e2e.ts <url> [phone] */
import { chromium, type Page } from 'playwright-core';
const [url, size = ''] = process.argv.slice(2), phone = size === 'phone';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function enter(name: string, hold = false) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 844, height: 390 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone })).newPage(); page.setDefaultTimeout(12_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view: 'map', music: false, picked: true, hold }))}); const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async (c) => { await new Promise((ok) => setTimeout(ok, 500)); return open(c); };`); // a real microphone takes a moment
  await page.goto(url); await page.waitForSelector('#enter:not([disabled])'); await page[phone ? 'tap' : 'click']('#enter'); await page.waitForSelector('#hud:not([hidden])'); await page.waitForTimeout(1200); return page;
}
const on = (p: Page) => p.evaluate((b) => document.querySelector(b)!.classList.contains('on'), phone ? '#talk' : '#s-mic'), key = (p: Page, k: string) => p.keyboard.press(k);
const [a, b] = await Promise.all([enter('Ana'), enter('Bo')]);
/** One calls, the other answers with P. */
async function talk(from: Page, to: Page, name: string, how: string, before = async () => {}) {
  if (!(await from.locator('#phone.up, #phone:not([inert])').count())) await key(from, 'KeyP'); await from.waitForTimeout(400); const dial = from.locator(`#phone [aria-label="Јави се: ${name}"]`); if (!(await dial.count())) await from.locator('#phone button', { hasText: 'Телефон' }).first().click(); await dial.click(); await to.waitForTimeout(900); await before(); await key(to, 'KeyP'); await to.waitForTimeout(1500);
  check(await on(from), `${how}: the one who calls is heard`); check(await on(to), `${how}: the one who is called is heard`);
  for (const p of [to, from]) if (await p.locator('[aria-label="Прекини"]:visible').count()) { await p.locator('[aria-label="Прекини"]:visible').first().click(); break; }
  await to.waitForTimeout(2600); for (const p of [from, to]) await key(p, 'Escape'); await to.waitForTimeout(400);
}
await talk(a, b, 'Bo', 'never turned on'); check(!(await on(a)) && !(await on(b)), 'after the call both are off again');
for (const p of [a, b]) { await key(p, 'Escape'); await key(p, 'KeyK'); await p.waitForTimeout(900); } check(await on(a) && await on(b), 'both turn it on'); for (const p of [a, b]) { await key(p, 'KeyK'); await p.waitForTimeout(300); } check(!(await on(a)) && !(await on(b)), 'and off');
await talk(b, a, 'Ana', 'muted by hand'); for (const p of [a, b]) await key(p, 'Escape');
// Somebody mutes themselves the very moment the call begins
await key(a, 'KeyK'); await a.waitForTimeout(900); await talk(b, a, 'Ana', 'muted while it rings', async () => { await key(a, 'KeyK'); await key(b, 'KeyK'); await b.waitForTimeout(700); await key(b, 'KeyK'); });
// The one who is called turns it on and answers at once, while it is still opening
await talk(b, a, 'Ana', 'the microphone is just opening', async () => { await key(a, 'KeyK'); });
// With "hold to talk": a short press right before the answer, let go while it is still opening
const [c, d] = await Promise.all([enter('Cveta', true), enter('Dimo', true)]);
await talk(c, d, 'Dimo', 'hold to talk, let go too early', async () => { await key(d, 'KeyK'); }); check(!(await on(c)) && !(await on(d)), 'after the call both are off again');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
