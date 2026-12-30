/** What lies in the pan, from pale to black, and how it sounds. Drawn in a square of 200 by 200. */
import { ashes, DISHES, HALF, wide } from '../shared/kitchen.js';
type C = CanvasRenderingContext2D; type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB, css = (c: RGB, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;

/* ---------- how done it is ---------- */
/** 0 raw, 1 the perfect moment, 2 as good as burnt, 2.5 coal. */
export function doneness(dish: number, rank: number, s: number, side = false) {
  const p = DISHES[dish].s, w = wide(dish, rank), at: [number, number][] = [[0, side ? 0.12 : 0], [p - HALF[2] * w, 0.36], [p - HALF[1] * w, 0.62], [p - HALF[0] * w, 0.88], [p, 1], [p + HALF[0] * w, 1.12], [p + HALF[1] * w, 1.42], [ashes(dish, rank), 2], [ashes(dish, rank) + 2, 2.5]];
  if (s >= at.at(-1)![0]) return 2.5; const i = Math.max(1, at.findIndex(([t]) => t > s)), [a, x] = at[i - 1], [b, y] = at[i]; return x + ((y - x) * (Math.max(0, s) - a)) / (b - a);
}
const STOPS = [0, 0.62, 0.88, 1, 1.12, 1.42, 2, 2.5];
const RAMP: Record<string, RGB[]> = Object.fromEntries(Object.entries({
  dough: ['#f6ecd0', '#f4dda6', '#eebb58', '#e79a22', '#cf7c1c', '#8f4f1c', '#3f2414', '#15100e'], chip: ['#f7f0b8', '#f8e58a', '#f8ce48', '#f3ae1c', '#d98a1a', '#93561c', '#40261a', '#15100e'], meat: ['#ef9c94', '#d98072', '#b9633f', '#9c4a22', '#7d3a1c', '#54281a', '#2b1813', '#120e0d'],
  cheese: ['#fff6cf', '#ffe98f', '#ffd048', '#fdb727', '#e0902a', '#9a5c22', '#46291a', '#17110f'], bean: ['#f3e6c8', '#ecc48e', '#dd8a48', '#cc6426', '#a84c1e', '#6c3218', '#321b13', '#130f0d'], leaf: ['#a9cf62', '#a3b84a', '#a59a34', '#a07f24', '#86601e', '#573c18', '#2a1f14', '#110e0c'],
}).map(([k, l]) => [k, l.map(rgb)]));
const tone = (kind: string, q: number, more = 0): RGB => { q = Math.max(0, Math.min(2.5, q + more)); const i = Math.max(1, STOPS.findIndex((x) => x >= q)), k = (q - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]), l = RAMP[kind]; return l[i].map((v, j) => l[i - 1][j] + (v - l[i - 1][j]) * k) as RGB; };
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- the pictures ---------- */
const disc = (c: C, x: number, y: number, rx: number, ry = rx) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
/** Around the middle; older phones have no roundRect. */
const round = (c: C, w: number, h: number, r: number) => { const x = w / 2, y = h / 2; r = Math.min(r, x, y); c.beginPath(); c.moveTo(-x + r, -y); c.arcTo(x, -y, x, y, r); c.arcTo(x, y, -x, y, r); c.arcTo(-x, y, -x, -y, r); c.arcTo(-x, -y, x, -y, r); c.closePath(); };
const slab = (c: C, x: number, y: number, w: number, h: number, r: number, a: number, fill: string, edge: string) => { c.save(); c.translate(x, y); c.rotate(a); round(c, w, h, r); c.fillStyle = fill; c.fill(); c.lineWidth = 2.5; c.strokeStyle = edge; c.stroke(); c.restore(); };
/** Spots that come with the heat. */
const spots = (c: C, q: number, n: number, r: number, seed: number, size = 3.4) => { const a = Math.max(0, Math.min(0.75, (q - 0.55) * 0.9)); if (!a) return; for (let i = 0; i < n; i++) { const t = rnd(seed + i) * 6.283, d = Math.sqrt(rnd(seed + i + 50)) * r; disc(c, 100 + Math.cos(t) * d, 100 + Math.sin(t) * d, size * (0.5 + rnd(seed + i + 90))); c.fillStyle = `rgba(70,32,10,${a})`; c.fill(); } };
const FOOD: ((c: C, q: number, side: boolean) => void)[] = [
  (c, q) => { for (const [x, y, a] of [[76, 88, -0.18], [124, 113, 0.14]]) { slab(c, x, y, 54, 60, 12, a, css(tone('dough', q)), css(tone('dough', q, 0.45))); slab(c, x, y, 36, 41, 7, a + 0.05, css(tone('cheese', q)), css(tone('cheese', q, 0.2))); } spots(c, q, 22, 48, 3); },
  (c, q) => { for (let i = 0; i < 30; i++) { const t = rnd(i) * 6.283, d = Math.sqrt(rnd(i + 40)) * 44; slab(c, 100 + Math.cos(t) * d, 100 + Math.sin(t) * d, 40, 9, 3, rnd(i + 80) * 3.14, css(tone('chip', q, rnd(i + 20) * 0.12 - 0.06)), css(tone('chip', q, 0.4))); } },
  (c, q, side) => { [0, 1, 2, 3, 4].forEach((i) => { const y = 60 + i * 20; slab(c, 100 + (i % 2 ? 5 : -5), y, 84, 16, 8, 0, css(tone('meat', q, i % 2 ? 0.04 : -0.03)), css(tone('meat', q, 0.5))); const a = side ? 0.85 : Math.max(0, Math.min(0.8, q - 0.4)); c.strokeStyle = `rgba(35,16,8,${a})`; c.lineWidth = 3.5; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(97 + k * 16, y - 7); c.lineTo(103 + k * 16, y + 7); c.stroke(); } }); },
  (c, q) => { for (const s of [-1, 1]) { c.save(); c.translate(100 + s * 27, 100); c.rotate(0.12); c.beginPath(); c.moveTo(0, -58); c.quadraticCurveTo(33, 0, 0, 58); c.quadraticCurveTo(-33, 0, 0, -58); c.fillStyle = css(tone('dough', q)); c.fill(); c.lineWidth = 3; c.strokeStyle = css(tone('dough', q, 0.4)); c.stroke(); disc(c, 0, 0, 10, 38); c.fillStyle = css(tone('cheese', q, -0.1)); c.fill(); disc(c, 0, -2, 6); c.fillStyle = q > 1.8 ? '#1a1210' : '#ffb51f'; c.fill(); c.restore(); } spots(c, q, 26, 50, 7, 2.4); },
  (c, q) => { disc(c, 100, 100, 59); c.fillStyle = css(tone('dough', q)); c.fill(); c.lineWidth = 3; c.strokeStyle = css(tone('dough', q, 0.4)); c.stroke(); disc(c, 100, 100, 50); c.fillStyle = q > 1.9 ? css(tone('meat', q)) : '#bb3a1e'; c.fill(); disc(c, 100, 100, 46); c.fillStyle = css(tone('cheese', q)); c.fill(); for (let i = 0; i < 9; i++) { const t = i * 0.7, d = i ? 31 : 0; disc(c, 100 + Math.cos(t) * d, 100 + Math.sin(t) * d, 8, 6); c.fillStyle = css(tone(i % 3 ? 'meat' : 'leaf', q, 0.1)); c.fill(); } c.strokeStyle = css(tone('dough', q, 0.35), 0.55); c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 4; c.beginPath(); c.moveTo(100 - Math.cos(t) * 50, 100 - Math.sin(t) * 50); c.lineTo(100 + Math.cos(t) * 50, 100 + Math.sin(t) * 50); c.stroke(); } spots(c, q, 20, 46, 11, 2.6); },
  (c, q) => { disc(c, 100, 100, 58); c.fillStyle = css(tone('cheese', q * 0.86)); c.fill(); for (let i = 0; i < 90; i++) { const t = rnd(i) * 6.283, d = Math.sqrt(rnd(i + 40)) * 53; slab(c, 100 + Math.cos(t) * d, 100 + Math.sin(t) * d, 8, 3.5, 2, rnd(i + 9) * 3, css(tone('dough', q * 0.8, -0.05)), 'rgba(90,60,20,.18)'); } for (const [x, y, a] of [[82, 84, 0.5], [120, 92, -0.4], [98, 124, 0.1]]) slab(c, x, y, 44, 25, 12, a, css(tone('dough', q, 0.1)), css(tone('dough', q, 0.6))); spots(c, q, 18, 40, 21, 2.8); },
  (c, q) => { disc(c, 100, 100, 58); c.fillStyle = css(tone('bean', q, 0.12)); c.fill(); for (let i = 0; i < 70; i++) { const t = rnd(i) * 6.283, d = Math.sqrt(rnd(i + 40)) * 50; slab(c, 100 + Math.cos(t) * d, 100 + Math.sin(t) * d, 14, 9, 4.5, rnd(i + 9) * 3, css(tone('bean', q, rnd(i + 5) * 0.12 - 0.1)), css(tone('bean', q, 0.45), 0.7)); } for (const a of [0.6, -0.7]) slab(c, 100 + a * 26, 98, 52, 11, 5, a, q > 1.8 ? '#201412' : '#a3201a', '#5a1210'); },
  (c, q) => { disc(c, 100, 100, 58); c.fillStyle = css(tone('bean', q, 0.05)); c.fill(); for (let i = 0; i < 9; i++) { const x = 68 + (i % 3) * 32, y = 70 + Math.floor(i / 3) * 30; slab(c, x, y, 29, 24, 11, i % 2 ? 0.15 : -0.12, css(tone('leaf', q)), css(tone('leaf', q, 0.45))); c.strokeStyle = css(tone('leaf', q, 0.5), 0.6); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 10, y + 5); c.quadraticCurveTo(x, y - 7, x + 10, y + 4); c.stroke(); } spots(c, q, 14, 48, 31); },
];
/** One pan as it is now. `q`: how done, `heat`: on the fire, `hint`: how much it glows at the right moment, `t`: seconds, for flames and smoke. */
export function drawPan(c: C, dish: number, q: number, o: { heat: boolean; food: boolean; side: boolean; hint: number; t: number; calm: boolean; flip?: number; shake?: number }) {
  const clay = dish > 5, grill = dish === 2, tray = dish === 3 || dish === 4, { t } = o; c.save(); c.lineJoin = 'round';
  if (o.heat) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, l = (o.calm ? 9 : 7 + 5 * Math.abs(Math.sin(t * 9 + i * 2.3))) * (0.8 + q * 0.2); c.save(); c.translate(100 + Math.cos(a) * 78, 100 + Math.sin(a) * 78); c.rotate(a + Math.PI / 2); c.beginPath(); c.moveTo(-6, 4); c.quadraticCurveTo(-2, -l * 0.5, 0, -l - 4); c.quadraticCurveTo(2, -l * 0.5, 6, 4); c.fillStyle = i % 3 ? '#4aa8ff' : '#ff9d3a'; c.globalAlpha = 0.85; c.fill(); c.restore(); }
  if (o.shake && !o.calm) c.translate(Math.sin(t * 55) * o.shake, Math.cos(t * 47) * o.shake * 0.7);
  if (!clay && !tray) { c.save(); c.translate(100, 100); c.rotate(0.62); slab(c, 90, 0, 44, 15, 7, 0, '#2a2422', '#15110f'); c.restore(); }
  if (clay) for (const s of [-1, 1]) slab(c, 100 + s * 76, 100, 22, 28, 9, 0, '#8d4526', '#4d2110');
  disc(c, 100, 100, 76); c.fillStyle = clay ? '#a9552f' : tray ? '#7b8087' : '#3b3d43'; c.fill(); c.lineWidth = 3; c.strokeStyle = clay ? '#5b2914' : '#17181b'; c.stroke();
  disc(c, 100, 100, 66); const g = c.createRadialGradient(86, 80, 6, 100, 100, 70); g.addColorStop(0, clay ? '#6d3219' : tray ? '#6a6f76' : '#33353a'); g.addColorStop(1, clay ? '#3a1a0d' : tray ? '#43474d' : '#1b1c20'); c.fillStyle = g; c.fill();
  if (o.heat) { disc(c, 100, 100, 66); c.fillStyle = `rgba(255,96,24,${Math.min(0.3, 0.06 + q * 0.12)})`; c.fill(); }
  if (grill) { c.strokeStyle = '#5b5e66'; c.lineWidth = 4; for (let x = -54; x <= 54; x += 13.5) { const h = Math.sqrt(64 * 64 - x * x); c.beginPath(); c.moveTo(100 + x, 100 - h); c.lineTo(100 + x, 100 + h); c.stroke(); } }
  if (o.food) {
    c.save(); if (o.flip !== undefined && o.flip < 1 && !o.calm) { const k = Math.abs(Math.cos(o.flip * Math.PI)), up = 1 + Math.sin(o.flip * Math.PI) * 0.16; c.translate(100, 100 - Math.sin(o.flip * Math.PI) * 22); c.scale(up, up * Math.max(0.06, k)); c.translate(-100, -100); }
    FOOD[dish](c, q, o.side); c.restore();
    // Fat that spits, more and more of it
    if (o.heat && !o.calm && q < 2) for (let i = 0; i < 5 + q * 9; i++) { const k = (t * (1.6 + rnd(i)) + rnd(i + 7)) % 1, seed = i + Math.floor(t * (1.6 + rnd(i)) + rnd(i + 7)) * 13, a = rnd(seed) * 6.283, d = 30 + rnd(seed + 3) * 32; c.globalAlpha = Math.sin(k * 3.14) * 0.8; disc(c, 100 + Math.cos(a) * d, 100 + Math.sin(a) * d, 1.2 + 2.2 * k); c.strokeStyle = '#ffeeb0'; c.lineWidth = 1.3; c.stroke(); } c.globalAlpha = 1;
    // It shines when it is close, the most at the very moment
    const near = q >= 0.62 && q <= 1.42 ? 1 - Math.min(1, Math.abs(q - 1) / (q < 1 ? 0.38 : 0.42)) : 0, shine = near * near * o.hint;
    if (shine > 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; const h = c.createRadialGradient(100, 100, 20, 100, 100, 90); h.addColorStop(0, `rgba(255,214,110,${0.34 * shine})`); h.addColorStop(0.75, `rgba(255,190,60,${0.16 * shine})`); h.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = h; c.fillRect(0, 0, 200, 200); c.restore(); disc(c, 100, 100, 71); c.lineWidth = 7; c.strokeStyle = `rgba(255,229,122,${0.95 * shine})`; c.stroke(); }
    // Steam, then smoke
    const n = o.calm ? 0 : q > 1.25 || !o.heat ? 9 : Math.floor(q * 6); for (let i = 0; i < n; i++) { const k = (t * 0.42 + i / n) % 1, dark = Math.max(0, Math.min(1, (q - 1.15) / 0.7)), v = 235 - 200 * dark, x = 100 + Math.sin(i * 2.4 + k * 3) * (22 + 20 * k), y = 96 - k * 70, r = 14 + 24 * k, f = c.createRadialGradient(x, y, 0, x, y, r), a = (0.2 + 0.45 * dark) * Math.sin(k * 3.14); f.addColorStop(0, `rgba(${v},${v},${v},${a})`); f.addColorStop(1, `rgba(${v},${v},${v},0)`); disc(c, x, y, r); c.fillStyle = f; c.fill(); }
  }
  c.restore();
}
/** Only for beginners: a thin line around the pan, green where it is right. */
export function drawGuide(c: C, dish: number, rank: number, s: number, at = DISHES[dish].s, great = true) {
  const end = ashes(dish, rank), w = wide(dish, rank), a = (x: number) => -Math.PI / 2 + (Math.max(0, Math.min(end, x)) / end) * Math.PI * 2, arc = (x: number, y: number, col: string, l: number) => { c.beginPath(); c.arc(100, 100, 94, a(x), a(y)); c.strokeStyle = col; c.lineWidth = l; c.stroke(); };
  c.save(); arc(0, end, 'rgba(255,255,255,.2)', 5); arc(at - HALF[1] * w, at + HALF[1] * w, '#4f9a55', 7); if (great) arc(at - HALF[0] * w, at + HALF[0] * w, '#8dff9a', 9);
  const k = a(s); disc(c, 100 + Math.cos(k) * 94, 100 + Math.sin(k) * 94, 6.5); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#12101f'; c.stroke(); c.restore();
}

