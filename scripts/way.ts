/** Finding the way in the browser checks: watch the steps a page reports, hold keys until it is there. */
import type { Page } from 'playwright-core';
import { OX, OY, SPAWN } from '../shared/world.js';

/** Call before opening the page. Metres from Prolet's own origin. */
export function follow(page: Page) {
  const at = { x: SPAWN.x - OX, y: SPAWN.y - OY };
  page.on('websocket', (ws) => ws.on('framesent', (f) => { try { const m = JSON.parse(String(f.payload)); if (Number.isFinite(m.x)) Object.assign(at, { x: m.x - OX, y: m.y - OY }); } catch { /* sound */ } }));
  return at;
}
type At = { x: number; y: number };
export async function hold(page: Page, key: string, done: () => boolean, at?: At) {
  await page.keyboard.down(key);
  for (let i = 0; i < 250 && !done(); i++) await page.waitForTimeout(30);
  await page.keyboard.up(key); await page.waitForTimeout(150);
  if (!done()) throw new Error(`stuck holding ${key}${at ? ` at ${at.x.toFixed(1)}, ${at.y.toFixed(1)}` : ''}`);
}
/** From the starting place through the front door. */
export async function inside(page: Page, at: At) { await hold(page, 'KeyA', () => at.x < 12.3); await hold(page, 'KeyS', () => at.y > 0.9); }
/** Beside the Window Table (number 0), where E sits down. */
export async function toWindowTable(page: Page, at: At) { await inside(page, at); await hold(page, 'KeyD', () => at.x > 14); }
/** At the counter, on the hall side. */
export async function toBar(page: Page, at: At) { await inside(page, at); await hold(page, 'KeyS', () => at.y > 3.1); await hold(page, 'KeyA', () => at.x < 7.9); }
