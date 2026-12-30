/** Hunger, thirst, the toilet and rest: four small bars under the health bar. */
import { NEEDS, PRESSING, type Needs } from '../shared/needs.js';
import './needs.css';

const ICONS = [
  'M7 2h1.500v7H10V2h1.500v7H13V2h1.500v8a3 3 0 0 1-2.500 3v9H9.500v-9A3 3 0 0 1 7 10ZM17 2c2 1 3 4 3 7s-1 4-1.500 4.200V22H16V2Z',
  'M12 2c4 5 7 8.500 7 12.500a7 7 0 0 1-14 0C5 10.500 8 7 12 2Z',
  'M5 2h5v9h10c0 4-2 6.500-5 7.500V22H8v-3.500C6 17 5 14.500 5 12Z',
  'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z',
];
/** What to say when it presses, when it cannot wait, and when somebody asks. */
const SAYS: [string, string, string][] = [
  ['Гладен си. Јади нешто.', 'Умираш од глад! Јади веднаш.', 'Јади: нарачај на маса во Пролет или купи нешто на базарот.'],
  ['Жеден си. Испиј нешто.', 'Сосема си дехидриран! Испиј нешто.', 'Пиј: нарачај на маса, или земи нешто за носење.'],
  ['Ти се оди во тоалет.', 'Веднаш во тоалет! Нема уште многу време.', 'Тоалет има во Пролет, зад шанкот.'],
  ['Уморен си. Седни малку.', 'Едвај стоиш на нозе. Седни.', 'Одмори се: седни на маса, на клупа или во кола. И кафето помага.'],
];
export class Body {
  now: Needs | null = null; private box = document.createElement('div'); private each: HTMLButtonElement[];
  /** asked: somebody touched one; `helps` says what is good for it. */
  constructor(asked: (need: number, helps: string) => void) {
    this.box.id = 'needs'; this.box.hidden = true; this.box.setAttribute('role', 'group'); this.box.setAttribute('aria-label', 'Потреби');
    this.each = ICONS.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><i></i>`; b.addEventListener('click', () => { b.blur(); asked(i, SAYS[i][2]); }); return b; });
    this.box.append(...this.each); document.querySelector('#health')!.after(this.box);
  }
  /** Gives what is worth telling: something begins to press, or cannot wait. */
  set(n: Needs): string | null {
    const was = this.now; this.now = n; this.box.hidden = false; let tip: string | null = null;
    n.forEach((v, i) => {
      const b = this.each[i], name = `${NEEDS[i]}: ${v} од 100`; b.style.setProperty('--full', `${v}%`); b.classList.toggle('half', v <= 50 && v > PRESSING); b.classList.toggle('low', v <= PRESSING); if (b.title !== name) { b.title = name; b.setAttribute('aria-label', name); }
      const before = was?.[i] ?? 100; if (v <= 0 && before > 0) tip = SAYS[i][1]; else if (v <= PRESSING && before > PRESSING) tip ??= SAYS[i][0];
    });
    return tip;
  }
}
