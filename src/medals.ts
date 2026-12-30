/** The badges of the levels, rendered in Blender (art/medals.py): small ones next to names, and a big one that turns. */
import './medals.css';
import { LEVELS, titleOf } from '../shared/jobs.js';
import row from './medals/row.webp?url';

const sheets = import.meta.glob<string>('./medals/[0-9]*.webp', { query: '?url', import: 'default', eager: true });
const CELL = 96, BIG = 224, MOST = LEVELS.length;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const right = (level: number) => Math.max(1, Math.min(MOST, Math.round(level)));
let all: HTMLImageElement | null = null;
const pics = new Map<number, HTMLCanvasElement>();
/** The badge as a picture of 96 x 96; null until it has arrived. */
export function medal(level: number) {
  if (!all) { all = new Image(); all.src = row; } if (!all.complete || !all.naturalWidth) return null;
  const l = right(level); let cv = pics.get(l);
  if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = CELL; cv.getContext('2d')!.drawImage(all, (l - 1) * CELL, 0, CELL, CELL, 0, 0, CELL, CELL); pics.set(l, cv); }
  return cv;
}
/** Only its shadow: not reached yet. */
export function shade(level: number) {
  const m = medal(level); if (!m) return null; const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = cv.height = CELL;
  c.drawImage(m, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(16, 14, 28, .66)'; c.fillRect(0, 0, CELL, CELL); return cv;
}
/** The badge for the page, small. */
export const chip = () => Object.assign(document.createElement('em'), { className: 'medal' });
export const put = (chip: HTMLElement, level: number) => { const l = String(right(level)); if (chip.dataset.level !== l) { chip.dataset.level = l; chip.style.backgroundImage = `url("${row}")`; chip.style.backgroundPosition = `${((right(level) - 1) / (MOST - 1)) * 100}% 0`; } };
/** The big one, that turns from side to side for as long as it is on the page. */
export function turning(level: number) {
  const cv = Object.assign(document.createElement('canvas'), { className: 'medal-big', width: BIG, height: BIG }), c = cv.getContext('2d')!, im = new Image(); cv.setAttribute('aria-hidden', 'true');
  let last = -1; im.src = sheets[`./medals/${right(level)}.webp`];
  const draw = (t: number) => {
    const f = still() ? 6 : Math.round(7.5 - 7.5 * Math.cos(t / 620));
    if (f !== last) { last = f; c.clearRect(0, 0, BIG, BIG); c.drawImage(im, (f % 4) * BIG, Math.floor(f / 4) * BIG, BIG, BIG, 0, 0, BIG, BIG); }
    if (cv.isConnected && !still()) requestAnimationFrame(draw);
  };
  im.decode().then(() => requestAnimationFrame(draw), () => {}); return cv;
}
/** I reached a level: everybody deserves a moment for that. It never stands in the way of a click. */
export function gained(level: number) {
  document.querySelector('#gained')?.remove(); const e = document.createElement('div'), p = document.createElement('p'); e.id = 'gained'; e.setAttribute('role', 'status');
  p.append(Object.assign(document.createElement('b'), { textContent: `Ниво ${level}` }), Object.assign(document.createElement('span'), { textContent: titleOf(level) })); e.append(turning(level), p); document.body.append(e);
  setTimeout(() => e.classList.add('gone'), 4600); setTimeout(() => e.remove(), 5300);
}
