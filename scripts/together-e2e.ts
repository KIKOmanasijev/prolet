/** The wheel between two people: money, a thing, a dance, a no, a game and a walk, in Chrome. npx tsx scripts/together-e2e.ts <url> [3d|map] [phone] */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { MAP } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
const [url, view = '3d', size = ''] = process.argv.slice(2), phone = size === 'phone'; mkdirSync('snapshots', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--mute-audio', '--use-angle=metal', '--enable-gpu'] });
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
async function person(name: string, x: number, y: number, dir: number) {
  const page = await (await browser.newContext({ permissions: ['microphone'], viewport: phone ? { width: 780, height: 360 } : { width: 1100, height: 700 }, hasTouch: phone, isMobile: phone })).newPage(); page.setDefaultTimeout(12_000);
  page.on('pageerror', (e) => check(false, `${name}: ${e.message}`));
  const me = { map: MAP, x: OX + x, y: OY + y, dir, table: null, seat: null, drink: null, laptop: false, bank: false, wantMic: false };
  await page.addInitScript(`if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); localStorage.setItem('prolet', ${JSON.stringify(JSON.stringify({ name, view, bag: { coins: 300, items: { donut: 2 } }, look: name === 'Ana' ? [0, 1, 1, 2, 0, 0, 0, 1] : [1, 0, 0, 0, 1, 0, 0, 0], picked: true }))}); sessionStorage.setItem('prolet-resume', JSON.stringify({ at: Date.now(), me: { name: ${JSON.stringify(name)}, look: ${name === 'Ana' ? '[0, 1, 1, 2, 0, 0, 0, 1]' : '[1, 0, 0, 0, 1, 0, 0, 0]'}, ...${JSON.stringify(me)} } })); }`);
  const got: any[] = []; page.on('websocket', (ws) => ws.on('framereceived', (f) => { try { got.push(JSON.parse(String(f.payload))); } catch { /* sound */ } }));
  await page.goto(url); await page.waitForSelector('#hud:not([hidden])'); if (view === '3d') await page.waitForSelector('#world:not([hidden])', { timeout: 60_000 });
  return { page, got, coins: () => got.filter((m) => m.t === 'purse').at(-1)?.coins, bag: () => got.filter((m) => m.t === 'bag').at(-1)?.items };
}
type P = Awaited<ReturnType<typeof person>>;
const shot = (p: P, n: string) => p.page.screenshot({ path: `snapshots/together-${view}${phone ? '-phone' : ''}-${n}.png` }), wait = (ms: number) => a.page.waitForTimeout(ms);
const slice = async (p: P, name: string) => { const g = p.page.locator(`#wheel .slice[aria-label*="${name}"]`).first(); if (phone) await g.tap(); else await g.click(); await p.page.waitForTimeout(250); };
const open = async (p: P, name: string) => { if (phone) await p.page.locator('#s-people').tap(); else await p.page.keyboard.press('KeyG'); await p.page.waitForSelector('#wheel:not([hidden])'); check((await p.page.getAttribute('#wheel svg', 'aria-label')) === name, `the wheel is around ${name}`); };
const answer = async (p: P, yes: boolean) => { await p.page.waitForSelector('#offer:not([hidden])'); if (phone) await p.page.locator(yes ? '#offer .yes' : '#offer .no').tap(); else await p.page.keyboard.press(yes ? 'KeyE' : 'KeyZ'); await p.page.waitForTimeout(250); };

const a = await person('Ana', 12, -7.2, 2), b = await person('Bojan', 14, -7.2, 1); await wait(2500);
if (!phone && view === '3d') { await a.page.mouse.click(865, 500); check(await a.page.isVisible('#wheel'), 'a click on somebody opens it'); await a.page.keyboard.press('Escape'); }
await open(a, 'Bojan'); await wait(250); await shot(a, '1-wheel'); await slice(a, 'Give'); await shot(a, '2-money'); await slice(a, '50 ден'); await wait(700); await Promise.all([shot(a, '3-give'), shot(b, '3-got')]);
check(a.coins() === 250 && b.coins() === 350, `50 ден went over: ${a.coins()} and ${b.coins()}`);
await wait(1200); await open(a, 'Bojan'); await slice(a, 'Give'); await slice(a, 'Other'); await a.page.fill('#wheel input', '30'); await shot(a, '4-amount'); await a.page.keyboard.press('Enter'); await wait(700); check(a.coins() === 220 && b.coins() === 380, 'and 30 of my own choice');
await open(a, 'Bojan'); await slice(a, 'a thing'); await shot(a, '5-things'); await slice(a, 'Doughnut'); await b.page.waitForSelector('#offer:not([hidden])'); await wait(300); await shot(b, '6-asked'); check(a.bag().donut === 2, 'nothing moves before the yes'); await answer(b, true); await wait(400); check(a.bag().donut === 1 && b.bag().donut === 3, `a doughnut changed hands: ${a.bag().donut} and ${b.bag().donut}`);
await wait(1500); await open(a, 'Bojan'); await slice(a, 'together'); await shot(a, '7-together'); await slice(a, 'Dance'); await answer(b, false); check(!a.got.some((m) => m.t === 'act' && m.what === 'dance'), 'a no is a no');
await wait(8500); for (const [group, act, at] of [['Greet', 'Handshake', 900], ['Greet', 'Hug', 1300], ['together', 'Dance', 3000]] as const) {
  await open(a, 'Bojan'); await slice(a, group); await slice(a, act); await answer(b, true); await wait(at - 250); await Promise.all([shot(a, `8-${act}`), shot(b, `8-${act}-b`)]); check(a.got.some((m) => m.t === 'act' && m.what === { Handshake: 'shake', Hug: 'hug', Dance: 'dance' }[act]), `${act} is seen by both`); await wait(act === 'Dance' ? 12_000 : 2200);
}
await open(b, 'Ana'); await slice(b, 'together'); await slice(b, 'Rock'); await answer(a, true); await wait(300); await shot(a, '9-hands'); await slice(a, 'Paper'); await slice(b, 'Rock'); await wait(700); await shot(a, '9-shake'); await wait(1500); await Promise.all([shot(a, '9-won'), shot(b, '9-lost')]); check(/You beat Bojan/.test((await a.page.textContent('#toast')) ?? ''), 'paper beats rock');
await wait(2200); await open(a, 'Bojan'); await slice(a, 'together'); await slice(a, 'Walk'); await answer(b, true);
const far = () => { const p = (o: P) => { const id = o.got.find((m) => m.t === 'welcome').id; return id; }, seen = (id: string, o: P) => { for (let i = o.got.length - 1; i >= 0; i--) { const m = o.got[i]; if (m.t === 'moves') { const s = m.m.find((q: any[]) => q[0] === id); if (s) return { x: s[1], y: s[2] }; } } return null; }; return [seen(p(a), b), seen(p(b), a)]; };
if (!phone) { await a.page.keyboard.down('KeyA'); await wait(2600); await shot(b, '10-walk'); await a.page.keyboard.up('KeyA'); await wait(1200); const [x, y] = far(); check(!!x && !!y && Math.hypot(x.x - y.x, x.y - y.y) < 2.5 && Math.hypot(x.x - OX - 12, x.y - OY + 7.2) > 3, `Bojan walks along: ${JSON.stringify([x, y])}`); await b.page.keyboard.press('KeyS', { delay: 300 }); await wait(400); check(b.got.filter((m) => m.t === 'walk').at(-1).on === false, 'until he turns off'); }
// Blocked: no more questions
await open(b, 'Ana'); await slice(b, 'More'); await shot(b, '11-more'); await slice(b, 'Stop'); await open(a, 'Bojan'); await slice(a, 'Greet'); await slice(a, 'Handshake'); await wait(700); check(!(await b.page.isVisible('#offer')), 'no question from somebody who was stopped');
await b.page.evaluate('0'); if (!phone) { await a.page.keyboard.press('KeyG'); await a.page.keyboard.press('Escape'); check(!(await a.page.isVisible('#wheel')), 'Escape closes it'); await a.page.keyboard.press('KeyG'); await a.page.mouse.click(8, 690); check(!(await a.page.isVisible('#wheel')), 'and so does a click beside it'); }
console.log(bad ? `PROBLEMS: ${bad}` : 'PASS'); await browser.close(); process.exit(bad ? 1 : 0);
