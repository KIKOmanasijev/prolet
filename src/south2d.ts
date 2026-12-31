/**
 * The map view behind the police station. The centre has pictures made in Blender; ул. Тодосија Паунов is painted while one
 * walks, piece by piece, from the same shapes the 3D view is built of. art/south.ts paints the big map with it.
 */
import { MEND_LANES, MENDS, PAVES, YARDS } from '../shared/mends.js';
import { sprite, type Canvas, type Ctx } from './canvas.js';
import { CHUNK, pic, type Pic } from './art.js';
import { FONT } from './font.js';
import { PICS, paintPics } from './south-pics.js';
import { BEDS, BUS_YARD, CANOPIES, FLAGS, laySouth, part, PYLONS, RAILS, RINGS, SOUTH_BUILDINGS, SOUTH_FENCES, SOUTH_LAMPS, southLines, southStripes } from '../shared/south.js';
import { southLook, SOUTH_SIGNS } from '../shared/south-looks.js';
import { H, OX, OY, T, TOWN, W, type Pt } from '../shared/world.js';

/** The surfaces in south-ground.webp, 96 pixels each, and what they look like from far away. */
export const SURFACES: [number, string][] = [[T.Grass, '#5f9444'], [T.Concrete, '#b0b0ae'], [T.Road, '#5d606b'], [T.Gravel, '#a89a82'], [T.Paver, '#b9a894'], [T.Court, '#a0523c'], [T.Plaza, '#c0b8aa'], [T.Sand, '#d8c48e'], [T.Bank, '#4f7f3a'], [T.Water, '#4c7f86'], [T.Pitch, '#3c8c59']];
const HIGH = 0.84, LINE = '#3a3336', SHADE = 'rgba(20,18,40,.28)';
type Box = [number, number, number, number];
const boxOf = (p: Pt[]): Box => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];

let homes: [string, Pt[], Box][] | null = null;
/** All houses, from north to south, with the box around each. */
const inOrder = () => homes ??= SOUTH_BUILDINGS.map(([id, p]): [string, Pt[], Box] => [id, p, boxOf(p)]).sort((a, b) => a[2][3] - b[2][3]);

