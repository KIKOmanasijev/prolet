/** Turns the descriptions of shared/looks.ts into houses: real openings in the walls, balconies, shop windows, roofs. */
import * as THREE from 'three';
import type { Pt } from '../../shared/world.js';
import { heightOf, type Look } from '../../shared/looks.js';
import { drawn, type Surface } from './assets.js';
import { NOISE } from './ground.js';
import { Shape, type V3 } from './shape.js';
import { Shops } from './shops.js';
import { gspFloor, gspShops } from './gsp.js';
import type { Front } from '../../shared/gsp.js';

/* ---------- the atlas: what one sees in the openings, with the frames ---------- */
const SIZE = 2048, HIGH = 1024; // the shops are in shops.ts
export type Pane = 'brick' | 'curtain' | 'dark' | 'half' | 'shut' | 'wide' | 'wideshut' | 'widedark' | 'tall' | 'balcony' | 'balcony2' | 'small' | 'office' | 'office2' | 'door' | 'glassdoor' | 'garage' | 'ac' | 'pierced' | 'loggia' | 'big';
const PANES: Pane[] = ['curtain', 'dark', 'half', 'shut', 'wide', 'wideshut', 'widedark', 'tall', 'balcony', 'balcony2', 'small', 'office', 'office2', 'door', 'glassdoor', 'garage', 'ac', 'pierced', 'loggia', 'big', 'brick']; // 256 each
type UV = [number, number, number, number];
const at = (x: number, y: number, z: number): UV => { const e = 1.5 / SIZE; return [x / SIZE + e, 1 - (y + z) / HIGH + e, (x + z) / SIZE - e, 1 - y / HIGH - e]; };
export const pane = (p: Pane): UV => { const i = PANES.indexOf(p); return at((i % 8) * 256, Math.floor(i / 8) * 256, 256); };

