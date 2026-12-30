/** Turns the descriptions of shared/looks.ts into houses: real openings in the walls, balconies, shop windows, roofs. */
import * as THREE from 'three';
import type { Pt } from '../../shared/world.js';
import { heightOf, type Look } from '../../shared/looks.js';
import { drawn, type Surface } from './assets.js';
import { NOISE } from './ground.js';
import { Shape, type V3 } from './shape.js';

/* ---------- the atlas: what one sees in the openings, with the frames ---------- */
const SIZE = 2048, SHOPS = ['c', 'm', 'p', 'o', 'k', 'b', 'e', 'x'] as const; // 512 each, two rows
type Pane = 'curtain' | 'dark' | 'half' | 'shut' | 'wide' | 'wideshut' | 'widedark' | 'tall' | 'balcony' | 'balcony2' | 'small' | 'office' | 'office2' | 'door' | 'glassdoor' | 'garage' | 'ac' | 'pierced' | 'loggia' | 'big';
const PANES: Pane[] = ['curtain', 'dark', 'half', 'shut', 'wide', 'wideshut', 'widedark', 'tall', 'balcony', 'balcony2', 'small', 'office', 'office2', 'door', 'glassdoor', 'garage', 'ac', 'pierced', 'loggia', 'big']; // 256 each
type UV = [number, number, number, number];
const at = (x: number, y: number, z: number): UV => { const e = 1.5 / SIZE; return [x / SIZE + e, 1 - (y + z) / SIZE + e, (x + z) / SIZE - e, 1 - y / SIZE - e]; };
export const pane = (p: Pane): UV => { const i = PANES.indexOf(p); return at((i % 8) * 256, 1024 + Math.floor(i / 8) * 256, 256); };
const shop = (k: string): UV => { const i = Math.max(0, SHOPS.indexOf(k as 'c')); return at((i % 4) * 512, Math.floor(i / 4) * 512, 512); };

