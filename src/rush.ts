/** Something sweet makes one very fast for a while. */
import { ITEMS, type ItemId } from '../shared/bag.js';
import './rush.css';

export const RUSH = { lasts: 30_000, times: 2 };
const SWEET: readonly ItemId[] = ['donut', 'ginger', 'floss'];
export const isSweet = (id: ItemId | undefined) => !!id && SWEET.includes(id);

export class Rush {
  private until = 0; private box?: HTMLElement; private bar?: HTMLElement; private text?: HTMLElement;
  /** One more starts the time anew; it does not add up. */
  eat(id: ItemId | undefined, now: number) { if (!isSweet(id)) return null; this.until = now + RUSH.lasts; return `${ITEMS[id!].name}! Super speed for ${RUSH.lasts / 1000} seconds`; }
  left(now: number) { return Math.max(0, this.until - now); }
  /** How many times faster than usual. */
  times(now: number) { return this.left(now) ? RUSH.times : 1; }
  stop() { this.until = 0; }
  draw(parent: HTMLElement, now: number) {
    const left = this.left(now); if (!left) { if (this.box && !this.box.hidden) this.box.hidden = true; return; }
    if (!this.box) { this.box = document.createElement('div'); this.box.id = 'rush'; this.bar = document.createElement('i'); this.text = document.createElement('b'); this.box.append(this.bar, this.text); parent.append(this.box); }
    this.box.hidden = false; this.bar!.style.transform = `scaleX(${(left / RUSH.lasts).toFixed(3)})`; const t = `Super speed ${Math.ceil(left / 1000)} s`; if (this.text!.textContent !== t) this.text!.textContent = t;
  }
}
