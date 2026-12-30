/**
 * ул. Димитар Влахов around the games room InnoVerse, after street pictures of June 2026 (looked at only, see art/town-notes.md):
 * the front with its three posters, what hangs on the houses beside it, and what stands on both pavements. The houses themselves are
 * in shared/centre-looks.ts, places in shared/innoverse.ts. The posters are simplified drawings of our own, without people.
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { along, BARRIERS, BIN, headingAt, INNO_POLES, IRON, MESH, STONE, VLAHOV_END } from '../../shared/innoverse.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { drawn } from './assets.js';
import { Side } from './facade.js';
import { bend, levelled } from './land.js';
import { Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

/** The same dice every time. */
function dice(s: number) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const M = ([x, y]: Pt): Pt => [x + OX, y + OY];
/** Pictures: x, y, width, height on a sheet of 1024. */
const PICS = { wheel: [0, 0, 256, 420], headset: [256, 0, 256, 420], robots: [512, 0, 256, 420], cross: [768, 0, 128, 128], cash: [896, 0, 128, 256], price: [768, 256, 256, 164], sport: [0, 420, 256, 300], vanja: [256, 420, 256, 300], flowers: [512, 420, 512, 120], mural: [512, 540, 512, 180], name: [0, 720, 1024, 200], meat: [0, 920, 256, 104], tools: [256, 920, 512, 104], mesh: [768, 920, 256, 104], small: [768, 128, 128, 128] } as const;
type Pic = keyof typeof PICS;
const uv = (n: Pic): [number, number, number, number] => { const [x, y, w, h] = PICS[n]; return [(x + 1) / 1024, 1 - (y + h - 1) / 1024, (x + w - 1) / 1024, 1 - (y + 1) / 1024]; };

