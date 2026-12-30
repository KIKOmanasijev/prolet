/** A round menu like in The Sims: slices with a picture and a word around whoever was picked. Keys, mouse and touch; nothing runs while it is closed. */
import './wheel.css';
import type { Canvas } from './canvas.js';

export interface Slice { icon?: Canvas; text: string; /** a few words more, shown under the wheel */ note?: string; /** why not now */ off?: string | null; /** another wheel */ sub?: () => Slice[]; run?: () => void }
const NS = 'http://www.w3.org/2000/svg', OUT = 160, IN = 56, MOST = 8;
const el = <K extends keyof SVGElementTagNameMap>(tag: K, at: Record<string, string | number>, ...kids: Node[]) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); e.append(...kids); return e; };
const urls = new WeakMap<Canvas, string>();
const picture = (c: Canvas) => { let u = urls.get(c); if (!u) urls.set(c, (u = c.toDataURL())); return u; };
/** At most two lines, broken at the space nearest the middle. */
function lines(text: string) { if (text.length <= 9 || !text.includes(' ')) return [text]; let best = 0; for (let i = 0; i < text.length; i++) if (text[i] === ' ' && Math.abs(i - text.length / 2) < Math.abs(best - text.length / 2)) best = i; return [text.slice(0, best), text.slice(best + 1)]; }

