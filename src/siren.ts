/** The siren of the patrol car: its sound, made from scratch, and the picture on its button. */
import { outlined, sprite, type Canvas } from './canvas.js';

/** How long one round of the wail takes, in milliseconds. Rounds follow each other without a gap. */
export const WAIL = 2400;
export function wail(rate: number): Float32Array<ArrayBuffer> {
  const n = Math.floor((rate * WAIL) / 1000), out = new Float32Array(n); let turn = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n, hz = 640 + 560 * (0.5 - 0.5 * Math.cos(2 * Math.PI * t)); turn += (2 * Math.PI * hz) / rate;
    out[i] = Math.tanh(Math.sin(turn) * 1.8 + Math.sin(turn * 2) * 0.35 + Math.sin(turn * 3) * 0.2) * 0.3 * Math.min(1, i / 200, (n - i) / 200);
  }
  return out;
}
/** Which side of the light bar is lit: red, blue, or neither for a moment. */
export const flash = (time: number) => { const k = (time / 90) % 8; return k < 1 || (k >= 2 && k < 3) ? 'red' : (k >= 4 && k < 5) || (k >= 6 && k < 7) ? 'blue' : null; };

let icon: Canvas | null = null;
export const sirenIcon = () => (icon ??= outlined(sprite(12, 11, (r) => {
  r(1, 3, 5, 5, '#ff4a46'); r(6, 3, 5, 5, '#4a78ff'); r(2, 4, 2, 1, '#ffd0c8'); r(8, 4, 2, 1, '#d4e0ff'); r(0, 8, 12, 2, '#c9ccd8'); r(2, 0, 1, 2, '#ffe57a'); r(9, 0, 1, 2, '#ffe57a'); r(5, 0, 2, 1, '#ffe57a');
})));