const sheet = () => drawn(1024, 1024, (c) => {
  c.clearRect(0, 0, 1024, 1024); const r = dice(41);
  const cell = (n: Pic, fn: (w: number, h: number) => void) => { const [x, y, w, h] = PICS[n]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); fn(w, h); c.restore(); };
  const fill = (f: string | CanvasGradient, x: number, y: number, w: number, h: number) => { c.fillStyle = f; c.fillRect(x, y, w, h); }, disc = (f: string, x: number, y: number, a: number, b = a) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  const text = (s: string, x: number, y: number, f: string, size: number, w = 230, face = 'Arial') => { c.fillStyle = f; c.font = `800 ${size}px ${face}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, w); };
  const fade = (h: number, ...s: string[]) => { const g = c.createLinearGradient(0, 0, 60, h); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  const pad = (x: number, y: number, k: number) => { c.save(); c.translate(x, y); c.scale(k, k); disc('#eef0f4', -36, 12, 24, 34); disc('#eef0f4', 36, 12, 24, 34); fill('#eef0f4', -40, -22, 80, 40); disc('#2a2d38', -18, 8, 9); disc('#2a2d38', 18, 8, 9); fill('#2a2d38', -46, -10, 16, 5); fill('#2a2d38', -41, -15, 5, 16); for (const [u, v, f] of [[38, -16, '#58c08a'], [46, -8, '#d8586a'], [30, -8, '#6a8ad8'], [38, 0, '#c878c0']] as const) disc(f, u, v, 4); c.restore(); };
  cell('wheel', (w, h) => { fill(fade(h, '#0c0e1a', '#1b2140', '#0a0b12'), 0, 0, w, h); text('НЕ СЕ', 128, 40, '#f4f5fa', 38); text('ОБЈАСНУВА.', 128, 78, '#f4f5fa', 34); text('СЕ ДОЖИВУВА.', 128, 114, '#7fa6ff', 30); c.strokeStyle = '#3d4558'; c.lineWidth = 20; c.beginPath(); c.arc(128, 222, 66, 0, 7); c.stroke(); c.strokeStyle = '#c23a3a'; c.lineWidth = 5; c.beginPath(); c.arc(128, 222, 66, 0.4, 2.7); c.stroke(); fill('#2a3040', 66, 212, 124, 20); disc('#4a5468', 128, 222, 24); pad(128, 336, 1.35); text('InnoVerse.mk', 128, 400, '#c9d2ea', 18); });
  cell('headset', (w, h) => { fill(fade(h, '#5a1f9a', '#b83a8a', '#f08a2c'), 0, 0, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.3})`; c.fillRect(r() * w, r() * h, 2 + r() * 40, 2); } c.strokeStyle = '#26203a'; c.lineWidth = 16; c.beginPath(); c.arc(128, 200, 78, Math.PI, 0); c.stroke(); c.fillStyle = '#f3f3f7'; c.beginPath(); c.roundRect(44, 172, 168, 92, 34); c.fill(); fill('#22222c', 62, 196, 132, 38); disc('#5ad0ff', 96, 215, 9); disc('#5ad0ff', 160, 215, 9); text('VR', 128, 82, '#ffffff', 76); text('InnoVerse', 128, 330, '#ffffff', 40); text('PS5 · VR · F1', 128, 372, '#ffe6c4', 24); });
  cell('robots', (w, h) => { fill(fade(h, '#101426', '#23304f', '#0d0f18'), 0, 0, w, h); text('ИГРАТА', 128, 40, '#f4f5fa', 38); text('НЕМА ЛИМИТ.', 128, 80, '#ffb347', 33); for (const [x, y, f] of [[50, 142, '#e0485a'], [206, 150, '#4aa8e8'], [128, 130, '#f2c33a']] as const) { disc(f, x, y, 20, 25); c.strokeStyle = '#8890a8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + 25); c.lineTo(128, 236); c.stroke(); } for (const [x, f] of [[78, '#8fb4d8'], [178, '#d8dbe4']] as const) { fill(f, x - 34, 226, 68, 50); disc('#ffd23a', x - 14, 250, 8); disc('#ffd23a', x + 14, 250, 8); fill(f, x - 28, 284, 56, 58); fill('#5a6680', x - 44, 288, 12, 44); fill('#5a6680', x + 32, 288, 12, 44); fill('#5a6680', x - 20, 344, 14, 24); fill('#5a6680', x + 6, 344, 14, 24); } text('InnoGift.mk', 128, 394, '#c9d2ea', 24); });
  cell('cross', (w, h) => { fill('#f3f7f3', 0, 0, w, h); fill('#18a04a', 46, 12, 36, 104); fill('#18a04a', 12, 46, 104, 36); });
  cell('cash', (w, h) => { fill('#1d58b0', 0, 0, w, h); text('ATM', 64, 34, '#ffffff', 40, 110); fill('#c9d2da', 14, 70, 100, 176); fill('#16324f', 28, 84, 72, 50); fill('#3a4046', 34, 150, 60, 34); fill('#22262a', 28, 202, 72, 12); });
  cell('price', (w, h) => { fill('#e2401f', 0, 0, w, h); fill('#f59a1e', 0, 100, w, 64); text('СЕ ПО', 128, 34, '#ffffff', 40); text('99', 128, 102, '#ffe03a', 104); });
  cell('sport', (w, h) => { fill('#efb81a', 0, 0, w, h); fill('#1d1c1f', 0, 236, w, 64); text('MOZZART', 128, 268, '#efb81a', 42); disc('#f4f4f0', 128, 112, 78); for (let i = 0; i < 6; i++) { const a = i * 1.047; disc('#1d1c1f', 128 + Math.cos(a) * 60, 112 + Math.sin(a) * 60, 14); c.strokeStyle = '#1d1c1f'; c.lineWidth = 4; c.beginPath(); c.moveTo(128, 112); c.lineTo(128 + Math.cos(a) * 60, 112 + Math.sin(a) * 60); c.stroke(); } disc('#1d1c1f', 128, 112, 20); });
  cell('vanja', (w, h) => { fill('#c3202c', 0, 0, w, h); c.save(); c.translate(128, 120); c.rotate(-0.12); text('Вања', 0, 0, '#ffffff', 86, 230, "'Snell Roundhand', 'Segoe Script', cursive"); c.restore(); fill('#f4eee6', 20, 216, 216, 6); for (let i = 0; i < 4; i++) disc(['#f0d0b0', '#e8b088', '#f4e0c8', '#d89870'][i], 50 + i * 52, 256, 20, 12); });
  cell('flowers', (w, h) => { fill('#2e4a2c', 0, 0, w, h); for (let i = 0; i < 120; i++) { const x = r() * w, y = r() * h, a = 7 + r() * 12, f = ['#e24a6a', '#f2c0cc', '#f4d24a', '#d8302e', '#f6f1ea', '#b05ac0'][Math.floor(r() * 6)]; disc('#4a7a3c', x + 8, y + 9, a * 0.9, a * 0.4); for (let k = 0; k < 5; k++) disc(f, x + Math.cos(k * 1.257) * a * 0.6, y + Math.sin(k * 1.257) * a * 0.6, a * 0.5); disc('#f0c030', x, y, a * 0.3); } });
  cell('mural', (w, h) => { fill('#efe6cc', 0, 0, w, h); for (let i = 0; i < 6; i++) { const x = 44 + i * 86, y = 94 + (i % 2 ? 14 : -8); c.save(); c.translate(x, y); c.rotate((i % 3 - 1) * 0.35); disc('#3c5a2a', 0, 0, 34, 52); disc('#c9d67a', 0, 2, 27, 44); disc('#7a4a2a', 0, 14, 14); c.restore(); } });
  cell('name', (w) => { c.font = '700 170px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.fillText('InnoVerse', w / 2, 106, 980); });
  cell('meat', (w, h) => { fill('#f4efe4', 0, 0, w, h); fill('#b3261f', 0, 0, w, 20); fill('#2c7a3a', 0, 84, w, 20); for (let i = 0; i < 4; i++) { disc('#b8443a', 36 + i * 62, 52, 24, 15); disc('#f0d0c4', 30 + i * 62, 50, 9, 5); } });
  cell('tools', (w, h) => { fill('#6a5a48', 0, 0, w, h); for (let i = 0; i < 26; i++) { fill(['#c9a468', '#8a5a34', '#d8dadc', '#3c7a44', '#d04a2c'][i % 5], i * 20 + r() * 8, 10 + r() * 30, 6, 90); fill('#8d9296', i * 20 - 2, 70 + r() * 12, 16, 22); } });
  cell('mesh', (w, h) => { c.strokeStyle = '#9da09c'; c.lineWidth = 3; for (let i = -6; i < 20; i++) { c.beginPath(); c.moveTo(i * 17, 0); c.lineTo(i * 17 + h, h); c.moveTo(i * 17 + h, 0); c.lineTo(i * 17, h); c.stroke(); } });
  cell('small', (w, h) => { fill('#15161a', 0, 0, w, h); text('InnoVerse', 64, 50, '#e4e8f0', 24, 116); text('.mk', 64, 82, '#7fa6ff', 22); });
});

/** floor: how high the floor of the house is that has this corner. */
export function innoverse(lit: Lit[], floor: (p: Pt) => number) {
  const g = new THREE.Group(), hard = new Shape(), iron = new Shape(), leaf = new Shape(), pics = new Shape(), glow = new Shape(), road = new Shape(), wires = new Shape();
  const all = [hard, iron, leaf, pics, glow], P = ([x, y]: Pt, h: number): V3 => [x + OX, h, y + OY];
  /** On a wall from its left to its right corner as seen from the street. */
  const on = (a: Pt, b: Pt, make: (w: Side) => void) => levelled(all, floor(M(a)), () => make(new Side(M(a), M(b))));
  /** Standing upright on the ground at one spot. */
  const stand = (p: Pt, make: (x: number, z: number) => void) => { const [x, z] = M(p); levelled(all, heightAt(x, z), () => make(x, z)); };
  /** One leaf of ivy, turned any way. */
  const leaves = (r: () => number, x: number, y: number, z: number) => { const a = r() * 6.28, t = (r() - 0.3) * 0.9, s = 0.07 + r() * 0.08, ux = Math.cos(a) * s, uz = Math.sin(a) * s, vx = -Math.sin(a) * t * s, vz = Math.cos(a) * t * s; leaf.tint(['#3a6a34', '#4a7d3c', '#5a8a44', '#2f5a2c'][Math.floor(r() * 4)]).quad([x - ux, y, z - uz], [x + vx, y - s, z + vz], [x + ux, y, z + uz], [x - vx, y + s, z - vz]); };
  const pic = (w: Side, n: Pic, s0: number, y0: number, s1: number, y1: number, o: number, q = pics) => w.rect(q, s0, y0, s1, y1, o, uv(n));

  /* ---- InnoVerse: a glass door in a white frame, three posters behind glass, silver letters over them ---- */
  on([-230.5, -125.7], [-231.4, -113.7], (w) => {
    const e = [0, 1.19, 2.58, 3.97, 5.36, 7.04, 8.53, 9.82, w.l], low = 3.5, H = low + 3 * 2.95; // the bays of the ground floor in centre-looks.ts
    (['wheel', 'headset', 'robots'] as const).forEach((n, k) => { const a = e[k + 1] + 0.14, b = e[k + 2] - 0.14; pic(w, n, a, 0.2, b, 2.72, -0.05, glow); hard.tint('#eceef0'); for (const [u, v] of [[a, a + 0.05], [b - 0.05, b]]) w.box(hard, u, 0.16, v, 2.76, -0.08, 0.03); w.box(hard, a, 2.7, b, 2.76, -0.08, 0.03); w.box(hard, a, 0.14, b, 0.2, -0.08, 0.03); });
    hard.tint('#f1f2f3'); w.box(hard, 0.1, 0.03, 0.18, 2.78, -0.1, 0.04); w.box(hard, 1.02, 0.03, 1.1, 2.78, -0.1, 0.04); w.box(hard, 0.1, 2.1, 1.1, 2.18, -0.1, 0.04); pic(w, 'small', 0.38, 1.35, 0.82, 1.75, -0.04);
    hard.tint('#c4c7cd'); w.box(hard, 0.05, 2.82, 5.4, 3.4, 0, 0.09);
    for (let k = 0; k < 5; k++) { pics.tint(k < 4 ? '#7c8087' : '#f2f4f7'); pic(w, 'name', 1.25, 2.83, 4.25, 3.4, 0.11 + k * 0.014); } pics.tint('#ffffff');
    hard.tint('#17181b'); w.box(hard, 5.3, 1.35, 5.62, 1.8, 0, 0.03); // a small black plaque beside the passage
    // Pale pilasters from the shops up to the roof, darker blue-violet panels between two of them
    hard.tint('#c8cbd1'); for (const s of [0.16, w.l / 4, w.l / 2, (w.l * 3) / 4, w.l - 0.16]) w.box(hard, s - 0.16, low, s + 0.16, H, 0, 0.06, 'fs');
    // Household goods: a tin roof over the entrance, a plant
    iron.tint('#8f979d'); w.box(iron, 8.5, 2.78, 9.9, 2.84, 0, 0.85); iron.pipe(w.p(8.6, 3.2, 0.02), w.p(8.6, 2.84, 0.8), 0.015, 0.015, 4); iron.pipe(w.p(9.8, 3.2, 0.02), w.p(9.8, 2.84, 0.8), 0.015, 0.015, 4);
    // The betting shop on the corner stands out in yellow, with glass
    pic(w, 'sport', 9.95, 0.35, 10.95, 2.7, 0.33); pic(w, 'sport', 11, 0.35, w.l - 0.06, 2.7, 0.33); hard.tint('#e9b41c'); w.box(hard, 9.88, 0, w.l, 0.34, 0, 0.36); w.box(hard, 9.88, 2.7, w.l, 2.82, 0, 0.36); for (const s of [9.88, 10.93, w.l - 0.08]) w.box(hard, s, 0.3, s + 0.08, 2.72, 0, 0.36);
  });
  stand([-232.1, -115.9], (x, z) => { hard.tint('#a5583e').lathe(x, 0, z, [[0.15, 0], [0.2, 0.32], [0.17, 0.34]], 10); leaf.tint('#3f7a3a'); for (let k = 0; k < 9; k++) { const a = k * 0.7; leaf.pipe([x, 0.3, z], [x + Math.cos(a) * 0.3, 0.75 + (k % 3) * 0.12, z + Math.sin(a) * 0.3], 0.03, 0.01, 4); } });
  // Mozzart Club: yellow hexagons between its windows
  on([-220.5, -142.1], [-222.5, -125.7], (w) => { for (const [s, y] of [[1, 3.95], [1.5, 4.8], [15.3, 3.95], [14.8, 4.8]]) for (const [r, f, o] of [[0.46, '#e9b41c', 0.05], [0.3, '#1d1c1f', 0.06]] as const) { hard.tint(f); const q = (k: number) => w.p(s + Math.cos(k * 1.0472) * r, y + Math.sin(k * 1.0472) * r, o); for (let k = 0; k < 6; k++) hard.tri(w.p(s, y, o), q(k), q(k + 1)); } });

  /* ---- the next two blocks: the agricultural shop, Вања, PRIME ---- */
  on([-234.7, -114.2], [-241.8, -106.5], (w) => {
    pic(w, 'tools', 0.4, 0.45, 2.9, 1.6, 0.05); hard.tint('#f0f0ec'); w.box(hard, 0.05, 2.62, 3.3, 2.72, 0, 0.5);
    for (const [a, b] of [[5.2, 6.7], [7.2, 8.6]]) pic(w, 'vanja', a, 0.55, b, 2.35, 0.02);
    // Sacks, buckets, wheels and handles in front of the shop
    const r = dice(9); for (let k = 0; k < 7; k++) { const s = 0.4 + k * 0.4, o = 0.45 + (k % 2) * 0.3; hard.tint(['#e6e2d4', '#d8c8a0', '#cfe0c4'][k % 3]); w.box(hard, s, 0, s + 0.36, 0.24 + (k % 3) * 0.22, o, o + 0.5); }
    for (const s of [0.2, 3.1]) { const c = w.p(s, 0.24, 0.5); iron.tint('#26272a').lathe(c[0], 0.05, c[2], [[0.12, 0], [0.24, 0.02], [0.24, 0.1], [0.12, 0.12]], 14); } iron.tint('#b98a52'); for (let k = 0; k < 9; k++) iron.pipe(w.p(1 + k * 0.17, 0, 1), w.p(0.9 + k * 0.17 + r() * 0.12, 1.45, 0.62), 0.016, 0.016, 4);
  });
  on([-241.8, -106.5], [-249.2, -98.3], (w) => { hard.tint('#9a2c2a'); w.box(hard, 3, 2.62, 4.5, 2.68, 0, 0.8, 'ftbs'); pic(w, 'vanja', 8.2, 0.7, 9.3, 2.2, 0.04); // lace-like panels: a pattern on the parapets
    hard.tint('#bfae92'); for (const f of [3.4, 6.25]) for (let s = 0.5; s < w.l - 0.4; s += 0.42) if (s > w.l / 4 + 0.15 && s < (w.l * 3) / 4 - 0.3) w.box(hard, s, f + 0.18, s + 0.2, f + 0.72, 1.14, 1.17, 'f'); });

  /* ---- the other side ---- */
  on([-243.8, -142.1], [-239.7, -148.4], (w) => { pic(w, 'meat', 4.1, 0.5, 5.4, 1.15, 0.04); pic(w, 'meat', 0.3, 0.5, 1.6, 1.15, 0.04); });
  on([-244.3, -130.5], [-238.9, -138.8], (w) => { hard.tint('#ea6a1c'); w.box(hard, 0.1, 0.02, 0.28, 2.75, 0, 0.05); w.box(hard, 3.1, 0.02, 3.28, 2.75, 0, 0.05); iron.tint('#1f1f22'); for (const f of [3.4, 6.25]) for (const [a, b] of [[0.2, 2.8], [w.l - 3, w.l - 0.4]]) iron.pipe(w.p(a, f + 1.05, 1.1), w.p(b, f + 1.05, 1.1), 0.02, 0.02, 5); const r = dice(3); for (const [a, b] of [[0.3, 2.7], [w.l - 2.9, w.l - 0.5]]) for (let s = a; s < b; s += 0.24) { leaf.tint(r() < 0.45 ? ['#d8405a', '#f0d8dc', '#e88a3a'][Math.floor(r() * 3)] : '#4a7a38'); const c = w.p(s, 4.4, 1.12); leaf.lathe(c[0], c[1] - 0.06, c[2], [[0.02, 0], [0.13, 0.1], [0.02, 0.24]], 6); } });
  on([-250, -121.3], [-244.3, -130.5], (w) => { pic(w, 'flowers', 2, 2.2, 6.2, 2.7, 0.03); pic(w, 'flowers', 6.5, 2.2, w.l - 0.2, 2.7, 0.03); hard.tint('#b9bcbe'); w.box(hard, 1.55, 1.1, 1.95, 1.75, 0, 0.16); hard.tint('#4a3626'); w.box(hard, 0.15, 1.1, 0.42, 1.45, 0, 0.1); leaf.tint('#3a6a34'); const r = dice(17); for (let k = 0; k < 260; k++) { const c = w.p(r() * r() * 0.9, r() * 3.8, 0.04 + r() * 0.12); leaves(r, ...c); }
    for (let k = 0; k < 11; k++) { const s = 2.2 + k * 0.6, [x, , z] = w.p(s, 0, 0.4), f = ['#e24a6a', '#f4d24a', '#f6f1ea', '#b05ac0'][k % 4]; hard.tint(k % 2 ? '#3a3d40' : '#a5583e').lathe(x, 0, z, [[0.11, 0], [0.15, 0.26], [0.12, 0.27]], 8); leaf.tint('#4a7a38').lathe(x, 0.25, z, [[0.05, 0], [0.19, 0.16], [0.05, 0.3]], 7); leaf.tint(f).lathe(x, 0.46, z, [[0.12, 0], [0.13, 0.05], [0.02, 0.12]], 7); } });
  on([-267.6, -102.9], [-260.2, -113.5], (w) => { // chemist, cash machine, everything for 99; brick-coloured frames up the wall
    pic(w, 'cash', 5.35, 0.75, 6.1, 2.25, 0.3); hard.tint('#1d58b0'); w.box(hard, 5.3, 0.1, 6.15, 2.32, 0, 0.29); for (const [a, b] of [[7.3, 8.6], [11.2, 12.5]]) pic(w, 'price', a, 1.7, b, 2.55, 0.04);
    const [a, b] = [w.p(4.1, 0, 0.1), w.p(4.1, 0, 0.8)]; hard.tint('#d9dcda').box(a[0] - 0.02, 3.3, a[2] - 0.02, a[0] + 0.02, 3.34, a[2] + 0.02); const c = new Side([a[0], a[2]], [b[0], b[2]]), d = new Side([b[0], b[2]], [a[0], a[2]]); for (const q of [c, d]) pic(q, 'cross', 0, 3.1, 0.7, 3.8, 0.04, glow);
  });
  on([-274.5, -93], [-267.6, -102.9], (w) => { // the café: a low wall with avocados on it, tables behind
    const a = w.p(3, 0, 0.1), b = w.p(3, 0, 3.4), q = new Side([b[0], b[2]], [a[0], a[2]]), back = new Side([a[0], a[2]], [b[0], b[2]]); hard.tint('#e4dcc4'); for (const s of [q, back]) { s.box(hard, 0, -0.5, s.l, 1.02, -0.08, 0.08, 'fts'); pic(s, 'mural', 0.05, 0.05, s.l - 0.05, 0.98, 0.09); } });

  /* ---- kerbs: yellow and black posts with a chain, yellow and red ones without ---- */
  const kerb = (t: number, o: number, c: string) => { const [x, z] = M(along(t, o)); iron.tint('#d9b02a').pipe([x, -0.05, z], [x, 0.62, z], 0.035, 0.035, 7, true); iron.tint(c).pipe([x, 0.28, z], [x, 0.42, z], 0.038, 0.038, 7); };
  for (let t = 9.6; t < 17; t += 1.7) { kerb(t, 3, '#1c1c1e'); if (t + 1.7 < 17) { const a = M(along(t, 3)), b = M(along(t + 1.7, 3)), m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; iron.tint('#8d8f90').pipe([a[0], 0.56, a[1]], [m[0], 0.42, m[1]], 0.012, 0.012, 4); iron.pipe([m[0], 0.42, m[1]], [b[0], 0.56, b[1]], 0.012, 0.012, 4); } }
  for (let t = 56; t < VLAHOV_END; t += 1.9) kerb(t, -2.85, '#b8352c');

  /* ---- poles: concrete, one with cabinets, orange ones standing in a tyre; wires from one to the next ---- */
  const tops: V3[] = INNO_POLES.concrete.map((p, i) => { stand(p, (x, z) => { hard.tint('#a9a69c').pipe([x, -0.3, z], [x, 8.8, z], 0.17, 0.11, 10, true); iron.tint('#54585b').box(x - 0.6, 8.3, z - 0.04, x + 0.6, 8.38, z + 0.04);
    if (i === 1) { hard.tint('#c5c8c6').box(x - 0.42, 0.9, z - 0.2, x - 0.16, 1.9, z + 0.25); hard.tint('#aeb2b0').box(x - 0.4, 2.2, z - 0.15, x - 0.15, 2.7, z + 0.2); } }); const [x, z] = M(p); return [x, heightAt(x, z) + 8.4, z]; });
  for (const p of INNO_POLES.orange) stand(p, (x, z) => { iron.tint('#d8662a').pipe([x, 0, z], [x, 2.5, z], 0.035, 0.035, 8, true); hard.tint('#222326').lathe(x, 0, z, [[0.16, 0], [0.33, 0.03], [0.34, 0.16], [0.16, 0.2]], 16); hard.tint('#8f8a80').lathe(x, 0.1, z, [[0.18, 0], [0, 0.02]], 10); });
  wires.tint('#1c1e20'); levelled([wires], 0, () => { const cable = (a: V3, b: V3, sag: number) => { const Q = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < 8; i++) wires.pipe(Q(i / 8), Q((i + 1) / 8), 0.013, 0.013, 4); };
    for (let i = 1; i < tops.length; i++) for (let k = 0; k < 5; k++) { const d = (k - 2) * 0.24; cable([tops[i - 1][0] + d, tops[i - 1][1], tops[i - 1][2]], [tops[i][0] + d, tops[i][1], tops[i][2]], 0.6 + (k % 3) * 0.3); }
    for (const [i, c, h] of [[0, [-230.5, -125.7], 6.6], [0, [-244.3, -130.5], 6], [1, [-241.8, -106.5], 6.4], [1, [-260.2, -113.5], 8]] as [number, Pt, number][]) { const [x, z] = M(c); cable(tops[i], [x, floor([x, z]) + h, z], 0.5); } });

  /* ---- west: patches of artificial grass, the garden behind mesh with its rusty gate, red barriers, a bin ---- */
  const patch = (t0: number, t1: number, o0: number, o1: number) => { const q = [along(t0, o0), along(t1, o0), along(t1, o1), along(t0, o1)].map(M), up = (p: Pt): V3 => [p[0], 0.05, p[1]]; leaf.tint('#3f8f3c').quad(up(q[0]), up(q[1]), up(q[2]), up(q[3])); leaf.quad(up(q[3]), up(q[2]), up(q[1]), up(q[0])); hard.tint('#a7a49b'); q.forEach((a, i) => { const b = q[(i + 1) % 4]; hard.beam(a[0], a[1], b[0], b[1], 0.1, -0.05, 0.14); }); };
  patch(18, 21.2, -4.3, -5.5); patch(23.2, 27.6, -4.3, -5.5);
  { MESH.slice(1).forEach((q, i) => { const a = M(MESH[i]), b = M(q), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 2.2), at = (k: number): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
    for (let k = 0; k < n; k++) { const p = at(k), e = at(k + 1), gate = i === 1 && k === 2; if (gate) { iron.tint('#8a4a2c'); for (let j = 0; j <= 10; j++) { const x = p[0] + ((e[0] - p[0]) * j) / 10, z = p[1] + ((e[1] - p[1]) * j) / 10; iron.pipe([x, 0.08, z], [x, 1.55, z], j % 5 ? 0.012 : 0.03, j % 5 ? 0.012 : 0.03, 5); } for (const h of [0.15, 0.85, 1.5]) iron.pipe([p[0], h, p[1]], [e[0], h, e[1]], 0.02, 0.02, 5); }
      else { hard.tint('#a29e94').beam(p[0], p[1], e[0], e[1], 0.2, -0.4, 0.42); const u = uv('mesh'); for (const [s, f] of [[p, e], [e, p]]) pics.quad([s[0], 0.42, s[1]], [f[0], 0.42, f[1]], [f[0], 1.45, f[1]], [s[0], 1.45, s[1]], u); }
      hard.tint('#b3afa5').box(p[0] - 0.06, -0.3, p[1] - 0.06, p[0] + 0.06, 1.6, p[1] + 0.06); } }); }
  for (const p of BARRIERS) stand(p, (x, z) => { iron.tint('#c2302a'); const n = 8, Q = (k: number): V3 => { const a = (k / n) * Math.PI; return [x + Math.cos(a) * 0.32, 0.25 + Math.sin(a) * 0.38, z - Math.cos(a) * 0.36]; }; iron.pipe([x + 0.32, 0, z - 0.36], Q(0), 0.03, 0.03, 6); iron.pipe([x - 0.32, 0, z + 0.36], Q(n), 0.03, 0.03, 6); for (let k = 0; k < n; k++) iron.pipe(Q(k), Q(k + 1), 0.03, 0.03, 6); });
  stand(BIN, (x, z) => { hard.tint('#2f7a45').box(x - 0.29, 0.1, z - 0.33, x + 0.29, 0.98, z + 0.33); hard.tint('#286a3b').box(x - 0.32, 0.98, z - 0.37, x + 0.32, 1.05, z + 0.37); for (const d of [-0.24, 0.24]) iron.tint('#1c1c1e').pipe([x + d - 0.03, 0.1, z + 0.3], [x + d + 0.03, 0.1, z + 0.3], 0.1, 0.1, 10, true); });
  // The stone wall with ivy at the northern end, and the one of the vineyard garden where the map ends
  const ivy = (a: Pt, b: Pt, h: number, s: number) => { const r = dice(s), p = M(a), q = M(b), l = Math.hypot(q[0] - p[0], q[1] - p[1]); hard.tint('#99927f'); for (let d = 0; d < l; d += 1.5) { const u = d / l, v = Math.min(1, (d + 1.5) / l); hard.tint(d % 3 ? '#99927f' : '#8d8674').beam(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v, 0.3, -0.6, h, 1.5); } for (let k = 0; k < l * 110; k++) { const t = r(); leaves(r, p[0] + (q[0] - p[0]) * t + (r() - 0.5) * 0.5, h * (0.2 + r() * 0.95), p[1] + (q[1] - p[1]) * t + (r() - 0.5) * 0.5); } };
  ivy(...STONE, 1.5, 5); ivy([-273.2, -91.4], [-287, -76], 1, 7);

  /* ---- east: the brown-red iron fence and its gate, shrubs behind it, the panel on the roof ---- */
  { IRON.slice(1).forEach((q, i) => { const a = M(IRON[i]), b = M(q), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 2), at = (k: number): Pt => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
    for (let k = 0; k < n; k++) { const p = at(k), e = at(k + 1), gate = i === 1 && k === 3; if (!gate) hard.tint('#a9a294').beam(p[0], p[1], e[0], e[1], 0.2, -0.4, 0.35); iron.tint(gate ? '#5e261f' : '#74342a'); for (let j = 0; j < 14; j++) { const x = p[0] + ((e[0] - p[0]) * j) / 14, z = p[1] + ((e[1] - p[1]) * j) / 14; iron.pipe([x, gate ? 0.05 : 0.35, z], [x, 1.4 + (gate ? Math.sin((j / 14) * Math.PI) * 0.2 : 0), z], j ? 0.011 : 0.035, j ? 0.011 : 0.035, j ? 4 : 6); } for (const h of [0.5, 1.28]) iron.pipe([p[0], h, p[1]], [e[0], h, e[1]], 0.018, 0.018, 4); } }); }

  /* ---- a white and red motorbike in front of PRIME ---- */
  stand(along(45, 5.6), (x, z) => { const a = headingAt(45), F = (u: number, y: number, v = 0): V3 => [x + Math.sin(a) * u + Math.cos(a) * v, y, z - Math.cos(a) * u + Math.sin(a) * v]; for (const u of [-0.62, 0.62]) { iron.tint('#1b1c1e'); for (let k = 0; k < 14; k++) { const A = (k / 14) * 6.283, B = ((k + 1) / 14) * 6.283; iron.pipe(F(u + Math.cos(A) * 0.27, 0.31 + Math.sin(A) * 0.27), F(u + Math.cos(B) * 0.27, 0.31 + Math.sin(B) * 0.27), 0.05, 0.05, 6); } iron.tint('#a9adb0').pipe(F(u, 0.31, -0.05), F(u, 0.31, 0.05), 0.12, 0.12, 10, true); }
    iron.tint('#8d9194').pipe(F(0.62, 0.31, 0.08), F(0.42, 0.98, 0.08), 0.022, 0.022, 6); iron.pipe(F(0.62, 0.31, -0.08), F(0.42, 0.98, -0.08), 0.022, 0.022, 6); iron.tint('#26282b').pipe(F(0.42, 1.02, -0.34), F(0.42, 1.02, 0.34), 0.018, 0.018, 6); iron.pipe(F(-0.62, 0.31), F(0, 0.42), 0.04, 0.05, 6); iron.pipe(F(-0.15, 0.36), F(0.18, 0.42), 0.17, 0.15, 8, true);
    hard.tint('#eceae6').pipe(F(-0.02, 0.76), F(0.38, 0.86), 0.16, 0.12, 10, true); hard.tint('#c22a26').pipe(F(0.3, 0.84), F(0.56, 0.86), 0.13, 0.08, 10, true); hard.pipe(F(-0.5, 0.78), F(-0.78, 0.86), 0.1, 0.05, 8, true); hard.tint('#1d1e20').pipe(F(0, 0.8), F(-0.6, 0.8), 0.12, 0.09, 8, true); });

  /* ---- the street: worn bars of the crossing, and how it goes on where the map ends ---- */
  { const quad = (t0: number, t1: number, o0: number, o1: number, y: number) => { const c = [along(t0, o0), along(t0, o1), along(t1, o1), along(t1, o0)].map((p) => P(p, y)); road.quad(c[0], c[1], c[2], c[3]); };
    road.tint('#bdbab0'); for (let o = -2.2; o < 2.3; o += 0.92) quad(6.2, 8.8, o - 0.22, o + 0.22, 0.014);
    for (let t = VLAHOV_END - 0.4; t < 124; t += 2) { road.tint('#6f6d69'); quad(t, t + 2.02, -2.6, 2.6, 0.03); road.tint('#a5a198'); quad(t, t + 2.02, 2.6, 4.4, 0.05); quad(t, t + 2.02, -4.4, -2.6, 0.05); } }

  bend(road, 2); bend(hard, 3); bend(iron, 3); bend(leaf, 3); bend(pics); bend(glow);
  const map = sheet(), shown = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.5, roughness: 0.45, metalness: 0.1 }), light = new THREE.MeshStandardMaterial({ map, roughness: 0.2, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.1 }); lit.push({ material: light, day: 0.1, night: 0.85 });
  const plain = (roughness: number, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, ...more });
  g.add(hard.mesh(plain(0.9)), iron.mesh(plain(0.5, 0.3)), leaf.mesh(plain(0.95, 0, { side: THREE.DoubleSide })), pics.mesh(shown, false), glow.mesh(light, false), wires.mesh(plain(0.6), false), road.mesh(plain(0.97, 0, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), false));
  return g;
}
