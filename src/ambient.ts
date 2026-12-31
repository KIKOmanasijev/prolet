/**
 * The sounds of the town. The river, the fountain, the café and the sparrows are recordings (free ones, see README);
 * wind, cups, bells, footsteps and the engine of your car are made from scratch, and so is everything until a recording is there.
 */
import { groundAt, up } from '../shared/ponikva.js';
import { inHome } from '../shared/homes.js';
import { TOP } from '../shared/cars.js';
import { revs } from '../shared/speeds.js';
import { across, BAR, H, OX, OY, RIVER, RIVER_END, T, W, type World } from '../shared/world.js';

const RECORDED = { river: new URL('./sounds/river.mp3', import.meta.url).href, fountain: new URL('./sounds/fountain.mp3', import.meta.url).href, cafe: new URL('./sounds/cafe.mp3', import.meta.url).href, birds: new URL('./sounds/birds.mp3', import.meta.url).href };

type Sound = Float32Array<ArrayBuffer>;
const RATE = 24_000; // plenty for these, and quick to make
const noiseOf = (seed: number) => () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
/** Makes the end of a loop run into its beginning. */
function seamless(x: Sound, over: number): Sound {
  const n = x.length - over, out = new Float32Array(n);
  out.set(x.subarray(0, n)); for (let i = 0, m = Math.min(n, over); i < m; i++) { const k = i / over; out[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); }
  return out;
}
/** Scales to a loudness (root mean square), without clipping. */
function level(x: Sound, rms: number): Sound {
  let sum = 0, peak = 0; for (let i = 0; i < x.length; i++) { const v = x[i]; sum += v * v; if (v > peak) peak = v; else if (-v > peak) peak = -v; }
  const k = Math.min(rms / (Math.sqrt(sum / x.length) || 1), 0.95 / (peak || 1)); for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
}

