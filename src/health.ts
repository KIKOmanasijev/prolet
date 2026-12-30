/** The health bar under the money, and what it feels like to have little of it: a red edge that beats like the heart, blood on the glass, heavy legs; and the dark moment of a faint. */
import { FULL } from '../shared/health.js';
import './health.css';

const div = (id: string, into: Element) => { const e = document.createElement('div'); e.id = id; into.append(e); return e; };
/** From this part of the health on the edge shows, and from this one the heart is heard, the glass stays red and the legs are heavy. */
export const WEAK = 0.55, BAD = 0.25;
/** 0 to 1: how bad it is. */
export const badness = (part: number) => Math.max(0, Math.min(1, (WEAK - part) / (WEAK - 0.08)));
/** ms between two beats. */
export const beat = (part: number) => 1150 - 600 * badness(part);
export class Health {
  hp = FULL; private full = FULL;
  private box = document.createElement('div'); private now: HTMLElement; private was: HTMLElement; private text: HTMLElement;
  private hurt: HTMLElement; private dark: HTMLElement; private edge: HTMLElement; private glass = document.createElement('canvas'); private timer = 0; private drops = 0; private clear = 0;
  constructor(private heart: (loud: number) => void = () => {}) {
    this.box.id = 'health'; this.box.setAttribute('role', 'meter'); this.box.setAttribute('aria-label', 'Здравје'); this.box.setAttribute('aria-valuemin', '0'); 
    this.box.innerHTML = '<i class="was"></i><i></i><b></b>'; [this.was, this.now, this.text] = [...this.box.children] as HTMLElement[]; document.querySelector('#purse')!.after(this.box);
    this.edge = div('weak', document.body); this.glass.id = 'blood'; document.body.append(this.glass); this.hurt = div('hurt', document.body); this.dark = div('faint', document.body); this.set(FULL, FULL);
  }
  private get part() { return this.hp / this.full; }
  /** How fast the legs still are. */
  get pace() { return this.part <= BAD ? 0.85 : 1; }
  /** Gives how much it went down. */
  set(hp: number, full: number) {
    const less = Math.min(this.hp, full) - hp /* a shorter bar does not hurt */, part = hp / full; this.hp = hp; this.full = full; this.box.setAttribute('aria-valuemax', `${this.full}`);
    for (const e of [this.was, this.now]) e.style.transform = `scaleX(${part})`;
    this.text.textContent = `♥ ${hp} / ${full}`; this.box.setAttribute('aria-valuenow', `${hp}`); this.box.classList.toggle('half', part <= WEAK && part > BAD); this.box.classList.toggle('low', part <= BAD);
    if (less > 0) this.hurt.animate([{ opacity: Math.min(1, 0.35 + less / 45) }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
    if (less >= 6) this.bleed(Math.min(9, 1 + Math.floor(less / 6)));
    this.edge.style.opacity = `${(badness(part) * 0.85).toFixed(2)}`;
    if (part > BAD) this.dry(); else { clearTimeout(this.clear); this.clear = 0; if (!this.drops) this.bleed(3); this.glass.style.opacity = '1'; }
    if (part < WEAK && hp > 0) this.timer ||= window.setTimeout(() => this.beats(), 300); else { clearTimeout(this.timer); this.timer = 0; }
    return less;
  }
  private beats() {
    const bad = badness(this.part), d = beat(this.part); this.timer = 0; if (!bad) return;
    this.edge.animate([{ transform: 'scale(1.16)' }, { transform: `scale(${1.1 - 0.1 * bad})`, offset: 0.14 }, { transform: 'scale(1.12)', offset: 0.3 }, { transform: `scale(${1.12 - 0.07 * bad})`, offset: 0.4 }, { transform: 'scale(1.16)' }], { duration: d, easing: 'ease-out' });
    if (this.part <= BAD && !document.hidden) this.heart(0.25 + 0.45 * bad); this.timer = window.setTimeout(() => this.beats(), d);
  }
  /** Drops on the glass near the edges; some of them run down. */
  private bleed(n: number) {
    const g = this.glass, c = g.getContext('2d')!; if (!this.drops) { g.width = 960; g.height = Math.round((960 * innerHeight) / Math.max(1, innerWidth)); }
    const W = g.width, H = g.height, r = Math.random; this.drops += n;
    for (let i = 0; i < n; i++) {
      const side = r() < 0.5 ? 0 : 1, x = r() < 0.7 ? (side ? W - r() * W * 0.13 : r() * W * 0.13) : r() * W, y = x > W * 0.14 && x < W * 0.86 ? (r() < 0.6 ? r() * H * 0.08 : H - r() * H * 0.08) : r() * H, a = 9 + r() * 26, ink = `rgba(${84 + r() * 40}, ${2 + r() * 6}, ${8 + r() * 8}, `;
      c.fillStyle = `${ink}${0.62 + r() * 0.25})`; c.beginPath(); for (let k = 0; k <= 22; k++) { const t = (k / 22) * 6.283, q = a * (0.78 + r() * 0.34); c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } c.fill();
      for (let k = 0; k < 9; k++) { const t = r() * 6.283, d = a * (1.2 + r() * 2.4), q = a * (0.05 + r() * 0.16); c.beginPath(); c.ellipse(x + Math.cos(t) * d, y + Math.sin(t) * d, q * (1 + r()), q, t, 0, 7); c.fill(); }
      if (r() < 0.55) { const l = a * (1.5 + r() * 4), w = a * 0.16; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.5, y + l * 0.7, x - w * 0.8, y + l); c.arc(x, y + l, w * 0.95, Math.PI, 0, true); c.quadraticCurveTo(x + w * 0.4, y + l * 0.6, x + w, y); c.fill(); }
      c.fillStyle = 'rgba(255, 190, 180, .16)'; c.beginPath(); c.ellipse(x - a * 0.3, y - a * 0.35, a * 0.28, a * 0.12, -0.6, 0, 7); c.fill();
    }
    g.style.opacity = '1'; if (this.part > BAD) this.dry();
  }
  /** After a while the glass is clean again. */
  private dry() { if (!this.drops || this.clear) return; this.clear = window.setTimeout(() => { this.glass.style.opacity = '0'; this.clear = window.setTimeout(() => { this.clear = 0; this.drops = 0; this.glass.getContext('2d')!.clearRect(0, 0, this.glass.width, this.glass.height); }, 1600); }, 2500); }
  faint() { this.dark.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], 3200); }
}