export class Wheel {
  private box = document.createElement('div'); private ring = el('svg', { viewBox: '-170 -170 340 340', role: 'menu', tabindex: -1 }); private under = document.createElement('p'); private form = document.createElement('form'); private input = document.createElement('input');
  private stack: { title: string; face?: Canvas; slices: Slice[] }[] = []; private at = -1; private parts: SVGGElement[] = []; private given: ((n: number) => void) | null = null; private closed?: () => void;
  private back: HTMLElement | null = null;
  constructor(parent: HTMLElement, private touch: boolean) {
    this.box.id = 'wheel'; this.box.hidden = true; this.under.id = 'wheel-note'; this.under.setAttribute('aria-live', 'polite'); this.form.className = 'panel'; this.form.hidden = true;
    this.input.type = 'text'; this.input.inputMode = 'numeric'; this.input.pattern = '[0-9]*'; this.input.maxLength = 5; this.input.autocomplete = 'off';
    const go = Object.assign(document.createElement('button'), { className: 'btn', textContent: 'Дај' }), no = Object.assign(document.createElement('button'), { className: 'btn small', type: 'button', textContent: 'Назад' }), label = document.createElement('label');
    label.append('Колку денари?', this.input); const row = document.createElement('div'); row.className = 'row'; row.append(go, no); this.form.append(label, row);
    const hub = document.createElement('div'); hub.id = 'wheel-hub'; hub.append(this.ring, this.under, this.form); this.box.append(hub); parent.append(this.box);
    this.box.addEventListener('pointerdown', (e) => { if (e.target === this.box || e.target === hub || e.target === this.ring) { e.preventDefault(); this.close(); } });
    this.box.addEventListener('contextmenu', (e) => e.preventDefault());
    no.addEventListener('click', () => this.amount(null));
    this.form.addEventListener('submit', (e) => { e.preventDefault(); const text = this.input.value.trim(), n = Number(text), give = this.given; if (!/^\d+$/.test(text) || n < 1) { this.input.select(); return; } this.close(); give?.(n); });
    this.input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.amount(null); } });
  }
  get open() { return !this.box.hidden; }

  /** x, y: where on the page; it moves in from the edges by itself. */
  show(title: string, face: Canvas | undefined, slices: Slice[], x: number, y: number, closed?: () => void) {
    this.close(); this.closed = closed; this.stack = [{ title, face, slices }]; this.box.hidden = false; this.back = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const hub = this.box.firstElementChild as HTMLElement, w = hub.offsetWidth / 2 + 6, h = hub.offsetHeight / 2 + 6;
    hub.style.left = `${Math.max(w, Math.min(innerWidth - w, x))}px`; hub.style.top = `${Math.max(h, Math.min(innerHeight - h, y))}px`;
    this.draw(true); this.ring.focus({ preventScroll: true });
  }
  close() { if (!this.open) return; this.box.hidden = true; this.form.hidden = true; this.ring.style.visibility = ''; this.input.blur(); this.given = null; this.stack = []; this.ring.replaceChildren(); if (this.back?.isConnected && this.back !== document.body) this.back.blur(); const f = this.closed; this.closed = undefined; f?.(); }
  /** A number of one's own; null: back to the slices. */
  amount(give: ((n: number) => void) | null) {
    this.given = give; this.form.hidden = !give; this.ring.style.visibility = give ? 'hidden' : ''; this.under.textContent = '';
    if (give) { this.input.value = ''; this.input.focus({ preventScroll: true }); } else { this.input.blur(); this.ring.focus({ preventScroll: true }); this.tell(); }
  }

  private get slices() { return this.stack.at(-1)?.slices ?? []; }
  private pick(i: number) {
    const s = this.slices[i]; if (!s) return;
    if (s.off) { this.at = i; return this.tell(); }
    if (s.sub) { this.stack.push({ title: s.text, slices: pages(s.sub()) }); return this.draw(true); }
    if (s.text === OTHER) return s.run?.(); // it stays for the number
    this.close(); s.run?.();
  }
  private up() { if (this.stack.length > 1) { this.stack.pop(); this.draw(true); } else this.close(); }
  /** True when the key was for the wheel. Walking keys close it and walk. */
  key(e: KeyboardEvent): boolean {
    if (!this.open || !this.form.hidden) return false;
    const n = this.slices.length, digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (digit) this.pick(Number(digit[1]) - 1);
    else if (e.code === 'ArrowRight' || e.code === 'ArrowDown' || (e.code === 'Tab' && !e.shiftKey)) this.move((this.at + 1) % n);
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp' || e.code === 'Tab') this.move((Math.max(0, this.at) + n - 1) % n);
    else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' || e.code === 'KeyE') { if (e.repeat) { /* still held from opening it */ } else if (this.at >= 0) this.pick(this.at); else if (e.code === 'KeyE') this.close(); }
    else if (e.code === 'Escape') this.close(); else if (e.code === 'Backspace') this.up(); else if (e.code === 'KeyG') { if (!e.repeat) this.close(); }
    else { if (/^Key[WASD]$/.test(e.code)) this.close(); return false; }
    e.preventDefault(); return true;
  }
  private move(i: number) { this.at = i; this.tell(); }
  private tell() {
    this.parts.forEach((g, i) => g.classList.toggle('at', i === this.at)); const s = this.slices[this.at];
    if (s) this.ring.setAttribute('aria-activedescendant', `slice-${this.at}`); else this.ring.removeAttribute('aria-activedescendant');
    this.under.textContent = s ? s.off ?? s.note ?? '' : ''; this.under.classList.toggle('no', !!s?.off);
  }
  private draw(fresh: boolean) {
    const top = this.stack.at(-1)!, n = top.slices.length, wide = (Math.PI * 2) / Math.max(n, 2), p = (a: number, r: number) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
    if (fresh) this.at = -1;
    this.ring.setAttribute('aria-label', top.title); this.ring.classList.remove('pop'); void this.ring.getBoundingClientRect(); this.ring.classList.add('pop');
    this.parts = top.slices.map((s, i) => {
      const mid = i * wide, a = mid - wide / 2, b = mid + wide / 2, big = wide > Math.PI - 0.01 ? 1 : 0, r = n > 6 ? 113 : 108, x = Math.sin(mid) * r, y = -Math.cos(mid) * r, words = lines(s.text);
      const g = el('g', { class: `slice${s.off ? ' off' : ''}`, role: 'menuitem', id: `slice-${i}`, 'aria-label': s.off ? `${s.text}: ${s.off}` : s.text, 'aria-disabled': String(!!s.off), ...(s.sub && { 'aria-haspopup': 'true' }) },
        el('path', { d: `M ${p(a, IN)} L ${p(a, OUT)} A ${OUT} ${OUT} 0 ${big} 1 ${p(b, OUT)} L ${p(b, IN)} A ${IN} ${IN} 0 ${big} 0 ${p(a, IN)} Z` }));
      if (s.icon) { const im = el('image', { x: x - 16, y: y - 25, width: 32, height: 32 }); im.setAttribute('href', picture(s.icon)); g.append(im); }
      words.forEach((w, j) => { const t = el('text', { x, y: y + (s.icon ? 21 : 6 - (words.length - 1) * 8) + j * 14 }); t.textContent = w; g.append(t); });
      if (s.sub) g.append(el('path', { class: 'more', d: `M ${p(mid - 0.05, OUT - 9)} L ${p(mid, OUT - 3)} L ${p(mid + 0.05, OUT - 9)}` }));
      if (!this.touch) { const k = el('text', { class: 'key', x: Math.sin(a + 0.16) * (OUT - 17), y: -Math.cos(a + 0.16) * (OUT - 17) + 4 }); k.textContent = String(i + 1); g.append(k); }
      g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.move(i); }); g.addEventListener('click', () => this.pick(i));
      return g;
    });
    const mid = el('g', { class: 'mid', role: 'menuitem', 'aria-label': this.stack.length > 1 ? 'Назад' : 'Затвори' }, el('circle', { r: IN - 5 }));
    if (top.face) { const im = el('image', { x: -24, y: -40, width: 48, height: 48 }); im.setAttribute('href', picture(top.face)); mid.append(im); }
    const name = el('text', { y: top.face ? 24 : this.stack.length > 1 ? -4 : 5 }); name.textContent = top.title.length > 11 ? `${top.title.slice(0, 10)}…` : top.title; mid.append(name);
    if (this.stack.length > 1) { const t = el('text', { class: 'key', y: 16 }); t.textContent = '< назад'; mid.append(t); }
    mid.addEventListener('click', () => this.up());
    this.ring.replaceChildren(...this.parts, mid); this.tell();
  }
}
/** The slice that asks for a number. */
export const OTHER = 'Друго…';
/** More than fit go on another wheel. */
function pages(all: Slice[]): Slice[] { return all.length <= MOST ? all : [...all.slice(0, MOST - 1), { text: 'Повеќе', sub: () => all.slice(MOST - 1) }]; }
