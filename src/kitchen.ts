/** The kitchen on the screen: what goes into the pan, the pan itself, and one big button. The server decides; this only looks good meanwhile. */
import './kitchen.css';
import type { Grade } from '../shared/careers.js';
import { ashes, atStove, cooked, DISHES, HALF, PASS, saying, STOVE, turned, verdict, wide, type KitchenTold, type Pan, type Verdict } from '../shared/kitchen.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import type { Burst } from './bursts.js';
import { alarm, doneness, drawGuide, drawPan, plate, SIZZLE, sizzle, sour, thud, ting, tssss } from './kitchen-art.js';

/** What this needs from the page. */
export interface Hearth {
  touch: boolean; me: { x: number; y: number; table: number | null; car: number | null }; free(): boolean; send(m: ClientMsg): void; /** my position, exactly */ here(): void; /** stop walking and close what is open */ still(): void; info(text: string): void;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, loud: number, after?: number): void; unlock(): void; burst(b: Burst): void;
}
const COLOURS: Record<string, string> = { Леб: '#e9c48a', Шунка: '#ef9aa0', Кашкавал: '#ffd048', Масло: '#ffe98f', Компири: '#e8cf7a', Сол: '#ffffff', Ќебапи: '#a5583a', Кромид: '#d9b3d6', Тесто: '#f3e2bd', Сирење: '#fffbe8', Јајце: '#ffb51f', Сусам: '#d8b67a', Сос: '#d2381f', Печурки: '#c9b7a3', Ориз: '#f7f4ea', Вода: '#7fc4ff', Пилешко: '#f0c9a6', Зачини: '#6fae4a', Грав: '#dfc7a2', 'Црвен пипер': '#c5271b', 'Сува пиперка': '#8e1c17', Зелка: '#a9cf62', Месо: '#c9695c' };
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const typing = () => document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };
/** 0 things to put in, 1 on the heat, 2 turned, 3 off it, 4 done for. */
type Stage = 0 | 1 | 2 | 3 | 4;
const stageOf = (p: Pan): Stage => (p.is ? 3 : p.at === undefined ? 0 : p.side ? 2 : 1);

