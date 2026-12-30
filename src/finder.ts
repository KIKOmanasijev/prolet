/** The photographer's camera: the button for it, and what is seen through it. Zooming is up to the picture of the town. */
import './finder.css';
import { GRADES, SHOT, type Grade } from '../shared/photo.js';
import { itemIcon } from './items.js';

export interface Camera { /** open or close: false when it cannot be used now */ ready(): boolean; shoot(timer: boolean): void; zoom(step: 1 | -1): void }
export class Finder {
  open = false; private look = 0; private box = document.createElement('div'); private white = document.createElement('div'); private button = document.createElement('button'); private read: HTMLOutputElement; private count: HTMLElement; private focus: HTMLElement; private timer = 0; private last = 0;
  constructor(private cam: Camera, touch: boolean) {
    const key = (k: string) => (touch ? '' : ` [${k}]`);
    Object.assign(this.button, { id: 's-cam', className: 'slot', type: 'button', hidden: true }); this.button.setAttribute('aria-label', 'Фотоапарат'); this.button.innerHTML = '<kbd>C</kbd><canvas width="16" height="16"></canvas>';
    this.button.querySelector('canvas')!.getContext('2d')!.drawImage(itemIcon('camera'), 0, 0); document.querySelector('#s-five')!.after(this.button);
    this.button.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.toggle(); });
    this.box.id = 'finder'; this.box.hidden = true; this.white.id = 'flash';
    this.box.innerHTML = `<div class="frame"><i></i><i></i><i></i><i></i><div class="focus"></div><output></output><div class="count"></div><div class="tools"><button type="button" class="btn" data-do="less" aria-label="Оддалечи">−</button><button type="button" class="btn" data-do="more" aria-label="Приближи">+</button><button type="button" class="btn" data-do="look">Филм${key('F')}</button><button type="button" class="btn shoot" data-do="shoot">Сликај${key('Space')}</button><button type="button" class="btn" data-do="timer">3, 2, 1${key('T')}</button><button type="button" class="btn" data-do="close">Затвори${key('C')}</button></div></div>`;
    this.read = this.box.querySelector('output')!; this.count = this.box.querySelector('.count')!; this.focus = this.box.querySelector('.focus')!; document.body.append(this.box, this.white);
    this.box.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-do]'); if (b) { b.blur(); this.act(b.dataset.do!); } });
  }
  get grade(): Grade { return GRADES[this.look]; }
  /** Only the photographer has the button. */
  offer(on: boolean) { if (this.button.hidden === on) this.button.hidden = !on; if (!on && this.open) this.close(); }
  toggle() { if (this.open) return this.close(); if (this.button.hidden || !this.cam.ready()) return; this.open = true; this.box.hidden = false; document.body.classList.add('finding'); this.paint(); }
  close() { this.open = false; this.box.hidden = true; clearInterval(this.timer); this.timer = 0; this.count.textContent = ''; document.body.classList.remove('finding'); this.paint(); }
  /** True when the key was for the camera. Walking and looking around still work. */
  key(code: string, repeat: boolean) {
    if (!this.open) return false;
    const what = ({ Space: 'shoot', Enter: 'shoot', KeyT: 'timer', KeyF: 'look', KeyC: 'close', Escape: 'close', Equal: 'more', NumpadAdd: 'more', Minus: 'less', NumpadSubtract: 'less' } as Record<string, string>)[code];
    if (what) { if (!repeat || what === 'more' || what === 'less') this.act(what); return true; }
    return !/^(Key[WASD]|Arrow\w+|Shift\w+)$/.test(code);
  }
  private act(what: string) {
    if (what === 'close') return this.close();
    if (what === 'more' || what === 'less') return this.cam.zoom(what === 'more' ? 1 : -1);
    if (what === 'look') { this.look = (this.look + 1) % GRADES.length; return this.paint(); }
    const now = performance.now(); if (this.timer || now - this.last < 900) return; this.last = now;
    if (what === 'shoot') return this.cam.shoot(false);
    let n = SHOT.timer / 1000; this.cam.shoot(true); this.count.textContent = String(n);
    this.timer = window.setInterval(() => { if (--n) { this.count.textContent = String(n); return; } clearInterval(this.timer); this.timer = 0; this.count.textContent = ''; this.last = performance.now(); this.cam.shoot(false); }, 1000);
  }
  private paint() { for (const c of document.querySelectorAll<HTMLElement>('#world, #game')) c.style.filter = this.open ? this.grade.css : ''; }
  /** What the little numbers say. people: how many are in the picture. */
  tell(zoom: number, people: number) { const t = `${this.grade.name}   ${zoom.toFixed(1)}×   ƒ1.8  1/250  ISO 400\n${people ? `${people} на сликата` : ''}`; if (this.read.textContent !== t) this.read.textContent = t; this.focus.classList.toggle('sharp', people > 0); }
  /** Somebody took a picture of me. */
  dazzle() { this.white.classList.remove('on'); void this.white.offsetWidth; this.white.classList.add('on'); }
}
