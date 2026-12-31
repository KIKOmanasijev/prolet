/** Behind a counter, on the screen: one panel for the barber's, the workshop and Сетек, the chair for customers, and who stands there. The server decides; this only looks good meanwhile. */
import './trade.css';
import { BACK, COLOURS, hairOf, mayCut, sameHair, STYLES, withHair, WORTH as CUTS, type Hair } from '../shared/barber.js';
import { WAGE_MIN, type CareerId } from '../shared/careers.js';
import { HAIR_COLOR, HAIR_STYLES, isGirl, type Look } from '../shared/look.js';
import { WORTH as CARS } from '../shared/mechanic.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import { WORTH as SALES } from '../shared/seller.js';
import { WORTH as ROWS } from '../shared/field.js';
import { COUNTERS, inShop, SHOPS, type Craft, type Duty, type TradeAsk, type TradeTold } from '../shared/trade.js';
import { whenArt } from './art.js';
import { BarberView } from './barber.js';
import { FieldView } from './field.js';
import type { Choice } from './ask.js';
import { stands } from './events.js';
import { sour, thud, ting } from './kitchen-art.js';
import { MechanicView } from './mechanic.js';
import type { Actor } from './render.js';
import { SellerView } from './seller.js';
import { portrait } from './sprites.js';
import type { Row } from './todo.js';

export type Make = (rate: number) => Float32Array<ArrayBuffer>;
export interface Floor {
  touch: boolean; me: { x: number; y: number; look: Look; table: number | null; car: number | null }; id(): string; others: Map<string, Player>; level(): number; grows(c: CareerId): boolean; free(): boolean; send(m: ClientMsg): void; /** my position, exactly */ here(): void; /** stop walking and close what is open */ still(): void; toast(text: string): void;
  guide(name: string, x: number, y: number): void; /** this is my hair now */ hair(h: Hair): void; sound(name: string, make: Make, loud: number, after?: number): void; unlock(): void;
}
/** What one of the three games gets. */
export interface Tools { touch: boolean; press(m: Omit<TradeAsk, 't' | 'c' | 'n'>): void; sound(name: string, make: Make, loud: number, after?: number): void; good(): void; bad(): void }
export interface View { box: HTMLElement; told(d: Duty): void; /** every picture */ frame(now: number, calm: boolean): void; /** true when the key was for this */ key(code: string, down: boolean, again: boolean): boolean }

export const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
/** Works at once when it is touched, and from the keyboard, too. */
export const push = (cls: string, run: () => void, ...inside: (string | Node)[]) => { const b = make('button', `btn ${cls}`, ...inside); b.type = 'button'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); run(); }); b.addEventListener('click', (e) => { if (!e.detail) run(); }); return b; };
/** On older phones and in a tab in the background nothing is thrown. */
export const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };
/** A canvas of 200 by 200, as sharp as the screen. */
export function sheet(cv: HTMLCanvasElement) { const size = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!size) return null; if (cv.width !== size) cv.width = cv.height = size; const c = cv.getContext('2d')!; c.setTransform(size / 200, 0, 0, size / 200, 0, 0); c.clearRect(0, 0, 200, 200); c.lineJoin = c.lineCap = 'round'; return c; }
const button = (text: string, run: () => void, cls = 'btn') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const typing = () => document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
const den = (min: number) => `од ${Math.round(min * WAGE_MIN[0])} ден`;
export const APRONS: Record<Craft, string> = { barber: '#e8f0f4', mechanic: '#2f4f86', seller: '#c23b3b', field: '#c9a13a' };
export const DOES: Record<Craft, string> = { barber: 'Шиша', mechanic: 'Поправа коли', seller: 'Продава во Сетек', field: 'Работи на оризовото поле' };
const LINES: Record<Craft, string[]> = { barber: ['Седни, не гризам!', 'Кој е следен?', 'Само да ги наострам ножиците.'], mechanic: ['Ова сѐ може да се среди.', 'Кој ја возеше вака?', 'Слушаш како чука?'], seller: ['Повелете, само гледајте!', 'Со гаранција, нормално.', 'Имаме и во бела боја.'], field: ['Полека, оризот не брза.', 'Жабите се мои, не ги чепкај!', 'Зима? Кочански ориз е ова, не му е ладно.'] };
const NEXT: Record<Craft, string> = { barber: 'Следната муштерија доаѓа', mechanic: 'Следната кола доаѓа', seller: 'Следниот купувач доаѓа', field: 'Чекори до следната бразда' };

