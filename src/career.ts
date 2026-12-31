/** Careers on the screen: the app in the phone, how good a piece of work was, what the first ones get, and a hand for whoever is new. */
import './career.css';
import { CAREERS, examOf, GRADES, MENTOR, MOODS, RANKS, SECOND, TRADES, tradeOf, WAGE_MIN, WORTH, type CareerId, type CareerTold } from '../shared/careers.js';
import { DRINKS } from '../shared/drinks.js';
import type { Job, Purse } from '../shared/jobs.js';
import { CHAPTERS, chapterOf, LEVELS, LEVELS_MAX, levelOf, nextOpens, titleOf, toNext } from '../shared/levels.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
import { JOINS } from '../shared/oro.js';
import type { Ask } from './ask.js';
import { medal, shade, turning } from './medals.js';
import { PAGES, Standing, type Pages } from './standing.js';
import { SeasonPage } from './seasons.js';
import { carved, LegacyPage } from './legacy.js';
import { MASTER, pageXp, townLevel } from '../shared/legacy.js';

/** What this needs from the page. */
export interface Page {
  touch: boolean; me: { x: number; y: number }; ask: Ask; purse(): Purse | null; job(): Job | null; people(): { id: string; name: string; level: number }[];
  send(m: ClientMsg): void; toast(text: string): void; /** stop walking, and close what is open */ still(): void; /** everything there is to do */ jobs(): void; /** an arrow to a place, until there is work */ hint(h: { text: string; x: number; y: number } | null): void; sound(what: 'coins' | 'up' | 'bad'): void; /** shifts together and what else the ranks bring, see shifts.ts */ more?(): Node[]; /** crews, see crews.ts: a line under a work, the page of one, and whether it was left */ crew?: { line(c: number, locked: boolean): Node[]; page(back: () => void): Node[]; see(): void; close(): void };
}
type Mine = Extract<CareerTold, { t: 'career' }>; type Graded = Extract<CareerTold, { t: 'graded' }>;
type Show = 'me' | 'work' | 'crew' | 'season' | 'medals' | 'grown' | Pages;

/** What a good piece of this work pays at the beginning. */
export const payOf = (what: 'waiter' | 'clean' | 'dog') => Math.round(WORTH[what] * WAGE_MIN[0]);
/** The wall of the first ones is at the rice fountain; people dance around it, so one reads it from just outside their circle (JOINS in oro.ts). */
const WALL = { x: OX - 161.5, y: OY - 260.5, near: JOINS + 3 };
const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const shifts = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
export function inWords(ms: number) { const min = Math.max(1, Math.ceil(ms / 60_000)), h = Math.round(min / 60), d = Math.round(h / 24); return min < 60 ? `${min} мин.` : h < 36 ? (h === 1 ? 'еден час' : `${h} часа`) : `${d} дена`; }

/** The first half hour: each of these once, when its moment comes. */
const FIRST_STEPS: { id: string; when: (p: Purse, level: number, done: number) => boolean; say: (p: Purse) => string }[] = [
  { id: 'good', when: (_, __, n) => n >= 1, say: () => 'Така се работи! Денес првите 30 минути носат двојно поени.' },
  { id: 'goal', when: (_, l) => l >= 3, say: (p) => (p.coins >= 1200 ? 'Имаш доволно за своја кола. Плацот е во „Гаража“.' : `Своја кола чини од 1.200 ден. Имаш ${den(p.coins)}.`) },
  { id: 'other', when: (_, l, n) => l >= 3 && n >= 6, say: () => 'Сакаш промена? Прошетај го Серџо, исчисти го паркот или однеси храна.' },
  { id: 'taxi', when: (_, l) => l >= 5, say: () => 'Ниво 5: сега можеш да возиш и такси. Седни во жолта кола.' },
  { id: 'later', when: (_, l) => l >= 6, say: () => 'Одлично ти оди! Утре те чекаат нови задачи и пак двојни поени.' },
];
const known = (id: string) => { try { return localStorage.getItem(`prolet-step-${id}`) === '1'; } catch { return true; } }; // without a memory better never than always
const learn = (id: string) => { try { localStorage.setItem(`prolet-step-${id}`, '1'); } catch { /* storage blocked */ } };

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string, run: () => void, cls = 'btn small') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const bar = (part: number, cls = 'fill') => { const i = make('i', cls); i.style.setProperty('--full', `${Math.round(Math.max(0, Math.min(1, part)) * 100)}%`); return i; };

