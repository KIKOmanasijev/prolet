import { decode, encode } from '../shared/audio.js';
import { WORKLET } from './worklet.js';
import { bark, whine } from './bark.js';

/** Microphone, speakers and "who is talking" meters. */
interface Meter { node: AnalyserNode; src: AudioNode; until: number }

/** What a phone should do with its sound; only iPhones have this. Calls: out of the loudspeaker, not the one at the ear. */
const session = (type: 'playback' | 'play-and-record') => { try { const s = (navigator as { audioSession?: { type: string } }).audioSession; if (s) s.type = type; } catch { /* stays as it is */ } };
/** How much louder voices are on a phone. */
const BOOST = 3;
/** What holds voices back also makes them this much louder; on a computer they stay as they come. */
const EVEN = 0.52;

export class Sound {
  private ctx: AudioContext | null = null;
  private meters = new Map<string, Meter>();
  private players = new Map<string, HTMLAudioElement>();
  private buf = new Float32Array(512);
  track: MediaStreamTrack | null = null;
  private worklet: Promise<void> | null = null;
  private tap: AudioNode[] = [];
  private speakers = new Map<string, AudioWorkletNode>();
  private loudUntil = 0;
  private muted = new Set<string>();
  private levels = new Map<string, number>();
  private faint = new Map<string, GainNode>();
  private gains = new Map<string, GainNode>();
  /** iPhones ignore the volume of an element; there, faint voices go through the mixer instead. */
  private fixed = (() => { try { const a = new Audio(); a.volume = 0.5; return a.volume !== 0.5; } catch { return false; } })();

  private out: GainNode | null = null; private strong = 1;
  /** How loud this player wants people to be: 1 is as they come, 2 the most. */
  get people() { return this.strong; }
  set people(v: number) { this.strong = Math.max(0, Math.min(2, v)); if (this.out && this.ctx) this.out.gain.setTargetAtTime(this.lift(), this.ctx.currentTime, 0.05); for (const id of this.players.keys()) this.apply(id); }
  private lift() { return (this.phone ? BOOST : 1) * this.strong; }
  /** Where voices go when they go through the mixer. On a phone louder than they come, and held back before they crackle. */
  private voices(): AudioNode {
    const ctx = this.ctx!;
    if (this.out) return this.out;
    const up = ctx.createGain(), hold = ctx.createDynamicsCompressor(), down = ctx.createGain();
    down.gain.value = this.phone ? 1 : EVEN; up.gain.value = this.lift(); hold.threshold.value = -10; hold.knee.value = 8; hold.ratio.value = 14; hold.attack.value = 0.003; hold.release.value = 0.2;
    up.connect(hold).connect(down).connect(ctx.destination);
    return (this.out = up);
  }

  /** `phone`: while a microphone is open a phone plays an element as quietly as a call at the ear, but the mixer over its loudspeaker; so there every voice goes through the mixer. `onFrame` gets 60 ms pieces of my voice, for people reached through the server. */
  constructor(private onFrame: (bytes: Uint8Array) => void, private phone = false) { this.fixed ||= phone; }

