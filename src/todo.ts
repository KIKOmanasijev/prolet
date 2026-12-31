/** What there is to do in town, behind the money and J: a few rows at a time, by what one is in the mood for. */
import './todo.css';
import type { Purse } from '../shared/jobs.js';
import { glyph, type Glyph } from './phone.js';

const ICONS = {
  cup: 'M4 8h13v2h1.500a3 3 0 0 1 0 6h-1.900A5 5 0 0 1 12 19H9a5 5 0 0 1-5-5Zm13 4v2h1.200a1 1 0 0 0 0-2ZM7 3h1.500v3H7Zm4 0h1.500v3H11Z',
  box: 'M3 7.500 12 3l9 4.500v9L12 21l-9-4.500Zm2.500.7 6.500 3.200 6.500-3.200L12 5.200Zm-.5 2.300v4.800l6 3v-4.900Z',
  leaf: 'M20 3C10 3 4 8 4 14c0 1.500.4 2.800 1 4l-2 3 1.500 1 2.200-3.200C8 19.600 9.500 20 11 20c7 0 9.500-8 9-17ZM8 16c2-4 5-6.500 8-8-2.500 2.500-5 5-6.500 8.500Z',
  paw: 'M12 11.500c-3 0-6 3-6 6a2.700 2.700 0 0 0 4 2.200 4 4 0 0 1 4 0 2.700 2.700 0 0 0 4-2.200c0-3-3-6-6-6ZM4.800 8.500a2 2.500 0 1 0 0 5 2 2.500 0 0 0 0-5ZM9 3.500a2 2.700 0 1 0 0 5.400 2 2.700 0 0 0 0-5.400Zm6 0a2 2.700 0 1 0 0 5.400 2 2.700 0 0 0 0-5.400Zm4.200 5a2 2.500 0 1 0 0 5 2 2.500 0 0 0 0-5Z',
  shield: 'M12 2.500 20 5.500v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6Zm0 4-1.400 3H7.500l2.500 2.200-.9 3.300 2.900-1.900 2.900 1.900-.9-3.300 2.500-2.200h-3.100Z',
  laptop: 'M5 5h14a1 1 0 0 1 1 1v9.500H4V6a1 1 0 0 1 1-1Zm1 2v6.500h12V7ZM2 17h20v1a1.500 1.500 0 0 1-1.500 1.500h-17A1.500 1.500 0 0 1 2 18Z',
  pan: 'M8.500 7a6.500 6.500 0 0 1 6.300 5H22v2.500h-7.200A6.500 6.500 0 1 1 8.500 7Zm0 2.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  scissors: 'M6.500 3a3.500 3.500 0 1 0 2.300 6.100L10.700 11 8.800 12.900A3.500 3.500 0 1 0 10.900 15l1.500-1.500L20 21h2.500v-.500L10.900 9A3.500 3.500 0 0 0 6.500 3Zm0 2a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Zm0 9.500a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3ZM20 3l-6.300 6.300 1.500 1.500L22.500 3.500V3Z',
  wrench: 'M21 6.500 17.500 10 14 9l-1-3.500L16.500 2A6 6 0 0 0 9 9.500L2.700 15.800a2.500 2.500 0 0 0 0 3.500l2 2a2.500 2.500 0 0 0 3.500 0L14.500 15A6 6 0 0 0 21 6.500ZM6 17.500a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z',
  crate: 'M4 3h16l1.500 5H2.500Zm-1 6.500h18V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm6 2v2.500h6v-2.500Z',
  rice: 'M11 22V9.500C8 9.500 6 7.500 6 4.500c3 0 5 1.500 5.500 4 .3-3 2-5.500 5-6.500.5 4-1 7-4 8V13c.7-2.500 2.800-4 5.500-4 0 3.200-2.200 5.300-5.500 5.500V22ZM3 20h6v2H3Zm12 0h6v2h-6Z',
  fish: 'M2.500 12C5 7.500 8.500 6 12 6c3 0 5.200 1.600 6.500 3.500L22 7v10l-3.500-2.500C17.200 16.400 15 18 12 18c-3.500 0-7-1.500-9.500-6Zm5-2a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600Z',
  flag: 'M5 3h2v1h12l-2.500 4.500L19 13H7v8H5Z',
  spark: 'M12 2l1.800 6.200L20 10l-6.200 1.800L12 18l-1.800-6.200L4 10l6.200-1.800ZM19 15l.900 2.600 2.600.900-2.600.900L19 22l-.900-2.600-2.600-.900 2.600-.900ZM5 2.500l.700 2 2 .700-2 .700-.700 2-.700-2-2-.700 2-.700Z',
  camera: 'M8.500 5h7L17 7.500h3A1.500 1.500 0 0 1 21.500 9v9a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 18V9A1.500 1.500 0 0 1 4 7.500h3Zm3.500 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 2.200a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600Z',
  moon: 'M14.500 3A9.200 9.200 0 1 0 21 14.800 7.600 7.600 0 0 1 14.500 3ZM4.500 3l.8 1.900 1.900.8-1.900.8-.8 1.900-.8-1.900-1.900-.8 1.900-.8Z',
  coins: 'M12 4c4.500 0 8 1.300 8 3s-3.500 3-8 3-8-1.300-8-3 3.500-3 8-3ZM4 10c1.600 1.300 4.600 2 8 2s6.400-.7 8-2v2.500c0 1.700-3.500 3-8 3s-8-1.300-8-3Zm0 5.500c1.600 1.300 4.600 2 8 2s6.400-.7 8-2V17c0 1.700-3.500 3-8 3s-8-1.300-8-3Z',
};
type Icon = keyof typeof ICONS | Glyph;
export interface Row { icon: Icon; name: string; /** a few words */ about: string; /** what it brings, or how far one is */ tag?: string; /** opens at this level */ from?: number; /** my own career */ mine?: boolean; run: () => void }
export type Group = 'work' | 'fun' | 'town';
export interface Sheet {
  level: number; title: string; coins: number; /** to the next level, 0 to 1 */ part: number; left: string; face: HTMLElement | null; bills: NonNullable<Purse['bills']>;
  /** what I am doing now, and the way out */ job: { name: string; stop: () => void } | null; rows: Record<Group, Row[]>; career: () => void; pay: () => void;
}
const NAMES: Record<Group, string> = { work: 'Работа', fun: 'Забава', town: 'Град' };
const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
/** Some bills are older than the Macedonian texts. */
export const billed = (what: string) => what.replace(/^Your car was towed$/, 'Пајакот ти ја однесе колата').replace(/^You fled from the police$/, 'Бегство од полиција').replace(/^Parking ticket(, )?/, 'Казна за паркинг$1');

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const press = (cls: string, run: () => void, ...inside: (string | Node)[]) => { const b = make('button', cls, ...inside); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
function picture(name: Icon) {
  if (!(name in ICONS)) return glyph(name as Glyph); const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICONS[name as keyof typeof ICONS]); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
}

