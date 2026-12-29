/** Lights and paper in the air, drawn over either picture: rockets, a camera flash, a high five, a gift opening. */
import type { Ctx } from './canvas.js';
import { sparks, type Rocket } from './fireworks.js';
export type Burst = ({ kind: 'rocket' } & Rocket) | { kind: 'flash' | 'clap' | 'paper'; x: number; y: number; h: number; at: number };
export const LASTS = { rocket: 4200, flash: 260, clap: 520, paper: 1300 };
/** `at` gives the spot on the screen and how many pixels one metre is there, or null when it is out of sight. */
export function drawBursts(c: Ctx, list: Burst[], now: number, at: (x: number, h: number, y: number) => [number, number, number] | null) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const b of list) {
    const t = (now - b.at) / LASTS[b.kind]; if (t < 0 || t > 1) continue;
    if (b.kind === 'rocket') {
      sparks(b, now, (s) => { const q = at(s.x, s.h, s.y); if (!q) return; const r = Math.max(2, q[2] * 0.085); c.globalAlpha = s.a * 0.28; c.fillStyle = `rgb(${s.r * 255 | 0},${s.g * 255 | 0},${s.b * 255 | 0})`; c.fillRect(q[0] - r * 1.6, q[1] - r * 1.6, r * 3.2, r * 3.2); c.globalAlpha = s.a; c.fillRect(q[0] - r / 2, q[1] - r / 2, r, r); });
      continue;
    }
    const q = at(b.x, b.h, b.y); if (!q) continue;
    const [x, y, m] = q;
    if (b.kind === 'flash') { const r = m * 1.5, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(230,240,255,.75)'); g.addColorStop(1, 'rgba(200,220,255,0)'); c.globalAlpha = 1 - t; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    else if (b.kind === 'clap') { c.globalAlpha = 1 - t; c.fillStyle = '#ffe57a'; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, d = m * (0.12 + 0.4 * Math.sqrt(t)), s = Math.max(2, m * (i % 2 ? 0.05 : 0.08)); c.fillRect(x + Math.cos(a) * d - s / 2, y + Math.sin(a) * d - s / 2, s, s); } }
    else { c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, (1 - t) * 3); for (let i = 0; i < 26; i++) { const a = i * 2.4, v = 0.5 + ((i * 37) % 10) / 14, s = Math.max(2, m * 0.06); c.fillStyle = ['#ff5f52', '#ffe57a', '#6ff08a', '#7fd1ff', '#f9a8d0'][i % 5]; c.fillRect(x + Math.cos(a) * v * m * Math.sqrt(t), y - Math.abs(Math.sin(a)) * v * m * Math.sqrt(t) * 1.4 + m * 1.6 * t * t, s, s * (0.5 + 0.5 * Math.abs(Math.sin(t * 20 + i)))); } c.globalCompositeOperation = 'lighter'; }
  }
  c.restore();
}
