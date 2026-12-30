/** Food by phone, on the screen: what there is, whose hands it is in, and the question to whoever cooked it. */
import { CALLED, type FoodTold } from '../shared/acts.js';
import { FOODS, FOOD_PRICES } from '../shared/food.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import type { Ask } from './ask.js';

export interface Table { hud: HTMLElement; me: { x: number; y: number; car: number | null }; ask: Ask; coins(): number; send(m: ClientMsg): void; toast(text: string): void; still(): void; sound(what: 'new'): void }
type Mine = NonNullable<Extract<FoodTold, { on: unknown }>['on']>;
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
/** In words, short enough for the corner; `real`: a player has it. */
export function says(m: Mine): string {
  const by = m.who ?? '';
  return m.stage === 'cook' ? 'Кујната ја прочита нарачката' : m.stage === 'cooking' ? `${by} ти готви${m.real ? ', со свои раце' : ''}` : m.stage === 'courier' ? 'Готово! Се бара курир' : m.stage === 'way' ? `${by} ти ја носи` : `Те чека ${m.place}`;
}
const STEPS = ['cook', 'cooking', 'courier', 'way', 'door'];

export class Order {
  private mine: Mine | null = null; private chip = make('button', 'btn'); private text = make('span'); private bar = make('i'); private ask = make('section', 'panel'); private timer = 0;
  constructor(private f: Table) {
    const { chip, ask } = this; chip.id = 'meal-chip'; chip.type = 'button'; chip.hidden = true; chip.append(make('b', '', 'Храна'), this.text, this.bar); chip.addEventListener('click', () => { chip.blur(); this.open(); }); document.querySelector('#purse')!.after(chip); ask.id = 'carry'; ask.hidden = true; f.hud.append(ask);
  }
  reset() { this.chip.hidden = this.ask.hidden = true; this.mine = null; }
  open() {
    const { f, mine } = this; if (mine) return f.toast(`${FOODS[mine.food]} ${mine.place}: ${says(mine)}. Платено е.`); if (f.me.car !== null) return f.toast('Прво излези од колата, па нарачај'); f.still(); const coins = f.coins();
    f.ask.show('Нарачај храна', `Ја носат тука каде што стоиш. Достава: ${CALLED.fee} ден. Ако не стигне, парите ти се враќаат.`, null, [...FOODS.map((name, food) => { const den = FOOD_PRICES[food] + CALLED.fee; return { text: `${name}, ${den} ден`, note: coins < den ? `Имаш ${coins} ден` : 'Со достава', run: () => f.send({ t: 'food', do: 'order', food }) }; })], f.me);
  }
  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'food') return false; if ('carry' in m) { this.carry(m.carry); return true; }
    const was = this.mine, now = (this.mine = m.on); this.chip.hidden = !now; if (!now) return true; const words = says(now); this.text.textContent = words; this.chip.setAttribute('aria-label', `Нарачка: ${words}`); this.bar.style.setProperty('--full', `${(STEPS.indexOf(now.stage) + 1) * 20}%`);
    if (was?.stage !== now.stage) { this.f.sound('new'); if (!was) this.f.toast(`Нарачката е примена. Остани ${now.place}!`); } return true;
  }
  private carry(m: { name: string; place: string; food: number; ms: number }) {
    const { ask, f } = this, done = (d: 'carry' | 'no') => () => { f.send({ t: 'food', do: d }); if (d === 'no') ask.hidden = true; }, b = (text: string, run: () => void, cls = 'btn') => { const e = make('button', cls, text); e.type = 'button'; e.addEventListener('click', () => { e.blur(); run(); }); return e; };
    ask.replaceChildren(make('p', '', make('b', '', `${FOODS[m.food]} за ${m.name} е готово.`), ` Ќе ја однесеш и до врата, ${m.place}?`), make('div', 'row', b('Ја носам', () => { done('carry')(); setTimeout(() => f.send({ t: 'food', do: 'see' }), 300); }, 'btn go'), b('Нека оди курир', done('no')))); ask.hidden = false; f.sound('new'); clearTimeout(this.timer); this.timer = window.setTimeout(() => { ask.hidden = true; }, m.ms);
  }
  /** I am on the way with it, or it is somebody else's now. */
  left() { this.ask.hidden = true; }
}
