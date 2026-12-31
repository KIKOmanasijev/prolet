/** Dancing оро: where everybody in the circle is drawn, the tune, and jumping on the beat. */
import { BAR, chainOf, EIGHTH, offBeat, ONBEAT, oroAt, OROS, spotIn } from '../shared/oro.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import { isPig } from '../shared/look.js';
import type { Burst } from './bursts.js';
import type { Actor } from './render.js';
import { CIRCLE } from '../shared/wedding.js';
import { wheelIcon } from './wheel-icons.js';
import './oro.css';

type Dancer = Player & { body?: { x: number; y: number } };
/** What this needs from the page; see Page in friends.ts. */
export interface Floor {
  me: Pick<Player, 'x' | 'y' | 'dir' | 'table'> & { car: number | null }; id(): string; others: Map<string, Dancer>; touch: boolean; send(m: ClientMsg): void; here(): void; still(): void; toast(text: string): void;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void; /** the circle of a wedding is only there while they dance, and has a band of its own */ dancing?(): boolean;
}
/* ---------- the tune ---------- */
/** Two bars a line, by eighths: the pitch over D and how many eighths it lasts. Made for this game. */
const TUNE: [at: number, note: number, long: number][][] = [
  [[0, 7, 2], [2, 8, 1], [3, 7, 2], [5, 4, 2], [7, 5, 1], [8, 4, 1], [9, 1, 1], [10, 4, 2], [12, 0, 2]],
  [[0, 0, 1], [1, 1, 1], [2, 4, 1], [3, 5, 2], [5, 7, 2], [7, 8, 1], [8, 7, 1], [9, 5, 1], [10, 4, 1], [11, 1, 1], [12, 0, 2]],
  [[0, 12, 3], [3, 10, 1], [4, 8, 1], [5, 7, 2], [7, 8, 1], [8, 10, 1], [9, 8, 1], [10, 7, 2], [12, 4, 2]],
  [[0, 5, 1], [1, 7, 1], [2, 5, 1], [3, 4, 2], [5, 1, 2], [7, 4, 1], [8, 1, 1], [9, -2, 1], [10, 0, 4]],
];
const ORDER = [0, 1, 0, 1, 2, 3, 2, 3], ROOTS = [0, 0, 5, 0, 0, -2, 5, 0], hz = (n: number) => 293.66 * 2 ** (n / 12);
/** A trumpet with a lip that wobbles, a tuba, and both ends of a тапан. */
export const horn = (f: number, long: number, dark: number) => (rate: number) => {
  const s = (long * EIGHTH) / 1000 * 0.94, out = new Float32Array(Math.floor(rate * (s + 0.06))); let p = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, up = Math.min(1, t / 0.025), down = Math.max(0, Math.min(1, (s + 0.05 - t) / 0.07)), bright = up * (0.65 + 0.35 * Math.exp(-t * 7)) / dark; p += (2 * Math.PI * f * (1 + 0.006 * Math.sin(t * 36) * Math.min(1, t * 5) - 0.03 * Math.exp(-t * 60))) / rate;
    let v = 0; for (let h = 1; h <= 9 && f * h < rate / 2.2; h++) v += Math.sin(p * h) * Math.exp(-(h - 1) * (0.62 - 0.36 * bright)) * (h === 1 ? 0.7 : 1); out[i] = v * 0.24 * up * down * (0.75 + 0.25 * Math.exp(-t * 5));
  }
  return out;
};
export const skin = (low: boolean) => (rate: number) => {
  const out = new Float32Array(Math.floor(rate * (low ? 0.5 : 0.12))); let p = 0, seed = 9, n = 0;
  for (let i = 0; i < out.length; i++) { const t = i / rate; seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; n += (seed / 0x3fffffff - 1 - n) * (low ? 0.15 : 0.8); p += (2 * Math.PI * (low ? 62 + 60 * Math.exp(-t * 28) : 330)) / rate; out[i] = low ? Math.tanh(Math.sin(p) * 1.5 * Math.exp(-t * 8) + n * Math.exp(-t * 60)) * 0.9 : (n * 0.8 + Math.sin(p) * 0.3) * Math.exp(-t * 42); }
  return out;
};
export interface Tone { at: number; name: string; make: (rate: number) => Float32Array<ArrayBuffer>; loud: number }
/** What begins between two moments of the clock, in ms. */
export function tones(from: number, to: number): Tone[] {
  const out: Tone[] = [], add = (at: number, name: string, make: Tone['make'], loud: number) => { if (at >= from && at < to) out.push({ at, name, make, loud }); };
  for (let bar = Math.floor(from / BAR) - 1; bar * BAR < to; bar++) {
    const line = Math.floor(bar / 2), t0 = line * 2 * BAR, k = ((line % 8) + 8) % 8, half = ((bar % 2) + 2) % 2, root = ROOTS[k];
    for (const [at, note, long] of TUNE[ORDER[k]]) if (Math.floor(at / 7) === half) {
      add(t0 + at * EIGHTH, `horn${note}/${long}`, horn(hz(note), long, 1), 0.34); if (k > 1) { const low = note - (note === 7 || note === 1 || note === 8 ? 3 : 4); add(t0 + at * EIGHTH + 6, `alto${low}/${long}`, horn(hz(low), long, 1.5), 0.2); }
    }
    const b = bar * BAR; for (const [e, v] of [[0, 0], [3, 7], [5, 0]]) add(b + e * EIGHTH, `tuba${root + v}`, horn(hz(root + v - 24), 1.6, 2.2), e ? 0.36 : 0.5);
    for (const e of [1, 2, 4, 6]) add(b + e * EIGHTH, 'tek', skin(false), e === 2 || e === 4 ? 0.09 : 0.14); for (const e of [0, 3, 5]) add(b + e * EIGHTH, 'dum', skin(true), e ? 0.36 : 0.75);
  }
  return out;
}

