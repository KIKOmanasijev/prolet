/** On a phone: the small X in the top row that ends whatever one is in the middle of. Computers have E for it. */
import { GUITAR, ROD } from '../shared/bag.js';
import type { ClientMsg, Player } from '../shared/protocol.js';
import './leave.css';

export interface End { text: string; run: () => void }
type Mine = Pick<Player, 'table' | 'train' | 'oro' | 'leash' | 'hand' | 'sings'>;
/** What the X ends right now, the innermost first; null when there is nothing to end. */
export function endOf(p: Mine | undefined, table: number | null, football: boolean, does: { send(m: ClientMsg): void; gym(): void; oro(): void; football(): void }): End | null {
  if (football) return { text: 'Доста фудбал', run: does.football };
  if (p?.sings) return { text: 'Заврши на микрофонот', run: () => does.send({ t: 'stage', do: 'stop' }) };
  if (p?.train) return { text: 'Заврши', run: does.gym };
  if (p?.oro !== undefined) return { text: 'Излези од орото', run: does.oro };
  if (p?.hand === ROD) return { text: 'Прекини риболов', run: () => does.send({ t: 'fish', do: 'pull' }) };
  if (table !== null) return { text: 'Стани', run: () => does.send({ t: 'stand' }) };
  if (p?.leash) return { text: 'Пушти го Серџо', run: () => does.send({ t: 'leash', on: false }) };
  if (p?.hand === GUITAR) return { text: 'Остави ја гитарата', run: () => does.send({ t: 'hand', hand: 0 }) };
  return null;
}

export class Leave {
  private b = document.createElement('button'); private now: End | null = null; private words = document.createElement('span');
  constructor(private touch: boolean) {
    const x = document.createElement('i'); x.textContent = '✕'; x.setAttribute('aria-hidden', 'true'); this.b.id = 's-leave'; this.b.type = 'button'; this.b.className = 'slot'; this.b.hidden = true; this.b.append(x, this.words);
    this.b.addEventListener('click', () => { this.b.blur(); this.now?.run(); }); document.querySelector('#slot-name')?.before(this.b);
  }
  /** Every picture. */
  show(e: End | null) { this.now = this.touch ? e : null; const text = this.now?.text ?? ''; if (this.b.hidden === !text && this.words.textContent === text) return; this.b.hidden = !text; if (text) this.words.textContent = text; }
}
