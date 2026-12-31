/** People and people: whom I clicked on, the wheel around them, questions and answers, and how everybody looks while they do something together. */
import { ITEMS, type ItemId } from '../shared/bag.js';
import { DRINKS, TO_GO } from '../shared/drinks.js';
import { isPig } from '../shared/look.js';
import { atBar, atStation, blocked, type World } from '../shared/world.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import { AMOUNTS, beats, cannot, GIVABLE, HANDS, HELLO, NICE, reachOf, SHOWN, STRAY, TOUCH, type Act, type Asked, type Shown } from '../shared/together.js';
import type { Burst } from './bursts.js';
import type { Canvas } from './canvas.js';
import * as fx from './effects.js';
import { handIcon, itemIcon } from './items.js';
import { findPath } from './motion.js';
import { Football } from './football.js';
import { Gym } from './gym.js';
import { Koleda } from './koleda.js';
import { endOf, Leave } from './leave.js';
import { NewYear } from './newyear.js';
import { Oro } from './oro.js';
import { Tabla } from './tabla.js';
import type { Actor } from './render.js';
import { portrait, thing } from './sprites.js';
import { OTHER, Wheel, type Slice } from './wheel.js';
import { wheelIcon } from './wheel-icons.js';
import type { Wedding } from './wedding.js';

type Other = Player & { bubble?: string; bubbleUntil: number; body?: { x: number; y: number } };
/** What this needs from the page. */
export interface Page {
  world: World; touch: boolean; me: Pick<Player, 'x' | 'y' | 'dir' | 'table' | 'drink' | 'hand'> & { car: number | null; moving: boolean }; id(): string; others: Map<string, Other>;
  /** where something h metres over a spot is on the page, in CSS pixels */ spot(x: number, h: number, y: number): [number, number] | null;
  send(m: ClientMsg): void; /** my position, exactly, before the server checks it */ here(): void; /** puts me somewhere else at once */ stand(x: number, y: number, d: 0 | 1 | 2 | 3): void; /** stop walking and close what is open */ still(): void;
  toast(text: string): void; info(text: string): void; coins(): number; has(id: ItemId): number;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void;
  dancing(): boolean; wedding: Wedding; five(id: string): void; /** see safety.ts */ safety: { has(id: string): boolean; block(id: string, on: boolean): void; report(id: string): void }; muted(id: string): boolean; mute(id: string): void; /** choices only this one has: the waiter, somebody who asks for money */ special(id: string): Slice[]; /** a car, or anything else that comes and goes */ avoid(x: number, y: number): boolean;
}
interface Doing { k: Shown; at: number; with?: string; side: 0 | 1; v?: [number, number]; said?: boolean; notes?: number }
interface Question { n: number; from: string; what: Asked; text: string; until: number }

/** Is it in front of somebody who looks this way (radians, 0 is south, a quarter is east)? */
export const ahead = (angle: number, dx: number, dy: number) => { const d = Math.hypot(dx, dy); return d < 0.01 || (dx * Math.sin(angle) + dy * Math.cos(angle)) / d > 0.6; };
const REACH = 2, NEAR = 4.5, PICK = 13;
/** How far apart two stand, in metres, so that their hands meet. */
const GAP: Partial<Record<Shown, number>> = { shake: 0.92, hug: 0.42, dance: 0.92, toast: 0.92, rps: 1.05, give: 0.94 };
const BACK = ['Здраво!', 'Еј, каде си!', 'О, здраво!', 'Добар ден!'], THANKS = ['Фала ти!', 'Ме засрами…', 'И ти, бе!', 'Леле, фала!'];
const NEWS = ['Кафето денес е одлично.', 'Серџо пак бара колбаси.', 'Оризот е добар годинава.', 'Во паркот е убаво денес.', 'Ќе има музика вечерва.', 'Ништо ново, сè по старо.'];
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, some = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];
const clink = (rate: number) => { const out = new Float32Array(Math.floor(rate * 0.7)); for (let i = 0; i < out.length; i++) { const t = i / rate; out[i] = 0.3 * (Math.sin(t * 2 * Math.PI * 2489) * Math.exp(-t * 9) + 0.6 * Math.sin(t * 2 * Math.PI * 3729) * Math.exp(-t * 13) + 0.3 * Math.sin(t * 2 * Math.PI * 5274) * Math.exp(-t * 20)); } return out; };

