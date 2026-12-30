/** The workshop on the screen: mud to wipe, nuts to tighten crosswise, a needle to stop, a fault to find, oil to pour. */
import { BLOWS, blowGrade, GREEN, MUD, NAMES, needle, NUTS, nutFits, OILED, oilGrade, PARTS, POUR, SPOTS, type MechanicTask, type Step } from '../shared/mechanic.js';
import type { Duty } from '../shared/trade.js';
import { bump } from './effects.js';
import { thud } from './kitchen-art.js';
import { buzz, make, push, sheet, type Make, type Tools, type View } from './trade.js';

const ratchet: Make = (rate) => { const out = new Float32Array(Math.round(rate * 0.34)); for (let i = 0; i < out.length; i++) { const t = i / rate, k = (t * 22) % 1; out[i] = 0.5 * Math.exp(-k * 9) * Math.sin(t * 6.283 * 1450) * Math.min(1, (0.34 - t) * 12); } return out; };
const wet: Make = (rate) => { let low = 0; const out = new Float32Array(Math.round(rate * 0.16)); for (let i = 0; i < out.length; i++) { const t = i / rate; low += (Math.random() * 2 - 1 - low) * 0.3; out[i] = low * 0.8 * Math.sin((t / 0.16) * Math.PI); } return out; };
const PAINT = ['#c0392b', '#2e6fbf', '#e4dfd2', '#3f8f4a', '#33364a', '#d98e2b', '#8d8f99', '#7b2f36', '#1f9a9a', '#e9e4d8', '#4a6fd0', '#2b2230'];
const nutAt = (i: number): [number, number] => { const a = -Math.PI / 2 + (i * Math.PI * 2) / NUTS; return [100 + Math.cos(a) * 36, 100 + Math.sin(a) * 36]; };
const spotAt = (i: number): [number, number] => [32 + (i % MUD.cols) * 27, 74 + Math.floor(i / MUD.cols) * 32];

