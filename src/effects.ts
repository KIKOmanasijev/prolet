/** Short sounds for what people do: clapping hands, coins, a bite, a camera, a rocket. Made from scratch. */
type Sound = Float32Array<ArrayBuffer>;
const noise = (seed: number) => () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
const make = (rate: number, seconds: number, at: (t: number, rnd: () => number) => number): Sound => { const out = new Float32Array(Math.floor(rate * seconds)), rnd = noise(9); for (let i = 0; i < out.length; i++) out[i] = Math.tanh(at(i / rate, rnd)); return out; };
const ring = (t: number, hz: number, from: number, fall: number) => (t < from ? 0 : Math.sin(2 * Math.PI * hz * (t - from)) * Math.exp(-(t - from) * fall));

/** Somebody sleeps: air drawn in through the nose, rough, then let out softly. */
export const snore = (rate: number) => { let low = 0, mid = 0; return make(rate, 2.7, (t, rnd) => { const n = rnd(), hz = 62 + 10 * Math.sin(t * 5), saw = ((t * hz) % 1) ** 3; low += (n - low) * 0.12; mid += (n - mid) * 0.3; const up = Math.sin(Math.PI * Math.min(1, t / 1.15)) ** 0.8 * Number(t < 1.15), out = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 1.45) / 1.15))) ** 1.5; return (low * 3.2 * saw + 0.12 * Math.sin(2 * Math.PI * hz * t) * saw) * up * 1.3 + (mid - low) * 0.35 * out; }); };
export const clap = (rate: number) => { let low = 0; return make(rate, 0.3, (t, rnd) => { const n = rnd(); low += (n - low) * 0.45; return (low * 2.4 * Math.exp(-t * 55) + n * 0.5 * Math.exp(-t * 130)) + ring(t, 210, 0, 45) * 0.7; }); };
export const coins = (rate: number) => make(rate, 0.5, (t) => 0.35 * (ring(t, 2637, 0, 18) + ring(t, 3951, 0.08, 9) + 0.4 * ring(t, 6120, 0.08, 14)));
export const bite = (rate: number) => { let low = 0; return make(rate, 0.75, (t, rnd) => { low += (rnd() - low) * 0.3; let v = 0; for (const s of [0, 0.2, 0.4, 0.58]) if (t >= s) v += Math.exp(-(t - s) * 38); return low * 1.5 * v; }); };
/** A float falls into the river, or a fish comes out of it. */
export const splash = (rate: number) => { let a = 0; return make(rate, 0.7, (t, rnd) => { a += (rnd() - a) * (0.5 - 0.35 * t); return a * 1.6 * Math.min(1, t * 60) * Math.exp(-t * 7) + 0.25 * Math.sin(2 * Math.PI * (420 + 900 * t) * t) * Math.exp(-t * 16); }); };
/** Water rushes down, gurgles, and the tank fills again. */
export const flush = (rate: number) => { let a = 0, b = 0; return make(rate, 3.2, (t, rnd) => { const n = rnd(), k = t < 1.4 ? 0.35 : 0.18; a += (n - a) * k; b += (a - b) * 0.05; const down = Math.min(1, t * 9) * Math.exp(-Math.max(0, t - 0.9) * 2.2), gurgle = t > 1 && t < 2 ? Math.sin(2 * Math.PI * (95 + 50 * Math.sin(t * 31)) * t) * 0.25 * Math.sin(Math.PI * (t - 1)) : 0; return (a - b) * (1.5 * down + 0.22 * Math.min(1, Math.max(0, t - 0.5)) * Math.max(0, 1 - Math.max(0, t - 2.4) / 0.8)) + gurgle; }); };
export const shutter = (rate: number) => make(rate, 0.25, (t, rnd) => rnd() * 0.7 * (Math.exp(-t * 160) + (t > 0.09 ? Math.exp(-(t - 0.09) * 120) : 0)) + ring(t, 1500, 0, 90) * 0.3);
export const whoosh = (rate: number) => { let a = 0, b = 0; return make(rate, 1.15, (t, rnd) => { const k = 0.06 + 0.25 * t; a += (rnd() - a) * k; b += (a - b) * k * 0.4; return (a - b) * 1.8 * Math.min(1, t * 12) * (1 - t / 1.2) + 0.12 * Math.sin(2 * Math.PI * (700 * t + 600 * t * t)) * (1 - t / 1.2); }); };
export const jingle = (rate: number) => make(rate, 1.1, (t) => 0.22 * [1047, 1319, 1568, 2093].reduce((s, f, i) => s + ring(t, f, i * 0.09, 6) + 0.3 * ring(t, f * 2, i * 0.09, 10), 0));
/** One's own heart, close to the end: two dull knocks. */
export const heart = (rate: number) => make(rate, 0.5, (t) => 1.3 * (Math.sin(2 * Math.PI * 52 * t) * Math.exp(-t * 26) * Math.min(1, t * 90) + (t > 0.17 ? 0.75 * Math.sin(2 * Math.PI * 46 * (t - 0.17)) * Math.exp(-(t - 0.17) * 24) : 0)));
/** Two bodies: a thump and the rustle of clothes. */
export const thump = (rate: number) => { let low = 0; return make(rate, 0.35, (t, rnd) => { low += (rnd() - low) * 0.09; return ring(t, 82, 0, 24) * 0.8 + low * 3.2 * Math.exp(-t * 17); }); };
/** Metal on metal, and a little glass when it was a hard one. */
const bang = (rate: number, hard: boolean) => { let low = 0; return make(rate, hard ? 0.9 : 0.4, (t, rnd) => { const n = rnd(); low += (n - low) * 0.18; return low * 3 * Math.exp(-t * (hard ? 11 : 24)) + ring(t, 74, 0, 14) * 0.7 + ring(t, 311, 0, 22) * 0.25 + ring(t, 523, 0.01, 26) * 0.18 + (hard && t > 0.07 ? (n * 0.14 + ring(t, 4180, 0.09, 13) * 0.1 + ring(t, 5230, 0.17, 15) * 0.09 + ring(t, 3620, 0.26, 12) * 0.08) * Math.exp(-(t - 0.07) * 6) : 0); }); };
export const bump = (rate: number) => bang(rate, false);
export const crash = (rate: number) => bang(rate, true);
