/** Short sounds for what people do: clapping hands, coins, a bite, a camera, a rocket. Made from scratch. */
type Sound = Float32Array<ArrayBuffer>;
const noise = (seed: number) => () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
const make = (rate: number, seconds: number, at: (t: number, rnd: () => number) => number): Sound => { const out = new Float32Array(Math.floor(rate * seconds)), rnd = noise(9); for (let i = 0; i < out.length; i++) out[i] = Math.tanh(at(i / rate, rnd)); return out; };
const ring = (t: number, hz: number, from: number, fall: number) => (t < from ? 0 : Math.sin(2 * Math.PI * hz * (t - from)) * Math.exp(-(t - from) * fall));

export const clap = (rate: number) => { let low = 0; return make(rate, 0.3, (t, rnd) => { const n = rnd(); low += (n - low) * 0.45; return (low * 2.4 * Math.exp(-t * 55) + n * 0.5 * Math.exp(-t * 130)) + ring(t, 210, 0, 45) * 0.7; }); };
export const coins = (rate: number) => make(rate, 0.5, (t) => 0.35 * (ring(t, 2637, 0, 18) + ring(t, 3951, 0.08, 9) + 0.4 * ring(t, 6120, 0.08, 14)));
export const bite = (rate: number) => { let low = 0; return make(rate, 0.75, (t, rnd) => { low += (rnd() - low) * 0.3; let v = 0; for (const s of [0, 0.2, 0.4, 0.58]) if (t >= s) v += Math.exp(-(t - s) * 38); return low * 1.5 * v; }); };
export const shutter = (rate: number) => make(rate, 0.25, (t, rnd) => rnd() * 0.7 * (Math.exp(-t * 160) + (t > 0.09 ? Math.exp(-(t - 0.09) * 120) : 0)) + ring(t, 1500, 0, 90) * 0.3);
export const whoosh = (rate: number) => { let a = 0, b = 0; return make(rate, 1.15, (t, rnd) => { const k = 0.06 + 0.25 * t; a += (rnd() - a) * k; b += (a - b) * k * 0.4; return (a - b) * 1.8 * Math.min(1, t * 12) * (1 - t / 1.2) + 0.12 * Math.sin(2 * Math.PI * (700 * t + 600 * t * t)) * (1 - t / 1.2); }); };
export const jingle = (rate: number) => make(rate, 1.1, (t) => 0.22 * [1047, 1319, 1568, 2093].reduce((s, f, i) => s + ring(t, f, i * 0.09, 6) + 0.3 * ring(t, f * 2, i * 0.09, 10), 0));
