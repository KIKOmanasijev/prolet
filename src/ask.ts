/** A small panel with choices: talking to the bartender, or the counter of a market stall. */
import type { Canvas } from './canvas.js';
export interface Choice { text: string; note?: string; icon?: Canvas; run: () => void; /** leave the panel open afterwards */ stay?: boolean }
const $ = <E extends HTMLElement>(s: string) => document.querySelector(s) as E;
export class Ask {
  private box = $('#ask');
  private choices: Choice[] = [];
  /** where it was opened; walking away closes it */ spot = { x: 0, y: 0 };
  constructor() { $('#ask-close').addEventListener('click', () => this.close()); }
  get open() { return !this.box.hidden; }
  close() { this.box.hidden = true; }
  show(title: string, text: string, face: HTMLElement | null, choices: Choice[], spot: { x: number; y: number }) {
    this.choices = choices; this.spot = { x: spot.x, y: spot.y };
    $('#ask-title').textContent = title; $('#ask-text').textContent = text; $('#ask-face').replaceChildren(...(face ? [face] : []));
    $('#ask-list').replaceChildren(...choices.map((q, i) => {
      const b = document.createElement('button'), t = document.createElement('span');
      b.type = 'button'; b.className = 'btn'; b.append(Object.assign(document.createElement('kbd'), { textContent: `${i + 1}` }));
      if (q.icon) { const cv = document.createElement('canvas'); cv.width = q.icon.width; cv.height = q.icon.height; cv.getContext('2d')!.drawImage(q.icon, 0, 0); b.append(cv); }
      t.append(Object.assign(document.createElement('b'), { textContent: q.text })); if (q.note) t.append(Object.assign(document.createElement('small'), { textContent: q.note })); b.append(t);
      b.addEventListener('click', () => { b.blur(); this.pick(i); });
      return b;
    }));
    this.box.hidden = false;
  }
  say(text: string) { $('#ask-text').textContent = text; }
  pick(i: number) { const q = this.choices[i]; if (!q || !this.open) return; if (!q.stay) this.close(); q.run(); }
}