/** One order and its place on the stove. */
class Hob {
  readonly box = make('section', 'pan'); private cv = make('canvas'); private foot = make('div', 'foot'); private word = make('p', 'word'); private key = ''; private bar = make('i');
  stage: Stage = 0; taps: number[] = []; private next = 0; private wrong = -1; private t0 = 0; /** seconds when it came off */ private s = 0; private side = false; private g: Grade = 0; private late = 0; private text = ''; private flipAt = -1e9; private acted = -1e9; /** the picture of a lost dish stays for a moment */ until = Infinity;
  constructor(public p: Pan, readonly i: number, private n: number, private rank: number, private two: boolean, private f: Hearth) {
    const d = DISHES[p.dish], { box, cv } = this, how = d.turn === 'sides' ? `${d.s} с. од секоја страна` : `${d.s} секунди${d.turn ? ', сврти на половина' : ''}`;
    box.append(make('header', '', make('b', '', d.name), make('span', p.real ? 'real' : '', p.real ? `за ${p.who}, вистински гост` : p.phone ? `за ${p.who}, по телефон` : `за ${p.who}`), make('small', '', `околу ${how}`)), cv, make('div', 'side', this.word, this.foot));
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(); }); this.told(p);
  }
  get hot() { return this.stage === 1 || this.stage === 2; }
  private get seconds() { return this.hot ? (performance.now() - this.t0) / 1000 : this.s; }
  private get q() { return this.stage ? doneness(this.p.dish, this.rank, this.seconds, this.side) : 0; }
  private get action() { const { turn, s } = DISHES[this.p.dish]; return this.stage === 0 ? (this.next >= DISHES[this.p.dish].things.length ? 'on' : null) : this.stage === 1 && turn && !(turn === 'middle' && this.seconds > s / 2 + HALF[2] * wide(this.p.dish, this.rank)) ? 'turn' : this.hot ? 'off' : this.stage === 3 ? 'pass' : null; }

  /** What the server says; what I did a moment ago is not taken back. */
  told(p: Pan) {
    const now = performance.now(), stage = stageOf(p); this.p = p; if (stage < this.stage && this.stage < 4 && now - this.acted < 1500) return;
    if (p.at !== undefined && (stage !== this.stage || Math.abs(now - this.t0 - p.at) > 1500)) this.t0 = now - p.at; this.side = DISHES[p.dish].turn === 'sides' && !!p.side;
    if (p.is) { if (this.stage !== 3) { this.late = now + (p.pass ?? 0); this.s = this.s || DISHES[p.dish].s; } this.g = p.g ?? 1; this.text = saying(p.is, Math.max(this.g, p.is === 'right' ? 0 : 2) as Grade, !!p.early); if (this.g && p.is === 'right' && cooked(p.dish, this.rank, this.s) === 0) this.text = 'Точно навреме, но не беше сѐ по ред'; }
    this.stage = stage; this.fill();
  }
  /** The server has it no more: lost, or with the guest. */
  gone() {
    if (this.until !== Infinity) return; const now = performance.now(); this.until = now;
    if (this.hot || (this.stage === 4)) { if (this.hot) { this.s = Math.max(this.seconds, ashes(this.p.dish, this.rank) + 0.6); this.lose('burnt'); } this.until = now + 1900; }
  }
  private lose(is: Verdict) { this.stage = 4; this.g = 3; this.text = saying(is, 3, false); if (is === 'burnt') this.f.sound('kitchen alarm', alarm, 0.5); else this.f.sound('kitchen sour', sour, 0.5); buzz(160); this.fill(); }

  /** The one thing that can be done now. */
  press() {
    const { f, p, i, n } = this, what = this.action, now = performance.now(), d = DISHES[p.dish]; if (!what || now - this.acted < 180) return; f.unlock(); this.acted = now;
    if (what === 'on') { this.t0 = now; this.stage = 1; f.send({ t: 'cook', do: 'on', n, i, o: this.taps }); f.sound('kitchen tssss', tssss, 0.4); buzz(15); return this.fill(); }
    if (what === 'pass') { f.send({ t: 'cook', do: 'pass', n, i }); f.sound('kitchen plate', plate, 0.45); this.until = now; buzz(12); return; }
    const s = Math.round(this.seconds * 1000) / 1000; f.send({ t: 'cook', do: what, n, i, s }); buzz(25); f.sound('kitchen thud', thud, 0.4);
    if (what === 'turn') {
      this.flipAt = now; this.stage = 2; f.sound('kitchen tssss', tssss, 0.35, 0.18);
      if (d.turn === 'middle') this.text = ['Убаво свртено!', 'Свртено, малку невреме', 'Свртено во погрешен момент'][turned(p.dish, this.rank, s)];
      else { const g = cooked(p.dish, this.rank, s); if (g === 3) { this.s = s; return this.lose(verdict(p.dish, this.rank, s)); } this.g = g; this.text = `Прва страна: ${['точно навреме!', 'добро', s < d.s ? 'малку рано' : 'малку доцна'][g]}`; this.side = true; this.t0 = now; }
      return this.fill();
    }
    this.s = s; const is = verdict(p.dish, this.rank, s), g = cooked(p.dish, this.rank, s); if (g === 3) return this.lose(is);
    this.g = Math.max(g, d.turn === 'sides' ? this.g : 0) as Grade; this.text = saying(is, g, s < d.s); this.stage = 3; this.late = now + PASS; if (!g) f.sound('kitchen ting', ting, 0.4); this.fill();
  }
  tap(thing: number) {
    if (this.stage || this.next >= DISHES[this.p.dish].things.length) return; if (thing === this.next || this.taps.length < 20) this.taps.push(thing); this.f.unlock();
    if (thing === this.next) { this.next++; this.wrong = -1; this.f.sound('kitchen thud', thud, 0.25); } else { this.wrong = thing; this.f.sound('kitchen sour', sour, 0.3); buzz(60); } this.fill();
  }
  /** Which button the keyboard has for this pan. */
  private get kbd() { return this.f.touch ? [] : [make('kbd', '', this.two ? ['Q', 'E'][this.i] : 'Space')]; }
  private button(text: string, cls: string) { const b = make('button', `btn act ${cls}`, make('span', '', text), ...this.kbd); b.type = 'button'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(); }); b.addEventListener('click', (e) => { if (!e.detail) this.press(); }); return b; }
  /** Words and buttons, built again only when they change. */
  private fill() {
    const d = DISHES[this.p.dish], a = this.action, key = [this.stage, this.next, this.wrong, this.taps.length, a, this.text, this.g].join('|'); if (key === this.key) return; this.key = key; const { foot, word, box } = this;
    box.dataset.stage = String(this.stage); word.className = `word g${this.stage > 2 ? this.g : 'x'}`; word.textContent = this.stage > 1 ? this.text : this.stage ? '' : a ? 'Сѐ е внатре' : this.wrong >= 0 ? `Прво: ${d.things[this.next].toLowerCase()}` : 'Стави по ред';
    if (!this.stage && !a) {
      const list = make('ol', '', ...d.things.map((t, k) => make('li', k < this.next ? 'in' : k === this.next ? 'now' : '', t)));
      return foot.replaceChildren(list, make('div', 'things', ...this.p.things.map((t, k) => { const b = make('button', `btn${t === this.wrong ? ' wrong' : ''}`, make('i'), make('span', '', d.things[t]), ...(this.f.touch || this.two ? [] : [make('kbd', '', String(k + 1))])); b.type = 'button'; b.disabled = t < this.next; b.querySelector('i')!.style.background = COLOURS[d.things[t]] ?? '#ccc'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.tap(t); }); b.addEventListener('click', (e) => { if (!e.detail) this.tap(t); }); return b; })));
    }
    foot.replaceChildren(...(a === 'on' ? [this.button('Стави на оган', 'fire')] : a === 'turn' ? [this.button('Сврти!', 'turn')] : a === 'off' ? [this.button('Тргни!', 'off')] : a === 'pass' ? [this.button('Дај на пулт', 'go'), make('div', 'left', this.bar)] : []));
  }
  things(k: number) { const t = this.p.things[k]; if (t !== undefined && t >= this.next) this.tap(t); }
  get asks() { return this.stage === 0 && !this.action; }

  draw(now: number, calm: boolean) {
    const { cv } = this, size = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!size) return; if (cv.width !== size || cv.height !== size) cv.width = cv.height = size; const c = cv.getContext('2d')!, s = this.seconds, { dish } = this.p, d = DISHES[dish], left = this.stage === 3 ? Math.max(0, this.late - now) / PASS : 0;
    if (this.stage === 1 && d.turn === 'middle') this.fill(); // the button changes when it is too late to turn
    c.setTransform(size / 200, 0, 0, size / 200, 0, 0); c.clearRect(0, 0, 200, 200);
    drawPan(c, dish, this.q, { heat: this.hot, food: this.stage > 0 || this.next > 0, side: this.stage >= 2, hint: this.hot ? (this.rank < 3 ? 1 : this.rank < 5 ? 0.75 : 0.5) : 0, t: now / 1000, calm, flip: (now - this.flipAt) / 380, shake: this.hot && this.q > 1.42 ? 1.6 : 0 });
    if (this.hot && this.rank === 1) drawGuide(c, dish, this.rank, s); else if (this.hot && calm) drawGuide(c, dish, this.rank, s, this.action === 'turn' && d.turn === 'middle' ? d.s / 2 : d.s, d.turn !== 'middle' || this.stage === 2);
    if (this.hot && calm) { c.font = '600 34px "Rubik Variable", sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#12101f'; c.fillStyle = '#fff'; c.strokeText(s.toFixed(1), 100, 112); c.fillText(s.toFixed(1), 100, 112); }
    if (this.stage === 3) { const full = `${Math.round(left * 100)}%`; if (this.bar.style.getPropertyValue('--full') !== full) this.bar.style.setProperty('--full', full); this.bar.classList.toggle('late', left < 0.35); if (!left && this.text !== 'Се лади, побрзај!') { this.text = 'Се лади, побрзај!'; this.fill(); } }
  }
  /** How loud it hisses: 0 to 4. */
  get loud() { const { q } = this; return q < 0.4 ? 0 : q < 0.75 ? 1 : q < 1.12 ? 2 : q < 1.5 ? 3 : 4; }
}