/** People talking all around, too far to make out a word. */
export function murmur(rate: number, seconds = 14, people = 9): Sound {
  const out = new Float32Array(Math.floor(rate * (seconds + 1)));
  for (let p = 0; p < people; p++) {
    const rnd = noiseOf(101 + p * 977), dice = () => (rnd() + 1) / 2, base = p % 3 === 0 ? 185 + dice() * 40 : 100 + dice() * 35, far = 0.45 + dice() * 0.55;
    let i = Math.floor(dice() * rate), phase = 0;
    const f = [0, 0, 0].map(() => ({ a: 0, b: 0 }));
    while (i < out.length) {
      const words = 3 + Math.floor(dice() * 9), tune = 0.9 + dice() * 0.25;
      for (let w = 0; w < words && i < out.length; w++) {
        const n = Math.floor(rate * (0.1 + dice() * 0.13)), at = [300 + dice() * 420, 900 + dice() * 1100, 2300 + dice() * 500], hiss = dice() < 0.3 ? 0.5 : 0.08, f0 = base * tune * (1 - (w / words) * 0.18) * (0.95 + dice() * 0.12), loud = 0.5 + dice() * 0.5;
        for (let k = 0; k < n && i < out.length; k++, i++) {
          phase = (phase + f0 / rate) % 1;
          const src = ((1 - 2 * phase) * 0.6 + rnd() * hiss) * Math.sin((Math.PI * k) / n) * loud;
          let v = 0;
          for (let q = 0; q < 3; q++) { const r = Math.exp((-Math.PI * (90 + q * 60)) / rate), y = (1 - r) * src + 2 * r * Math.cos((2 * Math.PI * at[q]) / rate) * f[q].a - r * r * f[q].b; f[q].b = f[q].a; f[q].a = y; v += y * [1, 0.5, 0.16][q]; }
          out[i] += v * far;
        }
      }
      i += Math.floor(rate * (0.3 + dice() * 2.2)); // the other one answers
    }
  }
  return level(seamless(out, rate), 0.1);
}
/** Running water: fine for a river far below, brighter for a fountain. */
export function water(rate: number, bright: boolean, seconds = 8): Sound {
  const out = new Float32Array(Math.floor(rate * (seconds + 1))), rnd = noiseOf(bright ? 31 : 17);
  let low = 0, slow = 0, a = 0, b = 0, f = 900, left = 0;
  for (let i = 0; i < out.length; i++) {
    const n = rnd(); low += (n - low) * (bright ? 0.32 : 0.09); slow += (n - slow) * 0.012;
    if (left-- <= 0) { left = Math.floor(rate * (0.01 + (rnd() + 1) * 0.03)); f = (bright ? 1100 : 420) + (rnd() + 1) * (bright ? 1100 : 380); }
    const r = Math.exp((-Math.PI * 130) / rate), y = (1 - r) * n * 3 + 2 * r * Math.cos((2 * Math.PI * f) / rate) * a - r * r * b; b = a; a = y; // bubbles
    out[i] = low - slow + y * (bright ? 0.5 : 0.35);
  }
  return level(seamless(out, rate), 0.12);
}
/** Air and a town far away. */
export function wind(rate: number, seconds = 16): Sound {
  const out = new Float32Array(Math.floor(rate * (seconds + 1))), rnd = noiseOf(5);
  let a = 0, b = 0, gust = 0;
  for (let i = 0; i < out.length; i++) {
    if (i % 64 === 0) { const t = i / rate; gust = 0.55 + 0.25 * Math.sin((2 * Math.PI * t) / seconds) + 0.2 * Math.sin((6 * Math.PI * t) / seconds + 1); } // a gust takes seconds: nobody hears the steps, and a phone is done in a third of the time
    a += (rnd() - a) * (0.012 + 0.02 * gust); b += (a - b) * 0.08; out[i] = b * gust;
  }
  return level(seamless(out, rate), 0.1);
}
/** Rubber that slides over asphalt: a hoarse howl that never keeps its note. Three seconds, without a seam. */
export function squeal(rate: number): Sound {
  const n = rate * 3, out = new Float32Array(n), rnd = noiseOf(63), w = (2 * Math.PI) / 3; let a = 0, b = 0, p = 0;
  for (let i = 0; i < n + 2000; i++) { const t = i / rate, hz = 760 + 60 * Math.sin(t * w * 7) + 45 * Math.sin(t * w * 17 + 1); p += (2 * Math.PI * hz) / rate; const x = rnd(); a += (x - a) * 0.22; b += (a - b) * 0.05; out[i % n] = Math.tanh((a - b) * 1.5 + (0.34 * Math.sin(p) + 0.2 * Math.sin(p * 1.505) + 0.1 * Math.sin(p * 2.98)) * (0.8 + 0.5 * a)) * 0.7; }
  return seamless(out, 3000);
}
/** One second of a small engine; played faster as the car speeds up. */
export function engine(rate: number): Sound {
  const n = rate, out = new Float32Array(n), rnd = noiseOf(77); let low = 0;
  for (let i = 0; i < n; i++) { const t = i / rate; let v = 0; for (let h = 1; h <= 9; h++) v += Math.sin(2 * Math.PI * 32 * h * t + h * h) * [0, 0.5, 1, 0.35, 0.7, 0.2, 0.3, 0.12, 0.2, 0.06][h]; low += (rnd() - low) * 0.05; out[i] = Math.tanh(v * 0.5) + low * 0.25 * Math.sin((Math.PI * i) / n) ; }
  return level(out, 0.16);
}
/** One second of a moped: a small two-stroke that rattles more than it roars. */
export function putter(rate: number): Sound {
  const n = rate, out = new Float32Array(n), rnd = noiseOf(78); let a = 0;
  for (let i = 0; i < n; i++) { const t = i / rate, k = (t * 46) % 1; a += (rnd() - a) * 0.35; const pop = Math.exp(-k * 7) * Math.sin(2 * Math.PI * 184 * (k / 46)) * (0.85 + 0.15 * Math.sin(2 * Math.PI * 23 * t)); out[i] = Math.tanh(pop * 1.7 + 0.3 * Math.sin(2 * Math.PI * 92 * t) + 0.16 * Math.sin(2 * Math.PI * 276 * t)) + a * 0.3 * Math.exp(-k * 5) * Math.sin((Math.PI * i) / n); }
  return level(out, 0.16);
}
/** A cup put down on its saucer, or a spoon against it. */
export function clink(rate: number, kind: number): Sound {
  const out = new Float32Array(Math.floor(rate * 0.5)), tones = [[2350, 3870, 5640], [2780, 4510, 6900], [1930, 3260, 5120], [3340, 5230, 7480]][kind % 4], hits = kind % 2 ? [0, 0.085, 0.16] : [0, 0.045];
  hits.forEach((at, k) => { for (let i = Math.floor(at * rate); i < out.length; i++) { const t = i / rate - at; tones.forEach((f, q) => { out[i] += Math.sin(2 * Math.PI * f * (1 + k * 0.012) * t) * Math.exp(-t * (22 + q * 16)) * [1, 0.6, 0.3][q] * (k ? 0.6 : 1) * Math.min(1, t * 3000); }); } });
  return level(out, 0.09);
}
/** Milk being steamed. */
export function steam(rate: number): Sound {
  const n = Math.floor(rate * 2.8), out = new Float32Array(n), rnd = noiseOf(41); let low = 0, a = 0, b = 0;
  for (let i = 0; i < n; i++) { const k = i / n, x = rnd(), f = 2500 + 900 * k, r = Math.exp((-Math.PI * 900) / rate), y = (1 - r) * x * 2 + 2 * r * Math.cos((2 * Math.PI * f) / rate) * a - r * r * b; b = a; a = y; low += (x - low) * 0.04; out[i] = (y * 0.6 + low * (0.6 + 0.4 * Math.sin(i * 0.004))) * Math.min(1, k * 9) * Math.min(1, (1 - k) * 7); }
  return level(out, 0.09);
}
/** A small bird: a few quick whistles. */
export function bird(rate: number, kind: number): Sound {
  const rnd = noiseOf(900 + kind * 71), dice = () => (rnd() + 1) / 2, notes = 2 + Math.floor(dice() * 5), out = new Float32Array(Math.floor(rate * (notes * 0.16 + 0.2))), top = 2700 + dice() * 1900, swing = (dice() - 0.4) * 1500;
  let phase = 0;
  for (let q = 0; q < notes; q++) { const s = Math.floor(rate * q * (0.12 + (kind % 3) * 0.018)), n = Math.floor(rate * (0.06 + (kind % 2) * 0.04)); for (let i = 0; i < n && s + i < out.length; i++) { const k = i / n; phase += (2 * Math.PI * (top + swing * k + 260 * Math.sin(k * 19) + (q % 2) * 350)) / rate; out[s + i] += Math.sin(phase) * Math.sin(Math.PI * k) ** 1.4; } }
  return level(out, 0.1);
}
/** Sleigh bells at the Christmas tree. */
export function bells(rate: number): Sound {
  const out = new Float32Array(Math.floor(rate * 2.4));
  for (let k = 0; k < 8; k++) for (let i = Math.floor(k * 0.24 * rate); i < out.length; i++) { const t = i / rate - k * 0.24; if (t > 0.5) break; for (const f of [4180, 5230, 6440, 7710]) out[i] += Math.sin(2 * Math.PI * (f + k * 9) * t) * Math.exp(-t * 17) * (k % 2 ? 0.5 : 1); }
  return level(out, 0.06);
}

