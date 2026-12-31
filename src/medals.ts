/** The badges of the levels, rendered in Blender (art/medals.py): small ones next to names, and a big one that turns. */
import './medals.css';
import { LEVELS_MAX, chapterOf, pictureOf, titleOf } from '../shared/levels.js';
import { FONT } from './font.js';
import row from './medals/row.webp?url';

const sheets = import.meta.glob<string>('./medals/[0-9]*.webp', { query: '?url', import: 'default', eager: true });
const CELL = 96, BIG = 224, MOST = LEVELS_MAX, PICTURES = 10;
/** The ring of each chapter; the first one has none. */
export const TURNS = ['#ff9f7a', '#9fe8ff', '#e7b3ff', '#c8ff9a'], RINGS = ['', '#7fd36b', '#4fc3d9', '#5b8dff', '#a77bff', '#e06bd0', '#ff6b6b', '#ff9d3c', '#b8c4d6', '#ffd45c', '#58e0b0', '#ffffff'];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const right = (level: number) => Math.max(1, Math.min(MOST, Math.round(level)));
let all: HTMLImageElement | null = null;
const pics = new Map<string, HTMLCanvasElement>();
/** What a picture gets on top: the ring of its chapter and the number, and the golden frame of the first ones. */
function mark(c: CanvasRenderingContext2D, size: number, level: number, founder: boolean, turn = 0) {
  const ring = RINGS[chapterOf(level) - 1], r = size / 2, circle = (color: string, wide: number, off: number) => { c.beginPath(); c.arc(r, r, r - off * size, 0, Math.PI * 2); c.strokeStyle = color; c.lineWidth = wide * size; c.stroke(); };
  if (founder) { circle('#16101c', 0.05, 0.03); circle('#ffd45c', 0.035, 0.03); } if (turn) { circle('#16101c', 0.06, 0.15); circle(TURNS[(turn - 1) % TURNS.length], 0.035, 0.15); } if (!ring) return;
  circle('#16101c', 0.09, 0.09); circle(ring, 0.055, 0.09);
  const text = String(level); c.font = `700 ${Math.round(size * (text.length > 2 ? 0.3 : 0.36))}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * 0.09; c.strokeStyle = '#16101c'; c.strokeText(text, r, size * 0.79); c.fillStyle = '#fff'; c.fillText(text, r, size * 0.79);
}
/** The badge as a picture of 96 x 96; null until it has arrived. */
export function medal(level: number, founder = false, turn = 0) {
  if (!all) { all = new Image(); all.src = row; } if (!all.complete || !all.naturalWidth) return null;
  const l = right(level), key = `${l}${founder ? '*' : ''}+${turn}`; let cv = pics.get(key);
  if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = CELL; const c = cv.getContext('2d')!; c.drawImage(all, (pictureOf(l) - 1) * CELL, 0, CELL, CELL, 0, 0, CELL, CELL); mark(c, CELL, l, founder, turn); pics.set(key, cv); }
  return cv;
}
/** Only its shadow: not reached yet. */
export function shade(level: number) {
  const m = medal(level); if (!m) return null; const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = cv.height = CELL;
  c.drawImage(m, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(16, 14, 28, .66)'; c.fillRect(0, 0, CELL, CELL); return cv;
}
/** The badge for the page, small. */
export const chip = () => Object.assign(document.createElement('em'), { className: 'medal' });
export function put(chip: HTMLElement, level: number, founder = false, turn = 0) {
  const l = right(level), key = `${l}${founder ? '*' : ''}+${turn}`; if (chip.dataset.level === key) return; chip.dataset.level = key; chip.classList.toggle('founder', founder); chip.classList.toggle('turned', turn > 0); chip.style.setProperty('--turned', TURNS[Math.max(0, turn - 1) % TURNS.length]);
  chip.style.backgroundImage = `url("${row}")`; chip.style.backgroundPosition = `${((pictureOf(l) - 1) / (PICTURES - 1)) * 100}% 0`; chip.style.setProperty('--ring', RINGS[chapterOf(l) - 1] || 'transparent'); chip.textContent = l > 10 ? String(l) : '';
}
/** The big one, that turns from side to side for as long as it is on the page. */
export function turning(level: number, founder = false, turn = 0) {
  const cv = Object.assign(document.createElement('canvas'), { className: 'medal-big', width: BIG, height: BIG }), c = cv.getContext('2d')!, im = new Image(); cv.setAttribute('aria-hidden', 'true');
  let last = -1; im.src = sheets[`./medals/${pictureOf(right(level))}.webp`];
  const draw = (t: number) => {
    const f = still() ? 6 : Math.round(7.5 - 7.5 * Math.cos(t / 620));
    if (f !== last) { last = f; c.clearRect(0, 0, BIG, BIG); c.drawImage(im, (f % 4) * BIG, Math.floor(f / 4) * BIG, BIG, BIG, 0, 0, BIG, BIG); mark(c, BIG, right(level), founder, turn); }
    if (cv.isConnected && !still()) requestAnimationFrame(draw);
  };
  im.decode().then(() => requestAnimationFrame(draw), () => {}); return cv;
}
/** I reached a level: everybody deserves a moment for that. It never stands in the way of a click. */
export function gained(level: number, founder = false, turn = 0) {
  document.querySelector('#gained')?.remove(); const e = document.createElement('div'), p = document.createElement('p'); e.id = 'gained'; e.setAttribute('role', 'status');
  p.append(Object.assign(document.createElement('b'), { textContent: `Ниво ${level}` }), Object.assign(document.createElement('span'), { textContent: titleOf(level) })); e.append(turning(level, founder, turn), p); document.body.append(e);
  setTimeout(() => e.classList.add('gone'), 4600); setTimeout(() => e.remove(), 5300);
}
