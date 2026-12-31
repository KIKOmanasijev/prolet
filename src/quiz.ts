/** The evenings in Пролет for me, quiz, karaoke, open microphone, and with tombola.ts the томбола and the party: one line at the top with one button for whoever is around, a card with the questions for whoever plays, and the music behind a singer. The server decides; answers come only when the time is up. */
import './quiz.css';
import type { Ctx } from './canvas.js';
import { BEATS, boos, claps, fanfare, laughs, nope, petals, tick, yes } from './beats.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import { AT_MIC, AROUND, ENOUGH_AFTER, HOUSE, HOUSE_NAME, inBar, MIC, MOST, nextBig, PLAN, PRIZE, SCREEN, whenBig, type Mine, type Show, type StageAsk, type StageTold, type Team, type Week } from '../shared/quiz.js';
import { OX, OY, type World } from '../shared/world.js';
import { KINDS } from '../shared/evening.js';
import type { Choice } from './ask.js';
import type { Burst } from './bursts.js';
import type { Actor } from './render.js';
import { party, tombola, warm, type Kit } from './tombola.js';
import { buzz, make, type Make } from './trade.js';

export interface Hall {
  touch: boolean; world: World; me: { x: number; y: number; table: number | null; car: number | null; mic: boolean }; id(): string; others: Map<string, Player & { body: { x: number; y: number }; bubble?: string; bubbleUntil: number }>; playing(): boolean; /** nothing else to do and both hands free */ free(): boolean; quiet(id: string): boolean;
  send(m: ClientMsg): void; /** my position, exactly */ here(): void; still(): void; toast(text: string): void; guide(name: string, x: number, y: number): void; asks(title: string, text: string, choices: Choice[]): void;
  /** a sound that comes from there */ sound(name: string, make: Make, x: number, y: number, loud: number): void; /** and one that is only for me */ ding(name: string, make: Make, loud: number, after?: number): void; burst(b: Burst): void; audio(): AudioContext | null; /** how loud I want the town */ town(): number;
  /** the waiter need not come by himself */ ordered(): void; /** look this way */ looks(angle: number): void; /** opens my microphone, in the very tap that asks for it; and as it was before */ mic: { open(): Promise<boolean>; back(): void }; /** to the 3D picture, once it is there */ shows(b: Board): void;
  /** what people planned, see agenda.ts: its line when nothing else is to say, the calendar, and what comes next */ agenda: { view(near: boolean): View | null; open(): void; next(): string }; /** up from the chair, or why not */ stand(): boolean; /** I am there now, looking this way */ put(x: number, y: number, dir: 0 | 1 | 2 | 3): void;
}
/** What the screen in Пролет says. */
export interface Board { top: string; big: string; lines: string[]; answers?: { a: string; right?: boolean }[]; /** performance.now() */ until?: number; long?: number; /** somebody has the microphone */ live?: boolean; quiz?: boolean; flowers: number; /** a party: seconds of a step, and when the music began */ party?: { step: number; from: number } }

