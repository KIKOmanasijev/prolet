/** The microphone is off until somebody wants it: an arrow at its button recommends to turn it on, and goes away by itself. */
import './nudge.css';

const LASTS = 40_000;
export class Nudge {
  private box = document.createElement('div'); private say = document.createElement('button'); private until = 0;
  /** buttons: where the arrow may point, whichever is on the screen. */
  constructor(parent: HTMLElement, private buttons: string[], key: string, on: () => void) {
    const no = Object.assign(document.createElement('button'), { type: 'button', className: 'no', textContent: 'X' }); no.setAttribute('aria-label', 'Не сега');
    this.box.id = 'nudge'; this.box.hidden = true; this.say.type = 'button'; this.say.textContent = `Микрофонот е исклучен. ${key ? `Притисни ${key}` : 'Допри тука'} за да зборуваш`;
    this.box.append(this.say, no, document.createElement('i')); parent.append(this.box);
    this.say.addEventListener('click', () => { this.hide(); on(); }); no.addEventListener('click', () => { no.blur(); this.hide(); });
  }
  show(now: number) { this.until = now + LASTS; }
  hide() { this.until = 0; this.box.hidden = true; }
  /** covered: a panel is open, so it waits. */
  place(now: number, covered: boolean) {
    if (!this.until) return; if (now > this.until) return this.hide();
    const at = covered ? undefined : this.buttons.map((b) => document.querySelector(b)!.getBoundingClientRect()).find((r) => r.width > 0);
    if (this.box.hidden === !!at) this.box.hidden = !at; if (!at) return;
    const w = this.box.offsetWidth, h = this.box.offsetHeight, mid = at.left + at.width / 2, x = Math.max(12, Math.min(innerWidth - w - 12, mid - w / 2)), under = at.top < innerHeight / 2;
    this.box.className = under ? 'under' : 'over'; this.box.style.left = `${x}px`; this.box.style.top = `${under ? at.bottom + 38 : at.top - h - 40}px`; this.box.style.setProperty('--at', `${mid - x - 3}px`);
  }
}