export class Counter {
  private box = make('section', 'panel'); private title = make('h2'); private quit = button('Доста за денес', () => this.leaves()); private bar = make('div', 'patience'); private body = make('div'); private rest = make('div', 'rest');
  private salon = make('section', 'panel'); private strip = make('div', 'panel'); private wish: Hair | null = null;
  private craft: Craft | null = null; private n = -1; private view: View | null = null; private ends = 0; private of = 1; private late = 0; private sure = 0; private running = false; private oldUntil = 0; private served = false; private calm = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(hud: HTMLElement, private f: Floor) {
    const { box, salon, strip } = this; box.id = 'trade'; salon.id = 'salon'; strip.id = 'served'; box.hidden = salon.hidden = strip.hidden = true; for (const e of [box, salon]) e.setAttribute('role', 'dialog');
    box.append(make('header', 'top', this.title, this.quit), this.bar, this.body, this.rest); hud.append(box, salon, strip);
    const key = (e: KeyboardEvent, down: boolean) => {
      if (box.hidden || !this.view || e.ctrlKey || e.metaKey || e.altKey || typing() || document.querySelector('dialog[open]')) return; if (this.view.key(e.code, down, e.repeat) || (down && /^(Key[WASDE]|Arrow|Space)/.test(e.code))) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    window.addEventListener('keydown', (e) => key(e, true), true); window.addEventListener('keyup', (e) => key(e, false), true);
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !salon.hidden) { e.stopImmediatePropagation(); salon.hidden = true; } }, true);
  }
  get open() { return !this.box.hidden; }
  reset() { this.close(); this.salon.hidden = this.strip.hidden = true; this.served = false; }
  private close() { this.box.hidden = true; this.view = null; this.craft = null; this.n = -1; this.body.replaceChildren(); this.rest.replaceChildren(); }
  private leaves() {
    const now = performance.now(); if (this.view && !this.ends && now > this.sure) { this.sure = now + 3000; this.quit.textContent = 'На половина? Сигурно?'; this.quit.classList.add('sure'); setTimeout(() => this.calmer(), 3000); return; }
    if (this.craft) this.f.send({ t: 'trade', c: this.craft, do: 'leave' }); this.close(); this.calmer();
  }
  private calmer() { this.sure = 0; this.quit.textContent = 'Доста за денес'; this.quit.classList.remove('sure'); }

  /* ---------- where it is ---------- */
  private boss(c: Craft) { return SHOPS[c].boss; }
  /** What E does close to one of the three. */
  use() {
    const { f } = this, { me } = f; if (this.open || !this.salon.hidden) return { label: 'Работа', tap: null, x: me.x, y: me.y, hint: false, run: () => {} }; if (me.table !== null || me.car !== null || !f.free()) return null; const c = COUNTERS.find((q) => inShop(q, me)); if (!c) return null; const s = c === 'field' ? { ...SHOPS[c], x: me.x, y: me.y - 0.6 } : SHOPS[c];
    return { label: s.label, ...(c === 'field' && { tap: 'Работи на поле' }), x: s.x, y: s.y - 1.1, hint: true, run: () => { f.unlock(); f.still(); if (c === 'barber') this.sits(); else this.begin(c); } };
  }
  private begin(c: Craft) { const from = this.from(c); if (this.f.level() < from) return this.f.toast(`Оваа работа се отвора на ниво ${from}`); this.f.here(); this.f.send({ t: 'trade', c, do: 'take' }); }
  private from(c: Craft) { return { barber: 7, mechanic: 9, seller: 4, field: 10 }[c]; }
  rows(): Row[] {
    const { f } = this, go = (c: Craft) => () => f.guide(SHOPS[c].name === 'Сетек' ? 'Сетек' : SHOPS[c].name.toLowerCase(), SHOPS[c].x, SHOPS[c].y), row = (c: Craft, icon: Row['icon'], name: string, about: string, min: number): Row => ({ icon, name, about, tag: den(min), from: this.from(c), mine: f.grows(SHOPS[c].career), run: go(c) });
    return [row('seller', 'crate', 'Сетек', 'Најди кутија, врати кусур', SALES.one), row('barber', 'scissors', 'Берберница', 'Држи, шишај, пушти навреме', CUTS.easy), row('mechanic', 'wrench', 'Сервис', 'Тркала, кал и вдлабнатини', CARS[2]), row('field', 'rice', 'Оризово поле', 'Сади, полевај, плеви, жни', ROWS[1])];
  }
  /** The people who run it, for whoever is close. */
  dress(actors: Actor[], now: number) { const { me } = this.f; if (!this.salon.hidden && !inShop('barber', me, SHOPS.barber.leaves)) this.salon.hidden = true; for (const c of COUNTERS) { const b = this.boss(c), d = Math.hypot(b.x - me.x, b.y - me.y), k = Math.floor(now / 7000); if (d < 60) actors.push({ ...stands({ id: `boss-${c}`, ...b }, now, d < 9 && k % 3 === 0 ? LINES[c][Math.floor(k / 3) % 3] : undefined), outfit: { look: b.look, apron: APRONS[c] } }); } }
  /** Who works here now. */
  private workers(c: Craft) { return [...this.f.others.values()].filter((p) => p.trade === c && p.id !== this.f.id()); }
  /** At the pump: a player who could mend it, for the same price. */
  fixers(den: number): Choice[] { const p = this.served ? undefined : this.workers('mechanic').find((q) => Math.hypot(q.x - this.f.me.x, q.y - this.f.me.y) < 18); return p ? [{ text: `Нека ја поправи ${p.name}`, note: `${den} ден, исто. Почекај малку`, run: () => { this.f.here(); this.f.send({ t: 'trade', c: 'mechanic', do: 'ask' }); } }] : []; }

  /* ---------- as a customer ---------- */
  private sits() {
    const { f, salon } = this, look = f.me.look; this.wish ??= hairOf(look); if (!mayCut(look)) this.wish = hairOf(look); salon.hidden = false; const real = this.workers('barber'), old = this.oldUntil - Date.now();
    const draw = (l: Look) => { const cv = make('canvas'); cv.width = cv.height = 24; whenArt(() => { const c = cv.getContext('2d')!; c.clearRect(0, 0, 24, 24); c.drawImage(portrait({ look: l }), 0, 0); }); return cv; };
    const turn = (i: 0 | 1 | 2, by: number) => { const w = [...this.wish!] as Hair; if (i === 0) { const l = STYLES, at = l.indexOf(w[0]); w[0] = l[(at + by + l.length) % l.length]; } else if (i === 1) w[1] = (w[1] + by + HAIR_COLOR.length) % HAIR_COLOR.length; else w[2] = 1 - w[2]; this.wish = w; this.sits(); };
    const row = (i: 0 | 1 | 2, text: string) => make('div', 'pick', button('‹', () => turn(i, -1)), make('span', '', text), button('›', () => turn(i, 1))), next = withHair(look, this.wish), same = sameHair(hairOf(next), hairOf(look)), dyes = real.length > 0, dyed = this.wish[1] !== look[2];
    salon.replaceChildren(make('header', 'top', make('h2', '', 'Берберница'), button('Затвори', () => { salon.hidden = true; })), make('div', 'body',
      make('div', 'mirror', make('figure', '', draw(look), 'Сега'), make('figure', '', draw(next), 'Потоа')),
      make('div', '', row(0, HAIR_STYLES[this.wish[0]]), ...(dyes ? [row(1, dyed ? 'Нова боја' : 'Боја: иста')] : []), ...(!isGirl(look) && look[5] ? [row(2, this.wish[2] ? 'Брадата останува' : 'Без брада')] : []),
        make('p', 'note', real.length ? `Тука шиша ${real.map((p) => p.name).join(', ')}. Бесплатно е.${dyed ? ` Боја прави само звање ${COLOURS} или повисоко.` : ''}` : `${this.boss('barber').name} шиша веднаш и бесплатно. Старата фризура можеш да ја вратиш ${BACK / 86_400_000} дена.`),
        make('div', 'row', ...(same ? [] : [button('Да, вака сакам!', () => { f.here(); f.send({ t: 'trade', c: 'barber', do: 'want', o: [...this.wish!] }); salon.hidden = true; this.wish = null; }, 'btn go')]), ...(old > 0 ? [button('Врати ја старата фризура', () => { f.send({ t: 'trade', c: 'barber', do: 'old' }); salon.hidden = true; this.wish = null; })] : []),
          button(f.level() < this.from('barber') ? `Работи тука: од ниво ${this.from('barber')}` : 'Работи тука', () => { salon.hidden = true; this.begin('barber'); })))));
  }
  private waits(m: { c: Craft; by: string } | null) {
    this.served = !!m; this.strip.hidden = !m; if (!m) return; this.salon.hidden = true; const no = button(m.c === 'barber' ? 'Се премислив' : 'Откажи', () => { this.f.send({ t: 'trade', c: m.c, do: 'no' }); this.strip.hidden = true; });
    this.strip.replaceChildren(make('span', '', m.c === 'barber' ? `Те шиша ${m.by}. Остани тука.` : `${m.by} ти ја поправа колата. Не тргнувај.`), no);
  }

  /* ---------- at work ---------- */
  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'trade') return false; const s = m as TradeTold;
    if ('served' in s) { this.waits(s.served); return true; }
    if ('old' in s) { this.oldUntil = Date.now() + s.old; if (s.hair) { this.f.hair(s.hair); this.f.sound('kitchen ting', ting, 0.4); if (!this.salon.hidden) { this.wish = null; this.sits(); } } return true; }
    if (s.n < 0) { if (!this.craft || this.craft === s.c) this.close(); return true; } if ('back' in s && s.back) this.f.send({ t: 'trade', c: s.c, do: 'here' }); this.told(s as Duty); return true;
  }
  private told(m: Duty) {
    const now = performance.now(), { f } = this; if (this.box.hidden) { f.still(); this.salon.hidden = true; this.box.hidden = false; this.calmer(); } this.craft = m.c; if (this.title.textContent !== SHOPS[m.c].name) { this.title.textContent = SHOPS[m.c].name; this.box.setAttribute('aria-label', SHOPS[m.c].name); }
    if (m.wait !== undefined) {
      this.ends = now + m.wait; this.of = Math.max(1, m.of ?? m.wait); this.view = null; this.n = m.n; this.body.replaceChildren(); this.bar.hidden = true;
      this.rest.replaceChildren(make('span', '', NEXT[m.c]), make('b', '', m.real ? `${m.who}, вистинска муштерија!` : m.who ?? ''), make('div', 'left'));
    } else if (m.task) {
      this.ends = 0; this.rest.replaceChildren(); this.late = now + (m.left ?? 0); this.bar.hidden = false;
      if (this.n !== m.n || !this.view) {
        this.n = m.n; const { c } = m, tools: Tools = { touch: f.touch, press: (q) => { f.unlock(); f.send({ t: 'trade', c, n: m.n, ...q }); }, sound: (name, mk, loud, after) => f.sound(name, mk, loud, after), good: () => { f.sound('kitchen thud', thud, 0.3); buzz(15); }, bad: () => { f.sound('kitchen sour', sour, 0.35); buzz(80); } };
        this.view = m.c === 'barber' ? new BarberView(tools) : m.c === 'mechanic' ? new MechanicView(tools) : m.c === 'field' ? new FieldView(tools) : new SellerView(tools); this.body.replaceChildren(this.view.box); this.calmer(); f.sound('kitchen ting', ting, 0.2);
      }
      this.view.told(m);
    }
    if (!this.running) { this.running = true; requestAnimationFrame(this.frame); }
  }
  private frame = () => {
    if (this.box.hidden) { this.running = false; return; } requestAnimationFrame(this.frame); const now = performance.now(), full = (e: HTMLElement, v: number) => { const s = `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`; if (e.style.getPropertyValue('--full') !== s) e.style.setProperty('--full', s); };
    if (this.ends) { const e = this.rest.querySelector<HTMLElement>('.left'); if (e) full(e, 1 - (this.ends - now) / this.of); return; }
    if (this.craft) { const all = SHOPS[this.craft].patience, left = this.late - now; full(this.bar, left > 0 ? left / all : 1 + left / all); this.bar.classList.toggle('late', left <= 0); } this.view?.frame(now, this.calm.matches);
  };
}
