/** What plays behind a singer: short loops made here, note by note, nothing from anybody else. Drums, a bass, a few chords, and no melody: that is what the singer is for. */
type Wave = (t: number, f: number) => number;
const TAU = Math.PI * 2, hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
const soft: Wave = (t, f) => Math.sin(TAU * f * t) * 0.7 + Math.sin(TAU * f * 2 * t) * 0.2 + Math.sin(TAU * f * 3 * t) * 0.08, round: Wave = (t, f) => Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2 * t);
/** Bright, without the harsh top. */
const saw: Wave = (t, f) => { let v = 0; for (let k = 1; k < 7; k++) v += Math.sin(TAU * f * k * t) / k; return v * 0.6; };

/** One loop: whatever rings over the end comes back at the beginning, so it has no seam. */
class Loop {
  readonly out: Float32Array<ArrayBuffer>; private seed = 5;
  constructor(readonly rate: number, readonly long: number) { this.out = new Float32Array(Math.round(rate * long)); }
  private noise() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0; return this.seed / 2 ** 31; }
  add(at: number, lasts: number, v: (t: number) => number) { const { out, rate } = this, from = Math.round(at * rate), n = Math.round(lasts * rate); for (let i = 0; i < n; i++) out[(from + i) % out.length] += v(i / rate); }
  kick(at: number, v = 0.8) { this.add(at, 0.28, (t) => v * Math.sin(TAU * (48 * t + 5.5 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 13)); }
  snare(at: number, v = 0.34) { this.add(at, 0.2, (t) => v * (this.noise() * 0.75 + Math.sin(TAU * 190 * t) * 0.5) * Math.exp(-t * 21)); }
  hat(at: number, v = 0.1, open = false) { let was = 0; this.add(at, open ? 0.18 : 0.05, (t) => { const n = this.noise(), w = n - was; was = n; return v * w * Math.exp(-t * (open ? 18 : 75)); }); }
  clap(at: number, v = 0.22) { for (const [d, k] of [[0, 0.7], [0.012, 0.8], [0.025, 1]]) this.add(at + d, 0.12, (t) => v * k * this.noise() * Math.exp(-t * 38)); }
  /** The two sides of a тапан: the big stick and the thin one. */
  dum(at: number, v = 0.8) { this.add(at, 0.42, (t) => v * (Math.sin(TAU * (72 * t + 2.2 * (1 - Math.exp(-t * 24)))) * Math.exp(-t * 8.5) + this.noise() * 0.18 * Math.exp(-t * 70))); }
  tek(at: number, v = 0.26) { this.add(at, 0.09, (t) => v * (this.noise() * 0.6 + Math.sin(TAU * 620 * t) * 0.5) * Math.exp(-t * 48)); }
  note(at: number, lasts: number, n: number, v: number, wave: Wave, fall = 3, rise = 0.006) { const f = hz(n); this.add(at, lasts + 0.05, (t) => v * wave(t, f) * Math.min(1, t / rise) * Math.exp(-t * fall) * Math.min(1, Math.max(0, (lasts + 0.05 - t) / 0.05))); }
  chord(at: number, lasts: number, l: number[], v: number, wave: Wave, fall = 1, rise = 0.02) { for (const n of l) this.note(at, lasts, n, v / Math.sqrt(l.length), wave, fall, rise); }
  /** Even loudness, and nothing over the top. */
  done() { let most = 0; for (const v of this.out) most = Math.max(most, Math.abs(v)); const k = most ? 0.86 / most : 1; for (let i = 0; i < this.out.length; i++) this.out[i] = Math.tanh(this.out[i] * k * 1.25) * 0.82; return this.out; }
}

const minor = (n: number) => [n, n + 3, n + 7], major = (n: number) => [n, n + 4, n + 7];
export interface Beat { name: string; /** seconds of the loop */ long: number; /** seconds between two steps of whoever dances to it */ step: number; make(rate: number): Float32Array<ArrayBuffer> }
const beat = (name: string, long: number, step: number, play: (l: Loop) => void): Beat => ({ name, long, step, make: (rate) => { const l = new Loop(rate, long); play(l); return l.done(); } });
const each = (n: number, run: (i: number) => void) => { for (let i = 0; i < n; i++) run(i); };

