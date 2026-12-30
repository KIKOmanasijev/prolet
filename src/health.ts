/** The health bar under the money, the red edge when something hurts, and the dark moment of a faint. */
import { FULL } from '../shared/health.js';
import './health.css';

const div = (id: string, into: Element) => { const e = document.createElement('div'); e.id = id; into.append(e); return e; };
export class Health {
  hp = FULL; private full = FULL;
  private box = document.createElement('div'); private now: HTMLElement; private was: HTMLElement; private text: HTMLElement;
  private hurt: HTMLElement; private dark: HTMLElement;
  constructor() {
    this.box.id = 'health'; this.box.setAttribute('role', 'meter'); this.box.setAttribute('aria-label', 'Здравје'); this.box.setAttribute('aria-valuemin', '0'); 
    this.box.innerHTML = '<i class="was"></i><i></i><b></b>'; [this.was, this.now, this.text] = [...this.box.children] as HTMLElement[]; document.querySelector('#purse')!.after(this.box);
    this.hurt = div('hurt', document.body); this.dark = div('faint', document.body); this.set(FULL, FULL);
  }
  /** Gives how much it went down. */
  set(hp: number, full: number) {
    const less = this.hp - hp, part = hp / full; this.hp = hp; this.full = full; this.box.setAttribute('aria-valuemax', `${this.full}`);
    for (const e of [this.was, this.now]) e.style.transform = `scaleX(${part})`;
    this.text.textContent = `♥ ${hp} / ${full}`; this.box.setAttribute('aria-valuenow', `${hp}`); this.box.classList.toggle('half', part <= 0.55 && part > 0.25); this.box.classList.toggle('low', part <= 0.25);
    if (less > 0) this.hurt.animate([{ opacity: Math.min(1, 0.35 + less / 45) }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
    return less;
  }
  faint() { this.dark.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], 3200); }
}
