/**
 * What stands on ул. Димитар Влахов between InnoVerse and its roundabout, and on the roundabout itself, after street pictures of
 * June 2026 (looked at only, see art/town-notes.md). Places are in shared/vlahov.ts, houses in shared/centre-looks.ts.
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { along, INNO_POLES } from '../../shared/innoverse.js';
import { BRIG_HEDGE, CAR_ROOF, GREEN_WALL, VINE_ROWS, BIKES, KIDS_WALL, PLAC_HEDGE, RED_POSTS, STONE_WALL, THUJAS, METAL_YARD, PONIKVA_BOARD, VET_HEDGE, BELL, CHAIN, CLOTH, HOOPS, CREAM, GREEN_FENCE, HEDGES, LITTLE_RING, SKIP, TIN_YARD, GALLERY_STEPS, HEDGE, AGRO_ROOF, BUS_WEST, GRILL_ROOF, LOLA_TERRACE, MEDIAN, PICKET, PLANTED, QUAY_WALL, SHED, SOUTH_POLES, STALLS, STONES, TAVERN, WASH, WEST_CROSSINGS, WEST_POLES, WEST_SIGNS } from '../../shared/vlahov.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { drawn } from './assets.js';
import { Side } from './facade.js';
import { bend, levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

/** The same dice every time. */
function dice(s: number) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const M = ([x, y]: Pt): Pt => [x + OX, y + OY];
const PIC = ['yield', 'zebra', 'round', 'right'] as const;

const plates = () => drawn(512, 128, (c) => {
  c.clearRect(0, 0, 512, 128); const disc = (x: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.arc(x, 64, r, 0, 7); c.fill(); }, tri = (f: string, ...p: number[]) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
  tri('#c9242b', 2, 10, 126, 10, 64, 120); tri('#f2f1ec', 24, 23, 104, 23, 64, 94);
  c.fillStyle = '#1f57b4'; c.fillRect(134, 6, 116, 116); tri('#f6f5f0', 192, 18, 240, 108, 144, 108); disc(193, 6, '#17181b'); c.fillStyle = '#17181b'; c.fillRect(188, 70, 8, 22); for (let k = 0; k < 5; k++) c.fillRect(158 + k * 15, 98, 8, 8);
  disc(320, 60, '#f2f1ec'); disc(320, 57, '#1f57b4'); c.strokeStyle = '#f6f5f0'; c.lineWidth = 10; for (let k = 0; k < 3; k++) { const a = k * 2.094; c.beginPath(); c.arc(320, 64, 30, a, a + 1.35); c.stroke(); }
  disc(448, 60, '#f2f1ec'); disc(448, 57, '#1f57b4'); c.fillStyle = '#f6f5f0'; c.fillRect(414, 57, 40, 14); tri('#f6f5f0', 450, 38, 486, 64, 450, 90);
});

/** Posters on the side of the hardware shop: tools on strong colours, no brands. */
const POSTERS = 5, posters = () => drawn(640, 200, (c) => {
  const word = ['АЛАТ', 'ДУПЧАЛКИ', 'КОСИЛКИ', 'КЛУЧЕВИ', 'РАБОТНА ОБЛЕКА'], back = ['#5a3f36', '#2c2d31', '#3f8a3a', '#a3242a', '#d0562a'];
  for (let i = 0; i < POSTERS; i++) {
    c.save(); c.translate(i * 128, 0); c.fillStyle = back[i]; c.fillRect(0, 0, 128, 200); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(0, 120); c.lineTo(128, 60); c.lineTo(128, 130); c.lineTo(0, 190); c.fill();
    c.fillStyle = i === 2 ? '#f08a24' : '#f4f1ea'; c.font = "800 26px 'Rubik Variable', Arial, sans-serif"; c.textAlign = 'center'; c.fillText(word[i], 64, 34, 116); c.lineWidth = 9; c.lineCap = 'round'; c.strokeStyle = i === 1 ? '#f08a24' : '#dfe2e4'; c.fillStyle = '#f0702a'; const line = (...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.stroke(); };
    if (i === 0) { line(30, 160, 92, 80); c.fillRect(72, 62, 42, 26); } if (i === 1) { c.fillRect(30, 80, 62, 28); c.fillRect(70, 100, 20, 48); c.fillRect(60, 144, 42, 20); line(30, 94, 10, 94); }
    if (i === 2) { c.fillRect(26, 128, 62, 26); c.fillStyle = '#1c1d20'; for (const x of [34, 82]) { c.beginPath(); c.arc(x, 158, 13, 0, 7); c.fill(); } c.strokeStyle = '#1c1d20'; c.lineWidth = 5; line(82, 128, 112, 74); }
    if (i === 3) for (const x of [36, 64, 92]) { line(x, 88, x, 160); c.beginPath(); c.arc(x, 80, 10, 0.6, 5.6); c.stroke(); }
    if (i === 4) { c.fillStyle = '#e8c39c'; c.beginPath(); c.arc(64, 74, 14, 0, 7); c.fill(); c.fillStyle = '#c23028'; c.fillRect(47, 52, 34, 14); c.fillStyle = '#3a3d44'; c.fillRect(42, 90, 44, 54); c.fillRect(44, 144, 17, 46); c.fillRect(67, 144, 17, 46); c.fillStyle = '#e8a02a'; c.fillRect(42, 108, 44, 6); }
    c.restore();
  }
});

