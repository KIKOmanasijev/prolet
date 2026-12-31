/** After the highest level, on the screen: stars, a new page that is asked twice, and my name with a sentence on the plaque. */
import './legacy.css';
import { starsOf } from '../shared/levels.js';
import { AGAIN, LINES, MOVING, PAGE, PLAQUE, STAYS, townLevel, toStar, type Carved, type LegacyTold } from '../shared/legacy.js';
import type { Purse } from '../shared/jobs.js';
import { levelOf, LEVELS, LEVELS_MAX } from '../shared/levels.js';
import type { ClientMsg } from '../shared/protocol.js';

export interface Page { send(m: ClientMsg): void; redraw(): void; purse(): Purse | null; sound(what: 'up'): void }
const den = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string, run: () => void, cls = 'btn small') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
/** One line of the plaque. */
export const carved = (c: Carved) => [`${c.name}${c.legend ? ', легенда на Кочани' : ''}${c.turn ? `, ${c.turn + 1}. страница` : ''}${c.stars ? ` ★${c.stars}` : ''}`, c.lines.map((n, i) => LINES[i]?.[n]).filter(Boolean).join(' ')].filter(Boolean).join(': ');

export class LegacyPage {
  private now: LegacyTold | null = null; /** asked: not yet, once, twice */ private step = 0; private word = ''; private lines: number[] | null = null;
  constructor(private f: Page) {}
  see() { this.step = 0; this.word = ''; this.lines = null; if (this.reach >= PLAQUE.from) this.f.send({ t: 'legacy', do: 'see' }); }
  take(m: LegacyTold) { this.now = m; if (m.fresh) { this.step = 0; this.word = ''; this.f.sound('up'); } this.lines = null; this.f.redraw(); }
  /** The highest level they ever had. */
  private get reach() { return levelOf(this.f.purse()?.xp ?? 0); }
  get turn() { return this.f.purse()?.turn ?? 0; }
  /** A moving frame around the card, from a level on. */
  get frame() { return this.reach >= MOVING ? 'moving' : ''; }
  /** Under the level: stars, and which page. */
  line(): string { const xp = this.f.purse()?.xp ?? 0, s = starsOf(xp); return [this.turn && `${this.turn + 1}. страница`, s && `★ ${s}`, xp >= LEVELS[LEVELS_MAX - 1] && `уште ${den(toStar(xp))} поени до ѕвезда`].filter(Boolean).join(' · '); }

  /** On the first page, for the few who are that far. */
  page(): Node[] {
    if (this.reach < PLAQUE.from) return []; const out: Node[] = [make('h3', '', 'Плоча на градот')], m = this.now; if (!m) return [...out, make('p', '', 'Се вчитува…')];
    const mine = (this.lines ??= [...(m.lines ?? LINES.map(() => -1))]), pick = (i: number, name: string) => { const s = make('select'); s.setAttribute('aria-label', name); s.append(new Option('Без реченица', '-1')); LINES[i].forEach((t, n) => s.append(new Option(t, String(n)))); s.value = String(mine[i]); s.addEventListener('change', () => { mine[i] = Number(s.value); this.f.redraw(); }); return s; };
    out.push(make('p', '', m.lines ? 'Твоето име е на плочата кај фонтаната, до првите жители.' : 'Стави го твоето име на плочата кај фонтаната, со реченица по твој избор.'), pick(0, 'Реченица'), ...(this.reach >= PLAQUE.second ? [pick(1, 'Втора реченица')] : [make('small', '', `Втора реченица од ниво ${PLAQUE.second}.`)]));
    const same = !!m.lines && m.lines.every((n, i) => n === mine[i]), save = button(m.lines ? 'Смени ја реченицата' : 'Запиши ме', () => this.f.send({ t: 'legacy', do: 'sign', v: mine }), 'btn go'); save.disabled = same; out.push(make('div', 'row', save, ...(m.lines ? [button('Тргни го моето име', () => this.f.send({ t: 'legacy', do: 'off' }), 'btn')] : [])));
    if (m.plaque.length) out.push(make('div', 'le-plaque', ...m.plaque.map((c) => make('p', '', carved(c))))); return [...out, ...this.turning()];
  }
  private turning(): Node[] {
    const level = townLevel(this.f.purse()), out: Node[] = [make('h3', '', 'Нова страница')]; if (level < PAGE.from) return this.turn ? [...out, make('p', '', `Пишуваш ${this.turn + 1}. страница. Следната може од ниво ${PAGE.from}, ако сакаш.`)] : [];
    if (!this.step) return [...out, make('p', '', 'Ако сакаш, почни пак од ниво 1, со сè што имаш. Никогаш не мора, и ништо не брза.'), button('Што останува, а што почнува пак?', () => { this.step = 1; this.f.redraw(); }, 'btn')];
    const list = (title: string, l: string[], cls: string) => make('div', cls, make('b', '', title), make('ul', '', ...l.map((t) => make('li', '', t)))), c = make('section', 'card le-ask', list('Останува', STAYS, 'le-stays'), list('Почнува пак', AGAIN, 'le-again'), make('small', '', 'Добиваш: втор прстен на значката и бројот на страницата до твоето име. Пари не добиваш. Назад нема.'));
    if (this.step === 1) c.append(make('div', 'row', button('Сакам нова страница', () => { this.step = 2; this.f.redraw(); }, 'btn go'), button('Ми е убаво и вака', () => { this.step = 0; this.f.redraw(); }, 'btn')));
    else {
      const e = make('input'), go = button('Отвори нова страница', () => { this.f.send({ t: 'legacy', do: 'page', v: this.word }); }, 'btn st-sure'), ok = () => { this.word = e.value; go.disabled = e.value.trim().toUpperCase() !== PAGE.word; }; e.type = 'text'; e.maxLength = 12; e.autocomplete = 'off'; e.value = this.word; e.placeholder = PAGE.word; e.setAttribute('aria-label', `Напиши ${PAGE.word}`); e.addEventListener('input', ok); e.addEventListener('keydown', (k) => k.stopPropagation()); ok();
      c.append(make('p', '', `Сигурно? Ова не се враќа назад. Напиши „${PAGE.word}“:`), make('div', 'row', e, go, button('Сепак не', () => { this.step = 0; this.word = ''; this.f.redraw(); }, 'btn')));
    }
    return [...out, c];
  }
}