export type Ground = 'hard' | 'grass' | 'wood' | 'snow';
/** One footstep: the heel, then the sole. Grass only rustles. */
export function foot(rate: number, on: Ground, kind: number): Sound {
  const n = Math.floor(rate * (on === 'grass' ? 0.2 : on === 'snow' ? 0.24 : 0.16)), out = new Float32Array(n), rnd = noiseOf(300 + kind * 131 + on.length * 17), pitch = { hard: 1, grass: 0.8, wood: 0.62, snow: 1.3 }[on] * (0.92 + (kind % 4) * 0.055);
  let low = 0, mid = 0, slow = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, x = rnd(), late = t - 0.055; low += (x - low) * 0.05 * pitch; mid += (x - mid) * 0.34 * pitch; slow += (mid - slow) * 0.06;
    const heel = Math.exp(-t * 95) * Math.min(1, t * 1500), sole = late > 0 ? Math.exp(-late * 48) * Math.min(1, late * 260) : 0, thud = Math.sin(2 * Math.PI * 88 * pitch * t) * Math.exp(-t * 55);
    // Snow gives way in many small steps
    out[i] = on === 'snow' ? (x * 0.35 + (mid - slow)) * Math.sin(Math.PI * Math.min(1, t / 0.22)) ** 1.4 * (0.25 + 0.75 * Math.abs(Math.sin(t * 260 + kind) * Math.sin(t * 91))) + low * heel : on === 'grass' ? (mid - slow) * Math.sin(Math.PI * Math.min(1, t / 0.19)) ** 2 * (0.6 + 0.4 * x) + low * heel : (mid - slow) * (heel + sole * 0.42) + low * 2.4 * heel + thud * (on === 'wood' ? 0.55 : 0.2);
  }
  return level(out, 0.1);
}
/** What is under the feet at this spot. */
export function footOn(world: World, x: number, y: number): Ground {
  if (up(x)) return (['snow', 'hard', 'snow', 'wood'] as const)[groundAt(x, y)];
  if (x >= BAR.x0 && x < BAR.x1 && y >= BAR.y0 && y < BAR.y1) return 'wood';
  const t = world.tiles[Math.floor(y) * W + Math.floor(x)]; return t === T.Grass || t === T.Bank ? 'grass' : 'hard';
}

