/** The season on the screen: a page of the career window with the short lists, my place, and the honours that stay. */
import './seasons.css';
import type { ClientMsg } from '../shared/protocol.js';
import { bestOf, groupName, honourText, LISTS, NEW, EARNED, PLACES, SEASON, seasonName, type SeasonTold, type Standings } from '../shared/seasons.js';
import { dayOf } from './when.js';

export interface Page { send(m: ClientMsg): void; /** something here changed */ redraw(): void; /** to this page */ go(): void; /** everything there is to do */ jobs(): void }
const den = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string | Node, run: () => void, cls = 'btn small') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const dateAt = (day: number) => { const d = new Date(day * 86_400_000); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
export const daysLeft = (n: number) => (n === 1 ? 'последен ден' : `уште ${n} дена`);
const CUPS = ['🥇', '🥈', '🥉'], much = (list: number, v: number) => (LISTS[list].unit === 'den' ? `${den(v)} ден` : v === 1 ? '1 поен' : `${den(v)} поени`);

/** The list where I am best, among those I am on. */
export function mineBest(lists: (Standings | null)[]): { list: number; s: Standings } | null { const l = lists.flatMap((s, list) => (s?.place ? [{ list, s }] : [])).sort((a, b) => a.s.place - b.s.place || b.s.of - a.s.of); return l[0] ?? null; }
/** One sentence: what is missing to the next place, or to the honour. */
export function chase(list: number, s: Standings): string {
  const least = LISTS[list].least; if (!s.place) return list === EARNED ? 'Првата плата те носи на листата.' : 'Првата ваква работа те носи на листата.';
  const i = s.rows.findIndex((r) => r[3]), up = s.rows[i - 1]; if (s.v < least && s.place <= SEASON.top) return `За почест фалат уште ${much(list, least - s.v)}.`;
  return up && up[0] < s.place ? `Уште ${much(list, up[2] - s.v + 1)} до местото на ${up[1]}.` : s.of > 1 ? (s.place === 1 ? 'На врвот си. Не гледај назад!' : 'Сте изедначени. Една работа одлучува.') : 'Засега само ти си тука. Доведи соперник!';
}

export class SeasonPage {
  private now: SeasonTold | null = null; private open = -1;
  constructor(private f: Page) {}
  see() { this.f.send({ t: 'season', do: 'see' }); }
  take(m: SeasonTold) { this.now = m; this.f.redraw(); }
  /** My best honour, for the frame around my badge. */
  get frame() { const b = this.now && bestOf(this.now.won); return b ? `won${b[2]}` : ''; }
  /** On the first page. */
  tile(): Node[] {
    const m = this.now; if (!m) return []; const best = mineBest(m.lists), b = button('', () => this.f.go(), 'btn st-tile se-tile');
    b.append(make('small', '', `${seasonName(m.n)} · ${daysLeft(m.left)}`), make('b', '', best ? `${best.s.place}. место` : 'Сите од нула'), make('span', '', best ? `${LISTS[best.list].icon} ${LISTS[best.list].name}` : 'Види каде можеш да бидеш на врвот')); return [b];
  }
  page(): Node[] {
    const m = this.now; if (!m) return [make('p', '', 'Се вчитува…')]; const out: Node[] = [], any = m.lists.some((s) => s?.place);
    out.push(make('section', 'st-head', make('div', 'st-big', make('b', '', String(m.left)), make('small', '', m.left === 1 ? 'последен ден' : 'дена до крајот')), make('div', '', make('strong', '', seasonName(m.n)), this.bar(1 - m.left / SEASON.days), make('small', '', `До ${dayOf(dateAt(m.last))}, на полноќ`))));
    out.push(make('p', any ? '' : 'tip', any ? 'Сите почнаа од нула. Поен е минута добра работа, а одличната носи повеќе.' : 'Сите почнаа од нула, и ти. Поен е минута добра работа, а одличната носи повеќе. Почни со што сакаш!'));
    m.lists.forEach((s, i) => { if (s) out.push(this.list(i, s, m)); }); if (!any) out.push(button('Каде има работа?', () => this.f.jobs(), 'btn'));
    out.push(make('small', '', `Првите тројца на секоја листа добиваат почест што останува засекогаш. Пари нема, а и никој ништо не губи: сè што имаш е твое и по сезоната.`));
    if (m.won.length) out.push(make('h3', '', 'Твои почести'), make('div', 'st-had', ...[...m.won].sort((a, b) => b[0] - a[0] || a[2] - b[2]).map((w) => make('span', '', `${CUPS[w[2] - 1] ?? '🏅'} ${honourText(w)}`))));
    if (m.was) { const l = m.was[1].flatMap((p, i) => (p && LISTS[i] ? [`${LISTS[i].name}: ${p}.`] : [])); if (l.length) out.push(make('small', '', `${seasonName(m.was[0])}, твои места: ${l.join(' · ')}`)); }
    if (m.hall.length) { out.push(make('h3', '', 'Плоча на сезоните')); for (const n of new Set(m.hall.map((h) => h[0]))) out.push(make('section', 'card', make('b', '', seasonName(n)), ...LISTS.flatMap((l, i) => { const w = m.hall.filter((h) => h[0] === n && h[1] === i); return w.length ? [make('small', '', `${l.icon} ${l.name}: ${w.map((h) => `${CUPS[h[2] - 1] ?? PLACES[h[2] - 1] ?? ''} ${h[3]}`).join('  ')}`)] : []; }))); }
    return out;
  }
  private bar(part: number) { const i = make('i', 'fill'); i.style.setProperty('--full', `${Math.round(Math.max(0, Math.min(1, part)) * 100)}%`); return i; }
  /** Closed: my place and what is missing. Open: the first ones and me. */
  private list(i: number, s: Standings, m: SeasonTold) {
    const l = LISTS[i], open = this.open === i, head = button('', () => { this.open = open ? -1 : i; this.f.redraw(); }, 'btn se-list'); head.setAttribute('aria-expanded', String(open));
    head.append(make('i', '', l.icon), make('span', '', make('b', '', l.name), make('small', '', open || !s.place ? l.about : chase(i, s))), make('strong', '', s.place ? `${s.place}. место` : '–'), make('small', 'se-v', s.place ? much(i, s.v) : s.of === 1 ? 'еден учесник' : s.of ? `${s.of} учесници` : 'слободно'));
    if (!open) return head; const c = make('section', 'se-open', head);
    if (i === EARNED) c.append(make('small', '', `Твојата група: ${groupName(m.group)}, по нивото на почетокот.`)); if (i === NEW) c.append(make('small', '', 'Само за луѓе што дојдоа оваа сезона, или малку пред неа.'));
    c.append(s.rows.length ? make('ol', 'st-list', ...s.rows.map(([p, name, v, me]) => make('li', me ? 'me' : '', make('i', '', `${p}.`), make('div', '', make('b', '', me ? `${name} (ти)` : name)), make('span', '', den(v))))) : make('p', '', 'Уште никој. Првото место чека.'), make('small', '', `${chase(i, s)} Почест има од ${much(i, l.least)} нагоре.`)); return c;
  }
}
