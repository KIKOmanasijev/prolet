/** What a phone sounds like: its melody, its buzz on the table, the tone while it rings elsewhere, the end of a call. Made from scratch. */
type Sound = Float32Array<ArrayBuffer>;
const make = (rate: number, seconds: number, at: (t: number) => number): Sound => { const out = new Float32Array(Math.floor(rate * seconds)); for (let i = 0; i < out.length; i++) out[i] = Math.tanh(at(i / rate)); return out; };
const wave = (hz: number, t: number) => Math.sin(2 * Math.PI * hz * t);
/** One wooden bar struck. */
const bar = (t: number, hz: number, from: number) => (t < from ? 0 : (wave(hz, t - from) + 0.35 * wave(hz * 3.9, t - from) * Math.exp(-(t - from) * 24)) * Math.exp(-(t - from) * 7) * Math.min(1, (t - from) * 400));
const between = (t: number, from: number, to: number) => (t < from || t > to ? 0 : Math.min(1, (t - from) * 60, (to - t) * 60));
const TUNE = [[659, 0], [784, 0.14], [988, 0.28], [1175, 0.42], [988, 0.7], [1319, 0.84], [1175, 1.12], [784, 1.4]];
export const ring = (rate: number) => make(rate, 2, (t) => 0.5 * TUNE.reduce((s, [hz, from]) => s + bar(t, hz, from), 0));
export const buzz = (rate: number) => make(rate, 1, (t) => (between(t, 0, 0.35) + between(t, 0.5, 0.85)) * (wave(155, t) + 0.5 * wave(310, t) + 0.25 * wave(465, t)) * 0.5);
export const tone = (rate: number) => make(rate, 1.05, (t) => between(t, 0, 1) * wave(425, t) * 0.6);
export const over = (rate: number) => make(rate, 0.9, (t) => (between(t, 0, 0.18) + between(t, 0.32, 0.5) + between(t, 0.64, 0.82)) * wave(425, t) * 0.6);
/** After the voice: speak now. */
export const beep = (rate: number) => make(rate, 0.42, (t) => between(t, 0, 0.4) * wave(1000, t) * 0.6);
export const picked = (rate: number) => make(rate, 0.25, (t) => 0.4 * (bar(t, 784, 0) + bar(t, 1175, 0.08)));
