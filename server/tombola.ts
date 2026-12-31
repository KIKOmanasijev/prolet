/** Томбола in Пролет: a free card for everybody, a number every few seconds with a line to it, and whoever shouts first and is right. The server keeps the cards and checks every shout. */
import type { Player } from '../shared/protocol.js';
import type { Mine, Show } from '../shared/quiz.js';
import { cardOf, hasRow, isFull, TOMBOLA, WINS } from '../shared/fun.js';

export interface Drum {
  now(): number; dice(): number; mine(id: string): Player | undefined; tell(id: string, text: string): void; /** all who are in or around Prolet */ around(text: string): void; /** experience a few times a day, denars up to a limit */ prize(id: string, den: number, xp: number, what: string): number;
  /** close enough to mark something */ inside(id: string): boolean;
}
interface Card { id: string; name: string; nums: number[]; marks: Set<number>; hush: number }
const S = 1000;
/** Our own lines, for 1 to 60. */
export const SAYS = [
  'Самец, ама среќен!', 'Лебедот од езерото', 'Две кафиња и една муабет-маса', 'Стол со четири нозе', 'Дај пет!', 'Шест без петнаесет, пак доцниме', 'Среќно бројче, велат', 'Снешко со шал', 'Девет мачиња на еден кров', 'Чиста десетка!', 'Две стапчиња за скијање', 'Дузина јајца од пазар',
  'Баксуз? Кај нас не важи!', 'Денот по тринаесетти', 'Четвртина час, па сме таму', 'Слатки шеснаесет', 'Уште една до возачка', 'Возачка в рака, полека на бандера!', 'Последна пред дваесет', 'Две десетки во џеб', 'Очко!', 'Две патки во бара', 'Единаесет навечер. Кој уште е буден?', 'Цел ден и цела ноќ', 'Четвртина век', 'Последен автобус', 'Три по девет. Кој не верува, нека брои', 'Краток како февруари', 'Само кога годината е престапна', 'Плата до крај на месец',
  'Викни „Среќна Нова!“', 'Сите заби на број', 'Кажи триесет и три, вели докторот', 'Чекор до триесет и петка', 'Половина од седумдесет', 'Три дузини ќебапи', 'Нормална температура', 'Е, сега веќе имаш температура', 'Последна пред сериозните', 'Сериозна четириесетка', 'Еден чекор по четириесеттата', 'Маратон до пекара', 'Чорапи број четириесет и три', 'Два стола, осум нозе', 'Полувреме на фудбал!', 'Две дваесет и тројки', 'Седумка на крај, среќа на почеток', 'Два дена без спиење', 'Чекај, чекај, уште една', 'Полуцена! Или педесет',
  'Едно повеќе од пола', 'Недели во годината', 'Некој штотуку здивна', 'Уште малку до пензија', 'Две петки, еден свидетел', 'Кој рече дека е доста?', 'Кифлички останаа пет', 'Уште две до крај', 'Минута без секунда', 'Последниот број во торбата!',
];

export class Tombola {
  ph: 'join' | 'call' | 'end' = 'join'; until: number; private long: number; ver = 1; over = false; private cards = new Map<string, Card>(); private bag: number[] = []; private drawn: number[] = []; private says = ''; private row = ''; private full = ''; private tries = 0;
  /** `closes`: no new round after that; a planned one goes on until then, the other kind is one round. */
  constructor(private h: Drum, private closes: number, readonly hosted: boolean) { this.long = TOMBOLA.join * S; this.until = h.now() + this.long; }
  static readonly ROUND = (TOMBOLA.join * 2 + TOMBOLA.most * TOMBOLA.call + TOMBOLA.last + TOMBOLA.end) * S;
  private get rest() { return ((TOMBOLA.most - this.drawn.length) * TOMBOLA.call + TOMBOLA.last + TOMBOLA.end) * S; }
  get ends() { return this.hosted ? this.closes : this.ph === 'end' ? this.until : this.until + this.rest; }
  has(id: string) { return this.cards.has(id); }

