/** The phone in everybody's pocket: P. It calls people, and holds whatever does not have to be on the screen all the time. */
import { weekday } from './when.js';
import { tick } from './account.js';
import './phone.css';
import type { Over, PhoneTold } from '../shared/calls.js';
import * as tones from './phone-sounds.js';

export type Mode = 'ring' | 'vibrate' | 'silent';
export interface Contact { id: string; name: string; doing: string; /** has an account */ verified?: boolean; /** talks with somebody else right now */ busy: boolean }
export interface App { name: string; icon: Glyph; /** two colours, top and bottom */ look: [string, string]; run: () => void; /** what is on now, shown as a dot */ on?: () => boolean }
export interface Slider { name: string; read(): number; set(v: number): void; done(): void }
export interface Pocket {
  parent: HTMLElement; button: HTMLElement; touch: boolean; apps: App[]; help: [string, string][]; sliders: Slider[];
  /** my account, or the way to one; null: not in this town */ profile(): { name: string; verified: boolean } | null; openProfile(): void;
  contacts(): Contact[]; face(id: string): HTMLElement | null;
  send(what: 'call' | 'answer' | 'end', to?: string): void;
  /** a talk begins (with whom) or is over (null) */ talks(id: string | null): void;
  mic(): boolean; toggleMic(): void; /** I do not want to hear from this one */ quiet(id: string): boolean; /** not at all */ refuse(id: string): boolean;
  radio: { on(): boolean; station(): string; toggle(): void };
  view: { solid(): boolean; toggle(): void };
  talk: { hold(): boolean; toggle(): void };
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, loud: number): void; info(text: string): void;
  /** opened, closed, or another view */ changed(): void;
}
type Screen = 'home' | 'calls' | 'radio' | 'settings' | 'help';
interface Call { is: 'calling' | 'ringing' | 'on'; id: string; name: string; since: number }
interface Past { id: string; name: string; at: Date; kind: 'in' | 'out' | 'missed' }

