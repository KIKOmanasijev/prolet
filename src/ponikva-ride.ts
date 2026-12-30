/** The way to Пониква, seen from the side: out of the town, up through the beech woods and into the snow. It covers the page while the mountain is built. */
import { ROAD, type By } from '../shared/ponikva.js';

const FROM = 350, TO = 1570, dice = (n: number) => { const s = Math.sin(n * 91.7 + 13.3) * 24634.6345; return s - Math.floor(s); };
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`, ramp = (t: number, stops: [number, number[]][]) => { let i = 1; while (i < stops.length - 1 && t > stops[i][0]) i++; const [a, p] = stops[i - 1], [b, q] = stops[i]; return mix(p, q, Math.max(0, Math.min(1, (t - a) / (b - a)))); }, soft = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export class Ride {
  on = false; private box: HTMLElement | null = null; private stopped = 0;
  constructor(private touch: boolean) {}
  start(by: By, home: boolean, night: number, ready: Promise<unknown>, done: () => void) {
    this.end(); this.on = true; const box = (this.box = document.createElement('div')), cv = document.createElement('canvas'), say = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); box.id = 'trip'; box.setAttribute('role', 'status'); say.className = 'say'; b.textContent = home ? 'Назад во Кочани' : 'Кон Пониква'; say.append(b, s); box.append(cv, say); document.body.append(box);
    const at = performance.now(), me = ++this.stopped; let there = false, hurry = false, last = 0, along = 0; ready.then(() => { there = true; }, () => { there = true; });
    const skip = (e: Event) => { if (e instanceof KeyboardEvent && !['Space', 'Enter', 'KeyE', 'Escape'].includes(e.code)) return; e.preventDefault(); e.stopPropagation(); if (performance.now() - at > 1200) hurry = true; }; box.addEventListener('pointerdown', skip); window.addEventListener('keydown', skip, true);
    const finish = () => { window.removeEventListener('keydown', skip, true); if (this.stopped !== me) return; this.on = false; done(); box.classList.add('gone'); setTimeout(() => box.remove(), 700); if (this.box === box) this.box = null; };
    const c = cv.getContext('2d')!;
    const draw = (now: number) => {
      if (this.stopped !== me) { window.removeEventListener('keydown', skip, true); return; } const ms = now - at; if ((there && (ms > ROAD || hurry)) || ms > ROAD + 12_000) return finish(); requestAnimationFrame(draw);
      // The page has work to do meanwhile; thirty pictures a second are plenty here
      if (now - last < 30) return; const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; along += dt * (calm.matches ? 2 : 11);
      const q = Math.min(1.5, devicePixelRatio || 1), w = Math.round(innerWidth * q), hh = Math.round(innerHeight * q); if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
      const way = soft(Math.min(1, ms / ROAD)), up = home ? 1 - way : way; paint(c, w, hh, up, along * (home ? -1 : 1), by, home, night, now); s.textContent = `${Math.round((FROM + (TO - FROM) * up) / 10) * 10} м${ms > ROAD ? ' · уште малку…' : there && ms > 2500 ? ` · ${this.touch ? 'допри' : 'E'} за прескокни` : ''}`;
    };
    requestAnimationFrame(draw);
  }
  end() { this.stopped++; this.on = false; this.box?.remove(); this.box = null; }
}
/** `up`: how high we are, 0 the town, 1 the snow; `along`: metres of road behind us. */
function paint(c: CanvasRenderingContext2D, w: number, h: number, up: number, along: number, by: By, home: boolean, night: number, now: number) {
  const m = h / 15, base = h * 0.8, rise = 0.07 * (home ? -1 : 1) * Math.min(1, up * 5) * Math.min(1, (1 - up) * 8 + 0.35), snow = Math.max(0, Math.min(1, (up - 0.42) / 0.3)), wood = Math.max(0, Math.min(1, (up - 0.1) / 0.2)), cx = w * 0.44, road = (x: number) => base - (x - cx) * rise;
  const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, css(ramp(up, [[0, [112, 152, 196]], [0.5, [138, 164, 190]], [1, [98, 146, 208]]]))); sky.addColorStop(1, css(ramp(up, [[0, [226, 216, 200]], [0.5, [206, 214, 222]], [1, [226, 236, 246]]]))); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  // Two chains of mountains far away
  for (const [k, y, amp, tint, white] of [[0.05, 0.56, 3.4, [128, 142, 166], [232, 238, 246]], [0.16, 0.67, 2.2, [108, 116, 112], [214, 222, 234]]] as const) {
    c.fillStyle = css(mix([...tint], [...white], Math.max(0.25 * Number(k < 0.1), snow))); c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8) { const p = x / m + along * k; c.lineTo(x, h * y - m * amp * (0.5 + 0.3 * Math.sin(p * 0.23 + 1) + 0.24 * Math.sin(p * 0.11) + 0.08 * Math.sin(p * 0.9)) + up * m * 1.2); } c.lineTo(w, h); c.fill();
  }
  const each = (k: number, gap: number, draw: (n: number, x: number) => void) => { const s = along * k, i0 = Math.floor((s - cx / m - 6) / gap), i1 = Math.ceil((s + (w - cx) / m + 6) / gap); for (let i = i0; i <= i1; i++) draw(i, cx + ((i + dice(i) * 0.6) * gap - s) * m); };
  // The woods behind the road: a grey-brown wall of trunks, white with frost further up
  const field = ramp(up, [[0, [138, 140, 92]], [0.2, [132, 118, 86]], [0.45, [150, 138, 122]], [0.62, [226, 232, 240]], [1, [238, 243, 250]]]);
  c.fillStyle = css(mix(field, [120, 124, 130], 0.18)); c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, road(x) - m * (1.3 + 0.5 * Math.sin((x / m + along * 0.5) * 0.25)) - wood * m * 0.8); c.lineTo(w, h); c.fill();
  if (up < 0.24) each(0.5, 5.5, (i, x) => { if (dice(i + 40) > 0.75) return; const a = 1 - up / 0.24, bw = m * (1.7 + dice(i + 7) * 1.4), bh = m * (1.8 + dice(i + 9) * 1.5), y = road(x) - m * 1.2; c.globalAlpha = Math.min(1, a * 2); c.fillStyle = ['#e6d9c0', '#d9c4a4', '#cfd4cf', '#e2c9b8'][Math.floor(dice(i + 3) * 4)]; c.fillRect(x, y - bh, bw, bh + m); c.fillStyle = '#a4533a'; c.beginPath(); c.moveTo(x - m * 0.2, y - bh); c.lineTo(x + bw / 2, y - bh - m * 0.8); c.lineTo(x + bw + m * 0.2, y - bh); c.fill(); c.fillStyle = '#5c6f80'; for (const u of [0.2, 0.6]) c.fillRect(x + bw * u, y - bh * 0.7, bw * 0.2, m * 0.5); c.globalAlpha = 1; });
  for (const [k, gap, size, dark] of [[0.45, 1.25, 0.62, 0.35], [0.72, 1.9, 0.95, 0.12]] as const) each(k, gap, (i, x) => {
    if (dice(i + 90) > 0.12 + wood * 0.88) return; const y = road(x) - m * (k < 0.6 ? 1.5 : 0.75), tall = m * size * (6.4 + dice(i + 5) * 3), spruce = dice(i + 61) < 0.08 + up * 0.42;
    if (spruce) { c.fillStyle = css(mix(mix([38, 66, 52], [214, 226, 238], snow * 0.45), field, dark)); for (let j = 0; j < 4; j++) { const t = j / 4, r = tall * 0.24 * (1.05 - t * 0.8); c.beginPath(); c.moveTo(x - r, y - tall * t * 0.8 - tall * 0.06); c.lineTo(x, y - tall * (t * 0.8 + 0.42)); c.lineTo(x + r, y - tall * t * 0.8 - tall * 0.06); c.fill(); } return; }
    c.strokeStyle = css(mix(mix([112, 104, 98], [206, 214, 226], snow * 0.7), field, dark)); c.lineCap = 'round'; c.lineWidth = Math.max(1, m * 0.2 * size); c.beginPath(); c.moveTo(x, y + m * 0.3); c.lineTo(x + m * 0.12, y - tall); c.stroke(); c.lineWidth = Math.max(1, m * 0.07 * size); c.beginPath(); for (let j = 0; j < 7; j++) { const t = 0.38 + j * 0.085, s = j % 2 ? 1 : -1; c.moveTo(x + m * 0.12 * t, y - tall * t); c.lineTo(x + s * tall * 0.2 * (1.2 - t * 0.6), y - tall * (t + 0.2)); } c.stroke();
  });
  // The road, and its edge
  c.fillStyle = css(field); c.beginPath(); c.moveTo(0, road(0) - m * 0.75); c.lineTo(w, road(w) - m * 0.75); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.fillStyle = css(mix([92, 92, 98], [196, 204, 214], snow * 0.75)); c.beginPath(); c.moveTo(0, road(0) - m * 0.28); c.lineTo(w, road(w) - m * 0.28); c.lineTo(w, road(w) + m * 1.2); c.lineTo(0, road(0) + m * 1.2); c.fill();
  c.strokeStyle = `rgba(255,255,255,${0.75 - snow * 0.55})`; c.lineWidth = m * 0.09; c.setLineDash([m * 1.5, m * 1.5]); c.lineDashOffset = along * m; c.beginPath(); c.moveTo(0, road(0) + m * 0.5); c.lineTo(w, road(w) + m * 0.5); c.stroke(); c.setLineDash([]);
  each(1, 7, (i, x) => { const y = road(x) - m * 0.3; c.fillStyle = '#e9e9ea'; c.fillRect(x, y - m * 0.85, m * 0.13, m * 0.85); c.fillStyle = '#c8332c'; c.fillRect(x, y - m * 0.7, m * 0.13, m * 0.16); if (snow > 0.5) { c.fillStyle = '#fff'; c.fillRect(x - m * 0.04, y - m * 0.95, m * 0.21, m * 0.12); } });
  if (night > 0.02) { c.fillStyle = `rgba(11,15,42,${0.74 * night})`; c.fillRect(0, 0, w, h); if (night > 0.5) { c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { c.globalAlpha = (0.3 + 0.7 * dice(i + 700)) * night * (0.7 + 0.3 * Math.sin(now / 400 + i)); c.fillRect(dice(i + 600) * w, dice(i + 650) * h * 0.4, m * 0.05, m * 0.05); } c.globalAlpha = 1; }
    const s = home ? -1 : 1, x = cx + s * m * (by === 'bus' ? 4.4 : 2.2), y = road(cx) - m * 0.4, g = c.createRadialGradient(x, y, 0, x, y, m * 9); g.addColorStop(0, `rgba(255,232,170,${0.75 * night})`); g.addColorStop(1, 'rgba(255,232,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * m * 9, y - m * 1.1); c.lineTo(x + s * m * 9, y + m * 1.6); c.closePath(); c.fill(); }
  // Whoever drives us
  c.save(); c.translate(cx, road(cx) + m * 0.42 + Math.sin(now / 70) * m * 0.018); c.rotate(-Math.atan(rise)); c.scale(home ? -1 : 1, 1); vehicle(c, m, by, along, snow); c.restore();
  if (night > 0.3) { const g = c.createLinearGradient(0, h * 0.8, 0, h); g.addColorStop(0, 'rgba(11,15,42,0)'); g.addColorStop(1, `rgba(11,15,42,${0.5 * night})`); c.fillStyle = g; c.fillRect(0, h * 0.8, w, h * 0.2); }
  each(1.7, 9, (i, x) => { if (wood < 0.4 || dice(i + 21) > 0.5) return; c.fillStyle = css(mix(mix([58, 52, 50], [150, 160, 176], snow * 0.4), [14, 17, 38], 0.8 * night)); c.fillRect(x, -10, m * 0.75, h + 20); });
  c.fillStyle = css(mix(mix(field, [90, 92, 98], 0.12), [16, 20, 46], 0.74 * night)); c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w + 20; x += 20) c.lineTo(x, road(x) + m * (1.45 + 0.16 * Math.sin((x / m + along * 1.4) * 1.1))); c.lineTo(w, h); c.fill();
  if (snow > 0) { c.fillStyle = `rgba(255,255,255,${0.9 * snow})`; for (let i = 0; i < 130; i++) { const z = 0.4 + dice(i) * 0.9, x = (((dice(i + 200) * w * 1.3 - along * m * z * 0.9 + Math.sin(now / 900 + i) * m * 0.3) % (w * 1.1)) + w * 1.1) % (w * 1.1), y = (dice(i + 400) * h + (now / 1000) * m * 1.7 * z) % h; c.beginPath(); c.arc(x, y, m * 0.05 * z, 0, 7); c.fill(); } }
  const veil = Math.max(0, (up - 0.93) / 0.07) * 0.5; if (veil && !home) { c.fillStyle = `rgba(240,245,252,${veil})`; c.fillRect(0, 0, w, h); }
}
function vehicle(c: CanvasRenderingContext2D, m: number, by: By, along: number, snow: number) {
  const box = (x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x * m, y * m, w * m, h * m, r * m); c.fill(); }, wheel = (x: number, r: number) => { c.fillStyle = '#1b1b20'; c.beginPath(); c.arc(x * m, -r * m, r * m, 0, 7); c.fill(); c.fillStyle = '#b9bec6'; c.beginPath(); c.arc(x * m, -r * m, r * 0.55 * m, 0, 7); c.fill(); c.strokeStyle = '#5b6068'; c.lineWidth = m * 0.05; c.beginPath(); for (let i = 0; i < 3; i++) { const a = along / r + (i * Math.PI) / 3; c.moveTo((x + Math.cos(a) * r * 0.5) * m, (-r + Math.sin(a) * r * 0.5) * m); c.lineTo((x - Math.cos(a) * r * 0.5) * m, (-r - Math.sin(a) * r * 0.5) * m); } c.stroke(); };
  c.fillStyle = 'rgba(20,20,34,.3)'; c.beginPath(); c.ellipse(0, 0, m * (by === 'bus' ? 4.6 : 2.4), m * 0.16, 0, 0, 7); c.fill();
  if (by === 'bus') { c.fillStyle = '#f1f0ec'; box(-4.4, -3.05, 8.8, 2.65, 0.32); c.fillStyle = '#1c5fa8'; box(-4.4, -1.25, 8.8, 0.5, 0.05); c.fillStyle = '#26323e'; for (let i = 0; i < 5; i++) box(-4.05 + i * 1.42, -2.72, 1.26, 1.05, 0.1); box(3.2, -2.72, 1.14, 1.5, 0.14); c.fillStyle = '#e9c9a4'; for (let i = 0; i < 5; i++) if (i !== 2) { c.beginPath(); c.arc((-3.4 + i * 1.42) * m, -2.02 * m, 0.22 * m, 0, 7); c.fill(); } if (snow > 0.5) { c.fillStyle = '#fff'; box(-4.3, -3.16, 8.4, 0.17, 0.08); } c.fillStyle = '#ffe9a8'; box(4.2, -0.98, 0.22, 0.26, 0.06); wheel(-2.7, 0.5); wheel(2.75, 0.5); return; }
  const paint = by === 'taxi' ? '#24508f' : '#c9ccd1'; c.fillStyle = paint; c.beginPath(); c.moveTo(-2.2 * m, -0.38 * m); c.lineTo(-2.2 * m, -0.98 * m); c.quadraticCurveTo(-2.1 * m, -1.1 * m, -1.5 * m, -1.12 * m); c.lineTo(-0.95 * m, -1.55 * m); c.quadraticCurveTo(0, -1.68 * m, 0.45 * m, -1.52 * m); c.lineTo(1.15 * m, -1.08 * m); c.quadraticCurveTo(2.15 * m, -1 * m, 2.22 * m, -0.72 * m); c.lineTo(2.2 * m, -0.36 * m); c.closePath(); c.fill();
  c.fillStyle = '#26323e'; c.beginPath(); c.moveTo(-1.25 * m, -1.1 * m); c.lineTo(-0.85 * m, -1.45 * m); c.lineTo(-0.12 * m, -1.54 * m); c.lineTo(-0.12 * m, -1.08 * m); c.fill(); c.beginPath(); c.moveTo(0, -1.08 * m); c.lineTo(0, -1.54 * m); c.lineTo(0.42 * m, -1.44 * m); c.lineTo(0.95 * m, -1.07 * m); c.fill(); c.fillStyle = '#ffe9a8'; box(2.02, -0.88, 0.2, 0.2, 0.05); c.fillStyle = '#c8332c'; box(-2.22, -0.9, 0.14, 0.24, 0.04); if (by === 'taxi') { c.fillStyle = '#ffd34a'; box(-0.35, -1.8, 0.6, 0.2, 0.05); } if (snow > 0.6) { c.fillStyle = '#fff'; box(-0.8, by === 'taxi' ? -1.68 : -1.7, 1.15, 0.1, 0.05); } wheel(-1.4, 0.36); wheel(1.38, 0.36);
}