export class Kitchen {
  private box = make('section', 'panel'); private pans = make('div', 'pans'); private rest = make('div', 'rest'); private quit = make('button', 'btn small');
  private hobs: Hob[] = []; /** how many pans this round has */ private slots = 0; private n = -1; private ends = 0; private of = 1; private next: Pan[] = []; private hissed = 0; private sure = 0; private calm = matchMedia('(prefers-reduced-motion: reduce)'); private running = false;
  constructor(hud: HTMLElement, private f: Hearth) {
    const { box, quit } = this; box.id = 'kitchen'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Кујна'); quit.type = 'button';
    box.append(make('header', 'top', make('h2', '', 'Кујна'), quit), this.pans, this.rest); hud.append(box); this.leaving(false);
    quit.addEventListener('click', () => { quit.blur(); if (this.hobs.some((h) => h.hot || h.stage === 3) && performance.now() > this.sure) { this.sure = performance.now() + 3000; this.leaving(true); setTimeout(() => this.leaving(false), 3000); return; } f.send({ t: 'cook', do: 'leave' }); this.close(); });
    window.addEventListener('keydown', (e) => {
      if (box.hidden || e.ctrlKey || e.metaKey || e.altKey || typing() || document.querySelector('dialog[open]')) return; const own = () => { e.preventDefault(); e.stopImmediatePropagation(); }, live = this.hobs.filter((h) => h.until === Infinity), two = this.slots > 1, on = (i: number) => this.hobs.find((h) => h.i === i);
      if (/^(Space|KeyE|KeyQ|Enter)$/.test(e.code)) { own(); if (e.repeat) return; (two ? on(e.code === 'KeyQ' ? 0 : e.code === 'KeyE' ? 1 : live.length === 1 ? live[0].i : -1) : on(0))?.press(); }
      else if (/^Digit[1-4]$/.test(e.code) && live.length) { own(); if (!e.repeat) live.find((h) => h.asks)?.things(Number(e.code.at(-1)) - 1); }
      else if (/^(Key[WASD]|Arrow)/.test(e.code) && live.some((h) => h.hot)) own(); // nobody walks away from a pan by accident
    }, true);
  }
  get open() { return !this.box.hidden; }
  private leaving(sure: boolean) { this.quit.textContent = sure ? 'Ќе се фрли. Сигурно?' : 'Доста за денес'; this.quit.classList.toggle('sure', sure); if (!sure) this.sure = 0; }
  private close() { this.box.hidden = true; this.hobs = []; this.n = -1; this.next = []; this.pans.replaceChildren(); this.rest.replaceChildren(); }