export interface Around { /** right at the water one hears the single splashes too */ ripple: number; /** where the water is from here, a step of length 1 or less */ bankX: number; bankY: number; cafe: number; wind: number; river: number; fountain: number; market: number; birds: number; engine: number; /** the same for a moped */ moped: number; /** tyres that slide, 0 to 1 */ tyres: number; /** how fast the engine turns, 1 at rest */ turns: number }
/** How loud everything is at this spot, each 0 to 1. */
export function around(x: number, y: number, night: number, car: number | null, top = TOP, moped = false): Around {
  const px = Math.max(BAR.x0 - x, 0, x - BAR.x1 - 1), py = Math.max(BAR.y0 - y, 0, y - BAR.y1 - 1), out = Math.hypot(px, py), inside = out === 0 || inHome(x, y), near = (d: number, r: number) => Math.max(0, 1 - d / r) ** 2, open = (inside ? 0.12 : 1) * (car === null ? 1 : 0.45);
  const [west, east] = across(RIVER, Math.max(-OY, Math.min(RIVER_END, Math.min(H, y) - OY))), rx = x - OX, bank = Number.isFinite(west) ? Math.max(west - rx, 0, rx - east) : 99;
  // Water carries far over the flat banks, but the houses swallow it after two rows
  const river = (1 / (1 + bank / 6.5)) * Math.min(1, Math.max(0, 48 - bank) / 22), side = bank < 0.5 ? 0 : west > rx ? 1 : -1;
  const square = Math.hypot(x - OX - 1.5, y - OY + 77.5);
  return {
    cafe: out === 0 ? 1 : 0.3 * near(out, 9) * open, wind: open, river: river * open, ripple: near(bank, 9) * open, bankX: side * Math.min(1, bank / 5), bankY: 0, fountain: near(square, 24) * open, market: near(square, 26) * open,
    birds: (1 - night) * open * (y - OY < -3 && rx > -40 && rx < 52 ? 1 : 0.35), engine: car === null || moped ? 0 : 1, moped: car !== null && moped ? 1 : 0, tyres: 0, turns: car === null ? 1 : 0.8 + revs(car, top) * 1.5 + Math.abs(car) * 0.02,
  };
}

