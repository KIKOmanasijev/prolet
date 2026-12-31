/** Lights and paper in the air, drawn over either picture: rockets, a camera flash, a high five, a gift opening. */
import type { Ctx } from './canvas.js';
import { sparks, type Rocket } from './fireworks.js';
export type Burst = ({ kind: 'rocket' } & Rocket) | { kind: 'flash' | 'clap' | 'paper' | 'heart' | 'tune' | 'coin' | 'smoke' | 'rice'; x: number; y: number; h: number; at: number } | { kind: 'flower'; x: number; y: number; h: number; at: number; /** where it lands, and which of four colours */ tx: number; ty: number; c: number };
export const LASTS = { rocket: 4200, flash: 260, clap: 520, paper: 1300, heart: 2400, tune: 1900, coin: 1100, smoke: 5000, flower: 1000, rice: 1500 };
/** `at` gives the spot on the screen and how many pixels one metre is there, or null when it is out of sight. */
export function drawBursts(c: Ctx, list: Burst[], now: number, at: (x: number, h: number, y: number) => [number, number, number] | null) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const b of list) {
    const t = (now - b.at) / LASTS[b.kind]; if (t < 0 || t > 1) continue;
    if (b.kind === 'rocket') {
      sparks(b, now, (s) => { const q = at(s.x, s.h, s.y); if (!q) return; const r = Math.max(2, q[2] * 0.085); c.globalAlpha = s.a * 0.28; c.fillStyle = `rgb(${s.r * 255 | 0},${s.g * 255 | 0},${s.b * 255 | 0})`; c.fillRect(q[0] - r * 1.6, q[1] - r * 1.6, r * 3.2, r * 3.2); c.globalAlpha = s.a; c.fillRect(q[0] - r / 2, q[1] - r / 2, r, r); });
      continue;
    }
    if (b.kind === 'flower') { const q = at(b.x + (b.tx - b.x) * t, b.h * (1 - t) + Math.sin(Math.PI * t) * 1.1 + 0.08, b.y + (b.ty - b.y) * t); if (q) blossom(c, q[0], q[1], Math.max(4, q[2] * 0.13), t * 9, FLOWERS[b.c % 4]); continue; }
    const q = at(b.x, b.h, b.y); if (!q) continue;
    const [x, y, m] = q;
    if (b.kind === 'flash') { const r = m * 1.5, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(230,240,255,.75)'); g.addColorStop(1, 'rgba(200,220,255,0)'); c.globalAlpha = 1 - t; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    else if (b.kind === 'clap') { c.globalAlpha = 1 - t; c.fillStyle = '#ffe57a'; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, d = m * (0.12 + 0.4 * Math.sqrt(t)), s = Math.max(2, m * (i % 2 ? 0.05 : 0.08)); c.fillRect(x + Math.cos(a) * d - s / 2, y + Math.sin(a) * d - s / 2, s, s); } }
    else if (b.kind === 'smoke') { c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 16; i++) { const k = (t * 3 + i / 16) % 1, r = m * (0.2 + 0.42 * k), v = 70 + (i % 4) * 26, px = x + Math.sin(i * 2.4 + k * 4) * m * (0.15 + 0.4 * k), py = y - k * m * 1.3, g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${v},${v},${v + 4},.8)`); g.addColorStop(1, `rgba(${v},${v},${v + 4},0)`); c.globalAlpha = Math.sin(k * Math.PI) * Math.min(1, t * 12, (1 - t) * 3); c.fillStyle = g; c.fillRect(px - r, py - r, 2 * r, 2 * r); } c.globalCompositeOperation = 'lighter'; }
    else if (b.kind === 'rice') { c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, (1 - t) * 3); for (let i = 0; i < 34; i++) { const a = i * 2.4 + b.at, v = 0.25 + ((i * 37) % 10) / 11, s = Math.max(1.5, m * 0.03), up = m * (1.5 * t - 3.2 * t * t) * (0.7 + v * 0.5); c.fillStyle = i % 4 ? '#fffdf2' : '#e9dfbf'; c.fillRect(x + Math.cos(a) * v * m * t * 1.2, y + Math.sin(a) * v * m * 0.35 * t - up, s * 1.7, s); } c.globalCompositeOperation = 'lighter'; }
    else if (b.kind !== 'paper') rising(c, b.kind, t, x, y, m);
    else { c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, (1 - t) * 3); for (let i = 0; i < 26; i++) { const a = i * 2.4, v = 0.5 + ((i * 37) % 10) / 14, s = Math.max(2, m * 0.06); c.fillStyle = ['#ff5f52', '#ffe57a', '#6ff08a', '#7fd1ff', '#f9a8d0'][i % 5]; c.fillRect(x + Math.cos(a) * v * m * Math.sqrt(t), y - Math.abs(Math.sin(a)) * v * m * Math.sqrt(t) * 1.4 + m * 1.6 * t * t, s, s * (0.5 + 0.5 * Math.abs(Math.sin(t * 20 + i)))); } c.globalCompositeOperation = 'lighter'; }
  }
  c.restore();
}
export const FLOWERS = ['#e0405a', '#f2c62f', '#f4f0e6', '#e07ab0'];
/** Thrown at whoever sings in Пролет: turns in the air. */
function blossom(c: Ctx, x: number, y: number, r: number, turn: number, colour: string) {
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.save(); c.translate(x, y); c.rotate(turn); c.strokeStyle = '#3f8f4e'; c.lineWidth = r * 0.28; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r * 2.1); c.stroke(); c.fillStyle = colour; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(Math.cos(i * 1.257) * r * 0.55, Math.sin(i * 1.257) * r * 0.55, r * 0.5, 0, 7); c.fill(); } c.fillStyle = '#ffd45c'; c.beginPath(); c.arc(0, 0, r * 0.34, 0, 7); c.fill(); c.restore();
}
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'], TUNE = ['001111', '001001', '001001', '011011', '111111', '110110'], COIN = ['01110', '11011', '11011', '11011', '01110'];
/** Hearts, notes or coins that go up and fade. */
function rising(c: Ctx, kind: 'heart' | 'tune' | 'coin', t: number, x: number, y: number, m: number) {
  const [rows, colour, n] = kind === 'heart' ? [HEART, '#ff6a8a', 4] as const : kind === 'tune' ? [TUNE, '#ffe57a', 2] as const : [COIN, '#ffcf3a', 3] as const, s = Math.max(1, Math.round(m * 0.022));
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < n; i++) {
    const k = t * 1.3 - i * 0.1; if (k <= 0 || k >= 1) continue;
    const px = Math.round(x + (i - (n - 1) / 2) * m * 0.2 + Math.sin(k * 6 + i * 2) * m * 0.05), py = Math.round(y - k * m * 0.75); c.globalAlpha = Math.min(1, (1 - k) * 2.5);
    for (const [grow, col] of [[1, '#1c1420'], [0, colour]] as const) { c.fillStyle = col; rows.forEach((r, j) => { for (let q = 0; q < r.length; q++) if (r[q] === '1') c.fillRect(px + (q - r.length / 2) * s - grow * s * 0.6, py + j * s - grow * s * 0.6, s + grow * s * 1.2, s + grow * s * 1.2); }); }
  }
  c.globalCompositeOperation = 'lighter';
}
