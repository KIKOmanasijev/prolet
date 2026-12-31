/** Weddings on the screen: the question with the ring, the plan of the two, the line that says what happens now and what one can do, the band, the bouquet, and the album. */
import './wedding.css';
import { hourOf, type Resident } from '../shared/calendar.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import {
  ALTAR, alongRoute, atParty, BAND, BAND_FAR, CATCH, CATCH_FAR, CATCHERS, cannotAsk, DAILY, FLIES, gatesOf, GUEST_MOST, NOTES, NOW, RICE_FAR, routeOf, SIZES, STAGE, THEN, WEAR_TIE, WEAR_VEIL, type Album, type Face, type Live, type Mine, type Size, type WeddingAsk, type WeddingTold,
} from '../shared/wedding.js';
import { whenArt } from './art.js';
import type { Choice } from './ask.js';
import type { Burst } from './bursts.js';
import { clap, coins, jingle, thump } from './effects.js';
import { stands } from './events.js';
import type { Actor } from './render.js';
import { person, sign } from './sprites.js';
import type { Lights } from './streetrace.js';
import type { Row } from './todo.js';
import { brass, roll } from './wedding-tune.js';
import type { Slice } from './wheel.js';
import { wheelIcon } from './wheel-icons.js';

type Bare<T> = T extends unknown ? Omit<T, 't'> : never;
type Other = Player & { bubble?: string; bubbleUntil: number };
/** What this needs from the page. */
export interface Hall {
  hud: HTMLElement; touch: boolean; me: { x: number; y: number; car: number | null; carSeat: number | null; table: number | null }; id(): string; others: Map<string, Other>; coins(): number; send(m: ClientMsg): void; here(): void; still(): void; toast(text: string): void; info(text: string): void;
  ask(title: string, text: string, choices: Choice[]): void; put(x: number, y: number, d: 0 | 1 | 2 | 3): void; /** which way a place is, seen from how I look: 0 is ahead */ way(x: number, y: number): number; car(id: number): { x: number; y: number; a: number } | undefined; /** seen through my own eyes or not, my name is known */ playing(): boolean;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void;
}
/** For the 3D picture, see three/wedding.ts. */
export interface Decor { party: boolean; band: { x: number; y: number; angle: number }[]; notes: { k: number; den: number }[]; cars: { x: number; y: number; a: number; first: boolean }[]; toss?: { x: number; y: number; h: number; k: number } }

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const press = (cls: string, text: string, run: () => void) => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const wait = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), MONTHS = 'јануари февруари март април мај јуни јули август септември октомври ноември декември'.split(' '), date = (ms: number) => { const [y, m, d] = new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Skopje' }).split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
/** Four of them back to back in the middle of the circle: two trumpets, a tuba, the big drum. */
const AT: [number, number, 0 | 1 | 2 | 3][] = [[0, 0.75, 0], [0.8, -0.1, 2], [-0.8, -0.1, 1], [0, -0.85, 3]], PLAYS = [0, 0, 1, 0];
const BAND_: Resident[] = AT.map(([x, y, dir], i) => ({ id: `duvac${i}`, name: ['Прва труба', 'Втора труба', 'Туба', 'Тапан'][i], look: [[1, 0, 0, 2, 0, 1, 0], [2, 4, 1, 2, 0, 0, 0], [0, 6, 0, 2, 0, 1, 1], [1, 2, 0, 2, 0, 0, 0]][i] as Resident['look'], x: STAGE[0] + x, y: STAGE[1] + y, dir }));
const SHOUTS = ['Опааа!', 'Да ни се живи!', 'Ајде, побрзо!', 'Фала, брате!', 'Опа, капа!', 'Сега ќе гори!'], HEARD = 55, HANDS_UP = 1100;

export class Wedding {
  live: Live | null = null; mine: Mine | null = null; private next?: { names: [string, string]; at: number }; private off = 0; private album: Album | null = null; private asked: { from: string; name: string; until: number } | null = null; private hidden = false;
  private box = make('section', 'panel'); private arrow = make('i', 'arrow'); private ring = make('i', 'ring', make('b')); private line = make('b'); private small = make('span'); private go = press('btn go', '', () => this.act()?.run()); private skip = press('btn', 'Понатаму', () => { this.say({ do: 'next' }); }); private shut = press('btn x', '✕', () => { this.hidden = true; this.looked = 0; f_info(this); });
  private card = make('section', 'panel'); private dialog = make('dialog', 'panel'); private size: Size = 0; private when = 0; private wants = false;
  private looked = 0; private shown = ''; private played = 0; private rolled = 0; private at = 0; private atOf = ''; private tapped = 0; private judged = ''; private bubbles = new Map<string, { text: string; until: number }>(); private street = 0; private hands = new Map<string, { at: number; over: 0 | 1 }>(); private notes: { k: number; den: number }[] = []; private fired = 0; private notesAt = 0; private last = '';
  constructor(readonly f: Hall) {
    const { box, card, dialog } = this; box.id = 'wed'; box.hidden = true; box.setAttribute('role', 'status'); this.shut.setAttribute('aria-label', 'Скриј'); box.append(make('div', 'line', this.arrow, this.ring, make('div', 'words', this.line, this.small), this.shut), make('div', 'row', this.go, this.skip)); card.id = 'wed-ask'; card.hidden = true; f.hud.append(box, card);
    dialog.id = 'wedding'; dialog.setAttribute('aria-label', 'Свадба'); document.body.append(dialog); dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  }
  private say(m: Bare<WeddingAsk>) { this.f.here(); this.f.send({ t: 'wed', ...m } as ClientMsg); }
  private get clock() { return Date.now() + this.off; }
  /** 0 or 1: one of the two whose wedding it is, or -1. */
  private get i() { return this.live ? this.live.ids.indexOf(this.f.id()) : -1; }
  /** The circle in front of Prolet is open. */ get dancing() { return this.live?.k === 'oro'; }
  /** This car drives along, horns and all. */ honks(car: number | null) { return car !== null && !!this.live && (this.live.k === 'gather' || this.live.k === 'drive') && this.live.line.includes(car); }
  /** For the X on phones: out of the wedding without a word. */ get on() { return !this.box.hidden && this.i < 0 && (this.f.me.car === null && atParty(this.f.me.x, this.f.me.y)); }
  hide() { this.hidden = true; this.looked = 0; }
  reset() { this.live = this.mine = this.asked = null; this.next = undefined; this.box.hidden = this.card.hidden = true; if (this.dialog.open) this.dialog.close(); this.played = 0; this.notes = []; }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'wed') return false; const e = m as { t: 'wed' } & WeddingTold, { f } = this, now = performance.now(), name = (id: string) => f.others.get(id)?.name ?? '';
    if ('live' in e) {
      this.off = e.now - Date.now(); if (Math.abs(this.off) < 250) this.off = 0; const was = this.live, first = !was && !!e.live; this.live = e.live; this.next = e.next; if (!e.live) { this.notes = []; this.hidden = false; this.last = ''; } if (first) this.hidden = false;
      if (e.live && e.live.k !== was?.k) this.phase(e.live, was); if (e.live?.toss && e.live.toss.n !== was?.toss?.n) { this.tapped = 0; this.judged = ''; const by = e.live.ids[e.live.toss.by]; if (by) this.hands.set(by, { at: now, over: 1 }); this.rolled = 0; } this.looked = 0; return true;
    }
    if ('mine' in e) { const was = this.mine; this.mine = e.mine; if (e.mine && !was && e.mine.since === undefined && this.wants) this.open(); this.wants = false; if (this.dialog.open) this.draw(); return true; }
    if ('ask' in e) { this.asked = e.ask && { from: e.ask.from, name: e.ask.name, until: now + e.ask.for }; this.drawAsk(); if (e.ask) { f.info(`${e.ask.name} клекна пред тебе со прстен!`); f.sound('jingle', jingle, f.me.x, f.me.y, 0.3); } return true; }
    if ('yes' in e) { const [a, b] = e.yes, p = f.others.get(b); if (e.yes.includes(f.id())) { this.wants = true; if (this.mine) this.open(); } for (const id of e.yes) this.bubbles.set(id, { text: id === b ? 'ДА!' : 'Рече ДА!', until: now + 5000 }); this.street = now + 5000; if (p) { for (let i = 0; i < 4; i++) { f.burst({ kind: 'heart', x: p.x + (i - 1.5) * 0.3, y: p.y, h: 1.7, at: now + i * 260 }); f.burst({ kind: 'paper', x: p.x + (i % 2 ? 0.6 : -0.6), y: p.y, h: 1.5, at: now + i * 330 }); } f.sound('jingle', jingle, p.x, p.y, 0.5); } f.toast('Целата улица слушна: Рече ДА!'); f.info(`${name(a)} и ${name(b)} ќе се венчаваат`); return true; }
    if ('rice' in e) { const p = f.others.get(e.rice); this.hands.set(e.rice, { at: now, over: 0 }); for (let i = 0; i < 2; i++) f.burst({ kind: 'rice', x: ALTAR[0] + (i ? 0.5 : -0.5), y: ALTAR[1], h: 1.9, at: now + 350 + i * 90 }); if (p) f.sound('clap', clap, p.x, p.y, 0.08, 0.3); return true; }
    if ('note' in e) { const n = e.note; this.notes = [...this.notes, { k: n.k, den: n.den }].slice(-16); this.bubbles.set(`duvac${n.k}`, { text: `${n.name}: ${n.den} ден! ${SHOUTS[(n.den + this.notes.length) % SHOUTS.length]}`, until: now + 3500 }); this.hands.set(n.id, { at: now, over: 0 }); const b = BAND_[n.k]; f.burst({ kind: 'coin', x: b.x, y: b.y, h: 1.7, at: now + 200 }); f.sound('coins', coins, b.x, b.y, 0.3); return true; }
    if ('lucky' in e) {
      const l = e.lucky, p = l && f.others.get(l.id); if (l) { f.toast(l.id === f.id() ? 'Го фати букетот! Ти си на ред!' : `${l.name} го фати букетот!`); f.info(`${l.name} го фати свадбениот букет`); if (p) for (let i = 0; i < 3; i++) f.burst({ kind: i % 2 ? 'heart' : 'paper', x: p.x, y: p.y, h: 1.7, at: now + i * 250 }); f.sound('jingle', jingle, CATCHERS[0], CATCHERS[1], 0.4); }
      else if (e.again) f.toast('Букетот падна! Се фрла уште еднаш.'); else f.toast('Букетот го однесе Серџо! Кучето е на ред за женидба.'); return true;
    }
    if ('put' in e) { f.still(); f.put(e.put[0], e.put[1], e.put[2] as 0 | 1 | 2 | 3); return true; }
    if ('album' in e) { this.album = e.album; if (this.dialog.open) this.draw(); return true; }
    return true;
  }
  /** Something begins. */
  private phase(l: Live, was: Live | null) {
    const { f } = this, [a, b] = l.names, mine = this.i >= 0; this.at = 0; if (this.last === l.k) return; this.last = l.k; if (l.k === 'waits') { f.info(`Свадба: ${a} и ${b}, во ${hourOf(l.until)}`); if (!mine) f.toast(`${a} и ${b} се венчаваат! Сите сте поканети.`); return; }
    if (l.k === 'gather') { f.toast(mine ? 'Денот дојде! Колата со панделки ве чека.' : `Колоната на ${a} и ${b} се собира!`); f.sound('jingle', jingle, f.me.x, f.me.y, 0.25); this.hidden &&= !mine; } else if (l.k === 'drive' && was) f.toast('Тргнуваме! Свирете колку сакате.'); else if (l.k === 'rite') { if (mine) f.toast('Застанете еден до друг. Дали се земате?'); }
    else if (l.k === 'rice') { f.toast(`${a} и ${b} се во брак!`); const now = performance.now(); for (let i = 0; i < 6; i++) f.burst({ kind: i % 2 ? 'paper' : 'heart', x: ALTAR[0] + (i - 2.5) * 0.4, y: ALTAR[1], h: 1.8, at: now + i * 180 }); }
    else if (l.k === 'oro') f.toast('Свадбено оро! Фати се.'); else if (l.k === 'bouquet') f.toast('Кој ќе го фати букетот?'); else if (l.k === 'after') f.toast(mine ? 'Среќен живот! Сликата е во албумот.' : 'Да ни се живи и здрави!');
    if (this.dialog.open && l.k !== 'after') this.dialog.close();
  }

  /* ---------- the question ---------- */
  /** The choice in the wheel around somebody. */
  slice(q: Player): Slice {
    const m = this.mine, icon = wheelIcon('ring'), me = this.f.others.get(this.f.id()); if (m && m.since === undefined && m.with === q.name) return { icon, text: 'Нашата свадба', run: () => this.open() };
    return { icon, text: 'Запроси', note: `Клекни со прстен пред ${q.name}`, off: m ? (m.since === undefined ? `Веќе имаш договор со ${m.with}` : 'Веќе си во брак') : me ? cannotAsk({ ...me, x: this.f.me.x, y: this.f.me.y }, q) : null, run: () => { this.wants = true; this.say({ do: 'ask', to: q.id }); } };
  }
  private drawAsk() {
    const { card, asked } = this; card.hidden = !asked; if (!asked) return; const left = asked.until - performance.now(), bar = make('i'); bar.style.animationDuration = `${left}ms`; const face = this.f.others.get(asked.from);
    card.replaceChildren(make('div', 'who', ...(face ? [copy(person({ look: face.look, wear: face.wear }, 'idle', 0, 0))] : []), make('b', '', `${asked.name} клекна со прстен: „Ќе бидеме ли заедно?“`)), make('div', 'row', press('btn yes', 'Да!', () => this.answer(true)), press('btn', 'Не, пријатели сме', () => this.answer(false))), bar);
  }
  private answer(yes: boolean) { this.asked = null; this.card.hidden = true; if (yes) this.wants = true; this.say({ do: 'answer', yes }); }

  /* ---------- what one can do now ---------- */
  private near(p: [number, number], d: number) { const { me } = this.f; return me.car === null && Math.hypot(me.x - p[0], me.y - p[1]) <= d; }
  /** The one button. quick: E does it, too. */
  private act(): { text: string; run: () => void; quick?: boolean } | null {
    const l = this.live, { i } = this, { me } = this.f; if (!l) return null; const along = me.car !== null && l.line.includes(me.car), come = (text: string) => ({ text, run: () => this.say({ do: 'come', how: 'walk' }) });
    switch (l.k) {
      case 'waits': return i >= 0 || this.mine?.set ? { text: 'План', run: () => this.open() } : null;
      case 'gather': return i >= 0 ? (me.car !== null && me.car === l.line[0] ? { text: 'Тргнуваме!', run: () => this.say({ do: 'next' }) } : { text: 'Во колата', run: () => this.say({ do: 'come', how: 'drive' }) }) : along ? null : { text: 'Дојди на свадба', run: () => this.how() };
      case 'drive': return i >= 0 ? (along ? null : { text: 'Во колата', run: () => this.say({ do: 'come', how: 'drive' }) }) : along ? null : { text: 'Дојди на свадба', run: () => this.how() };
      case 'rite': return i >= 0 ? (!this.near(ALTAR, 7) ? come('Пред Пролет') : l.said[i] ? null : { text: 'Да!', quick: true, run: () => this.say({ do: 'yes' }) }) : atParty(me.x, me.y) && me.car === null ? null : come('Дојди пред Пролет');
      case 'rice': return i >= 0 ? null : this.near(ALTAR, RICE_FAR) ? { text: 'Фрли ориз', quick: true, run: () => { if (performance.now() - this.tapped < 700) return; this.tapped = performance.now(); this.say({ do: 'rice' }); } } : come('Дојди да фрлаш ориз');
      case 'oro': return i >= 0 ? null : this.near(STAGE, BAND_FAR) ? { text: 'Закачи пари', run: () => this.pays() } : come('Дојди на оро');
      case 'bouquet': {
        if (i >= 0) return l.toss || l.until - this.clock < 5500 ? null : { text: 'Фрли го букетот', quick: true, run: () => this.say({ do: 'throw' }) }; const there = this.near(CATCHERS, CATCH_FAR); if (!there) return come('Застани за букетот'); return l.toss && !this.judged ? { text: 'Фати!', quick: true, run: () => this.catch() } : null;
      }
      case 'after': return i >= 0 ? { text: 'Нашата слика', run: () => this.open() } : null;
    }
  }
  private how() {
    const { f } = this, { me } = f; if (me.car !== null && me.carSeat === 0) return this.say({ do: 'come', how: 'drive' }); f.still(); const go = (how: 'drive' | 'ride' | 'walk') => this.say({ do: 'come', how });
    f.ask('Свадба!', `${this.live!.names.join(' и ')} те чекаат. Како ќе дојдеш?`, [{ text: 'Ќе возам во колоната', note: 'Со твојата кола, или ќе добиеш една', run: () => go('drive') }, { text: 'Качи ме со некого', note: 'Патник кај други гости', run: () => go('ride') }, { text: 'Ќе чекам пред Пролет', run: () => go('walk') }]);
  }
  private pays() { const { f } = this, k = [0, 1, 2, 3].sort((a, b) => Math.hypot(BAND_[a].x - f.me.x, BAND_[a].y - f.me.y) - Math.hypot(BAND_[b].x - f.me.x, BAND_[b].y - f.me.y))[0]; f.ask('Закачи пари на музиката', `Имаш ${den(f.coins())} ден. ${Math.round(BAND * 100)}% се за дувачите, другото е дар за двајцата. Најмногу ${GUEST_MOST} ден од гостин.`, NOTES.map((n) => ({ text: `${n} ден`, stay: true, run: () => this.say({ do: 'note', den: n, k }) }))); }
  private catch() { const q = this.live?.toss; if (!q || this.judged) return; const off = Math.round(this.clock - q.at); if (off < -1200) return; this.judged = Math.abs(off) <= CATCH ? 'Рацете се на букетот…' : off < 0 ? 'Прерано!' : 'Предоцна!'; this.looked = 0; this.say({ do: 'catch', off }); }
  /** What E does. */
  use(): { label: string; tap: null; x: number; y: number; hint: boolean; run: () => void } | null { if (this.box.hidden || this.f.me.car !== null) return null; const a = this.act(); return a?.quick ? { label: a.text, tap: null, x: this.f.me.x, y: this.f.me.y - 1.4, hint: true, run: a.run } : null; }

  /* ---------- several times a second ---------- */
  update(now: number) {
    const l = this.live, { f } = this, t = this.clock; if (this.asked && now > this.asked.until) { this.asked = null; this.card.hidden = true; }
    if (l?.toss) { const left = l.toss.at - t; this.ring.style.setProperty('--ring', String(1 + Math.max(0, Math.min(1, left / 1500)) * 1.7)); this.ring.classList.toggle('now', Math.abs(left) < CATCH); }
    if (now - this.looked < 200) return; this.looked = now; const show = !!l && f.playing() && !this.hidden; if (this.box.hidden === show) this.box.hidden = !show; if (!l || !show) return;
    const { i } = this, a = this.act(), driving = f.me.car !== null && l.line.includes(f.me.car), left = Math.max(0, l.until - t); let text = NOW[l.k], small = `${l.k === 'after' ? l.names.join(' и ') : THEN[l.k]} · ${wait(left)}`, way: number | null = null;
    if (l.k === 'waits') { text = `Свадба за ${wait(left)}`; small = `${l.names.join(' и ')} ве канат сите`; }
    if (l.k === 'gather') small = `${l.names.join(' и ')} · тргнуваат за ${wait(left)}`;
    if (l.k === 'drive' && driving) { const r = routeOf(l.size), id = `${l.size}${f.me.car}`; if (this.atOf !== id) { this.atOf = id; this.at = 0; } this.at = alongRoute(r, f.me.x, f.me.y, this.at, this.at ? 90 : 400); const m = r.length - this.at, g = this.lights?.next; text = m > 25 ? `До Пролет ${Math.round(m / 10) * 10}\u00a0м` : 'Стигнавме!'; small = f.me.carSeat === 0 ? `следи ги светлата · ${wait(left)}` : `уживај и мавтај · ${wait(left)}`; if (g && f.me.carSeat === 0) way = f.way(g.x, g.y); }
    if (l.k === 'rite') { const n = Number(l.said[0]) + Number(l.said[1]); if (i >= 0 && l.said[i]) small = 'се чека уште едно „Да“'; else if (n) small = `едно „Да“ веќе падна · ${wait(left)}`; }
    if (l.k === 'oro') small = `${l.sum ? `на музиката: ${den(l.sum)} ден` : 'закачи пари на музиката'} · ${wait(left)}`;
    if (l.k === 'bouquet') { const there = i < 0 && this.near(CATCHERS, CATCH_FAR); if (l.toss) { text = this.judged || (there ? 'Лета! Фати кога ќе се затвори прстенот' : 'Букетот лета!'); small = ''; } else small = i >= 0 ? 'застани со грб и фрли го' : there ? 'уште малку, гледај горе' : `застани зад нив · ${wait(left)}`; }
    this.arrow.hidden = way === null; if (way !== null) this.arrow.style.transform = `rotate(${Math.round((way * 180) / Math.PI / 4) * 4}deg)`; this.ring.hidden = !(l.toss && i < 0 && this.near(CATCHERS, CATCH_FAR));
    const skips = i >= 0 && !(l.k === 'gather' && a?.text === 'Тргнуваме!') && (['gather', 'drive', 'rice', 'oro', 'after'].includes(l.k)) && t - l.from > 3100, key = [text, small, a?.text, skips].join('|'); if (key === this.shown) return; this.shown = key;
    this.line.textContent = text; this.small.textContent = small; this.small.hidden = !small; this.go.hidden = !a; if (a) this.go.textContent = a.text; this.go.classList.toggle('big', !!a?.quick); this.skip.hidden = !skips; this.shut.hidden = i >= 0 || (f.touch && this.on);
  }
  /** The gates in the 3D picture and on the map, for whoever drives along. */
  get lights(): Lights | null {
    const l = this.live, { me } = this.f; if (l?.k !== 'drive' || me.car === null || me.carSeat !== 0 || !l.line.includes(me.car)) return null; const r = routeOf(l.size), g = gatesOf(l.size), i = g.findIndex((k) => k > this.at + 6), at = (n: number) => { const k = g[n]; if (k === undefined) return undefined; const a = r[Math.max(0, k - 2)], b = r[Math.min(r.length - 1, k + 2)]; return { x: r[k][0], y: r[k][1], a: Math.atan2(b[0] - a[0], -(b[1] - a[1])), last: n === g.length - 1 }; };
    return { next: at(i < 0 ? g.length - 1 : i), then: i < 0 ? undefined : at(i + 1), hides: [] };
  }

  /* ---------- every picture ---------- */
  dress(actors: Actor[], now: number, flat: boolean) {
    const l = this.live, { f } = this, { me } = f; for (const [id, b] of this.bubbles) if (now > b.until) this.bubbles.delete(id);
    if (this.street > now) for (const a of actors) if (a.npc && !a.bubble && Math.hypot(a.x - me.x, a.y - me.y) < 25) a.bubble = 'Рече ДА!';
    for (const a of actors) { const b = this.bubbles.get(a.id), h = this.hands.get(a.id); if (b) a.bubble = b.text; if (h) { const t = now - h.at; if (t > HANDS_UP) this.hands.delete(a.id); else if (!a.seat && !a.act) { a.act = { k: 'toss', t: t / 1000, side: 0, v: [h.over, 0] }; if (!flat) a.raise = a.act; } } }
    if (!l || l.k === 'waits') { this.played = 0; return; } const far = Math.hypot(STAGE[0] - me.x, STAGE[1] - me.y), plays = l.k === 'oro' || l.k === 'rice' || l.k === 'after';
    if (far < 95) for (const [k, r] of BAND_.entries()) { const a = stands(r, now, this.bubbles.get(r.id)?.text); a.outfit = { ...a.outfit, wear: WEAR_TIE }; a.npc = true; if (plays) { a.act = { k: k === 3 ? 'drum' : 'play', t: Date.now() / 1000, side: 0, v: [PLAYS[k], 0] }; if (!flat) a.raise = a.act; } else if (!flat) a.raise = { k: 'play', t: 0, side: 0, v: [1, 0] }; actors.push(a); }
    if (l.toss) { const left = l.toss.at - this.clock; if (this.rolled !== l.toss.n && left > 0) { this.rolled = l.toss.n; f.sound('roll', roll, STAGE[0], STAGE[1], 0.5 * Math.max(0, 1 - far / HEARD), Math.max(0, left / 1000 - 2.4)); } }
    if (l.k === 'after' && l.size === 1) this.fires(l, now, flat); this.music(l, far, plays); if (plays && far < HEARD && now - this.notesAt > 1300) { this.notesAt = now; f.burst({ kind: 'tune', x: STAGE[0], y: STAGE[1], h: 2, at: now }); }
  }
  private music(l: Live, far: number, plays: boolean) {
    const now = this.clock, loud = plays ? Math.max(0, 1 - far / HEARD) ** 1.5 : 0; if (loud < 0.02) { this.played = 0; return; } if (!this.played || this.played < now - 500 || this.played > now + 3000) this.played = now; if (this.played > now + 250) return;
    const { me } = this.f, k = Math.min(1, 1.5 / Math.max(0.01, far)), x = me.x + (STAGE[0] - me.x) * k, y = me.y + (STAGE[1] - me.y) * k, crowd = [...this.f.others.values()].filter((p) => p.oro).length;
    for (const n of brass(this.played, now + 500, l.k === 'oro' ? 'oro' : 'cocek', l.hot, crowd)) this.f.sound(`oro ${n.name}`, n.make, x, y, loud * n.loud, (n.at - now) / 1000); this.played = now + 500;
  }
  /** Rockets behind Prolet, the same on every screen. */
  private fires(l: Live, now: number, flat: boolean) {
    const t = this.clock, n = Math.floor((t - l.from) / 900); if (n < 0 || n > 26 || n <= this.fired - Math.floor(l.from / 900)) return; this.fired = n + Math.floor(l.from / 900); const d = (k: number) => { const s = Math.sin(n * 91.7 + k * 47.3) * 24634.63; return s - Math.floor(s); }, x = STAGE[0] + d(1) * 14 - 7, y = STAGE[1] - 10 - d(2) * 8;
    this.f.burst({ kind: 'rocket', x, y, tx: x + d(3) * 8 - 4, ty: y + d(4) * 6 - 3, high: flat ? 6 : 16 + d(5) * 10, wide: flat ? 0.6 : 1.3, gold: d(6) > 0.7, at: now, seed: Math.floor(d(7) * 9973) }); this.f.sound('thump', thump, this.f.me.x + 1, this.f.me.y, 0.4, 1.2);
  }
  /** What the 3D picture shows of it. */
  decor(): Decor | null {
    const l = this.live, { f } = this; if (!l || l.k === 'waits') return null; const cars = l.line.flatMap((id, i) => { const c = f.car(id); return c ? [{ x: c.x, y: c.y, a: c.a, first: !i }] : []; }), t = l.toss && 1 - (l.toss.at - this.clock) / FLIES; const party = Math.hypot(ALTAR[0] - f.me.x, ALTAR[1] - f.me.y) < 95;
    return { party, band: party ? BAND_.map((r) => ({ x: r.x, y: r.y, angle: [0, -Math.PI / 2, Math.PI / 2, Math.PI][r.dir] })) : [], notes: this.notes, cars, ...(l.toss && t !== undefined && { toss: this.flight(Math.max(0, Math.min(1, t))) }) };
  }
  private flight(k: number) { return { x: ALTAR[0] + (CATCHERS[0] - ALTAR[0]) * k, y: ALTAR[1] + (CATCHERS[1] - ALTAR[1]) * k, h: 1.9 + 4.6 * 4 * k * (1 - k) * 0.7, k }; }
  /** The same on the map. spot: where something h metres over a place is; k: pixels in a metre. */
  paint(c: CanvasRenderingContext2D, spot: (x: number, h: number, y: number) => [number, number], k: number) {
    const d = this.decor(); if (!d) return; c.save(); c.lineJoin = c.lineCap = 'round';
    const bloom = (x: number, y: number, r: number, col: string) => { c.fillStyle = '#3a2430'; c.beginPath(); c.arc(x, y, r * 1.25, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    if (d.party) for (let i = 0; i <= 26; i++) { const t = i / 26, a = Math.PI * t, [x, y] = spot(ALTAR[0] - Math.cos(a) * 1.25, 0.2 + Math.sin(a) * 2.6, ALTAR[1] - 0.75); bloom(x, y, k * 0.11, ['#ffffff', '#ffb3cd', '#ff6f9c', '#7fb870', '#fff0b0'][i % 5]); }
    d.band.forEach((b, i) => { const [x, y] = spot(b.x + Math.sin(b.angle) * 0.3, i === 3 ? 0.75 : 1.15, b.y), q = Math.sin(b.angle), s = k * 0.055; c.lineWidth = s * 1.6; c.strokeStyle = '#3a2a10'; if (i === 3) { if (b.angle === Math.PI) return; } c.fillStyle = i === 3 ? '#a3342c' : '#e2b34a'; if (i === 2) { c.beginPath(); c.ellipse(x, y, s * 3, s * 4.4, 0, 0, 7); c.stroke(); c.lineWidth = s; c.strokeStyle = '#e2b34a'; c.stroke(); return; } if (Math.abs(q) < 0.3 && b.angle === 0) { c.beginPath(); c.arc(x, y, s * 2, 0, 7); c.fill(); c.stroke(); return; } if (b.angle !== Math.PI) { c.beginPath(); c.moveTo(x - q * s * 2, y); c.lineTo(x + q * s * 5, y - s * 1.8); c.lineTo(x + q * s * 5, y + s * 1.8); c.closePath(); c.stroke(); c.fill(); } });
    for (const n of d.notes) { const b = d.band[n.k]; if (!b) continue; const i = d.notes.indexOf(n), [x, y] = spot(b.x + ((i % 3) - 1) * 0.16, 0.9 + (i % 4) * 0.2, b.y); c.fillStyle = '#c0504a'; c.fillRect(x - k * 0.08, y, k * 0.16, k * 0.08); }
    for (const q of d.cars) { const [x, y] = spot(q.x, 0.9, q.y), fx = Math.sin(q.a), fy = -Math.cos(q.a); if (q.first) { c.strokeStyle = '#fff'; c.lineWidth = k * 0.08; for (const s of [-0.7, 0.7]) { c.beginPath(); c.moveTo(x + (fx * 0.5 - fy * s) * k, y + (fy * 0.5 + fx * s) * k * 0.9); c.lineTo(x + fx * 1.9 * k, y + fy * 1.9 * k * 0.9); c.stroke(); } for (let i = 0; i < 5; i++) bloom(x + (fx * 1.1 + Math.cos(i * 1.26) * 0.18) * k, y + (fy * 1.1 + Math.sin(i * 1.26) * 0.18) * k * 0.9, k * 0.11, i % 2 ? '#ffffff' : '#ff8fb6'); } else { const px = x - (fx * 0.9 + fy * 0.7) * k, py = y - (fy * 0.9 - fx * 0.7) * k * 0.9; c.fillStyle = '#e8e2d4'; c.fillRect(px, py - k * 0.95, Math.max(1, k * 0.05), k * 0.95); c.fillStyle = '#d2202c'; c.fillRect(px + k * 0.05, py - k * 0.95, k * 0.65, k * 0.4); c.fillStyle = '#ffd83a'; c.beginPath(); c.arc(px + k * 0.37, py - k * 0.75, k * 0.12, 0, 7); c.fill(); } }
    if (d.toss) { const [x, y] = spot(d.toss.x, d.toss.h, d.toss.y), [gx, gy] = spot(d.toss.x, 0, d.toss.y); c.fillStyle = 'rgba(18,14,34,.35)'; c.beginPath(); c.ellipse(gx, gy, k * 0.25, k * 0.12, 0, 0, 7); c.fill(); for (let i = 0; i < 6; i++) bloom(x + Math.cos(i * 1.05 + d.toss.k * 9) * k * 0.14, y + Math.sin(i * 1.05 + d.toss.k * 9) * k * 0.14, k * 0.11, ['#ffffff', '#ff8fb6', '#ff6f9c'][i % 3]); }
    c.restore();
  }

  /* ---------- the plan and the album ---------- */
  row(): Row { const m = this.mine, l = this.live, n = this.next; return { icon: 'spark', name: 'Свадба', about: l ? `${l.names.join(' и ')}: ${NOW[l.k]}` : m?.set ? `Со ${m.with} во ${hourOf(m.set.at)}` : m?.since !== undefined ? `Во брак со ${m.with}` : m ? `Договор со ${m.with}` : n ? `${n.names.join(' и ')} во ${hourOf(n.at)}` : 'Двајца, колона, дувачи и оро', tag: l ? 'сега' : undefined, run: () => this.open() }; }
  open() { this.f.still(); if (this.mine?.since !== undefined) { this.album = null; this.say({ do: 'album' }); } this.draw(); if (!this.dialog.open) this.dialog.showModal(); }
  private dress_(i: number, as: number) { this.say({ do: 'dress', as }); this.wear = as; void i; this.draw(); }
  private wear: number | null = null;
  private draw() {
    const m = this.mine, d = this.dialog, body = make('div', 'body'), foot = make('footer', 'row'), head = make('header', '', make('h2', '', m?.since !== undefined ? 'Нашата свадба' : 'Свадба')); d.replaceChildren(head, body, foot); const close = press('btn', 'Затвори', () => d.close());
    if (!m) {
      const l = this.live, n = this.next; if (l) body.append(make('p', 'tip', `${l.names.join(' и ')}: ${NOW[l.k]}`)); else if (n) body.append(make('p', 'tip', `Денес: ${n.names.join(' и ')} во ${hourOf(n.at)}. Сите сте поканети!`));
      body.append(make('p', '', this.f.touch ? 'Допри некого, избери „Заедно“ и „Запроси“. Прстенот е бесплатен.' : 'Застани до некого, притисни G, избери „Заедно“ и „Запроси“. Прстенот е бесплатен.'), ...SIZES.map((s) => make('div', 'size', make('b', '', `${s.name}: ${den(s.den)} ден`), make('small', '', s.about))), make('p', '', 'Плаќате заедно. Ако се откаже пред двете „Да“, парите се враќаат.')); foot.append(close); return;
    }
    if (m.since !== undefined) return this.pages(body, foot, m, close);
    if (m.set) { body.append(make('p', 'tip', `${SIZES[m.set.size].name} со ${m.with} во ${hourOf(m.set.at)}`), make('p', '', `Твојот дел е платен: ${den(m.set.part)} ден. Градот е поканет. Кога ќе дојде времето, колата со панделки ве чека.`), this.clothes(m)); foot.append(press('btn go', 'Добро', () => d.close()), this.sure('Откажи ја свадбата', 'Сигурно? Парите се враќаат', () => { this.say({ do: 'off' }); })); return; }
    const p = m.plan; if (p) {
      const by = p.by === m.i; body.append(make('p', 'tip', `${by ? 'Твој предлог' : `${m.with} предлага`}: ${SIZES[p.size].name.toLowerCase()} ${p.when === 0 ? 'сега' : p.when === 10 ? 'за 10 минути' : `во ${hourOf(p.at)}`}`), make('p', '', `Цена ${den(SIZES[p.size].den)} ден. Ти плаќаш ${den(p.parts[m.i])}, ${m.with} плаќа ${den(p.parts[1 - m.i])}.`)); if (by) body.append(make('p', '', `Се чека ${m.with} да потврди.`)); else body.append(press('btn go', p.parts[m.i] ? `Се согласувам, плаќам ${den(p.parts[m.i])} ден` : 'Се согласувам', () => { this.say({ do: 'agree', n: p.n }); d.close(); }));
      body.append(make('h3', '', 'Или поинаку')); if (this.drew !== p.n) { this.drew = p.n; this.size = p.size; this.when = p.when; }
    } else body.append(make('p', '', `Ти и ${m.with} сте договорени! Изберете каква свадба сакате.`));
    const pick = (on: boolean, b: HTMLButtonElement) => { b.setAttribute('aria-pressed', String(on)); return b; }, time = make('input'); time.type = 'time'; time.setAttribute('aria-label', 'Време денес'); time.value = this.when > 10 ? `${String(Math.floor(this.when / 60)).padStart(2, '0')}:${String(this.when % 60).padStart(2, '0')}` : ''; time.addEventListener('change', () => { const [h, q] = time.value.split(':').map(Number); if (Number.isFinite(h) && h > 0) { this.when = h * 60 + q; this.draw(); } });
    body.append(make('div', 'sizes', ...SIZES.map((s, i) => { const b = pick(this.size === i, press('btn size', '', () => { this.size = i as Size; this.draw(); })); b.append(make('b', '', `${s.name}: ${den(s.den)} ден`), make('small', '', s.about)); return b; })), make('div', 'row', pick(this.when === 0, press('btn', 'Сега', () => { this.when = 0; this.draw(); })), pick(this.when === 10, press('btn', 'За 10 минути', () => { this.when = 10; this.draw(); })), make('label', '', 'Денес во ', time)), this.clothes(m));
    foot.append(press('btn go', p ? 'Предложи го ова' : 'Предложи', () => { this.say({ do: 'plan', size: this.size, when: this.when }); }), this.sure('Прекини договор', 'Сигурно?', () => { this.say({ do: 'off' }); d.close(); }), close);
  }
  private drew = 0;
  /** What I wear on that day. */
  private clothes(m: Mine) { const me = this.f.others.get(this.f.id()), as = this.wear ?? ((me?.look[7] ?? 0) > 0 ? 1 : 2); return make('div', 'row clothes', make('span', '', 'На мене:'), ...['Ништо', 'Превез', 'Пеперутка', 'И двете'].map((s, i) => { const b = press('btn', s, () => this.dress_(m.i, i)); b.setAttribute('aria-pressed', String(as === i)); return b; })); }
  /** A button that asks once more. */
  private sure(text: string, again: string, run: () => void) { let armed = false; const b = press('btn no', text, () => { if (armed) { run(); return; } armed = true; b.textContent = again; setTimeout(() => { armed = false; b.textContent = text; }, 4000); }); return b; }
  private pages(body: HTMLElement, foot: HTMLElement, m: Mine, close: HTMLElement) {
    const a = this.album, cv = make('canvas'); cv.width = 400; cv.height = 230; body.append(cv); if (a) whenArt(() => picture(cv, a)); else picture(cv, null);
    if (a) { body.append(make('p', 'tip', `${a.two[0].name} и ${a.two[1].name}, ${date(a.at)}`), make('p', '', [a.came ? `Гости: ${a.came}${a.guests.length ? ` (${a.guests.slice(0, 6).map((g) => g.name).join(', ')}${a.came > 6 ? '…' : ''})` : ''}.` : 'Само вие двајца, и дувачите.', a.sum ? ` На музиката: ${den(a.sum)} ден.` : '', a.lucky ? ` Букетот го фати ${a.lucky}.` : ''].join(''))); }
    body.append(make('p', '', `Еднаш на ден, кога ќе се сретнете во градот, двајцата добивате по ${DAILY.den} ден и ${DAILY.xp} искуство.`)); foot.append(close, this.sure('Развод', `Да останете само пријатели со ${m.with}?`, () => { this.say({ do: 'part' }); this.dialog.close(); }));
  }
}
const f_info = (w: Wedding) => { w.f.info('Свадбата ја наоѓаш и во „Што да правам“'); };
const copy = (im: CanvasImageSource & { width: number; height: number }) => { const c = make('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d')!.drawImage(im, 0, 0); return c; };
/** The wedding photo, painted from who was there and what they wore. */
function picture(cv: HTMLCanvasElement, a: Album | null) {
  const c = cv.getContext('2d')!, W = cv.width, H = cv.height, sky = c.createLinearGradient(0, 0, 0, H); c.imageSmoothingEnabled = false; sky.addColorStop(0, '#3a3568'); sky.addColorStop(0.55, '#d9826a'); sky.addColorStop(0.8, '#f2c27a'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = '#4a3326'; c.fillRect(60, 40, W - 120, 120); c.fillStyle = '#5d4130'; for (let x = 60; x < W - 60; x += 14) c.fillRect(x, 40, 1, 120); c.fillStyle = '#2f2018'; c.beginPath(); c.moveTo(44, 46); c.lineTo(W / 2, 6); c.lineTo(W - 44, 46); c.closePath(); c.fill(); c.fillStyle = '#ffd98a'; for (const x of [82, 128, W - 158, W - 112]) { c.fillRect(x, 78, 30, 38); c.fillStyle = '#4a3326'; c.fillRect(x + 14, 78, 2, 38); c.fillRect(x, 96, 30, 2); c.fillStyle = '#ffd98a'; } const s = sign(); c.drawImage(s, Math.round(W / 2 - s.width / 2), 30);
  c.fillStyle = '#6f8f55'; c.fillRect(0, 158, W, H - 158); c.fillStyle = '#7fa062'; for (let i = 0; i < 90; i++) c.fillRect((i * 67) % W, 160 + ((i * 41) % (H - 162)), 3, 1); c.fillStyle = '#9c2134'; c.beginPath(); c.moveTo(W / 2 - 26, 160); c.lineTo(W / 2 + 26, 160); c.lineTo(W / 2 + 50, H); c.lineTo(W / 2 - 50, H); c.fill();
  for (let i = 0; i <= 40; i++) { const t = (Math.PI * i) / 40; c.fillStyle = ['#ffffff', '#ffb3cd', '#ff6f9c', '#7fb870', '#fff0b0'][i % 5]; c.beginPath(); c.arc(W / 2 - Math.cos(t) * 62, 196 - Math.sin(t) * 130, 6 + (i % 3), 0, 7); c.fill(); } if (!a) return;
  const one = (f: Face, x: number, foot: number, k: number, heading: number) => { const im = person({ look: f.look, wear: f.wear }, 'idle', heading, 0); c.drawImage(im, Math.round(x - (im.width * k) / 2), Math.round(foot - im.height * k + 8 * k), im.width * k, im.height * k); };
  a.guests.forEach((g, i) => { const side = i % 2 ? 1 : -1, n = Math.floor(i / 2); one(g, W / 2 + side * (92 + n * 26), 196 + (n % 2) * 12, 1.25, side > 0 ? 7 : 1); }); one(a.two[0], W / 2 - 26, 222, 2, 0); one(a.two[1], W / 2 + 26, 222, 2, 0);
  for (let i = 0; i < 60; i++) { c.fillStyle = ['#ff5f52', '#ffe57a', '#6ff08a', '#7fd1ff', '#f9a8d0', '#fff'][i % 6]; c.fillRect((i * 97) % W, (i * 53) % 190, 3, 3); } void WEAR_VEIL; c.strokeStyle = '#fdf8ea'; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
}