/** px: how sharp the pictures get. */
function atlas(px: number) {
  const paint = (glow: boolean) => (c: CanvasRenderingContext2D) => {
    c.scale(c.canvas.width / SIZE, c.canvas.width / SIZE);
    let s = 7; const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const r = (x: number, y: number, w: number, h: number, f: string | CanvasGradient) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
    const down = (y0: number, y1: number, ...stops: string[]) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((q, i) => g.addColorStop(i / (stops.length - 1), q)); return g; };
    c.fillStyle = '#000'; c.fillRect(0, 0, SIZE, SIZE);
    const cell = (x: number, y: number, z: number, draw: () => void) => { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, z, z); c.clip(); draw(); c.restore(); };

    /* shops: the room behind, goods, then the glass and its frame */
    SHOPS.forEach((k, i) => cell((i % 4) * 512, Math.floor(i / 4) * 512, 512, () => {
      const z = 512, wall = { c: '#d9d2c6', m: '#e4e2d8', p: '#eef4f0', o: '#cfd3d4', k: '#5a4130', b: '#d9b88a', e: '#c9d2dc', x: '#8b877e' }[k];
      r(0, 0, z, z, glow ? '#ffe2b4' : wall); r(0, 0, z, 70, glow ? '#fff4dc' : down(0, 70, '#f4f1e8', '#b9b4a8')); r(0, 430, z, 82, glow ? '#7a6448' : down(430, 512, '#6e675c', '#8d8578'));
      for (let q = 0; q < 6; q++) r(40 + q * 80, 26, 46, 12, '#ffffff');
      const goods = (n: number, y: number, h: number, colors: string[], w = 22) => { for (let q = 0; q < n; q++) { const x = 20 + (q / n) * 470, g = h * (0.55 + rand() * 0.45); r(x, y - g, w * (0.6 + rand() * 0.5), g, colors[Math.floor(rand() * colors.length)]); } };
      const shelf = (y: number) => r(16, y, 480, 7, glow ? '#c8a878' : '#8f887a');
      if (k === 'c') { for (const y of [110, 262]) { r(16, y, 480, 5, '#6b6b6e'); for (let q = 0; q < 30; q++) { const x = 20 + q * 15.8, h = 86 + rand() * 40; r(x, y + 5, 13, h, ['#2f3a52', '#a83a3a', '#d9cdb8', '#41604c', '#1f1f24', '#8a8f9a', '#c98a4a', '#e8e6e0'][Math.floor(rand() * 8)]); } } for (const x of [90, 250, 400]) { c.fillStyle = '#e6dccb'; c.beginPath(); c.arc(x, 236, 17, 0, 7); c.fill(); r(x - 26, 256, 52, 104, ['#2c4a78', '#8f2f38', '#dcd6c8'][Math.floor(x / 160)]); r(x - 20, 360, 17, 100, '#24262c'); r(x + 3, 360, 17, 100, '#24262c'); } }
      if (k === 'm') { for (const y of [170, 260, 350, 440]) { goods(34, y, 62, ['#c23b2e', '#e0b23a', '#2f7a46', '#2f5fa8', '#e9e4d6', '#d9722e'], 14); shelf(y); } r(330, 90, 150, 60, '#d62b27'); }
      if (k === 'p') { for (const y of [160, 240, 320, 400]) { goods(40, y, 44, ['#ffffff', '#cfe6da', '#7fb8d8', '#e6eef2', '#58a878', '#e8c9d2'], 11); shelf(y); } r(190, 90, 130, 130, '#0f8f46'); r(240, 104, 30, 102, '#ffffff'); r(204, 140, 102, 30, '#ffffff'); r(60, 380, 390, 100, glow ? '#e8dcc4' : '#dfe6e2'); }
      if (k === 'o') { r(40, 300, 170, 14, '#7a5a3e'); r(290, 300, 180, 14, '#7a5a3e'); for (const x of [90, 350]) { r(x, 236, 70, 48, '#20242a'); r(x + 4, 240, 62, 40, glow ? '#a8c8ff' : '#4a6a8a'); r(x + 30, 284, 10, 16, '#33363b'); } r(230, 110, 56, 250, '#a9adae'); r(30, 90, 110, 80, '#b8c4c8'); }
      if (k === 'k') { r(0, 330, z, 20, '#3a281a'); for (let q = 0; q < 5; q++) { r(26 + q * 100, 296, 62, 9, '#8a6644'); r(52 + q * 100, 305, 8, 120, '#2b2320'); r(16 + q * 100, 352, 26, 60, '#6b3a2a'); r(74 + q * 100, 352, 26, 60, '#6b3a2a'); } for (let q = 0; q < 4; q++) { c.fillStyle = '#ffcf80'; c.beginPath(); c.arc(70 + q * 125, 130, 20, 0, 7); c.fill(); r(69 + q * 125, 40, 3, 72, '#1c1612'); } goods(30, 230, 50, ['#7a2f24', '#2f5a3a', '#c9a23a', '#e6d9c0'], 9); }
      if (k === 'b') { for (const y of [180, 260]) { goods(22, y, 40, ['#c98d4b', '#a8652c', '#e0b070', '#8a5228'], 26); shelf(y); } r(30, 340, 450, 120, glow ? '#ffeac0' : '#efe4cf'); goods(20, 400, 34, ['#c98d4b', '#e8c890', '#7a3f1e', '#f0e0c0'], 22); }
      if (k === 'e') { for (const [x, y, w, h] of [[30, 90, 190, 116], [250, 96, 150, 96], [420, 110, 74, 60]]) { r(x, y, w, h, '#15171b'); r(x + 6, y + 6, w - 12, h - 12, glow ? '#9fd0ff' : down(y, y + h, '#5a86b8', '#27435f')); } for (let q = 0; q < 5; q++) { r(26 + q * 96, 300, 80, 150, q % 2 ? '#e6e8ea' : '#b9bdc2'); c.fillStyle = '#50565e'; c.beginPath(); c.arc(66 + q * 96, 380, 25, 0, 7); c.fill(); } }
      if (k === 'x') { r(0, 0, z, z, glow ? '#0c0a08' : '#6f6b62'); for (let q = 0; q < 9; q++) { r(20 + (q % 3) * 160 + rand() * 12, 80 + Math.floor(q / 3) * 130, 140, 116, glow ? '#0c0a08' : ['#cfc8b6', '#bfb8a4', '#d9d4c6'][q % 3]); } }
      if (!glow) { r(0, 0, z, z, 'rgba(22,28,34,.16)'); c.fillStyle = 'rgba(205,222,236,.10)'; for (const x of [40, 270]) { c.beginPath(); c.moveTo(x, z); c.lineTo(x + 170, 0); c.lineTo(x + 250, 0); c.lineTo(x + 80, z); c.fill(); } r(0, 0, z, 130, down(0, 130, 'rgba(0,0,0,.55)', 'rgba(0,0,0,0)')); }
      const f = glow ? '#000' : '#e8e8e6'; for (const x of [0, 250, 498]) r(x, 0, 14, z, f); r(0, 0, z, 14, f); r(0, 480, z, 32, f); r(0, 96, z, 9, f);
    }));

    /* windows, doors and the like */
    PANES.forEach((p, i) => cell((i % 8) * 256, 1024 + Math.floor(i / 8) * 256, 256, () => {
      const z = 256, F = glow ? '#000' : '#f4f3ef', warm = ['#ffcf8a', '#ffdba6', '#ffc070'][i % 3];
      const glass = (x: number, y: number, w: number, h: number) => { if (glow) return r(x, y, w, h, down(y, y + h, warm, '#c98a44')); const g = c.createLinearGradient(x, y, x + w * 0.5, y + h); g.addColorStop(0, '#8296a5'); g.addColorStop(0.35, '#46545f'); g.addColorStop(1, '#1b2127'); r(x, y, w, h, g); c.fillStyle = 'rgba(214,230,242,.16)'; c.beginPath(); c.moveTo(x + w * 0.1, y + h); c.lineTo(x + w * 0.5, y); c.lineTo(x + w * 0.7, y); c.lineTo(x + w * 0.3, y + h); c.fill(); };
      const cloth = (x: number, y: number, w: number, h: number) => { for (let q = 0; q < w; q += 7) r(x + q, y, 7, h, glow ? '#ffdcaa' : `rgba(236,231,219,${0.62 + 0.25 * Math.sin(q * 0.9)})`); };
      const slats = (x: number, y: number, w: number, h: number, col = '#e2dfd6') => { r(x, y, w, h, glow ? '#1a1109' : col); for (let q = 0; q < h; q += 8) r(x, y + q, w, 1.5, glow ? '#000' : 'rgba(60,56,48,.38)'); };
      const frame = (x: number, y: number, w: number, h: number, bars: number[], t = 13) => { r(x, y, w, t, F); r(x, y + h - t, w, t, F); r(x, y, t, h, F); r(x + w - t, y, t, h, F); for (const b of bars) r(x + w * b - t * 0.7, y, t * 1.4, h, F); };
      const shade = () => { if (!glow) r(0, 0, z, 26, down(0, 26, 'rgba(0,0,0,.4)', 'rgba(0,0,0,0)')); };
      glass(0, 0, z, z);
      if (p === 'curtain') { cloth(12, 12, 74, 232); cloth(170, 12, 74, 232); frame(0, 0, z, z, [0.5]); }
      if (p === 'dark') frame(0, 0, z, z, [0.5]);
      if (p === 'half') { slats(10, 0, 236, 120); frame(0, 0, z, z, [0.5]); r(10, 118, 236, 6, F); }
      if (p === 'shut') { slats(0, 0, z, z); frame(0, 0, z, z, [], 9); }
      if (p === 'wide') { cloth(10, 12, 60, 232); cloth(186, 12, 60, 232); frame(0, 0, z, z, [0.33, 0.67], 9); }
      if (p === 'wideshut') { slats(6, 0, 82, z); slats(88, 0, 82, 90); frame(0, 0, z, z, [0.33, 0.67], 9); }
      if (p === 'widedark') { slats(170, 0, 80, 140); frame(0, 0, z, z, [0.33, 0.67], 9); }
      if (p === 'tall') { cloth(16, 10, 224, 90); frame(0, 0, z, z, [], 20); r(0, 90, z, 12, F); }
      if (p === 'balcony' || p === 'balcony2') { if (p === 'balcony') cloth(130, 10, 110, 236); else slats(96, 0, 156, 100); frame(0, 0, 92, z, [], 10); r(0, 190, 92, 66, F); frame(92, 0, 164, 190, [0.5], 10); r(92, 190, 164, 66, glow ? '#000' : '#b9b3a6'); }
      if (p === 'small') { r(0, 0, z, z, glow ? '#dfe9ff' : '#9fb0b8'); frame(0, 0, z, z, [], 30); }
      if (p === 'office') { for (const x of [0, 128]) slats(x + 6, 8, 116, 70 + x * 0.6, '#d3d1c8'); frame(0, 0, z, z, [0.25, 0.5, 0.75], 7); r(0, 176, z, 7, F); }
      if (p === 'office2') { cloth(8, 8, 110, 170); frame(0, 0, z, z, [0.25, 0.5, 0.75], 7); r(0, 176, z, 7, F); }
      if (p === 'door') { r(0, 0, z, z, glow ? '#000' : '#6b4128'); if (!glow) { for (const x of [28, 140]) for (const y of [30, 150]) { r(x, y, 88, 90, '#54311d'); r(x + 7, y + 7, 74, 76, '#774a2e'); } r(120, 0, 5, z, '#3a2113'); r(132, 128, 8, 28, '#c9b98a'); } else r(28, 30, 88, 90, '#6a4a22'); }
      if (p === 'glassdoor') { frame(0, 0, z, z, [0.5], 16); r(0, 210, z, 46, F); r(110, 110, 8, 50, glow ? '#000' : '#6a6e74'); r(138, 110, 8, 50, glow ? '#000' : '#6a6e74'); }
      if (p === 'garage') { r(0, 0, z, z, glow ? '#000' : '#c3bfb4'); if (!glow) for (let q = 0; q < z; q += 32) { r(0, q, z, 3, 'rgba(40,38,34,.5)'); r(0, q + 3, z, 5, 'rgba(255,255,255,.25)'); } }
      if (p === 'ac') { r(0, 0, z, z, glow ? '#000' : '#dedcd5'); if (!glow) { c.fillStyle = '#4b4e53'; c.beginPath(); c.arc(96, 128, 86, 0, 7); c.fill(); c.strokeStyle = '#c4c4c0'; c.lineWidth = 5; for (let q = 14; q < 86; q += 15) { c.beginPath(); c.arc(96, 128, q, 0, 7); c.stroke(); } for (let q = 0; q < 6; q++) r(204, 40 + q * 26, 36, 8, '#b0aea6'); } }
      if (p === 'pierced') { r(0, 0, z, z, glow ? '#000' : '#eceae4'); if (!glow) for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { const X = x * 43 + (y % 2 ? 21 : 0); r(X + 5, y * 32 + 6, 32, 20, '#3f4148'); r(X + 5, y * 32 + 6, 32, 5, '#22242a'); } }
      if (p === 'loggia') { r(0, 0, z, z, glow ? '#3a2814' : '#8d857a'); r(120, 40, 110, 216, F); glass(130, 50, 90, 196); cloth(130, 50, 40, 196); r(24, 60, 70, 110, F); glass(32, 68, 54, 94); }
      if (p === 'big') { frame(0, 0, z, z, [0.25, 0.5, 0.75], 6); r(0, 82, z, 6, F); r(0, 168, z, 6, F); }
      if (!['shut', 'ac', 'pierced', 'garage'].includes(p)) shade();
    }));
  };
  return { map: drawn(px, px, paint(false)), emissiveMap: drawn(px / 2, px / 2, paint(true)) };
}

