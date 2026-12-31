/** My bag: what is in it and what it looks like, kept in this browser. The server keeps the money (jobs.ts); `coins` is what it said last. */
import { IDS, ITEMS, type Item, type ItemId } from '../shared/bag.js';
import { GIVABLE } from '../shared/together.js';
import type { Canvas } from './canvas.js';
import { itemIcon } from './items.js';

const FIRST: Partial<Record<ItemId, number>> = { laptop: 1, bank: 1, jacket: 1, umbrella: 1, guitar: 1, camera: 1, treat: 3, rocket: 3 };
const SLOTS = 18, MOST = 99, PURSE = 300; // denars
const $ = <E extends HTMLElement>(s: string) => document.querySelector(s) as E;
const count = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(max, v as number) : null);

export class Bag {
  has = new Map<ItemId, number>();
  coins = PURSE;
  /** The server counts what runs out: from then on only it changes those. */
  counted = false;
  private box = $('#bag');
  private told = '';
  /** `on`: worn, open or in the hand now. `face`: me, as I look now. */
  constructor(kept: unknown, private save: () => void, private use: (id: ItemId) => void, private on: (id: ItemId) => boolean, private face: () => Canvas) {
    const k = (kept && typeof kept === 'object' ? kept : {}) as { items?: Record<string, unknown>; coins?: unknown };
    for (const id of IDS) { const n = (ITEMS[id] as Item).n || !FIRST[id] ? count(k.items?.[id], MOST) ?? FIRST[id] ?? 0 : 1; if (n) this.has.set(id, n); }
    this.coins = count(k.coins, 1e6) ?? PURSE;
    $('#bag-close').addEventListener('click', () => this.show(false));
  }
  keep() { return { items: Object.fromEntries(this.has), coins: this.coins }; }
  get open() { return !this.box.hidden; }
  show(on: boolean) { this.told = ''; this.box.hidden = !on; this.draw(); }
  sync(items: Partial<Record<ItemId, number>>) { this.counted = true; for (const id of GIVABLE) { const n = count(items[id], MOST); if (n) this.has.set(id, n); else this.has.delete(id); } this.save(); this.draw(); }
  add(id: ItemId, n = 1) {
    if (this.counted && GIVABLE.includes(id)) return;
    this.has.set(id, Math.min(MOST, (this.has.get(id) ?? 0) + n)); this.save(); this.draw(); }
  take(id: ItemId) {
    if (this.counted && GIVABLE.includes(id)) return;
    const n = (this.has.get(id) ?? 0) - 1; if (n > 0) this.has.set(id, n); else this.has.delete(id); this.save(); this.draw(); }
  /** Why I cannot buy this, or null. */
  cannot(id: ItemId, price: number): string | null {
    if (!(ITEMS[id] as Item).n && this.has.has(id)) return 'Веќе имаш';
    return this.coins < price ? `Чини ${price} ден, а имаш ${this.coins}. Во градот има работа: допри ги парите под мапата.` : null;
  }
  private list() { return IDS.filter((id) => this.has.has(id)); }
  /** The number keys use the first nine. */
  pick(i: number) { const id = this.list()[i]; if (id) { this.use(id); this.draw(); } }

  draw() {
    if (!this.open) return;
    const me = $<HTMLCanvasElement>('#bag-me'), c = me.getContext('2d')!, im = this.face();
    c.imageSmoothingEnabled = false; c.clearRect(0, 0, me.width, me.height); c.drawImage(im, (me.width - im.width) >> 1, me.height - im.height);
    $('#bag-coins').textContent = `${this.coins} ден`;
    const items = this.list(), grid = $('#bag-grid'), held = document.activeElement?.parentElement === grid ? [...grid.children].indexOf(document.activeElement!) : -1;
    grid.replaceChildren(...Array.from({ length: Math.max(SLOTS, Math.ceil(items.length / 6) * 6) }, (_, i) => {
      const id = items[i];
      if (!id) return Object.assign(document.createElement('div'), { className: 'slot empty' });
      const b = document.createElement('button'), cv = document.createElement('canvas'), pic = itemIcon(id), n = this.has.get(id)!, item = ITEMS[id] as Item;
      b.type = 'button'; b.className = 'slot'; b.dataset.item = id; b.setAttribute('aria-label', item.n ? `${item.name}, ${n}` : item.name);
      b.classList.toggle('on', this.on(id)); b.setAttribute('aria-pressed', String(this.on(id)));
      cv.width = pic.width; cv.height = pic.height; cv.getContext('2d')!.drawImage(pic, 0, 0); b.append(cv);
      if (i < 9) b.append(Object.assign(document.createElement('kbd'), { textContent: `${i + 1}` }));
      if (item.n) b.append(Object.assign(document.createElement('i'), { textContent: `${n}` }));
      const tell = () => { this.told = `${item.name}: ${item.about}`; $('#bag-about').textContent = this.told; };
      b.addEventListener('pointerenter', tell); b.addEventListener('focus', tell);
      b.addEventListener('click', () => { tell(); this.use(id); this.draw(); });
      return b;
    }));
    if (held >= 0) (grid.children[held] as HTMLElement).focus({ preventScroll: true });
    $('#bag-about').textContent = this.told || 'Избери нешто за да го користиш, облечеш или земеш в рака.';
  }
}
