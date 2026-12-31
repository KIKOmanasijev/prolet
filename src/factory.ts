/** What only factories have, on their page: the night shift and the order for abroad. */
import { EXPORT, FACTORY, NIGHT } from '../shared/factory.js';
import type { Books } from '../shared/firms.js';
import { STAFF } from '../shared/partners.js';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const den = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'), days = (n: number) => (n === 1 ? '1 ден' : `${n} дена`);
export function factoryCards(b: Books, f: { level: number; here: boolean; night(): void; order(): void }): Node[] {
  const w = b.side.works; if (b.kind !== FACTORY || !w) return []; const button = (text: string, run: () => void, off = false) => { const e = make('button', 'btn small go', text); e.type = 'button'; e.disabled = off; e.addEventListener('click', () => { e.blur(); run(); }); return e; }, small = (t: string) => make('small', '', t), lock = (n: number) => make('small', 'lock', `Од ниво ${n}`);
  const left = STAFF.shifts - w.mine, night = make('section', 'card', make('b', '', '🌙 Ноќна смена'), small(`Од ${NIGHT.from} до ${NIGHT.to} часот работи секој што има дел. Плата како за секоја смена, и ${Math.round(NIGHT.extra * 100)} % додаток од фабриката.`));
  night.append(f.level < NIGHT.level ? lock(NIGHT.level) : left < 1 ? small('✓ Трите смени за денес се готови.') : !w.night ? small(`Почнува во ${NIGHT.from} часот.`) : f.here ? button(`Почни ноќна смена (уште ${left})`, f.night) : small('Се работи на самото место.'));
  const o = w.order, on = !!o && o.days > 0, ready = !!o && o.done >= EXPORT.shifts, order = make('section', `card${on && !ready ? ' on' : ''}`, make('b', '', '🚛 Нарачка за извоз'));
  if (on) { const bar = make('div', 'ten', ...Array.from({ length: EXPORT.shifts }, (_, i) => make('i', i < o.done ? 'me' : ''))); bar.style.gridTemplateColumns = `repeat(${EXPORT.shifts}, 1fr)`; order.append(bar, small(ready ? `✓ Испратена! Следната може за ${days(w.wait)}.` : `${o.done} од ${EXPORT.shifts} добри смени, уште ${days(o.days)}. Се бројат и дневните и ноќните, од сите што работат тука.`)); }
  else { order.append(small(`${EXPORT.shifts} добри смени за ${days(EXPORT.days)} носат околу ${den(EXPORT.left)} ден за фабриката. Ако не стигнете, ништо не се губи.`)); if (f.level < EXPORT.level) order.append(lock(EXPORT.level)); else order.append(b.side.lead ? button('Прифати нарачка', f.order) : small(`Ја прифаќа ${b.side.holders[0][0]}.`)); }
  return [make('h3', '', 'Во фабриката'), order, night];
}
