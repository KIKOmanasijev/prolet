/** Internet radio played by our own mixer, without an <audio> element: iPhones and Safari let a live stream in an element go around the mixer (always, or once the microphone opens), and then nobody can turn it down. */

/** One piece of the stream: MP3 or AAC (ADTS). `s`: how long it sounds. */
export interface Frame { data: Uint8Array; s: number }
const RATES = [44100, 48000, 32000], AAC = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
const KB1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], KB2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
/** Length and duration of the frame that begins here, or null when none does. */
export function head(b: Uint8Array, i: number): { n: number; s: number; kind: number } | null {
  if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return null; const layer = (b[i + 1] >> 1) & 3, v = (b[i + 1] >> 3) & 3;
  if (layer === 0) { // AAC
    if ((b[i + 1] & 0xf0) !== 0xf0) return null; const rate = AAC[(b[i + 2] >> 2) & 15], n = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); return rate && n > 7 ? { n, s: (1024 * ((b[i + 6] & 3) + 1)) / rate, kind: 100 + ((b[i + 2] >> 2) & 15) } : null;
  }
  if (layer !== 1 || v === 1) return null; const kb = (v === 3 ? KB1 : KB2)[b[i + 2] >> 4], r = (b[i + 2] >> 2) & 3; if (!kb || r === 3) return null; // MP3
  const rate = RATES[r] / (v === 3 ? 1 : v === 2 ? 2 : 4), of = v === 3 ? 1152 : 576; return { n: Math.floor(((of / 8) * kb * 1000) / rate) + ((b[i + 2] >> 1) & 1), s: of / rate, kind: v * 4 + r };
}
/** Cuts what arrives into whole frames; what lies between them is skipped. */
export class Frames {
  private rest = new Uint8Array(0); private kind = -1;
  push(more: Uint8Array): Frame[] {
    const b = new Uint8Array(this.rest.length + more.length); b.set(this.rest); b.set(more, this.rest.length); const out: Frame[] = []; let i = 0;
    for (; i + 9 <= b.length;) {
      const h = head(b, i); if (!h || (this.kind >= 0 && h.kind !== this.kind)) { i++; continue; }
      if (i + h.n + 9 > b.length) { if (h.n > 9000) { i++; continue; } break; } // not all here yet
      if (head(b, i + h.n)?.kind !== h.kind) { i++; continue; } // only looked like one
      this.kind = h.kind; out.push({ data: b.slice(i, i + h.n), s: h.s }); i += h.n;
    }
    this.rest = b.slice(i); return out;
  }
}

/** Seconds decoded at a time; frames before and after it that only help the decoder to get going; how the pieces run into each other. */
const PIECE = 2, LEAD = 12, TAIL = 4, BLEND = 0.012;
export interface Part { buffer: AudioBuffer; /** where in it the sound begins */ from: number; s: number }
/** Decodes frames piece by piece so that the pieces fit together without a gap. */
export class Pieces {
  private had: Frame[] = []; private at = 0;
  constructor(private decode: (b: ArrayBuffer) => Promise<AudioBuffer>) {}
  async add(frames: Frame[]): Promise<Part[]> {
    this.had.push(...frames); const out: Part[] = [];
    for (;;) {
      const s = this.had[0]?.s ?? 1, n = Math.round(PIECE / s), end = this.at + n + TAIL; if (this.had.length < end) return out;
      const take = this.had.slice(0, end), bytes = new Uint8Array(take.reduce((k, f) => k + f.data.length, 0)); let o = 0; for (const f of take) { bytes.set(f.data, o); o += f.data.length; }
      // The same distance from the end each time: a decoder may leave out something at the start
      const buffer = await this.decode(bytes.buffer), from = buffer.duration - (n + TAIL) * s; if (n * s + from > 0.1) out.push({ buffer, from: Math.max(0, from), s: n * s + Math.min(0, from) });
      const next = this.at + n; this.had = this.had.slice(Math.max(0, next - LEAD)); this.at = Math.min(LEAD, next);
    }
  }
}
/** Plays the parts one after another, from `at` on. */
export function lay(ctx: BaseAudioContext, to: AudioNode, p: Part, at: number): AudioBufferSourceNode {
  const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = p.buffer; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + BLEND); g.gain.setValueAtTime(1, at + p.s); g.gain.linearRampToValueAtTime(0, at + p.s + BLEND);
  src.connect(g).connect(to); src.start(at, p.from, p.s + BLEND); src.onended = () => g.disconnect(); return src;
}

/** Waits this long before it begins, and holds no more than that ready, in seconds; gives up after ms without anything. */
const READY = 1, MOST = 25, DEAD = 12_000;
/** One station, from now until `stop()`. */
export class Stream {
  private off = new AbortController(); private next = 0; private on = new Set<AudioBufferSourceNode>(); private timer: ReturnType<typeof setTimeout> | undefined; private going = false;
  constructor(private ctx: AudioContext, private to: AudioNode, url: string, private playing: () => void, private lost: () => void) { void this.run(url).catch(() => {}).then(() => { if (!this.off.signal.aborted) { this.stop(); this.lost(); } }); }
  stop() { clearTimeout(this.timer); this.off.abort(); for (const s of this.on) try { s.stop(); } catch { /* over */ } this.on.clear(); }
  private alive() { clearTimeout(this.timer); this.timer = setTimeout(() => { if (!this.off.signal.aborted) { this.stop(); this.lost(); } }, DEAD); }
  private async run(url: string) {
    this.alive(); const r = await fetch(url, { signal: this.off.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok || !r.body) return;
    const from = r.body.getReader(), frames = new Frames(), pieces = new Pieces((b) => this.ctx.decodeAudioData(b));
    for (;;) {
      const { done, value } = await from.read(); if (done || this.off.signal.aborted) return;
      for (const p of await pieces.add(frames.push(value))) { if (this.off.signal.aborted) return; this.alive(); this.put(p); }
    }
  }
  private put(p: Part) {
    const now = this.ctx.currentTime; if (this.next > now + MOST) return; // the sound stands still, on a phone in the pocket
    if (this.next < now + 0.03) this.next = now + READY; const s = lay(this.ctx, this.to, p, this.next), end = s.onended; this.on.add(s); s.onended = (e) => { this.on.delete(s); end?.call(s, e); }; this.next += p.s;
    if (!this.going) { this.going = true; this.playing(); }
  }
}
