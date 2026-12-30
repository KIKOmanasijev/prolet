/** Коледе for me: wood into the arms and into the fire, the song at the doors with its beats, and the pictures of it on the flat map. */
import { BEATS, doorAt, DOORS, EMBERS, evening, EXACT, fireAt, FIRES, HOLDS, season, SONG, stepOf, tonight, VERSE, WARM, WOOD, woodAt, type News } from '../shared/koleda.js';
import type { ClientMsg, Player } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
import type { Burst } from './bursts.js';
import type { Actor } from './render.js';
import './koleda.css';

export interface Street {
  me: Pick<Player, 'x' | 'y' | 'table'> & { car: number | null }; id(): string; others: Map<string, Player & { bubble?: string; bubbleUntil: number }>; touch: boolean; send(m: ClientMsg): void; here(): void; toast(text: string): void; info(text: string): void; spot(x: number, h: number, y: number): [number, number] | null;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void;
}
/** What there is to see, for either picture. `logs` per fire; `open`: how far a door stands open, 0 to 1. */
export interface Shown { on: boolean; logs: number[]; gone: Set<number>; open: number[] }
const TUNE = [392, 440, 494, 523, 494, 392], OPEN = 6000;
/** One note, sung more than played. */
const note = (f: number) => (rate: number) => { const n = Math.floor(rate * 0.62), out = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / rate; p += (2 * Math.PI * f * (1 + 0.006 * Math.sin(t * 34))) / rate; out[i] = 0.42 * (Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.22 * Math.sin(3 * p) + 0.1 * Math.sin(4 * p)) * Math.min(1, t * 26) * Math.min(1, (0.62 - t) * 9); } return out; };
const pop = (rate: number) => { const n = Math.floor(rate * 0.09), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = (Math.random() * 2 - 1) * Math.exp((-i / rate) * 70) * 0.9; return out; };
const knock = (rate: number) => { const n = Math.floor(rate * 0.22), out = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / rate; out[i] = 0.8 * Math.sin(2 * Math.PI * 170 * t) * Math.exp(-t * 32) + 0.3 * (Math.random() * 2 - 1) * Math.exp(-t * 90); } return out; };

export class Koleda {
  private box = document.createElement('div'); private drew = ''; private looked = 0; private popAt = 0; private told = false;
  private mine = 0; private done = new Set<number>(); private openAt = new Map<number, number>(); private totals: number[] = FIRES.map(() => 0);
  private song: { door: number; at: number; x: number; y: number; hits: Map<number, boolean> } | null = null;
  readonly shown: Shown = { on: false, logs: FIRES.map(() => EMBERS), gone: new Set(), open: DOORS.map(() => 0) };
  constructor(hud: HTMLElement, private f: Street) { this.box.id = 'koleda'; this.box.hidden = true; this.box.setAttribute('role', 'status'); hud.append(this.box); this.box.addEventListener('pointerdown', () => { if (this.song) this.hit(); }); }
  get singing() { return !!this.song; }

