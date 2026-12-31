/** The rice field on the screen: seedlings above their holes, water up to the line, weeds to pull, and a sickle that must not meet a frog. */
import { BED, CROP, FLOW, handAt, HOLES, planted, reapGrade, STAGE_NAMES, STAGES, WET, waterGrade, type FieldStep, type FieldTask } from '../shared/field.js';
import type { Duty } from '../shared/trade.js';
import { thud } from './kitchen-art.js';
import { buzz, make, push, sheet, type Make, type Tools, type View } from './trade.js';

const splash: Make = (rate) => { let low = 0; const out = new Float32Array(Math.round(rate * 0.2)); for (let i = 0; i < out.length; i++) { const t = i / rate; low += (Math.random() * 2 - 1 - low) * 0.2; out[i] = low * Math.exp(-t * 16) * Math.min(1, t * 200); } return out; };
const swish: Make = (rate) => { let low = 0; const out = new Float32Array(Math.round(rate * 0.13)); for (let i = 0; i < out.length; i++) { const t = i / out.length, n = Math.random() * 2 - 1; low += (n - low) * 0.4; out[i] = (n - low) * 0.5 * Math.sin(t * Math.PI); } return out; };
const croak: Make = (rate) => { const out = new Float32Array(Math.round(rate * 0.3)); for (let i = 0; i < out.length; i++) { const t = i / rate; out[i] = Math.sin(t * 6.283 * (260 + 60 * Math.sin(t * 190))) * 0.6 * Math.max(0, Math.sin((t / 0.3) * Math.PI * 2 - 0.4)); } return out; };
const HOW: Record<FieldStep['k'], string> = { plant: 'Раката оди над браздата. Засади кога е над празна дупка.', water: 'Држи ја браната отворена и пушти точно на цртата.', weed: 'Искорни го плевелот со жолто цвеќе. Оризот нека остане!', reap: 'Поминувај со српот преку класјето. Внимавај на жабите!' };
const bedAt = (i: number): [number, number] => [24 + (i % BED.cols) * 38, 42 + Math.floor(i / BED.cols) * 42], cropAt = (i: number): [number, number] => [20 + (i % CROP.cols) * 32, 46 + Math.floor(i / CROP.cols) * 42];

