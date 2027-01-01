/**
 * The shops of the town: a real room behind every shop window, with what is sold there standing at different depths, glass and frames in front.
 * Which shop is where: the letters `shops` in shared/looks.ts. All goods are drawn into one picture; ROOMS puts them into the rooms.
 */
import * as THREE from 'three';
import { drawn } from './assets.js';
import { Shape, type V3 } from './shape.js';
import type { Side } from './facade.js';

type C = CanvasRenderingContext2D;
type UV = [number, number, number, number];

/* ---------- the picture with all goods: 190 pixels are about a metre ---------- */
let seed = 5; const rand = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const any = <T>(q: readonly T[]) => q[Math.floor(rand() * q.length)];
const R = (c: C, x: number, y: number, w: number, h: number, f: string | CanvasGradient) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const O = (c: C, x: number, y: number, rx: number, ry: number, f: string | CanvasGradient) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const P = (c: C, p: number[], f: string | CanvasGradient) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) c.lineTo(p[i], p[i + 1]); else c.moveTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const fade = (c: C, x0: number, y0: number, x1: number, y1: number, ...s: string[]) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
const T = (c: C, t: string, x: number, y: number, size: number, f: string, wide = 999) => { c.fillStyle = f; c.font = `700 ${size}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, wide); };
const round = (c: C, x: number, y: number, w: number, h: number, f: string | CanvasGradient) => { O(c, x, y, w, h, f); };
const CLOTH = ['#27324a', '#8d3038', '#d8cbb4', '#3f5a49', '#1d1e23', '#7d838e', '#b57f4a', '#e6e3dc', '#5b3f56', '#4d6f94', '#a9a08e'], KIDS = ['#e2574c', '#f2b632', '#3f8fd0', '#58b368', '#e88ab4', '#f3f0e6', '#7a62b8', '#38b0b0'];

/** Something to wear on a hanger or a body; folds come from soft stripes over it. */
function wear(c: C, x: number, y: number, w: number, h: number, col: string, kind: 'shirt' | 'coat' | 'dress' | 'top' | 'trousers') {
  c.save(); c.beginPath(); const s = w * (kind === 'top' ? 0.1 : 0.24);
  if (kind === 'trousers') { c.moveTo(x + w * 0.18, y); c.lineTo(x + w * 0.82, y); c.lineTo(x + w * 0.86, y + h); c.lineTo(x + w * 0.56, y + h); c.lineTo(x + w * 0.5, y + h * 0.3); c.lineTo(x + w * 0.44, y + h); c.lineTo(x + w * 0.14, y + h); }
  else {
    const e = kind === 'dress' ? 0.04 : 0.18, sl = kind === 'top' ? 0.12 : kind === 'dress' ? 0.2 : 0.66, waist = kind === 'dress' ? 0.27 : 0.2;
    c.moveTo(x + w * 0.38, y); c.quadraticCurveTo(x + w * 0.5, y + h * 0.05, x + w * 0.62, y); c.lineTo(x + w - s * 0.4, y + h * 0.05); c.quadraticCurveTo(x + w, y + h * 0.2, x + w, y + h * sl); c.lineTo(x + w - s * 0.8, y + h * (sl + 0.02)); c.lineTo(x + w - s * 0.95, y + h * 0.24); c.lineTo(x + w * (1 - waist), y + h * 0.42); c.lineTo(x + w * (1 - e), y + h); c.lineTo(x + w * e, y + h); c.lineTo(x + w * waist, y + h * 0.42); c.lineTo(x + s * 0.95, y + h * 0.24); c.lineTo(x + s * 0.8, y + h * (sl + 0.02)); c.lineTo(x, y + h * sl); c.quadraticCurveTo(x, y + h * 0.2, x + s * 0.4, y + h * 0.05);
  }
  c.closePath(); c.clip(); R(c, x, y, w, h, col); R(c, x, y, w, h, fade(c, x, 0, x + w, 0, 'rgba(0,0,0,.4)', 'rgba(255,255,255,.12)', 'rgba(255,255,255,.05)', 'rgba(0,0,0,.42)'));
  for (let q = 0; q < 5; q++) { const X = x + w * (0.2 + rand() * 0.6), W = w * (0.03 + rand() * 0.05); P(c, [X, y + h * 0.35, X + W, y + h * 0.35, X + W * 2.4, y + h, X - W, y + h], rand() < 0.6 ? 'rgba(0,0,0,.15)' : 'rgba(255,255,255,.1)'); }
  if (kind === 'coat' || kind === 'shirt') { P(c, [x + w * 0.38, y, x + w * 0.5, y + h * 0.3, x + w * 0.62, y], kind === 'coat' ? any(['#e9e6df', '#2a2c33', '#b9b2a4']) : 'rgba(0,0,0,.25)'); R(c, x + w * 0.495, y + h * 0.28, 2, h, 'rgba(0,0,0,.45)'); for (let q = 0; q < 4; q++) O(c, x + w * 0.53, y + h * (0.36 + q * 0.14), 1.8, 1.8, 'rgba(255,255,255,.55)'); }
  if (kind === 'dress') R(c, x, y + h * 0.4, w, h * 0.022, 'rgba(0,0,0,.45)');
  c.restore();
}
/** A shop-window dummy, 150 x 370 or smaller. */
function dummy(c: C, w: number, h: number, look: 'man' | 'woman' | 'kid', col: string, low: string, skin = '#d9cdbb') {
  const m = w / 2, H = look === 'kid' ? h * 0.2 : h * 0.13, body = fade(c, m - w * 0.2, 0, m + w * 0.2, 0, '#8d8272', skin, '#8d8272'), y = H + h * 0.03, long = look === 'woman' && rand() < 0.6, hip = h * 0.5;
  O(c, m, h - 7, w * 0.28, 6, '#5b5e63'); R(c, m - 2, h * 0.7, 4, h * 0.29, '#9da1a6'); O(c, m, H * 0.52, H * 0.34, H * 0.5, body); R(c, m - w * 0.045, H * 0.9, w * 0.09, h * 0.06, body);
  for (const s of [-1, 1]) { P(c, [m + s * w * 0.02, hip, m + s * w * 0.17, hip, m + s * w * 0.13, h * 0.95, m + s * w * 0.05, h * 0.95], body); P(c, [m + s * w * 0.05, h * 0.94, m + s * w * 0.14, h * 0.94, m + s * w * 0.18, h * 0.975, m + s * w * 0.04, h * 0.975], '#23242a'); P(c, [m + s * w * 0.27, y + h * 0.05, m + s * w * 0.33, y + h * 0.06, m + s * w * 0.35, hip + h * 0.05, m + s * w * 0.29, hip + h * 0.05], body); }
  if (long) wear(c, m - w * 0.33, y, w * 0.66, h * 0.62, col, 'dress'); else { wear(c, m - w * 0.2, hip - h * 0.03, w * 0.4, h * (look === 'kid' ? 0.36 : 0.46), low, 'trousers'); wear(c, m - w * 0.36, y, w * 0.72, h * 0.42, col, look === 'man' ? 'coat' : rand() < 0.5 ? 'coat' : 'shirt'); }
  if (look === 'woman' && rand() < 0.5) { const b = any(['#7a2c2a', '#c69a5a', '#1f1f23']); c.strokeStyle = b; c.lineWidth = 3; c.beginPath(); c.arc(m + w * 0.33, hip + h * 0.09, w * 0.08, 3.1, 6.3); c.stroke(); R(c, m + w * 0.23, hip + h * 0.09, w * 0.2, h * 0.07, b); }
}
const rail = (kids: boolean) => (c: C, w: number, h: number) => { R(c, 2, 14, w - 4, 5, '#b9bdc2'); for (const x of [8, w - 13]) R(c, x, 14, 5, h - 16, '#8f9499'); const n = kids ? 15 : 19; for (let k = 0; k < n; k++) { const x = 16 + (k * (w - 58)) / n, g = kids ? 62 + rand() * 40 : 125 + rand() * 75; c.strokeStyle = '#6f7378'; c.lineWidth = 2; c.beginPath(); c.arc(x + 17, 17, 4, 3, 6.5); c.stroke(); wear(c, x, 22, kids ? 38 : 40, g, any(kids ? KIDS : CLOTH), rand() < 0.3 ? 'dress' : 'shirt'); } };
/** Boards with things on them. */
const shelves = (rows: number, wood: string, back: string, put: (c: C, x: number, y: number, h: number) => number) => (c: C, w: number, h: number) => {
  R(c, 0, 0, w, h, back); const g = h / rows; for (let r = 0; r < rows; r++) { const y = (r + 1) * g - 7; R(c, 0, y - g + 7, w, g * 0.45, fade(c, 0, y - g + 7, 0, y - g * 0.55, 'rgba(0,0,0,.42)', 'rgba(0,0,0,0)')); let x = 8; while (x < w - 14) { const d = put(c, x, y, g - 14); x += d; } R(c, 0, y, w, 7, wood); R(c, 0, y, w, 2, 'rgba(255,255,255,.4)'); }
  for (const x of [0, w / 2 - 2, w - 5]) R(c, x, 0, 5, h, wood);
};
const carton = (cols: string[], wide: number, spread: number, tall: number) => (c: C, x: number, y: number, h: number) => { const w = wide + rand() * spread, t = Math.min(h, h * (tall + rand() * (1 - tall))), f = any(cols), n = 1 + Math.floor(rand() * 4); for (let q = 0; q < n; q++) { R(c, x + q * w, y - t, w - 1, t, f); R(c, x + q * w, y - t, 2, t, 'rgba(255,255,255,.3)'); R(c, x + q * w + w - 3, y - t, 2, t, 'rgba(0,0,0,.25)'); R(c, x + q * w + 2, y - t * 0.62, w - 6, t * 0.26, any(['rgba(255,255,255,.82)', 'rgba(20,24,30,.55)', 'rgba(255,220,90,.8)'])); } return n * w + (rand() < 0.15 ? 9 : 1); };
const bottle = (cols: string[]) => (c: C, x: number, y: number, h: number) => { const w = 9 + rand() * 8, t = h * (0.55 + rand() * 0.4), f = any(cols); R(c, x, y - t * 0.7, w, t * 0.7, f); R(c, x + w * 0.3, y - t, w * 0.4, t * 0.32, f); R(c, x + 1, y - t * 0.66, 2, t * 0.6, 'rgba(255,255,255,.5)'); R(c, x + 1, y - t * 0.45, w - 2, t * 0.2, 'rgba(255,255,255,.75)'); return w + 2; };
const shoe = (c: C, x: number, y: number) => { const f = any(['#1c1c20', '#5b3a26', '#a8432f', '#e9e6df', '#2f4668', '#c9a06a', '#8a8f96']); if (rand() < 0.4) { P(c, [x, y - 22, x + 8, y - 24, x + 26, y - 8, x + 36, y - 5, x + 36, y, x + 20, y - 1, x + 5, y - 14, x + 4, y, x + 1, y], f); } else { P(c, [x, y - 19, x + 13, y - 20, x + 21, y - 12, x + 35, y - 8, x + 37, y - 2, x, y - 2], f); R(c, x, y - 3, 37, 3, rand() < 0.5 ? '#f2f0ea' : '#17171a'); } return 43; };
const folded = (c: C, x: number, y: number, h: number) => { const w = 48, n = 3 + Math.floor(rand() * 5); for (let q = 0; q < n && q * 9 < h - 4; q++) { const f = any(CLOTH); R(c, x + rand() * 2, y - (q + 1) * 9, w, 8.4, f); R(c, x, y - (q + 1) * 9, w, 2.4, 'rgba(255,255,255,.2)'); } return w + 7; };
/** A loudspeaker box: how many cones, and how big. */
const box = (cones: [number, number, number][], horn = true) => (c: C, w: number, h: number) => { R(c, 0, 0, w, h, '#1a1b1e'); R(c, 0, 0, w, h, fade(c, 0, 0, w, h, 'rgba(255,255,255,.14)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.4)')); c.strokeStyle = '#3c3f44'; c.lineWidth = 4; c.strokeRect(3, 3, w - 6, h - 6); if (horn) { R(c, w * 0.2, h * 0.09, w * 0.6, h * 0.17, '#0c0c0e'); P(c, [w * 0.2, h * 0.09, w * 0.42, h * 0.15, w * 0.42, h * 0.2, w * 0.2, h * 0.26], '#2b2d31'); P(c, [w * 0.8, h * 0.09, w * 0.58, h * 0.15, w * 0.58, h * 0.2, w * 0.8, h * 0.26], '#2b2d31'); }
  for (const [x, y, r] of cones) { const X = x * w, Y = y * h, q = r * w; O(c, X, Y, q, q, '#4a4d52'); O(c, X, Y, q * 0.93, q * 0.93, '#0f1012'); const g = c.createRadialGradient(X - q * 0.2, Y - q * 0.2, q * 0.1, X, Y, q * 0.8); g.addColorStop(0, '#54575d'); g.addColorStop(1, '#191a1d'); O(c, X, Y, q * 0.78, q * 0.78, g); O(c, X, Y, q * 0.27, q * 0.27, '#0b0b0d'); O(c, X - q * 0.07, Y - q * 0.08, q * 0.11, q * 0.09, '#6b6f76'); } R(c, w / 2 - 14, h - 13, 28, 5, '#c9ccd0'); };
const guitar = (c: C, x: number, y: number, s: number, f: string, electric: boolean) => { c.save(); c.translate(x, y); c.scale(s, s); R(c, -4, -118, 8, 92, '#3a2416'); R(c, -7, -136, 14, 20, electric ? f : '#4a2c18'); for (let q = 0; q < 9; q++) R(c, -4, -112 + q * 9, 8, 1, '#b9b4a8'); if (electric) { P(c, [-24, -34, -12, -26, 12, -26, 22, -36, 28, -10, 22, 10, 30, 34, 12, 46, -14, 46, -30, 32, -20, 8, -28, -10], f); P(c, [-6, -22, 12, -20, 18, 18, 0, 26], '#efece4'); for (const Y of [-8, 6, 20]) R(c, -9, Y, 18, 5, '#17171a'); } else { O(c, 0, -8, 25, 22, f); O(c, 0, 26, 33, 29, f); O(c, 0, 4, 9, 9, '#20140c'); R(c, -11, 32, 22, 4, '#20140c'); O(c, -8, 18, 14, 26, 'rgba(255,255,255,.13)'); } c.strokeStyle = 'rgba(235,235,235,.7)'; c.lineWidth = 0.7; for (const X of [-2, 0, 2]) { c.beginPath(); c.moveTo(X, -118); c.lineTo(X, 34); c.stroke(); } c.restore(); };
const screen = (c: C, x: number, y: number, w: number, h: number, k: number) => { R(c, x, y, w, h, '#101114'); const X = x + 5, Y = y + 5, W = w - 10, H = h - 11; R(c, X, Y, W, H, fade(c, X, Y, X, Y + H, ...[['#e8955a', '#7a3f6a', '#1f2a4a'], ['#7ec4ee', '#3f8fcf', '#2f6b46'], ['#16324f', '#2b6ea0', '#0f1e30']][k % 3])); if (k % 3 === 0) P(c, [X, Y + H, X + W * 0.3, Y + H * 0.5, X + W * 0.5, Y + H * 0.75, X + W * 0.75, Y + H * 0.4, X + W, Y + H], '#1b2136'); if (k % 3 === 1) O(c, X + W * 0.75, Y + H * 0.28, H * 0.12, H * 0.12, '#fff4c8'); if (k % 3 === 2) for (let q = 0; q < 5; q++) R(c, X + W * 0.1, Y + H * (0.18 + q * 0.15), W * (0.3 + rand() * 0.5), H * 0.05, 'rgba(190,225,255,.8)'); };

const MAN = ['#26314a', '#4a4d55', '#6b4a33', '#1d1e22'], WOMAN = ['#9c2f3c', '#d8c3a2', '#2c3a5c', '#3f6a5c', '#1f1f24', '#c8768a'];
/** name: width, height, how it is drawn. Uncovered parts stay clear. */
const GOODS: Record<string, [number, number, (c: C, w: number, h: number) => void]> = {
  ...Object.fromEntries([0, 1, 2].map((i) => [`man${i}`, [150, 372, (c: C, w: number, h: number) => dummy(c, w, h, 'man', MAN[i], any(['#2a2c33', '#6d6552', '#2f3d55']), i === 1 ? '#3a3a3e' : undefined)]])),
  ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`woman${i}`, [146, 362, (c: C, w: number, h: number) => dummy(c, w, h, 'woman', WOMAN[i], any(['#23252c', '#3d5578', '#d9d2c4']), i === 2 ? '#efece6' : undefined)]])),
  ...Object.fromEntries([0, 1, 2].map((i) => [`kid${i}`, [110, 236, (c: C, w: number, h: number) => dummy(c, w, h, 'kid', KIDS[i * 2], KIDS[i * 2 + 1])]])),
  ...Object.fromEntries([0, 1].map((i) => [`santa${i}`, [110, 236, (c: C, w: number, h: number) => { dummy(c, w, h, 'kid', i ? '#f1eee8' : '#c3202a', i ? '#c3202a' : '#f1eee8'); P(c, [w * 0.33, h * 0.07, w * 0.67, h * 0.07, w * 0.56, 0], '#c3202a'); R(c, w * 0.31, h * 0.06, w * 0.38, h * 0.025, '#fbfaf6'); }]])),
  rail: [380, 236, rail(false)], rail2: [380, 236, rail(false)], railk: [380, 150, rail(true)],
  folded: [380, 380, shelves(5, '#b08a5e', '#d8cdb9', folded)], shoes: [380, 380, shelves(7, '#d9d4c8', '#b9b0a0', shoe)],
  toys: [380, 380, shelves(4, '#f0ece2', '#cfe3ea', (c, x, y, h) => { const f = any(KIDS), q = rand(); if (q < 0.4) { O(c, x + 20, y - 18, 17, 18, f); O(c, x + 20, y - 44, 13, 13, f); for (const s of [-1, 1]) O(c, x + 20 + s * 11, y - 55, 5, 5, f); O(c, x + 16, y - 46, 2, 2, '#1a1a1a'); O(c, x + 24, y - 46, 2, 2, '#1a1a1a'); O(c, x + 20, y - 40, 5, 4, '#f6ead6'); return 44; } if (q < 0.7) { R(c, x, y - h * 0.8, 46, h * 0.8, f); R(c, x + 5, y - h * 0.66, 36, h * 0.4, '#fdfaf0'); return 52; } O(c, x + 17, y - 17, 17, 17, f); P(c, [x + 2, y - 22, x + 32, y - 14, x + 32, y - 20, x + 2, y - 28], '#fff'); return 40; })],
  pills: [380, 380, shelves(8, '#eef2f1', '#e3ebe8', carton(['#f6f8f8', '#cfe4ec', '#7fb6d8', '#5aa97a', '#f1f3ee', '#e5b9c0', '#f0d77a'], 13, 12, 0.45))],
  food: [380, 380, shelves(6, '#c9ccd0', '#8f949a', (c, x, y, h) => (rand() < 0.4 ? bottle(['#c23b2e', '#e0b23a', '#2f7a46', '#7a4a2a', '#d9e4ea'])(c, x, y, h) : carton(['#c23b2e', '#e0b23a', '#2f7a46', '#2f5fa8', '#ece6d4', '#d9722e'], 15, 16, 0.5)(c, x, y, h)))],
  drinks: [380, 380, shelves(5, '#5a3a24', '#2c1c14', bottle(['#6b2a1c', '#2f5a3a', '#c9922f', '#e3dccb', '#22303f', '#8a4a1f']))],
  beauty: [380, 380, shelves(7, '#fbf9f8', '#efe3e6', (c, x, y, h) => (rand() < 0.6 ? bottle(['#f3d9df', '#c98aa2', '#e9e4dc', '#8a6fa8', '#d9b36a', '#2a2a30'])(c, x, y, h * 0.85) : carton(['#f7f1f2', '#d9a8b8', '#b9a2cc', '#efe0b8'], 16, 10, 0.4)(c, x, y, h)))],
  bread: [380, 380, shelves(5, '#9a6f45', '#e8d3ac', (c, x, y) => { const f = any(['#c98a45', '#a8662c', '#dca763', '#8a5228']); if (rand() < 0.5) { round(c, x + 26, y - 14, 25, 15, f); for (let q = 0; q < 3; q++) P(c, [x + 12 + q * 12, y - 24, x + 16 + q * 12, y - 25, x + 22 + q * 12, y - 10, x + 18 + q * 12, y - 9], '#f0d9ac'); return 54; } round(c, x + 14, y - 11, 14, 11, f); O(c, x + 11, y - 15, 5, 3, 'rgba(255,240,205,.6)'); return 30; })],
  home: [380, 380, shelves(5, '#c9b48f', '#e6dfd0', (c, x, y, h) => { if (rand() < 0.6) { const f = any(['#d9e2e6', '#a8c0b4', '#c98f7a', '#e8dcc0', '#7f93ab', '#b7a3bd']); for (let q = 0; q < 5; q++) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y - (q + 1) * 12, 56, 11, 5); c.fill(); R(c, x + 2, y - (q + 1) * 12 + 8, 52, 2.5, 'rgba(0,0,0,.18)'); } return 62; } const f = any(['#f1eee6', '#4a6f8f', '#b5533c', '#2f3136']); P(c, [x + 6, y - h * 0.6, x + 34, y - h * 0.6, x + 28, y, x + 12, y], f); return 44; })],
  files: [380, 380, shelves(5, '#a87f55', '#c9b08c', (c, x, y, h) => { const f = any(['#2b3444', '#7a2a2a', '#30583f', '#b9b4a6', '#1f1f22']); R(c, x, y - h * 0.86, 15, h * 0.86, f); R(c, x + 3, y - h * 0.7, 9, h * 0.3, '#f2efe6'); O(c, x + 7.5, y - h * 0.18, 3, 3, '#d0d3d6'); return 16; })],
  computers: [380, 380, shelves(4, '#d5d8dc', '#eceff1', (c, x, y, h) => { if (rand() < 0.6) { screen(c, x, y - 58, 82, 52, Math.floor(rand() * 3)); P(c, [x - 4, y, x + 86, y, x + 80, y - 7, x + 2, y - 7], '#a9aeb4'); return 98; } const f = any(['#1f2329', '#e9ebed', '#2f6fd0']); R(c, x, y - h * 0.8, 44, h * 0.8, f); R(c, x + 5, y - h * 0.68, 34, h * 0.36, 'rgba(120,190,240,.8)'); return 52; })],
  glasses: [380, 380, (c, w, h) => { R(c, 0, 0, w, h, '#f5f6f6'); for (let y = 0; y < 8; y++) { R(c, 8, 38 + y * 43, w - 16, 5, '#cfe0ea'); R(c, 8, 10 + y * 43, w - 16, 28, fade(c, 0, 10 + y * 43, 0, 38 + y * 43, '#ffffff', '#dfe7ec')); for (let x = 0; x < 7; x++) { const X = 34 + x * 52, Y = 27 + y * 43; c.strokeStyle = any(['#17181b', '#6b3a22', '#a8242c', '#2f4f8a', '#b8914a', '#17181b']); c.lineWidth = 3; const sun = rand() < 0.4; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(X + s * 10, Y, 8, 6.5, 0, 0, 7); c.fillStyle = sun ? 'rgba(25,24,30,.85)' : 'rgba(190,220,236,.6)'; c.fill(); c.stroke(); } c.beginPath(); c.moveTo(X - 3, Y - 1); c.lineTo(X + 3, Y - 1); c.stroke(); } } }],
  guitars: [380, 300, (c, w, h) => { R(c, 0, 0, w, h, '#8a6a48'); for (let y = 0; y < h; y += 14) { R(c, 0, y, w, 3, 'rgba(0,0,0,.45)'); R(c, 0, y + 3, w, 2, 'rgba(255,255,255,.14)'); } ['#b5712f', '#1b1b1f', '#d9a050', '#a3202a', '#6b3a1c', '#e8dfc8'].forEach((f, i) => guitar(c, 36 + i * 62, 212 + (i % 2) * 22, 1.2, f, i % 2 === 1)); }],
  audio: [380, 380, shelves(4, '#2a2c30', '#4a4540', (c, x, y, h) => { const q = rand(); if (q < 0.34) { c.save(); c.translate(x, y - h * 0.86); box([[0.5, 0.66, 0.36]])(c, 48, h * 0.86); c.restore(); return 54; } if (q < 0.7) { const w = 88, t = 26; for (let k = 0; k < 2; k++) { const Y = y - (k + 1) * (t + 2); R(c, x, Y, w, t, k ? '#24262a' : '#b9bdc2'); for (let j = 0; j < 5; j++) O(c, x + 12 + j * 11, Y + 13, 4, 4, k ? '#8f959c' : '#33363b'); R(c, x + 66, Y + 7, 16, 9, '#58d0f0'); } return 96; } const X = x + 20; c.strokeStyle = any(['#17181b', '#e4e4e0', '#a8242c']); c.lineWidth = 6; c.beginPath(); c.arc(X, y - 34, 17, 3.1, 6.3); c.stroke(); for (const s of [-1, 1]) O(c, X + s * 17, y - 25, 7, 12, '#1d1e22'); R(c, X - 3, y - 12, 6, 12, '#8f949a'); return 48; })],
  pa: [128, 226, box([[0.5, 0.63, 0.4]])], tower: [92, 214, box([[0.5, 0.42, 0.34], [0.5, 0.72, 0.34]])], sub: [160, 168, box([[0.5, 0.5, 0.42]], false)],
  rack: [120, 200, (c, w, h) => { R(c, 0, 0, w, h, '#17181b'); for (let k = 0; k < 7; k++) { const y = 8 + k * 27; R(c, 7, y, w - 14, 23, k % 3 ? '#2a2d32' : '#a9adb3'); for (let q = 0; q < 6; q++) O(c, 18 + q * 11, y + 12, 3.6, 3.6, k % 3 ? '#c3c7cc' : '#2a2c30'); for (let q = 0; q < 4; q++) R(c, 86 + q * 6, y + 7, 4, 10, ['#46e07a', '#46e07a', '#f0c63a', '#f04a3a'][q]); } }],
  mixer: [260, 92, (c, w, h) => { P(c, [10, 0, w - 10, 0, w, h, 0, h], '#24272c'); for (let q = 0; q < 17; q++) { const x = 16 + q * 13.6; for (let k = 0; k < 4; k++) O(c, x, 10 + k * 10, 3.2, 3.2, ['#e8574a', '#4a9fe0', '#e6e6e2', '#f0c040'][k]); R(c, x - 1, 50, 2, 34, '#0a0b0c'); R(c, x - 4, 56 + rand() * 20, 8, 6, '#dfe2e5'); } }],
  keys: [280, 58, (c, w, h) => { R(c, 0, 0, w, h, '#1b1c20'); R(c, 100, 6, 60, 13, '#6fc7ea'); for (let q = 0; q < 28; q++) { R(c, 7 + q * 9.5, 24, 8.7, 31, '#f6f5f0'); if (![2, 6].includes(q % 7)) R(c, 13.3 + q * 9.5, 24, 5.6, 19, '#141417'); } }],
  spots: [360, 96, (c, w) => { R(c, 0, 8, w, 6, '#9a9ea4'); [['#ff4a3c'], ['#3fa0ff'], ['#54e070'], ['#ffd23a'], ['#c85cff']].forEach(([f], i) => { const x = 38 + i * 71; R(c, x - 3, 12, 6, 14, '#5a5d62'); O(c, x, 52, 27, 27, '#1a1b1e'); const g = c.createRadialGradient(x, 52, 2, x, 52, 22); g.addColorStop(0, '#fff'); g.addColorStop(0.4, f); g.addColorStop(1, '#1a1b1e'); O(c, x, 52, 22, 22, g); }); }],
  mic: [70, 300, (c, w, h) => { R(c, 33, 40, 4, h - 52, '#2c2e33'); O(c, 35, h - 8, 28, 7, '#1d1e21'); c.save(); c.translate(35, 40); c.rotate(-0.6); R(c, -4, 0, 8, 30, '#24262a'); O(c, 0, -3, 9, 10, '#a9adb3'); c.restore(); }],
  drums: [300, 230, (c) => { O(c, 150, 158, 66, 66, '#8c1f2a'); O(c, 150, 158, 57, 57, '#efece4'); T(c, 'GSP', 150, 160, 34, '#1b1c20'); for (const [x, y, w] of [[96, 78, 44], [168, 78, 44], [22, 130, 56], [226, 118, 58]]) { R(c, x, y, w, w * 0.75, fade(c, x, 0, x + w, 0, '#5c121a', '#c23a46', '#5c121a')); R(c, x - 2, y - 3, w + 4, 6, '#d5d8dc'); R(c, x - 2, y + w * 0.72, w + 4, 5, '#b9bdc2'); } for (const [x, y] of [[48, 44], [250, 34]]) { R(c, x - 1.5, y, 3, 184, '#9a9ea4'); O(c, x, y, 44, 7, '#d9b04a'); O(c, x, y - 2, 12, 4, '#f3d886'); } }],
  tv: [250, 160, (c, w, h) => { screen(c, 0, 0, w, h - 10, 0); R(c, w * 0.35, h - 10, w * 0.3, 10, '#2a2c30'); }], tv2: [220, 140, (c, w, h) => { screen(c, 0, 0, w, h - 8, 1); R(c, w * 0.35, h - 8, w * 0.3, 8, '#2a2c30'); }],
  washer: [114, 160, (c, w, h) => { R(c, 0, 0, w, h, fade(c, 0, 0, w, 0, '#e2e5e7', '#fbfbfb', '#d3d7da')); R(c, 0, 0, w, 25, '#e9ebec'); O(c, 82, 13, 8, 8, '#a9aeb3'); R(c, 40, 8, 26, 10, '#22303a'); O(c, w / 2, 92, 41, 41, '#b3b8bd'); O(c, w / 2, 92, 34, 34, '#2b3640'); O(c, w / 2 - 9, 82, 16, 13, 'rgba(190,215,230,.35)'); }],
  fridge: [120, 340, (c, w, h) => { R(c, 0, 0, w, h, fade(c, 0, 0, w, 0, '#9ea4a9', '#dfe3e5', '#a9afb4')); R(c, 0, h * 0.36, w, 3, '#5a6066'); for (const y of [h * 0.18, h * 0.42]) R(c, 10, y, 6, 48, '#6b7177'); }],
  desk: [340, 190, (c, w, h) => { R(c, 0, 92, w, 11, '#a87848'); R(c, 8, 103, 86, h - 103, '#94683d'); for (const y of [112, 138, 164]) { R(c, 14, y, 74, 21, '#b0824f'); R(c, 42, y + 8, 18, 3, '#e0e0dc'); } R(c, w - 16, 103, 10, h - 103, '#94683d'); screen(c, 130, 22, 92, 58, 2); R(c, 170, 80, 12, 12, '#33363b'); R(c, 252, 66, 46, 26, '#efece4'); c.fillStyle = '#26282d'; c.beginPath(); c.roundRect(196, 34, 74, 96, 12); c.fill(); }],
  table: [250, 170, (c, w, h) => { for (const [x, s] of [[34, 1], [216, -1]]) { R(c, x - 24, 30, 48, 62, '#6b3f26'); R(c, x - 24, 90, 48, 9, '#4d2c1a'); for (const q of [-21, 17]) R(c, x + q, 98, 4, h - 100, '#2a1a12'); void s; } O(c, w / 2, 62, 58, 9, '#a87a4c'); R(c, w / 2 - 4, 66, 8, h - 76, '#24201d'); O(c, w / 2, h - 7, 34, 6, '#24201d'); R(c, w / 2 - 26, 46, 14, 12, '#f6f3ec'); R(c, w / 2 + 8, 40, 9, 18, 'rgba(210,140,60,.9)'); }],
  lamps: [340, 110, (c, w) => { for (let q = 0; q < 4; q++) { const x = 42 + q * 85; R(c, x - 1, 0, 2, 60, '#17130f'); P(c, [x - 24, 88, x + 24, 88, x + 9, 58, x - 9, 58], '#2b2320'); O(c, x, 90, 15, 8, '#ffe0a0'); } void w; }],
  jewels: [300, 150, (c, w, h) => { R(c, 0, 118, w, h - 118, '#2a2430'); for (let q = 0; q < 4; q++) { const x = 40 + q * 73; c.fillStyle = q % 2 ? '#f1ece2' : '#2a2a30'; c.beginPath(); c.moveTo(x - 9, 24); c.lineTo(x + 9, 24); c.quadraticCurveTo(x + 10, 52, x + 30, 60); c.lineTo(x + 26, 118); c.lineTo(x - 26, 118); c.lineTo(x - 30, 60); c.quadraticCurveTo(x - 10, 52, x - 9, 24); c.fill(); c.strokeStyle = q % 2 ? '#d0a03a' : '#e6edf2'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, 52, 15, 26, 0, 0.3, 2.85); c.stroke(); O(c, x, 80, 5, 6, q % 2 ? '#a8242c' : '#4a8fd0'); } for (let q = 0; q < 14; q++) O(c, 14 + q * 21, 126, 4, 3, any(['#f0d070', '#eef3f6'])); }],
  counter: [380, 150, (c, w, h) => { R(c, 0, 0, w, h, fade(c, 0, 0, 0, h, '#f1efe9', '#c9c5bb')); R(c, 0, 0, w, 10, '#8f7450'); for (let x = 0; x < w; x += 76) R(c, x, 10, 2, h, 'rgba(0,0,0,.2)'); }],
  pastry: [380, 170, (c, w, h) => { R(c, 0, 0, w, h, '#d8c7a6'); R(c, 6, 6, w - 12, 100, '#fdf3dc'); for (const y of [54, 100]) { for (let x = 16; x < w - 40; x += 36) { const f = any(['#c98a45', '#7a3f1e', '#f0d9ac', '#e39aa8', '#a8662c']); round(c, x + 14, y - 10, 15, 10, f); O(c, x + 11, y - 15, 6, 3, 'rgba(255,255,255,.45)'); } R(c, 6, y, w - 12, 4, '#b9c4c8'); } }],
  rates: [230, 250, (c, w, h) => { R(c, 0, 0, w, h, '#101418'); R(c, 0, 0, w, 40, '#1f4fa6'); T(c, 'EXCHANGE', w / 2, 21, 27, '#fff'); [['EUR', '#2f5fc0'], ['USD', '#3a7a4a'], ['CHF', '#c0302a'], ['GBP', '#7a3a8a'], ['TRY', '#c04a2a']].forEach(([t, f], i) => { const y = 60 + i * 38; R(c, 12, y - 11, 30, 22, f); T(c, t, 74, y, 22, '#f2f2ee'); for (const x of [138, 196]) { R(c, x - 24, y - 12, 48, 24, '#1c0b08'); T(c, '88.8', x, y + 1, 21, '#ff4a2e'); } }); }],
  plant: [120, 220, (c, w, h) => { P(c, [36, h - 52, 84, h - 52, 76, h, 44, h], '#8a5a44'); for (let q = 0; q < 30; q++) { const a = -Math.PI / 2 + (rand() - 0.5) * 2.4, l = 60 + rand() * 95; c.save(); c.translate(w / 2, h - 54); c.rotate(a); c.fillStyle = any(['#2f6b3a', '#3f8a4a', '#24562e', '#5a9a50']); c.beginPath(); c.ellipse(l * 0.55, 0, l * 0.5, 7, 0, 0, 7); c.fill(); c.restore(); } }],
  paper: [380, 300, (c, w, h) => { for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) { const X = x * 95 + rand() * 6 - 3, Y = y * 100 + rand() * 6 - 3; R(c, X, Y, 98, 103, any(['#c9b491', '#bfa983', '#d3c09d'])); P(c, [X, Y, X + 98, Y + 30 + rand() * 60, X + 98, Y + 103, X, Y + 90], 'rgba(90,70,40,.1)'); R(c, X, Y, 98, 1.5, 'rgba(70,50,30,.4)'); } void w; void h; }],
  photos: [330, 240, (c, w, h) => { for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) { const a = x * 66 + 5, b = y * 80 + 5, W = 56, H = 70, face = (x + y) % 2 === 0; R(c, a, b, W, H, any(['#2a2320', '#c9a24a', '#f2efe8', '#6a4a34'])); R(c, a + 4, b + 4, W - 8, H - 8, any(face ? ['#c8d6df', '#e4d3c0', '#b9c7a8', '#e8dfe6'] : ['#8fc0e0', '#e8b27a', '#a9cfe6'])); if (face) { c.fillStyle = any(['#3f5f8f', '#a33a3a', '#f4f1ea', '#2f6a4a']); c.beginPath(); c.ellipse(a + W / 2, b + H - 4, 19, 20, 0, Math.PI, 0); c.fill(); c.fillStyle = any(['#3a2a20', '#7a4e2a', '#1f1a18']); c.beginPath(); c.arc(a + W / 2, b + 27, 13, 0, 7); c.fill(); c.fillStyle = any(['#f0c8a4', '#e2b088']); c.beginPath(); c.ellipse(a + W / 2, b + 31, 9, 11, 0, 0, 7); c.fill(); } else { P(c, [a + 4, b + 48, a + 22, b + 22, a + 36, b + 40, a + 44, b + 30, a + W - 4, b + 46, a + W - 4, b + H - 4, a + 4, b + H - 4], '#4f7d4a'); } } }],
  sale: [230, 56, (c, w, h) => { R(c, 0, 0, w, h, '#c81f2a'); T(c, 'РАСПРОДАЖБА', w / 2, h / 2 + 1, 27, '#fff', w - 14); }], fresh: [230, 40, (c, w, h) => T(c, 'НОВА КОЛЕКЦИЈА', w / 2, h / 2, 23, '#f6f4ee', w - 6)], rent: [180, 110, (c, w, h) => { R(c, 0, 0, w, h, '#f4e23a'); T(c, 'СЕ ИЗДАВА', w / 2, h / 2, 27, '#17171a', w - 12); }],
  hours: [66, 88, (c, w, h) => { R(c, 0, 0, w, h, 'rgba(250,250,248,.94)'); T(c, 'ОТВОРЕНО', w / 2, 14, 11, '#1f7a3a', w - 6); for (let q = 0; q < 5; q++) { R(c, 8, 30 + q * 10, 20, 3, '#6a6d72'); R(c, 36, 30 + q * 10, 22, 3, '#2a2c30'); } }],
  cross: [120, 120, (c) => { R(c, 40, 4, 40, 112, '#13a04c'); R(c, 4, 40, 112, 40, '#13a04c'); R(c, 48, 12, 24, 96, '#e9fff0'); R(c, 12, 48, 96, 24, '#e9fff0'); }],
  wall: [128, 128, (c, w, h) => { R(c, 0, 0, w, h, fade(c, 0, 0, 0, h, '#b9b9b9', '#ffffff', '#e2e2e2', '#8f8f8f')); }], white: [32, 32, (c, w, h) => R(c, 0, 0, w, h, '#fff')],
  boards: [256, 128, (c, w, h) => { for (let y = 0; y < 8; y++) for (let x = -1; x < 3; x++) { R(c, x * 110 + (y % 3) * 40, y * 16, 109, 15, any(['#8d6a48', '#9a7650', '#84603f', '#a37f58'])); } R(c, 0, 0, w, h, 'rgba(40,24,10,.12)'); }], tiles: [128, 128, (c, w, h) => { R(c, 0, 0, w, h, '#8f8d88'); for (const x of [0, 64]) for (const y of [0, 64]) R(c, x + 1, y + 1, 62, 62, any(['#c9c6be', '#c2bfb7', '#d0cdc5'])); }],
  ceiling: [256, 128, (c, w, h) => { R(c, 0, 0, w, h, '#a9a69e'); for (const x of [34, 150]) { R(c, x - 6, 34, 84, 60, '#d5d2c8'); R(c, x, 40, 72, 48, '#ffffff'); } }],
};

const W = 2048, where = new Map<string, [number, number, number, number]>();
const HIGH = (() => { let x = 0, y = 0, row = 0; for (const [n, [w, h]] of Object.entries(GOODS).sort((a, b) => b[1][1] - a[1][1])) { if (x + w + 4 > W) { x = 0; y += row; row = 0; } where.set(n, [x + 2, y + 2, w, h]); x += w + 4; row = Math.max(row, h + 4); } return Math.ceil((y + row) / 64) * 64; })();
export const SHEET = { w: W, h: HIGH };
export function paintGoods(c: C) { seed = 5; for (const [n, [w, h, draw]] of Object.entries(GOODS)) { const [x, y] = where.get(n)!; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(c, w, h); c.restore(); } }
const uv = (n: string): UV => { const [x, y, w, h] = where.get(n)!, e = n === 'white' ? 8 : 0.7; return [(x + e) / W, 1 - (y + h - e) / HIGH, (x + w - e) / W, 1 - (y + e) / HIGH]; };

/* ---------- the rooms ---------- */
interface Hole { s0: number; y0: number; s1: number; y1: number }
const DEEP = 2.1, SCALE = 190;
/** Puts things into one room: s along the window from its left, d metres behind the glass, y from the floor. */
class Room {
  readonly w: number; readonly h: number;
  constructor(private q: Shape, private side: Side, private o: Hole, readonly rand: () => number) { this.w = o.s1 - o.s0; this.h = o.y1 - o.y0; }
  private p(s: number, y: number, d: number): V3 { return this.side.p(this.o.s0 + s, this.o.y0 + y, -0.14 - d); }
  one<T>(l: readonly T[]) { return l[Math.floor(this.rand() * l.length)]; }
  shell(wall: string, floor: 'boards' | 'tiles', tint = '#ffffff') {
    const { q, w, h } = this, D = DEEP, p = (s: number, y: number, d: number) => this.p(s, y, d);
    q.tint(wall); q.quad(p(0, 0, D), p(w, 0, D), p(w, h, D), p(0, h, D), uv('wall')); q.quad(p(0, 0, 0), p(0, 0, D), p(0, h, D), p(0, h, 0), uv('wall')); q.quad(p(w, 0, D), p(w, 0, 0), p(w, h, 0), p(w, h, D), uv('wall'));
    q.tint(tint); q.quad(p(0, 0, 0), p(w, 0, 0), p(w, 0, D), p(0, 0, D), uv(floor)); q.tint('#ffffff'); q.quad(p(0, h, D), p(w, h, D), p(w, h, 0), p(0, h, 0), uv('ceiling'));
  }
  /** A flat thing; size 1 is its natural size. Cut off nowhere: too wide things are made narrower. */
  card(n: string, s: number, d: number, y = 0, size = 1, tint = '#ffffff') { const [, , W0, H0] = where.get(n)!, k = Math.min(size / SCALE, (this.h - y - 0.02) / H0, this.w / W0), w = W0 * k, h = H0 * k, a = Math.max(0, Math.min(this.w - w, s - w / 2)); this.q.tint(tint).quad(this.p(a, y, d), this.p(a + w, y, d), this.p(a + w, y + h, d), this.p(a, y + h, d), uv(n)); }
  /** A box with a picture on its front. */
  block(n: string, s: number, d: number, y: number, size: number, deep: number, sides: string) { const [, , W0, H0] = where.get(n)!, w = (W0 * size) / SCALE, h = (H0 * size) / SCALE; this.solid(Math.max(0.02, Math.min(this.w - w - 0.02, s - w / 2)), d, y, w, h, deep, sides, n); }
  solid(a: number, d: number, y: number, w: number, h: number, deep: number, c: string, n = 'white') {
    const p = (s: number, u: number, v: number) => this.p(a + s, y + u, d + v), q = this.q, W1 = uv('white'); q.tint(n === 'white' ? c : '#ffffff').quad(p(0, 0, 0), p(w, 0, 0), p(w, h, 0), p(0, h, 0), uv(n)); const t = new THREE.Color(c);
    q.color = [t.r * 1.15, t.g * 1.15, t.b * 1.15]; q.quad(p(0, h, 0), p(w, h, 0), p(w, h, deep), p(0, h, deep), W1); q.color = [t.r * 0.7, t.g * 0.7, t.b * 0.7]; q.quad(p(0, 0, deep), p(0, 0, 0), p(0, h, 0), p(0, h, deep), W1); q.quad(p(w, 0, 0), p(w, 0, deep), p(w, h, deep), p(w, h, 0), W1);
  }
  /** Shelves along the back and, if wanted, along the sides. */
  back(names: string[], top = 2.05, ends = true) {
    const n = Math.max(1, Math.round(this.w / 1.9)), h = Math.min(top, this.h - 0.1), w = this.w / n; this.q.tint('#ffffff');
    for (let k = 0; k < n; k++) this.q.quad(this.p(k * w, 0.02, DEEP - 0.05), this.p((k + 1) * w, 0.02, DEEP - 0.05), this.p((k + 1) * w, h, DEEP - 0.05), this.p(k * w, h, DEEP - 0.05), uv(names[k % names.length]));
    if (ends) { const u = uv(names[names.length - 1]), a = 0.55, b = DEEP - 0.06; this.q.tint('#d5d5d5').quad(this.p(0.03, 0.02, a), this.p(0.03, 0.02, b), this.p(0.03, h, b), this.p(0.03, h, a), u); this.q.quad(this.p(this.w - 0.03, 0.02, b), this.p(this.w - 0.03, 0.02, a), this.p(this.w - 0.03, h, a), this.p(this.w - 0.03, h, b), u); }
  }
  /** Spread over the width, one about every `every` metres. */
  row(every: number, put: (s: number, k: number) => void) { const n = Math.max(1, Math.round(this.w / every)); for (let k = 0; k < n; k++) put(((k + 0.5) / n) * this.w + (this.rand() - 0.5) * 0.12, k); }
}
const people = (r: Room, names: string[], size = 0.92) => { const f = Math.floor(r.rand() * names.length); r.row(0.92, (s, k) => { const d = 0.28 + (k % 2) * 0.3; r.solid(s - 0.3, d - 0.18, 0, 0.6, 0.09, 0.4, '#d8d4ca'); r.card(names[(f + k) % names.length], s, d, 0.09, size); }); };
const ROOMS: Record<string, (r: Room) => void> = {
  c: (r) => { r.shell(r.one(['#e6dfd2', '#cfd3d6', '#d9c8b4', '#e9e6e1']), 'boards'); r.back([r.one(['folded', 'shoes']), 'folded'], 1.95); r.row(2, (s, k) => r.card(k % 2 ? 'rail' : 'rail2', s, 1.35, 0.05, 0.98)); people(r, r.rand() < 0.35 ? ['man0', 'man1', 'man2', 'woman2'] : ['woman0', 'woman1', 'man0', 'woman2', 'woman3', 'woman4']); },
  u: (r) => { r.shell('#f3e6c8', 'boards'); r.back(['toys', 'folded'], 1.95); r.row(2, (s) => r.card('railk', s, 1.2, 0.05, 0.98)); const h = [0.12, 0.42, 0.24]; r.row(0.85, (s, k) => { const y = h[k % 3]; r.solid(s - 0.29, 0.22, 0, 0.58, y, 0.42, KIDS[(k * 2 + 1) % 8]); r.card(`kid${k % 3}`, s, 0.4, y, 0.98); }); },
  n: (r) => { r.shell('#f1eeea', 'tiles'); r.back(['toys', 'folded'], 1.95); r.row(2, (s) => r.card('railk', s, 1.3, 0.05, 0.98)); r.row(0.72, (s, k) => { const y = [0.1, 0.34, 0.2][k % 3]; r.solid(s - 0.26, 0.24, 0, 0.52, y, 0.4, k % 2 ? '#c3202a' : '#f4f2ee'); r.card(k % 3 === 2 ? 'woman0' : `santa${k % 2}`, s, 0.42, y, k % 3 === 2 ? 0.86 : 1.05); }); }, // dressed for the holidays
  d: (r) => { r.shell('#3a3b3e', 'boards', '#6a6158'); r.solid(0.3, 1.5, 0, r.w * 0.5, 0.95, 0.4, '#4f4a44'); r.row(1.3, (s, k) => r.card(['woman2', 'woman4', 'woman1'][k % 3], s, 0.9 + (k % 2) * 0.3, 0.05, 0.92, '#a9a9a9')); }, // the dressmaker's, dark
  h: (r) => { r.shell('#e3ddd0', 'tiles'); r.back(['shoes'], 2.05); r.solid(0.1, 0.3, 0, r.w - 0.2, 0.34, 0.5, '#efece4'); r.card('shoes', r.w / 2, 0.98, 0, 0.62); },
  a: (r) => { // what a shop for sound and light has: loudspeakers in towers, guitars on the wall, a desk with mixers, lamps on a bar
    r.shell('#8f8579', 'boards', '#b9a994'); r.back(['guitars', 'audio'], 2.1); r.card('spots', r.w / 2, 0.75, r.h - 0.5, 1.02);
    r.solid(r.w * 0.3, 1.0, 0, r.w * 0.42, 0.78, 0.5, '#2b2926'); r.card('mixer', r.w * 0.52, 0.99, 0.78, 0.86); r.card('keys', r.w * 0.52, 0.97, 0.44, 0.8);
    r.block('sub', 0.5, 0.42, 0, 0.94, 0.5, '#17181a'); r.block('pa', 0.5, 0.45, 0.84, 0.92, 0.42, '#17181a'); r.block('sub', r.w - 0.5, 0.5, 0, 0.94, 0.5, '#17181a'); r.block('tower', r.w - 0.52, 0.55, 0.84, 0.95, 0.38, '#17181a');
    r.card('drums', r.w * 0.5, 0.36, 0, 0.62); r.card('mic', r.w * 0.27, 0.3, 0, 0.95); if (r.w > 2.4) r.block('rack', r.w * 0.76, 0.62, 0, 0.72, 0.4, '#17181a'); },
  g: (r) => { r.shell('#f4f6f7', 'tiles'); r.back(['glasses'], 2.1); r.row(1.1, (s, k) => { r.solid(s - 0.25, 0.3, 0, 0.5, k % 2 ? 0.62 : 0.85, 0.35, '#ffffff'); r.card('glasses', s, 0.31, k % 2 ? 0.62 : 0.85, 0.24); }); },
  j: (r) => { r.shell('#5b5460', 'boards'); r.back(['beauty'], 1.9, false); r.solid(0.08, 0.2, 0, r.w - 0.16, 0.7, 0.55, '#332d3a'); r.row(1.5, (s) => r.card('jewels', s, 0.34, 0.7, 0.92)); },
  i: (r) => { r.shell('#dde3e8', 'tiles'); r.back(['computers'], 2.05); r.solid(0.1, 0.35, 0, r.w - 0.2, 0.7, 0.5, '#f0f2f4'); r.row(1.2, (s, k) => r.card(k % 2 ? 'tv2' : 'tv', s, 0.5, 0.7, 0.62)); },
  y: (r) => { r.shell('#c9d3e2', 'tiles'); r.card('rates', r.w * 0.24, 0.12, 0.75, 0.95); r.solid(r.w * 0.44, 0.9, 0, r.w * 0.54, 1.02, 0.3, '#24488c'); r.card('files', r.w * 0.72, 1.95, 0.2, 0.9); r.card('desk', r.w * 0.72, 1.3, 0.35, 0.8); },
  q: (r) => { r.shell('#f6e9ec', 'tiles'); r.back(['beauty'], 2.05); r.solid(0.12, 0.35, 0, r.w - 0.24, 0.5, 0.4, '#ffffff'); r.row(1, (s) => r.card('beauty', s, 0.45, 0.5, 0.34)); },
  t: (r) => { r.shell('#e9e2d2', 'boards'); r.back(['home'], 2.05); r.row(1.3, (s, k) => r.card(k % 2 ? 'home' : 'folded', s, 0.7 + (k % 2) * 0.2, 0, 0.52)); },
  m: (r) => { r.shell('#e4e2d8', 'tiles'); r.back(['food'], 2.05); r.row(1.5, (s) => r.card('food', s, 0.95, 0, 0.62)); },
  p: (r) => { r.shell('#eef5f1', 'tiles'); r.back(['pills'], 2.05); r.solid(0.3, 1.15, 0, r.w - 0.6, 0.95, 0.4, '#f7f9f8'); r.card('cross', r.w * 0.5, 1.1, 1.2, 0.8); r.row(1.2, (s) => r.card('pills', s, 0.35, 0, 0.3)); },
  f: (r) => { r.shell('#efeae0', 'boards'); r.back(['photos'], 2.05); r.row(1.3, (s) => r.card('photos', s, 1.15, 0.35, 0.85)); r.solid(0.1, 0.25, 0, r.w - 0.2, 0.34, 0.4, '#5a4032'); }, // framed pictures
  o: (r) => { r.shell(r.one(['#dcdfe0', '#e6e0d3']), 'boards'); r.back(['files'], 1.7, false); r.card('desk', r.w * 0.45, 1.1, 0, 0.98); r.card('plant', r.w - 0.4, 0.4, 0, 0.95); },
  k: (r) => { r.shell('#7a5a42', 'boards'); r.back(['drinks'], 1.9, false); r.solid(0.2, 1.45, 0, r.w - 0.4, 1.0, 0.3, '#4a2f1e'); r.row(1.7, (s) => r.card('lamps', s, 0.9, r.h - 0.62, 0.98)); r.row(1.5, (s, k) => r.card('table', s, 0.35 + (k % 2) * 0.4, 0, 0.92)); },
  b: (r) => { r.shell('#ecd3a6', 'tiles'); r.back(['bread'], 2.05); r.row(2, (s) => r.card('pastry', s, 0.6, 0.12, 1)); },
  e: (r) => { r.shell('#d3dae0', 'tiles'); r.back(['computers'], 1.9, false); r.block('fridge', 0.4, 1.3, 0, 0.95, 0.5, '#b9bec2'); r.row(0.72, (s, k) => { if (k) r.block('washer', s, 0.8, 0, 0.98, 0.5, '#dfe2e4'); }); r.card('tv', r.w * 0.62, 0.5, 1.12, 0.85); },
  x: (r) => { r.shell('#a29c90', 'boards', '#8d8678'); },
};
/** Letters that have no light on. */
const SHUT = 'x';

export class Shops {
  readonly rooms = new Shape(); readonly panes = new Shape(); readonly frames = new Shape(); readonly decals = new Shape();
  /** One bay: the room, then frames and glass. door: with a glass door on its left. */
  add(side: Side, o: Hole, kind: string, frame: string, door: boolean, rand: () => number) {
    const r = new Room(this.rooms, side, o, rand), w = o.s1 - o.s0, f = this.frames.tint(frame), z = -0.12, t = 0.055; (ROOMS[kind] ?? ROOMS.c)(r);
    const bar = (s0: number, y0: number, s1: number, y1: number, out = 0.03) => side.box(f, s0, y0, s1, y1, z - 0.03, z + out);
    bar(o.s0, o.y0, o.s1, o.y0 + t); bar(o.s0, o.y1 - t, o.s1, o.y1); bar(o.s0, o.y0, o.s0 + t, o.y1); bar(o.s1 - t, o.y0, o.s1, o.y1);
    const e = door ? Math.min(o.s1, o.s0 + Math.max(1, Math.min(1.15, w * 0.45))) : o.s0, rest = o.s1 - e, high = Math.min(o.y1 - 0.15, o.y0 + 2.12);
    if (door) { // its own frame, a kick plate, a long handle and a mat
      bar(e - t, o.y0, e, o.y1); bar(o.s0, high, e, high + t); bar(o.s0 + t, o.y0, o.s0 + t + 0.07, high, 0.045); bar(e - t - 0.07, o.y0, e - t, high, 0.045); bar(o.s0 + t, o.y0, e - t, o.y0 + 0.2, 0.045); bar(o.s0 + t, high - 0.08, e - t, high, 0.045);
      this.frames.tint('#c9ccd0').pipe(side.p(e - 0.2, o.y0 + 0.75, z + 0.1), side.p(e - 0.2, o.y0 + 1.45, z + 0.1), 0.016, 0.016, 6); for (const y of [0.8, 1.4]) this.frames.pipe(side.p(e - 0.2, o.y0 + y, z + 0.1), side.p(e - 0.2, o.y0 + y, z), 0.012, 0.012, 5); side.box(this.frames.tint('#2b2a2a'), o.s0 + 0.1, o.y0 - 0.01, e - 0.1, o.y0 + 0.02, 0.05, 0.55, 'ftbs');
      this.stick(side, 'hours', (o.s0 + e) / 2 - 0.2, o.y0 + 1.35, 0.17); f.tint(frame);
    }
    const n = Math.max(1, Math.round(rest / 1.7)); for (let k = 1; k < n; k++) bar(e + (rest * k) / n - 0.022, o.y0, e + (rest * k) / n + 0.022, o.y1);
    this.panes.tint('#ffffff'); side.rect(this.panes, o.s0, o.y0, o.s1, o.y1, z, [0, 0, 1, 1]);
    if (kind === 'x') { let s = e; while (s < o.s1 - 0.1) { const g = Math.min(1.6, o.s1 - s); this.stick(side, 'paper', s + g / 2, o.y0, g, Math.min(o.y1 - o.y0, 1.75), z - 0.02); s += g; } if (rand() < 0.5) this.stick(side, 'rent', e + rest * 0.5, o.y0 + 1.1, 0.7); }
    else if ('cuht'.includes(kind) && rest > 1.3) { const q = rand(); if (q < 0.28) this.stick(side, 'sale', e + rest * 0.5, o.y1 - 0.52, 1.3); else if (q < 0.6) this.stick(side, 'fresh', e + rest * 0.5, o.y1 - 0.42, 1.2); }
    return SHUT.includes(kind);
  }
  /** Foil on the glass, around s, from y up. */
  private stick(side: Side, n: string, s: number, y: number, w: number, h = 0, o = -0.112) { const [, , W0, H0] = where.get(n)!; side.rect(this.decals.tint('#ffffff'), s - w / 2, y, s + w / 2, y + (h || (w * H0) / W0), o, uv(n)); }

  finish(quick: boolean) {
    const k = quick ? 0.5 : 1, tex = drawn(W * k, HIGH * k, (c) => { c.scale(k, k); paintGoods(c); });
    // Lit from the inside, by day as well, or one would look into black holes
    const inner = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#fff1dc', emissiveIntensity: 0, vertexColors: true, alphaTest: 0.5, roughness: 0.75, envMapIntensity: 0.35 });
    inner.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;'); };
    const glass = new THREE.MeshStandardMaterial({ color: '#0d1418', transparent: true, depthWrite: false, roughness: 0.075, metalness: 0, envMapIntensity: 1.08 });
    glass.onBeforeCompile = (s) => { // clear from the front, a mirror from the side
      // Straight alpha also attenuates the already Fresnel-weighted reflection.
      // Preserve it while letting the existing display room show through.
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        float edge = 1. - saturate(abs(dot(normalize(vViewPosition), normal)));
        diffuseColor.a = mix(.14, .92, edge * edge * edge * edge * edge);
        outgoingLight = totalDiffuse + totalSpecular * (.76 / diffuseColor.a);
        #include <opaque_fragment>`);
    };
    const pane = this.panes.mesh(glass, false, false); pane.renderOrder = 2;
    return { inner, meshes: [this.rooms.mesh(inner, false), this.decals.mesh(inner, false), this.frames.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.31, metalness: 0.55, side: THREE.DoubleSide }), false), pane] };
  }
}