/* ---------- the circle ---------- */
const HOP = 460, HEARD = 45, smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export class Oro {
  private seen = new Map<string, { i: number; n: number; at: number; x: number; y: number; last: number }>(); private hops = new Map<string, number>(); private played = 0; private sentAt = 0; private tunes = 0;
  private box = document.createElement('button'); private row = 0; private judged = -1; private flash = 0; private since = 0; private shown = '';
  constructor(hud: HTMLElement, private f: Floor) {
    this.box.id = 'oro'; this.box.type = 'button'; this.box.hidden = true; this.box.innerHTML = '<i><b></b></i><span><strong></strong><small></small></span>'; hud.append(this.box);
    this.box.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (this.mine) this.beat(); else this.join(); });
    // In the circle the key and the button for jumping belong to the beat
    const own = (e: Event) => { if (!this.mine || document.activeElement instanceof HTMLInputElement) return; e.preventDefault(); e.stopPropagation(); if (!(e as KeyboardEvent).repeat) this.beat(); };
    window.addEventListener('keydown', (e) => { if (e.code === 'Space') own(e); }, true); window.addEventListener('pointerdown', (e) => { if ((e.target as Element | null)?.closest?.('#jump')) own(e); }, true);
  }
  /** I am in the circle. */ get mine() { return this.f.others.get(this.f.id())?.oro !== undefined; }
  /** The circle I could join from here, or -1. With somebody in front of me E is about them, unless people dance already. */
  private free(met: boolean) { const { me } = this.f, p = this.f.others.get(this.f.id()); if (!p || p.oro || p.job || p.leash || me.table !== null || me.car !== null) return -1; const n = oroAt(me.x, me.y); if (n === CIRCLE && !this.f.dancing?.()) return -1; return n >= 0 && met && !this.many(n) ? -1 : n; }
  private many(n: number) { return chainOf(this.f.others.values(), n).length; }
  private join() { this.f.still(); this.f.here(); this.f.send({ t: 'oro', do: 'in' }); }
  /** What E does. */
  use(met: boolean): { label: string; x: number; y: number; run: () => void } | null { const { me } = this.f, at = { x: me.x, y: me.y - 1.4 }; return this.mine ? { label: 'Излези од орото', ...at, run: () => this.leave() } : this.free(met) >= 0 ? { label: 'Заиграј оро', ...at, run: () => this.join() } : null; }
  reset() { this.seen.clear(); this.hops.clear(); this.box.hidden = true; this.played = 0; }
  leave() { if (!this.mine) return; this.f.send({ t: 'oro', do: 'off' }); const p = this.f.others.get(this.f.id()); if (p) delete p.oro; this.seen.delete(this.f.id()); }
  hear(m: Extract<ServerMsg, { t: 'oro' }>) { if (m.name === undefined) { if (m.id !== this.f.id()) this.hops.set(m.id, performance.now()); } else if (m.id !== this.f.id()) this.f.toast(`${m.name} заигра оро: ${OROS[m.n ?? 0].name}. Придружи се!`); }
  /** A jump: on the first beat of a bar it counts. */
  beat() {
    if (!this.mine) return; const now = performance.now(), clock = Date.now(), off = offBeat(clock), bar = Math.round((clock - off) / BAR); if (now - (this.hops.get(this.f.id()) ?? -1e9) < 350) return;
    this.hops.set(this.f.id(), now); const good = Math.abs(off) <= ONBEAT; if (good && this.judged === bar) return;
    if (good) { this.row = this.judged === bar - 1 ? this.row + 1 : 1; this.judged = bar; this.f.send({ t: 'oro', do: 'beat' }); } else this.row = 0;
    this.flash = now; this.box.className = good ? 'in on' : 'in off'; this.say(good ? (this.row > 1 ? `Во такт! ${this.row} по ред` : 'Во такт!') : off < 0 ? 'Малку прерано' : 'Малку доцна');
  }
  private say(text: string, help = this.f.touch ? 'Скокни кога прстенот ќе се затвори' : 'Space кога прстенот ќе се затвори. E: излези') { if (this.shown === text + help) return; this.shown = text + help; this.box.querySelector('strong')!.textContent = text; this.box.querySelector('small')!.textContent = help; }
  /** Where this one is right now; asking again in the same picture gives the same. */
  private spot(p: Dancer, i: number, n: number, now: number) {
    let s = this.seen.get(p.id); if (!s) { const own = p.id === this.f.id(); this.seen.set(p.id, (s = { i, n, at: now, x: own ? this.f.me.x : p.body?.x ?? p.x, y: own ? this.f.me.y : p.body?.y ?? p.y, last: now })); }
    const k = 1 - Math.exp(-(now - s.last) / 350); s.last = now; s.i += (i - s.i) * k; s.n += (n - s.n) * k; const q = spotIn(p.oro![0], s.i, s.n, Date.now()), in_ = smooth((now - s.at) / 900);
    return { ...q, x: s.x + (q.x - s.x) * in_, y: s.y + (q.y - s.y) * in_ };
  }
  /** Moves me along; false when I do not dance. Walking off ends it. */
  step(dx: number, dy: number, now: number): boolean {
    const id = this.f.id(), p = this.f.others.get(id); if (!p?.oro) { this.since = 0; return false; } if (!this.since) { this.since = now; this.row = 0; }
    if (Math.hypot(dx, dy) > 0.3 && now - this.since > 700) { this.leave(); return false; }
    const chain = chainOf(this.f.others.values(), p.oro[0]), q = this.spot(p, chain.indexOf(p), chain.length, now), { me } = this.f; me.x = q.x; me.y = q.y; const a = q.angle; me.dir = Math.abs(Math.sin(a)) > Math.abs(Math.cos(a)) ? (Math.sin(a) > 0 ? 2 : 1) : Math.cos(a) > 0 ? 0 : 3;
    if (now - this.sentAt > 600) { this.sentAt = now; this.f.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: false }); }
    return true;
  }
  /** Every picture: puts the dancers into their circles, plays what is due, and shows the beat. `flat`: the map has no joints. */
  dress(actors: Actor[], now: number, flat: boolean, met: boolean) {
    const mine = this.mine, could = mine ? -1 : this.free(met), show = mine || could >= 0; if (this.box.hidden === show) this.box.hidden = !show;
    if (mine !== this.box.classList.contains('in')) { this.box.className = mine ? 'in' : ''; if (mine) this.say('Држи се за раце!'); }
    if (could >= 0) { const n = this.many(could); this.say(n ? 'Влези во орото' : 'Заиграј оро', `${n ? (n === 1 ? 'Играат: 1. ' : `Играат: ${n}. `) : ''}${this.f.touch ? 'Допри тука' : 'Притисни E'}`); }
    if (mine) { const left = -offBeat(Date.now()), t = left < 0 ? left + BAR : left, b = this.box; b.style.setProperty('--ring', String(1 + (t / BAR) * 1.6)); b.style.setProperty('--seen', String(1 - (t / BAR) * 0.7)); if (this.flash && now - this.flash > 700) { this.flash = 0; b.className = 'in'; } }
    let loud = 0, at = [0, 0, 1];
    for (let n = 0; n < OROS.length; n++) {
      const chain = chainOf(this.f.others.values(), n); if (!chain.length) continue;
      const mid = spotIn(n, 0, 1, 0), far = Math.hypot(mid.x - this.f.me.x, mid.y - this.f.me.y), l = n === CIRCLE ? 0 : Math.max(0, 1 - far / HEARD) ** 1.5; if (l > loud) { loud = l; at = [mid.x, mid.y, far]; } if (far < HEARD && now - this.tunes > 1600) { this.tunes = now; this.f.burst({ kind: 'tune', x: mid.x, y: mid.y, h: 2, at: now }); }
      chain.forEach((p, i) => {
        const a = actors.find((q) => q.id === p.id); if (!a || a.seat) return; const q = this.spot(p, i, chain.length, now), hop = (now - (this.hops.get(p.id) ?? -1e9)) / HOP;
        a.x = q.x; a.y = q.y; a.angle = q.angle; a.heading = ((Math.round(q.angle / (Math.PI / 4)) + 16) % 8) as Actor['heading']; a.speed = 0; a.leap = undefined; a.air = undefined; a.anim = 'idle'; a.cup = null; a.holds = null;
        a.act = { k: 'oro', t: Date.now() / BAR % 72, side: 0, v: [i ? 0 : 1, i === chain.length - 1 ? 1 : 0], ...(hop < 1 && { hop }) };
        if (flat || isPig(a.outfit.look)) { a.anim = 'walk'; a.frame = Math.floor((Date.now() / BAR) * 14) % 8; if (flat && !i) a.badge = wheelIcon('oro'); } else a.raise = a.act;
      });
    }
    for (const id of this.seen.keys()) if (!this.f.others.get(id)?.oro) this.seen.delete(id);
    this.music(loud, at);
  }
  private music(loud: number, [x, y, far]: number[]) {
    const now = Date.now(); if (loud < 0.02) { this.played = 0; return; } if (!this.played || this.played < now - 500) this.played = now; if (this.played > now + 250) return;
    const { me } = this.f, k = Math.min(1, 1.5 / Math.max(0.01, far)); // the page only knows sounds close by: this one comes from its direction, and is as loud as it should be
    for (const n of tones(this.played, now + 500)) this.f.sound(`oro ${n.name}`, n.make, me.x + (x - me.x) * k, me.y + (y - me.y) * k, loud * n.loud, (n.at - now) / 1000); this.played = now + 500;
  }
}
