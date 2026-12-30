/** The second floor of Green Hub, after a film of June to December 2026. Made in the house's own metres: x along the front, z = -v, y above its ground floor. */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { BACK, BASE, CEILING, COLUMNS, COUNTER, DEEP, DESKS, GLASS, out, S0, S1, TURN, TWO, WALLS, WIDE } from '../../shared/greenhub.js';
import { OX, OY } from '../../shared/world.js';
import { drawn } from './assets.js';
import { badge } from './greenhub.js';
import { Shape, type V3 } from './shape.js';

const WHITE = '#e9e7e2', GREY = '#77767a', INK = '#1a1b1d', GREEN = '#33504c', SAGE = '#8fa39a', RED = '#a3283b', LIME = '#c6c512', FRAME = '#eceded', BLACK = '#232528';
const Y = TWO, TOP = CEILING, C = Math.cos(TURN), S = Math.sin(TURN);

/* ---------- one picture with everything that is written or hangs on a wall ---------- */
const SIZE = 1024, AT: Record<string, [number, number, number, number]> = { welcome: [0, 0, 640, 384], leaves: [640, 0, 256, 384], hours: [0, 384, 256, 160], room: [256, 384, 384, 256], next: [640, 384, 160, 224], qr: [800, 384, 128, 160], logo: [0, 640, 256, 256], paper: [256, 640, 128, 176], paper2: [384, 640, 128, 176], neon: [512, 640, 256, 96], toilet: [512, 740, 256, 64], tools: [768, 640, 192, 256], screen: [256, 830, 192, 128] };
const picture = () => drawn(SIZE, SIZE, (c) => {
  const go = (key: string, bg: string | null, paint: (w: number, h: number) => void) => { const [x, y, w, h] = AT[key]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); } paint(w, h); c.restore(); };
  const text = (s: string, x: number, y: number, px: number, color: string, font = '700', face = 'Arial', align: CanvasTextAlign = 'center') => { c.fillStyle = color; c.font = `${font} ${px}px ${face}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y, 600); };
  c.clearRect(0, 0, SIZE, SIZE);
  go('welcome', GREY, (w) => { const l: [string, number][] = [['WELCOME HOME.', 60], ['OOPS, WE MEANT', 60], ['"WELCOME', 60], ['TO WORK."', 60]]; l.forEach(([s, px], i) => { c.letterSpacing = '2px'; text(s, [26, 26, 26, 150][i], 74 + i * 78, px, INK, '900', 'Arial', 'left'); }); void w; });
  go('leaves', '#1d3527', (w, h) => { for (let i = 0; i < 900; i++) { const q = (k: number) => Math.abs(Math.sin(i * k) * 43758.5453) % 1, a = q(12.9898) * w, b = q(78.233) * h, r = 5 + q(37.719) * 8; c.fillStyle = ['#24452f', '#2f5a38', '#3d6d43', '#1c3a28', '#4a7a4a'][i % 5]; c.beginPath(); c.ellipse(a, b, r, r * 0.45, i * 1.7, 0, 7); c.fill(); } });
  go('hours', '#17181b', (w, h) => { c.strokeStyle = '#d9d9d6'; c.lineWidth = 2; c.strokeRect(8, 26, w - 16, h - 38); text('GREEN HUB', w / 2, 14, 13, '#e8e8e6'); text('РАБОТНО ВРЕМЕ', w / 2, 46, 24, '#f2f2f0', '400'); text('од понеделник до петок', w / 2, 66, 13, '#d9d9d6', '400'); text('08:00-22:00', w / 2, 88, 28, '#f2f2f0', '400'); text('сабота', w / 2, 109, 12, '#d9d9d6', '400'); text('10:00-16:00', w / 2, 130, 28, '#f2f2f0', '400'); });
  go('room', '#cfd2cf', (w) => { text('MEETING', w / 2, 100, 68, INK, '400', 'Optima, Candara, Arial'); text('ROOM', w / 2, 172, 68, INK, '400', 'Optima, Candara, Arial'); });
  go('next', '#f1ece2', (w, h) => { c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); text('YOUR', 26, 46, 14, '#6d2a22', '700', 'Arial', 'left'); text('NEXT', 26, 78, 42, '#8a2f24', '900', 'Arial Narrow, Arial', 'left'); text('CHAPTER', 26, 112, 22, '#6d2a22', '700', 'Arial Narrow, Arial', 'left'); text('STARTS', 26, 136, 14, '#6d2a22', '700', 'Arial', 'left'); text('HERE.', 26, 168, 42, '#8a2f24', '900', 'Arial Narrow, Arial', 'left'); });
  go('qr', INK, (w, h) => { c.fillStyle = '#3b8fd6'; c.fillRect(10, 10, w - 20, h - 20); c.fillStyle = '#fff'; c.fillRect(34, 56, 60, 60); c.fillStyle = INK; for (let i = 0; i < 144; i++) if ((i * i * 31 + i * 17) % 7 < 3) c.fillRect(36 + (i % 12) * 4.7, 58 + Math.floor(i / 12) * 4.7, 4.7, 4.7); text('WI-FI', w / 2, 34, 20, '#fff'); });
  go('logo', null, () => { c.scale(0.5, 0.5); badge(c, INK, '#cfd2cf'); });
  for (const [key, head] of [['paper', 'ACTION'], ['paper2', 'COMMIT']] as const) go(key, '#eeeae3', (w, h) => { c.strokeStyle = '#8d8a85'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); text(head, w / 2, 32, 17, INK); c.fillStyle = '#55534f'; for (let i = 0; i < 6; i++) c.fillRect(w / 2 - 18 + (i % 3) * 4, 54 + i * 15, 36 - (i % 3) * 8, 3); });
  go('neon', null, (w) => { c.shadowColor = '#d8ffe8'; c.shadowBlur = 10; text('follow', w / 2 - 20, 30, 40, '#ffffff', 'italic 700', 'Segoe Script, Brush Script MT, cursive'); text('your dreams', w / 2, 68, 34, '#ffffff', 'italic 700', 'Segoe Script, Brush Script MT, cursive'); });
  go('toilet', WHITE, (w, h) => text('TOALET', w / 2, h / 2, 34, INK, '700'));
  go('tools', INK, (w, h) => { c.strokeStyle = '#2c2e31'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#f0eee8'; c.fillRect(34, 26, w - 68, 34); c.fillStyle = '#3b3e42'; for (let i = 0; i < 90; i++) c.fillRect(24 + (i % 10) * 16, 78 + Math.floor(i / 10) * 18, 3, 3); c.fillStyle = '#74787d'; for (const [x, y, a, b] of [[36, 90, 40, 22], [96, 90, 60, 8], [40, 140, 26, 40], [84, 136, 12, 50], [110, 140, 34, 12], [118, 164, 30, 30], [40, 200, 110, 10]]) c.fillRect(x, y, a, b); });
  go('screen', '#07080a', (w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0b0d10'); g.addColorStop(1, '#1b2026'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
});
/** Grey oak, as long boards. */
const boards = () => { const t = drawn(512, 512, (c) => { for (let i = 0; i < 8; i++) for (let j = -1; j < 2; j++) { const k = (i * 37 + j * 91 + 200) % 5, y = j * 340 + ((i * 149) % 340); c.fillStyle = ['#6d6b69', '#64625f', '#757371', '#5f5d5b', '#706e6b'][k]; c.fillRect(i * 64, y, 64, 340); for (let q = 0; q < 26; q++) { c.fillStyle = `rgba(${q % 2 ? '40,36,33' : '160,152,143'},.13)`; c.fillRect(i * 64 + ((q * 29) % 62), y + ((q * 71) % 260), 1.5, 50 + ((q * 13) % 60)); } c.fillStyle = 'rgba(35,31,28,.7)'; c.fillRect(i * 64, y, 1.5, 340); c.fillRect(i * 64, y, 64, 1.5); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

class Rooms {
  hard = new Shape(); shine = new Shape(); clear = new Shape(); glow = new Shape(); names = new Shape(); neon = new Shape(); floor = new Shape(); sunny = new Shape(); leaf = new Shape();
  /** A box from u0, v0 to u1, v1 between two heights above this floor. */
  box(q: Shape, color: string, u0: number, v0: number, u1: number, v1: number, y0: number, y1: number, faces = 'udnsew') { q.tint(color).box(u0, Y + y0, -v1, u1, Y + y1, -v0, 1, faces); }
  /** A picture on a wall. side: which way it looks; at: the plane it hangs on; m: its middle along that wall. */
  hang(key: string, side: 'n' | 's' | 'e' | 'w', at: number, m: number, y: number, w: number, h: number, q = this.names) {
    const [x, t, a, b] = AT[key], uv: [number, number, number, number] = [(x + 1) / SIZE, 1 - (t + b - 1) / SIZE, (x + a - 1) / SIZE, 1 - (t + 1) / SIZE], y0 = Y + y - h / 2, y1 = Y + y + h / 2, l = m - w / 2, r = m + w / 2; q.tint('#ffffff');
    if (side === 's') q.quad([l, y0, -at], [r, y0, -at], [r, y1, -at], [l, y1, -at], uv); else if (side === 'n') q.quad([r, y0, -at], [l, y0, -at], [l, y1, -at], [r, y1, -at], uv);
    else if (side === 'e') q.quad([at, y0, -l], [at, y0, -r], [at, y1, -r], [at, y1, -l], uv); else q.quad([at, y0, -r], [at, y0, -l], [at, y1, -l], [at, y1, -r], uv);
  }
  /** Everything `make` adds is turned to look `a` radians from the street and put at u, v on the floor. */
  put(u: number, v: number, a: number, make: () => void) {
    const l = [this.hard, this.shine, this.clear, this.glow, this.names, this.leaf], from = l.map((q) => q.pos.length), s = Math.sin(a), c = Math.cos(a); make();
    l.forEach((q, i) => { for (let k = from[i]; k < q.pos.length; k += 3) { const x = q.pos[k], z = q.pos[k + 2], n = q.nor[k], m = q.nor[k + 2]; q.pos[k] = u + x * c + z * s; q.pos[k + 1] += Y; q.pos[k + 2] = -v - x * s + z * c; q.nor[k] = n * c + m * s; q.nor[k + 2] = m * c - n * s; } });
  }
}
/** The outline of the bay, k metres inside its glass, from west to east. */
const bow = (k: number): [number, number][] => { const n = 5, a = (s: number, d: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (Math.PI / 2); return [s + d * (k + (1 - Math.cos(t)) * (1 - k)), -Math.sin(t) * (1 - k)]; }); return [[S0 + k, 0.2], ...a(S0, 1), ...a(S1, -1).reverse(), [S1 - k, 0.2]]; };

function shell(r: Rooms) {
  const { hard, shine, clear, floor } = r, H = TOP - Y;
  // Floors, ceilings. The bay has its own rounded pieces
  const lay = (u0: number, v0: number, u1: number, v1: number) => floor.tint('#ffffff').quad([u0, Y + 0.002, -v0], [u1, Y + 0.002, -v0], [u1, Y + 0.002, -v1], [u0, Y + 0.002, -v1], [u0 / 1.6, v0 / 1.6, u1 / 1.6, v1 / 1.6]), over = (c: string, u0: number, v0: number, u1: number, v1: number) => r.box(hard, c, u0, v0, u1, v1, H, H + 0.02, 'd');
  lay(0.02, 0, 7.72, 4.55); lay(5.1, 4.5, 6.75, 7.05); lay(0.02, 6.2, 5.15, 7.05); lay(0.02, 7, 9.92, 11.02);
  over('#dedcd7', 0.02, 0, 7.72, 4.55); over('#dedcd7', 5.1, 4.5, 6.75, 7.05); over('#dedcd7', 0.02, 6.2, 5.15, 7.05); over('#dedcd7', 0.02, 7, 9.92, 11.02);
  const b = bow(0.03); for (let i = 1; i < b.length; i++) { const [p, q] = [b[i - 1], b[i]], m = (S0 + S1) / 2; r.sunny.tint('#ffffff').quad([p[0], Y + 0.002, -p[1]], [q[0], Y + 0.002, -q[1]], [m, Y + 0.002, 0], [m, Y + 0.002, 0], [p[0] / 1.6, p[1] / 1.6, q[0] / 1.6, 0]); hard.tint('#dedcd7').tri([q[0], TOP, -q[1]], [p[0], TOP, -p[1]], [m, TOP, 0]); }
  // The glass front: a low wall, tall panes in white frames with a rail at the bottom, a strip above
  for (let i = 1; i < b.length; i++) {
    const [p, q] = [b[i - 1], b[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = l > 2 ? 4 : 1; hard.tint(WHITE).beam(p[0], -p[1], q[0], -q[1], 0.08, Y, Y + 0.42); hard.beam(p[0], -p[1], q[0], -q[1], 0.08, TOP - 0.42, TOP);
    if (i === 1 || i === b.length - 1) { hard.beam(p[0], -p[1], q[0], -q[1], 0.08, Y, TOP); continue; } shine.tint(FRAME); for (const y of [0.42, 2.24]) shine.beam(p[0], -p[1], q[0], -q[1], 0.09, Y + y, Y + y + 0.07);
    for (let k = 0; k <= n; k++) { const t = k / n, x = p[0] + (q[0] - p[0]) * t, z = -(p[1] + (q[1] - p[1]) * t); shine.box(x - 0.045, Y + 0.45, z - 0.05, x + 0.045, Y + 2.3, z + 0.05); }
    clear.tint('#dfeaf0').quad([q[0], Y + 0.49, -q[1]], [p[0], Y + 0.49, -p[1]], [p[0], Y + 2.24, -p[1]], [q[0], Y + 2.24, -q[1]]);
  }
  /** A wall along u or v with windows; from, to, at which place, and which way it looks. */
  const wall = (side: 'n' | 's' | 'e' | 'w', at: number, a: number, z: number, color: string, holes: [number, number, number, number][] = [], blind = 0) => {
    const T = 0.1, back = side === 'n' || side === 'e' ? -T : T, part = (s0: number, s1: number, y0: number, y1: number) => { if (s1 - s0 < 0.01) return; const [d0, d1] = back < 0 ? [at + back, at] : [at, at + back]; if (side === 'n' || side === 's') r.box(hard, color, s0, d0, s1, d1, y0, y1); else r.box(hard, color, d0, s0, d1, s1, y0, y1); };
    let s = a; for (const [h0, h1, y0, y1] of holes) {
      part(s, h0, 0, H); part(h0, h1, 0, y0); part(h0, h1, y1, H); s = h1; const e = 0.07, bar = (s0: number, s1: number, q0: number, q1: number) => { const d0 = at + (back < 0 ? -0.09 : 0.01), d1 = d0 + 0.08; if (side === 'n' || side === 's') r.box(shine, FRAME, s0, d0, s1, d1, q0, q1); else r.box(shine, FRAME, d0, s0, d1, s1, q0, q1); };
      bar(h0, h1, y0, y0 + e); bar(h0, h1, y1 - e, y1); bar(h0, h0 + e, y0, y1); bar(h1 - e, h1, y0, y1); if (h1 - h0 > 1.1) bar((h0 + h1) / 2 - e / 2, (h0 + h1) / 2 + e / 2, y0, y1);
      const d = at + back * 0.6; clear.tint('#dfeaf0'); if (side === 'n' || side === 's') r.box(clear, '#dfeaf0', h0, d, h1, d + 0.005, y0, y1, 'ns'); else r.box(clear, '#dfeaf0', d, h0, d + 0.005, h1, y0, y1, 'ew');
      if (blind) { const f = at + back * 0.35; if (side === 'n' || side === 's') r.box(r.glow, '#f3e8cf', h0 + e, f, h1 - e, f + 0.01, y1 - (y1 - y0) * blind, y1 - e, 'ns'); else r.box(r.glow, '#f3e8cf', f, h0 + e, f + 0.01, h1 - e, y1 - (y1 - y0) * blind, y1 - e, 'ew'); }
    } part(s, z, 0, H);
  };
  // Outer walls, seen from inside. n looks into the house, s to the street
  wall('n', 0.2, 0.02, S0 + 0.05, WHITE, [[0.5, 1.95, 1.15, 2.4]]); wall('e', 0.1, 0.1, 4.5, GREY); wall('e', 0.1, 6.3, 7.4, LIME); wall('e', 0.1, 7.4, 11, GREEN);
  wall('s', 11, 0.1, 2.75, RED, [[1.1, 2.4, 0.75, 2.4]], 0.6); wall('s', 11, 3.1, 6.75, GREY, [[3.75, 5.65, 0.7, 2.45]], 0.62); wall('s', 11, 6.81, 9.9, WHITE, [[7.5, 9.4, 0.85, 2.4]], 0.72); wall('w', 9.9, 7.1, 11, GREEN);
  // Between the rooms: each side has the colour of its room
  for (const [u0, v0, u1, v1] of WALLS) r.box(hard, WHITE, u0, v0, u1, v1, 0, H); r.box(hard, WHITE, 7.65, 1.05, 7.8, 1.9, 2.2, H);
  r.box(hard, GREY, 0.1, 4.485, 5.2, 4.5, 0, H, 's'); r.box(hard, LIME, 0.1, 6.3, 5.1, 6.315, 0, H, 'n'); r.box(hard, GREEN, 6.81, 7.1, 9.9, 7.115, 1.25, H, 'n'); r.box(hard, '#4d625b', 6.685, 4.6, 6.7, 7, 0, 0.95, 'w');
  for (let i = 0; i < 9; i++) r.box(hard, '#4b3b2f', 0.1, 6.98 + i * 0.047, 0.13, 7.008 + i * 0.047, 0, H); // thin slats between yellow and green
  // Columns: one white and green, one grey with a poster, one dark grey with frames
  { const [a, b_, c] = COLUMNS; r.box(hard, WHITE, a[0], a[1], a[2], a[3], 0, 1.35); r.box(hard, '#5d7a72', a[0], a[1], a[2], a[3], 1.35, 2.35); r.box(hard, WHITE, a[0], a[1], a[2], a[3], 2.35, H); r.box(hard, GREY, b_[0], b_[1], b_[2], b_[3], 0, H); r.box(hard, '#5f5f63', c[0], c[1], c[2], c[3], 0, H); }
  hard.tint('#dedcd7'); r.box(hard, '#dedcd7', 0.1, 1.33, 7.65, 1.62, H - 0.28, H); r.box(hard, '#dedcd7', 0.1, 7.02, 6.75, 7.33, H - 0.28, H); r.box(hard, '#dedcd7', 0.1, 10.32, 6.75, 10.6, H - 0.2, H); // beams
  // Skirting
  for (const [u0, v0, u1, v1] of [[0.1, 4.47, 5.2, 4.5], [5.2, 4.6, 5.22, 7], [6.68, 4.6, 6.7, 7], [0.1, 6.3, 0.12, 11], [6.81, 10.98, 9.9, 11], [9.88, 7.1, 9.9, 11]]) r.box(hard, '#a49c92', u0, v0, u1, v1, 0, 0.07);
  // Dark glass with frosted bands, the doors stand open
  const pane = (u0: number, v0: number, u1: number, v1: number, key?: string) => {
    const along = u1 - u0 > v1 - v0, l = along ? u1 - u0 : v1 - v0; const post = (s: number, w: number, y0: number, y1: number) => (along ? r.box(shine, BLACK, u0 + s, v0, u0 + s + w, v1, y0, y1) : r.box(shine, BLACK, u0, v0 + s, u1, v0 + s + w, y0, y1));
    post(0, 0.07, 0, 2.3); post(l - 0.07, 0.07, 0, 2.3); for (const y of [0, 2.23]) post(0, l, y, y + 0.08); const m = along ? (v0 + v1) / 2 : (u0 + u1) / 2; if (along) r.box(clear, '#8fa3a3', u0, m, u1, m + 0.004, 0.08, 2.23, 'ns'); else r.box(clear, '#8fa3a3', m, v0, m + 0.004, v1, 0.08, 2.23, 'ew');
    if (key) { const w = l - 0.14, c = (along ? u0 + u1 : v0 + v1) / 2; if (along) { r.box(hard, '#cfd2cf', u0 + 0.07, m - 0.004, u1 - 0.07, m + 0.008, 1.02, 1.72, 'ns'); if (key === 'logo') for (const [s, a] of [['s', m - 0.008], ['n', m + 0.012]] as const) r.hang(key, s, a, c, 1.37, Math.min(w, 0.6), Math.min(w, 0.6)); } else { r.box(hard, '#cfd2cf', m - 0.004, v0 + 0.07, m + 0.008, v1 - 0.07, 1.02, 1.72, 'ew'); for (const [s, a] of [['w', m - 0.008], ['e', m + 0.012]] as const) r.hang(key, s, a, c, 1.37, Math.min(w, 1), Math.min(w, 1) * 0.66); } }
  };
  pane(...GLASS[0]); pane(...GLASS[1], 'room'); pane(GLASS[2][0], 8.95, GLASS[2][2], 10, 'room'); pane(GLASS[2][0], 10, GLASS[2][2], 11); r.box(hard, GREY, 6.75, 7.1, 6.81, 11, 2.3, H); r.box(hard, WHITE, 5.2, 6.97, 6.7, 7.03, 2.3, H); r.box(shine, BLACK, 5.2, 6.95, 5.27, 7.05, 0, 2.3); r.box(shine, BLACK, 5.2, 6.95, 6.7, 7.05, 2.25, 2.32);
  pane(6.2, 7.05, 6.26, 7.95, 'logo'); pane(6.85, 8.0, 7.6, 8.06, 'logo'); // the two open doors
  // White doors: down to the street, to the toilet; and the glass one to the balcony
  const door = (v0: number, v1: number) => { r.box(hard, '#d9d7d2', 5.2, v0 - 0.07, 5.225, v1 + 0.07, 0, 2.12); r.box(hard, '#f1f0ed', 5.22, v0, 5.24, v1, 0.01, 2.05); hard.tint('#d9d8d4'); for (const y of [0.45, 0.85, 1.25, 1.65]) r.box(hard, '#cfcec9', 5.24, v0, 5.242, v1, y, y + 0.01); r.box(shine, '#c9ccce', 5.24, v1 - 0.16, 5.29, v1 - 0.05, 1.0, 1.025); };
  door(4.7, 5.5); door(5.95, 6.7); r.hang('hours', 'e', 5.245, 5.05, 1.55, 0.42, 0.27); r.hang('toilet', 'e', 5.245, 6.3, 1.75, 0.3, 0.075); r.box(shine, INK, 5.2, 5.63, 5.225, 5.85, 0.5, 1.9); r.box(shine, '#b9c4c9', 5.225, 5.65, 5.23, 5.83, 0.53, 1.87, 'e');
  for (const [a, b_] of [[1.02, 1.09], [1.86, 1.93]]) r.box(shine, FRAME, 7.63, a, 7.82, b_, 0, 2.25); r.box(shine, FRAME, 7.63, 1.02, 7.82, 1.93, 2.18, 2.28); r.put(7.8, 1.9, 0, () => { shine.tint(FRAME); for (const [x0, x1, y0, y1] of [[0, 0.8, 0, 0.09], [0, 0.8, 2.08, 2.17], [0, 0.09, 0, 2.17], [0.71, 0.8, 0, 2.17]]) shine.box(x0, y0, 0.0, x1, y1, 0.05); clear.tint('#dfeaf0').box(0.09, 0.09, 0.02, 0.71, 2.08, 0.025, 1, 'ns'); });
  // The balcony: stone tiles, a lamp
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r.box(hard, (i + j) % 3 ? '#aba69c' : '#a29d93', 7.82 + i * 0.53, 0.12 + j * 0.47, 7.81 + (i + 1) * 0.53, 0.11 + (j + 1) * 0.47, 0, 0.012, 'u'); r.box(shine, '#3f4145', 9.0, 1.86, 9.1, 1.98, 2.0, 2.25);
}

/* ---------- what stands around ---------- */
function plant(r: Rooms, u: number, v: number, y: number, size: number, n = 9, pot = '#e8e6e1') { r.put(u, v, 0, () => { r.hard.tint(pot).lathe(0, y, 0, [[0, 0], [size * 0.16, 0], [size * 0.22, size * 0.32], [size * 0.19, size * 0.32], [0, size * 0.28]], 10); for (let i = 0; i < n; i++) { const a = i * 2.4, l = size * (0.55 + ((i * 7) % 5) * 0.1), t = (k: number, w: number): V3 => [Math.sin(a) * l * 0.62 * k + Math.cos(a) * w, y + size * 0.28 + l * (k * 1.2 - k * k * 0.55), Math.cos(a) * l * 0.62 * k - Math.sin(a) * w]; r.leaf.tint(['#4f7d3c', '#5f8f47', '#41692f'][i % 3]); const w = size * 0.06; r.leaf.quad(t(0, -w * 0.4), t(0, w * 0.4), t(0.55, w), t(0.55, -w)); r.leaf.tri(t(0.55, -w), t(0.55, w), t(1, 0)); r.leaf.quad(t(0, w * 0.4), t(0, -w * 0.4), t(0.55, -w), t(0.55, w)); r.leaf.tri(t(0.55, w), t(0.55, -w), t(1, 0)); } }); }
/** One seat; whoever sits in it looks towards +z. */
const SEATS: Record<string, (r: Rooms) => void> = {
  // moulded, on four thin legs
  shell({ hard, shine }) { hard.tint('#dfe2e1'); for (let i = -3; i < 3; i++) { const x = (k: number) => k * 0.07, h = (k: number) => 0.44 + Math.abs(k) ** 2 * 0.003; hard.quad([x(i), h(i), 0.2], [x(i + 1), h(i + 1), 0.2], [x(i + 1), h(i + 1), -0.14], [x(i), h(i), -0.14]); hard.quad([x(i), h(i) - 0.012, -0.14], [x(i + 1), h(i + 1) - 0.012, -0.14], [x(i + 1), h(i + 1) - 0.012, 0.2], [x(i), h(i) - 0.012, 0.2]); }
    const B: [number, number, number][] = [[0.17, 0.44, -0.14], [0.09, 0.56, -0.2], [0.2, 0.68, -0.23], [0.22, 0.78, -0.25], [0.12, 0.84, -0.26]]; for (let i = 1; i < B.length; i++) { const [a, c] = [B[i - 1], B[i]]; hard.quad([-a[0], a[1], a[2]], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [-c[0], c[1], c[2]]); hard.quad([a[0], a[1], a[2] - 0.012], [-a[0], a[1], a[2] - 0.012], [-c[0], c[1], c[2] - 0.012], [c[0], c[1], c[2] - 0.012]); }
    shine.tint('#d5d8d9'); for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) shine.pipe([x * 0.12, 0.43, z * 0.1], [x * 0.21, 0, z * 0.2], 0.01, 0.01, 6); },
  stool({ hard, shine }) { hard.tint(INK).lathe(0, 0.68, 0, [[0, 0], [0.17, 0], [0.18, 0.03], [0, 0.04]], 16); shine.tint(INK); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; shine.pipe([Math.sin(a) * 0.12, 0.68, Math.cos(a) * 0.12], [Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24], 0.011, 0.011, 6); } for (let i = 0; i < 12; i++) { const p = (k: number): V3 => [Math.sin((k * Math.PI) / 6) * 0.205, 0.24, Math.cos((k * Math.PI) / 6) * 0.205]; shine.pipe(p(i), p(i + 1), 0.009, 0.009, 5); } },
  chair({ hard, shine }) { hard.tint('#2c2d31').box(-0.36, 0.2, -0.36, 0.36, 0.43, 0.34); hard.tint('#37383d').box(-0.27, 0.43, -0.22, 0.27, 0.5, 0.33); hard.tint('#2c2d31').box(-0.36, 0.43, -0.4, 0.36, 0.86, -0.24); for (const s of [-1, 1]) hard.box(s * 0.32 - 0.05, 0.43, -0.3, s * 0.32 + 0.05, 0.62, 0.32); shine.tint(INK); for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.28]) shine.pipe([x, 0.2, z], [x, 0, z], 0.016, 0.012, 6); },
  office(r) { office(r, '#26272a', '#1c1d20', '#3a3b3f'); }, light(r) { office(r, '#e4e6e6', '#d9dbdc', '#8c9296'); },
};
function office({ hard, shine }: Rooms, frame: string, foot: string, net: string) {
  hard.tint('#1f2023').box(-0.24, 0.43, -0.22, 0.24, 0.5, 0.25); shine.tint(foot).pipe([0, 0.09, 0], [0, 0.43, 0], 0.028, 0.028, 8); for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5, x = Math.sin(a) * 0.29, z = Math.cos(a) * 0.29; shine.pipe([0, 0.1, 0], [x, 0.075, z], 0.022, 0.016, 6); hard.tint('#141416').lathe(x, 0, z, [[0, 0], [0.028, 0], [0.028, 0.055], [0, 0.055]], 8); }
  const B: [number, number, number][] = [[0.2, 0.55, -0.24], [0.225, 0.72, -0.265], [0.215, 0.9, -0.29], [0.18, 1.04, -0.33]]; hard.tint(net); for (let i = 1; i < B.length; i++) { const [a, c] = [B[i - 1], B[i]]; hard.quad([-a[0], a[1], a[2]], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [-c[0], c[1], c[2]]); hard.quad([a[0], a[1], a[2] - 0.02], [-a[0], a[1], a[2] - 0.02], [-c[0], c[1], c[2] - 0.02], [c[0], c[1], c[2] - 0.02]); shine.tint(frame); for (const s of [-1, 1]) shine.pipe([a[0] * s, a[1], a[2]], [c[0] * s, c[1], c[2]], 0.014, 0.014, 6); hard.tint(net); }
  shine.tint(frame).pipe([-0.18, 1.04, -0.33], [0.18, 1.04, -0.33], 0.014, 0.014, 6); shine.pipe([0, 0.44, -0.2], [0, 0.72, -0.3], 0.022, 0.022, 6); for (const s of [-1, 1]) { shine.pipe([s * 0.24, 0.45, -0.02], [s * 0.28, 0.65, -0.02], 0.016, 0.016, 6); hard.tint(frame).box(s * 0.28 - 0.035, 0.65, -0.13, s * 0.28 + 0.035, 0.675, 0.12); }
  if (frame === '#26272a') { shine.tint(frame).pipe([0, 1.04, -0.33], [0, 1.14, -0.34], 0.014, 0.014, 6); hard.tint(net).box(-0.13, 1.12, -0.36, 0.13, 1.25, -0.32); }
}
function desks(r: Rooms) {
  const { hard, shine } = r;
  for (const { look, box: [a, b, c, d], top, seats } of DESKS) {
    const m = (a + c) / 2, n = (b + d) / 2, seat = { cup: 'shell', low: 'chair', shelf: 'stool', sofa: '', black: 'office', green: 'light', white: 'office', grey: 'office', long: 'office' }[look];
    if (look === 'cup') { r.put(m, n, 0, () => { hard.tint('#eceeed').lathe(0, 0, 0, [[0, 0], [0.24, 0], [0.24, 0.015], [0.06, 0.06], [0.035, 0.2], [0.035, 0.55], [0.09, 0.7], [0.35, 0.715], [0.35, 0.74], [0, 0.74]], 28); }); plant(r, m, n, 0.74, 0.17, 12); }
    else if (look === 'low') { r.put(m, n, 0, () => { shine.tint(INK).lathe(0, 0.42, 0, [[0, 0], [0.27, 0], [0.275, 0.03], [0.265, 0.03], [0.26, 0.01], [0, 0.01]], 22); for (let i = 0; i < 3; i++) { const t = (i * Math.PI * 2) / 3; shine.pipe([Math.sin(t) * 0.23, 0.42, Math.cos(t) * 0.23], [Math.sin(t) * 0.25, 0, Math.cos(t) * 0.25], 0.01, 0.01, 5); } hard.tint('#c8322f').lathe(0.05, 0.43, 0.04, [[0, 0], [0.035, 0], [0.04, 0.08], [0, 0.08]], 10); }); }
    else if (look === 'shelf') { r.box(hard, '#f0efec', a, b, c, d, top - 0.05, top); for (const x of [a + 0.03, c - 0.06]) r.box(shine, INK, x, d - 0.06, x + 0.03, d - 0.03, 0, top - 0.05); }
    else if (look === 'sofa') { // pallets with grey cushions, and a green one
      for (let i = 0; i < 3; i++) { r.box(hard, i % 2 ? '#1f1d1b' : '#37322d', a, b + 0.03, c, d, i * 0.12 + 0.02, i * 0.12 + (i % 2 ? 0.1 : 0.07)); } r.box(hard, '#6a6665', a, b, c, d - 0.12, 0.33, 0.46); r.box(hard, '#726e6c', a, d - 0.2, c, d - 0.06, 0.46, 0.86); r.put(c - 0.28, d - 0.3, 0.3, () => { hard.tint('#5f8271').box(-0.2, 0.47, -0.07, 0.2, 0.84, 0.05); hard.tint('#d9772f').box(-0.205, 0.465, -0.015, 0.205, 0.845, -0.005); }); }
    else { const col = { black: '#26272a', green: '#3d4b49', white: '#eeedea', grey: '#6d7371', long: '#8d9793' }[look]; r.box(hard, col, a, b, c, d, top - 0.03, top);
      const E = 0.055, across = c - a < d - b; for (const e of [0, 1]) { const s = across ? (e ? d - 0.12 : b + 0.07) : e ? c - 0.12 : a + 0.07, bar = (x0: number, x1: number, y0: number, y1: number) => (across ? r.box(shine, BLACK, x0, s, x1, s + E, y0, y1) : r.box(shine, BLACK, s, x0, s + E, x1, y0, y1)), [p, q] = across ? [a + 0.05, c - 0.05] : [b + 0.05, d - 0.05]; bar(p, p + E, 0, top - 0.03); bar(q - E, q, 0, top - 0.03); bar(p, q, 0, E); bar(p, q, top - 0.08, top - 0.03); }
      if (look !== 'white' && look !== 'grey') r.box(shine, '#e6e8e8', m - 0.07, n - 0.16, m + 0.07, n + 0.16, top, top + 0.02); }
    seats.forEach(([u, v, dir], i) => { if (seat) r.put(u, v, [0, -Math.PI / 2, Math.PI / 2, Math.PI][dir], () => SEATS[look === 'green' && i < 3 ? 'light' : seat](r)); });
  }
}
function things(r: Rooms) {
  const { hard, shine, clear, glow, leaf } = r, H = TOP - Y;
  // The bar: sage front, a marble top with a round end, everything on it
  { const [a, b, c, d] = COUNTER, z = (b + d) / 2; r.box(hard, SAGE, a + 0.08, b + 0.12, c - 0.35, d - 0.05, 0, 0.98); r.box(shine, '#e9e7e3', a, b, c - 0.37, d, 0.98, 1.05); r.put(c - 0.375, z, 0, () => shine.tint('#e9e7e3').lathe(0, 0.98, 0, [[0, 0], [0.375, 0], [0.375, 0.07], [0, 0.07]], 28)); r.put(c - 0.12, z, 0, () => shine.tint(INK).pipe([0, 0, 0], [0, 0.98, 0], 0.022, 0.022, 8));
    hard.tint('#b9b6b1'); for (const [x, y, x1, y1] of [[2.1, 3.1, 2.9, 3.4], [2.9, 3.4, 3.5, 3.3], [3.5, 3.3, 4.3, 3.6], [3.0, 3.7, 3.4, 3.35]]) hard.beam(x, -y, x1, -y1, 0.008, Y + 1.05, Y + 1.0515);
    r.put(4.35, 3.45, 0.2, () => { hard.tint('#d8d5cc').box(-0.11, 1.05, -0.13, 0.11, 1.17, 0.13); hard.tint('#e3c21c').box(-0.42, 1.05, -0.02, -0.2, 1.056, 0.18); }); r.put(3.75, 3.42, -0.2, () => { shine.tint('#9b9ea1').box(-0.17, 1.05, -0.12, 0.17, 1.066, 0.12); }); for (const u of [3.45, 3.32]) r.box(hard, '#4a3a33', u, 3.55, u + 0.1, 3.67, 1.05, 1.27);
    hard.tint('#b8322c'); for (let i = 0; i < 4; i++) r.put(2.35 + i * 0.13, 3.3 + (i % 2) * 0.1, 0, () => hard.tint('#b8322c').lathe(0, 1.05, 0, [[0, 0], [0.045, 0], [0.055, 0.05], [0.03, 0.1], [0, 0.1]], 10)); plant(r, 2.1, 3.45, 1.05, 0.34, 14, '#8a5a3a'); plant(r, 4.05, 3.62, 1.05, 0.2, 8);
    r.put(2.75, 3.2, 0.3, () => { for (const x of [-0.12, 0.12]) hard.tint('#b98d57').beam(x, 0.05, 0, -0.03, 0.016, 1.05, 1.55); }); }
  { const [a, b, c, d] = BACK; r.box(hard, '#2f3134', a, b, c, d, 0, 0.9); r.box(hard, '#3f4245', a, b - 0.02, c, d, 0.9, 0.94); r.box(shine, '#26282b', 1.75, 4.14, 2.4, 4.46, 0.94, 1.36); r.box(shine, '#c5c9cb', 1.78, 4.12, 2.37, 4.15, 1.2, 1.32); for (const u of [1.92, 2.22]) shine.tint('#c5c9cb').pipe([u, Y + 1.18, -4.1], [u, Y + 1.18, -3.98], 0.02, 0.014, 6); r.box(shine, '#1a1b1d', 2.55, 4.2, 2.72, 4.42, 0.94, 1.44); for (const y of [1.5, 1.85]) { r.box(hard, '#efede9', 2.9, 4.28, 4.6, 4.49, y, y + 0.03); for (let i = 0; i < 11; i++) r.put(2.98 + i * 0.15, 4.38, 0, () => ((i + (y > 1.6 ? 3 : 0)) % 3 ? shine : hard).tint(['#d9dcdc', '#7a3a2c', '#e6e3da', '#35593f'][i % 4]).lathe(0, y + 0.03, 0, i % 3 ? [[0, 0], [0.035, 0], [0.04, 0.1], [0, 0.1]] : [[0, 0], [0.038, 0], [0.038, 0.16], [0.013, 0.21], [0.013, 0.27], [0, 0.27]], 10)); } }
  // The lounge: the words on the wall, green leaves with a neon line, frames on the column, the tree
  r.hang('welcome', 'e', 0.105, 3.15, 1.75, 2.55, 1.53); r.hang('leaves', 'e', 0.106, 0.85, 1.4, 1.1, 2.4); r.hang('neon', 'e', 0.13, 0.9, 1.85, 0.8, 0.3, r.neon); for (const [m, y] of [[1.41, 1.9], [1.53, 1.62], [1.41, 1.4]]) { r.hang('paper', 'e', 2.605, m + 0.01, y, 0.13, 0.19); r.hang('paper2', 'n', 1.605, 2.475, y, 0.14, 0.19); }
  r.put(0.62, 3.25, 0.2, () => hard.tint('#e6e2da').box(-0.05, 0.5, -0.24, 0.05, 0.74, 0.12));
  { const [u, v] = [7.28, 0.6]; r.put(u, v, 0, () => { shine.tint(INK).pipe([0, 0, 0], [0, 0.35, 0], 0.02, 0.02, 6); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; shine.pipe([0, 0.12, 0], [Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2], 0.012, 0.012, 5); }
    for (let i = 0; i < 11; i++) { const y = 0.28 + i * 0.165, R = 0.44 * (1 - i / 11.6); for (let j = 0; j < 14; j++) { const a = j * 0.449 + i * 0.37, p = (k: number, w: number, h: number): V3 => [Math.sin(a) * R * k + Math.cos(a) * w, y + h, Math.cos(a) * R * k - Math.sin(a) * w]; leaf.tint((i * 5 + j) % 3 ? '#5b7463' : '#cfd8d4'); leaf.tri(p(1, 0, -0.06), p(0.1, 0.1, 0.17), p(0.1, -0.1, 0.17)); leaf.tri(p(0.1, 0.1, 0.17), p(1, 0, -0.06), p(0.1, -0.1, 0.17)); } for (let j = 0; j < 5; j++) { const a = j * 1.257 + i * 0.9; shine.tint((i + j) % 4 ? '#c21f2a' : '#e8e3d6').lathe(Math.sin(a) * R * 0.92, y - 0.06, Math.cos(a) * R * 0.92, [[0, 0], [0.025, 0.01], [0.034, 0.034], [0.025, 0.058], [0, 0.068]], 8); if (j % 2) glow.tint('#ffdf9a').box(Math.sin(a + 0.5) * R * 0.95 - 0.008, y, Math.cos(a + 0.5) * R * 0.95 - 0.008, Math.sin(a + 0.5) * R * 0.95 + 0.008, y + 0.016, Math.cos(a + 0.5) * R * 0.95 + 0.008); } }
    hard.tint('#8f1d24').lathe(0, 2.1, 0, [[0, 0], [0.07, 0.03], [0.02, 0.1], [0, 0.16]], 8); }); }
  for (const [v, y] of [[0.32, 1.8], [0.72, 1.8]]) r.hang('paper2', 'w', 7.645, v, y, 0.24, 0.33); r.hang('paper', 'w', 7.645, 2.6, 1.65, 0.36, 0.5); r.hang('logo', 'w', 7.644, 3.5, 1.65, 0.8, 0.8); r.box(shine, INK, 7.05, 4.36, 7.6, 4.5, 0.02, 0.9); plant(r, 7.3, 4.2, 0, 0.9, 16, '#3a3b3e');
  // The corridor: books and vases on white shelves, the fire extinguisher
  for (const y of [1.0, 1.4, 1.8, 2.2]) { r.box(hard, '#f0efec', 6.4, 4.7, 6.7, 6.5, y, y + 0.05); for (let i = 0; i < 28; i++) if ((i * 3 + Math.round(y * 5)) % 7 > 1) { const v = 4.76 + i * 0.06, h = 0.17 + ((i * 7) % 5) * 0.025; if ((i + Math.round(y * 5)) % 9 === 0) r.put(6.55, v + 0.04, 0, () => hard.tint(['#c9702b', '#e0dbd0', '#8a2f3a'][i % 3]).lathe(0, y + 0.05, 0, [[0, 0], [0.04, 0], [0.055, 0.07], [0.02, 0.15], [0.026, 0.18], [0, 0.18]], 10)); else r.box(hard, ['#7d2430', '#c4742c', '#27343f', '#d8d2c4', '#3f5a4b', '#8f8478'][(i * 5 + Math.round(y * 5)) % 6], 6.48, v, 6.66, v + 0.03 + (i % 3) * 0.009, y + 0.05, y + 0.05 + h); } } r.box(hard, '#4d625b', 6.45, 4.7, 6.7, 6.5, 0, 0.95);
  r.put(6.55, 6.75, 0, () => { shine.tint('#c21d22').lathe(0, 0.08, 0, [[0, 0], [0.07, 0.01], [0.07, 0.36], [0.03, 0.43], [0, 0.43]], 14); shine.tint(INK).box(-0.02, 0.5, -0.02, 0.05, 0.56, 0.02); });
  // The desks: papers along the green wall, tools on a black board, the planter, who works here
  for (let i = 0; i < 4; i++) r.hang(i % 2 ? 'paper' : 'paper2', 'e', 0.106, 8.75 + i * 0.55, 1.75, 0.28, 0.39); r.hang('tools', 'e', 0.107, 7.95, 1.6, 0.62, 0.83); r.hang('next', 'n', 6.32, 1.7, 1.62, 0.5, 0.7); r.hang('qr', 'n', 7.355, 4.725, 1.62, 0.22, 0.28); r.hang('qr', 'e', 4.905, 7.17, 1.62, 0.22, 0.28); r.hang('paper', 'e', 3.105, 10.65, 1.65, 0.3, 0.42); r.hang('paper2', 's', 10.295, 2.92, 1.65, 0.28, 0.39);
  r.box(hard, '#222427', 0.9, 7.85, 1.75, 8.15, 0, 0.82); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) r.box(hard, '#111214', 0.95 + i * 0.27, 7.846, 1.17 + i * 0.27, 7.85, 0.08 + j * 0.37, 0.4 + j * 0.37, 's'); for (let i = 0; i < 4; i++) plant(r, 1.02 + i * 0.2, 8, 0.72, 0.36, 9, '#222427');
  r.put(4.2, 9.75, 0.3, () => { hard.tint('#1d1e21'); hard.lathe(0, 0.75, 0, [[0, 0], [0.17, 0.0], [0.19, 0.1], [0.12, 0.24], [0, 0.27]], 12); }); r.put(4.5, 9.05, 0, () => clear.tint('#e8f1f4').lathe(0, 0.75, 0, [[0, 0], [0.028, 0], [0.036, 0.1]], 12));
  // The meeting room: a screen above a stand of glass, words on the green wall
  r.box(shine, INK, 7.3, 7.115, 8.9, 7.16, 1.35, 2.25); r.hang('screen', 'n', 7.165, 8.1, 1.8, 1.54, 0.84); r.box(shine, BLACK, 7.2, 7.12, 9.1, 7.5, 0.52, 0.56); for (const u of [7.2, 9.06]) for (const v of [7.12, 7.46]) r.box(shine, BLACK, u, v, u + 0.04, v + 0.04, 0, 0.52); r.box(hard, '#1d1f22', 7.35, 7.18, 7.8, 7.45, 0.56, 0.7); r.hang('next', 'w', 9.895, 9.2, 1.75, 0.6, 0.84); r.box(hard, '#f1efe8', 8.3, 9.55, 8.5, 9.83, 0.752, 0.756);
  // Outside: the round black table, an ashtray, the bin
  r.put(9.62, 0.95, 0, () => { shine.tint('#8f9396').lathe(0, 0, 0, [[0, 0], [0.13, 0], [0.13, 0.62], [0.115, 0.66], [0, 0.66]], 18); shine.tint(INK).box(-0.07, 0.48, 0.11, 0.07, 0.55, 0.135); }); r.put(8.1, 0.42, 0, () => { shine.tint(INK).lathe(0, 0.5, 0, [[0, 0], [0.2, 0], [0.205, 0.03], [0.195, 0.03], [0.19, 0.01], [0, 0.01]], 20); for (let i = 0; i < 3; i++) { const a = i * 2.094; shine.pipe([Math.sin(a) * 0.17, 0.5, Math.cos(a) * 0.17], [Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18], 0.009, 0.009, 5); } }); plant(r, 8.12, 0.42, 0.51, 0.55, 14, '#2c2d30');
  // Spots on black rails
  for (const [u0, u1, v] of [[1, 4.6, 2.4], [5.2, 7, 2.4], [0.6, 3, 8.4], [3.6, 6.2, 9.2], [7.6, 9.3, 9.1]]) { r.box(shine, INK, u0, v - 0.015, u1, v + 0.015, H - 0.04, H); const n = Math.round((u1 - u0) / 0.6); for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / n, s = i % 2 ? 0.07 : -0.07; shine.tint(INK).pipe([u, TOP - 0.05, -v], [u, TOP - 0.17, -v - s], 0.032, 0.036, 10); glow.tint('#fff0d6').pipe([u, TOP - 0.168, -v - s], [u, TOP - 0.173, -v - s * 1.05], 0.03, 0.03, 10, true); } } glow.tint('#fff3df'); for (const v of [5.2, 6.4]) r.put(5.95, v, 0, () => glow.lathe(0, H - 0.02, 0, [[0.1, 0.02], [0.1, 0], [0, 0]], 16));
}

/** Where the lamps hang that light the rooms, above the ground there. */
export const HUB_LAMPS = [[1.6, 2.4], [5, 2.2], [5.95, 5.8], [1.6, 8.6], [4.6, 9.2], [8.4, 9.1]].map(([u, v]) => { const [x, y] = out(u, v); return new THREE.Vector3(x + OX, CEILING - 0.45 + BASE - heightAt(x + OX, y + OY), y + OY); });

export function makeHub() {
  const r = new Rooms(), g = new THREE.Group(), far = new THREE.LOD(), [mx, my] = out(WIDE / 2, DEEP / 2), mid = new THREE.Vector3(mx + OX, 0, my + OY); shell(r); desks(r); things(r);
  const map = picture(), text = { map, alphaTest: 0.4 }, wood = boards(), std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const list: [Shape, THREE.Material, boolean][] = [
    [r.floor, std({ map: wood, roughness: 0.55 }), false], [r.sunny, std({ map: wood, roughness: 0.55 }), false], [r.hard, std({ roughness: 0.88 }), true], [r.shine, std({ roughness: 0.38, metalness: 0.35 }), true], [r.leaf, std({ roughness: 1, side: THREE.DoubleSide }), true],
    [r.names, std({ ...text, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }), false], [r.neon, new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.1 }), false], [r.glow, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), false], [r.clear, std({ transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }), false],
  ];
  const [ax, ay] = out(0, 0);
  for (const [q, m, cast] of list) {
    if (q.empty) continue;
    for (let k = 0; k < q.pos.length; k += 3) { const a = q.pos[k], b = q.pos[k + 2], n = q.nor[k], l = q.nor[k + 2], x = ax + OX + a * C + b * S, z = ay + OY - a * S + b * C; q.pos[k] = x; q.pos[k + 2] = z; q.pos[k + 1] += BASE - heightAt(x, z); q.nor[k] = n * C + l * S; q.nor[k + 2] = l * C - n * S; }
    const o = q.mesh(m, cast, q !== r.sunny); if (q === r.clear) o.renderOrder = 2; g.add(o);
  }
  // Only worth drawing from close by
  far.position.copy(mid); g.position.copy(mid).negate(); far.addLevel(g, 0); far.addLevel(new THREE.Group(), 45); return far;
}