  /** What E does at the hatch. */
  use() {
    const { f } = this; if (this.open) return { label: 'Кујна', tap: null, x: STOVE.x, y: STOVE.y, hint: false, run: () => {} };
    return f.me.table === null && f.me.car === null && f.free() && atStove(f.me) ? { label: 'Готви во кујната', x: STOVE.x + 0.4, y: STOVE.y - 1.2, hint: true, run: () => { f.unlock(); f.still(); f.here(); f.send({ t: 'cook', do: 'take' }); } } : null;
  }
  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'cook') return false; if ('smoke' in m) { this.smoke(m.smoke); return true; }
    if (m.n < 0) { this.close(); return true; } if ('back' in m && m.back) this.f.send({ t: 'cook', do: 'here' }); this.told(m as Extract<KitchenTold, { rank: number }>); return true;
  }
  private told(m: Extract<KitchenTold, { rank: number }>) {
    const now = performance.now(); if (this.box.hidden) { this.f.still(); this.box.hidden = false; }
    if (m.wait !== undefined) { for (const h of this.hobs) h.gone(); if (this.n !== m.n || !this.ends) this.rest.replaceChildren(); this.n = m.n; this.next = m.pans.filter((p) => p !== null); this.ends = now + m.wait; this.of = Math.max(1, m.of ?? m.wait); }
    else {
      if (this.n !== m.n || this.ends || this.slots !== m.pans.length) { this.slots = m.pans.length; this.n = m.n; this.ends = 0; this.next = []; this.hobs = m.pans.flatMap((p, i) => (p ? [new Hob(p, i, m.n, m.rank, m.pans.length > 1, this.f)] : [])); this.pans.replaceChildren(...this.hobs.map((h) => h.box)); this.rest.replaceChildren(); this.f.sound('kitchen ting', ting, 0.25); }
      else for (const h of this.hobs) { const p = m.pans[h.i]; if (p) h.told(p); else h.gone(); }
    }
    this.pans.classList.toggle('two', this.hobs.length > 1); if (!this.running) { this.running = true; requestAnimationFrame(this.frame); }
  }
  private frame = (now: number) => {
    if (this.box.hidden) { this.running = false; return; } requestAnimationFrame(this.frame); now = performance.now(); const calm = this.calm.matches;
    for (const h of this.hobs) { h.draw(now, calm); h.box.classList.toggle('served', now >= h.until); }
    const waits = this.ends > 0 && this.hobs.every((h) => now >= h.until); if (waits && this.hobs.length) { this.hobs = []; this.pans.replaceChildren(); } this.rest.hidden = !waits; if (waits) this.waiting(now);
    const hot = this.hobs.filter((h) => h.hot); if (!hot.length) { this.hissed = 0; return; } if (now < this.hissed) return; this.hissed = Math.max(this.hissed + SIZZLE * 1000, now); const l = Math.max(...hot.map((h) => h.loud)), k = Math.floor(Math.random() * 2);
    this.f.sound(`kitchen sizzle ${l} ${k}`, sizzle(l), 0.07 + l * 0.07);
  };
  /** Between two orders: what comes next, and when. */
  private waiting(now: number) {
    if (!this.rest.childElementCount) this.rest.append(make('p', '', 'Следна нарачка'), ...this.next.map((p) => make('div', 'card', make('b', '', DISHES[p.dish].name), make('span', '', `за ${p.who}`), make('small', '', DISHES[p.dish].things.join(' → ')))), make('div', 'left', make('i')));
    const full = `${Math.round((1 - Math.max(0, this.ends - now) / this.of) * 100)}%`, bar = this.rest.querySelector('i')!; if (bar.style.getPropertyValue('--full') !== full) bar.style.setProperty('--full', full);
  }
  private smoke(dish: number) { this.f.info(`Чад од кујната! Изгоре: ${DISHES[dish].name.toLowerCase()}`); this.f.burst({ kind: 'smoke', x: STOVE.x + 0.3, y: STOVE.y, h: 1.25, at: performance.now() }); }
}