/* ---------- outlines ---------- */
const area = (p: Pt[]) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
/** The outline moved inwards (out when d < 0). */
export function inset(p: Pt[], d: number): Pt[] {
  return p.map(([x, y], i) => {
    const [ax, ay] = p[(i + p.length - 1) % p.length], [bx, by] = p[(i + 1) % p.length];
    const e = (X: number, Y: number): Pt => { const l = Math.hypot(X, Y) || 1; return [-Y / l, X / l]; }, m = e(x - ax, y - ay), n = e(bx - x, by - y), k = 1 + m[0] * n[0] + m[1] * n[1];
    return [x + ((m[0] + n[0]) / Math.max(0.35, k)) * d, y + ((m[1] + n[1]) / Math.max(0.35, k)) * d];
  });
}
/** Without corners that hardly bend, going round so that the house is on the left of every wall. */
export function tidy(outline: Pt[]): Pt[] {
  const p = area(outline) > 0 ? outline : [...outline].reverse();
  const q = p.filter(([x, y], i) => { const [ax, ay] = p[(i + p.length - 1) % p.length], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay) || 1; return Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / l > 0.3; });
  return q.length > 2 ? q : p;
}

/** One side of a house. s: metres from its left corner seen from the street, y: up, o: out of the wall. */
export class Side {
  readonly l: number; readonly heading: number; private ux: number; private uz: number; private nx: number; private nz: number;
  constructor(private a: Pt, b: Pt) { this.l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; this.ux = (b[0] - a[0]) / this.l; this.uz = (b[1] - a[1]) / this.l; this.nx = -this.uz; this.nz = this.ux; this.heading = (Math.atan2(this.nx, -this.nz) * 180) / Math.PI; }
  p(s: number, y: number, o = 0): V3 { return [this.a[0] + this.ux * s + this.nx * o, y, this.a[1] + this.uz * s + this.nz * o]; }
  rect(q: Shape, s0: number, y0: number, s1: number, y1: number, o = 0, u?: UV) { if (s1 - s0 < 0.005 || y1 - y0 < 0.005) return; if (u) q.quad(this.p(s0, y0, o), this.p(s1, y0, o), this.p(s1, y1, o), this.p(s0, y1, o), u); else q.sheet(this.p(s0, y0, o), this.p(s1, y0, o), this.p(s1, y1, o), this.p(s0, y1, o), 3); }
  /** faces: f front, t top, b bottom, s sides. */
  box(q: Shape, s0: number, y0: number, s1: number, y1: number, o0: number, o1: number, faces = 'ftbs') {
    if (faces.includes('f')) this.rect(q, s0, y0, s1, y1, o1);
    if (faces.includes('t')) q.sheet(this.p(s0, y1, o1), this.p(s1, y1, o1), this.p(s1, y1, o0), this.p(s0, y1, o0), 3);
    if (faces.includes('b')) q.sheet(this.p(s0, y0, o0), this.p(s1, y0, o0), this.p(s1, y0, o1), this.p(s0, y0, o1), 3);
    if (faces.includes('s')) { q.sheet(this.p(s0, y0, o0), this.p(s0, y0, o1), this.p(s0, y1, o1), this.p(s0, y1, o0), 3); q.sheet(this.p(s1, y0, o1), this.p(s1, y0, o0), this.p(s1, y1, o0), this.p(s1, y1, o1), 3); }
  }
}
/** What a colour has to be so that the texture under it comes out as described. */
const over = (c: string, avg: V3): V3 => { const q = new THREE.Color(c); return [Math.min(3, q.r / avg[0]), Math.min(3, q.g / avg[1]), Math.min(3, q.b / avg[2])]; };
export const tiled = (c: string) => over(c, [0.36, 0.13, 0.05]), slated = (c: string) => over(c, [0.17, 0.16, 0.155]);
/** Grey or white, so not made of clay. */
const pale = (c: string) => { const n = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return Math.max(...n) > 110 && Math.max(...n) - Math.min(...n) < 24; };
export const sides = (outline: Pt[]) => { const p = tidy(outline); return p.map((a, i) => new Side(p[(i + 1) % p.length], a)); };

interface Hole { s0: number; y0: number; s1: number; y1: number }

export interface Materials { tiles: Surface; slate: Surface; plaster: Surface }
/** Collects everything and makes a handful of meshes of it. */
export class Builder {
  readonly walls = new Shape(); readonly trim = new Shape(); readonly roof = new Shape(); readonly flat = new Shape(); readonly metal = new Shape(); readonly glass = new Shape(); private on: number[] = [];
  private seed = 11; readonly rand = () => { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; };
  slab(c: string) { this.flat.color = slated(c); return this.flat; }
  /** Something from the atlas; bright: how much of it glows at night. */
  put(side: Side, s0: number, y0: number, s1: number, y1: number, o: number, u: UV, tint = '#ffffff', bright = 0) { const n = this.glass.pos.length; this.glass.tint(tint); side.rect(this.glass, s0, y0, s1, y1, o, u); for (let k = (this.glass.pos.length - n) / 3; k > 0; k--) this.on.push(bright); }
  /** One in three windows has the light on. */
  light() { return this.rand() < 0.36 ? 0.45 + this.rand() * 0.55 : 0; }

