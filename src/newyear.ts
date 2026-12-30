/** New Year on the square: the countdown, sparklers in the hand, and the rockets with their sound. */
import { SPARKLER } from '../shared/bag.js';
import { COMING, COUNT, festive, newYear, nextShow, onSquare, shells, showNow, type Show } from '../shared/newyear.js';
import type { ClientMsg, Player } from '../shared/protocol.js';
import { isPig } from '../shared/look.js';
import type { Burst } from './bursts.js';
import { whoosh } from './effects.js';
import { RISE_TIME } from './fireworks.js';
import { boom } from './guitar.js';
import type { Actor } from './render.js';
import './newyear.css';

/** What this needs from the page; see Page in friends.ts. */
export interface Sky {
  me: Pick<Player, 'x' | 'y' | 'table'> & { car: number | null }; id(): string; others: Map<string, Player>; touch: boolean; send(m: ClientMsg): void; here(): void; toast(text: string): void; info(text: string): void;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void;
}
/** One stroke of the countdown. */
const stroke = (high: boolean) => (rate: number) => { const out = new Float32Array(Math.floor(rate * (high ? 0.9 : 0.25))); for (let i = 0; i < out.length; i++) { const t = i / rate, f = high ? 1174.7 : 587.3; out[i] = 0.5 * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * Math.min(1, t * 200) * Math.exp(-t * (high ? 4 : 16)); } return out; };
/** How far a rocket is heard, in metres. */
const HEARD = 420, two = (n: number) => String(n).padStart(2, '0');
export const wait = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
export const greeting = (s: Show) => (s.year ? `Среќна Нова ${s.year}!` : s.old ? 'Среќна Стара Нова година!' : 'Огномет!');