  hear(m: News) {
    if (m.fires) { this.shown.logs = m.fires.map((q) => q[0]); this.totals = m.fires.map((q) => q[1]); if (!this.told && evening(Date.now())) { this.told = true; this.f.info(tonight(Date.now()) ? 'Вечерва е Коледе! Носи дрва на огнот и пеј по вратите.' : 'Маалата собираат дрва за Коледе. Донеси и ти на огнот, и запеј по вратите!'); } }
    if (m.gone) this.shown.gone = new Set(m.gone); if (m.mine !== undefined) this.mine = m.mine; if (m.done) this.done = new Set(m.done);
    if (m.sings) { const [id, door] = m.sings; if (id !== this.f.id()) this.sing(id, door, false); }
    if (m.open) { const [id, door] = m.open, [x, y] = this.wall(door); this.openAt.set(door, performance.now()); this.f.sound('knock', knock, x, y, 0.4); this.f.burst({ kind: 'heart', x, y, h: 2, at: performance.now() }); if (id === this.f.id()) this.f.burst({ kind: 'coin', x: this.f.me.x, y: this.f.me.y, h: 1.9, at: performance.now() }); }
  }
  private wall(d: number): [number, number] { return [DOORS[d].at[0] + OX, DOORS[d].at[1] + OY]; }
  /** The words over the head, and the tune, which others hear too. */
  private sing(id: string, door: number, mine: boolean) {
    const [x, y] = stepOf(door); VERSE.forEach((line, i) => setTimeout(() => { const q = this.f.others.get(id); if (!q || (mine && !this.song)) return; q.bubble = line; q.bubbleUntil = performance.now() + 1650; }, BEATS[i * 2] - 100));
    if (!mine) BEATS.forEach((ms, i) => this.f.sound(`kol${i}`, note(TUNE[i]), x + OX, y + OY, 0.12, ms / 1000));
  }
  private hit() {
    const s = this.song; if (!s) return; const t = performance.now() - s.at, i = BEATS.findIndex((b, k) => !s.hits.has(k) && Math.abs(b - t) < 425); if (i < 0) return;
    const ok = Math.abs(BEATS[i] - t) <= EXACT; s.hits.set(i, ok); this.f.sound(ok ? `kol${i}` : 'kolx', note(ok ? TUNE[i] : 175), this.f.me.x, this.f.me.y, ok ? 0.2 : 0.09);
    if (ok) this.f.burst({ kind: 'tune', x: this.f.me.x, y: this.f.me.y, h: 1.9, at: performance.now() });
  }

  /** What E does here. */
  use(): { label: string; tap?: string | null; x: number; y: number; hint: boolean; run: () => void } | null {
    const { me } = this.f, now = Date.now(); if (!this.shown.on || me.table !== null || me.car !== null) return null;
    if (this.song) return { label: 'Пеј!', tap: 'Пеј!', x: me.x, y: me.y - 1.4, hint: false, run: () => this.hit() };
    const act = (what: 'take' | 'feed') => () => { this.f.here(); this.f.send({ t: 'koleda', do: what }); };
    const i = this.mine ? fireAt(me.x, me.y) : -1; if (i >= 0) return { label: this.mine > 1 ? 'Фрли ги дрвата во огнот' : 'Фрли го дрвото во огнот', tap: 'Во огнот', x: FIRES[i].at[0] + OX, y: FIRES[i].at[1] + OY - 1.6, hint: true, run: act('feed') };
    const w = this.mine < HOLDS ? woodAt(me.x, me.y, (n) => this.shown.gone.has(n)) : -1; if (w >= 0) return { label: 'Земи дрва за Коледе', tap: 'Земи дрва', x: WOOD[w][0] + OX, y: WOOD[w][1] + OY - 0.5, hint: true, run: act('take') };
    const d = evening(now) ? doorAt(me.x, me.y) : -1; if (d < 0 || this.done.has(d)) return null; const [x, y] = this.wall(d);
    return { label: 'Запеј „Коледе“ на вратата', tap: 'Запеј', x, y: y - 1.6, hint: true, run: () => {
      this.f.here(); this.f.send({ t: 'koleda', do: 'sing' }); this.f.sound('knock', knock, x, y, 0.5); this.song = { door: d, at: performance.now(), x: me.x, y: me.y, hits: new Map() }; this.sing(this.f.id(), d, true);
    } };
  }
  /** Nobody walks into the flames. */
  keep() { const { me } = this.f; if (!this.shown.on || me.car !== null) return; const i = fireAt(me.x, me.y, 1.35); if (i < 0) return; const x = FIRES[i].at[0] + OX, y = FIRES[i].at[1] + OY, d = Math.hypot(me.x - x, me.y - y) || 0.01; me.x = x + ((me.x - x) / d) * 1.36; me.y = y + ((me.y - y) / d) * 1.36; }

