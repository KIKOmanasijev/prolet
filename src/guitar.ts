/** The guitar plays a round of four chords in 7/8 by the clock, so two guitars are always together. */
export const STEP = 205; // ms
const CHORDS = [[45, 57, 60, 64], [43, 55, 59, 62], [41, 53, 57, 60], [40, 52, 56, 59]];
// Which string on every eighth, counted 3+2+2; two bars per chord, the second one with a small answer on top
const BARS = [[0, 2, 3, 0, 2, 1, 3], [0, 2, 3, 1, 2, 3, 2]], TOP = [0, 0, 3, 0, 2, 0, 0];

/** The notes that start between two moments, in Hz. */
export function notes(from: number, to: number): { at: number; hz: number; strong: boolean }[] {
  const out = [];
  for (let n = Math.ceil(from / STEP); n * STEP < to; n++) {
    const beat = n % 7, bar = Math.floor(n / 7), chord = CHORDS[Math.floor(bar / 2) % 4], midi = chord[BARS[bar % 2][beat]] + (bar % 2 && TOP[beat] ? 12 : 0);
    out.push({ at: n * STEP, hz: 440 * 2 ** ((midi - 69) / 12), strong: beat === 0 || beat === 3 || beat === 5 });
  }
  return out;
}
/** One plucked string (Karplus-Strong). */
export function pluck(rate: number, hz: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.floor(rate * 1.5)), n = Math.round(rate / hz), line = new Float32Array(n);
  let seed = 5; for (let i = 0; i < n; i++) { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; line[i] = seed / 0x3fffffff - 1; }
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) line[i] = (line[i] + line[(i + 1) % n]) / 2; // a soft thumb
  for (let i = 0; i < out.length; i++) { const j = i % n, v = line[j]; out[i] = v * Math.min(1, (out.length - i) / (rate * 0.2)); line[j] = 0.4985 * (v + line[(j + 1) % n]); }
  return out;
}
/** A rocket bursting: a thump, then crackle. */
export function boom(rate: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.floor(rate * 2)); let seed = 3, low = 0, phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate; seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; const noise = seed / 0x3fffffff - 1;
    low += (noise - low) * 0.06; phase += (2 * Math.PI * (48 + 60 * Math.exp(-t * 14))) / rate;
    out[i] = Math.tanh(Math.sin(phase) * Math.exp(-t * 6) * 1.1 + low * 3 * Math.exp(-t * 4.5) + (t > 0.35 && noise > 0.994 ? 0.6 * (1 - t / 2) : 0));
  }
  return out;
}