export class FieldView implements View {
  readonly box = make('div'); private says = make('div', 'says'); private cv = make('canvas'); private side = make('div', 'side'); private steps = make('ol', 'steps'); private word = make('p', 'word'); private foot = make('div', 'side');
  private k!: FieldTask; private who = ''; private step = -1; /** when the hand or the water began, by my clock */ private t0 = 0; private pouring = false; private level = 0; private acted = 0; private cut = new Set<number>(); private sent = 0; private down = false; private slips = 0; private bad = -1; private badAt = -1e9; private key_ = '';
  constructor(private f: Tools) {
    this.box.append(this.says, make('div', 'play', this.cv, this.side)); this.side.append(this.steps, this.word, this.foot);
    const at = (e: PointerEvent): [number, number] => { const r = this.cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 200, ((e.clientY - r.top) / r.height) * 200]; };
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); this.down = true; this.touch(...at(e), true); }); this.cv.addEventListener('pointermove', (e) => { if (this.down) this.touch(...at(e), false); });
    window.addEventListener('pointerup', this.free); window.addEventListener('pointercancel', this.free); window.addEventListener('blur', this.free);
  }
  private free = () => { const was = this.down; this.down = false; if (!this.box.isConnected && !this.pouring) { window.removeEventListener('pointerup', this.free); window.removeEventListener('pointercancel', this.free); window.removeEventListener('blur', this.free); return; } this.stop(); if (was && this.now.k === 'reap') this.send(false); };
  private get now() { return this.k.now as FieldStep; }
  told(d: Duty) {
    if (d.c !== 'field' || !d.task) return; const now = performance.now(), fresh = this.step !== d.task.i; this.k = d.task; this.who = d.who ?? ''; const n = this.now;
    if (fresh) { this.step = d.task.i; this.pouring = false; this.level = 0; this.cut.clear(); this.slips = 0; this.key_ = ''; const last = d.task.grades.at(-1); this.word.className = 'word'; this.word.textContent = last === undefined ? '' : ['Одлично!', 'Добро.', 'Може и подобро.', 'Ова не успеа.'][last]; if (last !== undefined) this.word.classList.add(last > 1 ? 'bad' : 'good'); }
    if (n.k === 'plant' && (fresh || Math.abs(now - n.at - this.t0) > 400)) this.t0 = now - n.at; if (n.k === 'reap') n.left = n.left.filter((i) => !this.cut.has(i));
    if ((n.k === 'weed' || n.k === 'reap') && n.slips > this.slips) { this.slips = n.slips; if (n.k === 'reap') { this.f.sound('field croak', croak, 0.4); this.say('Квак! Жабата избега навредена.', true); buzz(80); } } this.fill();
  }
  private say(text: string, bad = false) { this.word.textContent = text; this.word.className = `word ${bad ? 'bad' : 'good'}`; }
  private fill() {
    const { k, f } = this, n = this.now, key = `${k.i}${n.k}`; if (key === this.key_) return; this.key_ = key; const kb = (t: string) => (f.touch ? [] : [make('kbd', '', t)]);
    this.says.replaceChildren(make('b', '', `${this.who}: `), make('span', '', HOW[n.k])); this.steps.replaceChildren(...k.steps.map((s, i) => make('li', i < k.i ? 'past' : i === k.i ? 'now' : '', STAGE_NAMES[STAGES.indexOf(s)])));
    this.foot.replaceChildren(...(n.k === 'plant' ? [push('act', () => this.plant(), 'Засади!', ...kb('Space'))] : n.k === 'water' ? [push('act', () => this.pour(), 'Држи отворено', ...kb('Space'))] : n.k === 'reap' ? [push('act go', () => this.send(true), 'Ожнеано!', ...kb('Enter'))] : []));
  }
  private touch(x: number, y: number, first: boolean) {
    const n = this.now, on = (l: number, at: (i: number) => [number, number], r: number) => { for (let i = 0; i < l; i++) { const [a, b] = at(i); if (Math.hypot(a - x, b - y) < r) return i; } return -1; };
    if (n.k === 'reap') { const i = on(CROP.cols * CROP.rows, cropAt, 16); if (i >= 0) this.reap(i); return; } if (!first) return;
    if (n.k === 'plant') this.plant(); else if (n.k === 'water') this.pour(); else { const i = on(BED.cols * BED.rows, bedAt, 21); if (i >= 0) this.pull(i); }
  }
  private plant() {
    const n = this.now, now = performance.now(); if (n.k !== 'plant' || now - this.acted < 180 || n.done.length >= HOLES) return; this.acted = now; const s = (now - this.t0) / 1000, p = planted(s, n.holes, n.done); this.f.press({ do: 'hit', s: Math.round(s * 1000) / 1000 }); n.done.push(p.i); n.hits.push(p.g);
    this.f.sound('field splash', splash, 0.4); buzz(p.g < 2 ? 20 : 60); this.say(['Право во дупка!', 'Добро седна.', 'Малку накриво.', 'Покрај дупката!'][p.g], p.g > 1);
  }
  private pour() { if (this.now.k !== 'water' || this.pouring || this.level) return; this.pouring = true; this.t0 = performance.now(); this.f.press({ do: 'down' }); }
  private stop() { const n = this.now; if (!this.pouring || n.k !== 'water') return; this.pouring = false; const s = (performance.now() - this.t0) / 1000; this.level = Math.min(1.1, s * FLOW); this.f.press({ do: 'up', s: Math.round(s * 1000) / 1000 }); if (waterGrade(this.level, n.line, n.ease) > 1) this.f.bad(); else this.f.good(); }
  private pull(i: number) {
    const n = this.now; if (n.k !== 'weed' || this.cut.has(i)) return; const ok = n.weeds.includes(i); this.f.press({ do: 'part', i }); if (!ok) { this.slips++; this.bad = i; this.badAt = performance.now(); this.f.bad(); return this.say('Ова беше ориз! Врати го в кал.', true); }
    this.cut.add(i); n.weeds = n.weeds.filter((q) => q !== i); this.f.sound('kitchen thud', thud, 0.3); buzz(15); this.say(n.weeds.length ? `Уште ${n.weeds.length}` : 'Чисто!');
  }
  private reap(i: number) { const n = this.now; if (n.k !== 'reap' || this.cut.has(i)) return; this.cut.add(i); n.left = n.left.filter((q) => q !== i); this.f.sound('field swish', swish, 0.35); buzz(8); if (!n.left.length || n.frogs.includes(i) || performance.now() - this.sent > 250) this.send(false); }
  private send(done: boolean) { const n = this.now; if (n.k !== 'reap') return; this.sent = performance.now(); if (this.cut.size) this.f.press({ do: 'wipe', o: [...this.cut] }); if (done && n.left.length) { this.f.press({ do: 'done' }); if (reapGrade(n.left.length, n.slips) > 1) this.f.bad(); } }
  key(code: string, down: boolean, again: boolean) {
    const n = this.now; if (code !== 'Space' && code !== 'Enter') return false; if (n.k === 'water') { if (down) { if (!again) this.pour(); } else this.stop(); } else if (down && !again) { if (n.k === 'plant') this.plant(); else if (n.k === 'reap') { if (code === 'Enter') this.send(true); else if (n.left.length) this.reap(n.left[0]); } else if (n.k === 'weed') this.pull(n.weeds[0]); } return true;
  }

  frame(now: number, calm: boolean) {
    if (!this.k) return; const c = sheet(this.cv), n = this.now; if (!c) return; const sway = (i: number) => (calm ? 0 : Math.sin(now / 700 + i * 1.7) * 2);
    const leaf = (x: number, y: number, h: number, color: string, i: number, wide = 1) => { c.strokeStyle = color; c.lineWidth = 2.6; for (const q of [-1, -0.4, 0.3, 1]) { c.beginPath(); c.moveTo(x + q * 2, y); c.quadraticCurveTo(x + q * 4 * wide, y - h * 0.6, x + q * 9 * wide + sway(i), y - h * (1 - Math.abs(q) * 0.25)); c.stroke(); } };
    c.fillStyle = '#8fc4e0'; c.fillRect(0, 0, 200, 34); c.fillStyle = '#6f8f6a'; c.beginPath(); c.moveTo(0, 34); c.lineTo(40, 16); c.lineTo(92, 30); c.lineTo(140, 12); c.lineTo(200, 34); c.fill(); c.fillStyle = '#6d4f33'; c.fillRect(0, 30, 200, 170); c.fillStyle = 'rgba(120,180,205,.28)'; for (let i = 0; i < 9; i++) c.fillRect(0, 40 + i * 19, 200, 7);
    if (n.k === 'plant') {
      const X = (v: number) => 14 + v * 172, y = 150, x = X(handAt((now - this.t0) / 1000)); c.fillStyle = '#5a3f28'; c.beginPath(); c.ellipse(100, y + 6, 96, 20, 0, 0, 7); c.fill();
      n.holes.forEach((h, i) => { const at = n.done.indexOf(i); c.fillStyle = '#2f2015'; c.beginPath(); c.ellipse(X(h), y, 11, 6, 0, 0, 7); c.fill(); if (at < 0) { c.strokeStyle = 'rgba(255,229,122,.9)'; c.lineWidth = 2; c.stroke(); } else leaf(X(h) + (n.hits[at] > 1 ? 7 : 0), y + 1, n.hits[at] > 2 ? 14 : 34, n.hits[at] > 1 ? '#a9a445' : '#6fc24a', i); });
      const drop = Math.max(0, 1 - (now - this.acted) / 170) * 26; c.save(); c.translate(x, 74 + drop); leaf(0, 34, 26, '#86d65a', 9, 0.7); c.fillStyle = '#e2ab84'; c.beginPath(); c.ellipse(0, 4, 13, 17, 0, 0, 7); c.fill(); c.fillStyle = '#3f6fae'; c.fillRect(-11, -36, 22, 28); c.fillStyle = '#d49a72'; for (const q of [-7, 0, 7]) { c.beginPath(); c.ellipse(q, 19, 3.6, 8, 0, 0, 7); c.fill(); } c.restore();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.setLineDash([3, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 112 + drop); c.lineTo(x, y); c.stroke(); c.setLineDash([]);
    } else if (n.k === 'water') {
      const v = this.pouring ? Math.min(1.1, ((now - this.t0) / 1000) * FLOW) : this.level, low = 184, high = 120, top = low - high * Math.min(1, v); c.fillStyle = '#5a3f28'; c.fillRect(0, 48, 200, 152); for (let i = 0; i < 7; i++) leaf(38 + i * 24, low, 72 + (i % 3) * 8, '#5faf45', i); c.fillStyle = 'rgba(74,150,196,.72)'; c.fillRect(22, top, 178, 200 - top); c.fillStyle = 'rgba(220,244,255,.6)'; c.fillRect(22, top, 178, 3);
      const y = low - high * n.line, w = WET[1] * n.ease * high; c.fillStyle = 'rgba(95,240,130,.3)'; c.fillRect(22, y - w, 178, w * 2); c.strokeStyle = '#ffe57a'; c.lineWidth = 4; c.beginPath(); c.moveTo(22, y); c.lineTo(200, y); c.stroke();
      c.fillStyle = '#8a6238'; c.fillRect(0, 38, 22, 162); const up = this.pouring ? 26 : 0; c.fillStyle = '#c49a62'; c.fillRect(3, 60 - up, 16, 60); c.fillStyle = '#6b4a2c'; c.fillRect(-1, 52 - up, 24, 9); if (this.pouring) { c.fillStyle = 'rgba(130,200,235,.9)'; c.beginPath(); c.moveTo(20, 96); c.quadraticCurveTo(46, 100, 50, top + 2); c.lineTo(34, top + 2); c.quadraticCurveTo(34, 112, 20, 114); c.fill(); }
    } else if (n.k === 'weed') {
      for (let i = 0; i < BED.cols * BED.rows; i++) { if (this.cut.has(i)) { const [x, y] = bedAt(i); c.fillStyle = '#4a3320'; c.beginPath(); c.ellipse(x, y + 14, 10, 4, 0, 0, 7); c.fill(); continue; } const [x, y] = bedAt(i), weed = n.weeds.includes(i), shake = this.bad === i && now - this.badAt < 400 ? Math.sin(now / 18) * 4 : 0;
        if (!weed) { leaf(x + shake, y + 16, 32, '#62b848', i); continue; } leaf(x, y + 16, 25, '#3f7d3a', i, 1.3); c.fillStyle = '#ffd83a'; for (const [a, b] of [[-6, -6], [5, -9], [0, 0]]) for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(x + a + sway(i) * 0.6 + Math.cos(q * 1.26) * 3, y + b + Math.sin(q * 1.26) * 3, 2.1, 0, 7); c.fill(); } }
    } else {
      for (let i = 0; i < CROP.cols * CROP.rows; i++) {
        const [x, y] = cropAt(i), frog = n.frogs.includes(i); if (this.cut.has(i) && !frog) { c.strokeStyle = '#c9a659'; c.lineWidth = 2.4; for (const q of [-5, 0, 5]) { c.beginPath(); c.moveTo(x + q, y + 18); c.lineTo(x + q, y + 11); c.stroke(); } continue; }
        if (!frog) { if (n.left.includes(i)) { leaf(x, y + 18, 36, '#dcae3c', i); c.fillStyle = '#f0cc62'; for (const q of [-1, 0, 1]) { c.beginPath(); c.ellipse(x + q * 8 + sway(i), y - 14 + Math.abs(q) * 5, 2.6, 5.5, q * 0.5, 0, 7); c.fill(); } } continue; }
        const hop = calm ? 0 : Math.max(0, Math.sin(now / 420 + i)) * 3; c.save(); c.translate(x, y + 8 - hop); c.fillStyle = '#3f9a3a'; c.beginPath(); c.ellipse(0, 2, 12, 9, 0, 0, 7); c.fill(); for (const q of [-1, 1]) { c.beginPath(); c.ellipse(q * 10, 8, 6, 3.5, q * 0.4, 0, 7); c.fill(); c.beginPath(); c.arc(q * 5, -6, 4.6, 0, 7); c.fill(); } c.fillStyle = '#fff'; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * 5, -7, 3, 0, 7); c.fill(); } c.fillStyle = '#16201a'; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * 5, -7, 1.5, 0, 7); c.fill(); } c.strokeStyle = '#1f5a24'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 6, 0.4, 2.7); c.stroke(); c.restore();
      }
    }
  }
}