/** The index goes over the line: append only. */
export const BEATS: Beat[] = [
  { name: 'Без музика', long: 1, step: 0.5, make: (rate) => new Float32Array(rate) },
  // Four slow bars, 72 to the minute
  (() => { const q = 60 / 72, bar = q * 4; return beat('Бавна', bar * 4, q, (l) => [[45, minor(57)], [50, minor(62)], [43, major(55)], [48, major(60)]].forEach(([b, c], i) => {
    const at = i * bar, low = b as number, ch = c as number[]; l.chord(at, bar, ch, 0.2, soft, 0.35, 0.12); l.note(at, q * 1.8, low, 0.42, round, 1.2); l.note(at + q * 2.5, q * 1.4, low + 7, 0.3, round, 1.4); l.kick(at, 0.6); l.kick(at + q * 2.5, 0.42); l.snare(at + q * 2, 0.24); each(8, (k) => { l.hat(at + k * q / 2, k % 2 ? 0.04 : 0.07); l.note(at + k * q / 2, q * 0.9, ch[[0, 1, 2, 1, 0, 2, 1, 2][k]] + 12, 0.085, soft, 3.2); });
  })); })(),
  // Four on the floor, 118 to the minute
  (() => { const q = 60 / 118, bar = q * 4; return beat('Диско', bar * 4, q, (l) => [[40, minor(64)], [45, minor(57)], [38, major(62)], [47, minor(59)]].forEach(([b, c], i) => {
    const at = i * bar, low = b as number; each(4, (k) => { l.kick(at + k * q, 0.75); l.hat(at + (k + 0.5) * q, 0.14, true); if (k % 2) { l.clap(at + k * q, 0.26); l.snare(at + k * q, 0.16); } l.chord(at + (k + 0.5) * q, q * 0.32, c as number[], 0.2, saw, 7); }); each(8, (k) => { l.note(at + k * q / 2, q * 0.42, low + (k % 2 ? 12 : 0), 0.4, round, 4); l.hat(at + k * q / 2, 0.05); });
  })); })(),
  // 7/8, three and two and two, as people dance it here
  (() => { const e = 0.202, bar = e * 7; return beat('Оро 7/8', bar * 8, bar / 2, (l) => { each(8, (i) => {
    const at = i * bar, c = [50, 50, 55, 50, 50, 48, 57, 50][i], up = i % 4 === 3; l.dum(at, 0.85); l.tek(at + e * 2, 0.16); l.dum(at + e * 3, 0.5); l.tek(at + e * 4, 0.24); l.dum(at + e * 5, up ? 0.7 : 0.45); l.tek(at + e * 6, 0.24); if (up) l.tek(at + e * 6.5, 0.2); l.tek(at + e, 0.1);
    for (const [k, n] of [[0, 0], [2, 7], [3, 12], [4, 7], [5, 12], [6, 7]]) l.note(at + k * e, e * 0.95, c + n, k === 0 || k === 3 || k === 5 ? 0.24 : 0.14, saw, 7, 0.003); l.note(at, e * 2.6, c - 12, 0.32, round, 2);
  }); l.chord(0, bar * 8, [50, 57], 0.05, saw, 0, 0.3); }); })(),
  // Loud, 132 to the minute
  (() => { const q = 60 / 132, bar = q * 4; return beat('Рок', bar * 4, q, (l) => [40, 43, 45, 38].forEach((b, i) => {
    const at = i * bar; for (const k of [0, 1.5, 2]) l.kick(at + k * q, 0.8); if (i === 3) l.kick(at + 3.5 * q, 0.7); for (const k of [1, 3]) l.snare(at + k * q, 0.42); each(8, (k) => { l.hat(at + k * q / 2, k % 2 ? 0.07 : 0.12, k === 7); const hold = k === 0 || k === 3 ? 0.9 : 0.42; l.chord(at + k * q / 2, q * hold, [b + 12, b + 19, b + 24], k === 0 || k === 3 ? 0.36 : 0.2, saw, 4, 0.003); l.note(at + k * q / 2, q * 0.45, b, 0.34, round, 3); });
  })); })(),
  // Sunny, 76 to the minute: the guitar only after the beat
  (() => { const q = 60 / 76, bar = q * 4; return beat('Реге', bar * 4, q, (l) => [[43, major(67)], [40, minor(64)], [48, major(60)], [38, major(62)]].forEach(([b, c], i) => {
    const at = i * bar, low = b as number; each(4, (k) => { l.chord(at + (k + 0.5) * q, q * 0.2, c as number[], 0.24, saw, 11, 0.003); l.hat(at + k * q, 0.05); l.hat(at + (k + 0.5) * q, 0.09); }); l.kick(at + q * 2, 0.75); l.snare(at + q * 2, 0.26); for (const [k, n, d] of [[0, 0, 0.9], [1.5, 7, 0.45], [2, 12, 0.4], [2.5, 7, 0.45], [3.25, 0, 0.6]]) l.note(at + k * q, q * d, low + n, 0.44, round, 1.8);
  })); })(),
  // One, two, three, 150 to the minute
  (() => { const q = 60 / 150, bar = q * 3; return beat('Валцер', bar * 8, q * 1.5, (l) => [[48, major(60)], [43, major(60)], [45, minor(57)], [40, minor(57)], [41, major(65)], [48, major(65)], [43, major(67)], [47, major(67)]].forEach(([b, c], i) => {
    const at = i * bar; l.note(at, q * 1.3, b as number, 0.45, round, 2); l.kick(at, 0.32); for (const k of [1, 2]) { l.chord(at + k * q, q * 0.55, c as number[], 0.19, soft, 5); l.hat(at + k * q, 0.06); }
  })); })(),
];