const GLYPHS = {
  phone: 'M7 3 10 3 11.5 7.5 9 9.3a11 11 0 0 0 5.700 5.700L16.500 12.500 21 14 21 17.500A2.500 2.500 0 0 1 18.300 20 15.500 15.500 0 0 1 4 5.700 2.500 2.500 0 0 1 7 3Z',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Zm7.500 0a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600ZM2.500 19c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6Zm14.500 0h4.500c0-3-2-5-4.900-5a6 6 0 0 1 1.400 5Z',
  map: 'M12 2.500A6.700 6.700 0 0 0 5.300 9.200C5.300 14.200 12 21.500 12 21.500s6.700-7.300 6.700-12.300A6.700 6.700 0 0 0 12 2.500Zm0 9.300a2.600 2.600 0 1 1 0-5.200 2.600 2.600 0 0 1 0 5.200Z',
  work: 'M9 6V4.500A1.500 1.500 0 0 1 10.500 3h3A1.500 1.500 0 0 1 15 4.500V6h4.500A1.500 1.500 0 0 1 21 7.500V12H3V7.500A1.500 1.500 0 0 1 4.500 6Zm1.600 0h2.800V4.600h-2.800ZM3 13.500h7V15h4v-1.500h7v5a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18.500Z',
  radio: 'M9 4 20 2v13.500a3 3 0 1 1-2-2.800V7l-7 1.300v9.200a3 3 0 1 1-2-2.800Z',
  bag: 'M8 8V6.500a4 4 0 0 1 8 0V8h3.500L21 21H3L4.500 8Zm1.700 0h4.600V6.500a2.300 2.300 0 0 0-4.600 0Z',
  mic: 'M12 2.500a3.300 3.300 0 0 0-3.300 3.300v6a3.300 3.300 0 0 0 6.600 0v-6A3.300 3.300 0 0 0 12 2.500ZM5.500 11h1.800a4.700 4.700 0 0 0 9.400 0h1.800a6.500 6.500 0 0 1-5.600 6.400V21h-1.800v-3.600A6.500 6.500 0 0 1 5.500 11Z',
  taxi: 'M9.500 3h5v2.500h2.300L19 11a2 2 0 0 1 2 2v5h-2.200v2h-2.600v-2H7.800v2H5.200v-2H3v-5a2 2 0 0 1 2-2l2.200-5.500h2.300Zm-1 4.500L7.200 11h9.600l-1.300-3.500ZM6.500 13a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Zm11 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Z',
  invite: 'M10 11a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400ZM3 20c0-4 3-6.700 7-6.700 1.500 0 2.900.4 4 1.100V20Zm14-8h2v3h3v2h-3v3h-2v-3h-3v-2h3Z',
  settings: 'm10.300 2.500-.5 2.400-1.600.9-2.300-.8-1.700 3 1.800 1.600v1.800L4.200 13l1.700 3 2.300-.8 1.600.9.500 2.400h3.400l.5-2.400 1.600-.9 2.300.8 1.700-3-1.800-1.600V9.600L19.800 8l-1.700-3-2.300.8-1.600-.9-.5-2.400Zm1.700 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
  help: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19Zm1.200 15h-2.400v-2.300h2.400Zm1.900-6.800c-.7 1-1.800 1.300-1.900 2.800h-2.300c0-2.500 1.500-2.900 2.200-3.900.5-.8.100-1.900-1.100-1.900-1 0-1.600.7-1.600 1.700H8c0-2.200 1.700-3.800 4.100-3.800 2.900 0 4.500 2.500 3 5.100Z',
  eye: 'M12 5C6.500 5 3 9.500 1.800 12 3 14.500 6.500 19 12 19s9-4.500 10.200-7C21 9.500 17.500 5 12 5Zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-2.200a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600Z',
  bell: 'M12 2.500A1.500 1.500 0 0 0 10.500 4v.6A6 6 0 0 0 6 10.400V15l-2 2.500h16L18 15v-4.600a6 6 0 0 0-4.500-5.800V4A1.500 1.500 0 0 0 12 2.500ZM9.500 19a2.500 2.500 0 0 0 5 0Z',
  shake: 'M8 3h8v18H8Zm1.800 2v12.500h4.400V5ZM4.500 7H6v10H4.500ZM18 7h1.500v10H18ZM1.500 9.500H3v5H1.500Zm19.500 0h1.500v5H21Z',
  mute: 'M12 2.500A1.500 1.500 0 0 0 10.500 4v.6a6 6 0 0 0-2.300 1.200L18 15.600v-5.200a6 6 0 0 0-4.500-5.800V4A1.500 1.500 0 0 0 12 2.500ZM3.700 3 2.500 4.200 6.300 8a6 6 0 0 0-.3 2.400V15l-2 2.500h11.800l4 4 1.200-1.200ZM9.500 19a2.500 2.500 0 0 0 5 0Z',
  back: 'M15.500 3.500 7 12l8.500 8.500 1.700-1.700-6.800-6.800 6.800-6.800Z',
};
export type Glyph = keyof typeof GLYPHS;
export function glyph(name: Glyph) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', GLYPHS[name]); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
}
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (Node | string)[]) => { const e = document.createElement(tag); e.className = cls; e.append(...inside); return e; };
const put = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; };
export const lasted = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const clock = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
const WHY: Record<Over, string> = { ended: 'Повикот заврши', declined: 'Повикот е одбиен', missed: 'Нема одговор', busy: 'Зафатено, на друг повик', gone: 'Моментално не е во градот' };
const MODES: [Mode, Glyph, string, string][] = [['ring', 'bell', 'Ѕвони', 'Ѕвони и се тресе кога некој ти се јавува'], ['vibrate', 'shake', 'Вибрира', 'Само вибрира'], ['silent', 'mute', 'Тивко', 'Без звук. Пропуштениот повик го гледаш подоцна']];