  /** Every picture. */
  dress(actors: Actor[], now: number, flat: boolean) {
    const { me } = this.f, clock = Date.now(); this.shown.on = season(clock); if (!this.shown.on) { if (!this.box.hidden) this.reset(); return; }
    for (let i = 0; i < DOORS.length; i++) { const t = now - (this.openAt.get(i) ?? -1e9); this.shown.open[i] = t > OPEN ? 0 : Math.min(1, t / 300, (OPEN - t) / 500); }
    const near = fireAt(me.x, me.y, 14); if (near >= 0 && now > this.popAt) { this.popAt = now + 90 + Math.random() * 520; this.f.sound('pop', pop, FIRES[near].at[0] + OX, FIRES[near].at[1] + OY, 0.05 + Math.random() * 0.13); }
    const s = this.song;
    if (s) {
      const t = now - s.at; if (Math.hypot(me.x - s.x, me.y - s.y) > 1.3 || me.table !== null || me.car !== null) { this.song = null; this.f.toast('Песната прекина'); }
      else if (t > SONG) { this.song = null; this.f.send({ t: 'koleda', do: 'sung', hits: [...s.hits.values()].filter(Boolean).length }); }
      else return this.track(t, s.hits);
    }
    if (now - this.looked < 200) return; this.looked = now;
    if (this.mine) { let best = 0, d = Infinity; FIRES.forEach((q, i) => { const e = Math.hypot(q.at[0] + OX - me.x, q.at[1] + OY - me.y); if (e < d) { d = e; best = i; } }); return this.say(`Носиш ${this.mine} од ${HOLDS} дрва`, d < 4 ? 'Фрли ги во огнот' : `${FIRES[best].name}: ${Math.round(d)} м ${this.arrow(best)}`); }
    const f = me.car === null ? fireAt(me.x, me.y, 9) : -1; if (f < 0) return this.say('', '');
    this.say(FIRES[f].name, `${fireAt(me.x, me.y, WARM) >= 0 ? 'Топло ти е и се одмораш. ' : ''}${this.totals[f] ? `Донесени дрва: ${this.totals[f]}` : 'Донеси дрва да гори повисоко'}`);
  }
  /** Which way the fire is on the screen. */
  private arrow(i: number) { const { me } = this.f, a = this.f.spot(me.x, 0, me.y), dx = FIRES[i].at[0] + OX - me.x, dy = FIRES[i].at[1] + OY - me.y, d = Math.hypot(dx, dy) || 1, b = this.f.spot(me.x + dx / d, 0, me.y + dy / d); if (!a || !b) return ''; return ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 4)) + 8) % 8]; }
  private say(text: string, help: string) { const key = text + help; if (this.drew === key) return; this.drew = key; this.box.hidden = !text; this.box.className = ''; this.box.innerHTML = '<strong></strong><small></small>'; this.box.querySelector('strong')!.textContent = text; this.box.querySelector('small')!.textContent = help; }
  /** The words and six stars; a light runs along, and at every star one sings. */
  private track(t: number, hits: Map<number, boolean>) {
    const line = Math.min(2, Math.max(0, Math.floor((t - BEATS[0] + 425) / (BEATS[2] - BEATS[0])))), key = `song${line}`, pct = (ms: number) => ((ms - BEATS[0] + 900) / (BEATS[5] - BEATS[0] + 1500)) * 100;
    if (this.drew !== key) { this.drew = key; this.box.hidden = false; this.box.className = 'song'; this.box.innerHTML = `<strong>${VERSE[line]}</strong><div class="track">${BEATS.map((b) => `<i style="left:${pct(b).toFixed(1)}%"></i>`).join('')}<b></b></div><small>${this.f.touch ? 'Допри' : 'Притисни E'} кога светлото е на ѕвезда</small>`; }
    const run = this.box.querySelector<HTMLElement>('b')!; run.style.left = `${Math.max(0, Math.min(100, pct(t)))}%`; this.box.querySelectorAll('i').forEach((e, i) => { const h = hits.get(i), c = h ? 'hit' : h === false || t > BEATS[i] + 425 ? 'miss' : ''; if (e.className !== c) e.className = c; });
  }
  reset() { this.song = null; this.mine = 0; this.box.hidden = true; this.drew = ''; }

  /** The flat map: fires, wood and the doors with a wreath. `s`: pixels of the canvas to one of the page. */
  paint(c: CanvasRenderingContext2D, s: number, now: number) {
    if (!this.shown.on) return; const at = (x: number, h: number, y: number): [number, number] => { const q = this.f.spot(x + OX, h, y + OY)!; return [q[0] * s, q[1] * s]; }, m = at(1, 0, 0)[0] - at(0, 0, 0)[0], out = (x: number, y: number) => x < -m * 4 || y < -m * 4 || x > c.canvas.width + m * 4 || y > c.canvas.height + m * 4;
    c.save(); c.lineCap = 'round'; const stick = (x: number, y: number, a: number, l: number, col: string) => { for (const [w, k] of [[0.2, '#1c1420'], [0.12, col]] as const) { c.strokeStyle = k; c.lineWidth = m * w; c.beginPath(); c.moveTo(x - Math.cos(a) * l * m, y - Math.sin(a) * l * m); c.lineTo(x + Math.cos(a) * l * m, y + Math.sin(a) * l * m); c.stroke(); } };
    WOOD.forEach(([x, y], i) => { if (this.shown.gone.has(i)) return; const [px, py] = at(x, 0, y); if (out(px, py)) return; stick(px, py, 0.3, 0.42, '#8a5f38'); stick(px, py - m * 0.08, -0.35, 0.38, '#b07d48'); });
    DOORS.forEach((d, i) => { const [px, py] = at(d.at[0] + d.out[0] * 0.3, 0.9, d.at[1] + d.out[1] * 0.3); if (out(px, py)) return; if (evening(Date.now())) { const g = c.createRadialGradient(px, py, 0, px, py, m * (1 + this.shown.open[i])); g.addColorStop(0, 'rgba(255,200,110,.6)'); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(px - 2 * m, py - 2 * m, 4 * m, 4 * m); } c.lineWidth = m * 0.13; c.strokeStyle = '#2f7a42'; c.beginPath(); c.arc(px, py, m * 0.23, 0, 7); c.stroke(); c.fillStyle = '#d8303c'; c.fillRect(px - m * 0.09, py + m * 0.14, m * 0.18, m * 0.18); });
    FIRES.forEach((f, i) => {
      const [x, y] = at(f.at[0], 0, f.at[1]); if (out(x, y)) return; const k = sizeOf(this.shown.logs[i]) * m; const g = c.createRadialGradient(x, y, 0, x, y, k * 3); g.addColorStop(0, 'rgba(255,170,60,.42)'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(x - k * 3, y - k * 3, k * 6, k * 6);
      for (const a of [0.45, Math.PI - 0.45, 0.05]) stick(x, y, a, (k / m) * 0.62, '#6a452a');
      for (const [w, h, col] of [[0.52, 1.5, '#e8541e'], [0.36, 1.1, '#ff9a2a'], [0.2, 0.7, '#ffe27a']] as const) for (const o of [-1, 0, 1]) { const q = Math.sin(now / 130 + o * 2.1 + w * 9), top = h * (o ? 0.62 : 1) * (0.88 + 0.12 * q); c.fillStyle = col; c.beginPath(); c.moveTo(x + (o * 0.42 - w) * k * 0.7, y); c.quadraticCurveTo(x + (o * 0.42 - w * 0.9) * k * 0.7, y - top * k * 0.5, x + (o * 0.34 + q * 0.07) * k, y - top * k); c.quadraticCurveTo(x + (o * 0.42 + w * 0.9) * k * 0.7, y - top * k * 0.5, x + (o * 0.42 + w) * k * 0.7, y); c.fill(); }
    }); c.restore();
  }
}
/** How large a fire is with so much wood: about its half width in metres. */
export const sizeOf = (logs: number) => 0.6 + 0.042 * logs;
