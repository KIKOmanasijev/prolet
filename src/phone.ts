/** The phone in everybody's pocket: P. It calls people, and holds whatever does not have to be on the screen all the time. */
import type { Wish } from './three/quality.js';
import { dayOf, weekday } from './when.js';
import { tick } from './account.js';
import './phone.css';
import { fromText, halve, LINE, LONGEST, PIECE, SHORTEST, toText, type Over, type PhoneAsk, type PhoneTold, type Voicemail } from '../shared/calls.js';
import * as tones from './phone-sounds.js';

export type Mode = 'ring' | 'vibrate' | 'silent';
export interface Contact { id: string; name: string; doing: string; /** has an account */ verified?: boolean; /** talks with somebody else right now */ busy: boolean; /** asleep: only their voicemail answers */ away?: boolean }
export interface App { name: string; icon: Glyph; /** two colours, top and bottom */ look: [string, string]; run: () => void; /** what is on now, shown as a dot */ on?: () => boolean; /** how many new things wait there */ news?: () => number }
export interface Slider { name: string; read(): number; set(v: number): void; done(): void }
export interface Pocket {
  parent: HTMLElement; button: HTMLElement; touch: boolean; apps: App[]; help: [string, string][]; sliders: Slider[];
  /** my account, or the way to one; null: not in this town */ profile(): { name: string; verified: boolean } | null; openProfile(): void;
  contacts(): Contact[]; face(id: string): HTMLElement | null;
  send(what: 'call' | 'answer' | 'end', to?: string): void;
  /** Voice messages. `greet` and `play` give back how to stop them. */
  tape: { greet(done: () => void): () => void; /** the microphone, for me; false: there is none */ listen(on: (pcm: Float32Array) => void): Promise<boolean>; quit(): void; play(pcm: Float32Array, done: () => void): () => void; send(m: PhoneAsk): void };
  /** a talk begins (with whom) or is over (null) */ talks(id: string | null): void;
  mic(): boolean; toggleMic(): void; /** I do not want to hear from this one */ quiet(id: string): boolean; /** not at all */ refuse(id: string): boolean;
  /** null in the app: the stations did not agree to that */ radio: { on(): boolean; station(): string; toggle(): void } | null;
  view: { solid(): boolean; /** which one it is */ says(): string; toggle(): void; /** how much the picture may cost */ wish(): Wish; choose(w: Wish): void };
  talk: { hold(): boolean; toggle(): void };
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, loud: number): void; info(text: string): void;
  /** opened, closed, or another view */ changed(): void;
}
const WISHES: [Wish, string, string][] = [['auto', 'Сама', 'Играта сама избира што може телефонот или компјутерот.'], ['light', 'Лесна', 'Најбрзо: се гледа поблиску и нема сенки. За постари телефони.'], ['middle', 'Средна', 'Се гледа подалеку, со сенки.'], ['high', 'Убава', 'Целиот град и најостра слика. Ако запира, избери полесна.']];
type Screen = 'home' | 'calls' | 'radio' | 'settings' | 'help';
interface Call { is: 'calling' | 'ringing' | 'on'; id: string; name: string; since: number }
/** Nobody picked up: the voice speaks, I speak, and it is on its way. */
interface Tape { is: 'greets' | 'opens' | 'records' | 'sends' | 'kept' | 'lost'; stop?: () => void; from: number; got: number; rest: Float32Array; loud: number }
interface Past { id: string; name: string; at: Date; kind: 'in' | 'out' | 'missed' }