const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, minutes = (ms: number) => { const m = Math.max(1, Math.ceil(ms / 60_000)); return `${m} мин`; };
const songs = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'песна' : 'песни'}`, NAMES = ['Аплауз', 'Цвеќе', 'Буу', 'Смеа'];
const PICS = {
  0: 'M8.200 3.200 9.900 6 8 7.200 6.300 4.300ZM13 2l.500 3.300-2.200.300L10.800 2.400ZM3.500 7 6.400 8.600 5.300 10.500 2.400 8.900ZM11 8l6.500 3.500c2.500 1.500 3.500 4 2.500 6.500-1 2.700-4 4-6.700 3L6 17.500c-1.300-.600-.700-2.500.700-2.300l2.300.500-4-3.200c-1-1 .200-2.500 1.300-1.900l4.500 2.500-1.700-3.300C8.500 8.500 10 7.300 11 8Z',
  1: 'M12 2.500a3 3 0 0 1 2.900 2.300 3 3 0 1 1 1 5.200 3 3 0 1 1-4.600 3.200v.300l.700 2c1.300-1.800 3-2.500 5.500-2.500-.200 3-2 4.800-4.800 5l.300 4h-2l-.600-5.200c-2.700 0-4.700-1.600-5-4.600 2.200-.200 3.800.500 5 2.200l.300-1.200a3 3 0 1 1-2.600-5.200A3 3 0 0 1 12 2.500Zm0 4.300a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200Z',
  2: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19ZM8.500 8a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm7 0a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3ZM12 13c2 0 3.500 1.300 3.500 3s-1.500 2.500-3.500 2.500-3.500-.800-3.500-2.500S10 13 12 13Z',
  3: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19ZM5.800 10.200c.700-1.900 3.400-1.900 4.100 0l-1.200.400c-.400-1-1.300-1-1.700 0Zm8.300 0c.700-1.900 3.400-1.900 4.100 0l-1.200.400c-.400-1-1.300-1-1.700 0ZM6.500 13h11c0 3.500-2.300 5.800-5.500 5.800S6.500 16.500 6.500 13Z',
  star: 'm12 2.500 2.900 6.100 6.600.900-4.800 4.700 1.200 6.700L12 17.700 6.100 20.900l1.200-6.700L2.500 9.500l6.600-.900Z', mic: 'M12 2.500a3.300 3.300 0 0 0-3.300 3.300v6a3.300 3.300 0 0 0 6.600 0v-6A3.300 3.300 0 0 0 12 2.500ZM5.500 11h2a4.500 4.500 0 0 0 9 0h2a6.500 6.500 0 0 1-5.500 6.400V21h-2v-3.600A6.500 6.500 0 0 1 5.500 11Z',
};
function pic(k: keyof typeof PICS) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PICS[k]); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s; }
/** A button that answers to a click, so a finger that slides away changes nothing. */
const tap = (cls: string, run: () => void, ...inside: (string | Node)[]) => { const b = make('button', `btn ${cls}`, ...inside); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
/** What the regulars call out during a song. */
const CHEERS = ['Браво!', 'Уште една!', 'Ова е глас!', 'Така, така!', 'Рацете горе!'];
export interface View { key: string; card?: boolean; kind: string; build(): Node[]; /** what the X does; none: no X */ shut?: () => void; until?: number; long?: number }

export class QuizNight {
  private s: Show | null = null; private my: Mine = {}; private week: Week | undefined; private until = 0; private began = 0; private box = make('section', 'panel'); private key = ''; private clocks: HTMLElement[] = []; private off = ''; private down = 0; private ticked = 0; private sure = 0; private beat = 1;
  private track: { i: number; who: string; src: AudioBufferSourceNode; gain: GainNode; soft: BiquadFilterNode } | null = null; private tapes = new Map<number, AudioBuffer>(); private tried: (() => void) | null = null; private looked = 0; private board = ''; private bloom = 0;
  constructor(hud: HTMLElement, private f: Hall) {
    const { box } = this; box.id = 'pub'; box.hidden = true; box.setAttribute('aria-label', 'Квиз и караоке'); hud.append(box); box.addEventListener('pointerdown', () => { this.down = performance.now(); }); for (const e of ['pointerup', 'pointercancel'] as const) window.addEventListener(e, () => { setTimeout(() => { this.down = 0; }, 30); });
    window.addEventListener('keydown', (e) => {
      if (box.hidden || e.ctrlKey || e.metaKey || e.altKey || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement || document.querySelector('dialog[open]')) return; const n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (!n) return; const b = box.querySelectorAll<HTMLButtonElement>('[data-key]')[Number(n[1]) - 1]; if (!b || document.querySelector('.choices:not([hidden])')) return;
      e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) b.click();
    }, true);
  }
  private ask(m: StageAsk) { this.f.send({ t: 'stage', ...m }); }
  reset() { this.s = null; this.my = {}; this.until = 0; this.off = ''; this.hush(); this.f.mic.back(); }
  private get left() { return this.until - performance.now(); }
  private get singing() { return !!this.s && this.s.ph === 'sing' && this.s.who === this.f.id(); }
  /** I am in the room, or listen to it from somewhere. */
  private get listens() { return inBar(this.f.me, AROUND) || !!this.my.tune; }
  /** A question is waiting for me, so nobody brings a menu now. */
  get asked() { return this.my.t !== undefined && (this.s?.ph === 'ask' || this.s?.ph === 'show'); }
  /** Dancing: who, which move, until when. */ private grooves = new Map<string, { k: number; until: number }>();
  private get dances() { return this.s?.k === 'party' && this.s.ph === 'dance'; }
  /** Somebody sings and I hear it: the radio is off then, and everybody else a little quieter. */
  get song() { if (this.dances) return inBar(this.f.me, AROUND); return this.s?.ph === 'sing' && this.listens && !this.f.quiet(this.s.who ?? ''); }
  /** The one with the microphone is the only one who stays loud. */
  hush_(id: string) { return this.song && !this.dances && id !== this.s?.who && !this.singing ? 0.45 : 1; }

  /* ---------- the server ---------- */
  take(m: ServerMsg): boolean {
    if (m.t !== 'stage') return false; const a: StageTold = m, { f } = this; if (a.put) { f.put(...a.put); return true; }
    if (a.call) { this.off = ''; if (a.call !== 2) f.ding('fanfare', fanfare, a.call === 3 ? 0.4 : 0.25); }
    if (a.re) this.reacts(a.re[0], a.re[1]); if (a.mv) this.grooves.set(a.mv[0], { k: a.mv[1], until: performance.now() + 4500 }); if (a.hype) this.hypes(a.hype); if (a.s === undefined) return true;
    const was = this.s, mine = this.my, s = a.s; this.s = s; this.my = a.me ?? {}; this.week = a.week; if (s) { this.until = performance.now() + s.left; if (s.at !== undefined) this.began = performance.now() - s.at; }
    if (s && (!was || was.k !== s.k)) this.off = ''; if (s?.k === 'tombola' && this.my.card) { const n = s.drawn?.length ?? 0; if (n !== (was?.drawn?.length ?? 0) && s.ph === 'call') f.ding('tick', tick, 0.3); if ((s.row && !was?.row) || (s.full && !was?.full)) f.ding('fanfare', fanfare, 0.35); } const turn = s?.ph === 'ready' && s.who === f.id();
    if (turn && was?.ph !== 'ready') { f.ding('fanfare', fanfare, 0.3); buzz(200); this.off = ''; }
    if (s?.ph === 'show' && was?.ph === 'ask' && this.my.t !== undefined) { const t = s.teams?.find((q) => q.t === this.my.t); if (t?.got) f.ding('yes', yes, 0.4); else { f.ding('nope', nope, 0.3); buzz(60); } }
    if (s?.ph === 'end' && was && was.ph !== 'end') { if (s.k === 'quiz' ? mine.t !== undefined && s.won?.includes(mine.t) : s.best) f.ding('fanfare', fanfare, 0.45); }
    if (s?.ph === 'ask' && was?.ph !== 'ask' && this.my.t !== undefined) { this.ticked = 0; buzz(30); } if (s?.ph === 'ready' || !s) this.bloom = 0; else if (s.loves) this.bloom = s.loves[1];
    if (this.singing && was?.ph !== 'sing') f.looks(-Math.PI / 2); if (was?.ph === 'sing' && was.who === f.id() && !this.singing) f.mic.back(); this.hangs(); return true;
  }
  /** Somebody claps, throws a flower, or boos. */
  private reacts(id: string, k: number) {
    const { f } = this, p = f.others.get(id), at = performance.now(), loves = this.s?.loves; if (loves && k !== 2) loves[k === 1 ? 1 : 0]++; const far = !p || !inBar(p, AROUND), x = far ? MIC.x : p.body.x, y = far ? MIC.y : p.body.y;
    if (k === 0) { f.sound('claps', claps, x, y, 0.3); f.burst({ kind: 'clap', x: x + (far ? 0.8 : 0), y, h: 1.4, at }); } else if (k === 1) { f.sound('petals', petals, MIC.x, MIC.y, 0.35); f.burst({ kind: 'flower', x: far ? MIC.x - 2.5 : x, y, h: 1.5, at, tx: MIC.x - 0.3 + Math.random() * 0.7, ty: MIC.y - 0.35 + Math.random() * 0.5, c: Math.floor(Math.random() * 4) }); this.bloom++; setTimeout(() => this.hangs(), 1000); } else if (k === 3) f.sound('laughs', laughs, x, y, 0.26); else { f.sound('boos', boos, x, y, 0.22); if (p && !far) { p.bubble = 'Бууу!'; p.bubbleUntil = at + 1300; } }
  }

  /** „Рацете горе!“, or the meter is full: paper in the air over the floor. */
  private hypes(k: 1 | 2) { const { f } = this, at = performance.now(); f.ding('fanfare', fanfare, k === 2 ? 0.4 : 0.22); if (k === 1) { const t = at + 4000; for (const [id, g] of this.grooves) this.grooves.set(id, { k: 1, until: Math.max(g.until, t) }); if (!f.free() || !inBar(f.me, 1)) return; f.toast('Рацете горе!'); return; } for (const x of [7, 10, 13]) f.burst({ kind: 'paper', x: OX + x, y: OY + 0.8, h: 2.2, at }); }

  /* ---------- where it is ---------- */
  /** What E does at the microphone. */
  use() {
    const { f } = this, { me } = f; if (this.singing) return { label: 'Заврши', tap: null, x: MIC.x, y: MIC.y - 1.5, hint: true, run: () => this.ask({ do: 'stop' }) }; if (me.table !== null || me.car !== null || !f.free() || Math.hypot(me.x - MIC.x, me.y - MIC.y) > 1.7) return null; const turn = this.s?.ph === 'ready' && this.s.who === f.id();
    return { label: turn ? 'На ред си!' : 'Што има вечерва?', tap: turn ? 'На ред си!' : 'Микрофон', x: MIC.x, y: MIC.y - 1.5, hint: true, run: () => (turn ? this.sings() : this.menu()) };
  }
  /** One panel for all of it: at the microphone, from the barman, and in the phone. */
  menu() {
    const { f, s } = this, here = inBar(f.me, 1), id = f.id(), now = Date.now(), b = nextBig(now), out: Choice[] = [], soon = now >= b.call; f.still(); f.here(); this.off = '';
    if (s?.k === 'karaoke' && s.ph !== 'end') {
      const on = s.list?.some(([i]) => i === id) || s.who === id; if (here || this.my.tune || !s.list) { if (!on) out.push({ text: s.talk ? 'Сакам на микрофон' : 'Сакам да пеам', note: 'Се запишуваш на листата. Микрофонот го вклучуваш ти кога ќе ти дојде редот', run: () => (here ? this.ask({ do: 'list' }) : this.go()) }); else if (s.who !== id) out.push({ text: 'Тргни ме од листата', run: () => this.ask({ do: 'unlist' }) }); }
      if (!here) out.push(this.my.tune ? { text: 'Исклучи го преносот', run: () => this.ask({ do: 'tune', i: 0 }) } : { text: 'Слушај во живо', note: 'Од каде и да си во градот', run: () => this.ask({ do: 'tune', i: 1 }) });
    } else if (s?.k === 'quiz' && s.ph !== 'end') { if (this.my.t === undefined) out.push({ text: 'Играј на квизот', note: this.stake(s), run: () => this.ask({ do: 'join' }) }); }
    else if (s?.k === 'tombola' && s.ph !== 'end') { if (!this.my.card && !s.row) out.push({ text: 'Земи картичка', note: 'Бесплатно е', run: () => this.ask({ do: 'join' }) }); }
    else if (s?.k === 'party' && s.ph !== 'end') { if (here) out.push({ text: 'Танцувај', note: 'Копчињата се долу', run: () => {} }); if (here && !s.who) out.push({ text: 'Биди диџеј', run: () => this.ask({ do: 'dj' }) }); }
    else if (!s && here && !soon) out.push({ text: 'Почни сега', note: 'Караоке, квиз, отворен микрофон, томбола или журка', run: () => this.starts(), stay: true });
    out.push({ text: 'Настани', note: f.agenda.next(), run: () => f.agenda.open() });
    if (!here) out.push(s || soon ? { text: 'Дојди во Пролет', note: s ? 'Веднаш си таму' : `Почнува во ${PLAN.hour}:00`, run: () => this.go() } : { text: 'Покажи ми го Пролет', note: 'Квиз и караоке можеш да почнеш секогаш, кај микрофонот', run: () => f.guide('Пролет', MIC.x, MIC.y) });
    f.asks('Во Пролет', `Голема вечер: ${whenBig(now)}. Прво квиз, па караоке. Победничката маса и најдобриот глас добиваат по ${PRIZE.den} ден и пехар. ${this.champions()}`, out);
  }
  /** On the spot, for whoever is here. */
  private starts() {
    const go = (k: 'quiz' | 'karaoke' | 'mic' | 'tombola' | 'party', text: string, note: string): Choice => ({ text, note, run: () => this.ask({ do: k }) });
    this.f.asks('Почни сега', 'За сите што се тука. За подоцна, најави настан.', [go('karaoke', 'Караоке', 'Пееш од глава, другите даваат ѕвезди'), go('quiz', 'Квиз', `8 прашања. Последната маса ја плаќа турата, до ${MOST.small} ден по човек`), go('mic', 'Отворен микрофон', 'Вицеви, приказни и песни'), go('tombola', 'Томбола', 'Бесплатна картичка за секого'), go('party', 'Журка', 'Ти си диџеј, другите танцуваат')]);
  }
  /** Over there, while something is on or about to be. */
  go() { this.f.still(); this.f.here(); this.ask({ do: 'go' }); }
  private stake(s: Show) { return `Последната маса ги плаќа пијалаците на победниците, најмногу ${s.big ? MOST.big : MOST.small} ден по човек.`; }
  /** Who won last Friday, in one line. */
  champions() { const w = this.week; return [w?.quiz && `Квизот го доби: ${w.quiz.names.join(', ')}.`, w?.voice && `Глас на неделата: ${w.voice.name}.`].filter(Boolean).join(' '); }
  /** Is something on, for the dot in the phone. */
  get on() { return !!this.s || Date.now() >= nextBig(Date.now()).call; }
  /** In this tap my microphone opens, and never without it. */
  private sings() { const i = this.beat; this.quietly(); this.f.still(); void this.f.mic.open().then((ok) => { if (!ok) return; if (this.s?.ph !== 'ready' || this.s.who !== this.f.id()) return this.f.mic.back(); this.ask({ do: 'sing', i }); setTimeout(() => { if (!this.singing) this.f.mic.back(); }, 4000); }); }

  /* ---------- the line and the card ---------- */
  private name(t: number) { return t === HOUSE ? HOUSE_NAME : this.f.world.tables[t]?.name ?? 'Маса'; }
  private view(): View | null {
    const { f } = this; if (!f.playing()) return null; const near = inBar(f.me, 3), says = f.agenda.view(near); return (says?.kind === 'soon' ? says : null) ?? this.own(near) ?? says;
  }
  private own(near: boolean): View | null {
    const { s, my, f } = this, id = f.id(), now = Date.now(), b = nextBig(now), shut = (k: string) => () => { this.off = k; this.draw(true); };
    if (!s) {
      if (now < b.call || now > b.at + 3 * 60_000) return null; const k = `call${now < b.doors ? 1 : 2}`; if (this.off === k) return null; const min = minutes(b.at - now);
      return { key: `${k}${near}`, kind: 'call', shut: shut(k), build: () => [this.words('Вечерва во Пролет: квиз и караоке', near ? `Почнува во ${PLAN.hour}:00. Седни на маса!` : now < b.at ? `Почнува за ${min}` : 'Почнува!'), ...(near ? [] : [tap('go', () => this.go(), 'Дојди')])] };
    }
    if (s.k === 'tombola' || s.k === 'party') return s.k === 'party' ? party(s, near, this.kit(`party${s.ph}`)) : tombola(s, my, near, this.kit(`tombola${s.ph}`));
    return s.k === 'quiz' ? this.asks(s, my, near, shut) : this.sung(s, my, id, near, shut);
  }
  private kit(off: string): Kit {
    const { f } = this; return { ask: (m) => this.ask(m), me: () => f.id(), touch: f.touch, toast: (t) => f.toast(t), words: (a, b, c) => this.words(a, b, c), head: (a, b) => this.head(a, b), tap, hide: () => { this.off = off; this.draw(true); }, hidden: this.off === off, until: this.until, since: () => performance.now() - this.began, ding: (k) => f.ding(k, k === 'yes' ? yes : k === 'nope' ? nope : tick, 0.25), there: () => [...f.others.values()].filter((p) => inBar(p, 1)).length, stand: () => f.stand() };
  }
  private words(big: string, small = '', timed = false) { const p = make('small', '', small), c = make('i', 'left'); if (timed) this.clocks.push(c); return make('div', 'say', make('b', '', big), make('span', '', ...(small ? [p] : []), ...(timed ? [c] : []))); }

  private asks(s: Show, my: Mine, near: boolean, shut: (k: string) => () => void): View | null {
    const plays = my.t !== undefined, big = s.big ? 'Големиот квиз' : 'Квиз', k = `quiz${s.ph === 'join'}${s.ph === 'end'}`;
    if (!plays) {
      if (!near && !s.big) return null; if (this.off === k) return null; if (s.ph === 'end') return near ? { key: `end${s.won}`, kind: 'line', shut: shut(k), build: () => [this.words(this.winners(s), s.says)] } : null;
      const can = s.ph === 'join' || !s.teams || (s.n ?? 0) <= Math.ceil((s.of ?? 8) / 2);
      if (s.ph === 'join' && near && s.teams) return { key: `j${JSON.stringify(s.teams)}${s.big}`, card: true, kind: 'join', shut: shut(k), until: this.until, long: s.long, build: () => [this.head(`${big} почнува`, true), make('p', 'about', 'Масите се тимови. ', this.stake(s)), this.tables(s, my), make('div', 'row', tap('go wide', () => this.ask({ do: 'join' }), 'Играј')), make('p', 'tiny', 'Со „Играј“ се согласуваш да платиш тура ако твојата маса е последна.')] };
      return { key: `t${s.ph === 'join'}${can}${s.n ?? ''}`, kind: 'line', shut: shut(k), build: () => [this.words(`${big} во Пролет`, s.ph === 'join' ? 'Почнува за' : s.n ? `Прашање ${s.n} од ${s.of}` : 'Токму сега', s.ph === 'join'), ...(can ? [tap('go', () => this.ask({ do: 'join' }), 'Играј')] : near ? [] : [tap('go', () => this.go(), 'Гледај')])] };
    }
    const quit = () => { if (s.ph === 'join' || performance.now() < this.sure) { this.sure = 0; return this.ask({ do: 'quit' }); } this.sure = performance.now() + 4000; f.toast('Допри уште еднаш за излез. Турата и понатаму важи за тебе.'); }, { f } = this;
    if (s.ph === 'join') return { key: `J${JSON.stringify(s.teams)}`, card: true, kind: 'join', shut: quit, until: this.until, long: s.long, build: () => [this.head(`Играш со: ${this.name(my.t!)}`, true), make('p', 'about', s.says ?? '', ' ', this.stake(s)), this.tables(s, my), ...(s.big ? [] : [make('div', 'row', tap('go wide', () => this.ask({ do: 'begin' }), 'Почни веднаш'))])] };
    if (s.ph === 'end') return this.off === 'over' ? null : { key: `E${s.n}`, card: true, kind: 'end', shut: shut('over'), build: () => { const won = s.won?.includes(my.t!), lost = s.lost === my.t; return [this.head(this.winners(s), false), make('p', 'about', [won ? (s.big ? `Пијалак за сите на масата, ${PRIZE.den} ден и пехар за оваа недела!` : 'Пијалакот стигнува. На здравје!') : lost && s.each ? `Твојата маса ја плати турата: ${s.each} ден по човек.` : s.lost !== undefined && s.each ? `Турата ја плати ${this.name(s.lost)}.` : '', s.says ?? ''].join(' ')), this.strip(s, my), ...(s.big ? [make('p', 'tiny', 'Остани тука, следува караоке!')] : [])]; } };
    const mates = s.teams?.find((t) => t.t === my.t), told = s.ph === 'show', picks = my.picks ?? [], own = picks.find(([i]) => i === f.id())?.[1], who = (i: string) => (i === f.id() ? 'Ти' : mates?.who[mates.ids.indexOf(i)] ?? '?'), seated = f.me.table === my.t;
    return { key: `${s.ph}${s.n}${JSON.stringify(picks)}${JSON.stringify(s.teams)}${seated}`, card: true, kind: told ? 'show' : 'ask', shut: quit, until: this.until, long: s.long, build: () => [
      this.head(`${s.topic} · ${s.n} од ${s.of}`, !told), make('h2', '', s.q ?? ''),
      make('div', 'answers', ...(s.a ?? []).map((a, i) => { const l = picks.filter(([, q]) => q === i).map(([p]) => who(p)), b = tap(`answer${own === i ? ' mine' : ''}${told ? (i === s.right ? ' right' : mates?.a === i ? ' wrong' : ' dim') : ''}`, () => { if (!told) this.ask({ do: 'pick', i }); }, ...(f.touch ? [] : [make('kbd', '', String(i + 1))]), make('span', '', a), ...(l.length ? [make('small', '', l.join(', '))] : [])); b.dataset.key = '1'; b.setAttribute('aria-pressed', String(own === i)); if (told || !seated) b.disabled = true; return b; })),
      make('p', 'about', !seated ? 'Седни на својата маса за да одговараш.' : told ? `${mates?.got ? `Точно, ${mates.got} поени! ` : mates?.a === undefined ? 'Без одговор. ' : 'Не погоди масата. '}${s.says ?? ''}` : (mates?.ids.length ?? 1) > 1 ? 'Договорете се: важи одговорот што го избрале повеќе од вас.' : 'Побрз точен одговор носи повеќе поени.'), this.strip(s, my)] };
  }
  private winners(s: Show) { return !s.won?.length ? 'Квизот заврши без победник' : `${s.won.length > 1 ? 'Победија' : 'Победи'} ${s.won.map((t) => this.name(t)).join(' и ')}!`; }
  private head(text: string, timed: boolean) { const c = make('b', 'left'); if (timed) this.clocks.push(c); return make('header', '', make('b', 'title', text), ...(timed ? [c] : [])); }
  private tables(s: Show, my: Mine) { return make('ul', 'tables', ...(s.teams ?? []).map((t) => make('li', t.t === my.t ? 'mine' : '', make('b', '', this.name(t.t)), make('span', '', t.who.join(', ')), ...(t.t === my.t || my.t !== undefined ? [] : [tap('small', () => this.ask({ do: 'join', i: t.t }), 'Седни тука')])))); }
  /** Everybody's points in one line. */
  private strip(s: Show, my: Mine) { return make('ul', 'strip', ...(s.teams ?? []).map((t: Team) => make('li', `${t.t === my.t ? 'mine' : ''}${t.in ? ' in' : ''}`, make('span', '', this.name(t.t)), make('b', '', String(t.p)), ...(s.ph === 'show' && t.got ? [make('em', '', `+${t.got}`)] : [])))); }

  private sung(s: Show, my: Mine, id: string, near: boolean, shut: (k: string) => () => void): View | null {
    const mine = s.who === id, list = s.list ?? [], at = list.findIndex(([i]) => i === id), inside = near || !!my.tune, k = `song${s.ph === 'end'}${near}`, { f } = this, dismiss = my.tune && !near ? () => this.ask({ do: 'tune', i: 0 }) : shut(k), big = s.big ? 'Караоке во Пролет' : s.talk ? 'Отворен микрофон' : 'Караоке', { talk } = s, does = (n = '') => (talk ? `${n} е на микрофон во Пролет` : `${n} пее во Пролет`);
    if (s.ph === 'ready' && mine) return { key: `turn${this.beat}`, card: true, kind: 'turn', shut: () => this.ask({ do: 'unlist' }), until: this.until, long: s.long, build: () => talk ? [this.head('Ти си на ред!', true), make('p', 'about', 'Кажи виц, приказна или песна, своја или од глава. Имаш две и пол минути.'), make('div', 'row', tap('go wide', () => this.sings(), pic('mic'), 'Вклучи микрофон и почни')), make('p', 'tiny', 'Те слушаат сите во Пролет и околу него. Запираш кога сакаш.')] : [this.head('Ти си на ред!', true), make('p', 'about', 'Пееш од глава што сакаш. Избери музика, допри за да ја слушнеш:'), make('div', 'beats', ...BEATS.map((b, i) => { const c = tap(`small${i === this.beat ? ' on' : ''}`, () => { this.beat = i; this.taste(i); this.draw(true); }, b.name); c.setAttribute('aria-pressed', String(i === this.beat)); return c; })), make('div', 'row', tap('go wide', () => this.sings(), pic('mic'), 'Вклучи микрофон и пеј')), make('p', 'tiny', 'Те слушаат сите во Пролет и околу него. Запираш кога сакаш.')] };
    if (s.ph === 'sing' && mine) return { key: `me${s.loves}`, kind: 'live', until: this.until, long: s.long, build: () => [this.words(f.me.mic ? 'Те слушаат сите!' : 'Микрофонот ти е исклучен', s.loves && s.loves[0] + s.loves[1] ? `Аплаузи ${s.loves[0]}, цвеќиња ${s.loves[1]} ·` : 'Уште', true), tap('stop', () => this.ask({ do: 'stop' }), 'Заврши')] };
    if (this.off === k && !(s.ph === 'stars' && inside && !this.singing && my.stars === undefined && !mine)) return null;
    if (!inside) return s.big ? { key: `far${s.ph}${s.who}`, kind: 'line', shut: shut(k), build: () => [this.words(s.ph === 'sing' ? does(s.name) : big, s.ph === 'end' ? 'Вечерта заврши' : 'Во живо'), ...(s.ph === 'end' ? [] : [tap('', () => this.ask({ do: 'tune', i: 1 }), 'Слушај'), tap('go', () => this.go(), 'Дојди')])] } : s.ph === 'sing' ? { key: `far${s.who}`, kind: 'line', shut: shut(k), build: () => [this.words(does(s.name), 'Во живо'), tap('', () => this.ask({ do: 'tune', i: 1 }), 'Слушај'), tap('go', () => this.go(), 'Дојди')] } : null;
    const sign = at >= 0 || mine ? tap('small', () => this.ask({ do: 'unlist' }), 'Тргни ме') : tap('go', () => (near ? this.ask({ do: 'list' }) : this.go()), near ? (talk ? 'Сакам на микрофон' : 'Сакам да пеам') : 'Дојди');
    if (s.ph === 'sing') return { key: `s${s.who}${my.stop}${s.stop}${performance.now() - this.began > ENOUGH_AFTER * 1000}`, kind: 'live', shut: dismiss, until: this.until, long: s.long, build: () => [this.words(talk ? `На микрофон: ${s.name}` : `Пее: ${s.name}`, talk ? 'Уште' : BEATS[s.beat ?? 0]?.name ?? '', true), make('div', 'reacts', ...(talk ? [0, 3, 1] : [0, 1, 2]).map((i) => { const n = NAMES[i], b = tap(['clap', 'flower', 'boo', 'boo'][i], () => this.ask({ do: 'react', i }), pic(i as 0 | 1 | 2 | 3), make('span', '', n)); b.setAttribute('aria-label', n); return b; }), ...(performance.now() - this.began > ENOUGH_AFTER * 1000 ? [tap(`small${my.stop ? ' on' : ''}`, () => this.ask({ do: 'enough' }), `Доста ${s.stop?.[0] ?? 0}/${s.stop?.[1] ?? 2}`)] : []))] };
    if (s.ph === 'stars') return mine ? { key: 'wait', kind: 'line', build: () => [this.words('Браво!', 'Публиката дава ѕвезди', true)] } : { key: `r${my.stars}`, kind: 'live', until: this.until, long: s.long, build: () => [this.words(my.stars ? 'Ти благодариме!' : `Колку ѕвезди за ${s.name}?`, '', true), make('div', 'stars', ...[1, 2, 3, 4, 5].map((n) => { const b = tap(n <= (my.stars ?? 0) ? 'on' : '', () => this.ask({ do: 'stars', i: n }), pic('star')); b.dataset.key = '1'; b.setAttribute('aria-label', `${n} од 5`); return b; }))] };
    if (s.ph === 'end') return { key: 'best', card: true, kind: 'end', shut: shut(k), build: () => [this.head(s.best ? `${talk ? 'Најдобар вечерва' : 'Најдобар глас'}: ${s.best.name}!` : talk ? 'Микрофонот се одмора' : 'Караокето заврши', false), ...(s.best ? [make('p', 'about', `${s.best.s} од 5 ѕвезди.${s.big ? ` Награда: ${PRIZE.den} ден и пехар за оваа недела.` : ''}`)] : []), ...(s.songs && s.songs.length > 1 ? [make('ul', 'strip', ...s.songs.map((o) => make('li', '', make('span', '', o.name), make('b', '', `${o.s} ★`))))] : [])] };
    const next = list.map(([, n]) => n), text = s.ph === 'ready' ? `На ред е ${s.name}` : s.got ? `${s.got.name}: ${s.got.s} од 5 ѕвезди` : list.length ? 'Веднаш продолжуваме' : 'Микрофонот е слободен';
    return { key: `o${s.ph}${s.who}${s.got?.name}${next}`, kind: 'line', shut: dismiss, build: () => [this.words(text, at >= 0 ? `Ти си ${at + 1}. на листата` : next.length ? `Потоа: ${next.slice(0, 3).join(', ')}${next.length > 3 ? ` и уште ${next.length - 3}` : ''}` : talk ? 'Виц, приказна или песна' : s.songs?.length ? `Вечерва: ${songs(s.songs.length)}` : 'Пееш од глава, со музика по избор', s.ph === 'ready'), sign] };
  }
  private draw(now_ = false) {
    const v = this.view(), { box } = this, now = performance.now(); if (!v) { if (!box.hidden) { box.hidden = true; box.replaceChildren(); this.key = ''; } return; }
    const key = `${v.kind}:${v.key}`; if (key !== this.key && (now_ || !this.down || now - this.down > 900)) { // not under a finger that is just pressing
      const same = this.key.split(':')[0] === v.kind; this.key = key; this.clocks = []; const x = v.shut ? [tap('x', v.shut, '✕')] : []; x[0]?.setAttribute('aria-label', 'Затвори'); const inside = v.build(); box.className = `panel ${v.card ? 'card' : 'bar'}`; box.dataset.kind = v.kind; box.classList.toggle('new', !same); box.replaceChildren(...(v.card ? [...x, ...inside] : [...inside, ...x]), ...(v.until ? [make('i', 'time')] : [])); box.hidden = false;
    }
    if (v.kind === 'party' && this.s) warm(box, this.s);
    const left = this.left; for (const c of this.clocks) { const t = this.s && ['ask'].includes(this.s.ph) ? String(Math.max(0, Math.ceil(left / 1000))) : clock(left); if (c.textContent !== t) c.textContent = t; } if (v.until && v.long) { box.style.setProperty('--left', `${Math.max(0, Math.min(1, left / v.long)) * 100}%`); box.classList.toggle('hurry', this.s?.ph === 'ask' && left < 5000); }
  }

  /* ---------- the music ---------- */
  private tape(i: number) { const ctx = this.f.audio(); if (!ctx || !BEATS[i]) return null; let b = this.tapes.get(i); if (!b) { const d = BEATS[i].make(24_000); b = ctx.createBuffer(1, d.length, 24_000); b.copyToChannel(d, 0); this.tapes.set(i, b); } return b; }
  private taste(i: number) { this.quietly(); const ctx = this.f.audio(), b = this.tape(i); if (!ctx || !b || !i) return; const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b; src.loop = true; g.gain.value = 0.28; src.connect(g).connect(ctx.destination); src.start(); src.stop(ctx.currentTime + 9); this.tried = () => { try { src.stop(); } catch { /* over already */ } }; }
  private quietly() { this.tried?.(); this.tried = null; }
  private hush() { const { track } = this; if (!track) return; this.track = null; const ctx = this.f.audio(); if (ctx) track.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15); try { track.src.stop(ctx ? ctx.currentTime + 0.8 : 0); } catch { /* over already */ } }
  /** The same bar for everybody at about the same moment; whoever listens gets it as late as the voice comes. */
  private music() {
    const { s, f } = this, ctx = f.audio(), i = s?.beat ?? 0, who = this.dances ? 'party' : s?.who ?? ''; if (!this.song || !ctx || ctx.state !== 'running' || !i || !BEATS[i]) return this.hush(); if (this.track && (this.track.i !== i || this.track.who !== who)) this.hush();
    if (!this.track) { const b = this.tape(i); if (!b) return; const src = ctx.createBufferSource(), gain = ctx.createGain(), soft = ctx.createBiquadFilter(), late = this.singing ? 0 : 0.18, at = Math.max(0, (performance.now() - this.began) / 1000 - late) % BEATS[i].long; src.buffer = b; src.loop = true; gain.gain.value = 0; soft.type = 'lowpass'; src.connect(soft).connect(gain).connect(ctx.destination); src.start(0, at); this.track = { i, who, src, gain, soft }; }
    const inside = inBar(f.me, 0.5) || !!this.my.tune, loud = (this.singing ? 0.3 : inside ? 0.26 : 0.12) * Math.min(1, f.town() * 2); this.track.gain.gain.setTargetAtTime(loud, ctx.currentTime, 0.2); this.track.soft.frequency.setTargetAtTime(inside ? 18_000 : 900, ctx.currentTime, 0.2);
  }

  /* ---------- every picture ---------- */
  update(now: number) {
    if (now - this.looked < 100) return; this.looked = now; this.draw(); this.music(); if (this.s?.ph !== 'ready' && this.tried) this.quietly(); const { s } = this; if (now % 60_000 < 110) this.hangs(); if (this.my.t !== undefined && this.f.me.table !== null && s?.ph !== 'end') this.f.ordered();
    if (s?.ph === 'ask' && this.my.t !== undefined && this.left < 5000 && this.left > 0) { const n = Math.ceil(this.left / 1000); if (n !== this.ticked) { this.ticked = n; this.f.ding('tick', tick, 0.25); } }
  }
  /** The one with the microphone moves the mouth, and those with a cup from Friday show it. */
  dress(actors: Actor[], flat = false) { const now = performance.now(); if (this.dances) this.floor(actors, now, flat); const live = this.s?.ph === 'sing' && now - this.began > 5000; for (const a of actors) { const p = this.f.others.get(a.id); if (!p) { if (live && !a.bubble && a.id.startsWith('regular-') && inBar(a)) { const i = Number(a.id.slice(8)), t = Math.floor(now / 2600) + i * 5; if (t % 9 === 0) a.bubble = CHEERS[(t + i) % CHEERS.length]; } continue; } if (p.cup) a.trophy = p.cup; if (this.s?.talk && p.sings) { if (a.anim === 'idle') a.anim = 'talk'; } if (p.sings && a.anim === 'idle' && (a.speed ?? 0) < 0.2) { a.anim = 'talk'; a.angle = -Math.PI / 2; a.heading = 6; } } }
  /** Those who dance, on the same beat for everybody; the regulars on their feet join in when it gets warm. */
  private floor(actors: Actor[], now: number, flat: boolean) {
    const step = BEATS[this.s!.beat ?? 2]?.step ?? 0.5, t = (now - this.began) / 1000 / step; for (const a of actors) {
      if (a.seat || !inBar(a)) continue; const g = this.grooves.get(a.id), regular = a.id.startsWith('regular-') && (this.s!.mood ?? 0) > 45, dj = a.id === this.s!.who; if ((!g || g.until < now) && !regular && !dj) continue; if (!/^(idle|talk)$/.test(a.anim) || (a.speed ?? 0) > 0.3) continue;
      const k = g && g.until > now ? g.k : regular ? Number(a.id.slice(8)) % 2 : 0; if (k === 3) { a.angle = ((t % 4) / 4) * Math.PI * 2; a.heading = (Math.round(a.angle / (Math.PI / 4)) + 16) % 8; } if (flat) { a.anim = 'walk'; a.frame = Math.floor(t * 4) % 8; } else { a.act = { k: 'groove', t, side: 0, v: [k, 0] }; a.raise ??= a.act; }
    }
  }
  /** What the screen in Пролет shows. */
  hangs(again = false) {
    const { s, week, f } = this, name = (t: number) => this.name(t), points = (n: number) => (s?.teams ?? []).slice(0, n).map((t) => `${name(t.t)}   ${t.p}`); let b: Board;
    if (!s || (s.k === 'quiz' && !s.teams) || (s.k === 'karaoke' && !s.list)) b = { top: s ? 'ТОКМУ СЕГА' : 'НАСТАНИ', big: s ? KINDS[s.talk ? 'mic' : s.k] : f.agenda.next(), lines: [week?.quiz ? `Победници: ${week.quiz.names.join(', ')}` : `Награда: ${PRIZE.den} ден и пехар`, week?.voice ? `Глас на неделата: ${week.voice.name}` : 'Почни и ти, кај микрофонот'], flowers: 0 };
    else if (s.k === 'tombola') b = s.ph === 'call' ? { top: 'ТОМБОЛА', big: String(s.drawn?.at(-1) ?? ''), lines: [s.says ?? '', s.row ? `Ред: ${s.row}` : `Пред тоа: ${(s.drawn ?? []).slice(-6, -1).reverse().join(', ')}`], until: this.until, long: s.long, quiz: true, flowers: 0 } : { top: 'ТОМБОЛА', big: s.ph === 'end' ? (s.full ? `${s.full}!` : 'Нема добитник') : 'Земете картички!', lines: s.ph === 'end' ? [] : [`Картички: ${s.cards ?? 0}`], ...(s.ph === 'join' && { until: this.until, long: s.long }), quiz: true, flowers: 0 };
    else if (s.k === 'party') b = { top: 'ЖУРКА', big: s.ph === 'end' ? 'Браво, танчери!' : s.name ? `DJ ${s.name}` : 'Кој е диџеј?', lines: s.ph === 'end' ? [] : [BEATS[s.beat ?? 2]?.name ?? '', '★'.repeat(Math.max(1, Math.round((s.mood ?? 0) / 20)))], flowers: 0, ...(s.ph === 'dance' && { party: { step: BEATS[s.beat ?? 2]?.step ?? 0.5, from: Math.round(this.began / 100) * 100 } }) };
    else if (s.k === 'quiz') b = s.ph === 'join' ? { top: 'КВИЗ', big: 'Седнете на маса!', lines: (s.teams ?? []).slice(0, 3).map((t) => `${name(t.t)}: ${t.who.join(', ')}`), until: this.until, long: s.long, quiz: true, flowers: 0 } : s.ph === 'end' ? { top: 'КРАЈ НА КВИЗОТ', big: this.winners(s), lines: points(4), quiz: true, flowers: 0 } : { top: `${s.topic} · ${s.n} од ${s.of}`, big: s.q ?? '', lines: s.ph === 'show' ? points(3) : [], answers: s.a?.map((a, i) => ({ a, ...(s.ph === 'show' && { right: i === s.right }) })), ...(s.ph === 'ask' && { until: this.until, long: s.long }), quiz: true, flowers: 0 };
    else b = s.ph === 'sing' ? { top: 'ВО ЖИВО', big: s.name ?? '', lines: [s.talk ? '' : BEATS[s.beat ?? 0]?.name ?? ''], live: true, until: this.until, long: s.long, flowers: this.bloom } : s.ph === 'stars' ? { top: 'КОЛКУ ЅВЕЗДИ?', big: s.name ?? '', lines: ['★ ★ ★ ★ ★'], flowers: this.bloom } : s.ph === 'ready' ? { top: 'НА РЕД Е', big: s.name ?? '', lines: ['Дојди до микрофонот!'], until: this.until, long: s.long, flowers: 0 } : s.ph === 'end' ? { top: 'НАЈДОБАР ГЛАС', big: s.best ? `${s.best.name}  ${s.best.s} ★` : 'Довидување!', lines: [], flowers: this.bloom } : { top: s.talk ? 'ОТВОРЕН МИКРОФОН' : 'КАРАОКЕ', big: s.got ? `${s.got.name}: ${s.got.s} ★` : 'Микрофонот е слободен', lines: s.list?.length ? s.list.slice(0, 3).map(([, n], i) => `${i + 1}. ${n}`) : [s.talk ? 'Виц, приказна или песна' : 'Запиши се и пеј!'], flowers: this.bloom };
    const key = JSON.stringify({ ...b, until: b.until && Math.round(b.until / 500) }); if (key === this.board && !again) return; this.board = key; this.f.shows(b);
  }
  /** On the map from above: the corner with the rug, the light, the microphone and the screen on the wall. */
  under(c: Ctx, tile: number) {
    const X = (x: number) => (OX + x) * tile, Y = (y: number) => (OY + y) * tile, live = this.s?.ph === 'sing'; c.save();
    c.fillStyle = live ? 'rgba(255, 214, 120, .30)' : 'rgba(255, 214, 120, .12)'; c.beginPath(); c.ellipse(X(17.2), Y(1.1), 1.5 * tile, 1.0 * tile, 0, 0, 7); c.fill(); c.fillStyle = '#7a2436'; c.beginPath(); c.ellipse(X(17.2), Y(1.12), 0.95 * tile, 0.62 * tile, 0, 0, 7); c.fill(); c.strokeStyle = '#e0b45a'; c.lineWidth = tile * 0.05; c.stroke();
    if (this.dances) { const t = (performance.now() - this.began) / 1000 / (BEATS[this.s!.beat ?? 2]?.step ?? 0.5), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, k = calm ? 0.3 : 0.24 + 0.14 * (1 - ((t / 2) % 1)) ** 2; [7.2, 10.2, 13.2].forEach((x, i) => { c.fillStyle = `hsla(${[335, 200, 45, 270][(i + (calm ? 0 : Math.floor(t / 8))) % 4]}, 85%, 62%, ${k})`; c.beginPath(); c.ellipse(X(x), Y(0.7), 1.35 * tile, 0.95 * tile, 0, 0, 7); c.fill(); }); }
    const x0 = SCREEN.x0 * tile, w = (SCREEN.x1 - SCREEN.x0) * tile; c.fillStyle = '#14161c'; c.fillRect(x0, Y(1.62), w, 0.4 * tile); c.fillStyle = live ? '#c2364e' : this.s ? '#2f5fc4' : '#3b2f6a'; c.fillRect(x0 + 0.05 * tile, Y(1.66), w - 0.1 * tile, 0.32 * tile); c.fillStyle = '#ffe57a'; for (let i = 0; i < 3; i++) c.fillRect(x0 + (0.25 + i * 0.62) * tile, Y(1.77), 0.4 * tile, 0.09 * tile);
    c.strokeStyle = '#1c1d20'; c.lineWidth = tile * 0.06; c.beginPath(); c.moveTo(X(16.72), Y(1.2)); c.lineTo(X(16.72), Y(0.42)); c.lineTo(X(16.84), Y(0.36)); c.moveTo(X(16.58), Y(1.22)); c.lineTo(X(16.86), Y(1.22)); c.stroke(); c.fillStyle = '#c8ccd2'; c.beginPath(); c.arc(X(16.86), Y(0.35), 0.075 * tile, 0, 7); c.fill();
    for (let i = 0; i < Math.min(16, this.bloom); i++) { c.fillStyle = ['#e0405a', '#f2c62f', '#f4f0e6', '#e07ab0'][i % 4]; c.beginPath(); c.arc(X(16.55 + ((i * 0.618) % 1) * 1.3), Y(0.75 + ((i * 0.377) % 1) * 0.65), 0.07 * tile, 0, 7); c.fill(); } c.restore();
  }
}
export { AT_MIC };