/* ---------- the sounds ---------- */
type Make = (rate: number) => Float32Array<ArrayBuffer>;
const wave = (s: number, f: (t: number, n: number) => number): Make => (rate) => { const out = new Float32Array(Math.floor(rate * s)); for (let i = 0; i < out.length; i++) out[i] = Math.tanh(f(i / rate, Math.random() * 2 - 1)); return out; };
export const SIZZLE = 0.36;
/** A piece of hissing that flows into the next one; `level` 0 to 4: from a whisper to a crackle. */
export const sizzle = (level: number): Make => { let low = 0, pop = 0; const long = SIZZLE * 1.7; return wave(long, (t, n) => { low += (n - low) * (0.75 - level * 0.1); pop = Math.random() < 0.0006 * (1 + level * 1.8) ? 1 : pop * 0.985; return ((n - low) * 0.55 + n * pop * (0.35 + level * 0.12)) * Math.min(1, t / 0.2, (long - t) / 0.2); }); };
export const tssss: Make = (() => { let low = 0; return wave(0.9, (t, n) => { low += (n - low) * 0.5; return (n - low) * 1.1 * Math.min(1, t * 70) * Math.exp(-t * 4.2); }); })();
export const ting = wave(0.8, (t) => 0.3 * (Math.sin(t * 13_195) * Math.exp(-t * 6) + 0.6 * Math.sin(t * 19_790) * Math.exp(-t * 9)));
export const thud = wave(0.2, (t, n) => 0.8 * Math.sin(6.283 * 170 * t) * Math.exp(-t * 32) + 0.25 * n * Math.exp(-t * 90));
export const plate = wave(0.4, (t, n) => 0.4 * Math.sin(6.283 * 1870 * t) * Math.exp(-t * 22) + 0.3 * Math.sin(6.283 * 2930 * t) * Math.exp(-t * 28) + 0.3 * n * Math.exp(-t * 120));
export const sour = wave(0.5, (t) => 0.45 * Math.sin(6.283 * (240 - 170 * t) * t) * Math.exp(-t * 5));
export const alarm = wave(0.7, (t) => (t % 0.24 < 0.13 ? 0.2 * Math.sign(Math.sin(6.283 * 2350 * t)) : 0));