  /** A window set back into the wall, with its sill. */
  window(side: Side, h: Hole, p: Pane, tint: string, trim: string, o: { depth?: number; sill?: boolean; bright?: number } = {}) {
    const d = o.depth ?? 0.17, w = this.walls, { s0, y0, s1, y1 } = h, q = (a: number, b: number, c: number, e: number) => w.sheet(side.p(a, b, 0), side.p(a, b, -d), side.p(c, e, -d), side.p(c, e, 0), 3);
    q(s0, y0, s0, y1); w.sheet(side.p(s1, y0, -d), side.p(s1, y0, 0), side.p(s1, y1, 0), side.p(s1, y1, -d), 3); w.sheet(side.p(s0, y1, -d), side.p(s1, y1, -d), side.p(s1, y1, 0), side.p(s0, y1, 0), 3); w.sheet(side.p(s0, y0, 0), side.p(s1, y0, 0), side.p(s1, y0, -d), side.p(s0, y0, -d), 3);
    this.put(side, s0, y0, s1, y1, -d + 0.02, pane(p), tint, o.bright ?? this.light());
    if (o.sill !== false) side.box(this.trim.tint(trim), s0 - 0.07, y0 - 0.06, s1 + 0.07, y0, -0.02, 0.09, 'ftb');
  }
  /** The wall itself, around the holes. */
  wall(side: Side, s0: number, s1: number, y0: number, y1: number, holes: Hole[], color: string) {
    this.walls.tint(color); let s = s0;
    for (const h of [...holes].sort((a, b) => a.s0 - b.s0)) { side.rect(this.walls, s, y0, h.s0, y1); side.rect(this.walls, h.s0, y0, h.s1, h.y0); side.rect(this.walls, h.s0, h.y1, h.s1, y1); s = h.s1; }
    side.rect(this.walls, s, y0, s1, y1);
  }
  railing(side: Side, s0: number, s1: number, y: number, o: number, look: Look, ends = true) {
    const kind = look.rail ?? 'bars', c = look.railing ?? '#55585c', paths: [V3, V3][] = [[side.p(s0, y, o), side.p(s1, y, o)], ...(ends ? [[side.p(s0, y, 0), side.p(s0, y, o)], [side.p(s1, y, 0), side.p(s1, y, o)]] as [V3, V3][] : [])];
    if (kind === 'solid') { for (const [a, b] of paths) this.trim.tint(c).beam(a[0], a[2], b[0], b[2], 0.1, y - 0.02, y + 0.92, 3); return; }
    if (kind === 'stone') { // round balusters under a heavy rail
      for (const [a, b] of paths) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 0.27)); this.trim.tint(c).beam(a[0], a[2], b[0], b[2], 0.16, y + 0.84, y + 0.96, 3); this.trim.beam(a[0], a[2], b[0], b[2], 0.14, y, y + 0.1, 3); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; this.trim.lathe(a[0] + (b[0] - a[0]) * t, y + 0.1, a[2] + (b[2] - a[2]) * t, [[0.035, 0], [0.075, 0.24], [0.035, 0.52], [0.05, 0.74]], 5); } }
      return;
    }
    if (kind === 'glass') { // milky panes between posts
      for (const [a, b] of paths) { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 1.1)); this.metal.tint(c); for (const h of [0.06, 0.96]) this.metal.beam(a[0], a[2], b[0], b[2], 0.05, y + h - 0.03, y + h + 0.03); for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[2] + ((b[2] - a[2]) * k) / n; this.metal.box(x - 0.025, y, z - 0.025, x + 0.025, y + 0.96, z + 0.025, 1, 'nsew'); } this.trim.tint('#c9d8d2').beam(a[0], a[2], b[0], b[2], 0.02, y + 0.12, y + 0.9, 3); }
      return;
    }
    this.metal.tint(c);
    for (const [a, b] of paths) {
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(l / (kind === 'curly' ? 0.34 : 0.16))), P = (t: number, h: number): V3 => [a[0] + (b[0] - a[0]) * t, y + h, a[2] + (b[2] - a[2]) * t];
      for (const h of [0.1, 0.98]) this.metal.beam(a[0], a[2], b[0], b[2], 0.045, y + h - 0.02, y + h + 0.02);
      const post = (t: number, h0: number, h1: number, w = 0.011) => { const [x, , z] = P(t, 0), dx = ((b[0] - a[0]) / l) * w, dz = ((b[2] - a[2]) / l) * w; this.metal.quad([x - dx, y + h0, z - dz], [x + dx, y + h0, z + dz], [x + dx, y + h1, z + dz], [x - dx, y + h1, z - dz]); };
      for (let k = 0; k <= n; k++) post(k / n, 0.1, 0.98);
      if (kind === 'curly') for (let k = 0; k < n; k++) for (let q = 0; q < 8; q++) { const e = (v: number): V3 => { const t = (v / 8) * Math.PI * 2; return P((k + 0.5 + Math.sin(t) * 0.33) / n, 0.54 + Math.cos(t) * 0.3); }, u = e(q), v = e(q + 1); this.metal.quad([u[0], u[1] - 0.012, u[2]], [v[0], v[1] - 0.012, v[2]], [v[0], v[1] + 0.012, v[2]], [u[0], u[1] + 0.012, u[2]]); }
    }
  }

  /** One floor of one side. */
  floor(side: Side, look: Look, letters: string, y0: number, y1: number, ground: boolean) {
    const exact = letters[0] === '=', L = exact ? letters.slice(1) : letters, l = side.l, bay = look.bay ?? 3.1, n = exact ? L.length : Math.max(1, Math.round(l / bay)), w = l / n, wall = (ground && look.base) || look.wall, frame = look.frame ?? '#f0ede6', trim = look.trim ?? '#ddd6c6', holes: Hole[] = [], pick = <V>(q: V[]) => q[Math.floor(this.rand() * q.length)], tight = w < 2;
    for (let k = 0; k < n; k++) {
      let c = L[(k + (exact ? 0 : Math.floor((L.length - (n % L.length)) / 2))) % L.length]; if (tight && !'.sDCSEAPg'.includes(c)) c = w < 1.2 ? '.' : 's';
      const m = (k + 0.5) * w, a = k * w, b = a + w; this.walls.tint(wall);
      const open = (s0: number, y: number, s1: number, t: number) => { const h = { s0, y0: y, s1, y1: t }; holes.push(h); return h; }, win = (wide: number, y: number, h: number, p: Pane) => this.window(side, open(m - wide / 2, y0 + y, m + wide / 2, y0 + y + h), p, frame, trim);
      if (c === 'w') win(Math.min(1.35, w - 0.6), 0.95, Math.min(1.42, y1 - y0 - 1.3), pick(['curtain', 'curtain', 'dark', 'half', 'half', 'shut']));
      if (c === 'W') win(Math.min(2.2, w - 0.5), 0.92, Math.min(1.45, y1 - y0 - 1.3), pick(['wide', 'wide', 'wideshut', 'widedark']));
      if (c === 's') win(0.62, 1.45, 0.62, 'small');
      if (c === 't') win(Math.min(0.85, w - 0.5), 0.5, Math.min(2, y1 - y0 - 0.9), 'tall');
      if (c === 'R') this.window(side, open(a + 0.12, y0 + 0.95, b - 0.12, y1 - 0.62), pick(['office', 'office', 'office2', 'widedark']), frame, trim, { depth: 0.14 });
      if (c === 'O') this.window(side, open(a + 0.22, y0 + 0.35, b - 0.22, y1 - 0.4), pick(['big', 'big', 'office2']), '#c9ccd0', trim, { depth: 0.12, sill: false });
      if (c === 'd') { this.window(side, open(m - 0.75, y0 + 0.06, m + 0.75, y0 + 2.25), pick(['balcony', 'balcony2']), frame, trim, { sill: false }); this.railing(side, m - 0.85, m + 0.85, y0 + 0.02, 0.14, { ...look, rail: 'bars' }); }
      if (c === 'B' || c === 'G' || c === 'C') {
        const s0 = c === 'C' ? a + (k ? 0 : 0.1) : a + w * 0.05, s1 = c === 'C' ? b - (k === n - 1 ? 0.1 : 0) : b - w * 0.05, o = 1.15; this.window(side, open(m - Math.min(1.15, w * 0.36), y0 + 0.08, m + Math.min(1.15, w * 0.36), y0 + 2.3), pick(['balcony', 'balcony2']), frame, trim, { sill: false });
        side.box(this.trim.tint(look.rail === 'curly' ? '#8d9096' : trim), s0, y0 - 0.16, s1, y0 + 0.02, 0, o); this.railing(side, s0, s1, y0, o - 0.05, look);
        if (c !== 'B') { const on = this.light(); this.put(side, s0, y0 + 0.92, s1, y1 - 0.18, o - 0.06, pane(pick(['big', 'office2', 'widedark'])), frame, on); const L2 = new Side(this.xy(side.p(s0, 0, 0)), this.xy(side.p(s0, 0, o - 0.06))), R2 = new Side(this.xy(side.p(s1, 0, o - 0.06)), this.xy(side.p(s1, 0, 0))); for (const e of [L2, R2]) this.put(e, 0, y0 + 0.92, e.l, y1 - 0.18, 0, pane('dark'), frame, on); side.box(this.trim.tint(trim), s0, y1 - 0.2, s1, y1 - 0.14, 0, o); }
        else if (this.rand() < 0.3) this.laundry(side, s0 + 0.3, s1 - 0.3, y0 + 1.75, o * 0.8);
        if (c === 'B' && this.rand() < 0.28) this.dish(side, s1 - 0.25, y0 + 1.25, o);
      }
      if (c === 'U') { // a dark room behind bare columns, bricked up to the height of the knee
        const t = y1 - 0.3, h = open(a + 0.16, y0 + 0.02, b - 0.16, t), brick = this.rand() < 0.45; this.walls.tint('#8f8a80'); this.walls.sheet(side.p(h.s0, y0, 0), side.p(h.s0, y0, -0.9), side.p(h.s0, t, -0.9), side.p(h.s0, t, 0), 3); this.walls.sheet(side.p(h.s1, y0, -0.9), side.p(h.s1, y0, 0), side.p(h.s1, t, 0), side.p(h.s1, t, -0.9), 3); this.walls.sheet(side.p(h.s0, t, -0.9), side.p(h.s1, t, -0.9), side.p(h.s1, t, 0), side.p(h.s0, t, 0), 3);
        this.walls.tint(brick ? '#a5583e' : '#5a4a42'); side.rect(this.walls, h.s0, y0, h.s1, t, -0.9); this.walls.tint('#a5583e'); if (this.rand() < 0.6) side.rect(this.walls, h.s0, y0, h.s1, y0 + 0.95, -0.08);
        side.box(this.trim.tint('#a29d92'), a, y0 - 0.16, b, y0 + 0.06, 0, 0.35, 'ftb'); for (const e of [a, b]) side.box(this.trim, Math.max(0, e - 0.16), y0, Math.min(l, e + 0.16), y1, 0, 0.04, 'fs');
      }
      if (c === 'V') { this.window(side, open(a + 0.2, y0 + 0.1, b - 0.2, Math.min(y0 + 2.85, y1 - 0.75)), 'shut', '#c9ccd0', trim, { sill: false, bright: 0 }); side.box(this.trim.tint('#b9bcc0'), a + 0.15, Math.min(y0 + 2.85, y1 - 0.75), b - 0.15, Math.min(y0 + 2.85, y1 - 0.75) + 0.28, 0, 0.16); }
      if (c === 'P') { const t = y0 + 2.6, h = open(m - 0.8, y0 + 0.02, m + 0.8, t); this.walls.tint('#8f8a80'); for (const [x, q] of [[h.s0, 1], [h.s1, -1]] as const) this.walls.sheet(side.p(x, y0, q > 0 ? 0 : -2), side.p(x, y0, q > 0 ? -2 : 0), side.p(x, t, q > 0 ? -2 : 0), side.p(x, t, q > 0 ? 0 : -2), 3); this.walls.tint('#3a3733'); side.rect(this.walls, h.s0, y0, h.s1, t, -2); this.walls.sheet(side.p(h.s0, t, -2), side.p(h.s1, t, -2), side.p(h.s1, t, 0), side.p(h.s0, t, 0), 3); for (let q = 0; q < 6; q++) side.box(this.trim.tint('#b9b4a8'), h.s0, y0, h.s1, y0 + 0.17 * (q + 1), -2, -0.3 - q * 0.28, 'ft'); }
      if (c === 'L' || c === 'a') {
        const o = -1.25, s0 = a + 0.2, s1 = b - 0.2, t = c === 'a' ? y1 - 0.35 : y1 - 0.3; open(s0, y0 + 0.02, s1, t);
        this.walls.tint(c === 'a' ? wall : '#cfc5ae'); this.walls.sheet(side.p(s0, y0, 0), side.p(s0, y0, o), side.p(s0, t, o), side.p(s0, t, 0), 3); this.walls.sheet(side.p(s1, y0, o), side.p(s1, y0, 0), side.p(s1, t, 0), side.p(s1, t, o), 3); this.walls.sheet(side.p(s0, t, o), side.p(s1, t, o), side.p(s1, t, 0), side.p(s0, t, 0), 3); this.trim.tint(trim).sheet(side.p(s0, y0 + 0.02, 0), side.p(s1, y0 + 0.02, 0), side.p(s1, y0 + 0.02, o), side.p(s0, y0 + 0.02, o), 3);
        this.put(side, s0, y0 + 0.02, s1, t, o, pane('loggia'), frame, this.light());
        if (c === 'L') { this.railing(side, s0, s1, y0, 0.02, look, false); side.box(this.trim.tint('#8d9096'), s0 - 0.1, y0 - 0.16, s1 + 0.1, y0 + 0.02, 0, 0.1, 'ftb'); }
        else { // a round arch on two columns
          const r = (s1 - s0) / 2, y = t - r, N = 10; this.walls.tint(wall); for (let q = 0; q < N; q++) { const A = (q / N) * Math.PI, B = ((q + 1) / N) * Math.PI, P = (v: number) => side.p(m - Math.cos(v) * r, y + Math.sin(v) * r), T = (v: number) => side.p(m - Math.cos(v) * r, t); this.walls.sheet(P(A), P(B), T(B), T(A), 3); this.walls.sheet(side.p(m - Math.cos(A) * r, y + Math.sin(A) * r, -0.3), side.p(m - Math.cos(B) * r, y + Math.sin(B) * r, -0.3), P(B), P(A), 3); }
          side.box(this.trim.tint(trim), s0, y0, s1, y0 + 0.75, -0.2, 0.02, 'ftb'); for (const e of [a, b]) side.box(this.trim, Math.max(0, e - 0.2), y0, Math.min(l, e + 0.2), y - 0.05, 0, 0.05, 'fs');
        }
      }
      if (c === 'S' || c === 'E' || c === 'A') {
        const top = Math.min(y0 + 2.85, y1 - 0.75), s0 = a + (look.pillars ? 0.28 : 0.14), s1 = b - (look.pillars ? 0.28 : 0.14), kinds = look.shops ?? 'cx', kind = kinds[0] === '=' ? kinds[1 + (k % (kinds.length - 1))] : kinds[Math.floor((k / Math.max(1, n)) * kinds.length + side.l) % kinds.length], y = y0 + (c === 'E' ? 0.05 : 0.38), on = kind === 'x' ? 0 : 2.8 + this.rand() * 0.3, h = open(s0, y, s1, top), d = 0.22;
        this.walls.sheet(side.p(s0, y, 0), side.p(s0, y, -d), side.p(s0, top, -d), side.p(s0, top, 0), 3); this.walls.sheet(side.p(s1, y, -d), side.p(s1, y, 0), side.p(s1, top, 0), side.p(s1, top, -d), 3); this.walls.sheet(side.p(s0, top, -d), side.p(s1, top, -d), side.p(s1, top, 0), side.p(s0, top, 0), 3); this.trim.tint(trim).sheet(side.p(s0, y, 0), side.p(s1, y, 0), side.p(s1, y, -d), side.p(s0, y, -d), 3);
        const dark = pick(['#d9dadb', '#8b8f95', '#6b6e74']); void h;
        if (c === 'E') { const e = Math.min(s1, s0 + 1.7); this.put(side, s0, y, e, y + 2.2, -d + 0.05, pane('glassdoor'), dark, on && on - 0.3); this.put(side, s0, y + 2.2, e, top, -d + 0.05, pane('dark'), dark, on && on - 0.3); if (e < s1) this.put(side, e, y, s1, top, -d + 0.02, shop(kind), dark, on); }
        else this.put(side, s0, y, s1, top, -d + 0.02, shop(kind), dark, on);
        if (c === 'A') { const r = (s1 - s0) / 2, f = Math.min(1, 1.1 / r), z = top - r * f, N = 10; this.walls.tint(wall); for (let q = 0; q < N; q++) { const P = (i: number): [number, number] => { const v = (i / N) * Math.PI; return [m - Math.cos(v) * r, z + Math.sin(v) * r * f]; }, [u0, v0] = P(q), [u1, v1] = P(q + 1); this.walls.sheet(side.p(u0, v0, 0.01), side.p(u1, v1, 0.01), side.p(u1, top + 0.02, 0.01), side.p(u0, top + 0.02, 0.01), 3); this.trim.tint(trim).sheet(side.p(u0, v0, 0.06), side.p(u1, v1, 0.06), side.p(u1 * 1.0, v1 + 0.16, 0.06), side.p(u0, v0 + 0.16, 0.06), 3); } }
        if (look.awning && c !== 'A' && kind !== 'x' && this.rand() < 0.65) { const q = this.trim.tint(this.rand() < 0.7 ? look.awning : '#d9d2c0'), o = 1.15, f = top - 0.32, B = top + 0.12; q.sheet(side.p(a + 0.1, f, o), side.p(b - 0.1, f, o), side.p(b - 0.1, B, 0.03), side.p(a + 0.1, B, 0.03), 3); q.sheet(side.p(b - 0.1, f, o), side.p(a + 0.1, f, o), side.p(a + 0.1, B - 0.02, 0.03), side.p(b - 0.1, B - 0.02, 0.03), 3); q.sheet(side.p(a + 0.1, f - 0.2, o), side.p(b - 0.1, f - 0.2, o), side.p(b - 0.1, f, o), side.p(a + 0.1, f, o), 3); }
      }
      if (c === 'D') { this.window(side, open(m - 0.62, y0 + 0.12, m + 0.62, y0 + 2.35), 'door', pick(['#ffffff', '#c9d2cc', '#e8c9a8']), trim, { sill: false, depth: 0.24, bright: 0.6 }); side.box(this.trim.tint('#a8a294'), m - 0.85, y0, m + 0.85, y0 + 0.13, 0, 0.45, 'fts'); side.box(this.trim.tint(trim), m - 0.95, y0 + 2.55, m + 0.95, y0 + 2.65, 0, 0.75); }
      if (c === 'g') this.window(side, open(m - Math.min(1.25, w * 0.42), y0 + 0.03, m + Math.min(1.25, w * 0.42), y0 + 2.3), 'garage', pick(['#ffffff', '#b98a5c', '#9aa8a0', '#c9c4b8']), trim, { sill: false, bright: 0 });
      if ('wWdR'.includes(c) && this.rand() < (look.ac ?? 0.2)) this.cooler(side, Math.min(l - 0.9, b - 0.75), y0 + (c === 'R' ? 0.25 : 0.38));
      if (look.pillars) { const pw = ground ? 0.24 : 0.17; for (const e of k === n - 1 ? [a, b] : [a]) side.box(this.trim.tint(look.pillars), Math.max(0, e - pw), y0, Math.min(l, e + pw), y1, 0, 0.09, 'fs'); }
    }
    this.wall(side, 0, l, y0, y1, holes, wall);
  }
  private xy(v: V3): Pt { return [v[0], v[2]]; }
  cooler(side: Side, s: number, y: number) { side.box(this.trim.tint('#dcdad3'), s, y, s + 0.78, y + 0.56, 0.05, 0.36, 'ts'); side.rect(this.trim, s, y, s + 0.78, y + 0.56, 0.355); this.put(side, s, y, s + 0.78, y + 0.56, 0.365, pane('ac')); this.metal.tint('#cfcdc6'); this.metal.pipe(side.p(s + 0.7, y, 0.05), side.p(s + 0.7, y - 0.8, 0.05), 0.02, 0.02, 4); }
  dish(side: Side, s: number, y: number, o: number) { const c = side.p(s, y, o + 0.22), q = this.metal.tint('#e6e6e2'), N = 10, r = 0.36, f = side.p(s + 0.3, y + 0.35, o + 1), d = new THREE.Vector3(f[0] - c[0], f[1] - c[1], f[2] - c[2]).normalize(), u = new THREE.Vector3(0, 1, 0).cross(d).normalize(), v = d.clone().cross(u); for (let k = 0; k < N; k++) { const P = (t: number): V3 => { const A = (t / N) * Math.PI * 2; return [c[0] + (u.x * Math.cos(A) + v.x * Math.sin(A)) * r + d.x * 0.1, c[1] + (u.y * Math.cos(A) + v.y * Math.sin(A)) * r + d.y * 0.1, c[2] + (u.z * Math.cos(A) + v.z * Math.sin(A)) * r + d.z * 0.1]; }; q.tri(c, P(k), P(k + 1)); } q.pipe(side.p(s, y, o - 0.05), c, 0.02, 0.02, 4); }
  laundry(side: Side, s0: number, s1: number, y: number, o: number) { for (let s = s0; s < s1 - 0.3; s += 0.42) if (this.rand() < 0.7) { const w = 0.24 + this.rand() * 0.14, h = 0.35 + this.rand() * 0.4; this.trim.tint(['#e9e7e0', '#4a6a9a', '#b84a44', '#d9c68a', '#33363e', '#8fae9a'][Math.floor(this.rand() * 6)]); side.box(this.trim, s, y - h, s + w, y, o, o + 0.012, 'f'); this.trim.sheet(side.p(s + w, y - h, o), side.p(s, y - h, o), side.p(s, y, o), side.p(s + w, y, o), 3); } }

  /** Walls, floor by floor, and the roof. */
  house(outline: Pt[], look: Look, base = 0) {
    const p = tidy(outline), all = sides(p), H = base + heightOf(look), low = look.low ?? 3.1, tall = look.tall ?? 2.9, front = look.front ?? [90, 180], trim = look.trim ?? '#ddd6c6';
    const facing = (s: Side) => front.some((h) => Math.abs(((s.heading - h + 540) % 360) - 180) < 48);
    all.forEach((s) => {
      if (s.l < 0.25) return;
      const f = facing(s);
      for (let k = 0; k < look.floors; k++) {
        const y0 = base + (k ? low + (k - 1) * tall : 0), y1 = k ? y0 + tall : base + low, up = Array.isArray(look.up) ? look.up[(k - 1 + look.up.length) % look.up.length] : look.up;
        this.floor(s, look, f ? (k ? up : look.ground) : k ? (s.heading > -60 && s.heading < 60 ? look.yard : look.side) ?? 'w.w' : (look.side ?? 'w.w').replace(/[BLGd]/g, 'w'), y0, y1, !k);
        if (k === 1) side_band(this, s, y0, trim, 0.22, 0.07); else if (k && look.floors > 3) side_band(this, s, y0, trim, 0.1, 0.04);
      }
      if (!base && look.plinth) s.box(this.trim.tint(look.plinth), 0, 0, s.l, 0.36, 0, 0.035, 'ft');
      if (!base && s.l > 5) { this.metal.tint(look.roof === 'flat' ? '#9a9a96' : '#7a5a4a'); this.metal.pipe(s.p(0.22, 0.1, 0.09), s.p(0.22, H - 0.05, 0.09), 0.045, 0.045, 5); }
    });
    if (look.top) {
      const t = look.top, q = inset(p, t.back); this.lid(p, H + 0.02, this.slab('#a39f95')); this.edge(p, H, 0.18, 0.75, look.railing ?? trim);
      this.house(q, { ...look, floors: 1, low: 2.75, wall: t.wall, base: undefined, plinth: undefined, pillars: undefined, ground: t.up, side: 'w.w', roof: t.roof, tiles: t.tiles, rise: 2, top: undefined, chimneys: look.chimneys, ac: 0.3 }, H); return;
    }
    const slope = look.roof !== 'flat' && p.length >= 4; if (!slope) { this.lid(inset(p, 0.18), H + 0.1, this.slab(look.tiles)); this.edge(p, H, 0.2, look.terrace ? 0.12 : 0.42, trim); if (look.terrace) for (const s of sides(p)) this.railing(s, 0.1, s.l - 0.1, H + 0.12, -0.1, { ...look, rail: 'bars', railing: look.terrace }, false); if (look.vault) this.vault(p, H + 0.12, look.vault, look.wall); }
    else this.pitched(p, H, look, trim);
    this.chimneys(p, H, look);
  }
  /** A round shell from the street to the yard, white walls under its two ends. p: four corners, the street between the first and the last or wherever the house is widest. */
  private vault(p: Pt[], y: number, c: string, wall: string) {
    const long = sides(p).sort((a, b) => b.l - a.l)[0], w = Math.abs(area(p)) / long.l, a = long.l * 0.3, b = long.l + 0.4, N = 10, rise = 3;
    const P = (k: number, o: number, lift = 0): V3 => { const t = k / N; return long.p(a + (b - a) * t, y + lift + Math.sin(Math.PI * (0.06 + 0.9 * t)) * rise, o); };
    for (let k = 0; k < N; k++) { for (const [l, up] of [[0.12, true], [0, false]] as const) { this.slab(c); const q: [V3, V3, V3, V3] = [P(k, 0.5, l), P(k + 1, 0.5, l), P(k + 1, -w - 0.3, l), P(k, -w - 0.3, l)]; if (up) this.flat.sheet(...q); else this.flat.sheet(q[3], q[2], q[1], q[0]); }
      this.trim.tint(wall); const f = (o: number, flip: boolean) => { const u = P(k, o), v = P(k + 1, o), q: [V3, V3, V3, V3] = [[u[0], y, u[2]], [v[0], y, v[2]], v, u]; if (flip) this.trim.quad(q[1], q[0], q[3], q[2]); else this.trim.quad(...q); }; f(-0.05, false); f(-w + 0.05, true); }
  }
  /** The low wall around a flat roof. */
  edge(p: Pt[], y: number, w: number, h: number, c: string) { for (const s of sides(p)) { s.box(this.trim.tint(c), -0.05, y - 0.22, s.l + 0.05, y + h, -w, 0.09, 'ftb'); s.rect(this.trim, 0, y, s.l, y + h, -w); const back = new Side(this.xy(s.p(s.l, 0, -w)), this.xy(s.p(0, 0, -w))); back.rect(this.trim, 0, y, s.l, y + h); } }
  lid(q: Pt[], y: number, s: Shape, m = 3) { for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(q.map(([x, z]) => new THREE.Vector2(x, z)), [])) { const t = [q[i], q[j], q[k]], o = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 ? [t[0], t[2], t[1]] : t, v = o.map(([x, z]): V3 => [x, y, z]); s.tri(v[0], v[1], v[2], m); } }
  private pitched(p: Pt[], H: number, look: Look, trim: string) {
    const eave = inset(p, -0.55), y = H + 0.05, V = (q: Pt, h: number): V3 => [q[0], h, q[1]], grey = pale(look.tiles), R = grey ? this.flat : this.roof, m = 2.4, mid = (a: Pt, b: Pt, t = 0.5): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    R.color = grey ? slated(look.tiles) : tiled(look.tiles); // sheets of asbestos cement or metal have no clay tiles on them
    // Boards under the edge, and the gutter
    const under = inset(p, 0.05); eave.forEach((a, i) => { const j = (i + 1) % eave.length; this.trim.tint(trim).sheet(V(under[i], H - 0.1), V(under[j], H - 0.1), V(eave[j], H - 0.1), V(a, H - 0.1), 3); }); for (const s of sides(eave)) { s.box(this.trim.tint(trim), 0, H - 0.12, s.l, H + 0.07, -0.1, 0, 'f'); s.box(this.metal.tint('#8a5a48'), 0, H - 0.06, s.l, H + 0.05, 0, 0.1, 'ftb'); }
    if (eave.length === 4) {
      const len = (i: number) => Math.hypot(eave[(i + 1) % 4][0] - eave[i % 4][0], eave[(i + 1) % 4][1] - eave[i % 4][1]), o = len(0) + len(2) > len(1) + len(3) ? 0 : 1, q = [0, 1, 2, 3].map((i) => eave[(i + o) % 4]), w = (len(1 + o) + len(3 + o)) / 2, long = (len(o) + len(2 + o)) / 2, top = H + (look.rise ?? Math.min(3.2, w * 0.24));
      const e1 = mid(q[0], q[3]), e2 = mid(q[1], q[2]), k = look.roof === 'gable' ? 0 : Math.min(0.46, (w * 0.46) / long), r1 = mid(e1, e2, k), r2 = mid(e1, e2, 1 - k);
      R.sheet(V(q[1], y), V(q[0], y), V(r1, top), V(r2, top), m); R.sheet(V(q[3], y), V(q[2], y), V(r2, top), V(r1, top), m);
      if (k) { R.tri(V(q[0], y), V(q[3], y), V(r1, top), m); R.tri(V(q[2], y), V(q[1], y), V(r2, top), m); }
      else { // the wall goes up to the ridge
        const g = [0, 1, 2, 3].map((i) => p[(i + o) % 4]), G = (a: Pt, b: Pt) => { const c = mid(a, b), h = H + (top - H) * 0.93; this.walls.tint(look.wall).tri(V(a, H - 0.1), V(b, H - 0.1), V(c, h), 3); const s = new Side(a, b); if (s.l > 5) this.window(s, { s0: s.l / 2 - 0.4, y0: H + 0.35, s1: s.l / 2 + 0.4, y1: H + 1.05 }, 'dark', look.frame ?? '#eee', trim, { depth: -0.05 }); }; G(g[0], g[3]); G(g[2], g[1]);
        for (const [a, b] of [[q[0], r1], [q[3], r1], [q[1], r2], [q[2], r2]]) R.quad([a[0], y - 0.14, a[1]], [b[0], top - 0.14, b[1]], [b[0], top + 0.03, b[1]], [a[0], y + 0.03, a[1]]);
      }
      R.pipe(V(r1, top + 0.02), V(r2, top + 0.02), 0.13, 0.13, 6); if (k) for (const [a, b] of [[q[0], r1], [q[3], r1], [q[1], r2], [q[2], r2]]) R.pipe(V(a, y + 0.02), V(b, top + 0.02), 0.1, 0.1, 5);
    } else {
      const per = sides(p).reduce((s, q) => s + q.l, 0), d = Math.min(4.2, (Math.abs(area(p)) / per) * 1.15), r = inset(p, d), top = y + d * 0.5; eave.forEach((a, i) => { const j = (i + 1) % eave.length; R.sheet(V(eave[j], y), V(a, y), V(r[i], top), V(r[j], top), m); R.pipe(V(a, y + 0.02), V(r[i], top + 0.02), 0.1, 0.1, 5); }); this.lid(r, top, R, m);
    }
  }
  private chimneys(p: Pt[], H: number, look: Look) {
    const n = look.chimneys ?? 0; if (!n) return;
    const s = sides(p).sort((a, b) => b.l - a.l)[0], w = Math.abs(area(p)) / s.l, flat = look.roof === 'flat', rise = look.rise ?? Math.min(3.2, w * 0.24);
    for (let k = 0; k < n; k++) { const [x, , z] = s.p(s.l * ((k + 0.5 + (this.rand() - 0.5) * 0.4) / n), 0, -w * (flat ? 0.5 : 0.4)), y = flat ? H : H + rise * 0.45, h = flat ? 1.2 : rise * 0.55 + 0.75, c = ['#a5583e', '#cfc7b8', '#b9856a'][Math.floor(this.rand() * 3)]; this.trim.tint(c).box(x - 0.3, y, z - 0.25, x + 0.3, y + h, z + 0.25, 3, 'unsew'); this.trim.tint('#8b8880').box(x - 0.38, y + h, z - 0.33, x + 0.38, y + h + 0.09, z + 0.33, 3); }
  }

  /** The finished meshes. The first material glows at night. */
  finish(quick: boolean, { tiles, slate, plaster }: Materials) {
    const face = new THREE.MeshStandardMaterial({ ...atlas(quick ? SIZE / 2 : SIZE), vertexColors: true, roughness: 0.16, metalness: 0.05, emissive: '#ffffff', emissiveIntensity: 0, envMapIntensity: 1.25 });
    face.onBeforeCompile = (s) => { // only some of the windows are lit, and shops (2 and more) also by day
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float on; varying float vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = on;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vOn > 1.5 ? vOn - 2. : vOn * smoothstep(.2, .5, emissive.r);');
    };
    const wall = new THREE.MeshStandardMaterial({ normalMap: plaster.normalMap, vertexColors: true, roughness: 0.92, normalScale: new THREE.Vector2(0.7, 0.7) });
    wall.onBeforeCompile = (s) => { // dust, rain and splashes from the street
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vN; ${NOISE}`).replace('#include <map_fragment>', `
        { float a = vW.x * vN.z - vW.z * vN.x, up = 1. - abs(vN.y); vec2 q = vec2(a, vW.y);
          float big = vnoise(q * .23 + vW.xz * .02) * .6 + vnoise(q * .9) * .4, run = vnoise(vec2(a * 3.1, vW.y * .22)) * vnoise(vec2(a * .7, 9.));
          diffuseColor.rgb *= mix(.64, .84, big); diffuseColor.rgb *= 1. - up * .22 * smoothstep(.3, .62, run);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .59, .54), up * (1. - smoothstep(.15, 1.1 + big, vW.y)) * .75);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .49, .44), up * step(.76, vnoise(q * .55 + 40.)) * .22); }`);
    };
    const geo = this.glass.geometry(); geo.setAttribute('on', new THREE.Float32BufferAttribute(this.on, 1));
    const pan = new THREE.Mesh(geo, face); pan.receiveShadow = true;
    return { face, wall, meshes: [pan, this.walls.mesh(wall), this.trim.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), this.roof.mesh(new THREE.MeshStandardMaterial({ normalMap: tiles.normalMap, map: tiles.map, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), this.flat.mesh(new THREE.MeshStandardMaterial({ ...slate, vertexColors: true, roughness: 1, side: THREE.DoubleSide })), this.metal.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.45, side: THREE.DoubleSide }))] };
  }
}
function side_band(b: Builder, s: Side, y: number, c: string, h: number, o: number) { s.box(b.trim.tint(c), 0, y - h, s.l, y + 0.02, 0, o, 'ftb'); }