export class Todo {
  private box = make('dialog', 'panel'); private group: Group = 'work'; private now: (() => Sheet | null) | null = null;
  constructor() {
    const { box } = this; box.id = 'todo'; box.tabIndex = -1; box.setAttribute('aria-label', 'Што да правам?'); document.body.append(box);
    box.addEventListener('click', (e) => { if (e.target === box) this.close(); }); // beside it
    box.addEventListener('keydown', (e) => { if (e.code === 'KeyJ' && !e.repeat) { e.preventDefault(); e.stopPropagation(); this.close(); } });
  }
  get open() { return this.box.open; }
  close() { this.box.close(); }
  show(now: () => Sheet | null, group: Group = this.group) { this.now = now; this.group = group; this.draw(); if (!this.box.open) this.box.showModal(); this.box.focus(); }
  private draw() {
    const s = this.now?.(); if (!s) return; const go = (run: () => void) => () => { this.close(); run(); };
    const fill = make('i', 'fill'); fill.style.setProperty('--full', `${Math.round(s.part * 100)}%`);
    const me = press('me', go(s.career), ...(s.face ? [make('span', 'face', s.face)] : []), make('span', 'who', make('b', '', `Ниво ${s.level}`), make('small', '', s.title), fill, make('small', 'left', s.left)), make('span', 'more', 'Кариера ›'));
    const head = make('header', '', me, make('strong', 'den', `${den(s.coins)} ден`)), top: Node[] = [head];
    if (s.bills.length) top.push(make('section', 'strip owes', make('span', '', make('b', '', `${s.bills.length === 1 ? 'Неплатена сметка' : `Неплатени сметки: ${s.bills.length}`}`), make('small', '', s.bills.slice(0, 2).map((b) => billed(b.what)).join(', ') + (s.bills.length > 2 ? '…' : ''))), press('btn pay', go(s.pay), `Плати ${den(s.bills.reduce((a, b) => a + b.den, 0))} ден`)));
    if (s.job) top.push(make('section', 'strip busy', make('span', '', make('small', '', 'Сега работиш'), make('b', '', s.job.name)), press('btn', go(s.job.stop), 'Доста за денес')));
    const tabs = make('nav', '', ...(Object.keys(NAMES) as Group[]).map((g) => { const b = press('btn small', () => { this.group = g; this.draw(); this.box.focus(); }, NAMES[g]); b.setAttribute('aria-pressed', String(g === this.group)); return b; }));
    const list = make('div', 'rows', ...s.rows[this.group].map((r) => {
      const shut = r.from !== undefined && s.level < r.from, tag = shut ? `од ниво ${r.from}` : r.tag, b = press(`row${shut ? ' shut' : ''}${r.mine ? ' mine' : ''}`, shut ? () => {} : go(r.run), make('span', 'icon', picture(r.icon)), make('span', 'what', make('b', '', r.name), make('small', '', r.about)), ...(tag ? [make('span', 'brings', tag)] : [])); b.disabled = shut; return b;
    }));
    this.box.replaceChildren(...top, tabs, list, press('btn', () => this.close(), 'Затвори'));
  }
}