export class Phone {
  call: Call | null = null;
  mode: Mode = 'ring';
  private screen: Screen = 'home'; private past: Past[] = []; private missed = 0;
  private shell = make('section'); private page = make('div', 'page'); private time = make('b'); private sign = make('span', 'sign'); private pill = make('div'); private badge = make('i', 'badge');
  private ringer = 0; private tuck = 0; private last = ''; private drawn = 0; private wasUp = false; private ended: { id: string; name: string; why: Over } | null = null; private title = '';
  private pillText = make('span');

  constructor(private at: Pocket) {
    try { const m = localStorage.getItem('prolet-ring'); if (m === 'vibrate' || m === 'silent') this.mode = m; } catch { /* storage blocked */ }
    this.shell.id = 'phone'; this.shell.setAttribute('aria-label', 'Твојот телефон'); this.shell.inert = true;
    const bar = make('header', '', this.time, make('i', 'lens'), this.sign), home = make('button', 'home'); home.type = 'button'; home.setAttribute('aria-label', 'Почетен екран, или тргни го телефонот');
    home.addEventListener('click', () => { home.blur(); this.back(); });
    const glass = make('div', 'glass', bar, this.page, home); this.shell.append(glass);
    this.pill.id = 'on-call'; this.pill.hidden = true;
    const open = make('button', '', glyph('phone'), this.pillText), stop = this.round('end', 'Прекини', () => at.send('end')); open.type = 'button'; open.setAttribute('aria-label', 'Прикажи го повикот'); open.addEventListener('click', () => { open.blur(); this.show(); });
    this.pill.append(open, stop); at.parent.append(this.shell, this.pill);
    this.badge.hidden = true; at.button.append(this.badge); this.status();
  }