const guide = () => drawn(512, 128, (c) => { c.fillStyle = '#1f6a45'; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#f2f5ee'; c.lineWidth = 5; c.strokeRect(6, 6, 500, 116); c.fillStyle = '#f2f5ee'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "800 54px 'Rubik Variable', Arial, sans-serif"; c.fillText('GREEN HUB', 306, 46, 360); c.font = "600 30px 'Rubik Variable', Arial, sans-serif"; c.fillText('ул. 22ри Октомври', 306, 93, 360); c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); c.moveTo(96, 64); c.lineTo(32, 64); c.moveTo(56, 40); c.lineTo(32, 64); c.lineTo(56, 88); c.stroke(); });
/** The butcher's: the oval over the door, and the pictures in both windows. */
const butcher = () => drawn(1024, 256, (c) => {
  c.clearRect(0, 0, 1024, 256); const word = (t: string, x: number, y: number, size: number, f: string, wide: number) => { c.fillStyle = f; c.font = `800 ${size}px 'Rubik Variable', Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, wide); };
  c.fillStyle = '#2f5a3a'; c.beginPath(); c.ellipse(256, 128, 254, 124, 0, 0, 7); c.fill(); c.fillStyle = '#f4f1ea'; c.beginPath(); c.ellipse(256, 128, 242, 112, 0, 0, 7); c.fill(); word('СВЕЖО МЕСО ОД СОПСТВЕНА ФАРМА', 256, 74, 25, '#2f5a3a', 380); word('ИЛЕ', 256, 146, 112, '#c8202a', 300);
  for (const x0 of [512, 768]) {
    c.fillStyle = '#f1eeea'; c.fillRect(x0, 0, 256, 256); c.strokeStyle = '#2a2526'; c.lineWidth = 5; c.beginPath(); c.arc(x0 + 128, 66, 46, Math.PI, 0); c.stroke(); word('МЕСАРНИЦА', x0 + 128, 48, 15, '#2a2526', 80); c.fillStyle = '#c8202a'; c.fillRect(x0 + 62, 72, 132, 40); word('ИЛЕ', x0 + 128, 93, 34, '#f6f3ee', 110);
    let s = x0; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; c.save(); c.beginPath(); c.rect(x0, 140, 256, 116); c.clip(); c.fillStyle = '#7d1f22'; c.fillRect(x0, 140, 256, 116);
    for (let k = 0; k < 34; k++) { const x = x0 + r() * 256, y = 146 + (k / 34) * 112, a = (r() - 0.5) * 0.8, l = 26 + r() * 22; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#e9c9bd'; c.beginPath(); c.ellipse(0, 0, l, 13, 0, 0, 7); c.fill(); c.fillStyle = ['#b5343a', '#a32a30', '#c4474a'][k % 3]; c.beginPath(); c.ellipse(1, 2, l - 4, 9.5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(240,205,195,.7)'; c.lineWidth = 2; for (let q = -1; q < 2; q++) { c.beginPath(); c.moveTo(q * 12 - 5, -4); c.lineTo(q * 12 + 5, 7); c.stroke(); } c.restore(); }
    c.restore();
  }
});

export function vlahov() {
  const g = new THREE.Group(), hard = new Shape(), iron = new Shape(), leaf = new Shape(), signs = new Shape(), paint = new Shape(), wires = new Shape(), prints = new Shape(), meat = new Shape(), way = new Shape(), all = [hard, iron, leaf, signs, prints, meat, way];
  const stand = (p: Pt, make: (x: number, z: number) => void) => { const [x, z] = M(p); levelled(all, heightAt(x, z), () => make(x, z)); };
  /** Points along a line, at most `step` metres apart. */
  const walk = (line: Pt[], step: number): Pt[] => line.slice(1).flatMap((q, i) => { const p = line[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step); return Array.from({ length: n + (i === line.length - 2 ? 1 : 0) }, (_, k): Pt => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
  const pairs = (p: Pt[], make: (a: Pt, b: Pt, i: number) => void) => { const q = p.map(M); for (let i = 1; i < q.length; i++) make(q[i - 1], q[i], i); };
  const tuft = (r: () => number, x: number, y: number, z: number, colors: string[], s = 0.1) => { const a = r() * 6.28, b = r() * 6.28; leaf.tint(colors[Math.floor(r() * colors.length)]).tri([x - Math.cos(a) * s, y - s * 0.5, z - Math.sin(a) * s], [x + Math.cos(a) * s, y, z + Math.sin(a) * s], [x + Math.cos(b) * s * 0.7, y + s * 1.2, z + Math.sin(b) * s * 0.7]); };

  /* ---- the bed between the carriageways: an edge of stone blocks, gravel, a yellow-green hedge ---- */
  for (const bed of [MEDIAN, PLANTED]) pairs(walk([...bed, bed[0]], 1.2), (a, b, i) => hard.tint(['#b4aea0', '#a29c8e', '#bdb7aa'][i % 3]).beam(a[0], a[1], b[0], b[1], 0.26, -0.1, 0.3));
  { const r = dice(23), low = ['#8a9c3e', '#9cab48', '#75893a', '#667c34']; for (const [x, z] of walk(HEDGE, 0.5).map(M)) { hard.tint('#4d5a2b').box(x - 0.24, 0, z - 0.2, x + 0.24, 0.62, z + 0.2); for (let k = 0; k < 90; k++) tuft(r, x + (r() - 0.5) * 0.62, 0.1 + r() * 0.6, z + (r() - 0.5) * 0.56, low, 0.055); } }

  /* ---- fences: brown pickets in the west; the plastered stone wall and the low cream one in the east ---- */
  pairs(walk(PICKET, 0.16), (a, _, i) => iron.tint(i % 2 ? '#6b4a34' : '#765239').box(a[0] - 0.045, 0.12, a[1] - 0.045, a[0] + 0.045, 1.12, a[1] + 0.045)); pairs(walk(PICKET, 1.5), (a, b) => { for (const h of [0.35, 0.9]) iron.tint('#5c3f2c').pipe([a[0], h, a[1]], [b[0], h, b[1]], 0.03, 0.03, 4); });
  pairs(walk(STONES, 0.6), (a, b, i) => { hard.tint(['#99917f', '#8a8272', '#a69e8c', '#7f786a'][(i * 7) % 4]).beam(a[0], a[1], b[0], b[1], 0.32, -0.3, 0.86); if (i % 5 === 1) hard.tint('#cfc8b6').box(a[0] - 0.2, -0.3, a[1] - 0.2, a[0] + 0.2, 1.25, a[1] + 0.2); });
  { const r = dice(31); for (const [x, z] of walk(STONES, 0.4).map(M)) for (let k = 0; k < 16; k++) tuft(r, x + (r() - 0.3) * 0.7, 0.75 + r() * 0.75, z + (r() - 0.5) * 0.6, ['#3f6a34', '#4f7d3c', '#35592d'], 0.13); }
  pairs(walk(CREAM, 1.5), (a, b) => { hard.tint('#e2d8bc').beam(a[0], a[1], b[0], b[1], 0.24, -0.3, 0.6); hard.tint('#b8ae98').beam(a[0], a[1], b[0], b[1], 0.32, 0.6, 0.66); });
  // Over the southern half of the wall fig and ailanthus hang down to the pavement
  { const r = dice(37); for (const [x, z] of walk([along(154.5, 5.9), along(161.5, 5.9)], 0.5).map(M)) { const top = 1.5 + r() * 0.9; for (let k = 0; k < 130; k++) { const h = r(), w = 1.15 - h * 0.5; tuft(r, x + (r() - 0.5) * w, 0.7 + h * top, z + (r() - 0.5) * w, ['#2f5a2b', '#3f6f34', '#4f8238', '#5d9040'], 0.1); } } }
  // The shed: plaster that came off brick, dark posts, a tin roof that leans to the south
  stand(along(148, 6.7), () => {
    const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => M(along(SHED.t[a], SHED.o[b]))), high = [3.3, 2.35, 2.35, 3.3], r = dice(61);
    for (let k = 0; k < 4; k++) {
      const [a, b] = [c[k], c[(k + 1) % 4]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.27);
      for (let i = 0; i < n; i++) for (let y = 0; y < 34; y++) { const t = (i + (y % 2 ? 0.5 : 0)) / n, e = Math.min(1, t + 1 / n), h = y * 0.1, top = high[k] + (high[(k + 1) % 4] - high[k]) * t; if (h > top - 0.1 || (k === 0 && t > 0.42 && t < 0.62 && h > 0.5 && h < 1.3 - Math.abs(t - 0.52) * 5)) continue; const bare = t > 0.5 + Math.sin(h * 4 + k) * 0.12 + Math.sin(h * 1.7 + k * 2) * 0.12; hard.tint(bare ? ['#9a5a40', '#87492f', '#a8694c', '#7c4a38'][Math.floor(r() * 4)] : ['#b9b0a0', '#b6ad9d'][y % 2]).beam(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, bare ? 0.2 + r() * 0.02 : 0.24, h, h + (bare ? 0.09 : 0.1)); }
      iron.tint('#4a3a2e').pipe([a[0], -0.2, a[1]], [a[0], high[k], a[1]], 0.08, 0.07, 5);
    }
    const o = (t: number, d: number, y: number): V3 => { const [x, z] = M(along(t, d)); return [x, y, z]; }, [t0, t1] = SHED.t, [o0, o1] = SHED.o; for (const d of [0, -0.05]) leaf.tint(d ? '#4b4138' : '#9ba1a4').quad(o(t0 - 0.35, o0 - 0.4, 3.52 + d), o(t1 + 0.35, o0 - 0.4, 2.38 + d), o(t1 + 0.35, o1 + 0.3, 2.38 + d), o(t0 - 0.35, o1 + 0.3, 3.52 + d));
  });
  // A wheelbarrow at the kerb, put up on its nose
  stand(along(153.5, 2.7), (x, z) => { iron.tint('#17181a').pipe([x - 0.05, 0.19, z - 0.3], [x + 0.05, 0.19, z - 0.3], 0.19, 0.19, 14, true); for (const s of [-0.27, 0.27]) { iron.tint('#17181a').pipe([x + s * 0.3, 0.19, z - 0.3], [x + s, 0.75, z - 0.05], 0.018, 0.018, 6); iron.pipe([x + s, 0.75, z - 0.05], [x + s, 1.25, z - 0.35], 0.018, 0.018, 6); iron.tint('#1f8f94').pipe([x + s, 1.17, z - 0.3], [x + s, 1.3, z - 0.38], 0.026, 0.026, 6, true); } hard.tint('#178a90'); const P = (u: number, y: number, d: number): V3 => [x + u, y, z + d]; hard.quad(P(-0.2, 0.08, 0.12), P(0.2, 0.08, 0.12), P(0.31, 0.95, 0.2), P(-0.31, 0.95, 0.2)); hard.quad(P(0.2, 0.08, 0.12), P(-0.2, 0.08, 0.12), P(-0.31, 0.95, 0.2), P(0.31, 0.95, 0.2)); for (const s of [-1, 1]) { hard.quad(P(s * 0.2, 0.08, 0.12), P(s * 0.31, 0.95, 0.2), P(s * 0.31, 0.9, -0.08), P(s * 0.2, 0.2, -0.02)); hard.quad(P(s * 0.31, 0.95, 0.2), P(s * 0.2, 0.08, 0.12), P(s * 0.2, 0.2, -0.02), P(s * 0.31, 0.9, -0.08)); } });
  // Дедо Мраз has a sack and presents beside him
  stand(along(143.9, 4.9), (x, z) => { hard.tint('#8a5a34').lathe(x, 0, z, [[0.02, 0], [0.3, 0.02], [0.36, 0.28], [0.28, 0.6], [0.1, 0.78], [0.17, 0.9], [0.02, 0.86]], 16); iron.tint('#d8b04a').lathe(x, 0.75, z, [[0.09, 0], [0.13, 0.03], [0.09, 0.06]], 12); for (const [dx, dz, s, c, b] of [[0.35, 0.42, 0.19, '#2f7a45', '#f4e6b0'], [-0.12, 0.55, 0.15, '#c22a2e', '#f4f1ea'], [0.32, 0.45, 0.12, '#2f5fa8', '#f0c040']] as const) { const y = s === 0.12 ? 0.38 : 0; hard.tint(c).box(x + dx - s, y, z + dz - s, x + dx + s, y + s * 2, z + dz + s); hard.tint(b).box(x + dx - 0.03, y, z + dz - s - 0.006, x + dx + 0.03, y + s * 2 + 0.008, z + dz + s + 0.006); hard.box(x + dx - s - 0.006, y, z + dz - 0.03, x + dx + s + 0.006, y + s * 2 + 0.006, z + dz + 0.03); } });
  // The south side of the boulevard: a low wall of worn concrete with two rails on it, steel posts that lean over the kerb
  for (const line of QUAY_WALL) { pairs(walk(line, 6), (a, b) => { hard.tint('#b3ab9b').beam(a[0], a[1], b[0], b[1], 0.26, -0.6, 0.5); for (const h of [0.72, 1]) iron.tint('#5b5f62').beam(a[0], a[1], b[0], b[1], 0.06, h - 0.04, h + 0.03); }); pairs(walk(line, 2), (a) => iron.tint('#5b5f62').box(a[0] - 0.03, 0.5, a[1] - 0.03, a[0] + 0.03, 1, a[1] + 0.03)); }
  for (let x = -236; x < -100; x += 3.4) if (Math.abs(x + 240.7) > 3) stand([x, 80.55], (X, Z) => iron.tint('#8a9094').pipe([X, 0, Z], [X + 0.05, 0.85, Z - 0.22], 0.06, 0.05, 6));
  stand([-223, 81.9], (x, z) => { hard.tint('#a9a69c').pipe([x, -0.3, z], [x, 8.8, z], 0.19, 0.11, 10, true); hard.tint('#5a3f2e').box(x - 1.5, 0, z - 0.35, x - 0.8, 1, z + 0.35); });
  // Уни-Конзум and the bookshop: steps to the gallery, red tin over the windows below
  stand(GALLERY_STEPS[0], () => { const [[x, y0], [, y1], high] = GALLERY_STEPS, n = 14, [X, Z] = M([x, y0]), d = (y0 - y1) / n; hard.tint('#b9b3a6'); for (let i = 0; i < n; i++) hard.box(X - 0.55, (i * high) / n - 0.16, Z - (i + 1) * d, X + 0.55, ((i + 1) * high) / n, Z - i * d); for (const s of [-0.5, 0.5]) { iron.tint('#c4c7c8').pipe([X + s, 0.95, Z], [X + s, high + 0.95, Z - n * d], 0.025, 0.025, 4); for (let i = 0; i <= n; i += 7) iron.pipe([X + s, (i * high) / n, Z - i * d], [X + s, (i * high) / n + 0.95, Z - i * d], 0.02, 0.02, 4); } });
  stand([-230, 83], () => { const w = new Side(M([-223, 84.2]), M([-237.4, 84.2])); leaf.tint('#8f2f2c').quad(w.p(0, 2.3, 1.15), w.p(w.l, 2.3, 1.15), w.p(w.l, 2.68, 0.02), w.p(0, 2.68, 0.02)); leaf.tint('#6f2422').quad(w.p(0, 2.18, 1.15), w.p(w.l, 2.18, 1.15), w.p(w.l, 2.3, 1.15), w.p(0, 2.3, 1.15)); });
  // The hall: the flue of the pizzeria, and the basketball player painted on its lower side
  stand([-200.9, 83.6], (x) => { const [, z] = M([0, 84.2]); iron.tint('#8d9296').box(x - 0.26, 2.9, z - 0.55, x + 0.26, 9.3, z - 0.05); iron.tint('#6d7276').box(x - 0.34, 9.3, z - 0.63, x + 0.34, 9.45, z + 0.03); });
  stand([-188, 88.6], () => {
    const w = new Side(M([-185.9, 89.2]), M([-190.45, 89.2])), put = (c: string, s0: number, y0: number, s1: number, y1: number, o = 0.06, lean = 0) => hard.tint(c).quad(w.p(s0, y0, o), w.p(s1, y0, o), w.p(s1 + lean, y1, o), w.p(s0 + lean, y1, o)), disc = (c: string, s: number, y: number, r: number, o: number) => { for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.2832, b = ((k + 1) / 10) * 6.2832; hard.tint(c).tri(w.p(s, y, o), w.p(s + Math.cos(a) * r, y + Math.sin(a) * r, o), w.p(s + Math.cos(b) * r, y + Math.sin(b) * r, o)); } };
    put('#e6e2d8', 0, 0.1, 4.5, 2.8); put('#a8403a', 0, 2.8, 4.5, 3.15); put('#5d6266', 0, 3.15, 4.5, 3.9); put('#dd7f3c', 0, 3.9, 4.5, 5.9);
    for (const s of [2, 2.75]) { put('#c98f6a', s, 0.5, s + 0.38, 1.6, 0.08); put('#f2f0ea', s - 0.04, 0.2, s + 0.42, 0.5, 0.08); } put('#2f8a4a', 1.9, 1.5, 3.22, 2.6, 0.09); put('#38a058', 1.98, 2.6, 3.12, 4.1, 0.09); put('#f2f0ea', 2.38, 3, 2.72, 3.6, 0.1);
    put('#c98f6a', 1.66, 3.2, 1.96, 4, 0.1, 0.02); put('#c98f6a', 1.3, 3.2, 1.6, 4.25, 0.1, -0.05); put('#c98f6a', 3.12, 2.5, 3.42, 4, 0.1); put('#c98f6a', 2.4, 4.05, 2.7, 4.3, 0.09); disc('#c98f6a', 2.55, 4.6, 0.36, 0.1); put('#2a211d', 2.2, 4.72, 2.9, 5, 0.11); disc('#c8582a', 1.35, 4.55, 0.4, 0.11);
  });
  /* ---- ул. Иво Лола Рибар, west side: arched roofs of green plastic, the vine, the covered terrace, the round corner of the brick house ---- */
  const arched = (x0: number, x1: number, y0: number, y1: number, low: number, high: number) => stand([(x0 + x1) / 2, (y0 + y1) / 2], () => {
    const [X0, Z0] = M([x0, y0]), [X1, Z1] = M([x1, y1]), n = 6, at = (k: number): [number, number] => [Z0 + ((Z1 - Z0) * k) / n, low + Math.sin((k / n) * Math.PI) * high];
    for (let k = 0; k < n; k++) { const [z0, h0] = at(k), [z1, h1] = at(k + 1); leaf.tint(k % 2 ? '#3bb39a' : '#34a68f').quad([X0, h0, z0], [X0, h1, z1], [X1, h1, z1], [X1, h0, z0]); for (const x of [X0, (X0 + X1) / 2, X1]) iron.tint('#4a5552').pipe([x, h0, z0], [x, h1, z1], 0.03, 0.03, 4); }
    for (const x of [X0, X1]) for (const z of [Z0, Z1]) iron.tint('#4a5552').pipe([x, 2.7, z], [x, low, z], 0.035, 0.035, 5);
  });
  arched(-258.8, -254, 129, 132.9, 4.7, 0.8); arched(-258, -253.9, 162, 167, 4.6, 0.8);
  stand([-255.4, 100], () => {
    const r = dice(83); for (const y of [94.2, 97.2, 100.4, 103.4, 106]) { const [x, z] = M([-255.3, y]); iron.tint('#5a4636').pipe([x, 0, z], [x + 0.15, 2.5, z + 0.1], 0.05, 0.035, 5); }
    for (const [x, z] of walk([[-255.5, 93.8], [-255.5, 106.2]], 0.6).map(M)) for (let k = 0; k < 34; k++) tuft(r, x + (r() - 0.5) * 2.1, 2.35 + r() * 0.7, z + (r() - 0.5) * 0.8, ['#5f9a3c', '#6fae48', '#4f8532', '#7fb850'], 0.17);
  });
  stand([-256, 182], () => {
    const t = LOLA_TERRACE, [X0, Z0] = M([t.x0, t.y0]), [X1, Z1] = M([t.x1, t.y1]), G = Z0 + t.gate - t.y0; hard.tint('#8f7f6c').box(X0, 2.75, Z0 - 0.1, X1 + 0.35, 2.85, Z1 + 0.1); iron.tint('#5a3a2c');
    for (let z = Z0; z <= Z1 + 0.01; z += (Z1 - Z0) / 5) { iron.box(X1 - 0.05, 0, z - 0.05, X1 + 0.05, 2.75, z + 0.05); iron.pipe([X1, 2.1, z], [X1 - 0.9, 2.75, z], 0.03, 0.03, 4); }
    for (const [a, b] of [[Z0, G - 0.9], [G + 0.9, Z1]]) { hard.tint('#dcdad2').box(X1 - 0.1, 0, a, X1 + 0.1, 0.4, b); for (let z = a + 0.08; z < b - 0.05; z += 0.32) hard.tint(Math.round(z * 3) % 2 ? '#8a2f28' : '#7a2822').box(X1 - 0.03, 0.42, z, X1 + 0.03, 1.35, Math.min(b, z + 0.27)); }
  });
  stand([-259, 79], () => {
    const [x, z] = M([-260, 79.3]), part = (k: number) => -1.5708 + (k / 7) * 1.5708; // a quarter, from north to east
    for (const [y, rail] of [[3.3, true], [6.25, true], [9.05, false]] as const) { hard.tint('#a79c8a'); for (let k = 0; k < 7; k++) { const [a, b] = [part(k), part(k + 1)], P = (q: number, r: number, h: number): V3 => [x + Math.cos(q) * r, h, z + Math.sin(q) * r]; hard.quad(P(a, 1.75, y), P(a, 1.75, y + 0.18), P(b, 1.75, y + 0.18), P(b, 1.75, y)); hard.tri([x, y + 0.18, z], P(b, 1.75, y + 0.18), P(a, 1.75, y + 0.18)); hard.tri([x, y, z], P(a, 1.75, y), P(b, 1.75, y));
      if (rail) { for (const h of [0.35, 1.05]) iron.tint(y > 5 ? '#8a4038' : '#c4c2ba').pipe(P(a, 1.7, y + h), P(b, 1.7, y + h), 0.025, 0.025, 4); iron.pipe(P(a, 1.7, y + 0.18), P(a, 1.7, y + 1.05), 0.02, 0.02, 4); } } }
    const r = dice(89); for (let k = 0; k < 60; k++) { const a = part(r() * 7); tuft(r, x + Math.cos(a) * 1.75, 4.1 + r() * 0.4, z + Math.sin(a) * 1.75, ['#4f8532', '#c8384a', '#e0708a', '#5f9a3c'], 0.11); }
  });
  /* ---- the boulevard west of ул. Иво Лола Рибар: the car wash, vines, the tower of glass blocks, the bare frame, green screens, leaning posts, bays ---- */
  stand([-275, 58], () => {
    const [X0, Z0] = M([WASH.x0, WASH.y0]), [X1, Z1] = M([WASH.x1, WASH.y1]), n = 8; leaf.tint('#8f8a7a').quad([X0 - 0.2, 3.9, Z1], [X1 + 0.2, 3.9, Z1], [X1 + 0.2, 3.3, Z0], [X0 - 0.2, 3.3, Z0]); iron.tint('#4a3a32');
    for (let k = 0; k <= n; k++) { const x = X0 + ((X1 - X0) * k) / n; iron.beam(x, Z0, x, Z1, 0.05, 3.22, 3.3); } iron.beam(X0, Z1, X1, Z1, 0.07, 3.72, 3.86); for (const x of [X0, (X0 + X1) / 2, X1]) iron.pipe([x, 0, Z1 - 0.2], [x, 3.8, Z1 - 0.2], 0.05, 0.05, 6);
  });
  stand([-284, 60], () => {
    const r = dice(97); for (const [x, z] of walk([[-288, 59.6], [-282.6, 59.6]], 0.5).map(M)) for (let k = 0; k < 30; k++) tuft(r, x + (r() - 0.5) * 0.7, 0.4 + r() * 1.9, z + (r() - 0.5) * 1, ['#5f9a3c', '#6fae48', '#4f8532', '#7fb850'], 0.17);
    const [x, z] = M([-282.3, 60.6]); hard.tint('#a9a69c').pipe([x, -0.3, z], [x, 8.8, z], 0.19, 0.11, 10, true); hard.tint('#d9d8d2').box(x - 0.3, 0.5, z + 0.18, x + 0.3, 1.6, z + 0.4);
  });
  stand([-303.3, 57], () => {
    const [x, z] = M([-303.6, 56.9]), part = (k: number): [number, number] => [x + Math.cos((k / 6) * Math.PI) * 1.2, z + Math.sin((k / 6) * Math.PI) * 0.6];
    for (const [a, b, c] of [[3.5, 4.2, '#8fb3b8'], [4.2, 4.6, '#d9a594'], [4.6, 7, '#8fb3b8'], [7, 7.4, '#d9a594'], [7.4, 11.7, '#8fb3b8']] as const) for (let k = 0; k < 6; k++) { const [p, q] = [part(k), part(k + 1)]; leaf.tint(k % 2 || c === '#d9a594' ? c : '#9cc0c4').quad([p[0], a, p[1]], [q[0], a, q[1]], [q[0], b, q[1]], [p[0], b, p[1]]); }
    for (const X of [-305.6, -301.6]) { const [a, b] = M([X, 60]); hard.tint('#4a4d52').lathe(a, 0, b, [[0.2, 0], [0.34, 0.2], [0.3, 0.45], [0, 0.45]], 10); leaf.tint('#4f8532').lathe(a, 0.42, b, [[0.05, 0], [0.24, 0.16], [0.18, 0.42], [0.01, 0.55]], 8); }
  });
  stand([-267.6, 53], () => {
    const w = new Side(M([-267.6, 47]), M([-267.6, 58.8])), put = (s0: number, y0: number, s1: number, y1: number) => hard.tint('#a9a49a').quad(w.p(s0, y0, 0.03), w.p(s1, y0, 0.03), w.p(s1, y1, 0.03), w.p(s0, y1, 0.03));
    for (const y of [4.1, 7.3, 10.5, 13.7]) put(0, y, w.l, y + 0.35); for (const s of [0, 5.7, 11.4]) put(s, 0, s + 0.4, 17);
  });
  stand([-314.5, 63.3], () => { const [x0, z] = M([-319.6, 63.3]); for (const [a, b] of [[0, 3.2], [4.6, 10.2]]) leaf.tint('#1f7a48').quad([x0 + a, 0.55, z + 0.06], [x0 + b, 0.55, z + 0.06], [x0 + b, 1.7, z + 0.06], [x0 + a, 1.7, z + 0.06]); });
  for (let x = -308; x < -272; x += 3.4) if (Math.abs(x + 281.6) > 2.2) stand([x, 76.4], (X, Z) => iron.tint('#8a9094').pipe([X, 0, Z], [X + 0.05, 0.85, Z - 0.22], 0.06, 0.05, 6));
  stand([-285, 66], () => { for (let x = -302.6; x < -266; x += 3.7) { const [X, Z] = M([x, 64.1]); hard.tint('#d9d8d2').quad([X, 0.025, Z], [X - 2, 0.025, Z + 1.5], [X - 1.84, 0.025, Z + 1.5], [X + 0.16, 0.025, Z]); } });
  /* ---- ул. Гочо at the crossroads: the window of Авто Упи in its blind wall, awnings, the carport, poles ---- */
  stand([-263, 206.5], () => {
    const w = new Side(M([-269.4, 206.28]), M([-258.15, 206.12])), put = (c: string, s0: number, y0: number, s1: number, y1: number, o: number) => hard.tint(c).quad(w.p(s0, y0, o), w.p(s1, y0, o), w.p(s1, y1, o), w.p(s0, y1, o));
    put('#a39b8c', 0, 0, w.l, 1.35, 0.03); put('#e6e4de', 7.1, 0.85, 10.6, 3.95, 0.05); for (const [a, b] of [[7.2, 8.15], [8.3, 9.35], [9.5, 10.5]]) put('#3c484e', a, 0.95, b, 3.25, 0.07); put('#c8502a', 7.25, 1.3, 8.1, 2.9, 0.08);
  });
  stand([-279.8, 203], () => { const [X0, Z0] = M([-281.4, 200]), [X1, Z1] = M([-278, 206]); leaf.tint('#ece7dc').quad([X0, 2.5, Z1], [X0, 2.5, Z0], [X1, 3, Z0], [X1, 3, Z1]); iron.tint('#8a8d90'); for (const z of [Z0, Z1]) iron.pipe([X0, 0, z], [X0, 2.5, z], 0.03, 0.03, 5); leaf.tint('#2f8a3c').quad([X0, 0.1, Z1], [X0 + 2.2, 0.1, Z1], [X0 + 2.2, 1.5, Z1], [X0, 1.5, Z1]); });
  stand([-294, 222.5], () => { const w = new Side(M([-289.1, 223.4]), M([-299.1, 223.3])); leaf.tint('#8a3a30').quad(w.p(0, 3, 1.1), w.p(w.l, 3, 1.1), w.p(w.l, 3.4, 0.03), w.p(0, 3.4, 0.03)); hard.tint('#5a2620').quad(w.p(0, 2.9, 1.1), w.p(w.l, 2.9, 1.1), w.p(w.l, 3, 1.1), w.p(0, 3, 1.1));
    for (const [s, c] of [[2.2, '#c8402c'], [2.9, '#2f6fb8'], [3.6, '#e8e6e0'], [4.3, '#3a8a6a']] as const) { const p = w.p(s, 0, 0.7); hard.tint(c).box(p[0] - 0.25, 0, p[2] - 0.22, p[0] + 0.25, 0.55, p[2] + 0.22); } });
  stand([-224, 222], () => {
    const [X0, Z0] = M([-228.2, 219.6]), [X1, Z1] = M([-217, 222.7]), [Xm, Z2] = M([-223.8, 233]); leaf.tint('#b9bcbd').quad([X0, 2.75, Z0], [X1, 2.75, Z0], [X1, 3.15, Z1], [X0, 3.15, Z1]); leaf.quad([X0, 3.15, Z1], [Xm, 3.15, Z1], [Xm, 3.15, Z2], [X0, 3.15, Z2]);
    iron.tint('#6a6e70'); for (const x of [X0 + 0.2, X0 + 5.8]) iron.pipe([x, 0, Z0 + 0.2], [x, 2.75, Z0 + 0.2], 0.04, 0.04, 5);
  });
  stand([-211.3, 221], () => { const [X0, Z0] = M([-212.6, 219.7]), [X1, Z1] = M([-210, 222.5]), at = (k: number): [number, number] => [X0 + ((X1 - X0) * k) / 5, 2.45 + Math.sin((k / 5) * Math.PI) * 0.5]; for (let k = 0; k < 5; k++) { const [a, p] = at(k), [b, q] = at(k + 1); leaf.tint(k % 2 ? '#2f9a80' : '#2a8a72').quad([a, p, Z0], [b, q, Z0], [b, q, Z1], [a, p, Z1]); } iron.tint('#3a3d40'); for (const x of [X0, X1]) iron.pipe([x, 0, Z0], [x, 2.45, Z0], 0.03, 0.03, 5); });
  // Opposite the school: red iron round the garden, the empty billboard at the river
  stand([-184, 217.5], () => {
    const red = '#8a3a30', put = (a: Pt, b: Pt, y0: number) => pairs(walk([a, b], 1.4), (p, q) => { iron.tint(red).pipe([p[0], y0, p[1]], [p[0], 1.35, p[1]], 0.035, 0.035, 4); for (const h of [y0 + 0.15, 1.3]) iron.beam(p[0], p[1], q[0], q[1], 0.04, h - 0.02, h + 0.02); iron.pipe([p[0], y0 + 0.15, p[1]], [q[0], 1.3, q[1]], 0.012, 0.012, 3); iron.pipe([p[0], 1.3, p[1]], [q[0], y0 + 0.15, q[1]], 0.012, 0.012, 3); });
    put([-190.7, 217.9], [-177.6, 217.1], 0.55); for (const [a, b] of [[[-194.2, 218], [-190.8, 217.9]], [[-177.4, 217.05], [-171, 215.9]]] as [Pt, Pt][]) { put(a, b, 0.6); const [p, q] = [M(a), M(b)]; hard.tint(red).beam(p[0], p[1], q[0], q[1], 0.05, 0.08, 0.7); }
  });
  stand([-136, 207], () => { const [a, b] = [M([-135, 204.8]), M([-137.2, 209.6])]; iron.tint('#2a3f86'); for (const p of [a, b]) iron.box(p[0] - 0.12, 0, p[1] - 0.12, p[0] + 0.12, 6.1, p[1] + 0.12); hard.tint('#a3a7aa').beam(a[0], a[1], b[0], b[1], 0.12, 2.7, 5.9); });
  for (const [x, y, c] of [[-194.9, 217.8, '#a9a69c'], [-170.8, 215.3, '#6a4632'], [-153.5, 211.6, '#a9a69c'], [-255.6, 218.6, '#a9a69c'], [-285.4, 218.6, '#a9a69c'], [-242.2, 208.7, '#6a4632']] as const) stand([x, y], (X, Z) => hard.tint(c).pipe([X, -0.3, Z], [X, 8.6, Z], 0.17, 0.11, 8, true));
  /* ---- ул. Димитар Влахов south of its roundabout ---- */
  for (const [x, y, c] of SOUTH_POLES) stand([x, y], (X, Z) => hard.tint(c).pipe([X, -0.3, Z], [X, 8.8, Z], 0.16, 0.1, 8, true));
  /** A cage of iron from a to b along the street. */
  const cage = (x: number, y0: number, y1: number, high: number, c: string) => { const [X, Z0] = M([x, y0]), Z1 = Z0 + y1 - y0, n = Math.max(1, Math.round((y1 - y0) / 0.55)), m = Math.round(high / 0.55); iron.tint(c); for (let k = 0; k <= n; k++) { const z = Z0 + ((Z1 - Z0) * k) / n, t = k % 2 ? 0.01 : 0.03; iron.box(X - t, 0, z - t, X + t, high, z + t); } for (let k = 1; k <= m; k++) { const h = (high * k) / m, t = k % 4 ? 0.01 : 0.03; iron.box(X - t, h - t, Z0, X + t, h + t, Z1); } };
  stand([-328, 100], () => {
    const g = GRILL_ROOF, [X0, Z0] = M([g.x0, g.y0]), [X1, Z1] = M([g.x1, g.y1]), r = dice(101), at = (y: number) => Z0 + y - g.y0; leaf.tint('#6a5a50').quad([X0, 3.5, Z0], [X1, 3.8, Z0], [X1, 3.8, Z1], [X0, 3.5, Z1]); iron.tint('#3f454b').beam(X0, Z0, X0, Z1, 0.1, 3.3, 3.5);
    for (const y of [92.2, 95.6, 107.2]) iron.box(X0 + 0.1, 0, at(y) - 0.07, X0 + 0.24, 3.3, at(y) + 0.07); iron.box(X1 - 0.5, 3.7, at(94.5), X1 - 0.1, 10, at(94.9)); // the smoke of the grill goes up here
    cage(-329.4, g.cage[0], g.cage[1], 3.3, '#c9c8c2'); for (const y of g.cage) { iron.tint('#c9c8c2'); for (const h of [1.1, 2.2, 3.3]) iron.beam(X0 + 0.4, at(y), X1, at(y), 0.03, h - 0.02, h + 0.02); }
    for (const [y, c, h] of [[98.9, '#d8b83a', 0.8], [99.7, '#c8402c', 0.45], [100.4, '#4a6a8a', 0.4], [102.4, '#d83a34', 0.95]] as const) hard.tint(c).box(X0 + 0.02, 0, at(y) - 0.25, X0 + 0.34, h, at(y) + 0.25);
    for (const y of [93.8, 96.4]) { hard.tint('#9a7448').box(X0 + 1, 0.72, at(y) - 0.4, X0 + 2.4, 0.77, at(y) + 0.4); iron.tint('#2c2e31').pipe([X0 + 1.7, 0, at(y)], [X0 + 1.7, 0.72, at(y)], 0.04, 0.04, 5); for (const x of [0.55, 2.65]) hard.tint('#a9adb0').box(X0 + x, 0.42, at(y) - 0.22, X0 + x + 0.35, 0.47, at(y) + 0.22); }
    const top: Pt[] = [[94.6, 7.4], [96.3, 8], [97.5, 7.6], [99.9, 8.1], [101.6, 7.4]]; leaf.tint('#8f979b'); pairs(top, (a, b) => leaf.quad([X1 - 1.3, a[1] - 0.15, at(a[0])], [X1 - 1.3, b[1] - 0.15, at(b[0])], [X1, b[1], at(b[0])], [X1, a[1], at(a[0])]));
    for (let k = 0; k < 46; k++) tuft(r, X1 - 1.15, 5.15 + r() * 0.3, at(94.7 + r() * 6.2), ['#4f8532', '#c8384a', '#e0708a', '#5f9a3c', '#d86a3a'], 0.12);
    for (let k = 0; k < 70; k++) tuft(r, X0 + 0.5 + (r() - 0.5) * 1.3, 0.3 + r() * 1.7, at(109.4) + (r() - 0.5) * 1.9, ['#4f7d36', '#5f8f42', '#f0ece4', '#44702e'], 0.17); // an oleander
  });
  stand([-346, 103], () => {
    const g = AGRO_ROOF, [X0, Z0] = M([g.x0, g.y0]), [X1, Z1] = M([g.x1, g.y1]), at = (y: number) => Z0 + y - g.y0; leaf.tint('#7a4a42').quad([X0, 3.75, Z0], [X1, 3.4, Z0], [X1, 3.4, Z1], [X0, 3.75, Z1]); iron.tint('#54585b').beam(X1, Z0, X1, Z1, 0.07, 3.28, 3.4);
    for (const y of [g.y0 + 0.1, g.y1 - 0.1]) iron.pipe([X1 - 0.1, 0, at(y)], [X1 - 0.1, 3.3, at(y)], 0.05, 0.05, 6);
    for (const [a, b] of g.cages) { cage(-344.5, a, b, 2.7, '#6a6f73'); for (const [x, h, c] of [[0.7, 0.5, '#b08a58'], [1.5, 0.95, '#e4e6e4'], [2.3, 1.2, '#dfe6dc']] as const) hard.tint(c).box(X1 - x - 0.6, 0, at(a) + 0.15, X1 - x + 0.1, h, at(b) - 0.1); }
    // The gable with its balcony in the roof
    const [F] = M([-348.3, 103]), a = at(104.2), b = at(108.9), m = (a + b) / 2; hard.tint('#4a3f3c').box(F - 2.6, 7.4, a + 0.3, F - 0.9, 8.6, b - 0.3); hard.tri([F - 0.9, 8.6, b - 0.3], [F - 0.9, 8.6, a + 0.3], [F - 0.9, 9.7, m]); leaf.tint('#4f3d36').quad([F - 0.1, 8.45, a], [F - 0.1, 9.8, m], [F - 4, 9.8, m], [F - 4, 8.45, a]); leaf.quad([F - 0.1, 8.45, b], [F - 0.1, 9.8, m], [F - 4, 9.8, m], [F - 4, 8.45, b]);
    hard.tint('#e4e0d8').box(F - 0.2, 7.55, a + 0.4, F + 0.05, 8.35, b - 0.4);
  });
  stand([-346.4, 116], () => {
    const t = TAVERN, [X0, Z0] = M([t.x0, t.y0]), [X1, Z1] = M([t.x1, t.y1]), m = (Z0 + Z1) / 2, at = (y: number) => Z0 + y - t.y0; leaf.tint('#7d2f30'); for (const z of [Z0, Z1]) leaf.quad([X0, 2.6, z], [X1 + 0.3, 2.6, z], [X1 + 0.3, 3.7, m], [X0, 3.7, m]); hard.tint('#6a2426'); for (const z of [Z0, Z1]) hard.quad([X1 + 0.32, 2.42, z], [X1 + 0.32, 2.66, z], [X1 + 0.32, 3.76, m], [X1 + 0.32, 3.5, m]), hard.quad([X1 + 0.32, 3.5, m], [X1 + 0.32, 3.76, m], [X1 + 0.32, 2.66, z], [X1 + 0.32, 2.42, z]);
    for (const [a, b] of [[t.y0, t.gate[0]], [t.gate[1], t.y1]]) { iron.tint('#33353a').box(X1 - 0.05, 0, at(a) - 0.05, X1 + 0.05, 2.5, at(a) + 0.05); iron.box(X1 - 0.05, 0, at(b) - 0.05, X1 + 0.05, 2.5, at(b) + 0.05); hard.tint('#3a3230').box(X1 - 0.1, 0.95, at(a), X1 - 0.05, 1.65, at(b)); hard.tint('#8f8b84').box(X1 - 0.1, 0, at(a), X1 + 0.06, 0.2, at(b)); for (let z = at(a) + 0.15; z < at(b); z += 0.22) iron.tint('#a9abad').box(X1 - 0.012, 0.2, z - 0.012, X1 + 0.012, 1.05, z + 0.012); iron.beam(X1, at(a), X1, at(b), 0.04, 1.02, 1.07); }
    for (const y of [115.4, 117.8]) { hard.tint('#7a5438').box(X0 + 1.3, 0.7, at(y) - 0.4, X0 + 2.5, 0.76, at(y) + 0.4); iron.tint('#2c2e31').pipe([X0 + 1.9, 0, at(y)], [X0 + 1.9, 0.7, at(y)], 0.05, 0.05, 5); }
  });
  stand([-347, 123], () => { const [X0, Z0] = M([-349.8, 120.7]), [X1, Z1] = M([-344.8, 126]), n = 6, at = (k: number): [number, number] => [Z0 + ((Z1 - Z0) * k) / n, 2.6 + Math.sin((k / n) * Math.PI) * 0.6]; for (let k = 0; k < n; k++) { const [a, p] = at(k), [b, q] = at(k + 1); leaf.tint(k % 2 ? '#2f8f62' : '#287f56').quad([X0, p, a], [X1, p, a], [X1, q, b], [X0, q, b]); } iron.tint('#2f4a3c'); for (const z of [Z0, Z1]) iron.pipe([X1, 0, z], [X1, 2.6, z], 0.04, 0.04, 5); });
  stand([-345, 134], () => {
    const b = BUS_WEST, [X0, Z0] = M([b.x0, b.y0]), [X1, Z1] = M([b.x1, b.y1]); hard.tint('#1f3a86').box(X0 - 0.05, 0.1, Z0, X0, 2.4, Z1); for (const z of [Z0, Z1]) hard.box(X0, 0.1, z - 0.03, X0 + 0.7, 2.4, z + 0.03); hard.tint('#26438f').box(X0 - 0.1, 2.4, Z0 - 0.15, X1 + 0.2, 2.55, Z1 + 0.15); iron.tint('#26438f'); for (const z of [Z0 + 0.06, Z1 - 0.06]) iron.pipe([X1, 0, z], [X1, 2.4, z], 0.04, 0.04, 5);
    hard.tint('#dfe3e8').box(X0 + 0.01, 1.2, Z0 + 0.3, X0 + 0.03, 2.1, Z0 + 1.9); hard.tint('#7a5a3c').box(X0 + 0.2, 0.42, Z0 + 0.3, X0 + 0.6, 0.48, Z1 - 0.3); const [vx, vz] = M([-345, 129.6]); hard.tint('#26304a').box(vx - 0.4, 0, vz - 0.45, vx + 0.4, 1.9, vz + 0.45); hard.tint('#8fa6bd').box(vx + 0.4, 0.8, vz - 0.35, vx + 0.42, 1.7, vz + 0.1);
    const [sx, sz] = M([-343.6, 137]); iron.tint('#9aa0a3').pipe([sx, 0, sz], [sx, 2.7, sz], 0.035, 0.035, 6); hard.tint('#1f57b4').box(sx - 0.03, 2, sz - 0.3, sx + 0.03, 2.7, sz + 0.3); hard.tint('#f4f5f6').box(sx + 0.03, 2.2, sz - 0.17, sx + 0.04, 2.5, sz + 0.17);
  });
  stand([-349.2, 153], () => {
    const r = dice(103), [X, Z0] = M([-349.2, 143.9]); hard.tint('#4a7434').box(X - 0.45, 0, Z0, X + 0.45, 1.2, Z0 + 5.5); for (let k = 0; k < 90; k++) tuft(r, X + (r() - 0.5) * 1.05, 0.15 + r() * 1.2, Z0 + r() * 5.5, ['#4f8532', '#5f9a3c', '#44702e'], 0.16);
    const A = Z0 + 7.1, B = Z0 + 19.1; hard.tint('#e0ddd4').box(X - 0.1, 0, A, X + 0.1, 0.3, B); hard.box(X - 0.1, 0.95, A, X + 0.1, 1.08, B); for (let z = A + 0.15; z < B; z += 0.34) hard.pipe([X, 0.3, z], [X, 0.95, z], 0.07, 0.07, 5);
  });
  /* ---- the small roundabout at ул. Гочо ---- */
  for (let k = 0; k < 22; k++) { // the kerb lies on a slope: every stone on its own height
    const [X, Y, r] = LITTLE_RING, a = ((k + 0.5) / 22) * Math.PI * 2; stand([X + Math.cos(a) * r, Y + Math.sin(a) * r], () => {
      const [x, z] = M([X, Y]), at = (i: number, q: number, y: number): V3 => [x + Math.cos((i / 22) * Math.PI * 2) * q, y, z + Math.sin((i / 22) * Math.PI * 2) * q]; hard.tint(k % 2 ? '#3a3b3d' : '#d9b64a');
      hard.quad(at(k + 1, r, -0.15), at(k, r, -0.15), at(k, r - 0.1, 0.22), at(k + 1, r - 0.1, 0.22)); hard.quad(at(k + 1, r - 0.1, 0.22), at(k, r - 0.1, 0.22), at(k, r - 0.45, 0.22), at(k + 1, r - 0.45, 0.22)); hard.quad(at(k + 1, r - 0.45, 0.22), at(k, r - 0.45, 0.22), at(k, r - 0.5, -0.15), at(k + 1, r - 0.5, -0.15));
    });
  }
  stand([LITTLE_RING[0], LITTLE_RING[1]], () => {
    const [x, z] = M([LITTLE_RING[0], LITTLE_RING[1]]);
    iron.tint('#a9aeb2').pipe([x, 0, z], [x, 10.4, z], 0.11, 0.07, 8); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), b = ((k + 1) / 5) * Math.PI * 2; iron.tint('#a9aeb2').pipe([x, 9, z], [x + c * 1.7, 10.1, z + s * 1.7], 0.035, 0.035, 5); iron.pipe([x + c * 1.2, 9.8, z + s * 1.2], [x + Math.cos(b) * 1.2, 9.8, z + Math.sin(b) * 1.2], 0.025, 0.025, 4); hard.tint('#d8c48a').box(x + c * 1.9 - 0.2, 10.05, z + s * 1.9 - 0.2, x + c * 1.9 + 0.2, 10.17, z + s * 1.9 + 0.2); }
    hard.tint('#f2f0ea').box(x - 0.8, 1, z - 0.16, x + 0.8, 1.35, z - 0.13); hard.tint('#c8322c'); for (let k = 0; k < 3; k++) hard.box(x - 0.7 + k * 0.5, 1.06, z - 0.18, x - 0.42 + k * 0.5, 1.29, z - 0.16);
  });
  stand([-326, 171], () => {
    const t = TIN_YARD, [X0, Z0] = M([t.x0, t.y0]), [X1, Z1] = M([t.x1, t.y1]), m = (Z0 + Z1) / 2; leaf.tint('#8f9193'); for (const z of [Z0 - 0.3, Z1 + 0.3]) leaf.quad([X0 - 0.3, 3.1, z], [X1, 3.1, z], [X1, 4, m], [X0 - 0.3, 4, m]); iron.tint('#5a4636'); for (const z of [Z0 + 0.2, Z1 - 0.2]) for (const x of [X0 + 0.2, (X0 + X1) / 2]) iron.box(x - 0.06, 0, z - 0.06, x + 0.06, 3.1, z + 0.06); iron.beam(X0, Z0, X0, Z1, 0.07, 2.95, 3.1);
    for (const [x, z, w, h, c] of [[2, 1.2, 1.4, 1.2, '#6a5644'], [5, 1, 2, 1.7, '#7a6a58'], [3.4, 4.4, 1.6, 0.9, '#8a5a3c'], [7.4, 3, 2, 1.4, '#5f6a70'], [0.9, 3.9, 0.7, 1.1, '#2f6a4a']] as const) hard.tint(c).box(X0 + x, 0, Z0 + z - 0.45, X0 + x + w, h, Z0 + z + 0.45);
    const [a, b] = GREEN_FENCE.map(M); hard.tint('#3f8a46').beam(a[0], a[1], b[0], b[1], 0.06, 0.1, 1); iron.tint('#2f6a3a'); for (let z = a[1]; z <= b[1]; z += 0.3) iron.box(a[0] - 0.012, 1, z - 0.012, a[0] + 0.012, 1.75, z + 0.012); iron.beam(a[0], a[1], b[0], b[1], 0.04, 1.6, 1.65);
    const mid = a[1] + 2.9; iron.tint('#7a5a44'); for (let k = 0; k < 8; k++) { const p = (k / 8) * Math.PI, q = ((k + 1) / 8) * Math.PI; iron.pipe([a[0] - 0.05, Math.sin(p) * 2.6, mid - Math.cos(p) * 2.4], [a[0] - 0.05, Math.sin(q) * 2.6, mid - Math.cos(q) * 2.4], 0.07, 0.07, 5); }
  });
  stand([-329, 188], () => {
    const [x, z] = M([-330, 181]), r = dice(107); for (let k = 0; k < 9; k++) { const h = 0.3 + r() * 0.5; hard.tint(['#b08a58', '#d8702a', '#3a8a8f', '#e6e4de', '#26282c'][k % 5]).box(x - 0.9 + r() * 0.3, 0, z + 2.2 + k * 0.42, x - 0.3, h, z + 2.5 + k * 0.42); }
    for (const [s, c] of [[5.1, '#b98a4a'], [5.7, '#c9ccd0'], [6.2, '#c9ccd0']] as const) { iron.tint(c); for (const o of [0, 0.38]) iron.pipe([x - 0.75, 0, z + s + o], [x - 0.08, 2.9, z + s + o], 0.025, 0.025, 4); for (let k = 1; k < 8; k++) iron.pipe([x - 0.75 + k * 0.083, k * 0.36, z + s], [x - 0.75 + k * 0.083, k * 0.36, z + s + 0.38], 0.018, 0.018, 4); }
    const [X, Z0] = M([-326, 187.7]), Z1 = Z0 + 6.7; leaf.tint('#b0543e').quad([X - 1.9, 3.85, Z1], [X - 1.9, 3.85, Z0], [X, 4.35, Z0], [X, 4.35, Z1]); hard.tint('#a9a294').box(X - 1.95, 3.72, Z0, X - 1.85, 3.88, Z1); for (const [s, c] of [[0.6, '#d8702a'], [1.5, '#c8402c'], [5.6, '#2f6fb8'], [6.1, '#d8b83a']] as const) hard.tint(c).box(X - 1.2, 0, Z0 + s - 0.25, X - 0.5, 0.75, Z0 + s + 0.25);
  });
  for (const h of HEDGES) stand([(h[0][0] + h[1][0]) / 2, h[0][1]], () => { const r = dice(109), [a, b] = h.map(M), l = b[0] - a[0]; hard.tint('#a39b8c').box(a[0], 0, a[1] - 0.25, b[0], 0.45, a[1] + 0.35); hard.tint('#3f6a30').box(a[0], 0.45, a[1] - 0.35, b[0], 2, a[1] + 0.3); for (let k = 0; k < l * 16; k++) tuft(r, a[0] + r() * l, 0.55 + r() * 1.6, a[1] - 0.05 + (r() - 0.5) * 0.8, ['#4a7a34', '#578a3c', '#3c6428'], 0.17); });
  stand([-354.6, 180], () => { const [a, b] = CLOTH.map(M), n = 6; for (let k = 0; k < n; k++) { const s = (q: number) => a[1] + ((b[1] - a[1]) * q) / n, h = (q: number) => 1.75 - (q % 2) * 0.16; leaf.tint(k % 2 ? '#1f4a34' : '#234f38').quad([a[0], 0.05, s(k)], [a[0], 0.05, s(k + 1)], [a[0], h(k + 1), s(k + 1)], [a[0], h(k), s(k)]); } iron.tint('#6a6e70'); for (let k = 0; k <= n; k += 2) iron.pipe([a[0], 0, a[1] + ((b[1] - a[1]) * k) / n], [a[0], 1.8, a[1] + ((b[1] - a[1]) * k) / n], 0.03, 0.03, 5); });
  stand(SKIP, (x, z) => { hard.tint('#8f9498').box(x - 0.55, 0.3, z - 0.75, x + 0.55, 1.15, z + 0.75); hard.tint('#7d8286').box(x - 0.45, 1.15, z - 0.75, x + 0.45, 1.35, z + 0.75); iron.tint('#3a3b3d'); for (const a of [-0.4, 0.4]) for (const b of [-0.6, 0.6]) iron.box(x + a - 0.06, 0, z + b - 0.06, x + a + 0.06, 0.3, z + b + 0.06); });
  stand([-329.5, 205], () => { const r = dice(113), [x, z] = M([-330.2, 205]); for (let k = 0; k < 26; k++) { const a = r() * 2.2, y = r() * (0.75 - Math.abs(a - 1.1) * 0.4), d = (r() - 0.5) * 0.9; hard.tint(['#c29a62', '#a87c48', '#8a6238', '#b58a54'][k % 4]).box(x + a - 0.4, y, z + d - 0.12, x + a + 0.1, y + 0.2, z + d + 0.12); } });
  // The cans painted on the wall of the market
  stand([-358.8, 198], () => { const w = new Side(M([-359.3, 202.1]), M([-358.3, 194])), put = (c: string, s0: number, y0: number, s1: number, y1: number, o: number) => hard.tint(c).quad(w.p(s0, y0, o), w.p(s1, y0, o), w.p(s1, y1, o), w.p(s0, y1, o)); for (const [s, y] of [[0.5, 0.35], [2.2, 0.8], [4, 0.4]] as const) { put('#2a56b0', s, y, s + 0.85, y + 1.7, 0.04); put('#e8eaee', s, y + 0.72, s + 0.85, y + 1.05, 0.05); put('#c8322c', s, y + 1.05, s + 0.85, y + 1.28, 0.05); put('#b9bec4', s + 0.06, y + 1.7, s + 0.79, y + 1.8, 0.04); } hard.tint('#d9d8d2'); w.box(hard, 0.1, 2.2, 1.1, 2.9, 0.05, 0.4); });
  /* ---- south of it: the new building by the railway, the court ---- */
  stand([-303, 279], () => {
    const west = new Side(M([-304.5, 273.2]), M([-301.5, 285.3])), south = new Side(M([-297.1, 284.2]), M([-267.8, 276.4])), back = new Side(M([-300.1, 272]), M([-304.5, 273.2])), bay = south.l / 9;
    const snake = (w: Side, a: number, b: number, flip: number) => { for (let k = 0; k < 5; k++) { const y = 3.8 + k * 2.9; w.box(hard.tint('#1f86a8'), a - 0.2, y - 0.16, b + 0.2, y + 0.2, 0, 0.6); const s = (k + flip) % 2 ? a - 0.2 : b - 0.1; w.box(hard.tint('#1b7899'), s, y + 0.2, s + 0.3, y + 2.74, 0, 0.6, 'fs'); } };
    snake(west, 2.7, 6.1, 0); snake(south, bay * 2, bay * 3, 1); snake(south, bay * 7, bay * 8, 0);
    back.rect(hard.tint('#a84f34'), 0, 3.8, back.l, 15.3, 0.04);
    for (const [x, y, w, h, c] of [[-309.6, 287.6, 1.2, 0.9, '#b5573a'], [-307.8, 289.6, 1.1, 0.7, '#b5573a'], [-305.4, 290.4, 1.3, 1, '#d9d4c8'], [-311, 284.6, 1, 0.5, '#d9dcdc'], [-300.6, 290.4, 2.6, 0.4, '#8f9498'], [-295.4, 289.2, 2.8, 0.35, '#7d8286']] as const) { const [X, Z] = M([x, y]); hard.tint(c).box(X - w / 2, 0, Z - 0.45, X + w / 2, h, Z + 0.45); }
  });
  stand(BELL, (x, z) => { hard.tint('#3f9a3a').lathe(x, 0, z, [[0.7, 0], [0.78, 0.3], [0.72, 1.1], [0.45, 1.6], [0, 1.75]], 10); });
  for (const [x0, y0, turn] of HOOPS) stand([x0, y0], (x, z) => { const dx = Math.sin(turn), dz = -Math.cos(turn), nx = -dz, nz = dx; iron.tint('#8f9498').pipe([x, 0, z], [x, 2.9, z], 0.06, 0.06, 6); iron.pipe([x, 2.9, z], [x + dx * 0.9, 3.2, z + dz * 0.9], 0.05, 0.05, 5); const X = x + dx * 0.95, Z = z + dz * 0.95; hard.tint('#e9e9e6').beam(X - nx * 0.9, Z - nz * 0.9, X + nx * 0.9, Z + nz * 0.9, 0.05, 2.9, 3.95); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283, b = ((k + 1) / 8) * 6.283; iron.tint('#d8602a').pipe([X + dx * 0.33 + Math.cos(a) * 0.23, 3.05, Z + dz * 0.33 + Math.sin(a) * 0.23], [X + dx * 0.33 + Math.cos(b) * 0.23, 3.05, Z + dz * 0.33 + Math.sin(b) * 0.23], 0.015, 0.015, 4); } });
  for (const [x0, y0] of [[-327.9, 300.5]] as Pt[]) for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.283, b = ((k + 1) / 20) * 6.283; stand([x0 + Math.cos(a) * 1.4, y0 + Math.sin(a) * 1.4], () => { const [x, z] = M([x0, y0]), q = (t: number, r: number): V3 => [x + Math.cos(t) * r, 0.05, z + Math.sin(t) * r]; hard.tint('#b9a4c4').quad(q(b, 1.3), q(a, 1.3), q(a, 2.1), q(b, 2.1)); hard.tint('#d88a5a').tri(q(b, 1.25), q(a, 1.25), [x, 0.05, z]); }); }
  { const p = walk(CHAIN, 2); for (const q of p) stand(q, (x, z) => { iron.tint('#d9d8d4').pipe([x, 0, z], [x, 0.95, z], 0.06, 0.06, 6); }); for (let i = 1; i < p.length; i++) stand([(p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2], () => { const [a, b] = [M(p[i - 1]), M(p[i])], at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, 0.85 - Math.sin(t * Math.PI) * 0.28, a[1] + (b[1] - a[1]) * t]; iron.tint('#8a5a44'); for (let k = 0; k < 5; k++) iron.pipe(at(k / 5), at((k + 1) / 5), 0.018, 0.018, 4); }); }
  /* ---- the small square on ул. Димитар Влахов ---- */
  stand([-405, 277], () => {
    const [a, b, c, d] = METAL_YARD.map(M), up = (p: Pt, y: number): V3 => [p[0], y, p[1]]; for (const [k, y] of [[0, 0], [1, -0.07]] as const) { leaf.tint(k ? '#8a7f74' : '#aeb9c2').quad(up(d, 2.75 + y), up(c, 2.75 + y), up(b, 3.3 + y), up(a, 3.3 + y)); }
    iron.tint('#5f4636'); for (const [p, q, n] of [[a, d, 4], [d, c, 2], [c, b, 5]] as const) for (let k = 0; k <= n; k++) { const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n, t = Math.min(1, Math.max(0, (z - a[1]) / (d[1] - a[1]))); iron.box(x - 0.05, 0, z - 0.05, x + 0.05, 3.25 - t * 0.5, z + 0.05); }
    for (const [x, y, w, h, t] of [[-407.6, 271, 1.4, 1.5, '#8f9498'], [-405.4, 272.4, 1.6, 1.2, '#7a8084'], [-403, 273.6, 1.2, 1.6, '#8f9498'], [-407.8, 275, 1.2, 1, '#3f7a4a'], [-407.6, 278.4, 1.6, 1.3, '#9aa0a4'], [-404.6, 278.6, 1.5, 1, '#6a5a48'], [-402.4, 276.6, 1.2, 1.3, '#2f5f9a']] as const) { const [X, Z] = M([x, y]); for (let k = 0; k < 3; k++) hard.tint(t).lathe(X - w / 2 + k * 0.5, 0, Z + (k % 2) * 0.4, [[0.24, 0], [0.24, h], [0, h]], 8); }
    for (let k = 0; k < 3; k++) { const [X, Z] = M([-408.4 + k * 0.9, 283.4 + k * 0.8]); hard.tint(['#2f8a44', '#38984e', '#2a7a3c'][k]).lathe(X, 0, Z, [[0.3, 0], [0.34, 1.1], [0, 1.15]], 8); }
  });
  stand([-419.6, 277], () => { const [a, b] = VET_HEDGE.map(M), r = dice(127); hard.tint('#2f6f2a').beam(a[0], a[1], b[0], b[1], 0.1, 0.05, 1); for (let k = 0; k < 150; k++) tuft(r, a[0] + (r() - 0.5) * 0.2, 0.1 + r() * 0.85, a[1] + (b[1] - a[1]) * r(), ['#3a8a30', '#46983a', '#2f7428'], 0.1); });
  stand(PONIKVA_BOARD, () => { const [x, z] = M(PONIKVA_BOARD), w = new Side([x - 1, z + 0.5], [x + 0.8, z - 0.6]), put = (c: string, s0: number, y0: number, s1: number, y1: number) => w.box(hard.tint(c), s0, y0, s1, y1, 0.03, 0.05, 'f'); iron.tint('#8f9498'); for (const s of [0.1, w.l - 0.1]) iron.pipe(w.p(s, 0, 0), w.p(s, 2.6, 0), 0.04, 0.04, 5); w.box(hard.tint('#2456a0'), 0, 0.6, w.l, 2.7, -0.03, 0.03); put('#f2f4f8', 0.3, 2.38, w.l - 0.5, 2.46); hard.tint('#f2f4f8').tri(w.p(0.1, 2.42, 0.05), w.p(0.36, 2.3, 0.05), w.p(0.36, 2.54, 0.05)); for (let k = 0; k < 6; k++) put('#f2f4f8', 0.65, 2.06 - k * 0.22, w.l - 0.2 - (k % 3) * 0.2, 2.16 - k * 0.22); for (let k = 0; k < 3; k++) put('#e4eaf4', 0.14, 0.8 + k * 0.46, 0.5, 1.14 + k * 0.46); });
  // Flowers hang from the balconies; the posters with bottles at the discount shop
  for (const [p, q, hs, cs] of [[[-423.3, 282.7], [-424.7, 292.7], [4.2, 7.1], ['#c8323a', '#d84a4a', '#3f7a34']], [[-425.7, 296.9], [-426.1, 299.3], [4.1], ['#b8328a', '#cc4a9c', '#a82a7a', '#4a7a34']]] as [Pt, Pt, number[], string[]][]) stand([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], () => { const w = new Side(M(q), M(p)), r = dice(131); for (const h of hs) for (let k = 0; k < w.l * 14; k++) { const v = w.p(r() * w.l, h + (r() - 0.5) * 0.45, 1.05 + r() * 0.2); tuft(r, v[0], v[1], v[2], cs, 0.11); } });
  stand([-424, 287.6], () => { const w = new Side(M([-424.7, 292.7]), M([-423.3, 282.7])), put = (c: string, s0: number, y0: number, s1: number, y1: number, o: number) => w.box(hard.tint(c), s0, y0, s1, y1, o - 0.02, o, 'f'); put('#e8b82a', 3.3, 1, 5.9, 2.6, 0.12); for (let k = 0; k < 2; k++) { put('#d8402a', 3.7 + k * 1.1, 1.3, 4.4 + k * 1.1, 2.3, 0.14); } put('#e9f0e4', 6.6, 0.9, 9.4, 2.6, 0.12); for (let k = 0; k < 5; k++) { put('#4f9a3a', 7.5 + k * 0.36, 1.1, 7.74 + k * 0.36, 2.1, 0.14); put('#3f8a2e', 7.57 + k * 0.36, 2.1, 7.67 + k * 0.36, 2.35, 0.14); } });
  /* ---- ул. Плачковица and ул. 9ти Мај ---- */
  for (const [x0, y0, h] of THUJAS) stand([x0, y0], (x, z) => { hard.tint(h > 4 ? '#2f5f2c' : '#3a7032').lathe(x, 0, z, [[0.3, 0], [0.52, h * 0.12], [0.55, h * 0.4], [0.36, h * 0.75], [0, h]], 7); const r = dice(Math.round(x0 * 10)); for (let k = 0; k < h * 9; k++) { const t = r(), q = 0.54 * Math.min(1, (1 - t) * 1.9), a = r() * 6.283; tuft(r, x + Math.cos(a) * q, 0.1 + t * (h - 0.25), z + Math.sin(a) * q, ['#2f5f2c', '#3a7032', '#28502a'], 0.16); } });
  for (const p of RED_POSTS) stand(p, (x, z) => { hard.tint('#a8453a').box(x - 0.17, 0, z - 0.17, x + 0.17, 1.65, z + 0.17); });
  for (const row of [PLAC_HEDGE, BRIG_HEDGE]) { const r = dice(131), q = walk(row, 2.4); for (let i = 1; i < q.length; i++) stand([(q[i - 1][0] + q[i][0]) / 2, (q[i - 1][1] + q[i][1]) / 2], () => { const a = M(q[i - 1]), b = M(q[i]); hard.tint('#2f5226').beam(a[0], a[1], b[0], b[1], 0.6, -0.1, 1.1); for (let k = 0; k < 60; k++) { const t = r(); tuft(r, a[0] + (b[0] - a[0]) * t + (r() - 0.5) * 0.8, 0.3 + r() * 0.95, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * 0.8, ['#4a7a34', '#578a3c', '#3c6428'], 0.17); } }); }
  // The wall of the kindergarten grows towards the lower end of the street; every field of its fence has another colour
  { let n = 0; const top = (y: number) => 0.55 + Math.max(0, Math.min(1, (y - 122) / 28)) * 1.5, gay = ['#d8b832', '#c8453a', '#3a5a9a', '#b8c83a', '#d87a32'];
    for (const line of KIDS_WALL) { const q = walk(line, 2); for (let i = 1; i < q.length; i++) stand([(q[i - 1][0] + q[i][0]) / 2, (q[i - 1][1] + q[i][1]) / 2], () => {
      const a = M(q[i - 1]), b = M(q[i]), h = top((q[i - 1][1] + q[i][1]) / 2), c = gay[n++ % 5], at = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; hard.tint('#b9ab92').beam(a[0], a[1], b[0], b[1], 0.3, -0.3, h);
      iron.tint(gay[(n + 2) % 5]).pipe([a[0], h, a[1]], [a[0], h + 1.1, a[1]], 0.04, 0.04, 5); iron.tint(c); for (const y of [0.15, 1]) iron.beam(a[0], a[1], b[0], b[1], 0.035, h + y - 0.02, h + y + 0.02); for (let k = 0; k < 7; k++) { const [p, e] = [at(k / 7), at((k + 1) / 7)]; iron.pipe([p[0], h + 0.15, p[1]], [e[0], h + 1, e[1]], 0.01, 0.01, 3); iron.pipe([p[0], h + 1, p[1]], [e[0], h + 0.15, e[1]], 0.01, 0.01, 3); }
    }); }
    for (const [p, c] of [[[204.9, 146], '#e9e7e0'], [[204, 149.1], '#a9a294']] as [Pt, string][]) stand(p, () => { const d: Pt = [0.28 * 1.15, -0.96 * 1.15], w = new Side(M([p[0] - d[0], p[1] - d[1]]), M([p[0] + d[0], p[1] + d[1]])); w.box(hard.tint(c), 0, 0, w.l, 1.75, 0.1, 0.24); w.box(hard.tint('#7d766a'), w.l / 2 - 0.02, 0.05, w.l / 2 + 0.02, 1.7, 0.24, 0.26); }); }
  for (let i = 1; i < STONE_WALL.length; i++) { const q = walk([STONE_WALL[i - 1], STONE_WALL[i]], 2.5); for (let k = 1; k < q.length; k++) stand([(q[k - 1][0] + q[k][0]) / 2, (q[k - 1][1] + q[k][1]) / 2], () => { const a = M(q[k - 1]), b = M(q[k]); hard.tint(k % 2 ? '#8a8378' : '#938b7e').beam(a[0], a[1], b[0], b[1], 0.4, -0.3, 0.8); }); }
  stand([(BIKES[0][0] + BIKES[1][0]) / 2, (BIKES[0][1] + BIKES[1][1]) / 2], () => { const [a, b] = BIKES.map(M); iron.tint('#b5453c').beam(a[0], a[1], b[0], b[1], 0.3, 0.02, 0.09); for (let k = 0; k < 8; k++) { const x = a[0] + ((b[0] - a[0]) * (k + 0.5)) / 8, z = a[1] + ((b[1] - a[1]) * (k + 0.5)) / 8; iron.tint(k % 2 ? '#e0cfa0' : '#b5453c'); iron.pipe([x - 0.2, 0.05, z], [x - 0.12, 0.42, z], 0.018, 0.018, 4); iron.pipe([x - 0.12, 0.42, z], [x + 0.12, 0.42, z], 0.018, 0.018, 4); iron.pipe([x + 0.12, 0.42, z], [x + 0.2, 0.05, z], 0.018, 0.018, 4); } });
  /* ---- ул. Гошо Викентиев ---- */
  stand([(CAR_ROOF[0][0] + CAR_ROOF[2][0]) / 2, (CAR_ROOF[0][1] + CAR_ROOF[2][1]) / 2], () => { const [a, b, c, d] = CAR_ROOF.map(M), up = (p: [number, number], y: number): V3 => [p[0], y, p[1]]; leaf.tint('#8f8a7c').quad(up(a, 2.75), up(b, 2.75), up(c, 2.5), up(d, 2.5)); iron.tint('#7a4a3c'); for (const p of [a, b, c, d]) iron.pipe([p[0], -0.4, p[1]], [p[0], p === a || p === b ? 2.7 : 2.46, p[1]], 0.05, 0.05, 5); iron.beam(a[0], a[1], b[0], b[1], 0.06, 2.6, 2.72); iron.beam(d[0], d[1], c[0], c[1], 0.06, 2.36, 2.48); });
  for (const row of VINE_ROWS) { const r = dice(137), q = walk(row, 3.2); for (let i = 1; i < q.length; i++) stand([(q[i - 1][0] + q[i][0]) / 2, (q[i - 1][1] + q[i][1]) / 2], () => { const a = M(q[i - 1]), b = M(q[i]); iron.tint('#8a4038').pipe([a[0], -0.3, a[1]], [a[0], 2.5, a[1]], 0.035, 0.035, 5); iron.beam(a[0], a[1], b[0], b[1], 0.05, 2.45, 2.5); for (let k = 0; k < 70; k++) { const t = r(); tuft(r, a[0] + (b[0] - a[0]) * t + (r() - 0.5) * 0.9, 2.25 + r() * 0.65, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * 0.9, ['#6fa83c', '#5f9a34', '#7db648'], 0.2); } }); }
  stand([(GREEN_WALL[0][0] + GREEN_WALL[1][0]) / 2, (GREEN_WALL[0][1] + GREEN_WALL[1][1]) / 2], () => { const [a, b] = GREEN_WALL.map(M); hard.tint('#aaa598').beam(a[0], a[1], b[0], b[1], 0.25, -0.3, 1.5); hard.tint('#2f6a34').beam(a[0], a[1], b[0], b[1], 0.16, 1.5, 2.9); });
  // The side of the hardware shop: posters over a foot of yellow stones
  stand([-322.9, -14.25], () => { const w = new Side(M([-328.5, -16.3]), M([-317.3, -12.2])), r = dice(71); for (let i = 0; i < POSTERS; i++) { const s = 0.7 + i * 2.1, u = i / POSTERS; prints.quad(w.p(s, 0.95, 0.03), w.p(s + 2, 0.95, 0.03), w.p(s + 2, 3.05, 0.03), w.p(s, 3.05, 0.03), [u + 0.001, 0.004, u + 1 / POSTERS - 0.001, 0.996]); } for (let s = 0; s < w.l - 0.3; s += 0.38) for (let y = 0; y < 3; y++) { hard.tint(['#b99a62', '#cdb88a', '#a5814e', '#8f6f4a'][Math.floor(r() * 4)]); w.box(hard, s, y * 0.3 - 0.05, s + 0.33, y * 0.3 + 0.22, 0, 0.04 + r() * 0.03); } });
  // Месарница ИЛЕ in the long block
  stand([-338, 13.6], () => { const w = new Side(M([-339.13, 17]), M([-339, 10.7])), put = (s0: number, y0: number, s1: number, y1: number, o: number, u0: number, u1: number) => meat.quad(w.p(s0, y0, o), w.p(s1, y0, o), w.p(s1, y1, o), w.p(s0, y1, o), [u0 + 0.001, 0.004, u1 - 0.001, 0.996]); put(0.32, 0.5, 3.08, 2.6, 0.03, 0.5, 0.75); put(4.85, 0.5, 6.45, 2.6, 0.03, 0.75, 1); put(2.3, 2.52, 5.1, 3.24, 0.3, 0, 0.5); iron.tint('#54585b'); for (const s of [2.9, 4.5]) iron.pipe(w.p(s, 2.9, 0), w.p(s, 2.9, 0.28), 0.03, 0.03, 5); });
  // The square in front: grey posts along the kerb that lean a little, a bin with red boards; the red parasol at the corner of 22ри Октомври
  for (let t = 168; t < 204; t += 2.3) stand(along(t, -3.05), (x, z) => { const [a, b] = M(along(t, -3.2)); iron.tint('#5b6068').pipe([x, 0, z], [a, 0.85, b], 0.06, 0.05, 8, true); });
  stand(along(166.2, -5.6), (x, z) => { iron.tint('#5b6068').box(x - 0.27, 0, z - 0.27, x + 0.27, 0.95, z + 0.27); hard.tint('#a3402c'); for (let k = 0; k < 4; k++) hard.box(x - 0.29, 0.12 + k * 0.2, z - 0.24, x + 0.29, 0.26 + k * 0.2, z + 0.24); });
  stand(along(190.2, 6.8), (x, z) => { iron.tint('#d8dadc').pipe([x, 0, z], [x, 2.75, z], 0.03, 0.03, 8); hard.tint('#8f8d88').box(x - 0.3, 0, z - 0.3, x + 0.3, 0.12, z + 0.3); const q: Pt[] = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]]; leaf.tint('#c8322c'); q.forEach(([a, b], i) => { const [d, e] = q[(i + 1) % 4]; leaf.tri([x + a, 2.2, z + b], [x + d, 2.2, z + e], [x, 2.8, z]); leaf.quad([x + a, 2.02, z + b], [x + d, 2.02, z + e], [x + d, 2.2, z + e], [x + a, 2.2, z + b]); }); for (const [dx, dz, c] of [[-0.75, 0.3, '#5c8a3a'], [0.75, -0.2, '#c98a4a']] as const) { hard.tint('#2f5fa8').box(x + dx - 0.3, 0, z + dz - 0.22, x + dx + 0.3, 0.62, z + dz + 0.22); for (let k = 0; k < 6; k++) leaf.tint(c).lathe(x + dx - 0.18 + (k % 3) * 0.18, 0.58, z + dz - 0.09 + Math.floor(k / 3) * 0.18, [[0.02, 0], [0.1, 0.07], [0.08, 0.15], [0.01, 0.18]], 8); } });
  // A signpost at that corner; not there in the real town, it shows the way to Green Hub
  stand([-321.2, 29.6], (x, z) => { iron.tint('#8f959b').pipe([x, 0, z], [x, 2.9, z], 0.035, 0.035, 7, true); const a = 0.5, ux = Math.cos(a), uz = -Math.sin(a), P = (u: number, y: number, o: number): V3 => [x + ux * u + uz * o, y, z + uz * u - ux * o]; way.quad(P(2.05, 2.3, 0.05), P(-0.15, 2.3, 0.05), P(-0.15, 2.85, 0.05), P(2.05, 2.85, 0.05)); iron.tint('#2b5a40').quad(P(-0.15, 2.3, 0.04), P(2.05, 2.3, 0.04), P(2.05, 2.85, 0.04), P(-0.15, 2.85, 0.04)); });
  // Aluminium ladders and a hydrant between the two shops
  stand([-313.6, -21.4], () => { const w = new Side(M([-317.3, -12.2]), M([-314, -21.1])); iron.tint('#c3c8cb'); for (let k = 0; k < 4; k++) { const s = w.l - 0.45 - k * 0.12, h = 3.1 - k * 0.35, o = 0.42 + k * 0.09; for (const d of [0, 0.36]) iron.pipe(w.p(s - d, 0, o + 0.12), w.p(s - d, h, o - 0.22), 0.022, 0.022, 4); for (let y = 0.3; y < h; y += 0.3) iron.pipe(w.p(s, y, o + 0.12 - (y / h) * 0.34), w.p(s - 0.36, y, o + 0.12 - (y / h) * 0.34), 0.014, 0.014, 4); } const q = w.p(w.l + 0.35, 0, 0.4); hard.tint('#b5472c').lathe(q[0], 0, q[2], [[0.11, 0], [0.09, 0.05], [0.08, 0.42], [0.11, 0.45], [0.09, 0.56], [0.03, 0.62], [0.03, 0.67], [0.01, 0.68]], 12); });
  // Two cypresses in pots at the door of no. 88
  for (const at of [[-293.6, -35.8], [-294.8, -32.5]] as Pt[]) stand(at, (x, z) => { hard.tint('#a5583e').lathe(x, 0, z, [[0.2, 0], [0.27, 0.42], [0.22, 0.44]], 12); leaf.tint('#35572f').lathe(x, 0.4, z, [[0.08, 0], [0.24, 0.3], [0.17, 1], [0.01, 1.6]], 9); });

  // Its round corner: three balconies one over the other, a pillar between them, a brown tin cap
  stand([-294.3, -31], (x, z) => {
    for (const y of [3.6, 6.45, 9.3]) { hard.tint('#ecd28c').lathe(x, y - 0.3, z, [[0, 0], [1.6, 0], [1.72, 0.12], [1.72, 1.05], [1.6, 1.05], [1.6, 0.34], [0, 0.34]], 20); for (const h of [1, 1.22]) for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.2832, b = ((k + 1) / 14) * 6.2832; iron.tint('#7a2f28').pipe([x + Math.cos(a) * 1.66, y + h - 0.1, z + Math.sin(a) * 1.66], [x + Math.cos(b) * 1.66, y + h - 0.1, z + Math.sin(b) * 1.66], 0.02, 0.02, 4); } }
    for (const a of [0.9, 2.2, 3.5, 4.8]) hard.tint('#e6cc86').box(x + Math.cos(a) * 1.45 - 0.11, 9.3, z + Math.sin(a) * 1.45 - 0.11, x + Math.cos(a) * 1.45 + 0.11, 11.9, z + Math.sin(a) * 1.45 + 0.11);
    hard.tint('#6a5040').lathe(x, 11.9, z, [[0, 0], [1.95, 0], [1.95, 0.12], [1.5, 0.55], [0.8, 0.85], [0, 0.95]], 20);
  });

  /* ---- greengrocers: crates on a slope under a striped awning ---- */
  STALLS.forEach(([x, y, l, deg, one, two], n) => stand([x, y], (X, Z) => {
    const a = (deg * Math.PI) / 180, ux = -Math.cos(a) * l / 2, uz = -Math.sin(a) * l / 2, w = new Side([X - ux, Z - uz], [X + ux, Z + uz]), r = dice(40 + n);
    for (const s of [0.05, l - 0.05]) for (const o of [-0.7, 0.95]) iron.tint('#c9ccce').pipe(w.p(s, 0, o), w.p(s, o < 0 ? 2.65 : 2.2, o), 0.025, 0.025, 6);
    for (let k = 0, m = Math.round(l / 0.5); k < m; k++) { const s = (k * l) / m, e = ((k + 1) * l) / m; leaf.tint(k % 2 ? one : two).quad(w.p(s, 2.15, 1.05), w.p(e, 2.15, 1.05), w.p(e, 2.7, -0.75), w.p(s, 2.7, -0.75)); leaf.quad(w.p(s, 1.95, 1.06), w.p(e, 1.95, 1.06), w.p(e, 2.15, 1.05), w.p(s, 2.15, 1.05)); }
    for (let s = 0.2; s < l - 0.6; s += 0.62) for (const [o, h] of [[0.35, 0.55], [-0.15, 0.78]]) {
      hard.tint(['#b98a52', '#2f6a45', '#a97a48'][Math.floor(r() * 3)]); w.box(hard, s, 0, s + 0.56, h, o - 0.22, o + 0.24);
      const f = ['#d63a2a', '#e8862a', '#e9c83a', '#5f9a3c', '#8a3550', '#c9d36a', '#7a4a2c'][Math.floor(r() * 7)]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const q = w.p(s + 0.08 + i * 0.13, h - 0.02, o - 0.13 + j * 0.14); leaf.tint(f).lathe(q[0], q[1], q[2], [[0.03, 0], [0.065, 0.05], [0.02, 0.11]], 6); }
    }
  }));

  /* ---- the two hardware shops in the west: garden machines, buckets, sacks, a ladder ---- */
  for (const [a, b, seed] of [[[-301.3, -57.3], [-305.8, -50.5], 51], [[-314, -21.1], [-317.3, -12.2], 57]] as [Pt, Pt, number][]) stand([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], () => {
    const w = new Side(M(b), M(a)), r = dice(seed);
    for (let s = 0.4; s < w.l - 0.8; s += 0.62) { const o = 0.45 + r() * 0.25, k = r(); if (k < 0.4) { const q = w.p(s, 0, o); hard.tint(['#d8602a', '#2f7a45', '#c23a2a', '#e0a030'][Math.floor(r() * 4)]).lathe(q[0], 0, q[2], [[0.12, 0], [0.17, 0.3], [0.15, 0.3], [0.1, 0.06]], 12); } else if (k < 0.7) { hard.tint(r() < 0.5 ? '#4f8a4a' : '#d9d2bd'); w.box(hard, s, 0, s + 0.5, 0.22 + r() * 0.4, o - 0.22, o + 0.2); } else { hard.tint(r() < 0.5 ? '#d2481f' : '#c22a26'); w.box(hard, s, 0.22, s + 0.42, 0.52, o - 0.2, o + 0.2); iron.tint('#26272a'); for (const d of [0.06, 0.36]) { const p = w.p(s + d, 0.13, o - 0.22), q = w.p(s + d, 0.13, o + 0.22); iron.pipe(p, q, 0.13, 0.13, 10, true); iron.pipe(w.p(s + d, 0.4, o), w.p(s + d, 1, o + 0.5), 0.014, 0.014, 5); } } }
    iron.tint('#b98a52'); for (const d of [0, 0.4]) iron.pipe(w.p(w.l - 0.7 + d, 0, 0.6), w.p(w.l - 0.7 + d, 2.5, 0.08), 0.03, 0.03, 5); for (let h = 0.25; h < 2.4; h += 0.3) { const o = 0.6 - (h / 2.5) * 0.52; iron.pipe(w.p(w.l - 0.7, h, o), w.p(w.l - 0.3, h, o), 0.018, 0.018, 5); }
  });

  /* ---- posts along the western kerb: dark with yellow and red, black and yellow before the roundabout ---- */
  for (const [from, to, step] of [[101, 122, 2.1], [205, 219, 1.9]]) for (let t = from; t < to; t += step) stand(along(t, -3.05), (x, z) => { iron.tint(from > 200 ? '#d9b02a' : '#2a2b2e').pipe([x, 0, z], [x, 0.72, z], 0.04, 0.04, 8, true); iron.tint(from > 200 ? '#1c1c1e' : '#d9b02a').pipe([x, 0.4, z], [x, 0.54, z], 0.043, 0.043, 8); });
  for (const [x, y] of [[-331.2, 65.2], [-329, 65.8], [-326.6, 65.7]]) stand([x, y], (X, Z) => { for (let k = 0; k < 4; k++) iron.tint(k % 2 ? '#c2302a' : '#ecebe6').pipe([X, k * 0.22, Z], [X, (k + 1) * 0.22, Z], 0.045, 0.045, 8, k === 3); });
  // The red billboard beside the slip road, seen; what is on it is left out
  stand([-341.2, 46.6], (x, z) => { iron.tint('#6a6e72'); for (const d of [-1, 1]) iron.pipe([x + d, 0, z], [x + d, 4, z], 0.06, 0.06, 7); hard.tint('#b32a2c').box(x - 1.6, 2.2, z - 0.08, x + 1.6, 4.1, z + 0.08); hard.tint('#e9e6de').box(x - 1.3, 2.9, z - 0.09, x + 0.5, 3.2, z + 0.09); });

  /* ---- signs, and an amber light over the one at the boulevard ---- */
  WEST_SIGNS.forEach(([x, y, deg, list], n) => stand([x, y], (X, Z) => {
    const a = (deg * Math.PI) / 180, nx = Math.sin(a), nz = -Math.cos(a), top = 2.75, P = (u: number, v: number, o: number): V3 => [X + nz * u + nx * o, v, Z - nx * u + nz * o]; iron.tint('#8f959b').pipe([X, 0, Z], [X, top + (n === 1 ? 0.9 : 0.1), Z], 0.032, 0.032, 6, true);
    list.forEach((k, i) => { const h = top - 0.33 - i * 0.7, s = 0.34, i0 = PIC.indexOf(k); signs.quad(P(-s, h - s, 0.05), P(s, h - s, 0.05), P(s, h + s, 0.05), P(-s, h + s, 0.05), [i0 / 4 + 0.002, 0.004, (i0 + 1) / 4 - 0.002, 0.996]); iron.tint('#7d8287').pipe(P(0, h, 0.035), P(0, h, 0.045), k === 'yield' ? 0.13 : 0.28, k === 'yield' ? 0.13 : 0.28, 14, true); });
    if (n === 1) { hard.tint('#1f2124').box(X - 0.15, top + 0.3, Z - 0.15, X + 0.15, top + 0.85, Z + 0.15); hard.tint('#e8a01f').pipe(P(0, top + 0.58, 0.14), P(0, top + 0.58, 0.18), 0.1, 0.1, 12, true); }
  }));

  /* ---- concrete poles and their wires, starting at the last one beside InnoVerse ---- */
  const tops = [...INNO_POLES.concrete.slice(-1), ...WEST_POLES].map((p, i): V3 => { const [x, z] = M(p); if (i) stand(p, () => { hard.tint('#a9a69c').pipe([x, -0.3, z], [x, 8.8, z], 0.19, 0.11, 10, true); iron.tint('#54585b').box(x - 0.6, 8.3, z - 0.04, x + 0.6, 8.38, z + 0.04); if (i === 5) for (const h of [4.4, 4.9]) iron.tint('#1c1e20').pipe([x, h, z + 0.16], [x, h, z + 0.24], 0.24, 0.24, 14, true); }); return [x, heightAt(x, z) + 8.4, z]; });
  wires.tint('#1c1e20'); levelled([wires], 0, () => { for (let i = 1; i < tops.length; i++) for (let k = 0; k < 4; k++) { const [a, b] = [tops[i - 1], tops[i]], d = (k - 1.5) * 0.3, Q = (t: number): V3 => [a[0] + d + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * (0.6 + (k % 3) * 0.3), a[2] + (b[2] - a[2]) * t]; for (let j = 0; j < 8; j++) wires.pipe(Q(j / 8), Q((j + 1) / 8), 0.013, 0.013, 4); } });

  /* ---- paint: zebra crossings, the line to give way at, hatching beside the exit to the boulevard ---- */
  const bar = (x0: number, y0: number, x1: number, y1: number, wide: number) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = (-(y1 - y0) / l) * wide / 2, nz = ((x1 - x0) / l) * wide / 2, P = (x: number, y: number): V3 => [x + OX, 0.015, y + OY]; paint.quad(P(x0 + nx, y0 + nz), P(x1 + nx, y1 + nz), P(x1 - nx, y1 - nz), P(x0 - nx, y0 - nz)); };
  for (const [x, y, deg, wide] of WEST_CROSSINGS) { const a = (deg * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), n = Math.round(wide / 0.95); for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 0.95, cx = x - dy * o, cy = y + dx * o; bar(cx - dx * 1.4, cy - dy * 1.4, cx + dx * 1.4, cy + dy * 1.4, 0.48); } }
  for (const [x, y, deg, wide] of [[-335.9, 64.6, 188, 5], [-326.2, 70, 264, 3.8], [-347.8, 73.6, 135, 3.8], [-335.1, 87.6, 0, 3]]) { const a = (deg * Math.PI) / 180, dx = -Math.cos(a), dy = -Math.sin(a), n = Math.round(wide / 0.7); for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 0.7; bar(x + dx * (o - 0.22), y + dy * (o - 0.22), x + dx * (o + 0.22), y + dy * (o + 0.22), 0.35); } }
  { const t0: Pt = [-326.4, 82.3], t1: Pt = [-321.4, 79.2]; for (let k = 0; k < 4; k++) { const x = t0[0] + ((t1[0] - t0[0]) * k) / 4, y = t0[1] + ((t1[1] - t0[1]) * k) / 4; bar(x, y, x + 0.9, y - 1.3 + k * 0.15, 0.22); } }

  bend(paint, 2); bend(hard, 3); bend(iron, 3); bend(leaf, 3); bend(signs); bend(prints); bend(meat); bend(way);
  const plain = (roughness: number, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, ...more });
  g.add(hard.mesh(plain(0.9)), iron.mesh(plain(0.5, 0.3)), leaf.mesh(plain(0.95, 0, { side: THREE.DoubleSide })), wires.mesh(plain(0.6), false), way.mesh(new THREE.MeshStandardMaterial({ map: guide(), roughness: 0.5, side: THREE.DoubleSide }), false), meat.mesh(new THREE.MeshStandardMaterial({ map: butcher(), alphaTest: 0.5, roughness: 0.55, side: THREE.DoubleSide }), false), prints.mesh(new THREE.MeshStandardMaterial({ map: posters(), roughness: 0.75 }), false), signs.mesh(new THREE.MeshStandardMaterial({ map: plates(), alphaTest: 0.5, roughness: 0.4 }), false),
    paint.mesh(new THREE.MeshStandardMaterial({ color: '#dcdad0', roughness: 0.8, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), false));
  return g;
}
