/** The barber on the screen: a head from the side, and one button to hold for each place. */
import { cutGrade, GROWN, JOKES, SPEED, wishOf, ZONES, type BarberTask } from '../shared/barber.js';
import { HAIR_COLOR, HAIR_STYLES, SKIN } from '../shared/look.js';
import type { Duty } from '../shared/trade.js';
import { buzz, make, push, sheet, type Make, type Tools, type View } from './trade.js';

const HUM = 0.16, hum: Make = (rate) => { const out = new Float32Array(Math.round(rate * HUM * 1.2)); for (let i = 0; i < out.length; i++) { const t = i / rate, k = Math.min(1, t * 80, (HUM * 1.2 - t) * 80); out[i] = k * (0.25 * Math.sign(Math.sin(t * 6.283 * 118)) + 0.12 * Math.sin(t * 6.283 * 236) + 0.1 * (Math.random() * 2 - 1)); } return out; };
interface Bit { x: number; y: number; vx: number; vy: number; at: number; a: number }

export class BarberView implements View {
  readonly box = make('div'); private says = make('div', 'says'); private cv = make('canvas'); private side = make('div', 'side'); private word = make('p', 'word'); private foot = make('div', 'side');
  private k!: BarberTask; private who = ''; private real = false; private got = 0; private hold: { z: number; t0: number } | null = null; private bits: Bit[] = []; private hummed = 0; private key_ = ''; private numbers = new Map<number, HTMLElement>(); private slips = 0;
  constructor(private f: Tools) {
    this.box.append(this.says, make('div', 'play', this.cv, this.side)); this.side.append(this.foot, this.word);
    window.addEventListener('pointerup', this.free); window.addEventListener('pointercancel', this.free); window.addEventListener('blur', this.free);
  }
  private free = () => { if (!this.box.isConnected && !this.hold) { window.removeEventListener('pointerup', this.free); window.removeEventListener('pointercancel', this.free); window.removeEventListener('blur', this.free); return; } this.stop(); };
  told(d: Duty) {
    if (d.c !== 'barber' || !d.task) return; const was = this.k; this.k = { ...d.task, len: [...d.task.len] }; this.got = performance.now(); this.who = d.who ?? ''; this.real = !!d.real;
    // While I hold, my own clock is what I see
    if (this.hold && was) this.k.len = was.len; if (this.k.slips > this.slips) { this.slips = this.k.slips; this.hold = null; this.f.bad(); this.say('Не по ред! Размисли што беше прво.', true); } this.fill();
  }
  private say(text: string, bad = false) { this.word.textContent = text; this.word.className = `word ${bad ? 'bad' : 'good'}`; }
  private get seen() { return this.k.seen === undefined || performance.now() - this.got < this.k.seen; }
  private left(z: number) { const h = this.hold; return Math.max(0, this.k.len[z] - (h?.z === z ? ((performance.now() - h.t0) / 1000) * SPEED : 0)); }
  private get zones() { return this.k.cuts.map((c) => c.z).sort((a, b) => a - b); }
  private get through() { const { k } = this, c = k.cuts[k.at]; return k.at === k.cuts.length - 1 && !!c && k.len[c.z] < GROWN && !this.hold; }