/** px: how sharp the pictures get. */
function atlas(px: number) {
  const paint = (glow: boolean) => (c: CanvasRenderingContext2D) => {
    c.scale(c.canvas.width / SIZE, c.canvas.width / SIZE);
    const r = (x: number, y: number, w: number, h: number, f: string | CanvasGradient) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
    const down = (y0: number, y1: number, ...stops: string[]) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((q, i) => g.addColorStop(i / (stops.length - 1), q)); return g; };
    c.fillStyle = '#000'; c.fillRect(0, 0, SIZE, HIGH);
    const cell = (x: number, y: number, z: number, draw: () => void) => { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, z, z); c.clip(); draw(); c.restore(); };

    /* windows, doors and the like */
    PANES.forEach((p, i) => cell((i % 8) * 256, Math.floor(i / 8) * 256, 256, () => {
      const z = 256, F = glow ? '#000' : '#f4f3ef', warm = ['#ffcf8a', '#ffdba6', '#ffc070'][i % 3];
      // Alpha is the glazing mask. Drawing the frames, handles and slats afterwards
      // makes them opaque even in the mip levels, without another sampler.
      const glass = (x: number, y: number, w: number, h: number) => {
        if (glow) return r(x, y, w, h, down(y, y + h, warm, '#c98a44'));
        c.clearRect(x, y, w, h);
        c.globalAlpha = 0.25;
        r(x, y, w, h, down(y, y + h, '#35444b', '#243038', '#192429'));
        c.globalAlpha = 1;
      };
      const cloth = (x: number, y: number, w: number, h: number) => { for (let q = 0; q < w; q += 7) r(x + q, y, 7, h, glow ? '#ffdcaa' : `rgba(236,231,219,${0.62 + 0.25 * Math.sin(q * 0.9)})`); };
      const slats = (x: number, y: number, w: number, h: number, col = '#e2dfd6') => { r(x, y, w, h, glow ? '#1a1109' : col); for (let q = 0; q < h; q += 8) r(x, y + q, w, 1.5, glow ? '#000' : 'rgba(60,56,48,.38)'); };
      const moulding = (x: number, y: number, w: number, h: number) => {
        if (glow) return r(x, y, w, h, F);
        const vertical = w < h, g = c.createLinearGradient(x, y, x + (vertical ? w : 0), y + (vertical ? 0 : h));
        g.addColorStop(0, '#625e56'); g.addColorStop(.12, '#c0bdb4'); g.addColorStop(.23, '#fffefb');
        g.addColorStop(.68, '#e0dfdb'); g.addColorStop(.85, '#ada99f'); g.addColorStop(1, '#484847');
        r(x, y, w, h, g);
      };
      const frame = (x: number, y: number, w: number, h: number, bars: number[], t = 13) => { moulding(x, y, w, t); moulding(x, y + h - t, w, t); moulding(x, y, t, h); moulding(x + w - t, y, t, h); for (const b of bars) moulding(x + w * b - t * 0.7, y, t * 1.4, h); };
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
      if (p === 'brick') { r(0, 0, z, z, glow ? '#000' : '#b3a28f'); if (!glow) for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) { const q = (x * 7 + y * 13 + ((x + 5) % 5) * y * 3 + 90) % 11, X = x * 51.2 + (y % 2 ? 25.6 : 0); r(X + 2, y * 16 + 2, 47.5, 12.5, `rgb(${158 + q * 5},${98 + q * 4},${70 + q * 3})`); r(X + 2, y * 16 + 12, 47.5, 2.5, 'rgba(60,30,18,.28)'); } }
      if (!['shut', 'ac', 'pierced', 'garage', 'brick'].includes(p)) shade();
    }));
    // The unused bottom row holds eight apartment back walls. Keep broad
    // silhouettes so they still read through glass at street distances.
    if (!glow) for (let i = 0; i < 8; i++) cell(i * 256, 768, 256, () => {
      if (i % 2) { c.translate(256, 0); c.scale(-1, 1); }
      const wood = ['#45342c', '#514338', '#353334', '#604a37'][i % 4];
      r(0, 0, 256, 256, down(0, 256, '#786959', ['#d3bc9d', '#a6ada9', '#c6ac9e', '#b9b5ac'][i % 4], '#756458'));
      r(0, 3, 256, 6, '#eadcc7'); r(0, 244, 256, 12, wood);
      const door = i & 2 ? 176 : 15, centre = door < 100 ? 161 : 95;
      r(door, 46, 66, 210, wood); r(door + 5, 52, 56, 204, '#262326');
      r(door + 6, 53, 13 + i * 5, 203, '#796351');
      r(centre - 61, 168, 122, 88, wood); r(centre - 64, 165, 128, 6, '#806b56');
      for (let y = 175; y < 243; y += 24) r(centre - 57, y, 114, 20, '#665647');
      if (i & 4) {
        for (let y = 85; y < 153; y += 42) {
          r(centre - 51, y, 102, 5, wood);
          for (let j = 0; j < 10; j++) {
            const h = 18 + (i * 7 + j * 3 + y) % 16;
            r(centre - 48 + j * 8, y - h, 7, h, ['#605347', '#453835', '#998269', '#625951'][(i + j) % 4]);
          }
        }
      } else {
        r(centre - 40, 58, 80, 61, wood); r(centre - 36, 62, 72, 53, '#dfd6bf');
        r(centre - 30, 68, 60, 41, down(68, 109, '#9aa5aa', '#cdb69e', '#454c45', '#6a654a'));
      }
      const x = 90 + 11 * i;
      r(x, 0, 2, 39, '#3b3634'); r(x - 17, 39, 36, 17, '#625348'); r(x - 17, 56, 36, 3, '#fff3dc');
    });
  };
  return { map: drawn(px, px / 2, paint(false)), emissiveMap: drawn(px / 2, px / 4, paint(true)) };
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
  rect(q: Shape, s0: number, y0: number, s1: number, y1: number, o = 0, u?: UV) {
    if (s1 - s0 < 0.005 || y1 - y0 < 0.005) return;
    // Keep plaster continuous around openings, including on diagonal streets.
    const phase = (this.a[0] + this.a[1]) * .37;
    q.quad(this.p(s0, y0, o), this.p(s1, y0, o), this.p(s1, y1, o), this.p(s0, y1, o),
      u ?? [(phase + s0) / 3, y0 / 3, (phase + s1) / 3, y1 / 3]);
  }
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
/** A piece of bare brick wall: the picture is 1.28 m wide and high, and goes on from piece to piece. */
export function brick(b: Builder, side: Side, s0: number, y0: number, s1: number, y1: number) {
  const M = 1.28, [u0, v0, u1, v1] = pane('brick'); if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
  for (let i = Math.floor(s0 / M); i * M < s1 - 0.001; i++) for (let j = Math.floor(y0 / M); j * M < y1 - 0.001; j++) { const a = Math.max(s0, i * M), e = Math.min(s1, (i + 1) * M), l = Math.max(y0, j * M), h = Math.min(y1, (j + 1) * M), U = (s: number) => u0 + (s / M - i) * (u1 - u0), V = (y: number) => v0 + (y / M - j) * (v1 - v0); b.put(side, a, l, e, h, 0, [U(a), V(l), U(e), V(h)]); }
}
/** Collects everything and makes a handful of meshes of it. */
export class Builder {
  readonly walls = new Shape(); readonly trim = new Shape(); readonly roof = new Shape(); readonly flat = new Shape(); readonly metal = new Shape(); readonly glass = new Shape(); readonly shops = new Shops(); private on: number[] = [];
  private seed = 11; readonly rand = () => { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; };
  slab(c: string) { this.flat.color = slated(c); return this.flat; }
  /** Something from the atlas; bright: how much of it glows at night. */
  put(side: Side, s0: number, y0: number, s1: number, y1: number, o: number, u: UV, tint = '#ffffff', bright = 0) { const n = this.glass.pos.length; this.glass.tint(tint); side.rect(this.glass, s0, y0, s1, y1, o, u); for (let k = (this.glass.pos.length - n) / 3; k > 0; k--) this.on.push(bright + 4 * (Math.floor(n / 12 * 5.618) % 8)); }
  /** One in three windows has the light on. */
  light() { return this.rand() < 0.36 ? 0.45 + this.rand() * 0.55 : 0; }