export class MechanicView implements View {
  readonly box = make('div'); private says = make('div', 'says'); private cv = make('canvas'); private side = make('div', 'side'); private steps = make('ol', 'steps'); private word = make('p', 'word'); private foot = make('div', 'side');
  private k!: MechanicTask; private who = ''; private real = false; private step = -1; /** when the needle began, by my clock; when the oil did */ private t0 = 0; private pouring = false; private level = 0; private acted = 0; private struck = -1e9; private spun: number[] = []; private wiped = new Set<number>(); private sent = 0; private down = false; private wrong = -1; private wrongAt = 0; private slips = 0; private key_ = '';
  constructor(private f: Tools) {
    this.box.append(this.says, make('div', 'play', this.cv, this.side)); this.side.append(this.steps, this.word, this.foot);
    const at = (e: PointerEvent): [number, number] => { const r = this.cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 200, ((e.clientY - r.top) / r.height) * 200]; };
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); this.down = true; this.touch(...at(e), true); }); this.cv.addEventListener('pointermove', (e) => { if (this.down || e.pointerType === 'mouse') this.touch(...at(e), false); });
    window.addEventListener('pointerup', this.free); window.addEventListener('pointercancel', this.free); window.addEventListener('blur', this.free);
  }
  private free = () => { this.down = false; if (!this.box.isConnected && !this.pouring) { window.removeEventListener('pointerup', this.free); window.removeEventListener('pointercancel', this.free); window.removeEventListener('blur', this.free); return; } this.stop(); };
  private get now() { return this.k.now as Step; }
  told(d: Duty) {
    if (d.c !== 'mechanic' || !d.task) return; const now = performance.now(), fresh = this.step !== d.task.i; this.k = d.task; this.who = d.who ?? ''; this.real = !!d.real; const n = this.now;
    if (fresh) { this.step = d.task.i; this.pouring = false; this.level = 0; this.spun = []; this.wiped.clear(); this.slips = 0; this.key_ = ''; this.word.className = 'word'; const last = d.task.grades.at(-1); this.word.textContent = last === undefined ? '' : ['Одлично!', 'Добро.', 'Може и подобро.', 'Ова не успеа.'][last]; if (last !== undefined) this.word.classList.add(last > 1 ? 'bad' : 'good'); }
    if (n.k === 'dents' && (fresh || Math.abs(now - n.at - this.t0) > 400)) this.t0 = now - n.at; if (n.k === 'wash') n.mud = n.mud.filter((i) => !this.wiped.has(i));
    if (n.k === 'nuts' && n.slips > this.slips) { this.slips = n.slips; this.f.bad(); this.say('Не соседната! Оди накрст, преку цело тркало.', true); } this.fill();
  }
  private say(text: string, bad = false) { this.word.textContent = text; this.word.className = `word ${bad ? 'bad' : 'good'}`; }
  private fill() {
    const { k, f } = this, n = this.now, key = [k.i, n.k, n.k === 'fault' ? n.off.join() : '', this.pouring].join('|'); if (key === this.key_) return; this.key_ = key; const kb = (t: string) => (f.touch ? [] : [make('kbd', '', t)]);
    const HOW: Record<Step['k'], string> = { wash: 'Поминувај со крпата по калта, додека не светне.', nuts: 'Затегни ги сите пет: секогаш преку, никогаш соседната.', dents: `Удри кога иглата е во зелено, ${BLOWS} пати.`, fault: 'Послушај што вели и покажи го делот.', oil: 'Држи и тури масло, пушти точно на цртата.' };
    this.says.replaceChildren(make('b', this.real ? 'real' : '', `${this.who}${k.price ? ' чека во колата' : ''}: `), n.k === 'fault' ? make('span', 'wish', `„${n.say}“`) : make('span', '', HOW[n.k])); if (n.k === 'fault' && !this.word.textContent) this.word.textContent = HOW.fault;
    this.steps.replaceChildren(...k.steps.map((s, i) => make('li', i < k.i ? 'past' : i === k.i ? 'now' : '', NAMES[s]))); this.cv.hidden = false;
    if (n.k === 'wash') this.foot.replaceChildren(push('act go', () => this.send(true), 'Готово!', ...kb('Enter')));
    else if (n.k === 'dents') this.foot.replaceChildren(push('act', () => this.hit(), 'Удри!', ...kb('Space')));
    else if (n.k === 'oil') { const b = push('act', () => this.pour(), 'Држи и тури', ...kb('Space')); this.foot.replaceChildren(b); }
    else if (n.k === 'fault') this.foot.replaceChildren(make('div', 'parts', ...n.parts.map((p, i) => { const off = n.off.includes(p), b = push(off ? 'off' : '', () => { if (!off) f.press({ do: 'part', i: p }); }, PARTS[p], ...kb(String(i + 1))); b.disabled = off; return b; }))); else this.foot.replaceChildren();
    if (n.k === 'fault' && n.off.length) { this.f.bad(); this.say(`${PARTS[n.off.at(-1)!]}? Не, тоа е во ред.`, true); }
  }
  private touch(x: number, y: number, first: boolean) {
    const n = this.now; if (n.k === 'wash') { const hit = n.mud.filter((i) => { const [a, b] = spotAt(i); return Math.hypot(a - x, b - y) < 17; }); if (hit.length) this.wipe(hit); return; } if (!first) return;
    if (n.k === 'nuts') { const i = [0, 1, 2, 3, 4].find((q) => { const [a, b] = nutAt(q); return Math.hypot(a - x, b - y) < 17; }); if (i !== undefined) this.nut(i); } else if (n.k === 'dents') this.hit(); else if (n.k === 'oil') this.pour();
  }
  private wipe(l: number[]) { const n = this.now; if (n.k !== 'wash') return; for (const i of l) this.wiped.add(i); n.mud = n.mud.filter((i) => !this.wiped.has(i)); this.f.sound('mechanic wet', wet, 0.25); if (!n.mud.length || performance.now() - this.sent > 250) this.send(false); }
  private send(done: boolean) { this.sent = performance.now(); const n = this.now; if (n.k !== 'wash') return; if (this.wiped.size) this.f.press({ do: 'wipe', o: [...this.wiped] }); if (done && n.mud.length) this.f.press({ do: 'done' }); }
  private nut(i: number) { const n = this.now; if (n.k !== 'nuts' || n.done.includes(i)) return; const ok = nutFits(n.done, i); this.f.press({ do: 'nut', i }); if (!ok) { this.wrong = i; this.wrongAt = performance.now(); return; } n.done.push(i); this.spun[i] = performance.now(); this.f.sound('mechanic ratchet', ratchet, 0.3); buzz(20); this.word.textContent = ''; }
  private hit() {
    const n = this.now, now = performance.now(); if (n.k !== 'dents' || now - this.acted < 350 || n.hits.length >= BLOWS) return; this.acted = this.struck = now; const s = (now - this.t0) / 1000, g = blowGrade(s, n.mids[n.hits.length]);
    this.f.press({ do: 'hit', s: Math.round(s * 1000) / 1000 }); this.f.sound(g < 2 ? 'mechanic hit' : 'mechanic miss', g < 2 ? thud : bump, 0.45); buzz(g < 2 ? 20 : 70); this.say(['Право во средина!', 'Добар удар.', 'Малку настрана.', 'Промаши!'][g], g > 1);
  }
  private pour() { if (this.now.k !== 'oil' || this.pouring || this.level) return; this.pouring = true; this.t0 = performance.now(); this.f.press({ do: 'down' }); this.fill(); }
  private stop() { const n = this.now; if (!this.pouring || n.k !== 'oil') return; this.pouring = false; const s = (performance.now() - this.t0) / 1000; this.level = Math.min(1.1, s * POUR); this.f.press({ do: 'up', s: Math.round(s * 1000) / 1000 }); if (oilGrade(this.level, n.line) > 1) this.f.bad(); else this.f.good(); }
  key(code: string, down: boolean, again: boolean) {
    const n = this.now, i = Number(/^Digit([1-5])$/.exec(code)?.[1] ?? 0) - 1; if (i >= 0) { if (down && !again) { if (n.k === 'nuts') this.nut(i); else if (n.k === 'fault' && n.parts[i] !== undefined && !n.off.includes(n.parts[i])) this.f.press({ do: 'part', i: n.parts[i] }); } return true; }
    if (code !== 'Space' && code !== 'Enter') return false; if (n.k === 'oil') { if (down) { if (!again) this.pour(); } else this.stop(); } else if (down && n.k === 'wash') { if (code === 'Enter') { if (!again) this.send(true); } else if (n.mud.length && !again) this.wipe([n.mud[0]]); } else if (down && !again && n.k === 'dents') this.hit(); return true;
  }

  frame(now: number, calm: boolean) {
    if (!this.k) return; const c = sheet(this.cv), n = this.now, paint = PAINT[this.k.car % PAINT.length]; if (!c) return;
    c.fillStyle = '#39405f'; c.fillRect(0, 0, 200, 200); c.fillStyle = '#2b3049'; c.fillRect(0, 160, 200, 40); const box = (x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    if (n.k === 'wash' || n.k === 'dents' || n.k === 'fault') { // a car from the side
      c.fillStyle = paint; box(6, 58, 188, 100, 16); c.fill(); c.fillStyle = '#9fc4dc'; box(26, 18, 148, 46, 18); c.fill(); c.strokeStyle = paint; c.lineWidth = 9; c.stroke(); c.beginPath(); c.moveTo(100, 20); c.lineTo(100, 62); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(100, 62); c.lineTo(100, 154); c.stroke(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(112, 78, 20, 5); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(14, 66, 172, 6);
      for (const x of [40, 160]) { c.fillStyle = '#16171c'; c.beginPath(); c.arc(x, 162, 25, 0, 7); c.fill(); c.fillStyle = '#aab0ba'; c.beginPath(); c.arc(x, 162, 13, 0, 7); c.fill(); }
    }
    if (n.k === 'wash') {
      for (const i of n.mud) { const [x, y] = spotAt(i); c.fillStyle = '#5a3d22'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(x + Math.cos(q * 2.4 + i) * 8, y + Math.sin(q * 2.4 + i) * 7, 6 + ((i * 7 + q * 5) % 5), 0, 7); c.fill(); } c.fillStyle = '#7a5733'; c.beginPath(); c.arc(x - 2, y - 2, 4, 0, 7); c.fill(); }
      if (!calm) for (let i = 0; i < SPOTS; i++) if (this.wiped.has(i)) { const [x, y] = spotAt(i), a = 0.4 + 0.4 * Math.sin(now / 300 + i); c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke(); }
    } else if (n.k === 'nuts') {
      c.fillStyle = '#15161b'; c.beginPath(); c.arc(100, 100, 94, 0, 7); c.fill(); c.strokeStyle = '#2c2e36'; c.lineWidth = 5; c.setLineDash([9, 8]); c.beginPath(); c.arc(100, 100, 87, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = '#aeb5c0'; c.beginPath(); c.arc(100, 100, 66, 0, 7); c.fill(); c.fillStyle = '#7d8592'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + ((i + 0.5) * Math.PI * 2) / 5; c.beginPath(); c.ellipse(100 + Math.cos(a) * 46, 100 + Math.sin(a) * 46, 10, 15, a + Math.PI / 2, 0, 7); c.fill(); } c.fillStyle = '#4b515c'; c.beginPath(); c.arc(100, 100, 13, 0, 7); c.fill();
      const last = n.done.at(-1); for (let i = 0; i < NUTS; i++) {
        const [x, y] = nutAt(i), on = n.done.includes(i), t = (now - (this.spun[i] ?? -1e9)) / 340, bad = this.wrong === i && now - this.wrongAt < 400; c.save(); c.translate(x + (bad ? Math.sin(now / 18) * 3 : 0), y); c.rotate(t < 1 && !calm ? t * 6.3 : 0); c.beginPath(); for (let q = 0; q < 6; q++) c.lineTo(Math.cos((q * Math.PI) / 3) * 13, Math.sin((q * Math.PI) / 3) * 13); c.closePath(); c.fillStyle = bad ? '#ff8674' : on ? '#5fd07a' : '#e9b949'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#22252d'; c.stroke(); c.restore();
        c.fillStyle = '#1c1420'; c.font = '700 13px "Rubik Variable", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(on ? '✓' : this.f.touch ? '' : String(i + 1), x, y + 1); if (i === last) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 18, 0, 7); c.stroke(); }
      }
    } else if (n.k === 'dents') {
      const i = Math.min(BLOWS - 1, n.hits.length), deep = 1 - n.hits.length / BLOWS, hop = Math.max(0, 1 - (now - this.struck) / 180); c.fillStyle = `rgba(0,0,0,${0.12 + 0.3 * deep})`; c.beginPath(); c.ellipse(64, 112, 14 + 20 * deep, 9 + 14 * deep, 0.3, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(66, 114, 16 + 20 * deep, 10 + 14 * deep, 0.3, 0.2, 2.4); c.stroke();
      c.save(); c.translate(116, 132 - hop * 4); c.rotate(-0.5 - hop * 0.7); c.fillStyle = '#9a6d42'; c.fillRect(-4, -4, 8, 52); c.fillStyle = '#5b616d'; c.fillRect(-20, -16, 40, 15); c.restore();
      // The scale: green in the middle of its zone
      c.fillStyle = 'rgba(16,13,30,.92)'; box(8, 6, 184, 40, 10); c.fill(); const X = (v: number) => 100 + v * 80, mid = n.mids[i], zone = (w: number, s: string) => { const a = Math.max(-1, mid - w), b = Math.min(1, mid + w); c.fillStyle = s; c.fillRect(X(a), 14, X(b) - X(a), 24); }; c.fillStyle = '#7a2f2c'; c.fillRect(X(-1), 14, 160, 24); zone(GREEN[2], '#c98a24'); zone(GREEN[1], '#7fbf5a'); zone(GREEN[0], '#37e06a');
      const x = X(needle((now - this.t0) / 1000)); c.fillStyle = '#fff'; c.fillRect(x - 2.5, 9, 5, 34);
    } else if (n.k === 'oil') {
      const v = this.pouring ? Math.min(1.1, ((now - this.t0) / 1000) * POUR) : this.level, top = 40, high = 130; c.fillStyle = '#20243a'; box(60, 30, 80, 150, 14); c.fill(); c.fillStyle = '#b87a1e'; c.fillRect(66, top + high * (1 - Math.min(1, v)), 68, high * Math.min(1, v)); c.fillStyle = 'rgba(255,220,120,.35)'; c.fillRect(66, top + high * (1 - Math.min(1, v)), 68, 4); c.strokeStyle = '#c9d2e4'; c.lineWidth = 4; box(60, 30, 80, 150, 14); c.stroke();
      const y = top + high * (1 - n.line); c.fillStyle = 'rgba(95,240,130,.28)'; c.fillRect(62, y - OILED[1] * high, 76, OILED[1] * high * 2); c.strokeStyle = '#ffe57a'; c.lineWidth = 4; c.beginPath(); c.moveTo(52, y); c.lineTo(148, y); c.stroke();
      if (this.pouring) { c.strokeStyle = '#d99a2e'; c.lineWidth = 7; c.beginPath(); c.moveTo(150, 14); c.quadraticCurveTo(102, 6, 100, top + high * (1 - v)); c.stroke(); } c.save(); c.translate(168, 22); c.rotate(this.pouring ? -1.1 : -0.2); c.fillStyle = '#c23b3b'; box(-14, -10, 30, 44, 6); c.fill(); c.fillStyle = '#ffe57a'; c.fillRect(-8, 4, 18, 14); c.restore();
    } else {
      if (!calm) { c.save(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; for (let q = 0; q < 3; q++) { const t = (now / 900 + q / 3) % 1; c.globalAlpha = 1 - t; c.beginPath(); c.arc(100, 108, 14 + t * 46, 0, 7); c.stroke(); } c.restore(); } c.fillStyle = '#ffe57a'; c.font = '800 60px "Rubik Variable", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 9; c.strokeStyle = '#1c1420'; c.strokeText('?', 100, 110); c.fillText('?', 100, 110);
    }
  }
}