const GLYPHS = {
  dates: 'M7 2.500h2V4.500h6V2.500h2V4.500h2.500A1.500 1.500 0 0 1 21 6V19.500A1.500 1.500 0 0 1 19.500 21h-15A1.500 1.500 0 0 1 3 19.500V6A1.500 1.500 0 0 1 4.500 4.500H7ZM5 9.500V19H19V9.500ZM12 10.800l1.100 2.300 2.500.300-1.800 1.700.500 2.500L12 16.400 9.700 17.600l.500-2.500-1.800-1.700 2.500-.300Z',
  phone: 'M7 3 10 3 11.5 7.5 9 9.3a11 11 0 0 0 5.700 5.700L16.500 12.500 21 14 21 17.500A2.500 2.500 0 0 1 18.300 20 15.500 15.500 0 0 1 4 5.700 2.500 2.500 0 0 1 7 3Z',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Zm7.500 0a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600ZM2.500 19c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6Zm14.500 0h4.500c0-3-2-5-4.900-5a6 6 0 0 1 1.400 5Z',
  map: 'M12 2.500A6.700 6.700 0 0 0 5.300 9.200C5.300 14.200 12 21.500 12 21.500s6.700-7.300 6.700-12.300A6.700 6.700 0 0 0 12 2.500Zm0 9.300a2.600 2.600 0 1 1 0-5.200 2.600 2.600 0 0 1 0 5.200Z',
  work: 'M9 6V4.500A1.500 1.500 0 0 1 10.500 3h3A1.500 1.500 0 0 1 15 4.500V6h4.500A1.500 1.500 0 0 1 21 7.500V12H3V7.500A1.500 1.500 0 0 1 4.500 6Zm1.600 0h2.800V4.600h-2.800ZM3 13.500h7V15h4v-1.500h7v5a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18.500Z',
  bill: 'M5 2.500h14v19l-2.300-1.700-2.400 1.700-2.300-1.700-2.300 1.700-2.400-1.700L5 21.500ZM8 7v1.800h8V7Zm0 4v1.800h8V11Zm0 4v1.800h5V15Z',
  radio: 'M9 4 20 2v13.500a3 3 0 1 1-2-2.800V7l-7 1.300v9.200a3 3 0 1 1-2-2.800Z',
  bag: 'M8 8V6.500a4 4 0 0 1 8 0V8h3.500L21 21H3L4.500 8Zm1.700 0h4.600V6.500a2.300 2.300 0 0 0-4.600 0Z',
  mic: 'M12 2.500a3.300 3.300 0 0 0-3.300 3.300v6a3.300 3.300 0 0 0 6.600 0v-6A3.300 3.300 0 0 0 12 2.500ZM5.500 11h1.800a4.700 4.700 0 0 0 9.400 0h1.800a6.500 6.500 0 0 1-5.600 6.400V21h-1.800v-3.600A6.500 6.500 0 0 1 5.500 11Z',
  taxi: 'M9.500 3h5v2.500h2.300L19 11a2 2 0 0 1 2 2v5h-2.200v2h-2.600v-2H7.800v2H5.200v-2H3v-5a2 2 0 0 1 2-2l2.200-5.500h2.300Zm-1 4.500L7.200 11h9.600l-1.300-3.500ZM6.500 13a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Zm11 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Z',
  tasks: 'M4 4h16v16H4Zm2 2v12h12V6Zm2 5.500 1.300-1.300 1.900 1.900 4-4 1.300 1.300-5.300 5.300Z',
  food: 'M6 2.500h1.500V8H9V2.500h1.500V8a3 3 0 0 1-2 2.800V21.500H6.500V10.800A3 3 0 0 1 4.500 8V2.500ZM15 2.500c2.500 0 4 3 4 6 0 2.300-.900 3.800-2.200 4.500v8.500h-2V2.500Z',
  shop: 'M4 3.500h16l1.500 6a2.900 2.900 0 0 1-1.500 2.500V20.500H4V12a2.900 2.900 0 0 1-1.500-2.500Zm2 9.300v5.700h6v-5.700Zm8 0v5.700H18v-5.700Z',
  hall: 'M12 2.500 21 7.500V9H3V7.500ZM4.500 10.500H7V17H4.500Zm4.200 0h2.500V17H8.700Zm4.100 0h2.500V17h-2.500Zm4.200 0h2.500V17H17ZM3 18.500h18V21H3Z',
  home: 'M12 3 2.500 11l1.300 1.500L5 11.500V20.500h5.500V14.500h3v6H19v-9l1.200 1L21.500 11Z',
  car: 'M7.200 5h9.600L19 11a2 2 0 0 1 2 2v5h-2.200v2h-2.600v-2H7.800v2H5.200v-2H3v-5a2 2 0 0 1 2-2Zm1.300 2L7.200 11h9.600l-1.300-4ZM6.500 13a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Zm11 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Z',
  invite: 'M10 11a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400ZM3 20c0-4 3-6.700 7-6.700 1.500 0 2.900.4 4 1.100V20Zm14-8h2v3h3v2h-3v3h-2v-3h-3v-2h3Z',
  settings: 'm10.300 2.500-.5 2.400-1.600.9-2.300-.8-1.700 3 1.800 1.600v1.800L4.200 13l1.700 3 2.300-.8 1.600.9.500 2.400h3.400l.5-2.400 1.600-.9 2.300.8 1.700-3-1.800-1.600V9.600L19.800 8l-1.700-3-2.300.8-1.600-.9-.5-2.400Zm1.700 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
  help: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19Zm1.200 15h-2.400v-2.300h2.400Zm1.900-6.800c-.7 1-1.800 1.300-1.900 2.800h-2.300c0-2.500 1.500-2.900 2.200-3.900.5-.8.100-1.900-1.100-1.900-1 0-1.600.7-1.600 1.700H8c0-2.200 1.700-3.800 4.100-3.800 2.900 0 4.500 2.500 3 5.100Z',
  eye: 'M12 5C6.500 5 3 9.500 1.800 12 3 14.500 6.500 19 12 19s9-4.500 10.200-7C21 9.500 17.500 5 12 5Zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-2.200a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600Z',
  bell: 'M12 2.500A1.500 1.500 0 0 0 10.500 4v.6A6 6 0 0 0 6 10.400V15l-2 2.500h16L18 15v-4.600a6 6 0 0 0-4.500-5.800V4A1.500 1.500 0 0 0 12 2.500ZM9.500 19a2.500 2.500 0 0 0 5 0Z',
  shake: 'M8 3h8v18H8Zm1.800 2v12.500h4.400V5ZM4.500 7H6v10H4.500ZM18 7h1.500v10H18ZM1.500 9.500H3v5H1.500Zm19.500 0h1.500v5H21Z',
  mute: 'M12 2.500A1.500 1.500 0 0 0 10.500 4v.6a6 6 0 0 0-2.300 1.200L18 15.600v-5.200a6 6 0 0 0-4.500-5.800V4A1.500 1.500 0 0 0 12 2.500ZM3.700 3 2.500 4.200 6.300 8a6 6 0 0 0-.3 2.400V15l-2 2.500h11.800l4 4 1.200-1.200ZM9.500 19a2.500 2.500 0 0 0 5 0Z',
  play: 'M7 3.500v17L21 12Z',
  stop: 'M5.500 5.500h13v13h-13Z',
  bin: 'M9.500 3h5l1 1.500H20v2H4v-2h4.500ZM5.500 8h13l-1 13h-11Zm4 2.500.4 8h1.300l-.4-8Zm3.700 0-.4 8h1.300l.4-8Z',
  sent: 'm9.500 16.200-4.700-4.700L3 13.300 9.500 19.800 21.500 7.800 19.700 6Z',
  shield: 'M12 2.500 20 5.500v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6Zm-1.200 13.700 6-6-1.500-1.500-4.500 4.500-2.200-2.200-1.500 1.500Z',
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
  private tape: Tape | null = null; private owed = false; private mails: Voicemail[] = []; private told = false; private playing = ''; private wanted = ''; private hushMail: (() => void) | null = null;

  constructor(private at: Pocket) {
    try { const m = localStorage.getItem('prolet-ring'); if (m === 'vibrate' || m === 'silent') this.mode = m; } catch { /* storage blocked */ }
    this.shell.id = 'phone'; this.shell.setAttribute('aria-label', 'Твојот телефон'); this.shell.inert = true;
    const bar = make('header', '', this.time, make('i', 'lens'), this.sign), home = make('button', 'home'); home.type = 'button'; home.setAttribute('aria-label', 'Почетен екран, или тргни го телефонот');
    // Beside the phone on a touch screen: away with it, unless somebody calls. The tap does nothing else
    let shut = 0; const beside = (e: Event) => { if (e.type === 'pointerdown') { shut = 0; if (!at.touch || !this.open || this.call || this.tape || !(e.target instanceof Element) || e.target.closest('#phone, #on-call, #s-phone, dialog')) return; shut = performance.now(); this.close(); } else if (performance.now() - shut > 600) return; e.preventDefault(); e.stopPropagation(); };
    for (const k of ['pointerdown', 'pointerup', 'click']) window.addEventListener(k, beside, true);
    home.addEventListener('click', () => { home.blur(); this.back(); });
    const glass = make('div', 'glass', bar, this.page, home); this.shell.append(glass);
    if (at.touch) { const x = make('button', 'away', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Тргни го телефонот'); x.addEventListener('click', () => { x.blur(); this.aside(); }); this.shell.append(x); }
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
    if (!this.open) return; clearTimeout(this.tuck); this.hangUp(); this.silence(); this.ended = null;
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
    if (this.tape) { this.hangUp(); this.ended = null; }
    if (this.call) { if (this.call.id === id) this.at.send('end'); else this.at.info('Веќе си на телефон'); return; }
    this.at.send('call', id);
  }

  /** What the town says about calls. */
  hear(m: PhoneTold) {
    const now = performance.now();
    if (m.is === 'box') return this.boxed(m.mails, !!m.fresh);
    if (m.is === 'sound') { if (this.wanted !== m.n || !this.open) return; this.silence(); this.playing = m.n; this.hushMail = this.at.tape.play(fromText(m.b), () => { this.playing = ''; this.hushMail = null; this.draw(); }); return this.draw(); }
    if (m.is === 'left') return this.arrived(m.ok);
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
      if (m.mail && heard !== 'on') { if (!heard) { this.wasUp = this.open; this.show(); } return this.greet(); }
      if (!heard) { this.wasUp = this.open; this.show(); } else if (heard === 'on' && !this.open) { this.ended = null; return this.status(); }
      clearTimeout(this.tuck); this.tuck = window.setTimeout(() => { this.ended = null; if (this.wasUp) { this.draw(true); } else this.close(); }, 2200);
      this.status(); return this.draw(true);
    }
    const fresh = this.call?.id !== m.id || this.call.is !== m.is, was = this.call?.is; this.call = { is: m.is, id: m.id, name: m.name, since: now - m.ms };
    if (!fresh) return; this.ended = null; clearTimeout(this.tuck); this.hush(); this.silence(); if (this.tape) this.hangUp(); else if (!was) this.wasUp = this.open;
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
  drop() { const on = this.call?.is === 'on'; this.dropTape(); this.owed = false; this.call = null; this.ended = null; this.hush(); if (on) this.at.talks(null); this.close(); this.pills(); this.status(); }

  /** Every frame. */
  update(now: number) { if (now - this.drawn < 250 || (!this.open && !this.call)) return; this.drawn = now; this.pills(); if (this.open) { this.status(); this.draw(); } }

  /** Nobody picked up: a voice says so, and then it is my turn. */
  private greet() {
    const t: Tape = { is: 'greets', from: 0, got: 0, rest: new Float32Array(0), loud: 0 }; clearTimeout(this.tuck); this.tape = t;
    t.stop = this.at.tape.greet(() => void this.record(t)); this.status(); this.draw(true); if (!this.open) this.show();
  }
  private async record(t: Tape) {
    if (this.tape !== t || t.is !== 'greets') return; t.stop?.(); t.stop = undefined; t.is = 'opens'; this.draw(true);
    const ok = await this.at.tape.listen((pcm) => this.take(t, pcm));
    if (this.tape !== t) { if (ok) this.at.tape.quit(); return; }
    if (!ok) { this.at.info('Без микрофон не можеш да оставиш порака'); this.at.tape.send({ t: 'phone', do: 'never' }); return this.over(); }
    t.stop = () => this.at.tape.quit(); t.is = 'records'; t.from = performance.now(); this.at.sound('phone-beep', tones.beep, 0.16); this.draw(true);
  }
  private take(t: Tape, pcm: Float32Array) {
    const since = performance.now() - t.from; if (this.tape !== t || t.is !== 'records' || since < 480) return; // not the tone itself
    const more = halve(pcm), all = new Float32Array(t.rest.length + more.length); all.set(t.rest); all.set(more, t.rest.length); t.rest = all; t.got += more.length;
    let loud = 0; for (const v of more) loud = Math.max(loud, Math.abs(v)); t.loud = Math.max(t.loud, loud); this.page.querySelector<HTMLElement>('.level i')?.style.setProperty('transform', `scaleX(${Math.min(1, loud * 2.500).toFixed(2)})`);
    if (t.rest.length >= PIECE) { this.at.tape.send({ t: 'phone', do: 'leave', b: toText(t.rest.subarray(0, PIECE)) }); t.rest = t.rest.slice(PIECE); }
    if (t.got >= LONGEST * LINE || since > (LONGEST + 4) * 1000) this.finish(t);
  }
  /** That was all I had to say. */
  private finish(t: Tape) {
    t.stop?.(); t.stop = undefined;
    if (t.got < SHORTEST * LINE || t.loud < 0.012) { this.at.info('Ништо не се слушна, нема порака'); this.at.tape.send({ t: 'phone', do: 'never' }); return this.over(); }
    this.at.tape.send({ t: 'phone', do: 'leave', b: toText(t.rest), last: true }); this.owed = true; t.is = 'sends'; this.draw(true);
    clearTimeout(this.tuck); this.tuck = window.setTimeout(() => this.arrived(false), 6000);
  }
  /** Hanging up while speaking leaves what was said so far, as on every phone. */
  private hangUp() { const t = this.tape; if (!t) return; if (t.is === 'records') this.finish(t); else if (t.is === 'greets' || t.is === 'opens') this.dropTape(); this.tape = null; }
  private dropTape() { const t = this.tape; if (!t) return; this.tape = null; t.stop?.(); if (t.is !== 'kept' && t.is !== 'lost' && t.is !== 'sends') this.at.tape.send({ t: 'phone', do: 'never' }); }
  private arrived(ok: boolean) {
    if (!this.owed) return; this.owed = false; const t = this.tape;
    if (!t || !this.open) { this.at.info(ok ? 'Пораката е оставена' : 'Пораката не е оставена'); return; }
    t.is = ok ? 'kept' : 'lost'; this.at.sound(ok ? 'phone-picked' : 'phone-over', ok ? tones.picked : tones.over, 0.15); this.draw(true); clearTimeout(this.tuck); this.tuck = window.setTimeout(() => this.over(), 1800);
  }
  private over() { this.tape = null; this.ended = null; clearTimeout(this.tuck); if (this.wasUp) this.draw(true); else this.close(); this.status(); }

  /** What was left for me. */
  private boxed(mails: Voicemail[], fresh: boolean) {
    for (const v of mails) if (this.at.refuse(v.id)) this.at.tape.send({ t: 'phone', do: 'drop', n: v.n });
    this.mails = mails.filter((v) => !this.at.refuse(v.id)); const news = this.mails.filter((v) => !v.heard);
    if (fresh && mails[0] === this.mails[0] && news.length) { this.at.info(`${news[0].name} ти остави говорна порака`); if (this.mode === 'ring') this.at.sound('phone-picked', tones.picked, 0.2); } else if (!this.told && news.length) this.at.info(news.length === 1 ? `Те чека говорна порака од ${news[0].name}` : `Те чекаат ${news.length} говорни пораки`);
    this.told = true; this.status(); this.draw();
  }
  private silence() { this.wanted = this.playing = ''; this.hushMail?.(); this.hushMail = null; }
  private listen(v: Voicemail) { const on = this.playing === v.n || this.wanted === v.n; this.silence(); if (!on) { this.wanted = v.n; this.at.tape.send({ t: 'phone', do: 'hear', n: v.n }); } this.draw(true); }

  private beat(run: () => void, every: number) { run(); this.ringer = window.setInterval(run, every); }
  private hush() { clearInterval(this.ringer); this.shell.classList.remove('shakes'); if (this.title) { document.title = this.title; this.title = ''; } try { navigator.vibrate?.(0); } catch { /* not allowed */ } }
  private log(id: string, name: string, kind: Past['kind']) { this.past.unshift({ id, name, at: new Date(), kind }); this.past.length = Math.min(this.past.length, 12); }
  private pills() { const on = this.call?.is === 'on' && !this.open; if (this.pill.hidden === on) this.pill.hidden = !on; if (on) put(this.pillText, `${this.call!.name} ${lasted(performance.now() - this.call!.since)}`); }
  private status() {
    put(this.time, clock(new Date())); const s = MODES.find(([m]) => m === this.mode)!; if (this.sign.dataset.mode !== s[0]) { this.sign.dataset.mode = s[0]; this.sign.replaceChildren(glyph(s[1]), make('i', 'power')); }
    const n = this.news; this.badge.hidden = !n; put(this.badge, String(n)); this.at.button.classList.toggle('on', this.open); this.at.button.classList.toggle('talks', this.call?.is === 'on');
  }
  /** Missed calls, and messages nobody listened to. */
  private get news() { return this.missed + this.mails.reduce((n, v) => n + (v.heard ? 0 : 1), 0); }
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
    const now = JSON.stringify([c && [c.id, 'is' in c ? c.is : c.why], this.screen, this.mode, this.missed, this.at.mic(), this.at.radio?.on(), this.at.radio?.station(), this.at.view.says(), this.at.talk.hold(), this.at.profile(), people, this.past.length, this.tape?.is, this.mails, this.playing]);
    if (this.tape?.is === 'records') { const t = this.page.querySelector('.lasts'); if (t) put(t, this.spoken()); }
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
      if (a.icon === 'phone' && this.news) tile.append(make('i', 'badge', String(this.news))); const fresh = a.news?.() ?? 0; if (fresh) tile.append(make('i', 'badge', String(fresh)));
      const b = this.tap(make('button', 'app', tile, make('span', '', a.name)), a.run); if (a.on?.()) b.classList.add('on'); apps.append(b);
    }
    const mine = this.at.profile(), line = mine && this.tap(make('button', 'profile', mine.verified ? mine.name : 'Гостин · Зачувај го профилот'), () => this.at.openProfile()); if (line && mine.verified) line.append(tick());
    return [make('div', 'clock', make('b', '', clock(now)), make('span', '', weekday(now))), ...(line ? [line] : []), apps];
  }
  private calls() {
    this.missed = 0; this.status(); const out: Node[] = [this.head('Телефон')], people = this.at.contacts();
    if (this.mails.length) {
      const box = make('ul', 'mails'), today = new Date().toDateString();
      for (const v of this.mails) {
        const on = this.playing === v.n, at = new Date(v.at), when = at.toDateString() === today ? clock(at) : dayOf(at);
        box.append(make('li', v.heard ? '' : 'new', this.round(on ? 'hear on' : 'hear', on ? 'Запри' : `Слушни ја пораката од ${v.name}`, () => this.listen(v), on ? 'stop' : 'play'), make('div', '', make('b', '', v.name), make('small', '', `${when} · ${lasted(Math.max(1000, v.ms))}`)), this.round('bin', `Избриши ја пораката од ${v.name}`, () => { if (this.playing === v.n) this.silence(); this.at.tape.send({ t: 'phone', do: 'drop', n: v.n }); }, 'bin')));
      }
      out.push(make('h3', '', 'Говорна пошта'), box, make('h3', '', 'Луѓе'));
    }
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
  private radio() { const r = this.at.radio!; return [this.head('Радио'), make('div', 'disc', glyph('radio')), make('p', 'station', r.station()), make('p', 'none', 'Сите во градот ја слушаат истата станица. Ја менува шанкерот во Пролет.'), this.toggle('Радио', r.on() ? 'Се слуша' : 'Исклучено, само за тебе', r.on(), () => r.toggle()), this.slide(this.at.sliders[0])]; }
  private pictures() {
    const now = this.at.view.wish(), row = make('div', 'modes four'); for (const [w, name] of WISHES) { const b = this.tap(make('button', '', make('span', '', name)), () => { this.at.view.choose(w); this.draw(true); }); b.setAttribute('aria-pressed', String(w === now)); row.append(b); }
    return [make('h3', '', 'Квалитет на сликата'), row, make('p', 'none', WISHES.find(([w]) => w === now)![2])];
  }
  private settings() {
    const modes = make('div', 'modes'); for (const [m, icon, name] of MODES) { const b = this.tap(make('button', '', glyph(icon), make('span', '', name)), () => this.setMode(m)); b.setAttribute('aria-pressed', String(m === this.mode)); modes.append(b); }
    return [this.head('Поставки'), make('h3', '', 'Кога некој ти се јавува'), modes, make('p', 'none', MODES.find(([m]) => m === this.mode)![3]), make('h3', '', 'Микрофон'), this.toggle(this.at.touch ? 'Држи за да зборуваш' : 'Држи K за да зборуваш', this.at.talk.hold() ? 'Те слушаат само додека држиш' : 'Исклучено: микрофонот останува вклучен додека не го исклучиш', this.at.talk.hold(), () => this.at.talk.toggle()), make('h3', '', 'Звук'), ...this.at.sliders.map((s) => this.slide(s)), make('h3', '', 'Слика'), this.toggle('Поглед', this.at.view.says(), this.at.view.solid(), () => this.at.view.toggle()), ...this.pictures()];
  }
  private help() { const l = make('dl'); for (const [k, what] of this.at.help) l.append(make('dt', '', k), make('dd', '', what)); return [this.head(this.at.touch ? 'Како се игра' : 'Копчиња'), l]; }
  private spoken() { return `${lasted((this.tape!.got / LINE) * 1000)} / ${lasted(LONGEST * 1000)}`; }
  /** The voice that says nobody is there, and my message. */
  private taping(t: Tape) {
    const e = this.ended!, with_ = (b: HTMLElement, text: string) => make('div', '', b, make('span', '', text)), row = make('div', 'row'), rec = t.is === 'records';
    const say = { greets: `${WHY[e.why]}. Говорна пошта…`, opens: 'Говорна пошта…', records: 'Зборувај, се снима', sends: 'Се испраќа…', kept: 'Пораката е оставена', lost: 'Пораката не е оставена' }[t.is];
    if (t.is === 'greets') row.append(with_(this.round('end', 'Прекини', () => this.dropOut()), 'Прекини'), with_(this.round('take', 'Веднаш остави порака', () => void this.record(t), 'mic'), 'Остави порака'));
    if (rec) row.append(with_(this.round('plain', 'Избриши ја', () => this.dropOut(), 'bin'), 'Избриши'), with_(this.round('take', 'Прати ја пораката', () => this.finish(t), 'sent'), 'Прати'));
    return [make('div', `who ${rec ? 'tapes' : 'over'}`, this.at.face(e.id) ?? glyph('people')), make('h2', '', e.name), make('p', '', say), ...(rec ? [make('p', 'lasts', this.spoken()), make('div', 'level', make('i')), make('p', 'none', 'Те слушаат и луѓето до тебе.')] : []), row];
  }
  private dropOut() { this.dropTape(); this.over(); }
  private calling() {
    if (this.tape && this.ended) return this.taping(this.tape);
    const c = this.call, e = this.ended, id = (c ?? e)!.id, name = (c ?? e)!.name, face = this.at.face(id), who = make('div', `who ${c?.is ?? 'over'}`, face ?? glyph('people'));
    const say = !c ? WHY[e!.why] : c.is === 'calling' ? 'Повикувам…' : c.is === 'ringing' ? 'ти се јавува' : '', line = make('p', c?.is === 'on' ? 'lasts' : '', c?.is === 'on' ? lasted(performance.now() - c.since) : say), row = make('div', 'row');
    const with_ = (b: HTMLElement, text: string) => make('div', '', b, make('span', '', text)), keys = !this.at.touch;
    if (c?.is === 'ringing') row.append(with_(this.round('end', 'Одбиј', () => this.at.send('end')), keys ? 'Одбиј (Z)' : 'Одбиј'), with_(this.round('take', 'Јави се', () => this.at.send('answer')), keys ? 'Јави се (P)' : 'Јави се'));
    else if (c?.is === 'on') row.append(with_(this.round(this.at.mic() ? 'plain' : 'plain off', this.at.mic() ? 'Исклучи го микрофонот' : 'Вклучи го микрофонот', () => this.at.toggleMic(), 'mic'), this.at.mic() ? 'Микрофон вклучен' : 'Микрофон исклучен'), with_(this.round('end', 'Прекини', () => this.at.send('end')), 'Прекини'));
    else if (c) row.append(with_(this.round('end', 'Прекини', () => this.at.send('end')), 'Прекини'));
    return [who, make('h2', '', name), line, make('p', 'none', c?.is === 'on' ? 'Те слушаат и луѓето до тебе.' : ''), row];
  }
}