  join(id: string, name: string) {
    if (this.cards.has(id)) return; if (this.ph === 'end') return this.h.tell(id, 'Почекај ја следната картичка.'); if (this.row) return this.h.tell(id, 'Ова коло веќе одмина. За следното има картичка за секого.');
    this.cards.set(id, { id, name, nums: cardOf(() => this.h.dice()), marks: new Set(), hush: 0 }); this.ver++;
  }
  quit(id: string) { if (this.cards.delete(id)) this.ver++; }
  begin() { if (this.ph === 'join' && this.playing >= 2) { this.until = this.h.now(); this.ver++; } }
  private get playing() { return [...this.cards.keys()].filter((id) => this.h.mine(id)).length; }
  mark(id: string, i: unknown) {
    const c = this.cards.get(id); if (!c || this.ph !== 'call' || !Number.isInteger(i) || (i as number) < 0 || (i as number) >= c.nums.length || !this.h.inside(id)) return; const n = c.nums[i as number];
    if (c.marks.has(i as number) || !this.drawn.includes(n)) return; c.marks.add(i as number); this.ver++;
  }
  shout(id: string, what: 'row' | 'full') {
    const c = this.cards.get(id), t = this.h.now(); if (!c || this.ph !== 'call' || !this.h.inside(id)) return; if (c.hush > t) return this.h.tell(id, 'Полека, провери ја картичката.'); if (what === 'row' && this.row) return this.h.tell(id, `Редот веќе го има ${this.row}. Сега се игра за томбола!`);
    if (!(what === 'row' ? hasRow(c.marks) : isFull(c.marks))) { c.hush = t + TOMBOLA.hush * S; return this.h.tell(id, 'Уште не! Провери пак.'); }
    const w = WINS[what], got = this.h.prize(id, this.playing >= WINS.cards ? w.den : 0, w.xp, what === 'row' ? 'Ред на томбола' : 'Томбола'); this.ver++;
    this.h.around(`${what === 'row' ? 'Ред' : 'Томбола'}! ${c.name}${got ? ` добива ${got} ден` : ' е на ред за аплауз'}.`); if (what === 'row') { this.row = c.name; return; } this.full = c.name; this.phase('end', TOMBOLA.end);
  }
  finish() { if (this.ph !== 'end') { this.closes = this.h.now(); this.phase('end', 6); } }

  step() {
    const t = this.h.now(); if (this.over || t < this.until) return;
    if (this.ph === 'join') {
      if (this.playing >= 2) { for (const id of [...this.cards.keys()]) if (!this.h.mine(id)) this.cards.delete(id); this.bag = Array.from({ length: TOMBOLA.most }, (_, i) => i + 1); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(this.h.dice() * (i + 1))); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } return this.draw(); }
      if (this.hosted ? t + Tombola.ROUND / 2 < this.closes : ++this.tries < 2) return this.phase('join', TOMBOLA.join); for (const id of this.cards.keys()) this.h.tell(id, 'За томбола требаат барем двајца. Доведи друштво!'); this.over = true; return;
    }
    if (this.ph === 'call') { if (!this.playing) { this.over = true; return; } if (this.bag.length) return this.draw(); return this.phase('end', TOMBOLA.end); }
    if (this.hosted && t + Tombola.ROUND * 0.8 < this.closes) { this.cards.clear(); this.drawn = []; this.row = this.full = this.says = ''; return this.phase('join', TOMBOLA.again); } this.over = true;
  }
  private phase(ph: Tombola['ph'], s: number) { this.ph = ph; this.long = s * S; this.until = this.h.now() + this.long; this.ver++; }
  private draw() { const n = this.bag.pop()!; this.drawn.push(n); this.says = SAYS[n - 1]; this.phase('call', this.bag.length ? TOMBOLA.call : TOMBOLA.last); }

  show(): Show { return { k: 'tombola', ph: this.ph, left: Math.max(0, this.until - this.h.now()), long: this.long, cards: this.cards.size, drawn: this.drawn, ...(this.says && { says: this.says }), ...(this.row && { row: this.row }), ...(this.full && { full: this.full }), ...(this.ph === 'join' && { list: [...this.cards.values()].slice(0, 12).map((c) => [c.id, c.name] as [string, string]) }) }; }
  mine(id: string): Mine { const c = this.cards.get(id); return c ? { card: c.nums, marks: [...c.marks] } : {}; }
}