  /** A window set back into the wall, with its sill. */
  window(side: Side, h: Hole, p: Pane, tint: string, trim: string, o: { depth?: number; sill?: boolean; bright?: number } = {}) {
    const d = o.depth ?? 0.17, w = this.walls, { s0, y0, s1, y1 } = h, q = (a: number, b: number, c: number, e: number) => w.sheet(side.p(a, b, 0), side.p(a, b, -d), side.p(c, e, -d), side.p(c, e, 0), 3);
    q(s0, y0, s0, y1); w.sheet(side.p(s1, y0, -d), side.p(s1, y0, 0), side.p(s1, y1, 0), side.p(s1, y1, -d), 3); w.sheet(side.p(s0, y1, -d), side.p(s1, y1, -d), side.p(s1, y1, 0), side.p(s0, y1, 0), 3); w.sheet(side.p(s0, y0, 0), side.p(s1, y0, 0), side.p(s1, y0, -d), side.p(s0, y0, -d), 3);
    // Occlusion at the recessed frame, fading out at the face of the wall.
    if (d > 0) {
      const start = w.col.length - 48;
      for (const k of [1, 2, 4, 7, 8, 9, 14, 15]) {
        for (let j = 0; j < 3; j++) w.col[start + k * 3 + j] *= k === 8 || k === 9 ? .41 : .59;
      }
    }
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
  floor(side: Side, look: Look, letters: string, y0: number, y1: number, ground: boolean, last = false, bays?: number[], paint?: Look['paint']) {
    const exact = letters[0] === '=', L = exact ? letters.slice(1) : letters, l = side.l, bay = look.bay ?? 3.1, n = exact ? L.length : Math.max(1, Math.round(l / bay)), all = bays?.reduce((s, v) => s + v, 0) ?? 1, edge = Array.from({ length: n + 1 }, (_, k) => bays ? (bays.slice(0, k).reduce((s, v) => s + v, 0) / all) * l : (k * l) / n), wall = (ground && look.base) || look.wall, frame = look.frame ?? '#f0ede6', trim = look.trim ?? '#ddd6c6', holes: Hole[] = [], pick = <V>(q: V[]) => q[Math.floor(this.rand() * q.length)];
    for (let k = 0; k < n; k++) {
      const a = edge[k], b = edge[k + 1], w = b - a, m = (a + b) / 2, tight = w < 2; let c = L[(k + (exact ? 0 : Math.floor((L.length - (n % L.length)) / 2))) % L.length]; if (tight && !'.sDCSEAPg'.includes(c) && !bays) c = w < 1.2 ? '.' : 's';
      this.walls.tint(wall);
      if (ground && look.plinth && (look.sill ?? 0) > 0.2 && !'EDgP'.includes(c)) side.box(this.trim.tint(look.plinth), a, y0, b, y0 + look.sill! - 0.05, 0, 0.035, 'fts');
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
      if (c === 'K' || c === 'H') { // K: a loggia closed by whoever lives there, no two alike. H: one that stands out between two cheeks, open or glazed
        const o = c === 'H' ? 1.1 : 0.03, cheek = c === 'H' ? 0.16 : 0.1, s0 = a + cheek, s1 = b - cheek, sill = y0 + 0.95, t = y1 - 0.24, shut = this.rand(), kind = pick<Pane>(['shut', 'shut', 'office2', 'wideshut', 'big', 'office']), tint = pick(['#ffffff', '#ffffff', '#dfe3e6', '#a98a6a', '#c9ccd0']), own = this.rand() < 0.14 ? '#b08d62' : look.railing ?? wall;
        if (c === 'H') { this.walls.tint(wall); side.box(this.walls, a, y0 - 0.16, b, y0 + 0.02, 0, o, 'fb'); for (const [x, z] of [[a, s0], [s1, b]]) side.box(this.walls, x, y0, z, y1, 0, o, 'fs'); side.rect(this.walls, s0, t, s1, y1, o); side.box(this.trim.tint(trim), s0, y0, s1, y0 + 0.02, 0, o, 't'); this.trim.sheet(side.p(s0, t, 0), side.p(s1, t, 0), side.p(s1, t, o), side.p(s0, t, o), 3); }
        if (c === 'K' || shut < 0.4) { // the parapet with glass or roller shutters over it
          if (!ground || c === 'K') side.box(this.trim.tint(ground ? wall : own), s0, y0 + 0.02, s1, sill, o - 0.06, o + 0.02, 'ft');
          this.put(side, s0, sill, s1, t, o - 0.02, pane(ground ? pick<Pane>(['office2', 'big', 'wide']) : kind), tint, kind === 'shut' ? 0 : this.light());
          if (c === 'K' && !ground && this.rand() < (look.ac ?? 0.2)) this.cooler(side, s1 - 1, y0 + 0.2);
        } else { open(s0, y0 + 0.02, s1, t); this.put(side, s0, y0 + 0.02, s1, t, -0.02, pane('loggia'), tint, this.light()); if (!ground) this.railing(side, s0, s1, y0, o - 0.06, { ...look, rail: shut < 0.7 ? 'bars' : 'solid', railing: shut < 0.7 ? '#4c4a4a' : own }, false); if (this.rand() < 0.4) this.laundry(side, s0 + 0.3, s1 - 0.3, y0 + 1.75, o * 0.7); }
        if (c === 'H' && last) side.box(this.trim.tint(look.eaves ?? trim), a - 0.1, y1 - 0.02, b + 0.1, y1 + 0.85, -0.6, o + 0.12, 'ftbs'); // its roof is a step higher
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
        this.walls.tint(c === 'a' ? wall : look.inner ?? '#cfc5ae'); this.walls.sheet(side.p(s0, y0, 0), side.p(s0, y0, o), side.p(s0, t, o), side.p(s0, t, 0), 3); this.walls.sheet(side.p(s1, y0, o), side.p(s1, y0, 0), side.p(s1, t, 0), side.p(s1, t, o), 3); this.walls.sheet(side.p(s0, t, o), side.p(s1, t, o), side.p(s1, t, 0), side.p(s0, t, 0), 3); this.trim.tint(trim).sheet(side.p(s0, y0 + 0.02, 0), side.p(s1, y0 + 0.02, 0), side.p(s1, y0 + 0.02, o), side.p(s0, y0 + 0.02, o), 3);
        this.put(side, s0, y0 + 0.02, s1, t, o, pane('loggia'), frame, this.light());
        if (c === 'L') { this.railing(side, s0, s1, y0, 0.02, look, false); side.box(this.trim.tint('#8d9096'), s0 - 0.1, y0 - 0.16, s1 + 0.1, y0 + 0.02, 0, 0.1, 'ftb'); }
        else { // a round arch on two columns
          const r = (s1 - s0) / 2, y = t - r, N = 10; this.walls.tint(wall); for (let q = 0; q < N; q++) { const A = (q / N) * Math.PI, B = ((q + 1) / N) * Math.PI, P = (v: number) => side.p(m - Math.cos(v) * r, y + Math.sin(v) * r), T = (v: number) => side.p(m - Math.cos(v) * r, t); this.walls.sheet(P(A), P(B), T(B), T(A), 3); this.walls.sheet(side.p(m - Math.cos(A) * r, y + Math.sin(A) * r, -0.3), side.p(m - Math.cos(B) * r, y + Math.sin(B) * r, -0.3), P(B), P(A), 3); }
          side.box(this.trim.tint(trim), s0, y0, s1, y0 + 0.75, -0.2, 0.02, 'ftb'); for (const e of [a, b]) side.box(this.trim, Math.max(0, e - 0.2), y0, Math.min(l, e + 0.2), y - 0.05, 0, 0.05, 'fs');
        }
      }
      if (c === 'S' || c === 'E' || c === 'A') {
        const top = Math.min(y0 + 2.85, y1 - 0.75), s0 = a + (look.pillars ? 0.28 : 0.14), s1 = b - (look.pillars ? 0.28 : 0.14), kinds = look.shops ?? 'cx', kind = kinds[0] === '=' ? kinds[1 + (k % (kinds.length - 1))] : kinds[Math.floor((k / Math.max(1, n)) * kinds.length + side.l) % kinds.length], y = y0 + (c === 'E' ? 0.05 : look.sill ?? 0.38), h = open(s0, y, s1, top), d = 0.22;
        this.walls.sheet(side.p(s0, y, 0), side.p(s0, y, -d), side.p(s0, top, -d), side.p(s0, top, 0), 3); this.walls.sheet(side.p(s1, y, -d), side.p(s1, y, 0), side.p(s1, top, 0), side.p(s1, top, -d), 3); this.walls.sheet(side.p(s0, top, -d), side.p(s1, top, -d), side.p(s1, top, 0), side.p(s0, top, 0), 3); this.trim.tint(trim).sheet(side.p(s0, y, 0), side.p(s1, y, 0), side.p(s1, y, -d), side.p(s0, y, -d), 3);
        const glaze = pick(['#d9dadb', '#8b8f95', '#3a3d42', '#3a3d42']); this.shops.add(side, h, kind, (look as Front).glaze ?? glaze, c === 'E', this.rand);
        side.box(this.trim.tint('#b9b5ab'), s0 - 0.04, y - 0.05, s1 + 0.04, y, -0.1, 0.07, 'ftbs');
        if (c === 'A') { const r = (s1 - s0) / 2, f = Math.min(1, 1.1 / r), z = top - r * f, N = 10; this.walls.tint(wall); for (let q = 0; q < N; q++) { const P = (i: number): [number, number] => { const v = (i / N) * Math.PI; return [m - Math.cos(v) * r, z + Math.sin(v) * r * f]; }, [u0, v0] = P(q), [u1, v1] = P(q + 1); this.walls.sheet(side.p(u0, v0, 0.01), side.p(u1, v1, 0.01), side.p(u1, top + 0.02, 0.01), side.p(u0, top + 0.02, 0.01), 3); this.trim.tint(trim).sheet(side.p(u0, v0, 0.06), side.p(u1, v1, 0.06), side.p(u1 * 1.0, v1 + 0.16, 0.06), side.p(u0, v0 + 0.16, 0.06), 3); } }
        const own = Array.isArray(look.awning) ? look.awning : null, cloth = own ? own[k] : typeof look.awning === 'string' && c !== 'A' && kind !== 'x' && this.rand() < 0.65 ? (this.rand() < 0.7 ? look.awning : '#d9d2c0') : null;
        if (cloth) { const q = this.trim.tint(cloth), o = 1.15, up = c === 'A' ? 0.45 : 0, f = top - 0.32 + up, B = top + 0.12 + up; q.sheet(side.p(a + 0.1, f, o), side.p(b - 0.1, f, o), side.p(b - 0.1, B, 0.03), side.p(a + 0.1, B, 0.03), 3); q.sheet(side.p(b - 0.1, f, o), side.p(a + 0.1, f, o), side.p(a + 0.1, B - 0.02, 0.03), side.p(b - 0.1, B - 0.02, 0.03), 3); q.sheet(side.p(a + 0.1, f - 0.2, o), side.p(b - 0.1, f - 0.2, o), side.p(b - 0.1, f, o), side.p(a + 0.1, f, o), 3); this.metal.tint('#d5d7d9'); this.metal.pipe(side.p(a + 0.1, f, o - 0.02), side.p(b - 0.1, f, o - 0.02), 0.025, 0.025, 6); for (const e of [a + 0.2, b - 0.2]) this.metal.pipe(side.p(e, f - 0.02, o - 0.04), side.p(e, top - 0.35, 0.02), 0.016, 0.016, 5); }
      }
      if (c === 'D') { this.window(side, open(m - 0.62, y0 + 0.12, m + 0.62, y0 + 2.35), 'door', pick(['#ffffff', '#c9d2cc', '#e8c9a8']), trim, { sill: false, depth: 0.24, bright: 0.6 }); side.box(this.trim.tint('#a8a294'), m - 0.85, y0, m + 0.85, y0 + 0.13, 0, 0.45, 'fts'); side.box(this.trim.tint(trim), m - 0.95, y0 + 2.55, m + 0.95, y0 + 2.65, 0, 0.75); }
      if (c === 'g') this.window(side, open(m - Math.min(1.25, w * 0.42), y0 + 0.03, m + Math.min(1.25, w * 0.42), y0 + 2.3), 'garage', pick(['#ffffff', '#b98a5c', '#9aa8a0', '#c9c4b8']), trim, { sill: false, bright: 0 });
      if ('wWdR'.includes(c) && this.rand() < (look.ac ?? 0.2)) this.cooler(side, Math.min(l - 0.9, b - 0.75), y0 + (c === 'R' ? 0.25 : 0.38));
      if (look.pillars) { const pw = ground ? 0.24 : 0.17; for (const e of k === n - 1 ? [a, b] : [a]) side.box(this.trim.tint(look.pillars), Math.max(0, e - pw), y0, Math.min(l, e + pw), y1, 0, 0.09, 'fs'); }
    }
    if (paint) for (let k = 0; k + 1 < edge.length; k++) this.wall(side, edge[k], edge[k + 1], y0, y1, holes.filter((h) => h.s0 >= edge[k] && h.s0 < edge[k + 1]), paint[k] ?? wall); else this.wall(side, 0, l, y0, y1, holes, wall);
    if (ground && look.clad) this.cladding(side, y0 + (look.sill === undefined ? 0.36 : 0.05), y1 - 0.24, holes, look.clad);
  }
  /** Slabs of stone on whatever is left of the wall, no two quite alike. */
  private cladding(side: Side, y0: number, y1: number, holes: Hole[], c: string) {
    const t = new THREE.Color(c), cut = [...holes].sort((a, b) => a.s0 - b.s0), put = (a: number, b: number, lo: number, hi: number) => { const n = Math.max(1, Math.round((b - a) / 0.62)), m = Math.max(1, Math.round((hi - lo) / 0.42)), w = (b - a) / n, h = (hi - lo) / m; if (b - a < 0.05 || hi - lo < 0.05) return; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const f = 0.86 + this.rand() * 0.24; this.trim.color = [t.r * f, t.g * f, t.b * f]; side.box(this.trim, a + i * w + 0.005, lo + k * h + 0.005, a + (i + 1) * w - 0.005, lo + (k + 1) * h - 0.005, 0, 0.022, 'ftb'); } };
    let s = 0; for (const h of cut) { put(s, h.s0, y0, y1); put(h.s0, h.s1, h.y1, y1); s = h.s1; } put(s, side.l, y0, y1);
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
      const f = facing(s), own = !base ? look.faces?.[((Math.round(s.heading / 90) * 90) % 360 + 360) % 360] : undefined, street = own ? { ...look, ...own } : look;
      for (let k = 0; k < look.floors; k++) {
        const y0 = base + (k ? low + (k - 1) * tall : 0), y1 = k ? y0 + tall : base + low, up = Array.isArray(look.up) ? look.up[(k - 1 + look.up.length) % look.up.length] : look.up;
        if (f && k && gspFloor(this, s, look, k, y0, y1)) { if (k === 1) gspShops(this, s, look); continue; }
        this.floor(s, k ? look : street, f || (own?.ground && !k) ? (k ? up : street.ground) : k ? (s.heading > -60 && s.heading < 60 ? look.yard : look.side) ?? 'w.w' : (look.side ?? 'w.w').replace(/[BLGd]/g, 'w'), y0, y1, !k, k === look.floors - 1, f ? look.bays?.[k] : undefined, f && !k ? street.paint : undefined);
        if ((f || own) && !k && street.fascia) { const c = [street.fascia].flat(), w = s.l / c.length; c.forEach((q, i) => s.box(this.trim.tint(q), i * w, y1 - 0.7, (i + 1) * w, y1 - 0.02, 0, 0.1, 'fb')); }
        if (k === 1) side_band(this, s, y0, trim, 0.22, 0.07); else if (k && look.floors > 3) side_band(this, s, y0, trim, 0.1, 0.04);
      }
      if (!base && look.plinth && !(f && look.sill !== undefined)) s.box(this.trim.tint(look.plinth), 0, 0, s.l, 0.36, 0, 0.035, 'ft');
      if (!base && s.l > 5) { this.metal.tint(look.roof === 'flat' ? '#9a9a96' : '#7a5a4a'); this.metal.pipe(s.p(0.22, 0.1, 0.09), s.p(0.22, H - 0.05, 0.09), 0.045, 0.045, 5); }
    });
    if (look.top) {
      const t = look.top, q = inset(p, t.back); this.lid(p, H + 0.02, this.slab('#a39f95')); this.edge(p, H, 0.18, 0.75, look.railing ?? trim);
      this.house(q, { ...look, floors: 1, low: 2.75, wall: t.wall, base: undefined, plinth: undefined, pillars: undefined, ground: t.up, side: 'w.w', roof: t.roof, tiles: t.tiles, rise: 2, top: undefined, bays: undefined, paint: undefined, sill: undefined, clad: undefined, awning: undefined, chimneys: look.chimneys, ac: 0.3 }, H); return;
    }
    const slope = look.roof !== 'flat' && p.length >= 4; if (!slope) { this.lid(inset(p, 0.18), H + 0.1, this.slab(look.tiles)); this.edge(p, H, 0.2, look.terrace ? 0.12 : 0.42, look.eaves ?? trim); if (look.terrace) for (const s of sides(p)) if (!look.rails || look.rails.some((h) => Math.abs(((s.heading - h + 540) % 360) - 180) < 20)) this.railing(s, 0.1, s.l - 0.1, H + 0.12, -0.1, { ...look, railing: look.terrace }, false); if (look.vault) this.vault(p, H + 0.12, look.vault, look.wall); }
    else this.pitched(p, H, look, trim);
    this.chimneys(p, H, look);
    const street = look.behind && all.find((s) => facing(s)); if (look.behind && street) this.behind(street, Math.abs(area(p)) / street.l, H + 0.12, look, look.behind);
  }
  /** The floor behind a terrace, four metres back, and the tin roof on thin posts with a cloth against the sun. */
  private behind(s: Side, deep: number, y: number, look: Look, o: NonNullable<Look['behind']>) {
    const d = Math.min(4, deep / 2), top = y + 2.45, at = (a: number, b: number) => this.xy(s.p(a, 0, b)), plot = [at(0, -d), at(s.l, -d), at(s.l, -deep), at(0, -deep)];
    this.house(plot, { floors: 1, low: 2.7, wall: o.wall, trim: look.trim, frame: look.frame, front: look.front, up: '.', ground: 'wdw', side: '.', roof: 'flat', tiles: look.tiles }, y - 0.05);
    if (o.roof) {
      this.slab(o.roof).sheet(s.p(0, top, 0.4), s.p(s.l, top, 0.4), s.p(s.l, top + 0.3, -d), s.p(0, top + 0.3, -d), 3); s.box(this.metal.tint('#6d7276'), 0, top - 0.1, s.l, top, 0.3, 0.4, 'ftb');
      for (let k = 0, n = Math.max(1, Math.round(s.l / 2.8)); k <= n; k++) { const a = 0.12 + ((s.l - 0.24) * k) / n; this.metal.pipe(s.p(a, y - 0.1, -0.12), s.p(a, top, -0.12), 0.04, 0.04, 6); }
    }
    if (o.cloth) this.trim.tint(o.cloth).sheet(s.p(0.15, y + 0.95, -0.18), s.p(s.l * 0.62, y + 0.95, -0.18), s.p(s.l * 0.62, top, -0.18), s.p(0.15, top, -0.18), 3);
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
    const face = new THREE.MeshStandardMaterial({ ...atlas(quick ? SIZE / 2 : SIZE), vertexColors: true, roughness: 0.085, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0, envMapIntensity: 1.25 });
    face.onBeforeCompile = (s) => {
      // Reuse the light attribute layout shared with streamed southern blocks.
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float on; varying vec2 vRoom;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoom = vec2(floor(on * .25), mod(on, 4.));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRoom;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float paneMask = saturate((1. - diffuseColor.a) * 1.33333);
          diffuseColor.a = 1.;
          vec3 roomLight = vec3(1.);
          vec2 atlasDx = dFdx(vMapUv), atlasDy = dFdy(vMapUv);
          float nearby = 1. - smoothstep(32., 64., vViewPosition.z);
          if (paneMask > .01 && nearby > .0) {
            // Interior mapping. Stop the eye ray at the first side, ceiling,
            // floor or back wall of a box wider than the glazed opening.
            vec3 eye = transformDirectionByInverseViewMatrix(vViewPosition, viewMatrix);
            vec3 outN = transformDirectionByInverseViewMatrix(vNormal, viewMatrix);
            vec2 ray = -vec2(dot(eye.xz, vec2(outN.z, -outN.x)), eye.y) / max(.025, dot(eye, outN));
            vec2 start = .5 + (fract(vMapUv * vec2(8., 4.)) - .5) * vec2(.58, .63);
            vec2 travel = (vec2(.5) + sign(ray) * (.5 - start)) / max(abs(ray), vec2(.0001));
            float depth = min(1., min(travel.x, travel.y));
            vec2 hit = start + ray * depth;
            vec3 surface = travel.x < travel.y ? vec3(.52, .47, .41) : (ray.y > 0. ? vec3(.78, .74, .68) : vec3(.24, .17, .12));
            vec2 back = (vec2(vRoom.x, 0.) + clamp(hit, .035, .965)) / vec2(8., 4.);
            vec3 interior = textureGrad(map, back, atlasDx, atlasDy).rgb;
            interior = mix(surface * (1. - depth * .66), interior, smoothstep(.98, 1., depth));
            float mask = paneMask * nearby;
            roomLight = mix(roomLight, interior * 1.5, mask);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008, .014, .019) + interior * .105, mask);
          }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.64, roughnessFactor, paneMask);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance *= roomLight * (vRoom.y > 1.5 ? vRoom.y - 2. : vRoom.y * smoothstep(.2, .5, emissive.r));`);
    };
    const wall = new THREE.MeshStandardMaterial({ map: plaster.map, normalMap: plaster.normalMap, vertexColors: true, roughness: 0.92, normalScale: new THREE.Vector2(0.91, 0.91) });
    wall.onBeforeCompile = (s) => { // dust, rain and splashes from the street
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vN; ${NOISE}`).replace('#include <map_fragment>', `
        { float a = vW.x * vN.z - vW.z * vN.x, up = 1. - abs(vN.y); vec2 q = vec2(a, vW.y);
          // Neutralise the scan's mean linear reflectance so the surveyed paint
          // colours survive. Reuse its pits for broken streaks and flaking edges.
          float grain = texture2D(map, vMapUv).g;
          float big = vnoise(q * .23 + vW.xz * .02);
          float run = vnoise(vec2(a * 3.1, vW.y * .22)) * vnoise(vec2(a * .7, 9.));
          diffuseColor.rgb *= clamp(.2 + grain * 2.18, .45, 1.42);
          diffuseColor.rgb *= mix(.64, .84, big); diffuseColor.rgb *= 1. - up * .22 * smoothstep(.3, .62, run);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .59, .54), up * (1. - smoothstep(.025, .64 + big + grain, vW.y)) * .75);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .49, .44), up * smoothstep(.72, .81, big + (.37 - grain) * .65) * .24);
          // fine cracks here and there, and streaks where the water runs down
          float cr = abs(vnoise(q * .8 + vnoise(q * 3.) * .35 + 17.) - .5), cw = fwidth(cr); diffuseColor.rgb *= 1. - up * .42 * (1. - smoothstep(.004, .005 + cw, cr)) * smoothstep(.6, .72, big) * min(1., .01 / (cw + .0001)); diffuseColor.rgb *= 1. - up * .2 * smoothstep(.55, .85, vnoise(vec2(a * 5.3, vW.y * .12 + 4.))) * smoothstep(.18, .42, run); }`);
    };
    const geo = this.glass.geometry(); geo.setAttribute('on', new THREE.Float32BufferAttribute(this.on, 1));
    const pan = new THREE.Mesh(geo, face); pan.receiveShadow = true;
    const shops = this.shops.finish(quick);
    return { face, wall, inner: shops.inner, meshes: [pan, ...shops.meshes, this.walls.mesh(wall), this.trim.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: plaster.normalMap, normalScale: new THREE.Vector2(.34, .34), roughness: 0.77, side: THREE.DoubleSide })), this.roof.mesh(new THREE.MeshStandardMaterial({ ...tiles, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), this.flat.mesh(new THREE.MeshStandardMaterial({ ...slate, vertexColors: true, roughness: 1, side: THREE.DoubleSide })), this.metal.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.58, side: THREE.DoubleSide }))] };
  }
}
function side_band(b: Builder, s: Side, y: number, c: string, h: number, o: number) { s.box(b.trim.tint(c), 0, y - h, s.l, y + 0.02, 0, o, 'ftb'); }