const LOUD = { cafe: 0.42, wind: 0.1, river: 0.95, ripple: 0.5, fountain: 0.8, market: 0.3, birds: 0.4, engine: 0.16, moped: 0.13, tyres: 0.3 };
type Layer = keyof typeof LOUD;
export class Ambient {
  /** 0 to 1, only for this player */
  volume = 0.25;
  private out: GainNode | null = null;
  private layers = new Map<Layer, { gain: GainNode; src: AudioBufferSourceNode; soft: BiquadFilterNode; pan: StereoPannerNode }>();
  /** recordings: on their way, there, or lost */
  private tapes = new Map<keyof typeof RECORDED, AudioBuffer | 'coming' | 'lost'>();
  private made = new Map<string, AudioBuffer>();
  private next = { cup: 0, steam: 0, bird: 0, bell: 0 };
  constructor(private context: () => AudioContext | null) {}

  private buffer(ctx: AudioContext, name: string, make: (rate: number) => Sound) {
    let b = this.made.get(name);
    if (!b) { const d = make(RATE); b = ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); this.made.set(name, b); }
    return b;
  }
  /** A recording as a loop without a seam; undefined while it is on its way. */
  private tape(ctx: AudioContext, name: keyof typeof RECORDED) {
    const have = this.tapes.get(name);
    if (have) return have === 'coming' ? undefined : have;
    this.tapes.set(name, 'coming');
    void (async () => {
      const r = await fetch(RECORDED[name]); if (!r.ok) throw new Error(`${r.status}`);
      const raw = await r.arrayBuffer(); let b: AudioBuffer;
      // At 32 kHz it takes a third less memory; old Safaris only know their own rate
      try { b = await new OfflineAudioContext(2, 1, 32_000).decodeAudioData(raw.slice(0)); } catch { b = await ctx.decodeAudioData(raw); }
      const cut = Math.floor(b.sampleRate * 0.06), over = Math.floor(b.sampleRate * 1.5), sides = Array.from({ length: b.numberOfChannels }, (_, i) => seamless(b.getChannelData(i).slice(cut, b.length - cut), over)), out = ctx.createBuffer(sides.length, sides[0].length, b.sampleRate);
      sides.forEach((s, i) => out.copyToChannel(s, i)); this.tapes.set(name, out);
    })().catch(() => { this.tapes.set(name, 'lost'); });
    return undefined;
  }
  private layer(ctx: AudioContext, name: Layer) {
    let l = this.layers.get(name);
    if (l) return l;
    const from: Partial<Record<Layer, keyof typeof RECORDED>> = { cafe: 'cafe', market: 'cafe', river: 'river', ripple: 'river', fountain: 'fountain', birds: 'birds' }, tape = from[name] && this.tape(ctx, from[name]!);
    if (from[name] && !tape) return undefined;
    const make: Partial<Record<Layer, (r: number) => Sound>> = { cafe: murmur, market: murmur, wind, river: (r) => water(r, false), ripple: (r) => water(r, true), fountain: (r) => water(r, true), engine, moped: putter, tyres: squeal };
    const src = ctx.createBufferSource(), gain = ctx.createGain(), soft = ctx.createBiquadFilter(), pan = ctx.createStereoPanner();
    if (tape && tape !== 'lost') src.buffer = tape; else if (make[name]) src.buffer = this.buffer(ctx, name === 'market' ? 'cafe' : name, make[name]!);
    src.loop = true; gain.gain.value = 0;
    soft.type = name === 'ripple' ? 'highpass' : 'lowpass'; soft.frequency.value = { cafe: 5200, market: 2600, wind: 900, river: 2600, ripple: 1500, fountain: 9000, birds: 9000, engine: 700, moped: 1500, tyres: 3200 }[name];
    if (name === 'ripple') src.playbackRate.value = 1.22;
    src.connect(soft).connect(gain).connect(pan).connect(this.out!); src.start(0, src.buffer ? Math.random() * src.buffer.duration : 0);
    l = { gain, src, soft, pan }; this.layers.set(name, l);
    return l;
  }
  private feet = 0;
  /** A footstep; side -1 left to 1 right. */
  step(on: Ground, loud: number, side: number) {
    const ctx = this.context(); if (!ctx || !this.out || ctx.state !== 'running' || this.volume === 0 || loud < 0.02) return;
    const k = this.feet = (this.feet + 1 + Math.floor(Math.random() * 3)) % 5; this.once(ctx, this.buffer(ctx, `foot${on}${k}`, (r) => foot(r, on, k)), loud, 0.94 + Math.random() * 0.12, side * 0.8 + (k % 2 ? 0.07 : -0.07));
  }
  private once(ctx: AudioContext, b: AudioBuffer, loud: number, rate = 1, side = Math.random() * 1.4 - 0.7) {
    const src = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
    src.buffer = b; src.playbackRate.value = rate; gain.gain.value = loud; pan.pan.value = Math.max(-1, Math.min(1, side));
    src.connect(gain).connect(pan).connect(this.out!); src.start();
  }
  /** Call often; everything glides. `quiet` while somebody talks; `side` says how far right (1) or left (-1) a direction is for me. */
  mix(a: Around, quiet: boolean, side: (x: number, y: number) => number = (x) => x) {
    const ctx = this.context();
    if (!ctx || ctx.state !== 'running') return;
    if (!this.out) { this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(ctx.destination); }
    const t = ctx.currentTime;
    this.out.gain.setTargetAtTime(this.volume * (quiet ? 0.45 : 1), t, 0.4);
    if (this.volume === 0) return;
    let built = false; // one new loop per call, so making them never holds up a picture for long
    for (const name of Object.keys(LOUD) as Layer[]) {
      const v = a[name] * LOUD[name];
      if (!this.layers.has(name)) { if (v < 0.002 || built) continue; built = true; }
      const l = this.layer(ctx, name);
      if (!l) continue; // still on its way
      l.gain.gain.setTargetAtTime(v, t, name === 'tyres' ? 0.05 : 0.5);
      if (name === 'river' || name === 'ripple') { l.pan.pan.setTargetAtTime(side(a.bankX, a.bankY) * 0.75, t, 0.25); if (name === 'river') l.soft.frequency.setTargetAtTime(700 + 9500 * a.river ** 1.3, t, 0.4); } // far water is only a rush
      if (name === 'engine' || name === 'moped') l.src.playbackRate.setTargetAtTime(a.turns, t, 0.15);
    }
    if (built) return;
    const due = (k: keyof typeof this.next, from: number, to: number) => { if (t < this.next[k]) return false; const first = this.next[k] === 0; this.next[k] = t + from + Math.random() * (to - from); return !first; }, pick = Math.floor(Math.random() * 6);
    if (a.cafe > 0.5) { if (due('cup', 1.6, 7)) this.once(ctx, this.buffer(ctx, `clink${pick % 4}`, (r) => clink(r, pick)), 0.1 + Math.random() * 0.16, 0.94 + Math.random() * 0.12); if (due('steam', 22, 55)) this.once(ctx, this.buffer(ctx, 'steam', steam), 0.2); }
    if (a.birds > 0.1 && due('bird', 6, 22)) this.once(ctx, this.buffer(ctx, `bird${pick}`, (r) => bird(r, pick)), a.birds * (0.07 + Math.random() * 0.13), 0.92 + Math.random() * 0.16);
    if (a.market > 0.1 && due('bell', 9, 24)) this.once(ctx, this.buffer(ctx, 'bells', bells), a.market * 0.22);
  }
}