/** Paints w times h metres from tile x0, y0 with P pixels a metre. fills: what to paint a surface with. */
export function paintSouth(c: Ctx, x0: number, y0: number, w: number, h: number, P: number, fills: (t: number) => string | CanvasPattern) {
  const ax = x0 - OX, ay = y0 - OY, sees = ([a, b, d, e]: Box, m = 0) => d > ax - m && a < ax + w + m && e > ay - m && b < ay + h + m, X = (x: number) => (x - ax) * P, Y = (y: number) => (y - ay) * P;
  const path = (p: Pt[], up = 0) => { c.beginPath(); for (const [x, y] of p) c.lineTo(X(Math.max(-OX - 60, Math.min(W - OX + 60, x))), Y(Math.max(-OY - 60, Math.min(H - OY + 60, y)) - up)); c.closePath(); };
  const fill = (p: Pt[], col: string | CanvasPattern, up = 0, line = '') => { path(p, up); c.fillStyle = col; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = Math.max(1, 0.09 * P); c.stroke(); } };
  const stroke = (p: Pt[], col: string | CanvasPattern, wide: number, up = 0, cap: CanvasLineCap = 'butt') => { c.beginPath(); for (const [x, y] of p) c.lineTo(X(x), Y(y - up)); c.strokeStyle = col; c.lineWidth = wide * P; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(); };
  const disc = (x: number, y: number, r: number, col: string | CanvasPattern, up = 0) => { c.beginPath(); c.arc(X(x), Y(y - up), r * P, 0, 7); c.fillStyle = col; c.fill(); };
  c.fillStyle = fills(T.Grass); c.fillRect(0, 0, w * P, h * P);
  // The mended ways lie on grass only: they are drawn right after it, everything else comes on top
  const mend = () => { for (const p of YARDS) if (sees(boxOf(p))) fill(p, fills(T.Gravel)); for (const p of PAVES) if (sees(boxOf(p))) fill(p, fills(T.Concrete)); for (const [wide, t, p] of MENDS) if (sees(boxOf(p), wide)) stroke(p, fills(t), wide); for (const [wide, p] of MEND_LANES) if (sees(boxOf(p), wide)) stroke(p, fills(T.Road), wide); }; mend();
  laySouth({ poly: (p, t) => { if (!sees(boxOf(p))) return; fill(p, fills(t)); if (t === T.Grass) { c.save(); path(p); c.clip(); mend(); c.restore(); } }, line: (p, wide, t) => { if (sees(boxOf(p), wide)) stroke(p, fills(t), wide); }, disc: (x, y, r, t) => { if (sees([x, y, x, y], r)) disc(x, y, r, fills(t)); } });
  c.strokeStyle = '#e6e5df'; for (const [list, wide] of [[southStripes, 0.48], [southLines, 0]] as const) for (const l of list) if (sees([Math.min(l[0], l[2]), Math.min(l[1], l[3]), Math.max(l[0], l[2]), Math.max(l[1], l[3])], 1)) { c.lineWidth = (wide || l[4]!) * P; c.lineCap = 'butt'; c.beginPath(); c.moveTo(X(l[0]), Y(l[1])); c.lineTo(X(l[2]), Y(l[3])); c.stroke(); }
  for (const p of RAILS) if (sees(boxOf(p), 3)) { stroke(p, '#857d70', 3); c.setLineDash([0.24 * P, 0.4 * P]); stroke(p, '#5a4a3c', 2.4); c.setLineDash([]); for (const o of [-0.72, 0.72]) stroke(p.map(([x, y]) => [x, y + o]), '#b9b0a6', 0.1); }
  for (const [x, y, r] of RINGS) if (sees([x, y, x, y], r + 1)) { c.setLineDash([0.9 * P, 0.9 * P]); c.beginPath(); c.arc(X(x), Y(y), r * P, 0, 7); c.lineWidth = 0.3 * P; c.strokeStyle = '#2d2c2b'; c.stroke(); c.lineDashOffset = 0.9 * P; c.strokeStyle = '#d8ae42'; c.stroke(); c.lineDashOffset = 0; c.setLineDash([]); for (let i = 0; i < r * 5; i++) { const t = i * 2.399, q = Math.sqrt((i + 0.5) / (r * 5)) * (r - 1.4) + 0.7, a = x + Math.cos(t) * q, b = y + Math.sin(t) * q, col = [['#2f4f2a', '#41682f', '#578239'], ['#4a1c26', '#6a2a34', '#8a3a48'], ['#22381a', '#2f4a22', '#456a30']][i % 7 === 2 ? 1 : i % 4 ? 0 : 2]; for (let k = 0; k < 3; k++) disc(a - k * 0.06, b, 0.62 - k * 0.17, col[k], k * (i % 4 ? 0.12 : 0.4)); } }
  for (const [p, a, b] of BEDS) { const q = part(p, a, b); if (!sees(boxOf(q), 2)) continue; stroke(q, SHADE, 0.9, -0.15); stroke(q, '#2f4f2a', 0.8); stroke(q, '#4c7836', 0.66, 0.4); }

  /* ---- houses: walls stand inside their own outline, so that nothing one can walk on is hidden ---- */
  const wall = (a: Pt, b: Pt, tall: number, make: (l: number) => void) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); c.save(); c.transform((b[0] - a[0]) / l, (b[1] - a[1]) / l, 0, 1, X(a[0]), Y(a[1])); c.scale(P, P); void tall; make(l); c.restore(); };
  for (const [id, p, box] of inOrder()) {
    if (!sees(box, 2)) continue; const l = southLook(id, p), n = p.length, deep = box[3] - box[1], floors = id === 'premium' ? 4 : id === 'w1044334662' ? 8 : l.floors, tall = Math.min((3.4 + Math.min(floors - 1, 5) * 1.5) * HIGH, deep * 0.62), up = tall / floors;
    fill(p.map(([x, y]) => [x + 0.8, y + 0.5]), SHADE); c.save(); path(p); c.clip(); fill(p, l.tiles);
    let turn = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % n]; turn += x * v - u * y; });
    if (l.roof !== 'flat') { // the half that lies in the shade
      let best = 0, ux = 1, uy = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % n], q = Math.hypot(u - x, v - y); if (q > best) { best = q; ux = (u - x) / q; uy = (v - y) / q; } }); if (ux < 0) { ux = -ux; uy = -uy; }
      const mx = (box[0] + box[2]) / 2, my = (box[1] + box[3]) / 2 - tall / 2, k = 60; fill([[mx - ux * k, my - uy * k], [mx + ux * k, my + uy * k], [mx + ux * k + uy * k, my + uy * k - ux * k], [mx - ux * k + uy * k, my - uy * k - ux * k]], 'rgba(30,10,10,.16)'); stroke([[mx - ux * k, my - uy * k], [mx + ux * k, my + uy * k]], 'rgba(255,225,200,.35)', 0.16);
    }
    const front = p.map((a, i): [Pt, Pt] => { const b = p[(i + 1) % n]; return turn > 0 ? [b, a] : [a, b]; }).filter(([a, b]) => b[0] - a[0] > 0.05).sort((a, b) => a[0][1] + a[1][1] - b[0][1] - b[1][1]);
    for (const [a, b] of front) wall(a, b, tall, (len) => {
      c.fillStyle = l.wall; c.fillRect(0, -tall, len, tall); c.fillStyle = `rgba(30,20,40,${(0.05 + 0.14 * Math.abs(b[1] - a[1]) / len).toFixed(2)})`; c.fillRect(0, -tall, len, tall); if (P < 6) return;
      const shop = /S|E|A/.test(l.ground) && l.shops !== 'o', many = Math.max(1, Math.round(len / 3.2)), wide = len / many, blank = l.up === '.' && floors === 1 && !shop;
      for (let f = 0; f < floors; f++) for (let i = 0; i < many; i++) { const x = i * wide, y = -(f + 1) * up; if (!f && shop) { c.fillStyle = '#26323a'; c.fillRect(x + 0.12, y + up * 0.32, wide - 0.24, up * 0.62); c.fillStyle = 'rgba(255,226,170,.5)'; c.fillRect(x + 0.24, y + up * 0.42, wide - 0.48, up * 0.34); } else if (!blank || i % 3 === 1) { const e = Math.min(1.5, wide * 0.5); c.fillStyle = l.frame ?? '#eee'; c.fillRect(x + wide / 2 - e / 2 - 0.08, y + up * 0.24, e + 0.16, up * 0.54); c.fillStyle = id === 'premium' ? '#2f6a58' : '#3a4650'; c.fillRect(x + wide / 2 - e / 2, y + up * 0.3, e, up * 0.42); } }
      c.fillStyle = 'rgba(60,45,45,.35)'; for (let f = 1; f <= floors; f++) c.fillRect(0, -f * up, len, 0.09); c.fillStyle = LINE; c.fillRect(0, -tall - 0.06, len, 0.12);
    });
    if (P >= 6) for (const s of SOUTH_SIGNS) if (s.on === id && s.text.length > 1) { // single letters stand on a roof
 // names on walls that look towards us
      let most = -99, on: [Pt, Pt] | null = null; for (const e of front) { const [a, b] = e, q = Math.hypot(b[0] - a[0], b[1] - a[1]), to = (Math.atan2(-(b[1] - a[1]), -(b[0] - a[0])) * 180) / Math.PI + 180 + 180, off = Math.abs(((to - s.face + 900) % 360) - 180); if (off < 50 && q - off * 0.7 > most) { most = q - off * 0.7; on = e; } }
      if (on) wall(on[0], on[1], tall, (len) => { const half = Math.min(s.w / 2, len / 2 - 0.05), x = Math.max(half + 0.05, Math.min(len - half - 0.05, len * s.at)), high = Math.min(0.78, up * 0.36), y = -Math.min(tall, up) - 0.02; c.fillStyle = s.bg; c.fillRect(x - half, y, half * 2, high); c.fillStyle = s.fg; c.font = `700 ${high * 0.8}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(x, y + high * 0.54); c.scale(0.05, 0.05); c.font = `700 ${high * 16}px Arial, sans-serif`; c.fillText(s.text, 0, 0, half * 37); c.restore(); });
    }
    c.restore(); path(p); c.strokeStyle = LINE; c.lineWidth = Math.max(1, 0.09 * P); c.stroke();
  }
  for (const [x, y, deg, l] of BUS_YARD.buses) if (sees([x, y, x, y], 8)) { const a = (deg * Math.PI) / 180, fx = Math.sin(a), fy = -Math.cos(a), w = l < 7 ? 1 : 1.25, at = (u: number, v: number): Pt => [x + fx * u - fy * v, y + fy * u + fx * v], box = (u: number, v: number): Pt[] => [at(-u, -v), at(u, -v), at(u, v), at(-u, v)]; fill(box(l / 2, w).map(([p, q]) => [p + 0.5, q + 0.3]), SHADE); fill(box(l / 2, w), '#26323a'); fill(box(l / 2, w), '#eeeeea', 1.6, LINE); }
  if (sees(boxOf(BUS_YARD.roof), 6)) { for (const [x, y] of BUS_YARD.posts) stroke([[x, y], [x, y - 3]], '#9aa2a6', 0.2); fill(BUS_YARD.roof, '#e4e4e0', 3, LINE); }
  if (sees(boxOf(BUS_YARD.passage), 6)) fill(BUS_YARD.passage, '#1c5fa8', 2.6, LINE);
  if (P < 6) { for (const [id, { roof }] of Object.entries(CANOPIES)) fill(roof, id.startsWith('lukoil') ? '#d8232a' : '#7f95aa'); return; }

  /* ---- what is thin or stands on posts ---- */
  const FENCE: Record<string, [string, number]> = { tools: ['#924736', 2.8], parapet: ['#dedcd5', 0.8], mesh: ['#8a6a55', 1.2], pipe: ['#8b9095', 0.8], rail: ['#c9c6bd', 0.8], iron: ['#26282a', 1.3], white: ['#e4e2da', 0.9], wall: ['#bdb9ae', 0.9], glass: ['#b9ced4', 1.1], wood: ['#7a5638', 1.4], mural: ['#b9b6ad', 1.8], frames: ['#c8322f', 0.8], posters: ['#b3b1aa', 1.4], low: ['#b3b1aa', 0.3] };
  for (const [kind, p] of SOUTH_FENCES) { if (!sees(boxOf(p), 3)) continue; const [col, high] = FENCE[kind], solid = kind === 'tools' || kind === 'mural' || kind === 'parapet' || kind === 'white' || kind === 'wall' || kind === 'posters' || kind === 'wood'; stroke(p, 'rgba(20,18,40,.3)', 0.24, -0.1); if (solid) for (let u = 0; u < high; u += 0.08) stroke(p, kind === 'mural' ? ['#7fb0cf', '#d8a05a', '#5f8a4a', '#b0503a'][Math.floor(u * 2.3) % 4] : '#a5a298', 0.24, u * HIGH); stroke(p, col, 0.24, high * HIGH); }
  for (const [x, y, turn, arms] of SOUTH_LAMPS) if (sees([x, y, x, y], 9)) { stroke([[x, y], [x + 1.4, y + 0.3]], SHADE, 0.16); for (let u = 0; u < 5; u += 1) stroke([[x, y - u], [x, y - u - 1]], '#8d979d', 0.14); for (let i = 0; i < arms; i++) { const t = turn + (i * Math.PI * 2) / arms, a = x + Math.cos(t) * 1.6, b = y - 5.1 + Math.sin(t) * 1.1; stroke([[x, y - 5], [a, b]], '#8d979d', 0.1); stroke([[a - 0.25, b], [a + 0.25, b]], '#f0ecd8', 0.22); } }
  for (const [id, { roof, posts, pumps }] of Object.entries(CANOPIES)) if (sees(boxOf(roof), 6)) { const red = id.startsWith('lukoil'), col = red ? '#d8232a' : '#2f5fae', top = 3.4; fill(roof.map(([x, y]) => [x + 0.6, y + 0.4]), SHADE); for (const [x, y] of pumps) { fill([[x - 1, y - 1.3], [x + 1, y - 1.3], [x + 1, y + 0.2], [x - 1, y + 0.2]], col); fill([[x - 0.7, y - 1.1], [x + 0.7, y - 1.1], [x + 0.7, y - 0.4], [x - 0.7, y - 0.4]], '#f2f2f0'); } for (const [x, y] of posts) stroke([[x, y], [x, y - top]], '#f2f2f0', 0.36); for (let u = 0; u < 0.8; u += 0.07) fill(roof, red && u > 0.16 && u < 0.62 ? '#d8232a' : '#e9e9e6', top + u); c.globalAlpha = 0.6; fill(roof, red ? '#f4f4f2' : '#9fb0c0', top + 0.8, LINE); c.globalAlpha = 1; }
  for (const f of FLAGS) if (sees([f.x, f.y, f.x, f.y], 8)) { stroke([[f.x, f.y], [f.x, f.y - 5]], '#d4d7d9', 0.1); fill([[f.x, f.y - 5], [f.x + 1.5, f.y - 4.8], [f.x + 1.4, f.y - 3.9], [f.x, f.y - 4]], f.c); }
  for (const s of PYLONS) if (sees([s.x, s.y, s.x, s.y], 9)) {
    const [key, wide, from, to] = ({ lukoil: ['lukoil', 2, 0.3, 5.6], autowelt: ['autowelt', 1.4, 0, 5], mak: ['mak', 1.8, 3.2, 5.2], gate: ['gate', 8.8, 3.4, 4.6], stokomak: ['stokomak', 4.2, 3.6, 5], tigar: ['tigar', 2.6, 1.2, 2.2], keramika: ['keramika', 2.8, 2, 4], orev: ['orev', 2.4, 1.2, 2.4], shelter: ['', 3.8, 0, 2.2] } as Record<string, [string, number, number, number]>)[s.id];
    for (const o of wide > 2.5 ? [-0.46, 0.46] : [0]) stroke([[s.x + wide * o, s.y], [s.x + wide * o, s.y - to]], '#8a8d8f', 0.12); if (!key) { fill([[s.x - 2.1, s.y - 2.4], [s.x + 2.1, s.y - 2.4], [s.x + 2.1, s.y - 1], [s.x - 2.1, s.y - 1]], '#c9b83a', 0, LINE); continue; }
    const [, pw, ph] = PICS.find(([k]) => k === key)!; c.save(); c.translate(X(s.x - wide / 2), Y(s.y - to)); c.scale((wide * P) / pw, ((to - from) * P) / ph); c.beginPath(); c.rect(0, 0, pw, ph); c.clip(); paintPics(key, c, pw, ph); c.restore();
  }
}

/* ---------- the pieces around the player ---------- */
const made = new Map<string, Canvas>(); let at = -1;
let fills: Map<number, CanvasPattern> | null = null;
function surfaces(c: Ctx) {
  if (fills) return fills; const p = pic('south-ground'); if (!p) return null; fills = new Map(); const n = 96;
  SURFACES.forEach(([t], i) => { const cv = sprite(n * 2, n * 2, (_, d) => { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { d.save(); d.translate(a * n * 2, b * n * 2); d.scale(a ? -1 : 1, b ? -1 : 1); d.drawImage(p, i * n, 0, n, n, 0, 0, n, n); d.restore(); } }); fills!.set(t, c.createPattern(cv, 'repeat')!); }); return fills;
}
/** A piece as large as those of the centre. Not more than one is painted for a picture (frame is any number that changes with it); null until then. */
export function southPiece(i: number, j: number, frame: number): Pic | null {
  const key = `${i},${j}`, have = made.get(key); if (have) { made.delete(key); made.set(key, have); return have; }
  if (at === frame) return null;
  let ok = false; const cv = sprite(CHUNK.w, CHUNK.h, (_, c) => { const f = surfaces(c); if (!f) return; ok = true; paintSouth(c, i * 32, j * 30, 32, 30, 32, (t) => f.get(t) ?? f.get(T.Grass)!); }); if (!ok) return null;
  at = frame; made.set(key, cv); if (made.size > 16) { const [old] = made.keys(); made.delete(old); } return cv;
}
/** The part of the map in south.webp: x, y, width, height in tiles, pixels per tile. */
export const SOUTH_PIC = { x: TOWN.x, y: 820, w: W - TOWN.x, h: 764, k: 2 };
/** The same for the streets north of the centre, north.webp. */
export const NORTH_PIC = { x: TOWN.x, y: 0, w: 768, h: 700, k: 2 };
/** And for the hills in the east, east.webp. */
export const EAST_PIC = { x: TOWN.x + 768, y: 0, w: W - TOWN.x - 768, h: 820, k: 1.5 };
/** Everything west of the centre, west.webp, and the fields in the south, down.webp. */
export const WEST_PIC = { x: 0, y: 0, w: TOWN.x, h: H, k: 1.5 }, DOWN_PIC = { x: TOWN.x, y: 1584, w: W - TOWN.x, h: H - 1584, k: 1 };
/** All of them, in the order they are painted. */
export const MAPS = [['south', SOUTH_PIC], ['north', NORTH_PIC], ['east', EAST_PIC], ['west', WEST_PIC], ['down', DOWN_PIC]] as const;