  private start(z: number) {
    const { k, f } = this; if (this.hold) return; const now = k.cuts[k.at], next = k.cuts[k.at + 1]; f.press({ do: 'down', i: z }); if (now?.z !== z && !(next?.z === z && (!now || k.len[now.z] < GROWN))) return; // the server says what was wrong
    if (now?.z !== z) k.at++; this.hold = { z, t0: performance.now() }; this.hummed = 0; this.word.textContent = ''; buzz(12); this.fill();
  }
  private stop() {
    const h = this.hold; if (!h) return; const s = (performance.now() - h.t0) / 1000; this.k.len[h.z] = this.left(h.z); this.hold = null; this.f.press({ do: 'up', s: Math.round(s * 1000) / 1000 });
    const c = this.k.cuts.find((q) => q.z === h.z)!, g = cutGrade(this.k.len[h.z], c.to); if (this.k.len[h.z] < c.to && g > 1) { this.say('Упс, прекратко…', true); this.f.bad(); } else if (!g && this.seen) this.say('Токму така!'); this.fill();
  }
  private fill() {
    const { k, f, foot } = this, seen = this.seen, key = [seen, k.at, this.through, this.hold?.z, k.dye, this.real].join('|'); if (key === this.key_) return; this.key_ = key; const dyeing = this.through && k.dye !== undefined;
    this.says.replaceChildren(make('b', this.real ? 'real' : '', `${this.who}${k.style === undefined ? '' : ` сака „${HAIR_STYLES[k.style]}“`}: `), seen ? make('span', 'wish', wishOf(k.cuts)) : make('span', '', 'Знаеш веќе како сакам…'), ...(seen && k.dye !== undefined ? [this.bowl(k.dye)] : []), ' ', make('em', '', JOKES[k.joke] ?? ''));
    this.numbers.clear(); const zones = this.zones.map((z, i) => {
      const n = make('strong'), b = make('button', `btn zone${this.hold?.z === z ? ' cutting' : k.len[z] < GROWN && k.cuts[k.at]?.z !== z ? ' done' : ''}`, make('span', '', ZONES[z], ...(f.touch ? [] : [make('kbd', '', String(i + 1))])), n); b.type = 'button'; this.numbers.set(z, n);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.start(z); }); b.addEventListener('contextmenu', (e) => e.preventDefault()); return b;
    });
    if (dyeing) foot.replaceChildren(make('p', 'word', 'Која боја беше?'), make('div', 'bowls', ...HAIR_COLOR.map((c, i) => { const b = push('', () => { b.classList.add('off'); if (i !== k.dye) { f.bad(); this.say('Не таа!', true); } f.press({ do: 'dye', i }); }); b.style.background = c; b.setAttribute('aria-label', `Боја ${i + 1}`); return b; })));
    else foot.replaceChildren(...zones, ...(this.through ? [push('act go', () => f.press({ do: 'done' }), 'Готово!', ...(f.touch ? [] : [make('kbd', '', 'Space')]))] : seen ? [] : [push('ask', () => f.press({ do: 'peek' }), 'Прашај пак')]));
    if (k.at < 0 && !this.word.textContent) this.word.textContent = 'Држи го копчето: машинката шиша додека не пуштиш.';
  }
  private bowl(i: number) { const s = make('span', '', ' И боја: '), b = make('i'); b.style.cssText = `display:inline-block;width:20px;height:20px;border-radius:50%;vertical-align:-4px;border:2px solid #1c1420;background:${HAIR_COLOR[i]}`; s.append(b); return s; }
  key(code: string, down: boolean, again: boolean) {
    const n = /^Digit([1-4])$/.exec(code)?.[1]; if (n) { const z = this.zones[Number(n) - 1]; if (z === undefined) return false; if (!again) { if (down) this.start(z); else if (this.hold?.z === z) this.stop(); } return true; }
    if (code === 'Space' || code === 'Enter') { if (down && !again && this.through && this.k.dye === undefined) this.f.press({ do: 'done' }); return true; } return false;
  }

  frame(now: number, calm: boolean) {
    if (!this.k) return; this.fill(); const { k } = this, h = this.hold; for (const [z, e] of this.numbers) { const t = this.left(z).toFixed(1).replace('.', ','); if (e.textContent !== t) e.textContent = t; }
    if (h && now >= this.hummed) { this.hummed = Math.max(this.hummed + HUM * 1000, now); this.f.sound('barber hum', hum, 0.16); }
    const c = sheet(this.cv); if (!c) return; const skin = SKIN[k.look[0]], hair = HAIR_COLOR[k.look[2]], len = [0, 1, 2, 3].map((z) => this.left(z)), shows = this.seen, goal = (z: number) => (shows ? k.cuts.find((q) => q.z === z)?.to : undefined);
    c.fillStyle = '#2d3a6b'; c.beginPath(); c.arc(100, 100, 98, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(100, 100, 98, 0, 7); c.clip();
    const cape = '#dfe8ee', dark = (s: string) => { c.fillStyle = s; }, X = 98, Y = 98;
    dark(cape); c.beginPath(); c.moveTo(20, 205); c.quadraticCurveTo(60, 152, 88, 152); c.lineTo(118, 152); c.quadraticCurveTo(160, 156, 184, 205); c.fill(); c.strokeStyle = '#aebcc8'; c.lineWidth = 2; for (const x of [58, 98, 140]) { c.beginPath(); c.moveTo(98 + (x - 98) * 0.3, 158); c.lineTo(x, 200); c.stroke(); }
    dark(skin); c.fillRect(82, 128, 32, 30); // neck
    // Hair at the back and on top grows out of the skull; each place has its own thickness
    const arc = (from: number, to: number, l: number, scale: number) => { c.beginPath(); for (let i = 0; i <= 14; i++) { const a = from + ((to - from) * i) / 14, w = Math.sin((i / 14) * Math.PI) ** 0.35, r = 1 + (l * scale * w + 0.6) / 46; c.lineTo(X + Math.cos(a) * 44 * r, Y - 8 + Math.sin(a) * 48 * r); } for (let i = 14; i >= 0; i--) { const a = from + ((to - from) * i) / 14; c.lineTo(X + Math.cos(a) * 34, Y - 8 + Math.sin(a) * 38); } c.closePath(); };
    const AREA: Record<number, [number, number, number]> = { 1: [-2.75, -0.3, 3.6], 2: [1.9, 3.6, 3.2] };
    dark(hair); for (const z of [2, 1]) { arc(AREA[z][0], AREA[z][1], len[z], AREA[z][2]); c.fill(); }
    dark(skin); c.beginPath(); c.ellipse(X, Y - 8, 43, 47, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(X + 6, Y + 20); c.lineTo(X + 38, Y + 14); c.quadraticCurveTo(X + 42, Y + 44, X + 14, Y + 45); c.lineTo(X - 14, Y + 34); c.fill(); // jaw
    c.beginPath(); c.moveTo(X + 40, Y - 16); c.quadraticCurveTo(X + 58, Y + 2, X + 38, Y + 4); c.fill(); // nose
    dark('#1c1420'); c.beginPath(); c.arc(X + 27, Y - 14, 3.6, 0, 7); c.fill(); c.strokeStyle = '#1c1420'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(X + 20, Y - 25); c.lineTo(X + 33, Y - 26); c.stroke(); const last = k.cuts.find((q) => len[q.z] < GROWN && cutGrade(len[q.z], q.to) > 1 && len[q.z] < q.to); c.beginPath(); if (last) c.arc(X + 27, Y + 26, 6, 3.5, 5.9); else c.arc(X + 27, Y + 17, 7, 0.4, 2.4); c.stroke();
    if (k.look[6]) { c.strokeStyle = '#22252b'; c.lineWidth = 2.4; c.beginPath(); c.arc(X + 27, Y - 14, 9, 0, 7); c.moveTo(X + 18, Y - 14); c.lineTo(X - 8, Y - 16); c.stroke(); }
    // The side: strands from the temple down
    const strands = (x0: number, x1: number, y: (x: number) => number, l: number, per: number, n: number) => { c.strokeStyle = hair; c.lineWidth = 5.2; for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / (n - 1), t = y(x); c.beginPath(); c.moveTo(x, t); c.lineTo(x + (calm ? 0 : Math.sin(now / 700 + i) * 0.6), t + l * per + 0.8); c.stroke(); } };
    dark(hair); c.beginPath(); c.ellipse(X - 5, Y - 30, 37, 21, -0.08, Math.PI * 0.98, Math.PI * 2.02); c.fill(); strands(X - 36, X + 10, () => Y - 32, len[0], 5, 11);
    dark(skin); c.beginPath(); c.ellipse(X - 6, Y - 2, 8, 11, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 2; c.stroke();
    if (k.look[5]) strands(X - 2, X + 34, (x) => Y + 31 + Math.sin(((x - X + 2) / 36) * Math.PI) * 9, len[3], 3, 9);
    // Where it should end, as long as the wish is known
    c.setLineDash([5, 5]); c.strokeStyle = '#ffe57a'; c.lineWidth = 3; for (const z of [1, 2]) { const g = goal(z); if (g === undefined) continue; c.beginPath(); const [a, b, s] = AREA[z]; for (let i = 1; i <= 13; i++) { const q = a + ((b - a) * i) / 14, w = Math.sin((i / 14) * Math.PI) ** 0.35, r = 1 + (g * s * w + 0.6) / 46; c.lineTo(X + Math.cos(q) * 44 * r, Y - 8 + Math.sin(q) * 48 * r); } c.stroke(); }
    { const g = goal(0); if (g !== undefined) { c.beginPath(); c.moveTo(X - 40, Y - 30 + g * 5); c.lineTo(X + 14, Y - 30 + g * 5); c.stroke(); } const b = goal(3); if (b !== undefined) { c.beginPath(); c.moveTo(X - 4, Y + 38 + b * 3); c.lineTo(X + 36, Y + 38 + b * 3); c.stroke(); } } c.setLineDash([]);
    if (h) {
      const at = ({ 0: [X - 14, Y - 26 + len[0] * 5], 1: [X - 6, Y - 60 - len[1] * 3.4], 2: [X - 46 - len[2] * 2.8, Y + 12], 3: [X + 18, Y + 44 + len[3] * 3] } as Record<number, [number, number]>)[h.z], wob = calm ? 0 : Math.sin(now / 17) * 1.2;
      if (!calm && this.bits.length < 60) for (let i = 0; i < 2; i++) this.bits.push({ x: at[0] + Math.random() * 24 - 12, y: at[1], vx: Math.random() * 40 - 20, vy: -20 * Math.random(), at: now, a: Math.random() * 3 });
      c.save(); c.translate(at[0] + wob, at[1]); c.rotate(h.z === 1 ? 0.2 : h.z === 2 ? -1.4 : 2.9); c.fillStyle = '#15161c'; c.fillRect(-9, -40, 18, 34); c.fillStyle = '#c9ced6'; c.fillRect(-11, -8, 22, 7); c.fillStyle = '#e04a3a'; c.fillRect(-3, -30, 6, 6); c.restore();
    }
    c.strokeStyle = hair; c.lineWidth = 3; this.bits = this.bits.filter((b) => now - b.at < 900); for (const b of this.bits) { const t = (now - b.at) / 1000, x = b.x + b.vx * t, y = b.y + b.vy * t + 170 * t * t; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b.a + t * 6) * 7, y + Math.sin(b.a + t * 6) * 7); c.stroke(); }
    c.restore();
  }
}
