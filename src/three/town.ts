/** Every building of the town, made from its real outline. Prolet itself is in bar.ts. */
import * as THREE from 'three';
import { BUILDINGS, OX, OY, type Pt } from '../../shared/world.js';
import { SIGNS } from '../../shared/town.js';
import { breath, drawn, surface } from './assets.js';
import { Shape, type V3 } from './shape.js';

const N = 4, CELL = 512; // the facade atlas: 4 x 4 pieces of wall, one bay wide and one floor high
type Piece = 'window' | 'double' | 'door' | 'plain' | 'glass' | 'shop' | 'shop2' | 'entry' | 'big' | 'blind' | 'small' | 'roofwin' | 'dark' | 'garage' | 'shutter' | 'ac';
const PIECES: Piece[] = ['window', 'double', 'door', 'plain', 'glass', 'shop', 'shop2', 'entry', 'big', 'blind', 'small', 'roofwin', 'dark', 'garage', 'shutter', 'ac'];

/** Draws the atlas three times: colours; how shiny (green) and how high (red) in one; and what glows at night. */
async function facades(quick: boolean) {
  const rand = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const paint = (mode: 'color' | 'relief' | 'glow', scale: number) => (c: CanvasRenderingContext2D) => {
    c.scale(scale, scale);
    const z = CELL, pick = (color: string, gloss: string, glow = '#000', bump = '#808080') => (mode === 'relief' ? `#${bump.slice(1, 3)}${gloss.length < 7 ? '00' : gloss.slice(3, 5)}00` : mode === 'color' ? color : glow);
    PIECES.forEach((p, i) => {
      c.save(); c.translate((i % N) * z, Math.floor(i / N) * z); c.beginPath(); c.rect(0, 0, z, z); c.clip();
      const r = (x: number, y: number, w: number, h: number, f: string | CanvasGradient) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
      const wall = () => {
        r(0, 0, z, z, pick('#f0eeea', '#00e800'));
        if (mode === 'color') { for (let k = 0; k < 160; k++) { const x = rand() * z, y = rand() * z, s = 20 + rand() * 90, g = c.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, `rgba(${rand() > 0.5 ? '255,255,255' : '96,86,70'},${rand() * 0.07})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2); } for (let k = 0; k < 5000; k++) { c.fillStyle = `rgba(40,34,26,${rand() * 0.05})`; c.fillRect(rand() * z, rand() * z, 2, 2); } }
      };
      /** Glass between x, y and x + w, y + h, set into the wall. */
      const pane = (x: number, y: number, w: number, h: number, lit = '#ffca80', curtain = 0) => {
        if (mode === 'color') {
          const g = c.createLinearGradient(x, y, x + w * 0.6, y + h); g.addColorStop(0, '#5d6d78'); g.addColorStop(0.45, '#2b343b'); g.addColorStop(1, '#171c21'); r(x, y, w, h, g);
          if (curtain) { c.fillStyle = 'rgba(226,220,206,.75)'; for (const s of [0, 1]) { c.beginPath(); const X = s ? x + w : x, d = s ? -1 : 1; c.moveTo(X, y); c.lineTo(X + d * w * 0.34 * curtain, y); c.quadraticCurveTo(X + d * w * 0.22, y + h * 0.6, X + d * w * 0.16, y + h); c.lineTo(X, y + h); c.fill(); } }
          c.fillStyle = 'rgba(200,220,235,.10)'; c.beginPath(); c.moveTo(x + w * 0.15, y + h); c.lineTo(x + w * 0.55, y); c.lineTo(x + w * 0.75, y); c.lineTo(x + w * 0.35, y + h); c.fill();
        } else r(x, y, w, h, pick('', '#001400', lit, '#404040'));
      };
      const frame = (x: number, y: number, w: number, h: number, bars: number, color = '#e9e8e4', cross = 0) => {
        if (mode === 'color') { r(x - 14, y - 14, w + 28, h + 28, 'rgba(60,54,46,.30)'); const s = c.createLinearGradient(0, y, 0, y + 34); s.addColorStop(0, 'rgba(0,0,0,.55)'); s.addColorStop(1, 'rgba(0,0,0,0)'); r(x, y, w, 34, s); }
        for (let k = 0; k <= bars; k++) r(x + (w - 12) * (k / bars), y, 12, h, pick(color, '#006000', '#000', '#a0a0a0'));
        r(x, y, w, 12, pick(color, '#006000', '#000', '#a0a0a0')); r(x, y + h - 12, w, 12, pick(color, '#006000', '#000', '#a0a0a0'));
        if (cross) r(x, y + h * cross, w, 10, pick(color, '#006000', '#000', '#a0a0a0'));
      };
      const sill = (x: number, y: number, w: number) => { r(x - 16, y, w + 32, 16, pick('#d6d2c8', '#00c000', '#000', '#c8c8c8')); if (mode === 'color') { const g = c.createLinearGradient(0, y + 16, 0, y + 90); g.addColorStop(0, 'rgba(50,44,36,.35)'); g.addColorStop(1, 'rgba(50,44,36,0)'); r(x - 10, y + 16, w + 20, 74, g); } };
      const blind = (x: number, y: number, w: number, h: number) => { r(x, y, w, h, pick('#dad7cd', '#00a000', '#2a1c0c')); if (mode === 'color') for (let k = 0; k < h; k += 11) r(x, y + k, w, 2, 'rgba(70,66,58,.35)'); };
      wall();
      if (p === 'window') { pane(136, 120, 240, 240, '#ffc878', 1); frame(136, 120, 240, 240, 2); sill(136, 360, 240); }
      if (p === 'double') { pane(66, 130, 380, 230, '#ffd592'); blind(66, 130, 126, 160); frame(66, 130, 380, 230, 3); sill(66, 360, 380); }
      if (p === 'blind') { pane(136, 120, 240, 240, '#6b4a22'); blind(136, 120, 240, 200); frame(136, 120, 240, 240, 2, '#7b5b3d'); sill(136, 360, 240); }
      if (p === 'small') { pane(190, 140, 132, 150, '#cfe2ff'); frame(190, 140, 132, 150, 1); sill(190, 290, 132); }
      if (p === 'door') { pane(80, 90, 350, 422, '#ffc070', 0.7); frame(80, 90, 350, 430, 3); } // behind a balcony
      if (p === 'ac') { pane(60, 120, 210, 240, '#000'); frame(60, 120, 210, 240, 2); sill(60, 360, 210); r(330, 300, 130, 96, pick('#d9d9d4', '#009000', '#000', '#e0e0e0')); if (mode === 'color') { c.fillStyle = '#74767a'; c.beginPath(); c.arc(384, 348, 38, 0, 7); c.fill(); c.strokeStyle = '#c9cac8'; c.lineWidth = 3; for (let k = 6; k < 38; k += 8) { c.beginPath(); c.arc(384, 348, k, 0, 7); c.stroke(); } r(452, 396, 6, 116, '#c4c0b6'); } }
      if (p === 'big') { pane(30, 60, 452, 380, '#ffdca0'); frame(30, 60, 452, 380, 4, '#7d7a74', 0.3); sill(30, 440, 452); }
      if (p === 'shutter') { pane(136, 90, 240, 300, '#ffc272', 1); frame(136, 90, 240, 300, 2, '#8a5a34'); for (const x of [44, 384]) { r(x, 84, 84, 312, pick('#7b4c2a', '#00a000', '#000', '#b0b0b0')); if (mode === 'color') for (let k = 0; k < 300; k += 14) r(x + 6, 92 + k, 72, 4, 'rgba(30,14,4,.5)'); } sill(136, 390, 240); }
      if (p === 'glass') { r(0, 0, z, z, pick('#3a3d42', '#006000')); pane(12, 12, 488, 488, '#2c2010'); frame(12, 12, 488, 488, 3, '#4a4d52', 0.5); }
      if (p === 'shop' || p === 'shop2' || p === 'entry') {
        r(0, 0, z, z, pick(p === 'shop2' ? '#55565a' : '#6d675e', '#009000'));
        if (mode !== 'glow') r(0, 20, z, 92, pick('#2b2c30', '#007000'));
        const top = 128;
        if (p === 'shop2') { // a coloured sign band, and posters in the window
          if (mode !== 'glow') { r(0, 14, z, 100, pick('#24508f', '#006000')); r(0, 104, z, 10, pick('#d9dde2', '#006000')); } else r(0, 14, z, 100, '#2c4a78');
          if (mode === 'color') { const g = c.createLinearGradient(0, top, z, z); g.addColorStop(0, '#6d7d88'); g.addColorStop(0.5, '#2a3036'); g.addColorStop(1, '#101317'); r(18, top, 476, 360, g); r(46, top + 40, 120, 170, '#e7e3d8'); r(56, top + 50, 100, 90, '#b04a3a'); for (let k = 0; k < 4; k++) r(58, top + 152 + k * 13, 70 + k * 6, 5, '#7d7a72'); r(330, top + 30, 130, 90, '#d8b648'); r(340, top + 44, 90, 12, '#7a2a20'); r(340, top + 68, 110, 8, '#5a4a2a'); }
          else r(18, top, 476, 360, pick('', '#001200', '#e9edff', '#505050'));
        } else if (mode === 'color') { // what is behind the glass
          const g = c.createLinearGradient(0, top, 0, z); g.addColorStop(0, '#3b3a38'); g.addColorStop(1, '#15161a'); r(18, top, 476, 360, g);
          for (let k = 0; k < 26; k++) { c.fillStyle = ['#8d5a45', '#56718a', '#b8a86c', '#6f8f6a', '#c9c3b6', '#7a4a68'][Math.floor(rand() * 6)]; c.globalAlpha = 0.45; const s = Math.floor(rand() * 3); c.fillRect(34 + rand() * 430, top + 96 + s * 92 - 34 * rand(), 12 + rand() * 26, 34 + rand() * 20); } c.globalAlpha = 1;
          for (const y of [96, 188, 280]) r(28, top + y + 22, 456, 6, 'rgba(180,170,150,.35)');
          c.fillStyle = 'rgba(190,212,228,.13)'; c.beginPath(); c.moveTo(60, 488); c.lineTo(250, top); c.lineTo(350, top); c.lineTo(160, 488); c.fill();
        } else r(18, top, 476, 360, pick('', '#001200', '#ffd9a0', '#505050'));
        frame(18, top, 476, 360, p === 'entry' ? 3 : 2, '#3b3e44');
        if (p === 'entry') { r(180, top + 20, 150, 340, pick('rgba(20,22,26,.35)', '#001800', '#ffcf90')); r(310, top + 170, 8, 90, pick('#c9ccd0', '#002000')); }
        r(0, 488, z, 24, pick('#57534c', '#00c000'));
      }
      if (p === 'garage') { r(50, 110, 412, 402, pick('#b9b6ae', '#009000', '#000', '#707070')); if (mode === 'color') for (let k = 0; k < 400; k += 40) r(50, 110 + k, 412, 4, 'rgba(50,48,44,.45)'); }
      if (p === 'dark') { r(0, 0, z, z, pick('#4a4c52', '#008800')); if (mode === 'color') for (let k = 0; k < z; k += 32) { r(k, 0, 2, z, 'rgba(0,0,0,.35)'); r(k + 2, 0, 2, z, 'rgba(255,255,255,.08)'); } }
      if (p === 'roofwin') { r(0, 0, z, z, pick('#4a4c52', '#008800')); if (mode === 'color') for (let k = 0; k < z; k += 32) r(k, 0, 2, z, 'rgba(0,0,0,.35)'); pane(130, 110, 250, 300, '#ffc878'); if (mode === 'color') { const g = c.createLinearGradient(0, 110, 0, 410); g.addColorStop(0, '#b9cfe0'); g.addColorStop(1, '#6d8396'); r(130, 110, 250, 300, g); } frame(130, 110, 250, 300, 1, '#e2e2de'); }
      c.restore();
    });
  };
  const s = N * CELL, big = quick ? 0.5 : 1, half = quick ? 0.25 : 0.5;
  const map = drawn(s * big, s * big, paint('color', big)); await breath(); const relief = drawn(s * half, s * half, paint('relief', half), false); await breath();
  return { map, roughnessMap: relief, bumpMap: relief, emissiveMap: drawn(s * half, s * half, paint('glow', half)) };
}
const cell = (p: Piece): [number, number, number, number] => { const i = PIECES.indexOf(p), e = 0.004, x = (i % N) / N, y = 1 - (Math.floor(i / N) + 1) / N; return [x + e, y + e, x + 1 / N - e, y + 1 / N - e]; };

const area = (p: Pt[]) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
/** The outline moved inwards (out when d < 0). */
function inset(p: Pt[], d: number): Pt[] {
  return p.map(([x, y], i) => {
    const [ax, ay] = p[(i + p.length - 1) % p.length], [bx, by] = p[(i + 1) % p.length];
    const e = (X: number, Y: number): Pt => { const l = Math.hypot(X, Y) || 1; return [-Y / l, X / l]; }, m = e(x - ax, y - ay), n = e(bx - x, by - y), k = 1 + m[0] * n[0] + m[1] * n[1];
    return [x + ((m[0] + n[0]) / Math.max(0.35, k)) * d, y + ((m[1] + n[1]) / Math.max(0.35, k)) * d];
  });
}

const PAINT = { house: ['#f1ede2', '#ecd9b0', '#dfe3e2', '#e9c9a4'], apartment: ['#ecdcae', '#e3dccd', '#d8cdbb'], shop: ['#ddd8cc', '#c9c4b8', '#d9ccae'], public: ['#e2dccb', '#d8c6a8', '#cfc7b8'] };

export interface Lit { material: THREE.MeshStandardMaterial; day: number; night: number }

export async function makeTown(lit: Lit[], quick: boolean) {
  const group = new THREE.Group(), tiles = surface('clay_roof_tiles_02'), slate = surface('grey_roof_01'), plaster = surface('painted_plaster_wall');
  const face = new THREE.MeshStandardMaterial({ ...await facades(quick), vertexColors: true, roughness: 1, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0, bumpScale: 2.5 });
  lit.push({ material: face, day: 0, night: 0.55 });
  // Only some of the windows are lit: every bay gets its own number
  face.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float on; varying float vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = on;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vOn;');
  };
  const walls = new Shape(), on: number[] = [], roof = new Shape(), flat = new Shape(), trim = new Shape(), names = new Shape(), fences = new Map<string, Shape>();
  let seed = 11; const rand = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const bay = (a: V3, b: V3, y0: number, y1: number, p: Piece, bright = rand() < 0.42 ? 0.5 + rand() * 0.6 : 0) => { walls.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], cell(p)); on.push(bright, bright, bright, bright); };

  let k0 = 0;
  for (const [style, tone, outline] of BUILDINGS) {
    if (++k0 % 40 === 0) await breath();
    // Balcony rails are thin and many: kept by neighbourhood, so that far ones are left out
    const key = `${Math.floor((outline[0][0] + OX) / 32)},${Math.floor((outline[0][1] + OY) / 32)}`, rails = fences.get(key) ?? fences.set(key, new Shape()).get(key)!;
    // Seen from above with y down, walls then have the house on their left when going round
    const p: Pt[] = (area(outline) > 0 ? outline : [...outline].reverse()).map(([x, y]) => [x + OX, y + OY]), colors = PAINT[style], paint = new THREE.Color(colors[tone % colors.length]);
    paint.offsetHSL((rand() - 0.5) * 0.02, 0, (rand() - 0.5) * 0.05);
    const by = p[0][0] < OX - 40 && p[0][1] > OY - 5 && p[0][1] < OY + 60, floors = by && style === 'apartment' && !paint.set('#ecd08a').isColor ? 0 : style === 'house' ? 2 : style === 'apartment' ? (by ? 6 : 4 + ((tone + p.length) % 2)) : style === 'shop' ? 1 : 2;
    const ground = style === 'house' ? 3 : style === 'public' ? 4 : 3.8, tall = style === 'public' ? 3.8 : 3, height = ground + (floors - 1) * tall;
    const at = (q: Pt, y: number): V3 => [q[0], y, q[1]];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.4) return;
      const n = Math.max(1, Math.round(l / 3.3)), P = (k: number): V3 => [b[0] + (a[0] - b[0]) * (k / n), 0, b[1] + (a[1] - b[1]) * (k / n)]; // against the clock, from outside
      const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, narrow = l < 5, start = Math.floor(rand() * 3), kinds = Array.from({ length: n }, (_, k) => (k + start) % 3);
      for (let f = 0; f < floors; f++) {
        const y0 = f ? ground + (f - 1) * tall : 0, y1 = f ? y0 + tall : ground;
        for (let k = 0; k < n; k++) {
          const balcony = style === 'apartment' && f > 0 && !narrow && kinds[k] === 1;
          let piece: Piece;
          if (style === 'apartment') piece = !f ? (narrow ? 'plain' : (k + start) % 4 === 3 ? 'entry' : Math.floor(k / 4) % 2 ? 'shop' : 'shop2') : balcony ? 'door' : narrow ? 'small' : kinds[k] === 0 ? 'double' : (['window', 'blind', 'ac', 'window'] as Piece[])[Math.floor(rand() * 4)];
          else if (style === 'shop') piece = narrow ? 'plain' : k === start % n ? 'entry' : rand() > 0.4 ? 'shop' : 'shop2';
          else if (style === 'public') piece = narrow ? 'plain' : !f && k === Math.floor(n / 2) ? 'entry' : 'big';
          else piece = !f ? (narrow ? 'small' : (['window', 'garage', 'double', 'shop', 'shutter'] as Piece[])[Math.floor(rand() * 5)]) : (['window', 'double', 'shutter', 'blind', 'door'] as Piece[])[Math.floor(rand() * 4)];
          // Grey pillars between the yellow bays, like the block on the river
          const c = style === 'apartment' && f > 0 && kinds[k] === 2 ? paint.clone().lerp(new THREE.Color('#b0aca4'), 0.75) : !f && (piece === 'shop' || piece === 'shop2' || piece === 'entry') ? new THREE.Color('#ffffff') : paint;
          walls.color = [c.r, c.g, c.b];
          const A = P(k), B = P(k + 1); bay(A, B, y0, y1, piece);
          if (balcony) {
            const d = 1.15, q = (v: V3, o: number, y: number): V3 => [v[0] + nx * o, y, v[2] + nz * o], I = 0.12;
            const a0: V3 = [A[0] + (B[0] - A[0]) * I, 0, A[2] + (B[2] - A[2]) * I], b0: V3 = [B[0] + (A[0] - B[0]) * I, 0, B[2] + (A[2] - B[2]) * I], top = y0 + 0.05, low = y0 - 0.12;
            trim.tint('#cfcabd');
            trim.sheet(q(a0, d, top), q(b0, d, top), q(b0, 0, top), q(a0, 0, top)); trim.sheet(q(a0, 0, low), q(b0, 0, low), q(b0, d, low), q(a0, d, low)); trim.sheet(q(a0, d, low), q(b0, d, low), q(b0, d, top), q(a0, d, top)); trim.sheet(q(a0, 0, low), q(a0, d, low), q(a0, d, top), q(a0, 0, top)); trim.sheet(q(b0, d, low), q(b0, 0, low), q(b0, 0, top), q(b0, d, top));
            rails.tint('#4d5056');
            const m = 12;
            for (const [s, e] of [[q(a0, d - 0.05, 0), q(b0, d - 0.05, 0)], [q(a0, 0, 0), q(a0, d - 0.05, 0)], [q(b0, 0, 0), q(b0, d - 0.05, 0)]] as [V3, V3][]) {
              rails.beam(s[0], s[2], e[0], e[2], 0.05, y0 + 1.02, y0 + 1.07); rails.beam(s[0], s[2], e[0], e[2], 0.03, y0 + 0.12, y0 + 0.15);
              const w = Math.hypot(e[0] - s[0], e[2] - s[2]), c2 = Math.max(2, Math.round((w / 3.3) * m)); for (let z = 0; z <= c2; z++) { const X = s[0] + (e[0] - s[0]) * (z / c2), Z = s[2] + (e[2] - s[2]) * (z / c2); rails.box(X - 0.011, y0 + 0.12, Z - 0.011, X + 0.011, y0 + 1.04, Z + 0.011, 1, 'nsew'); }
            }
          }
        }
        // A band between the floors
        if (f && style !== 'house') { trim.tint(style === 'apartment' && f === 1 ? '#5b5b5e' : '#d3cec2'); const o = 0.07, w = f === 1 ? 0.34 : 0.13; trim.sheet([b[0] + nx * o, y0 - w, b[1] + nz * o], [a[0] + nx * o, y0 - w, a[1] + nz * o], [a[0] + nx * o, y0 + 0.02, a[1] + nz * o], [b[0] + nx * o, y0 + 0.02, b[1] + nz * o]); trim.sheet([b[0] + nx * o, y0 + 0.02, b[1] + nz * o], [a[0] + nx * o, y0 + 0.02, a[1] + nz * o], at(a, y0 + 0.02), at(b, y0 + 0.02)); }
      }
    });
    const ring = (q: Pt[], y0: number, r: Pt[], y1: number, s: Shape, m = 2.4) => q.forEach((a, i) => { const j = (i + 1) % q.length; s.sheet(at(q[j], y0), at(a, y0), at(r[i], y1), at(r[j], y1), m); });
    const lid = (q: Pt[], y: number, s: Shape, m = 3) => { const v = q.map(([x, z]) => new THREE.Vector2(x, z)); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v, [])) { const t = [q[i], q[j], q[k]]; const o = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) > 0 ? [t[0], t[2], t[1]] : t; s.tri(at(o[0], y), at(o[1], y), at(o[2], y), m); } };
    if (style === 'house') {
      const eave = inset(p, -0.6); trim.tint('#cbbfa8'); ring(eave, height - 0.12, eave, height + 0.06, trim); ring(inset(p, 0.05), height - 0.12, eave, height - 0.12, trim); // under the edge
      roof.tint(['#d8c7bd', '#c9a999', '#e0c0ae'][tone % 3]);
      if (p.length === 4) { // a ridge along the longer side
        const e = (i: number) => Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]), o = e(0) + e(2) > e(1) + e(3) ? 0 : 1, q = [0, 1, 2, 3].map((i) => eave[(i + o) % 4]), w = (e(1 - o) + e(3 - o)) / 2, long = (e(o) + e(2 + o)) / 2, m = (a: Pt, b: Pt, t = 0.5): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const e1 = m(q[0], q[3]), e2 = m(q[1], q[2]), k = Math.min(0.42, (w * 0.42) / long), r1 = m(e1, e2, k), r2 = m(e1, e2, 1 - k), top = height + Math.min(3, w * 0.27), y = height + 0.06;
        roof.sheet(at(q[1], y), at(q[0], y), at(r1, top), at(r2, top), 2.4); roof.sheet(at(q[3], y), at(q[2], y), at(r2, top), at(r1, top), 2.4); roof.tri(at(q[0], y), at(q[3], y), at(r1, top), 2.4); roof.tri(at(q[2], y), at(q[1], y), at(r2, top), 2.4);
        const X = r1[0] + (r2[0] - r1[0]) * 0.8, Z = r1[1] + (r2[1] - r1[1]) * 0.8 + 0.6; trim.tint('#a5583e').box(X - 0.3, top - 1.2, Z - 0.3, X + 0.3, top + 0.7, Z + 0.3); trim.tint('#8b8880').box(X - 0.38, top + 0.7, Z - 0.38, X + 0.38, top + 0.8, Z + 0.38);
      } else { const c: Pt = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], r = eave.map(([x, z]): Pt => [c[0] + (x - c[0]) * 0.22, c[1] + (z - c[1]) * 0.22]); ring(eave, height + 0.06, r, height + 2.6, roof); lid(r, height + 2.6, roof, 2.4); }
    } else if (style === 'apartment') {
      // The dark attic floor behind a gutter, with windows in its slope
      const lip = inset(p, -0.35), s1 = inset(p, 0.25), s2 = inset(p, 1.5); trim.tint('#55565a'); ring(lip, height - 0.15, lip, height + 0.12, trim); ring(lip, height + 0.12, s1, height + 0.12, trim); ring(p, height - 0.15, lip, height - 0.15, trim);
      s1.forEach((a, i) => { const j = (i + 1) % s1.length, l = Math.hypot(s1[j][0] - a[0], s1[j][1] - a[1]), n = Math.max(1, Math.round(l / 3)), L = (u: Pt, v: Pt, t: number, y: number): V3 => [v[0] + (u[0] - v[0]) * t, y, v[1] + (u[1] - v[1]) * t]; walls.color = [1, 1, 1]; for (let k = 0; k < n; k++) { walls.quad(L(a, s1[j], k / n, height + 0.12), L(a, s1[j], (k + 1) / n, height + 0.12), L(s2[i], s2[j], (k + 1) / n, height + 2.7), L(s2[i], s2[j], k / n, height + 2.7), cell(l > 4 && k % 2 ? 'roofwin' : 'dark')); const b = rand() < 0.35 ? 0.8 : 0; on.push(b, b, b, b); } });
      flat.tint('#8d8c88'); lid(s2, height + 2.7, flat);
    } else {
      const lip = inset(p, -0.18), back = inset(p, 0.2); trim.tint(style === 'shop' ? '#5a5a5d' : '#c9c2b1'); ring(lip, height - 0.25, lip, height + 0.55, trim); ring(lip, height + 0.55, back, height + 0.55, trim); ring(back, height + 0.55, back, height + 0.1, trim); ring(p, height - 0.25, lip, height - 0.25, trim);
      flat.tint('#94928c'); lid(back, height + 0.1, flat);
    }
  }

  const geo = walls.geometry(); geo.setAttribute('on', new THREE.Float32BufferAttribute(on, 1));
  const body = new THREE.Mesh(geo, face); body.castShadow = body.receiveShadow = true;
  const smooth = new THREE.MeshStandardMaterial({ ...plaster, vertexColors: true, roughness: 0.9 });
  group.add(body, roof.mesh(new THREE.MeshStandardMaterial({ ...tiles, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), flat.mesh(new THREE.MeshStandardMaterial({ ...slate, vertexColors: true, roughness: 1, side: THREE.DoubleSide })), trim.mesh(smooth));
  const iron = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.6 });
  for (const f of fences.values()) if (!f.empty) { const m = f.mesh(iron); m.userData.far = quick ? 45 : 80; group.add(m); }

  /* ---- names on the walls and boards on the pavement ---- */
  const extra = [{ text: 'АВТОШКОЛА СТАР', x: 17, y: 20.2, w: 3.4, z: 2.7, bg: '#1d1b1c', fg: '#e8402c' }, { text: 'АДВОКАТ', x: 31, y: 20.1, w: 2.6, z: 2.6, bg: '#20262c', fg: '#d9d4c6' }, { text: 'СЕТЕК', x: -50.9, y: 29, w: 0, z: 3, bg: '#1f4fa6', fg: '#ffffff' }].filter((s) => s.w);
  const list = [...SIGNS, ...extra], cv = drawn(1024, 64 * list.length, (c) => list.forEach((s, i) => { c.fillStyle = s.bg; c.fillRect(0, i * 64, 1024, 64); c.fillStyle = s.fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px Arial, sans-serif'; c.save(); c.translate(512, i * 64 + 34); const h = (s as { stand?: boolean }).stand ? 0.62 : 0.75, k = 1024 / s.w / (64 / h), w = c.measureText(s.text).width * k; c.scale(k * Math.min(1, 940 / w), Math.min(1, 940 / w)); c.fillText(s.text, 0, 0); c.restore(); }));
  const post = new Shape().tint('#5c6066');
  list.forEach((s, i) => {
    const x = s.x + OX, z = s.y + OY, u: [number, number, number, number] = [0, 1 - (i + 0.99) / list.length, 1, 1 - (i + 0.01) / list.length], stand = (s as { stand?: boolean }).stand, h = stand ? 0.62 : 0.75, y0 = stand ? 1.75 : s.z, d = stand ? 0.04 : 0.24;
    names.quad([x - s.w / 2, y0, z + d], [x + s.w / 2, y0, z + d], [x + s.w / 2, y0 + h, z + d], [x - s.w / 2, y0 + h, z + d], u);
    if (stand) { names.quad([x + s.w / 2, y0, z - d], [x - s.w / 2, y0, z - d], [x - s.w / 2, y0 + h, z - d], [x + s.w / 2, y0 + h, z - d], u); for (const q of [-1, 1]) post.pipe([x + q * (s.w / 2 - 0.12), 0, z], [x + q * (s.w / 2 - 0.12), y0 + h, z], 0.035); }
    post.box(x - s.w / 2 - 0.03, y0 - 0.03, z - (stand ? 0.035 : 0.05), x + s.w / 2 + 0.03, y0 + h + 0.03, z + d - 0.005);
  });
  const board = new THREE.MeshStandardMaterial({ map: cv, roughness: 0.5, emissive: '#ffffff', emissiveMap: cv, emissiveIntensity: 0 }); lit.push({ material: board, day: 0.05, night: 0.7 });
  group.add(names.mesh(board), post.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.5 })));
  return group;
}