  private load() {
    const ctx = this.ctx!;
    return (this.worklet ??= ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }))));
  }

  get context() { return this.ctx; }

  private barks: AudioBuffer[] = [];
  private whines: AudioBuffer[] = [];
  /** loudness 0 to 1, side -1 (left) to 1 (right) */
  bark(loudness: number, side: number) { this.dog(this.barks, bark, [0.94, 1, 1.07], loudness * 0.32, side); }
  whine(loudness: number, side: number) { this.dog(this.whines, whine, [0.96, 1.04], loudness * 0.24, side); }
  private dog(made: AudioBuffer[], make: typeof bark, pitches: number[], loudness: number, side: number) {
    const ctx = this.ctx;
    if (!ctx || loudness < 0.006 || ctx.state !== 'running') return;
    if (!made.length) made.push(...pitches.map((p) => { const d = make(ctx.sampleRate, p), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); return b; }));
    const src = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
    src.buffer = made[Math.floor(Math.random() * made.length)];
    gain.gain.value = loudness;
    pan.pan.value = Math.max(-0.7, Math.min(0.7, side));
    src.connect(gain).connect(pan).connect(ctx.destination);
    src.start();
  }

  /** Gets everything I say, 60 ms at a time, while a voice message is recorded. */
  tape: ((pcm: Float32Array) => void) | null = null;
  private files = new Map<string, Promise<AudioBuffer>>();
  /** Plays a recording, or a file, as somebody's voice; `done` when it is over. What comes back stops it, without `done`. */
  clip(what: Float32Array | string, rate: number, loudness: number, done: () => void): () => void {
    const ctx = this.ctx; let on = true, src: AudioBufferSourceNode | null = null; const over = () => { if (on) { on = false; done(); } };
    if (!ctx) { queueMicrotask(over); return () => { on = false; }; }
    const go = (b: AudioBuffer) => { if (!on) return; src = ctx.createBufferSource(); const gain = ctx.createGain(); src.buffer = b; gain.gain.value = loudness; src.connect(gain).connect(this.voices()); src.onended = over; src.start(); };
    if (typeof what !== 'string') { const b = ctx.createBuffer(1, Math.max(1, what.length), rate); b.copyToChannel(what as Float32Array<ArrayBuffer>, 0); go(b); } else {
      let f = this.files.get(what); if (!f) { f = fetch(what).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)); this.files.set(what, f); }
      f.then(go, () => { this.files.delete(what); over(); });
    }
    return () => { on = false; try { src?.stop(); } catch { /* over already */ } };
  }

  private made = new Map<string, AudioBuffer>();
  /** How loud this player wants the town, 0 to 1; its short sounds follow that as well. */
  town = () => 1;
  /** A short sound; `make` runs once per name. The phone is not one of the town. */
  effect(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, loudness: number, side = 0, after = 0, town = true) {
    const ctx = this.ctx; if (town) loudness *= Math.min(1, this.town() * 2);
    if (!ctx || loudness < 0.004 || ctx.state !== 'running') return;
    let b = this.made.get(name);
    if (!b) { const d = make(24_000); b = ctx.createBuffer(1, d.length, 24_000); b.copyToChannel(d, 0); this.made.set(name, b); }
    const src = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
    src.buffer = b; gain.gain.value = loudness; pan.pan.value = Math.max(-0.8, Math.min(0.8, side));
    src.connect(gain).connect(pan).connect(ctx.destination); src.start(ctx.currentTime + Math.max(0, after));
  }

  /** Must run inside a click so the browser lets us play sound. */
  unlock() {
    try { this.ctx ??= new AudioContext(); } catch (e) { return console.warn('no sound', e); } // the town is fine without
    if (this.phone && !this.track) session('playback'); // also heard when the phone is set to silent
    void this.ctx.resume().catch(() => {});
    void this.load().catch((e) => console.warn('voice worklet', e));
    for (const p of this.players.values()) void p.play().catch(() => {});
  }

  async openMic(): Promise<MediaStreamTrack> {
    if (this.track?.readyState === 'live') return this.track;
    if (!navigator.mediaDevices) throw new Error('no microphone support');
    if (this.phone) session('play-and-record'); // before the microphone opens, or it does not
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).catch((e) => { if (this.phone) session('playback'); throw e; });
    this.track = stream.getAudioTracks()[0];
    this.meter('me', stream);
    void this.capture(stream, this.track).catch((e) => console.warn('voice capture', e));
    return this.track;
  }

  private async capture(stream: MediaStream, track: MediaStreamTrack) {
    if (!this.ctx) return;
    await this.load();
    if (this.track !== track) return;
    const src = this.ctx.createMediaStreamSource(stream), low = this.ctx.createBiquadFilter(), tap = new AudioWorkletNode(this.ctx, 'mic-tap');
    low.type = 'lowpass';
    low.frequency.value = 7000;
    src.connect(low).connect(tap).connect(this.ctx.destination); // tap itself stays silent
    tap.port.onmessage = (e: MessageEvent<Float32Array>) => {
      if (!track.enabled) return;
      this.tape?.(e.data);
      const now = performance.now();
      if (e.data.some((v) => Math.abs(v) > 0.006)) this.loudUntil = now + 600;
      if (now < this.loudUntil) this.onFrame(encode(e.data)); // silence is not worth sending
    };
    this.tap = [src, low, tap];
  }

  /** Everybody whose voice can reach me now. */
  known() { return [...this.levels.keys()]; }
  /** How loud somebody is for me, 0 to 1. */
  level(id: string, v: number) {
    if (Math.abs((this.levels.get(id) ?? -1) - v) < 0.004) return;
    this.levels.set(id, v);
    this.apply(id);
    if (this.ctx) this.gains.get(id)?.gain.setTargetAtTime(v, this.ctx.currentTime, 0.08);
  }
  private apply(id: string) {
    const p = this.players.get(id), v = this.levels.get(id) ?? 0;
    if (!p) return;
    const mixed = this.phone || this.strong > 1 || (this.fixed && v * this.strong < 1); // an element is never louder than 1
    p.volume = Math.min(1, v * this.strong);
    p.muted = this.muted.has(id) || v === 0 || mixed;
    const faint = this.faint.get(id);
    if (faint && this.ctx) faint.gain.setTargetAtTime(this.muted.has(id) || !mixed ? 0 : v, this.ctx.currentTime, 0.08);
  }

  /** Silence one person, only for me. Works for both ways a voice can reach us. */
  mute(id: string, on: boolean) {
    if (on) this.muted.add(id); else this.muted.delete(id);
    this.apply(id);
    if (on) this.speakers.get(id)?.port.postMessage(null); // drop what was still queued
    if (on) this.forget(id);
  }
  private forget(id: string) {
    if (!this.speakers.has(id)) return;
    this.speakers.get(id)!.disconnect(); this.unmeter(`via-${id}`); this.speakers.delete(id); this.gains.get(id)?.disconnect(); this.gains.delete(id);
  }

  /** Voice of somebody who reaches us through the server. */
  async hear(id: string, bytes: Uint8Array) {
    if (!this.ctx || this.muted.has(id)) return;
    await this.load();
    if (this.muted.has(id)) return;
    let s = this.speakers.get(id);
    if (!s) {
      s = new AudioWorkletNode(this.ctx, 'speaker', { numberOfInputs: 0, outputChannelCount: [1] });
      const gain = this.ctx.createGain();
      gain.gain.value = this.levels.get(id) ?? 0;
      s.connect(gain).connect(this.voices());
      this.gains.set(id, gain);
      this.speakers.set(id, s);
      const node = this.ctx.createAnalyser();
      node.fftSize = 512;
      s.connect(node);
      this.meters.set(`via-${id}`, { node, src: s, until: 0 });
    }
    s.port.postMessage(decode(bytes));
  }
  /** Forget relayed speakers who are not in this list. */
  keep(ids: string[]) {
    for (const [id, s] of this.speakers) if (!ids.includes(id)) { s.port.postMessage(null); this.forget(id); }
  }

  closeMic() { if (this.phone && this.track) queueMicrotask(() => { if (!this.track) session('playback'); }); this.track?.stop(); this.track = null; for (const n of this.tap) n.disconnect(); this.tap = []; this.unmeter('me'); }

  play(id: string, track: MediaStreamTrack | null) {
    const old = this.players.get(id);
    if (old) { old.srcObject = null; old.remove(); this.players.delete(id); }
    this.unmeter(id);
    if (!track) return;
    const stream = new MediaStream([track]);
    const el = document.createElement('audio');
    el.autoplay = true;
    el.setAttribute('playsinline', '');
    el.srcObject = stream;
    document.body.append(el);
    this.players.set(id, el);
    this.apply(id);
    void el.play().catch(() => {});
    this.meter(id, stream);
  }

  private meter(id: string, stream: MediaStream) {
    this.unmeter(id);
    if (!this.ctx) return;
    const node = this.ctx.createAnalyser();
    node.fftSize = 512;
    const src = this.ctx.createMediaStreamSource(stream);
    src.connect(node);
    this.meters.set(id, { node, src, until: 0 });
    if (id === 'me') return;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(g).connect(this.voices());
    this.faint.set(id, g);
    this.apply(id);
  }
  private unmeter(id: string) { this.meters.get(id)?.src.disconnect(); this.meters.delete(id); this.faint.get(id)?.disconnect(); this.faint.delete(id); }

  /** gone from the town */
  drop(id: string) { this.levels.delete(id); this.forget(id); }

  talking(id: string, now: number): boolean { return !this.muted.has(id) && (this.loud(id, now) || this.loud(`via-${id}`, now)); }
  private loud(id: string, now: number) {
    const m = this.meters.get(id);
    if (!m) return false;
    m.node.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (const v of this.buf) sum += v * v;
    if (Math.sqrt(sum / this.buf.length) > 0.015) m.until = now + 250;
    return now < m.until;
  }
}