export class Friends {
  readonly wheel: Wheel; private leave: Leave; private oro: Oro; private gym: Gym; private newyear: NewYear; private tabla: Tabla; readonly football: Football; readonly koleda: Koleda;
  private actors: Actor[] = []; private doing = new Map<string, Doing>(); private said = new Map<string, { text: string; until: number }>();
  private asked: Question[] = []; private card = document.createElement('section'); private button = document.createElement('button');
  /** I walk over to somebody, and then do this */ private errand: { id: string; near: number; until: number; run: () => void } | null = null;
  /** who leads, when I walk along with somebody; and who walks along with me */ private lead: string | null = null; private along = new Set<string>();
  private way: { x: number; y: number }[] = []; private wayAt = 0; private looked = 0;
  constructor(hud: HTMLElement, private p: Page) {
    this.wheel = new Wheel(hud, p.touch); this.oro = new Oro(hud, p); this.gym = new Gym(hud, p); this.newyear = new NewYear(hud, p); this.tabla = new Tabla(hud, p); this.football = new Football(hud, p); this.koleda = new Koleda(hud, p); this.leave = new Leave(p.touch);
    this.card.id = 'offer'; this.card.className = 'panel'; this.card.hidden = true; this.card.setAttribute('role', 'alertdialog'); hud.append(this.card);
    const b = this.button; b.id = 's-people'; b.className = 'slot'; b.hidden = true; b.setAttribute('aria-label', 'Направи нешто со некого'); b.append(Object.assign(document.createElement('kbd'), { textContent: 'G' }), Object.assign(document.createElement('canvas'), { width: 16, height: 16 }));
    b.querySelector('canvas')!.getContext('2d')!.drawImage(wheelIcon('people'), 0, 0); b.addEventListener('click', () => { b.blur(); this.key(); }); document.querySelector('#s-five')?.after(b);
  }

