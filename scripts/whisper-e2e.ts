/** Whispering at a table, with real voices: npx tsx scripts/whisper-e2e.ts <url of a dev server> */
import { chromium, type Page } from 'playwright-core';
import { speak } from './way.js';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function visitor(name: string) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: { width: 1100, height: 700 } })).newPage();
  page.setDefaultTimeout(12_000); page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  await page.addInitScript(`Math.random = () => 0.5; localStorage.setItem('prolet', '{"view":"map"}');`);
  await page.goto(process.argv[2]); await page.waitForSelector('#enter:not([disabled])'); await page.fill('#name', name); await page.click('#enter'); await speak(page); await page.waitForTimeout(500); return page;
}
const [ana, bojan, ivan] = await Promise.all(['Ana', 'Bojan', 'Ivan'].map(visitor));
/** Does the talking light of this person come on for this listener within a few seconds? The fake microphone beeps once a second. */
const hears = (p: Page, who: string, ms = 2600) => p.evaluate(([who, ms]) => new Promise<boolean>((ok) => { const end = Date.now() + (ms as number), t = setInterval(() => { const o = [...(window as any).town.others.values()].find((q: any) => q.name === who); if (o?.talking) { clearInterval(t); ok(true); } else if (Date.now() > end) { clearInterval(t); ok(false); } }, 30); }), [who, ms] as [string, number]);
const lines = (p: Page) => p.evaluate(() => document.querySelectorAll('audio').length);
const sit = async (p: Page) => { await p.evaluate(() => { const t = (window as any).town, b = t.world.tables[0]; Object.assign(t.me, { x: b.x + b.w / 2, y: b.y + b.h + 0.5 }); }); await p.waitForTimeout(400); await p.keyboard.press('KeyE'); await p.waitForFunction(() => (window as any).town.me.table !== null); };
await sit(ana); await sit(bojan); await ivan.waitForTimeout(3500);
check((await Promise.all([hears(ivan, 'Ana'), hears(bojan, 'Ana'), hears(ana, 'Ivan')])).every(Boolean), 'first everyone hears everyone');
const before = await lines(ivan); await ana.keyboard.press('KeyN'); await ana.waitForTimeout(900);
await ana.screenshot({ path: '.art/s-whisper.png' });
check((await lines(ivan)) === before - 1, `Ivan has no direct line to Ana any more (${before} before)`);
const [i, b, a] = await Promise.all([hears(ivan, 'Ana', 4000), hears(bojan, 'Ana'), hears(ana, 'Ivan', 4000)]);
check(!i, 'Ivan does not hear Ana whisper'); check(b, 'Bojan at the table does'); check(a, 'Ana still hears Ivan');
await ana.keyboard.press('Enter'); await ana.keyboard.type('tajna'); await ana.keyboard.press('Enter'); await ana.waitForTimeout(400);
check(/tajna/.test((await bojan.textContent('#log'))!) && !/tajna/.test((await ivan.textContent('#log'))!), 'what Ana writes stays at the table, too');
await ana.keyboard.press('KeyE'); await ana.waitForTimeout(600); check(!(await ana.evaluate(() => (window as any).town.me.whisper)), 'getting up ends it');
check(await hears(ivan, 'Ana', 6000), 'and Ivan hears Ana again');
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