  get open() { return this.shell.classList.contains('up'); }
  /** Somebody rings me, and I can see it. */
  get asks() { return this.call?.is === 'ringing' && this.open; }
  show(screen?: Screen) {
    clearTimeout(this.tuck); if (screen) this.screen = screen; else if (!this.open && !this.call) this.screen = 'home';
    this.shell.classList.add('up'); this.shell.inert = false; this.draw(true); this.at.changed();
  }
  close() {
    if (!this.open) return; clearTimeout(this.tuck); this.ended = null;
    this.shell.classList.remove('up'); this.shell.inert = true; if (this.shell.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    this.pills(); this.at.changed();
  }
  /** Some panel wants the place; a call that rings stays. */
  aside() { if (this.call?.is !== 'ringing') this.close(); }
  /** P: out of the pocket, back into it, or pick up. */
  key() { if (this.asks) this.at.send('answer'); else if (this.open) this.close(); else this.show(); }
  /** One step back; from the first page into the pocket. */
  back() { if (this.open && !this.call && !this.ended && this.screen !== 'home') { this.screen = 'home'; this.draw(true); } else this.close(); }
  /** I ring somebody; the same one again hangs up. */
  dial(id: string) {
    if (this.call) { if (this.call.id === id) this.at.send('end'); else this.at.info('Веќе си на телефон'); return; }
    this.at.send('call', id);
  }

  /** What the town says about calls. */
  hear(m: PhoneTold) {
    const now = performance.now();
    if (m.is === 'over') {
      const c = this.call; if (c && c.id !== m.id) return;
      const heard = c?.is; this.call = null; this.hush(); const name = m.name || c?.name || this.at.contacts().find((p) => p.id === m.id)?.name || 'Некој';
      if (heard === 'on') { this.at.talks(null); this.at.sound('phone-over', tones.over, 0.12); }
      if (heard === 'ringing') {
        const missed = m.why === 'missed' || m.why === 'gone', refused = this.at.refuse(m.id);
        if (missed && !refused) { this.log(m.id, name, 'missed'); this.missed++; this.at.info(`Пропуштен повик од ${name}`); } else if (!missed) this.log(m.id, name, 'in');
        if (!this.wasUp) { this.close(); return this.status(); }
        this.screen = 'home'; this.status(); return this.draw(true);
      }
      if (heard !== 'on') { this.at.sound('phone-over', tones.over, 0.12); if (!heard) this.log(m.id, name, 'out'); }
      this.ended = { id: m.id, name, why: m.why }; this.pills();
      if (!heard) { this.wasUp = this.open; this.show(); } else if (heard === 'on' && !this.open) { this.ended = null; return this.status(); }
      clearTimeout(this.tuck); this.tuck = window.setTimeout(() => { this.ended = null; if (this.wasUp) { this.draw(true); } else this.close(); }, 2200);
      this.status(); return this.draw(true);
    }
    const fresh = this.call?.id !== m.id || this.call.is !== m.is, was = this.call?.is; this.call = { is: m.is, id: m.id, name: m.name, since: now - m.ms };
    if (!fresh) return; this.ended = null; clearTimeout(this.tuck); this.hush(); if (!was) this.wasUp = this.open;
    if (m.is === 'calling') { this.log(m.id, m.name, 'out'); this.beat(() => this.at.sound('phone-tone', tones.tone, 0.1), 4000); this.show(); }
    if (m.is === 'ringing' && !this.at.quiet(m.id) && this.mode !== 'silent') {
      this.title = document.title; document.title = `Ти се јавува ${m.name}`; this.shell.classList.add('shakes');
      this.beat(() => { if (this.mode === 'ring') this.at.sound('phone-ring', tones.ring, 0.3); this.at.sound('phone-buzz', tones.buzz, this.mode === 'ring' ? 0.1 : 0.22); try { navigator.vibrate?.([350, 150, 350]); } catch { /* not allowed */ } }, 2600);
      this.show();
    }
    if (m.is === 'on') {
      if (was === 'ringing') this.log(m.id, m.name, 'in');
      this.at.sound('phone-picked', tones.picked, 0.2); this.at.talks(m.id);
      // Back into the pocket after a moment, so that the town is in sight; the small sign stays
      this.tuck = window.setTimeout(() => this.close(), 2600);
    }
    this.pills(); this.draw(true); this.status(); this.at.changed();
  }
  /** Back in town: is the call still there? */
  settle(partner: string | undefined) { if (this.call && !(this.call.is === 'on' && this.call.id === partner)) this.drop(); }
  /** The line to the town is gone, and every call with it. */
  drop() { const on = this.call?.is === 'on'; this.call = null; this.ended = null; this.hush(); if (on) this.at.talks(null); this.close(); this.pills(); this.status(); }

  /** Every frame. */
  update(now: number) { if (now - this.drawn < 250 || (!this.open && !this.call)) return; this.drawn = now; this.pills(); if (this.open) { this.status(); this.draw(); } }

  private beat(run: () => void, every: number) { run(); this.ringer = window.setInterval(run, every); }
  private hush() { clearInterval(this.ringer); this.shell.classList.remove('shakes'); if (this.title) { document.title = this.title; this.title = ''; } try { navigator.vibrate?.(0); } catch { /* not allowed */ } }
  private log(id: string, name: string, kind: Past['kind']) { this.past.unshift({ id, name, at: new Date(), kind }); this.past.length = Math.min(this.past.length, 12); }
  private pills() { const on = this.call?.is === 'on' && !this.open; if (this.pill.hidden === on) this.pill.hidden = !on; if (on) put(this.pillText, `${this.call!.name} ${lasted(performance.now() - this.call!.since)}`); }
  private status() {
    put(this.time, clock(new Date())); const s = MODES.find(([m]) => m === this.mode)!; if (this.sign.dataset.mode !== s[0]) { this.sign.dataset.mode = s[0]; this.sign.replaceChildren(glyph(s[1]), make('i', 'power')); }
    this.badge.hidden = !this.missed; put(this.badge, String(this.missed)); this.at.button.classList.toggle('on', this.open); this.at.button.classList.toggle('talks', this.call?.is === 'on');
  }
  private setMode(m: Mode) {
    this.mode = m; try { localStorage.setItem('prolet-ring', m); } catch { /* storage blocked */ }
    if (this.call?.is === 'ringing') this.hush(); else if (m === 'ring') this.at.sound('phone-picked', tones.picked, 0.2); else if (m === 'vibrate') this.at.sound('phone-buzz', tones.buzz, 0.2);
    this.status(); this.draw(true);
  }

  private tap(b: HTMLButtonElement, run: () => void) { b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; }
  private round(cls: string, label: string, run: () => void, icon: Glyph = 'phone') { const b = this.tap(make('button', `round ${cls}`, glyph(icon)), run); b.setAttribute('aria-label', label); return b; }
  /** Builds the page again only when something on it changed, so that no button disappears under a finger. */
  private draw(anyway = false) {
    if (!this.open) return;
    const c = this.call ?? this.ended, people = this.screen === 'calls' && !c ? this.at.contacts() : [];
    const now = JSON.stringify([c && [c.id, 'is' in c ? c.is : c.why], this.screen, this.mode, this.missed, this.at.mic(), this.at.radio.on(), this.at.radio.station(), this.at.view.solid(), this.at.talk.hold(), this.at.profile(), people, this.past.length]);
    if (this.call?.is === 'on') { const t = this.page.querySelector('.lasts'); if (t) put(t, lasted(performance.now() - this.call.since)); }
    if (now === this.last && !anyway) return; this.last = now;
    const top = this.page.scrollTop, same = this.page.dataset.is === (c ? 'call' : this.screen); this.page.dataset.is = c ? 'call' : this.screen;
    this.page.replaceChildren(...(c ? this.calling() : this[this.screen]())); this.page.scrollTop = same ? top : 0;
  }
  private head(text: string) { const b = this.tap(make('button', 'back', glyph('back')), () => this.back()); b.setAttribute('aria-label', 'Назад'); return make('div', 'head', b, make('h2', '', text)); }

  private home() {
    const now = new Date(), apps = make('div', 'apps');
    for (const a of this.at.apps) {
      const tile = make('span', 'tile', glyph(a.icon)); tile.style.background = `linear-gradient(${a.look[0]}, ${a.look[1]})`;
      if (a.icon === 'phone' && this.missed) tile.append(make('i', 'badge', String(this.missed)));
      const b = this.tap(make('button', 'app', tile, make('span', '', a.name)), a.run); if (a.on?.()) b.classList.add('on'); apps.append(b);
    }
    const mine = this.at.profile(), line = mine && this.tap(make('button', 'profile', mine.verified ? mine.name : 'Гостин · Зачувај го профилот'), () => this.at.openProfile()); if (line && mine.verified) line.append(tick());
    return [make('div', 'clock', make('b', '', clock(now)), make('span', '', weekday(now))), ...(line ? [line] : []), apps];
  }
  private calls() {
    this.missed = 0; this.status(); const out: Node[] = [this.head('Телефон')], people = this.at.contacts();
    if (!people.length) out.push(make('p', 'none', 'Моментално нема никој друг во градот.'));
    const list = make('ul'); for (const p of people) { const li = make('li', '', this.at.face(p.id) ?? '', make('div', '', make('b', '', p.name, ...(p.verified ? [tick()] : [])), make('small', '', p.busy ? 'На друг повик' : p.doing)), this.round('take', `Јави се: ${p.name}`, () => this.dial(p.id))); list.append(li); } out.push(list);
    if (this.past.length) { const l = make('ul', 'past'); for (const c of this.past) l.append(make('li', c.kind, make('div', '', make('b', '', c.name), make('small', '', c.kind === 'missed' ? 'Пропуштен повик' : c.kind === 'in' ? 'Те побара' : 'Ти побара')), make('time', '', clock(c.at)))); out.push(make('h3', '', 'Последни'), l); }
    return out;
  }
  private slide(s: Slider) {
    const i = make('input'), out = make('output'), show = () => put(out, `${i.value}%`); Object.assign(i, { type: 'range', min: '0', max: '100', step: '5' }); i.value = String(Math.round(s.read() * 100)); show();
    i.addEventListener('input', () => { s.set(Number(i.value) / 100); show(); }); i.addEventListener('change', () => { s.done(); i.blur(); }); i.addEventListener('pointerup', () => i.blur()); return make('label', 'slide', make('span', '', s.name), out, i);
  }
  private toggle(name: string, more: string, on: boolean, run: () => void) { const b = this.tap(make('button', 'toggle', make('span', '', make('b', '', name), make('small', '', more)), make('i')), () => { run(); this.draw(true); }); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(on)); return b; }
  private radio() { const r = this.at.radio; return [this.head('Радио'), make('div', 'disc', glyph('radio')), make('p', 'station', r.station()), make('p', 'none', 'Сите во градот ја слушаат истата станица. Ја менува шанкерот во Пролет.'), this.toggle('Радио', r.on() ? 'Се слуша' : 'Исклучено, само за тебе', r.on(), () => r.toggle()), this.slide(this.at.sliders[0])]; }
  private settings() {
    const modes = make('div', 'modes'); for (const [m, icon, name] of MODES) { const b = this.tap(make('button', '', glyph(icon), make('span', '', name)), () => this.setMode(m)); b.setAttribute('aria-pressed', String(m === this.mode)); modes.append(b); }
    return [this.head('Поставки'), make('h3', '', 'Кога некој ти се јавува'), modes, make('p', 'none', MODES.find(([m]) => m === this.mode)![3]), make('h3', '', 'Микрофон'), this.toggle(this.at.touch ? 'Држи за да зборуваш' : 'Држи K за да зборуваш', this.at.talk.hold() ? 'Те слушаат само додека држиш' : 'Исклучено: микрофонот останува вклучен додека не го исклучиш', this.at.talk.hold(), () => this.at.talk.toggle()), make('h3', '', 'Звук'), ...this.at.sliders.map((s) => this.slide(s)), make('h3', '', 'Слика'), this.toggle('3D-приказ', this.at.view.solid() ? 'Гледаш зад рамото' : 'Го гледаш градот одозгора', this.at.view.solid(), () => this.at.view.toggle())];
  }
  private help() { const l = make('dl'); for (const [k, what] of this.at.help) l.append(make('dt', '', k), make('dd', '', what)); return [this.head(this.at.touch ? 'Како се игра' : 'Копчиња'), l]; }
  private calling() {
    const c = this.call, e = this.ended, id = (c ?? e)!.id, name = (c ?? e)!.name, face = this.at.face(id), who = make('div', `who ${c?.is ?? 'over'}`, face ?? glyph('people'));
    const say = !c ? WHY[e!.why] : c.is === 'calling' ? 'Повикувам…' : c.is === 'ringing' ? 'ти се јавува' : '', line = make('p', c?.is === 'on' ? 'lasts' : '', c?.is === 'on' ? lasted(performance.now() - c.since) : say), row = make('div', 'row');
    const with_ = (b: HTMLElement, text: string) => make('div', '', b, make('span', '', text)), keys = !this.at.touch;
    if (c?.is === 'ringing') row.append(with_(this.round('end', 'Одбиј', () => this.at.send('end')), keys ? 'Одбиј (Z)' : 'Одбиј'), with_(this.round('take', 'Јави се', () => this.at.send('answer')), keys ? 'Јави се (P)' : 'Јави се'));
    else if (c?.is === 'on') row.append(with_(this.round(this.at.mic() ? 'plain' : 'plain off', this.at.mic() ? 'Исклучи го микрофонот' : 'Вклучи го микрофонот', () => this.at.toggleMic(), 'mic'), this.at.mic() ? 'Микрофон вклучен' : 'Микрофон исклучен'), with_(this.round('end', 'Прекини', () => this.at.send('end')), 'Прекини'));
    else if (c) row.append(with_(this.round('end', 'Прекини', () => this.at.send('end')), 'Прекини'));
    return [who, make('h2', '', name), line, make('p', 'none', c?.is === 'on' ? 'Те слушаат и луѓето до тебе.' : ''), row];
  }
}
