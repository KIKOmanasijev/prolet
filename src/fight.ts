/** Fists: the button for it, and who strikes whom right now. */
import { FIST } from '../shared/health.js';

export const SWING = 340;
export interface Swing { id: string; to: string; at: number }
export class Fight {
  private swings: Swing[] = []; private button = document.createElement('button'); private last = 0;
  constructor(strike: () => void) {
    Object.assign(this.button, { id: 's-punch', className: 'slot', type: 'button', hidden: true }); this.button.setAttribute('aria-label', 'Удри'); this.button.innerHTML = '<kbd>X</kbd><canvas width="16" height="16"></canvas>';
    document.querySelector('#s-five')!.after(this.button);
    this.button.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); strike(); });
    const c = this.button.querySelector('canvas')!.getContext('2d')!, r = (x: number, y: number, w: number, h: number, k: string) => { c.fillStyle = k; c.fillRect(x, y, w, h); };
    r(2, 3, 11, 9, '#16101c'); r(3, 4, 9, 7, '#ffd9a8'); for (const x of [5, 7, 9]) r(x, 4, 1, 3, '#c98f5e'); r(3, 8, 6, 2, '#eab58a'); r(5, 11, 7, 4, '#16101c'); r(6, 11, 5, 3, '#c0392b');
  }
  /** Not faster than the town counts it. */
  ready(now: number) { if (now - this.last < FIST.pause + 40) return false; this.last = now; return true; }
  near(on: boolean) { if (this.button.hidden === on) this.button.hidden = !on; }
  add(id: string, to: string, at: number) { this.swings.push({ id, to, at }); }
  /** The blow somebody is giving, 0 to 1, or null. */
  of(id: string, now: number) { this.swings = this.swings.filter((s) => now - s.at < SWING); const s = this.swings.find((q) => q.id === id); return s ? { to: s.to, k: (now - s.at) / SWING } : null; }
}