export class Career {
  private box = make('dialog', 'panel'); private body = make('div', 'body'); private tabs = make('nav'); private shown: Show = 'me'; private open_ = 0;
  private mine: Mine | null = null; private back: Record<number, number> = {}; private done = 0; private timer = 0;
  private standing: Standing; private season: SeasonPage; private legacy: LegacyPage; private wall: string[] | null = null;
  constructor(private f: Page) {
    this.season = new SeasonPage({ send: (m) => f.send(m), redraw: () => this.redraw(), go: () => { this.shown = 'season'; this.draw(); this.body.scrollTop = 0; }, jobs: () => { this.box.close(); f.jobs(); } });
    this.legacy = new LegacyPage({ send: (m) => f.send(m), redraw: () => this.redraw(), purse: () => f.purse(), sound: (what) => f.sound(what) });
    this.standing = new Standing({ touch: f.touch, send: (m) => f.send(m), redraw: () => { if (this.box.open) this.draw(); }, go: (page) => { this.shown = page; this.draw(); this.body.scrollTop = 0; }, jobs: () => { this.box.close(); f.jobs(); }, level: () => this.reach });
    const { box } = this; box.id = 'career'; box.setAttribute('aria-label', 'Кариера');
    box.append(make('header', '', make('h2', '', 'Кариера'), this.tabs), this.body, button('Затвори', () => box.close(), 'btn')); document.body.append(box);
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); // beside it
  }
  /** Is this what I am getting better at? */
  grows(c: CareerId) { return !!this.mine?.on.includes(CAREERS.indexOf(c)); }
  rank(c: CareerId) { return this.mine?.r[CAREERS.indexOf(c)] ?? 0; }
  get founder() { return !!this.mine?.founder; }

  /** Something on it changed. */
  redraw() { if (this.box.open) this.draw(); }
  open(show: Show = 'me') { this.f.still(); this.shown = show; if (show === 'medals') this.open_ = chapterOf(this.level); this.draw(); if (!this.box.open) this.box.showModal(); this.body.scrollTop = 0; if (show === 'crew') return; /* it asks for its own page */ this.f.send({ t: 'career', do: 'see' }); this.f.crew?.close(); this.f.crew?.see(); this.standing.see(); this.season.see(); this.legacy.see(); }
  /** Is somebody looking at work, or at a crew? */
  get crews() { return this.box.open && (this.shown === 'work' || this.shown === 'crew'); }
  /** What everybody sees, and what was ever reached: that opens the work. */
  private get level() { return townLevel(this.f.purse()); }
  private get reach() { return levelOf(this.f.purse()?.xp ?? 0); }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    switch (m.t) {
      case 'standing': this.standing.take(m); return true;
      case 'season': this.season.take(m); return true;
      case 'legacy': if (this.wall) { const names = this.wall; this.wall = null; if (this.f.ask.open && m.plaque.length) this.plaque(names, m.plaque.slice(0, 12).map(carved)); } this.legacy.take(m); return true;
      case 'career': {
        this.mine = m; this.back = Object.fromEntries(Object.entries(m.out).map(([c, ms]) => [c, performance.now() + ms])); if (this.box.open) this.draw(); const p = this.f.purse();
        if (m.old && !known('grown')) { learn('grown'); learn('founder'); this.open('grown'); }
        else if (m.founder && !known('founder')) { learn('founder'); this.open('grown'); }
        else if (p && !p.xp && !m.old && !m.on.length && !known('hello')) { learn('hello'); this.f.hint({ text: 'Здраво! Во Пролет бараат помош. Прашај на шанкот', x: OX + 7.5, y: OY + 2.5 }); }
        return true;
      }
      case 'graded': this.graded(m); return true;
      case 'fired': {
        const t = tradeOf(m.c)!; this.f.still(); this.f.sound('bad');
        this.f.ask.show('Газдата те прати дома', `Премногу слаби работи во „${t.name}“. Изгуби ${shifts(m.lost)} смени${m.xp ? ` и ${den(m.xp)} поени` : ''}, а звањето сега ти е „${t.ranks[m.rank - 1]}“. Врати се за ${inWords(m.back)}: изгубеното го враќаш двојно побрзо.`, null, [
          { text: 'Најди друга работа', note: 'Сѐ друго во градот е отворено', run: () => this.f.jobs() }, { text: 'Во ред', note: 'Затвори', run: () => {} }], this.f.me);
        return true;
      }
      case 'mentor': this.f.ask.show('Помош', `${m.name} сака да ти помогне денес. Кога работите блиску еден до друг, двајцата добивате 10 % повеќе поени.`, null, [{ text: 'Може!', note: 'Работиме заедно', run: () => this.f.send({ t: 'career', do: 'yes', id: m.id }) }, { text: 'Не, фала', note: 'Ќе се снајдам', run: () => {} }], this.f.me); return true;
      case 'wall': this.plaque(m.names, []); this.wall = m.names; this.f.send({ t: 'legacy', do: 'see' }); return true;
    }
    return false;
  }

  /** The wall at the fountain: the first ones, and whoever got to the end of a page. */
  private plaque(names: string[], carved: string[]) {
    this.f.still(); this.f.ask.show('Плоча на градот', [`Први жители: ${names.length ? names.join(' · ') : 'уште никој не се запишал.'}`, ...carved].join('\n'), null, [...(this.founder ? [{ text: this.mine?.signed ? 'Тргни го моето име' : 'Запиши го моето име', note: 'Ти си меѓу првите', stay: true, run: () => this.f.send({ t: 'career', do: 'sign' }) }] : []), { text: 'Почести од сезоните', note: 'Кој беше на врвот', run: () => this.open('season') }, { text: 'Затвори', note: 'Убаво е тука', run: () => {} }], this.f.me);
  }

  /** How good it was, big enough for everybody, and never in the way of a finger. */
  private graded(m: Graded) {
    document.querySelector('#graded')?.remove(); clearTimeout(this.timer); const trade = tradeOf(m.c), e = make('div', m.fair ? 'g-fair' : `g${m.g}`); e.id = 'graded'; e.setAttribute('role', 'status');
    e.append(make('b', '', m.fair ? 'Не е до тебе' : GRADES[m.g]), make('strong', '', [m.den ? `+${m.den} ден` : m.g === 3 || !m.xp ? '0 ден' : '', m.xp ? `+${m.xp} поени` : ''].filter(Boolean).join(' · ')));
    if (m.why || m.fair) e.append(make('span', '', m.fair ? `${m.why ? `${m.why}. ` : ''}Врската запна, па не ти се брои` : m.why!));
    if (m.exam === 'failed') e.append(make('em', '', 'Испитот не помина. Поработи малку, па пробај пак.')); else if (m.exam) e.append(make('em', '', `Испит: уште ${m.exam}`));
    if (m.up && trade) e.append(make('em', 'up', `Ново звање: ${trade.ranks[m.up - 1]}!${trade.news[m.up] ? ` ${trade.news[m.up]}.` : ''}`));
    document.body.append(e); this.f.sound(m.up ? 'up' : m.den ? 'coins' : 'bad'); const ms = m.up ? 5200 : m.g > 1 || m.exam ? 3600 : 2600; this.timer = window.setTimeout(() => { e.classList.add('gone'); setTimeout(() => e.remove(), 400); }, ms);
    if (!m.fair && m.g < 3) this.done++; const p = this.f.purse(); if (!p || this.mine?.old) return;
    const step = FIRST_STEPS.find((s) => !known(s.id) && s.when(p, this.reach, this.done)); if (step) { learn(step.id); setTimeout(() => this.f.toast(step.say(p)), ms); }
  }

  /** At the bar, when the order is only in my head. */
  choose(j: Job) {
    if (this.f.ask.open) return this.f.ask.close();
    this.f.ask.show('На шанк', `Што нарача ${j.whose}?`, null, j.picks!.map((d) => ({ text: DRINKS[d], run: () => {
      this.f.send({ t: 'career', do: 'drink', c: d });
      const t = performance.now(), more = () => { const now = this.f.job(); if (now?.picks && now.whose !== j.whose) return this.choose(now); if (now?.picks && performance.now() - t < 2000) setTimeout(more, 100); }; setTimeout(more, 100); // the second one
    } })), this.f.me);
  }
  /** What E does at the fountain. */
  use() { return Math.hypot(this.f.me.x - WALL.x, this.f.me.y - WALL.y) > WALL.near ? null : { label: 'Плоча на градот', x: WALL.x, y: WALL.y - 1, hint: !this.f.ask.open, run: () => (this.f.ask.open ? this.f.ask.close() : this.f.send({ t: 'career', do: 'wall' })) }; }

  /* ---------- the pages ---------- */
  private draw() {
    const at = this.body.scrollTop, pages: [Show, string][] = [['me', 'Јас'], ['work', 'Работа'], ['season', 'Сезона'], ...PAGES, ['medals', 'Значки']];
    this.tabs.replaceChildren(...(this.shown === 'grown' ? [] : pages.map(([id, name]) => { const b = button(name, () => { if (this.shown === 'crew') { this.f.crew?.close(); this.f.crew?.see(); } this.shown = id; if (id === 'medals') this.open_ = chapterOf(this.level); this.draw(); this.body.scrollTop = 0; }); b.setAttribute('aria-pressed', String(this.shown === id || (id === 'work' && this.shown === 'crew'))); return b; })));
    this.body.replaceChildren(...(this.shown === 'me' ? this.me() : this.shown === 'work' ? this.work() : this.shown === 'crew' ? this.f.crew?.page(() => { this.shown = 'work'; this.draw(); }) ?? [] : this.shown === 'season' ? this.season.page() : this.shown === 'medals' ? this.medals() : this.shown === 'grown' ? this.grown() : this.standing.page(this.shown))); this.body.scrollTop = at;
  }
  private me() {
    const p = this.f.purse(), m = this.mine, l = this.level, xp = pageXp(p), top = l >= LEVELS_MAX, out: Node[] = [], more = this.legacy.line(), best = this.reach >= MASTER.from ? TRADES.filter((t) => (m?.r[t.c] ?? 0) >= RANKS.length).map((t) => t.name) : [];
    out.push(make('section', `head ${this.season.frame} ${this.legacy.frame}`, turning(l, this.founder, this.legacy.turn), make('div', '', make('b', '', `Ниво ${l}`), make('span', '', `${titleOf(l)}${m?.founder ? ' · Основач' : ''}${best.length >= MASTER.trades ? ` · Мајстор: ${best.join(', ')}` : ''}`), bar(toNext(xp)), make('small', '', top ? `${den(xp)} поени` : `${den(xp)} од ${den(LEVELS[l])} поени`), ...(more ? [make('small', '', more)] : []))));
    if (m?.rested) out.push(make('p', 'tip', `Одмор: следните ${m.rested} мин. работа носат двојно поени.`));
    { const tiles = this.standing.tiles(); (tiles[0] as HTMLElement | undefined)?.append(...this.season.tile()); out.push(...tiles); } if (this.standing.free) out.push(...this.standing.skills()); // something to choose comes first
    const next = nextOpens(this.reach, 3); if (next.length) out.push(make('h3', '', 'Следно'), make('ul', 'next', ...next.map((o) => make('li', '', make('b', '', `Ниво ${o.level}`), make('span', '', o.text)))));
    if (!this.standing.free) out.push(...this.standing.skills());
    if (m?.founder) out.push(make('h3', '', 'Први жители'), make('p', '', m.signed ? 'Твоето име е на плочата кај фонтаната на плоштадот.' : 'Ти си меѓу првите. Сакаш ли името да ти стои на плочата кај фонтаната?'), button(m.signed ? 'Тргни го моето име' : 'Запиши ме', () => this.f.send({ t: 'career', do: 'sign' })));
    out.push(...this.legacy.page());
    if (this.reach >= MENTOR.from) { const l2 = this.f.people().filter((q) => q.level < MENTOR.below); out.push(make('h3', '', 'Помогни некому'), make('p', '', l2.length ? 'Работете блиску еден до друг: двајцата добивате 10 % повеќе поени.' : 'Сега нема нови лица во градот.'), make('div', 'row', ...l2.slice(0, 12).map((q) => button(`${q.name} · ниво ${q.level}`, () => { this.box.close(); this.f.send({ t: 'career', do: 'mentor', id: q.id }); })))); }
    return out;
  }
  private work() {
    const m = this.mine, l = this.reach, p = this.f.purse(), out: Node[] = [], slots = l < SECOND ? 1 : 2; if (!m) return [make('p', '', 'Се вчитува…')];
    if (m.pick) out.push(make('p', 'tip', 'Од порано знаеш да работиш. Избери каде почнуваш со повисоко звање:'), make('div', 'row', ...this.picks()));
    out.push(make('p', '', slots === 1 ? `Една кариера расте. Од ниво ${SECOND} можат две. Во другите само помагаш, но и тоа се плаќа.` : 'Две кариери растат во исто време. Другите чекаат, ништо не се губи.'));
    out.push(...TRADES.map((t) => {
      const r = m.r[t.c], on = m.on.includes(t.c), locked = l < t.from, shut = (this.back[t.c] ?? 0) - performance.now(), s = m.s[t.c] / 100, from = RANKS[Math.max(1, r) - 1], to = RANKS[Math.max(1, r)], card = make('section', `card${on ? ' on' : ''}${locked ? ' locked' : ''}`), ready = on && r > 0 && r < RANKS.length && s >= to && shut <= 0, exam = m.exam?.c === t.c ? m.exam : undefined;
      card.append(make('div', 'title', make('b', '', t.name), make('span', '', locked ? `од ниво ${t.from}` : r ? `${t.ranks[r - 1]} · звање ${r}` : t.about)));
      card.append(...(this.f.crew?.line(t.c, locked) ?? []));
      if (r) card.append(bar(to === undefined ? 1 : (s - from) / (to - from)), make('small', '', to === undefined ? 'Највисоко звање' : `${shifts(s)} од ${to} смени до „${t.ranks[r]}“${t.news[r + 1] ? `: ${t.news[r + 1].charAt(0).toLowerCase()}${t.news[r + 1].slice(1)}` : ''}`), make('small', `mood m${m.mood[t.c]}`, shut > 0 ? `Врати се за ${inWords(shut)}` : MOODS[m.mood[t.c]]));
      if (exam) card.append(make('p', 'tip', `Испит, уште ${exam.left} од ${exam.of}: ${examOf(t.c, r + 1).text}`)); else if (ready) card.append(make('p', 'tip', examOf(t.c, r + 1).text), button('Полагај', () => this.f.send({ t: 'career', do: 'exam', c: t.c }), 'btn go'));
      else if (on && r && r < RANKS.length) card.append(make('small', '', `Испитот потоа: ${examOf(t.c, r + 1).text}`));
      if (!on && !locked) { const old = m.on.length >= slots ? tradeOf(m.on[0]) : undefined; card.append(button(r ? 'Продолжи' : 'Започни', () => this.f.send({ t: 'career', do: 'start', c: t.c })), ...(old ? [make('small', '', `„${old.name}“ ќе почека, ништо не се губи.`)] : [])); }
      return card;
    }));
    out.push(...(this.f.more?.() ?? []));
    out.push(make('div', 'row', button('Каде има работа?', () => { this.box.close(); this.f.jobs(); }, 'btn'), ...(p?.bills?.length ? [button(`Плати сметки: ${den(p.bills.reduce((a, b) => a + b.den, 0))} ден`, () => { this.f.send({ t: 'pay', what: 'bills' }); this.box.close(); }, 'btn')] : [])));
    return out;
  }
  private picks() { const m = this.mine!, l = this.reach; return TRADES.filter((t) => l >= t.from).map((t) => button(`${t.name}: ${t.ranks[m.pick! - 1]}`, () => { this.f.send({ t: 'career', do: 'pick', c: t.c }); if (this.shown === 'grown') { this.shown = 'work'; } }, 'btn')); }
  /** Twelve chapters; the open one shows its ten badges. */
  private medals() {
    const l = this.level, founder = this.founder;
    return CHAPTERS.map((name, i) => {
      const c = i + 1, first = i * 10 + 1, open = this.open_ === c, b = button('', () => { this.open_ = open ? 0 : c; this.draw(); }, 'btn chapter'); b.setAttribute('aria-expanded', String(open)); b.append(make('b', '', `${c}. ${name}`), make('small', '', l >= first + 9 ? 'Завршено' : l >= first ? `Ниво ${l}` : `од ниво ${first}`));
      if (!open) return b; const grid = make('div', 'badges', ...Array.from({ length: 10 }, (_, k) => { const n = first + k, pic = n <= l ? medal(n, founder) : shade(n), cv = make('canvas'); cv.width = cv.height = 96; if (pic) cv.getContext('2d')!.drawImage(pic, 0, 0); return make('div', n === l ? 'now' : '', cv, make('b', '', `${n}`), make('small', '', n <= l ? titleOf(n) : `${den(LEVELS[n - 1])}`)); }));
      return make('section', '', b, grid);
    });
  }
  /** Once: the town has grown, and nothing is lost. */
  private grown() {
    const p = this.f.purse(), m = this.mine, l = this.level, out: Node[] = [];
    out.push(make('section', 'head', turning(l, this.founder), make('div', '', make('b', '', m?.old ? 'Градот порасна' : 'Добре дојде меѓу првите!'), make('span', '', m?.old ? 'Ништо не е изгубено.' : 'Ова е подарок за првите жители.'), make('small', '', `Ниво ${l} · ${den(p?.coins ?? 0)} ден`))));
    if (m?.founder) out.push(make('p', 'tip', 'Подарок за првите жители: 3.000 ден и златна рамка на значката.'));
    if (m?.old) out.push(make('p', '', 'Сега има 120 нивоа, а работата има звања. Добрата работа носи повеќе, а слабата помалку.'));
    if (m?.pick) out.push(make('h3', '', 'Од порано знаеш да работиш. Каде почнуваш?'), make('div', 'row', ...this.picks())); else out.push(button('Види ја кариерата', () => { this.shown = 'work'; this.draw(); }, 'btn go'));
    return out;
  }
}