  /* ---------- who ---------- */
  private actor(id: string) { return this.actors.find((a) => a.id === id); }
  private far(a: { x: number; y: number }) { return Math.hypot(a.x - this.p.me.x, a.y - this.p.me.y); }
  /** Whoever is drawn at this point of the page. */
  at(px: number, py: number, finger = false): Actor | null {
    let best: Actor | null = null, least = Infinity;
    for (const a of this.actors) {
      const d = this.far(a); if (a.id === this.p.id() || a.asleep || d > PICK) continue;
      const top = this.p.spot(a.x, a.seat ? 1.35 : 1.75, a.y), foot = this.p.spot(a.x, a.seat ? 0.55 : 0.1, a.y); if (!top || !foot) continue;
      const dx = foot[0] - top[0], dy = foot[1] - top[1], l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((px - top[0]) * dx + (py - top[1]) * dy) / l)) : 0, off = Math.hypot(px - top[0] - dx * k, py - top[1] - dy * k), wide = Math.max(finger ? 24 : 12, Math.sqrt(l) * 0.2);
      if (off < wide && off / wide + d * 0.1 < least) { best = a; least = off / wide + d * 0.1; }
    }
    return best;
  }
  private nearest() { let best: Actor | null = null, least = NEAR; for (const a of this.actors) { const d = this.far(a) - (this.p.others.has(a.id) ? 1.5 : 0); if (a.id !== this.p.id() && !a.asleep && d < least) { best = a; least = d; } } return best; }
  /** Who E is about: whoever stands in front of me within arm's reach. With nobody there and `alone`, anybody close, seated ones too. */
  before(alone: boolean): Actor | null {
    const mine = this.actor(this.p.id()), a = mine?.angle ?? (mine?.heading ?? 0) * Math.PI / 4, { me } = this.p; let best: Actor | null = null, least = alone ? 2.6 : REACH;
    for (const o of this.actors) { const d = this.far(o); if (o.id !== this.p.id() && d < least && (alone || (!o.seat && ahead(a, o.x - me.x, o.y - me.y)))) { best = o; least = d; } }
    return best;
  }
  /** The people in my own car are not drawn. */
  private mate() { const { me } = this.p; return me.car === null ? undefined : [...this.p.others.values()].find((q) => q.id !== this.p.id() && q.car === me.car); }
  /** G, or the button. */
  key() { if (this.wheel.open) return this.wheel.close(); const m = this.mate(), a = m ? null : this.nearest(); if (m) this.open(m.id); else if (a) this.open(a.id); else this.p.toast(this.p.touch ? 'Приближи се до некого, или допри го' : 'Приближи се до некого, или кликни на него'); }
  /** A click or a tap; true when it was somebody. */
  tap(px: number, py: number, finger = false) { const a = this.at(px, py, finger); if (a) this.open(a.id); return !!a; }

  /* ---------- the wheel ---------- */
  open(id: string) {
    const { p } = this, a = this.actor(id), q = p.others.get(id); if (!a && !q) return;
    p.still(); this.errand = null; const at = a && p.spot(a.x, a.seat ? 1 : 1.15, a.y), name = q?.name ?? a!.name;
    let face: Canvas | undefined; try { face = portrait(a?.outfit ?? { look: q!.look }); } catch { /* its picture is still on the way */ }
    this.wheel.show(name, face, q ? this.person(q) : this.regular(a!), at?.[0] ?? innerWidth / 2, at?.[1] ?? innerHeight / 2); this.around = id;
  }
  private around = '';
  /** Why not, or null. Whoever is on foot walks over by themselves. */
  private no(what: Act, q: Player, drink?: number) { const { me } = this.p; return cannot(what, me, q, { drink, far: false }) ?? ((me.table !== null || me.car !== null) && this.far(q) > reachOf(what) && !(me.car !== null && q.car === me.car) ? 'Предалеку е' : null); }
  private slice(icon: Slice['icon'], text: string, what: Act, q: Player, more: { note?: string; item?: ItemId; drink?: number; den?: number; off?: string | null } = {}): Slice {
    const { off, note, ...rest } = more; return { icon, text, note, off: off ?? this.no(what, q, more.drink), run: () => this.go(what, q.id, rest) };
  }
  private go(what: Act, id: string, more: { item?: ItemId; drink?: number; den?: number } = {}) { this.reach(id, Math.min(reachOf(what), 1.7), reachOf(what), () => { this.p.here(); this.p.send({ t: 'act', what, to: id, ...more }); }); }
  /** Does it at once, or walks there first. */
  private reach(id: string, near: number, enough: number, run: () => void) {
    const a = this.p.others.get(id) ?? this.actor(id), { me } = this.p; if (!a) return;
    if (me.table !== null || me.car !== null || this.far(a) <= (enough > TOUCH ? enough : 2.1)) return run();
    this.errand = { id, near, until: performance.now() + 9000, run }; this.way = []; this.wayAt = 0;
  }
  private person(q: Player): Slice[] {
    const { p } = this, { me } = p, name = q.name, w = wheelIcon;
    const things = GIVABLE.filter((id) => p.has(id) > 0), blocked = p.safety.has(q.id), walks = this.lead === q.id || this.along.has(q.id), coins = p.coins();
    const poor = (den: number) => (coins < den ? `Имаш ${coins} ден` : null), bar = me.table === null && (atBar(me.x, me.y, 1) || atStation(me.x, me.y, 1.5));
    return [
      { icon: w('wave'), text: 'Поздрави', sub: () => [
        this.slice(w('wave'), 'Мавни', 'wave', q), this.slice(w('say'), 'Убав збор', 'nice', q), this.slice(w('shake'), 'Ракувај се', 'shake', q),
        { icon: handIcon(), text: 'Дај пет', off: me.car !== null || q.car != null ? 'Не во кола' : me.table !== null && this.far(q) > 2.4 ? 'Предалеку е' : null, run: () => this.reach(q.id, 1.5, 2.2, () => p.five(q.id)) }, this.slice(w('heart'), 'Гушни', 'hug', q)] },
      { icon: w('dance'), text: 'Заедно', sub: () => [
        this.slice(w('dance'), 'Танцувај', 'dance', q), this.slice(w('toast'), 'Наздрави', 'toast', q), this.slice(w('scissors'), 'Камен, хартија', 'rps', q, { note: 'Камен, хартија, ножици' }),
        walks ? { icon: w('walk'), text: 'Оди сам', run: () => p.send({ t: 'part' }) } : this.slice(w('walk'), 'Оди со мене', 'walk', q, { note: `${name} оди со тебе додека некој не сврти` }),
        this.slice(w('chair'), 'На мојата маса', 'table', q), this.slice(w('car'), 'Во мојата кола', 'car', q), p.wedding.slice(q)] },
      { icon: w('coin'), text: 'Дај пари', off: this.no('money', q), sub: () => [...AMOUNTS.map((den) => this.slice(w('coin'), `${den} ден`, 'money', q, { den, off: poor(den), note: `Имаш ${coins} ден` })), { icon: w('dots'), text: OTHER, note: `Имаш ${coins} ден`, run: () => this.wheel.amount((den) => this.go('money', q.id, { den })) }] },
      { icon: w('gift'), text: 'Дај предмет', off: things.length ? this.no('thing', q) : 'Немаш што да дадеш. На пазарот има работи', sub: () => things.map((item) => this.slice(itemIcon(item), ITEMS[item].name, 'thing', q, { item, note: `${ITEMS[item].name}: имаш ${p.has(item)}` })) },
      { icon: w('drink'), text: 'Почасти пијалак', off: cannot('drink', bar ? { ...me, x: me.x, y: me.y } : me, q, { far: false }) ?? this.no('drink', q), sub: () => DRINKS.slice(0, me.table === null ? TO_GO : DRINKS.length).map((d, drink) => this.slice(thing(`menu${drink}`), d, 'drink', q, { drink, note: d })) },
      { icon: w('dots'), text: 'Повеќе', sub: () => [
        { icon: w('mute'), text: p.muted(q.id) ? 'Врати звук' : 'Исклучи звук', note: 'Само за тебе', run: () => p.mute(q.id) },
        { icon: w('stop'), text: blocked ? 'Одблокирај' : 'Блокирај', note: blocked ? `${name} пак може да ти пишува` : 'Без глас, пораки, повици и покани. Нема да дознае', run: () => p.safety.block(q.id, !blocked) },
        { icon: w('flag'), text: 'Пријави', note: 'Навреди, закани или нешто друго лошо', run: () => p.safety.report(q.id) }] },
    ];
  }
  /** Somebody who lives in every browser: the waiter, the regulars. */
  private regular(a: Actor): Slice[] {
    const w = wheelIcon, id = a.id, far = this.p.me.car !== null ? 'Прво излези од колата' : null, back = (lines: string[], k?: Shown) => setTimeout(() => { this.say(id, some(lines)); if (k) this.doing.set(id, { k, at: performance.now(), side: 0, with: this.p.id() }); }, 1100);
    return [
      ...this.p.special(id),
      { icon: w('wave'), text: 'Мавни', run: () => { this.p.send({ t: 'act', what: 'wave', to: id }); back(BACK, 'wave'); } },
      { icon: w('say'), text: 'Убав збор', run: () => { this.p.send({ t: 'act', what: 'nice', to: id }); back(THANKS, 'nice'); } },
      { icon: w('news'), text: 'Што има ново?', off: far, run: () => this.reach(id, 1.6, 3, () => back(NEWS)) },
      { icon: w('scissors'), text: 'Камен, хартија', note: 'Камен, хартија, ножици', off: far, run: () => this.reach(id, 1.5, 3, () => this.hands(a.name, (mine) => this.show({ t: 'act', what: 'rps', a: this.p.id(), b: id, v: [mine, Math.floor(Math.random() * 3)] }))) },
    ];
  }
  private hands(title: string, pick: (hand: number) => void) {
    const icons = ['rock', 'paper', 'scissors'] as const, a = this.actor(this.p.id()), at = a && this.p.spot(a.x, 1.2, a.y);
    this.wheel.show(title, undefined, icons.map((k, i) => ({ icon: wheelIcon(k), text: HANDS[i], run: () => pick(i) })), at?.[0] ?? innerWidth / 2, at?.[1] ?? innerHeight / 2); this.around = '';
  }
  private say(id: string, text: string, ms = 2600) { const q = this.p.others.get(id), until = performance.now() + ms; if (q) { q.bubble = text; q.bubbleUntil = until; } else this.said.set(id, { text, until }); }

  /** Waits for something that is about to begin: not somebody who forgot the page. */
  get patient() { return this.newyear.waiting || this.koleda.singing; }
  ignores(id: string) { return this.p.safety.has(id); }

  /* ---------- questions ---------- */
  private words(from: string, m: { what: Asked; item?: ItemId; drink?: number }) {
    switch (m.what) {
      case 'shake': return `${from} ти подава рака`; case 'hug': return `${from} сака да те гушне`; case 'dance': return `${from} те кани на танц`; case 'toast': return `${from} наздравува со тебе`;
      case 'rps': return `${from} сака „Камен, хартија, ножици“`; case 'walk': return `${from} те кани да прошетате`; case 'table': return `${from} те кани на маса`; case 'car': return `${from} ти нуди превоз`;
      case 'drink': return `${from} сака да те почасти: ${DRINKS[m.drink ?? 0].toLowerCase()}`; case 'thing': return `${from} сака да ти даде: ${m.item ? ITEMS[m.item].name.toLowerCase() : 'нешто'}`;
    }
  }
  /** What E answers now, if somebody asked me something. */
  question(): { label: string; x: number; y: number; run: () => void } | null { const q = this.asked[0], a = q && this.p.others.get(q.from); return q && a ? { label: 'Да', x: a.x, y: a.y - 0.5, run: () => this.answer(true) } : this.tabla.use() ?? this.gym.use(!!this.before(false)) ?? this.oro.use(!!this.before(false)); }
  answer(yes: boolean) { const q = this.asked.shift(); if (!q) return; this.p.here(); this.p.send({ t: 'reply', n: q.n, yes }); this.draw(); }
  private draw() {
    const q = this.asked[0]; this.card.hidden = !q; if (!q) return this.card.replaceChildren();
    const a = this.p.others.get(q.from), who = document.createElement('div'), row = document.createElement('div'), left = document.createElement('i'), text = document.createElement('span'); who.className = 'who'; row.className = 'row'; text.textContent = q.text;
    try { if (a) { const im = portrait({ look: a.look, wear: a.wear }), cv = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }); cv.getContext('2d')!.drawImage(im, 0, 0); who.append(cv); } } catch { /* without a face */ }
    const make = (cls: string, key: string, label: string, run: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.className = `btn ${cls}`; if (key) b.append(Object.assign(document.createElement('kbd'), { textContent: key })); b.append(label); b.addEventListener('click', () => { b.blur(); run(); }); return b; };
    who.append(text); row.append(make('yes', 'E', 'Да', () => this.answer(true)), make('no', 'Z', 'Не', () => this.answer(false)), make('small never', '', 'Блокирај', () => { this.answer(false); this.p.safety.block(q.from, true); }));
    left.style.animationDuration = `${Math.max(0, q.until - performance.now())}ms`; this.card.replaceChildren(who, row, left);
  }

  /** From the server; true when it was for here. */
  hear(m: ServerMsg): boolean {
    const { p } = this, name = (id: string) => p.others.get(id)?.name ?? 'They';
    switch (m.t) {
      case 'welcome': this.asked = []; this.draw(); return false;
      case 'oro': this.oro.hear(m); return true;
      case 'koleda': this.koleda.hear(m); return true;
      case 'tabla': this.tabla.hear(m); return true;
      case 'football': case 'ball': case 'feet': case 'kickoff': this.football.hear(m); return true;
      case 'left': this.along.delete(m.id); if (this.lead === m.id) this.lead = null; this.doing.delete(m.id); return false;
      case 'offer':
        if (m.from === p.id()) { p.toast(`Чекаме одговор: ${name(m.to)}…`); return true; }
        if (this.asked.some((q) => q.n === m.n)) return true;
        this.asked.push({ n: m.n, from: m.from, what: m.what, text: this.words(name(m.from), m), until: performance.now() + m.left }); p.info(this.asked.at(-1)!.text); this.draw(); p.sound('jingle', fx.jingle, p.me.x, p.me.y, 0.15); return true;
      case 'offered': {
        const mine = this.asked.findIndex((q) => q.n === m.n); if (mine >= 0) { this.asked.splice(mine, 1); this.draw(); return true; }
        if (m.how === 'no') p.toast('Можеби друг пат'); else if (m.how === 'late') p.toast('Нема одговор'); return true;
      }
      case 'act': this.show(m); return true;
      case 'duel': this.hands(name(m.with), (hand) => p.send({ t: 'pick', n: m.n, hand })); return true;
      case 'walk': {
        const mine = m.who === p.id(), led = m.lead === p.id(); this.way = [];
        if (mine) { this.lead = m.on ? m.lead : null; p.toast(m.on ? `Одиш со ${name(m.lead)}. ${p.touch ? 'Помести ја палката' : 'Притисни WASD'} за да продолжиш по свое.` : 'Продолжуваш по свое'); }
        if (led) { if (m.on) this.along.add(m.who); else this.along.delete(m.who); p.toast(m.on ? `${name(m.who)} оди со тебе` : `${name(m.who)} продолжи по свое`); }
        return true;
      }
      default: return false;
    }
  }
  /** They do it now, here and on every screen around. */
  private show(m: Extract<ServerMsg, { t: 'act' }>) {
    const { p } = this, now = performance.now(), a = this.actor(m.a), b = m.b === undefined ? undefined : this.actor(m.b), me = p.id(), named = (id: string) => p.others.get(id)?.name ?? this.actor(id)?.name ?? '';
    const pair = m.what !== 'wave' && m.what !== 'nice'; this.doing.set(m.a, { k: m.what, at: now, with: m.b, side: 0, v: m.v }); if (pair && m.b) this.doing.set(m.b, { k: m.what, at: now, with: m.a, side: 1, v: m.v });
    if (m.what === 'wave' || m.what === 'nice') { this.say(m.a, (m.what === 'wave' ? HELLO : NICE)[(m.line ?? 0) % (m.what === 'wave' ? HELLO : NICE).length]); if (m.b === me && m.a !== me) p.toast(m.what === 'wave' ? `${named(m.a)} ти мавта` : `${named(m.a)} ти кажа убав збор`); }
    if (!a) return; const x = b ? (a.x + b.x) / 2 : a.x, y = b ? (a.y + b.y) / 2 : a.y;
    const seat = !!a.seat, h = seat ? 1.1 : 1.5;
    if (m.what === 'hug') { p.burst({ kind: 'heart', x, y, h: 1.75, at: now + 500 }); p.sound('jingle', fx.jingle, x, y, 0.2, 0.4); }
    if (m.what === 'nice' && b) p.burst({ kind: 'heart', x: b.x, y: b.y, h: 1.75, at: now + 700 });
    if (m.what === 'toast') { p.burst({ kind: 'clap', x, y, h, at: now + 750 }); p.sound('clink', clink, x, y, 0.5, 0.75); }
    if (m.what === 'give') { p.burst({ kind: 'coin', x, y, h: 1.2, at: now + 300 }); if (m.a === me || m.b === me) p.sound('coins', fx.coins, x, y, 0.35, 0.3); }
    if (m.what === 'shake') p.sound('bump', fx.bump, x, y, 0.06, 0.5);
    if (m.what === 'rps' && m.v && m.b) {
      const [i, j] = m.v, win = beats(i, j), b = m.b, mine = m.a === me ? win : m.b === me ? -win : null, other = m.a === me ? b : m.a;
      setTimeout(() => { this.say(m.a, `${HANDS[i]}!`, 2000); this.say(b, `${HANDS[j]}!`, 2000); if (mine === null) return; p.toast(mine > 0 ? `${HANDS[m.a === me ? i : j]} победува! Подобар си од ${named(other)}.` : mine < 0 ? `Овој пат победи ${named(other)}` : 'Исто: нема победник'); if (mine > 0) p.sound('jingle', fx.jingle, x, y, 0.35); }, 2150);
    }
  }
  /** Music plays where somebody dances. */
  dancing(id: string) { return this.doing.get(id)?.k === 'dance'; }

  /* ---------- every picture ---------- */
  /** Turns and moves whoever is doing something; `flat`: for the map, which has pictures instead of joints. */
  dress(actors: Actor[], now: number, flat: boolean) {
    this.actors = actors;
    if (this.said.size) for (const [id, s] of this.said) { const a = this.actor(id); if (now > s.until) this.said.delete(id); else if (a) a.bubble = s.text; }
    if (now - this.looked > 300) {
      this.looked = now; const any = !!this.mate() || !!this.nearest(); if (this.button.hidden === any) this.button.hidden = !any;
      const gone = this.asked.length; this.asked = this.asked.filter((q) => q.until + 1000 > now && this.p.others.has(q.from)); if (gone !== this.asked.length) this.draw();
      if (this.wheel.open && this.around) { const a = this.p.others.get(this.around) ?? this.actor(this.around); if (!a || this.far(a) > PICK + 3) this.wheel.close(); }
    }
    this.leave.show(endOf(this.p.others.get(this.p.id()), this.p.me.table, this.football.on, { send: (m) => this.p.send(m), gym: () => this.gym.leave(), oro: () => this.oro.leave(), football: () => this.football.leave() }) ?? (this.p.wedding.on ? { text: 'Доста свадба', run: () => this.p.wedding.hide() } : null));
    this.oro.dress(actors, now, flat, !!this.asked.length || this.wheel.open || !!this.before(false));
    this.gym.dress(actors, now, flat, !!this.asked.length || this.wheel.open || !!this.before(false));
    this.newyear.dress(actors, now, flat); this.tabla.dress(actors, flat); this.football.dress(actors, now, flat); this.koleda.dress(actors, now, flat);
    if (!this.doing.size) return;
    const spots = new Map<string, Actor>(), was = new Map<string, { x: number; y: number }>(); for (const a of actors) if (this.doing.has(a.id)) { spots.set(a.id, a); } for (const d of this.doing.values()) { const o = d.with === undefined ? undefined : this.actor(d.with); if (o) spots.set(o.id, o); } for (const [id, a] of spots) was.set(id, { x: a.x, y: a.y });
    for (const [id, d] of this.doing) {
      const a = spots.get(id), t = now - d.at, long = SHOWN[d.k], o = d.with === undefined ? undefined : spots.get(d.with), pair = GAP[d.k] !== undefined;
      if (t > long || (!a && t > 500) || (pair && t > 300 && (!o || (a && /^(walk|run|lower)$/.test(a.anim) && (a.speed ?? 0) > 0.6)))) { this.doing.delete(id); if (pair && d.with) this.doing.delete(d.with); continue; }
      if (!a) continue;
      const moves = /^(walk|run|lower|traywalk)$/.test(a.anim), p0 = was.get(id)!, q0 = o && was.get(o.id)!; a.act = { k: d.k, t: t / 1000, side: d.side, v: d.v }; if (isPig(a.outfit.look)) { if (d.k !== 'dance') a.raise ??= 0.5; } else if (!flat) a.raise ??= a.act;
      if (d.k === 'toast' && a.cup != null) { a.holds = { drink: a.cup, tray: false }; a.cup = null; }
      if (moves || !q0) { if (moves) { if (typeof a.raise === 'object') a.raise = undefined; a.act = undefined; } else if (flat) this.flat(a, t); continue; }
      const dx = q0.x - p0.x, dy = q0.y - p0.y, far = Math.hypot(dx, dy) || 1e-6, ease = smooth(t / 380) * smooth((long - t) / 420);
      if (d.k === 'dance' && !a.seat) {
        // Twice around each other, and back to where they began
        const turn = Math.atan2(-dy, -dx) + Math.PI * 4 * smooth(t / long), r = far / 2 + (GAP.dance! / 2 - far / 2) * ease; a.x = (p0.x + q0.x) / 2 + Math.cos(turn) * r; a.y = (p0.y + q0.y) / 2 + Math.sin(turn) * r; a.angle = Math.atan2(-Math.cos(turn), -Math.sin(turn));
        if (d.side === 0 && t - (d.notes ?? -1e9) > 1700) { d.notes = t; this.p.burst({ kind: 'tune', x: (p0.x + q0.x) / 2, y: (p0.y + q0.y) / 2, h: 1.9, at: now }); }
      } else if (!a.seat) {
        a.angle = Math.atan2(dx, dy); const step = pair ? Math.max(-0.5, Math.min(1.4, (far - GAP[d.k]!) / (o!.seat ? 1 : 2))) * ease : 0, side = d.k === 'hug' ? 0.07 * ease : 0;
        a.x = p0.x + (dx / far) * step - (dy / far) * side; a.y = p0.y + (dy / far) * step + (dx / far) * side;
      }
      if (!a.seat) a.heading = (Math.round((a.angle ?? 0) / (Math.PI / 4)) + 16) % 8;
      if (flat) this.flat(a, t);
    }
  }
  /** The map has no picture for a hug or a dance: a small picture over the heads, steps and turning do it there. */
  private flat(a: Actor, t: number) {
    if (!a.act) return; const { k, v, side } = a.act; if (k === 'train' || k === 'spark' || k === 'sled' || k === 'tow' || k === 'groove') return;
    a.badge = k === 'wave' ? handIcon() : k === 'rps' ? wheelIcon(t > 2100 && v ? (['rock', 'paper', 'scissors'] as const)[v[side]] : 'rock') : wheelIcon(k === 'hug' ? 'heart' : k === 'nice' ? 'say' : k === 'give' ? 'coin' : (k as Exclude<Shown, 'nice' | 'hug' | 'give' | 'rps'>));
    if (!a.seat && k === 'dance') { a.anim = 'walk'; a.frame = Math.floor(t / 130) % 8; } else if (!a.seat && a.outfit.apron && k !== 'rps') { a.anim = 'reach'; a.frame = Math.min(2, Math.floor(t / 130)); }
  }

  /** Where my legs should go by themselves: along with somebody, or over to them. dx, dy: what my own hands say, which always wins. */
  steer(dx: number, dy: number, now: number): [number, number, boolean] | null {
    this.koleda.keep();
    if (this.gym.step(dx, dy, now)) { this.errand = null; return [0, 0, false]; }
    if (this.oro.step(dx, dy, now)) { this.errand = null; return [0, 0, false]; }
    const ball = this.football.steer(dx, dy, now); if (ball) { this.errand = null; return ball; }
    const e = this.errand, id = e?.id ?? this.lead; if (!id) return null;
    const { me, world } = this.p;
    if (Math.hypot(dx, dy) > 0.05) { this.errand = null; if (!e) { this.lead = null; this.p.send({ t: 'part' }); } return null; }
    const a = this.actor(id); if (!a || me.table !== null || me.car !== null || (e && now > e.until)) { if (e) { this.errand = null; this.p.toast('Предалеку е'); } return null; }
    const d = this.far(a);
    if (e && (d <= e.near || (d <= TOUCH - 0.3 && now > e.until - 5000))) { this.errand = null; e.run(); return null; }
    if (!e && d > STRAY + 5) { this.lead = null; this.p.send({ t: 'part' }); return null; }
    // Beside whoever leads, not on their heels
    let gx = a.x, gy = a.y; if (!e) { const w = a.angle ?? 0, bx = a.x + Math.cos(w) * 0.95, by = a.y - Math.sin(w) * 0.95; if (!blocked(world, bx, by) && !this.p.avoid(bx, by)) { gx = bx; gy = by; } else if (d < 1.2) return [0, 0, false]; }
    const left = Math.hypot(gx - me.x, gy - me.y), still = (a.speed ?? 0) < 0.3; if (left < (still ? 0.45 : 0.12)) return [0, 0, false];
    if (now > this.wayAt) { this.wayAt = now + 350; this.way = this.free(gx, gy) ? [] : findPath(world, me, { x: gx, y: gy }, 14, this.p.avoid) ?? []; }
    while (this.way.length > 1 && Math.hypot(this.way[0].x - me.x, this.way[0].y - me.y) < 0.4) this.way.shift();
    const to = this.way[0] ?? { x: gx, y: gy }, x = to.x - me.x, y = to.y - me.y, l = Math.hypot(x, y) || 1; return [x / l, y / l, left > 2.2 || (a.speed ?? 0) > 3.2];
  }
  private free(x: number, y: number) { const { me, world, avoid } = this.p, d = Math.hypot(x - me.x, y - me.y), n = Math.ceil(d / 0.3); for (let i = 1; i < n; i++) { const a = me.x + ((x - me.x) * i) / n, b = me.y + ((y - me.y) * i) / n; if (blocked(world, a, b) || avoid(a, b)) return false; } return true; }
  /** Left town, or fell asleep. */
  reset() { this.wheel.close(); this.leave.show(null); this.oro.reset(); this.gym.reset(); this.newyear.reset(); this.tabla.reset(); this.football.reset(); this.koleda.reset(); this.errand = null; this.lead = null; this.along.clear(); this.asked = []; this.doing.clear(); this.said.clear(); this.actors = []; this.button.hidden = true; this.draw(); }
}