export class NewYear {
  private box = document.createElement('button'); private big = document.createElement('div'); private done = 0; private looked = 0; private digit = -1; private told = 0; private shown = '';
  constructor(hud: HTMLElement, private f: Sky) {
    const { box, big } = this; box.id = 'newyear'; box.type = 'button'; box.hidden = true; box.innerHTML = '<strong></strong><small></small>'; big.id = 'zero'; big.hidden = true; big.setAttribute('aria-live', 'assertive'); hud.append(box, big);
    box.addEventListener('click', () => { box.blur(); this.light(); });
    window.addEventListener('keydown', (e) => { if (e.code !== 'KeyU' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.box.hidden || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) return; e.preventDefault(); this.light(); });
  }
  private get burning() { return this.f.others.get(this.f.id())?.hand === SPARKLER; }
  /** Waits on the square for a show that is not far away. */
  get waiting() { const { me } = this.f; if (!onSquare(me.x, me.y)) return false; const next = nextShow(Date.now()); return !!next && next.at - Date.now() < 35 * 60_000; }
  private light() { if (this.burning) return; const { me } = this.f; if (me.table !== null || me.car !== null) return this.f.toast(me.car !== null ? 'Прво излези од колата' : 'Прво стани'); this.f.here(); this.f.send({ t: 'sparkler' }); }
  reset() { this.box.hidden = this.big.hidden = true; this.done = 0; this.digit = -1; }
  /** Every picture. `flat`: on the map, where high up is out of the picture. */
  dress(actors: Actor[], now: number, flat: boolean) {
    const clock = Date.now(); if (!festive(clock)) { if (!this.box.hidden || !this.big.hidden) this.reset(); return; }
    for (const a of actors) if (a.hand === SPARKLER && !a.asleep) {
      if (flat) { if (Math.random() < 0.06) this.f.burst({ kind: 'clap', x: a.x + 0.3, y: a.y, h: 1.3, at: now }); } else if (!/^(walk|run|lower)$/.test(a.anim) && !isPig(a.outfit.look)) { a.act = { k: 'spark', t: now / 1000 + (a.id.charCodeAt(0) % 7), side: 0 }; a.raise ??= a.act; }
    }
    const on = showNow(clock); if (on) this.fire(on, clock, now, flat); else this.done = 0;
    if (now - this.looked < 100) return; this.looked = now;
    const next = nextShow(clock), left = next ? next.at - clock : Infinity, { me } = this.f, near = onSquare(me.x, me.y), great = !!(next?.year || next?.old);
    if (next && left < COMING && left > 5000 && this.told !== next.at) { this.told = next.at; if (!near) this.f.info(great ? `${next.year ? 'Нова година' : 'Стара Нова година'} за ${wait(left)}! Сите на плоштадот со фонтаната.` : `Огномет на плоштадот за ${wait(left)}. Дојди и земи прскалка!`); }
    this.count(next, left, on, clock, near || great || !!(on && (on.year || on.old)));
    const show = near && (!!next || !!on); if (this.box.hidden === show) this.box.hidden = !show; if (!show) return;
    this.box.classList.toggle('soon', left < 60_000 || !!on);
    const year = newYear(clock), light = this.burning ? (on ? 'Погледни горе!' : 'Држи ја прскалката до нулата') : this.f.touch ? 'Допри за прскалка' : 'U: запали прскалка';
    this.say(on ? greeting(on) : great ? `${next!.year ?? 'Стара Нова година'} за ${wait(left)}` : `Огномет за ${wait(left)}`, `${year && !on && !great && !this.burning ? `До ${year.year}: ${wait(year.at - clock)} · ` : ''}${on && !this.burning ? 'Погледни горе! ' : ''}${light}`);
  }
  private say(text: string, help: string) { if (this.shown === text + help) return; this.shown = text + help; this.box.querySelector('strong')!.textContent = text; this.box.querySelector('small')!.textContent = help; }
  /** Ten to one in the middle of the screen, then the wish. */
  private count(next: Show | null, left: number, on: Show | null, clock: number, mine: boolean) {
    const n = mine && next && left <= COUNT ? Math.ceil(left / 1000) : on && mine && clock - on.at < 5000 ? 0 : -1; if (n === this.digit) return; this.digit = n; this.big.hidden = n < 0; if (n < 0) return;
    this.big.textContent = n ? String(n) : greeting(on ?? next!); this.big.className = n ? '' : 'wish'; this.big.getAnimations().forEach((a) => { a.currentTime = 0; }); const { me } = this.f; this.f.sound(n ? 'count' : 'zero', stroke(!n), me.x, me.y, 0.16);
  }
  /** Sends up what is due; whoever comes in the middle sees what is in the air. */
  private fire(show: Show, clock: number, now: number, flat: boolean) {
    const from = Math.max(this.done || clock - 1500, clock - 1500); this.done = clock; const { me } = this.f;
    for (const s of shells(show, from, clock)) {
      const at = now - (clock - s.at), k = flat ? 0.11 : 1, mid = (a: number, b: number) => b + (a - b) * k, d = Math.hypot(s.tx - me.x, s.ty - me.y);
      // On the map they burst low and close to me when I am there, or nobody would see them
      if (!flat) this.f.burst({ kind: 'rocket', ...s, at }); else if (onSquare(me.x, me.y, 60)) this.f.burst({ kind: 'rocket', x: mid(s.x, me.x), y: mid(s.y, me.y), tx: mid(s.tx, me.x), ty: mid(s.ty, me.y), high: 6, wide: s.wide * 0.32, gold: s.gold, at, seed: s.seed });
      const l = Math.max(0, 1 - d / HEARD) ** 1.5; if (l < 0.02) continue; const near = Math.min(1, 1.5 / Math.max(0.01, d)), x = me.x + (s.tx - me.x) * near, y = me.y + (s.ty - me.y) * near, late = Math.max(0, (at - now) / 1000);
      if (s.seed % 3 === 0) this.f.sound('whoosh', whoosh, x, y, l * 0.08, late); this.f.sound('boom', boom, x, y, l * 0.24, late + RISE_TIME + d / 343);
    }
  }
}
