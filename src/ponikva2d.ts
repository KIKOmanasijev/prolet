/** Пониква from above, painted from the same numbers as the real thing: for the small map, the big map and the flat view. */
import { BLOCKS, COURSE, FENCES, FINISH, hillAt, HOUSES, HUT, inHut, JUMPS, LIFT, LOT, PARKED, PX, PY, PYLONS, ROADS, SPOTS, SPRUCE, START, trees, type Tree, WALK } from '../shared/ponikva.js';
import type { Pt } from '../shared/world.js';

type C = CanvasRenderingContext2D;
/** What the maps show of it, world metres. */
export const AREA = { x: PX + WALK.x0 - 24, y: PY + WALK.y0 - 24, w: WALK.x1 - WALK.x0 + 48, h: WALK.y1 - WALK.y0 + 48 };
const line = (c: C, p: readonly Pt[], k: number) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); };
let shade: HTMLCanvasElement | null = null;
/** Light and shadow of the snow, one pixel for every three metres. */
function relief() {
  if (shade) return shade; const n = Math.ceil(AREA.w / 3), m = Math.ceil(AREA.h / 3); shade = document.createElement('canvas'); shade.width = n; shade.height = m; const c = shade.getContext('2d')!, d = c.createImageData(n, m);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = AREA.x + i * 3, y = AREA.y + j * 3, l = Math.max(-1, Math.min(1, ((hillAt(x + 3, y) - hillAt(x - 3, y)) * 0.6 + (hillAt(x, y + 3) - hillAt(x, y - 3)) * 0.6) / 1.6)), k = (j * n + i) * 4; d.data[k] = 228 + l * 24; d.data[k + 1] = 235 + l * 18; d.data[k + 2] = 246 + l * 8; d.data[k + 3] = 255; }
  c.putImageData(d, 0, 0); return shade;
}
/** The ground. The context stands so that a world metre is k pixels, from 0, 0. */
export function ground2d(c: C, k: number) {
  c.save(); c.imageSmoothingEnabled = true; c.fillStyle = '#e4ebf6'; c.fillRect((AREA.x - 60) * k, (AREA.y - 60) * k, (AREA.w + 120) * k, (AREA.h + 120) * k); c.drawImage(relief(), AREA.x * k, AREA.y * k, AREA.w * k, AREA.h * k); c.translate(PX * k, PY * k); c.lineJoin = c.lineCap = 'round';
  line(c, COURSE, k); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 20 * k; c.stroke(); c.strokeStyle = 'rgba(150,178,216,.25)'; c.lineWidth = Math.max(1, 0.2 * k); for (const o of [-7, -4.2, -1.4, 1.4, 4.2, 7]) { line(c, COURSE.map(([x, y]): Pt => [x + o, y]), k); c.stroke(); }
  for (const [w, p] of ROADS) { line(c, p as Pt[], k); c.strokeStyle = '#c2cbda'; c.lineWidth = (w + 1.1) * k; c.stroke(); } line(c, LOT, k); c.closePath(); c.fillStyle = '#b7bfcc'; c.fill(); for (const [w, p] of ROADS) { line(c, p as Pt[], k); c.strokeStyle = '#a3abb9'; c.lineWidth = w * k; c.stroke(); }
  c.strokeStyle = '#7f98bd'; c.lineWidth = Math.max(1, 0.25 * k); line(c, LIFT, k); c.stroke(); c.strokeStyle = '#5b4a3c'; c.lineWidth = Math.max(1, 0.12 * k); for (const f of FENCES) { line(c, f, k); c.stroke(); }
  c.fillStyle = '#c9d8ee'; for (const j of JUMPS) c.fillRect((j.x - j.half) * k, (j.y - 0.6) * k, j.half * 2 * k, 1.5 * k);
  for (const [l, a] of [[START, '#2f6fd8'], [FINISH, '#d2382f']] as const) { c.fillStyle = a; c.fillRect((l.x - l.half) * k, (l.y - 0.25) * k, l.half * 2 * k, Math.max(1, 0.5 * k)); }
  c.restore();
}
let map: HTMLCanvasElement | null = null; const M = 3;
/** The whole of it as one picture. */
export function map2d() {
  if (map) return map; map = document.createElement('canvas'); map.width = Math.round(AREA.w * M); map.height = Math.round(AREA.h * M); const c = map.getContext('2d')!; c.translate(-AREA.x * M, -AREA.y * M); ground2d(c, M); c.translate(PX * M, PY * M);
  for (const t of trees()) { const r = (t[2] === SPRUCE ? 1.7 : 1.9) * t[3]; c.fillStyle = 'rgba(70,90,130,.28)'; c.beginPath(); c.arc((t[0] + 0.9) * M, (t[1] + 0.7) * M, r * M, 0, 7); c.fill(); c.fillStyle = t[2] === SPRUCE ? '#4d7263' : '#b3aeb2'; c.beginPath(); c.arc(t[0] * M, t[1] * M, r * M, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.arc((t[0] - 0.4) * M, (t[1] - 0.5) * M, r * 0.5 * M, 0, 7); c.fill(); }
  c.strokeStyle = '#6b5140'; c.lineWidth = 2; for (const h of HOUSES) { line(c, h as Pt[], M); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); } c.beginPath(); c.arc(HUT.x * M, HUT.y * M, (HUT.r + 0.8) * M, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#8a5a34'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#8a5a34'; for (const b of BLOCKS) if (b.k === 'kiosk' || b.k === 'cabin') { c.save(); c.translate(b.x * M, b.y * M); c.rotate(-b.a); c.fillRect(-b.w * M, -b.d * M, b.w * 2 * M, b.d * 2 * M); c.restore(); }
  return map;
}
/** Names on the big map: name, what it is, local metres. */
export const PINS: [string, string, number, number][] = [['Пониква', 'Туристичко место, 1570 м', -40, 160], ...SPOTS.map((s): [string, string, number, number] => [s.name, s.sub, ...s.at]), ['Лифт', 'Те влече до врвот', -64, 290], ['Санки', 'Земи санка и пушти се', RACKAT()[0], RACKAT()[1]], ['Патека за санкање', 'Од старт до цел', -20, 330]];
function RACKAT(): Pt { const b = BLOCKS.find((q) => q.k === 'rack')!; return [b.x + 9, b.y + 4]; }

/** Everything that stands, for the flat view: sorted with the people by y, world metres. T: pixels to a metre, rise: how much of a height one sees. */
export function things2d(x0: number, x1: number, y0: number, y1: number, T: number, rise: number, me: { x: number; y: number }): { x: number; y: number; draw: (c: C) => void }[] {
  const list: { x: number; y: number; draw: (c: C) => void }[] = [], see = (x: number, y: number, r = 4) => x + PX > x0 - r && x + PX < x1 + r && y + PY > y0 - r && y + PY < y1 + r + 4, X = (x: number) => (x + PX) * T, Y = (y: number, h = 0) => (y + PY - h * rise) * T;
  const poly = (c: C, p: Pt[], h: number) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y, h)) : c.moveTo(X(x), Y(y, h)))); c.closePath(); };
  const block = (p: Pt[], h: number, wall: string, roof: string, edge = '#fff') => { const low = Math.max(...p.map((q) => q[1])); list.push({ x: p[0][0] + PX, y: low + PY, draw: (c) => { for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; c.fillStyle = wall; c.beginPath(); c.moveTo(X(a[0]), Y(a[1])); c.lineTo(X(b[0]), Y(b[1])); c.lineTo(X(b[0]), Y(b[1], h)); c.lineTo(X(a[0]), Y(a[1], h)); c.fill(); } poly(c, p, h); c.fillStyle = roof; c.fill(); c.strokeStyle = edge; c.lineWidth = 2; c.stroke(); } }); };
  for (const h of HOUSES) if (see(h[0][0], h[0][1], 26)) block(h as Pt[], 4.2, '#7a5a44', '#f4f7fc', '#cfd9ea');
  for (const b of BLOCKS) { if (!see(b.x, b.y) || b.k === 'wall') continue; const s = Math.sin(b.a), q = Math.cos(b.a), p = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]): Pt => [b.x + i * b.w * q + j * b.d * s, b.y - i * b.w * s + j * b.d * q]); block(p, b.h, b.k === 'groomer' ? '#c8332c' : b.k === 'gun' ? '#d8a53a' : '#7a4f2e', b.k === 'counter' || b.k === 'table' ? '#a9744a' : b.k === 'groomer' ? '#e2574c' : '#f4f7fc', '#5b3a22'); }
  if (see(HUT.x, HUT.y, 8)) { const inside = inHut(me.x, me.y); list.push({ x: HUT.x + PX, y: inside ? 0 : HUT.y + HUT.r + PY, draw: (c) => { const x = X(HUT.x), r = HUT.r * T; c.fillStyle = '#8a5f3c'; c.beginPath(); c.arc(x, Y(HUT.y), r, 0, 7); c.fill(); c.strokeStyle = '#5b3a22'; c.lineWidth = 5; c.beginPath(); c.arc(x, Y(HUT.y), r, HUT.door + 0.26, HUT.door - 0.26 + 2 * Math.PI); c.stroke(); if (inside) { c.fillStyle = '#33302e'; c.beginPath(); c.arc(x, Y(HUT.y), HUT.stove * T, 0, 7); c.fill(); c.fillStyle = '#ff8a3a'; c.beginPath(); c.arc(x, Y(HUT.y), HUT.stove * 0.5 * T, 0, 7); c.fill(); return; }
    c.fillStyle = '#6b4329'; c.fillRect(x - r, Y(HUT.y, 2.3), r * 2, 2.3 * rise * T); c.fillStyle = '#f7f9fd'; c.beginPath(); c.moveTo(x - r * 1.18, Y(HUT.y, 2.2)); c.lineTo(x, Y(HUT.y, 5.6)); c.lineTo(x + r * 1.18, Y(HUT.y, 2.2)); c.ellipse(x, Y(HUT.y, 2.2), r * 1.18, r * 0.8, 0, 0, Math.PI); c.fill(); c.strokeStyle = '#cfd9ea'; c.lineWidth = 2; c.stroke(); } }); }
  for (const [x, y, a, n] of PARKED) if (see(x, y)) { const s = Math.sin(a), q = -Math.cos(a), p = ([[-0.9, -2.1], [0.9, -2.1], [0.9, 2.1], [-0.9, 2.1]] as const).map(([i, j]): Pt => [x + j * s - i * q, y + j * q + i * s]); block(p, 1.3, ['#59616e', '#8c3330', '#2f4f7a'][n % 3], '#eef3fa', '#aeb9ca'); }
  for (const [x, y] of PYLONS) if (see(x, y, 7)) list.push({ x: x + PX, y: y + PY, draw: (c) => { c.fillStyle = '#3d6b55'; c.fillRect(X(x - 1.5) - 3, Y(y, 6), 6, 6 * rise * T); c.fillRect(X(x - 1.5), Y(y, 6), 2.4 * T, 5); } });
  for (const s of SPOTS) { const [x, y] = s.board; if (see(x, y)) list.push({ x: x + PX, y: y + PY, draw: (c) => { c.fillStyle = '#4a3222'; c.fillRect(X(x) - 0.6 * T, Y(y, 2), 3, 2 * rise * T); c.fillRect(X(x) + 0.6 * T - 3, Y(y, 2), 3, 2 * rise * T); c.fillStyle = '#5b3a22'; c.fillRect(X(x) - 0.7 * T, Y(y, 2.1), 1.4 * T, 1.1 * rise * T); ['#d8a53a', '#3f8f5e', '#2f6fd8'].forEach((q, i) => { c.fillStyle = q; c.fillRect(X(x) - 0.55 * T, Y(y, 1.95 - i * 0.3), 1.1 * T, 0.2 * rise * T); }); } }); }
  for (const t of trees()) if (see(t[0], t[1], 6)) list.push({ x: t[0] + PX, y: t[1] + PY, draw: (c) => tree(c, X(t[0]), Y(t[1]), t, T) });
  return list;
}
function tree(c: C, x: number, y: number, t: Tree, T: number) {
  const s = t[3] * T; c.fillStyle = 'rgba(60,80,120,.22)'; c.beginPath(); c.ellipse(x, y, s * 1.1, s * 0.45, 0, 0, 7); c.fill();
  if (t[2] === SPRUCE) { c.fillStyle = '#4a3222'; c.fillRect(x - s * 0.1, y - s * 0.6, s * 0.2, s * 0.6); for (let i = 0; i < 4; i++) { const b = y - s * (0.35 + i * 0.95), r = s * (1.45 - i * 0.32); c.fillStyle = '#2f5a48'; c.beginPath(); c.moveTo(x - r, b); c.lineTo(x, b - s * 1.55); c.lineTo(x + r, b); c.fill(); c.fillStyle = '#eef4fb'; c.beginPath(); c.moveTo(x - r * 0.55, b - s * 0.62); c.lineTo(x, b - s * 1.55); c.lineTo(x + r * 0.55, b - s * 0.62); c.lineTo(x + r * 0.2, b - s * 0.42); c.lineTo(x - r * 0.15, b - s * 0.7); c.fill(); } return; }
  c.strokeStyle = '#8d8580'; c.lineCap = 'round'; c.lineWidth = s * 0.22; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 2.4); c.stroke(); for (const [w, col, o] of [[0.1, '#a09a98', 0], [0.05, '#f1f5fb', -0.05]] as const) { c.strokeStyle = col; c.lineWidth = s * w; c.beginPath(); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3, l = s * (1.9 - Math.abs(i - 4) * 0.12), b = y - s * (1.5 + (i % 3) * 0.4) + o * s; c.moveTo(x, b); c.lineTo(x + Math.cos(a) * l, b + Math.sin(a) * l); c.lineTo(x + Math.cos(a + 0.35) * l * 1.35, b + Math.sin(a + 0.35) * l * 1.35); } c.stroke(); }
}
/** A sledge from above. */
export function sled2d(c: C, x: number, y: number, a: number, T: number) { c.save(); c.translate(x * T, y * T); c.rotate(-a); c.fillStyle = 'rgba(60,80,120,.25)'; c.fillRect(-0.2 * T, -0.45 * T, 0.5 * T, 1.05 * T); c.fillStyle = '#b87b42'; c.fillRect(-0.21 * T, -0.52 * T, 0.42 * T, 0.88 * T); c.strokeStyle = '#6b4329'; c.lineWidth = 2; for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(i * 0.1 * T, -0.52 * T); c.lineTo(i * 0.1 * T, 0.36 * T); c.stroke(); } c.strokeStyle = '#d23c32'; c.lineWidth = 3; c.beginPath(); c.moveTo(-0.2 * T, 0.52 * T); c.lineTo(0.2 * T, 0.52 * T); c.stroke(); c.restore(); }