/* ---------- the room ---------- */
const hiss = (seed: number) => { let s = seed | 1; return () => { s = (Math.imul(s, 1103515245) + 12345) | 0; return s / 2 ** 31; }; };
const room = (lasts: number, make: (t: number, n: () => number) => number, seed = 9) => (rate: number) => { const d = new Float32Array(Math.round(rate * lasts)), n = hiss(seed); for (let i = 0; i < d.length; i++) d[i] = make(i / rate, n); return d; };
/** A few hands. */
export const claps = (rate: number) => { const d = new Float32Array(Math.round(rate * 1.1)), n = hiss(77); for (let k = 0; k < 13; k++) { const at = Math.floor((k * 0.074 + (n() + 1) * 0.02) * rate), v = 0.35 + 0.3 * Math.abs(n()), f = 26 + 14 * Math.abs(n()); for (let i = 0; i < rate * 0.07 && at + i < d.length; i++) d[at + i] += v * n() * Math.exp(-(i / rate) * f * 2.4); } return d; };
/** Not unkind: more a „бууу“ from three friends in the last row. */
export const boos = room(0.95, (t) => { const v = Math.min(1, t * 9) * Math.min(1, (0.95 - t) * 4); return v * 0.17 * [92, 111, 123].reduce((s, f, k) => { const g = f * (1 - t * 0.12) + Math.sin(t * 31 + k) * 1.5; return s + Math.sin(TAU * g * t) + 0.55 * Math.sin(TAU * g * 2 * t) + 0.3 * Math.sin(TAU * g * 3 * t); }, 0); });
/** Three who had to laugh. */
export const laughs = room(1.15, (t) => [[0, 205, 0.15], [0.06, 262, 0.145], [0.13, 168, 0.17]].reduce((s, [late, f, every]) => { const u = t - late, k = Math.floor(u / every), w = u - k * every; if (u < 0 || k > 5) return s; const g = f * (1 - k * 0.055), v = Math.sin(Math.min(1, w / 0.09) * Math.PI) * Math.exp(-k * 0.28); return s + 0.15 * v * (Math.sin(TAU * g * w) + 0.7 * Math.sin(TAU * g * 2 * w) + 0.8 * Math.sin(TAU * g * 4 * w) + 0.35 * Math.sin(TAU * g * 5 * w)); }, 0));
export const petals = room(0.5, (t, n) => 0.16 * n() * Math.sin(Math.min(1, t * 2) * Math.PI) ** 2 + 0.16 * Math.sin(TAU * (880 + 420 * t) * t) * Math.exp(-t * 9));
/** Ticks of the last seconds, the sound of right and wrong, and the trumpet for whoever won. */
export const tick = room(0.05, (t) => 0.5 * Math.sin(TAU * 1250 * t) * Math.exp(-t * 90));
export const yes = room(0.6, (t) => 0.3 * (Math.sin(TAU * 659 * t) * Math.exp(-t * 7) + (t > 0.11 ? Math.sin(TAU * 988 * (t - 0.11)) * Math.exp(-(t - 0.11) * 6) : 0)));
export const nope = room(0.45, (t) => 0.26 * (Math.sin(TAU * 196 * t) + 0.5 * Math.sin(TAU * 185 * t)) * Math.min(1, t * 60) * Math.exp(-t * 6));
export const fanfare = (rate: number) => { const l = new Loop(rate, 1.9); [[0, 67, 0.16], [0.17, 67, 0.16], [0.34, 72, 0.3], [0.68, 76, 0.24], [0.92, 79, 0.75]].forEach(([at, n, d]) => l.chord(at, d, [n - 12, n, n + 4], 0.4, saw, 1.6, 0.012)); return l.done(); };
