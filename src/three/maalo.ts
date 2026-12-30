/** The way into Крушарско Маало: patched and cracked asphalt, the low fence of white slabs, the signs at the corner, the pole full of cables. */
import * as THREE from 'three';
import { BASE, out as hub } from '../../shared/greenhub.js';
import { heightAt } from '../../shared/heights.js';
import { KIOSK, MIDDLE, NOSES, POLES, SLABS } from '../../shared/maalo.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { drawn } from './assets.js';
import { Side } from './facade.js';
import { bend, levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

/** The same dice every time. */
function dice(s: number) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const LONG = 18, WIDE = 7.4;

/** One stretch of bad road, 18 by 7.4 metres; the ends fit onto each other. */
const worn = () => drawn(2048, 842, (c) => {
  const r = dice(87), W = 2048, H = 842, wrap = (x: number, half: number, fn: () => void) => { for (const d of [-W, 0, W]) if (x + d > -half && x + d < W + half) { c.save(); c.translate(d, 0); fn(); c.restore(); } };
  c.clearRect(0, 0, W, H);
  const blob = (x: number, y: number, a: number, b: number, f: string, rough = 0.25) => wrap(x, a * 1.4, () => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 26; i++) { const t = (i / 26) * 6.283, k = 1 - rough + r() * rough * 2; c.lineTo(x + Math.cos(t) * a * k, y + Math.sin(t) * b * k); } c.fill(); });
  for (let i = 0; i < 60; i++) blob(r() * W, r() * H, 40 + r() * 130, 24 + r() * 60, r() < 0.5 ? 'rgba(196,190,176,.10)' : 'rgba(30,29,28,.10)', 0.35); // bleached and darker places
  for (const e of [0, 1]) for (let i = 0; i < 150; i++) blob(r() * W, e ? H - r() * 62 : r() * 62, 14 + r() * 46, 6 + r() * 20, `rgba(${150 + r() * 34},${138 + r() * 28},${112 + r() * 24},.5)`, 0.4); // sand and dust along the edges
  // Where somebody dug: straight cuts filled with newer or older asphalt
  for (const [x, y, w, h, f] of [[180, 0, 120, 842, 'rgba(44,44,45,.42)'], [690, 300, 420, 190, 'rgba(46,45,45,.4)'], [1240, 90, 250, 330, 'rgba(118,114,106,.55)'], [1530, 470, 380, 130, 'rgba(42,42,43,.42)'], [900, 610, 230, 150, 'rgba(128,122,112,.5)']] as const) { c.fillStyle = f; c.beginPath(); for (const [u, v] of [[0, 0], [0.3, 0], [0.7, 0], [1, 0], [1, 0.4], [1, 1], [0.6, 1], [0.25, 1], [0, 1], [0, 0.5]]) c.lineTo(x + u * w + (r() - 0.5) * 16, y + v * h + (r() - 0.5) * 16); c.closePath(); c.fill(); c.strokeStyle = 'rgba(20,20,20,.4)'; c.lineWidth = 3; c.stroke(); }
  const crack = (x: number, y: number, a: number, n: number, w: number) => { const p: Pt[] = [[x, y]]; for (let i = 0; i < n; i++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 17; y += Math.sin(a) * 17; p.push([x, y]); if (w > 2 && r() < 0.17) crack(x, y, a + (r() < 0.5 ? 1 : -1) * (0.6 + r()), 5 + r() * 9, w * 0.6); } wrap(p[0][0], W / 2, () => { c.strokeStyle = 'rgba(22,21,20,.5)'; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); for (const [u, v] of p) c.lineTo(u, v); c.stroke(); }); };
  for (let i = 0; i < 17; i++) crack(r() * W, r() * H, r() * 6.28, 14 + r() * 26, 1.8 + r() * 2);
  // Asphalt that broke up like the skin of a crocodile
  for (const [x, y] of [[520, 640], [1180, 560], [1700, 250], [60, 260]]) for (let i = 0; i < 46; i++) { const u = x + (r() - 0.5) * 230, v = y + (r() - 0.5) * 150; wrap(u, 60, () => { c.strokeStyle = 'rgba(22,21,20,.4)'; c.lineWidth = 1.8; c.beginPath(); for (let k = 0; k < 6; k++) { const t = k * 1.047 + i; c.lineTo(u + Math.cos(t) * 17, v + Math.sin(t) * 14); } c.closePath(); c.stroke(); }); }
  // Holes: a pale broken rim, dark inside, gravel at the bottom
  for (const [x, y, a] of [[470, 230, 62], [980, 520, 46], [1420, 640, 70], [1780, 330, 40], [1100, 200, 34], [300, 650, 44], [1960, 600, 52]]) { blob(x, y, a * 1.3, a * 0.95, 'rgba(150,143,128,.55)', 0.2); blob(x, y, a, a * 0.7, 'rgba(40,37,34,.72)', 0.2); blob(x + 5, y + 6, a * 0.72, a * 0.46, 'rgba(98,88,72,.8)', 0.3); for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.5 ? 'rgba(170,162,146,.9)' : 'rgba(60,55,48,.9)'; c.fillRect(x + (r() - 0.5) * a * 2.4, y + (r() - 0.5) * a * 1.7, 4 + r() * 6, 3 + r() * 5); } }
  for (let i = 0; i < 40; i++) blob(r() * W, r() * H, 6 + r() * 20, 5 + r() * 13, 'rgba(12,12,13,.32)', 0.3); // oil
  for (let i = 0; i < 700; i++) { c.fillStyle = r() < 0.6 ? 'rgba(180,172,154,.5)' : 'rgba(20,20,20,.4)'; c.fillRect(r() * W, r() * H, 2 + r() * 4, 2 + r() * 3); }
});

/** White bars across the way in, driven off by many wheels. */
const bars = () => drawn(512, 690, (c) => {
  const r = dice(31); c.clearRect(0, 0, 512, 690); for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(226,223,212,${0.85 - (i % 3) * 0.14})`; c.fillRect(6, 10 + i * 124, 500, 60); }
  c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5200; i++) { const y = r() * 690, w = Math.abs(((y / 690) * 2) % 1 - 0.5) * 2; c.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.7})`; const a = 1 + r() * (3 + w * 11); c.beginPath(); c.ellipse(r() * 512, y, a * (1 + r() * 2), a * 0.7, 0, 0, 7); c.fill(); }
});
/** Pictures of the corner, 256 by 128 each in two columns. */
const NAMES = ['star', 'lawyer', 'up', 'zebra', 'ads', 'papers'] as const;
const boards = () => drawn(512, 384, (c) => {
  const cell = (i: number, fn: () => void) => { c.save(); c.translate((i % 2) * 256, Math.floor(i / 2) * 128); c.beginPath(); c.rect(0, 0, 256, 128); c.clip(); fn(); c.restore(); }, fill = (f: string, x = 0, y = 0, w = 256, h = 128) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const text = (s: string, x: number, y: number, f: string, font: string, w = 240) => { c.fillStyle = f; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, w); };
  cell(0, () => { fill('#eef0ee'); text('mat', 70, 46, '#24519c', 'italic 800 56px Arial'); text('★', 134, 50, '#e8742a', '700 52px Arial'); text('star', 196, 46, '#24519c', 'italic 800 56px Arial'); text('ЧЕКОРЕТЕ ЗДРАВО!', 128, 100, '#3a6cb8', '700 24px Arial'); });
  cell(1, () => { fill('#e9e2cf'); text('АДВОКАТ', 128, 66, '#1d1b18', '700 54px Georgia'); });
  cell(2, () => { fill('#f2f2ee'); fill('#1d62c4', 6, 4, 244, 120); c.fillStyle = '#f4f4f0'; c.fillRect(116, 44, 24, 72); c.beginPath(); c.moveTo(128, 10); c.lineTo(186, 62); c.lineTo(160, 66); c.lineTo(128, 38); c.lineTo(96, 66); c.lineTo(70, 62); c.fill(); });
  cell(3, () => { fill('#f2f2ee'); fill('#1d62c4', 6, 4, 244, 120); c.fillStyle = '#f4f4f0'; c.beginPath(); c.moveTo(128, 10); c.lineTo(216, 116); c.lineTo(40, 116); c.fill(); c.fillStyle = c.strokeStyle = '#17181b'; c.beginPath(); c.arc(128, 38, 8, 0, 7); c.fill(); c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(128, 50); c.lineTo(128, 74); c.lineTo(108, 98); c.moveTo(128, 74); c.lineTo(148, 98); c.moveTo(104, 66); c.lineTo(128, 54); c.lineTo(152, 66); c.stroke(); for (let i = 0; i < 6; i++) fill('#17181b', 62 + i * 24, 104, 12, 8); });
  cell(4, () => { fill('#6b4a33'); for (let i = 0; i < 4; i++) { fill('#f1f3f3', 8 + i * 62, 12, 54, 104); fill(['#58b4dc', '#3f9acb', '#7cc6e4', '#4aa7d3'][i], 12 + i * 62, 16, 46, 60); fill('#ffffff', 22 + i * 62, 30, 26, 32); for (let k = 0; k < 4; k++) fill('#8a9298', 14 + i * 62, 84 + k * 8, 30 + ((i + k) % 3) * 5, 3); } });
  cell(5, () => { const r = dice(5); fill('#a5a29a'); for (let i = 0; i < 15; i++) { const x = r() * 200, y = r() * 88; fill(['#5c9fd8', '#e8ecee', '#3f86c8', '#d8dfe2'][i % 4], x, y, 60, 40); for (let k = 0; k < 4; k++) fill('rgba(30,40,60,.5)', x + 6, y + 8 + k * 7, 34 + r() * 14, 3); } });
});

export function maalo() {
  const g = new THREE.Group(), hard = new Shape(), iron = new Shape(), names = new Shape(), road = new Shape(), paint = new Shape();
  const M = ([x, y]: Pt): Pt => [x + OX, y + OY], uv = (n: (typeof NAMES)[number], v0 = 0.01, v1 = 0.99): [number, number, number, number] => { const i = NAMES.indexOf(n), x = (i % 2) / 2, y = 1 - (Math.floor(i / 2) + 1) / 3; return [x + 0.002, y + v0 / 3, x + 0.498, y + v1 / 3]; };

  /* ---- the road ---- */
  { let run = 0; for (let k = 1; k < MIDDLE.length; k++) { const [ax, ay] = MIDDLE[k - 1], [bx, by] = MIDDLE[k], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, n = Math.ceil(L / 3); for (let i = 0; i < n; i++) { const s = (L * i) / n, e = (L * (i + 1)) / n, P = (t: number, o: number): V3 => { const [x, z] = M([ax + ux * t + uy * o, ay + uy * t - ux * o]); return [x, 0.012, z]; }; for (let j = 0; j < 4; j++) { const o0 = WIDE * (j / 4 - 0.5) * 0.72, o1 = WIDE * ((j + 1) / 4 - 0.5) * 0.72; road.quad(P(s, o1), P(e, o1), P(e, o0), P(s, o0), [(run + s) / LONG, (j + 1) / 4, (run + e) / LONG, j / 4]); } } run += L; }
    // the asphalt where they stand with their noses to the wall
    const [a, b, , d] = NOSES.road, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 3); for (let i = 0; i < n; i++) { const P = (t: number, v: number): V3 => { const [x, z] = M([a[0] + (b[0] - a[0]) * t + (d[0] - a[0]) * v, a[1] + (b[1] - a[1]) * t + (d[1] - a[1]) * v]); return [x, 0.011, z]; }; for (const v of [0.26, 0.62]) road.quad(P(i / n, v + 0.36), P((i + 1) / n, v + 0.36), P((i + 1) / n, v), P(i / n, v), [(i * 3 + 7) / LONG, v * 0.8 + 0.3, (i * 3 + 10) / LONG, v * 0.8]); } }
  { // the crossing at the entrance, driven off by many wheels
    const [ax, ay] = MIDDLE[0], [bx, by] = MIDDLE[1], L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, P = (t: number, v: number): V3 => { const [x, z] = M([ax + ux * t + uy * v, ay + uy * t - ux * v]); return [x, 0.018, z]; };
    paint.quad(P(1.4, 2.7), P(5.4, 2.7), P(5.4, -2.7), P(1.4, -2.7)); }

  /* ---- white slabs on low posts, a chain from one to the next ---- */
  { const r = dice(12); let i = 0; for (let k = 1; k < SLABS.length; k++) { const a = M(SLABS[k - 1]), b = M(SLABS[k]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.15)), at = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n];
    for (let q = 0; q < n; q++) { const p = at(q), e = at(q + 1), s = at(q + 0.2), u = at(q + 0.8), low = r() * 0.07, m = at(q + 0.5); iron.tint(i++ % 5 ? '#d9d7cf' : '#8a5a3c').pipe([p[0], -0.1, p[1]], [p[0] + (r() - 0.5) * 0.06, 0.78, p[1]], 0.032, 0.032, 6); if (r() > 0.05) hard.tint(['#eceae3', '#e2e0d8', '#d6d3c9'][i % 3]).beam(s[0], s[1], u[0], u[1], 0.06, 0.17 + low, 0.56 + low, 1); iron.tint('#8d8f90').pipe([p[0], 0.72, p[1]], [m[0], 0.6, m[1]], 0.011, 0.011, 4); iron.pipe([m[0], 0.6, m[1]], [e[0], 0.72, e[1]], 0.011, 0.011, 4); } } }

  /* ---- signs ---- */
  /** A board seen from both sides. to: where it looks, 0 south, π/2 east. */
  const plate = (p: Pt, to: number, u0: number, u1: number, y0: number, y1: number, n: (typeof NAMES)[number], o = 0.07) => { const [x, z] = M(p), P = (u: number, y: number, d: number): V3 => [x + Math.cos(to) * u + Math.sin(to) * d, y, z - Math.sin(to) * u + Math.cos(to) * d]; names.quad(P(u0, y0, o), P(u1, y0, o), P(u1, y1, o), P(u0, y1, o), uv(n)); iron.tint('#8f9498').quad(P(u1, y0, o - 0.02), P(u0, y0, o - 0.02), P(u0, y1, o - 0.02), P(u1, y1, o - 0.02)); };
  const on = (p: Pt, make: () => void) => levelled([hard, iron, names], heightAt(...M(p)), make), E = Math.PI / 2;
  on(POLES.names, () => { const [x, z] = M(POLES.names); iron.tint('#cdd0d0').pipe([x, -0.2, z], [x, 7.4, z], 0.1, 0.075, 10); iron.pipe([x, 7.3, z], [x + 1.5, 7.7, z], 0.05, 0.05, 6); hard.tint('#d9dbda').box(x + 1.3, 7.6, z - 0.14, x + 2, 7.76, z + 0.14); plate(POLES.names, E, -0.95, 0.95, 3.35, 3.95, 'star', 0.12); plate(POLES.names, E, 0.05, 1.45, 2.62, 3.05, 'lawyer', 0.12); });
  on(POLES.blue, () => { const [x, z] = M(POLES.blue); iron.tint('#a9adae').pipe([x, -0.2, z], [x, 3.2, z], 0.035, 0.035, 8); plate(POLES.blue, E, -0.42, 0.42, 2.5, 3.16, 'up'); plate(POLES.blue, E, -0.42, 0.42, 1.86, 2.48, 'zebra'); });
  { const w = new Side(M(KIOSK[0]), M(KIOSK[1])), [x, , z] = w.p(w.l / 2, 0); levelled([names, hard], heightAt(x, z), () => { w.rect(names, 0.25, 1.1, w.l - 0.25, 2.35, 0.14, uv('ads')); w.box(hard.tint('#e9e8e3'), 0.1, 0.1, w.l - 0.1, 1.02, 0, 0.13); }); }

  /* ---- concrete poles, the first one full of rolled up cable, wires along the street and over it ---- */
  const poles: [Pt, number][] = [[POLES.cables, 8.6], ...POLES.next.map((p): [Pt, number] => [p, 7.6])];
  for (const [p, h] of poles) on(p, () => { const [x, z] = M(p); hard.tint('#a9a69c').pipe([x, -0.3, z], [x, h, z], h > 8 ? 0.2 : 0.14, h > 8 ? 0.14 : 0.1, 12, true); iron.tint('#54585b').box(x - 0.6, h - 0.5, z - 0.04, x + 0.6, h - 0.42, z + 0.04); });
  on(POLES.cables, () => { const [x, z] = M(POLES.cables), r = dice(77); iron.tint('#17181a'); for (const [y, a, n] of [[6.6, 0.42, 7], [5.35, 0.36, 6]]) for (let i = 0; i < n; i++) { const R = a * (0.75 + r() * 0.45), ox = 0.2 + r() * 0.12, tilt = (r() - 0.5) * 0.7, at = (t: number): V3 => [x + ox + Math.sin(t) * R * Math.sin(tilt), y + Math.sin(t) * R * Math.cos(tilt) + (r() - 0.5) * 0.02, z + Math.cos(t) * R]; for (let k = 0; k < 12; k++) iron.pipe(at((k / 12) * 6.283), at(((k + 1) / 12) * 6.283), 0.014, 0.014, 4); }
    for (let i = 0; i < 5; i++) iron.pipe([x + 0.19, 1.8 + i * 0.6, z - 0.08 + i * 0.05], [x + 0.17, 7.6, z + 0.1 - i * 0.05], 0.013, 0.013, 4); hard.tint('#c5c8c6').box(x + 0.16, 5.8, z - 0.2, x + 0.4, 6.2, z + 0.2);
    plate(POLES.cables, E, -0.2, 0.2, 1.25, 1.75, 'papers', 0.22); plate(POLES.cables, E - 0.9, -0.19, 0.19, 1.05, 1.6, 'papers', 0.215); plate(POLES.cables, E + 0.9, -0.19, 0.19, 1.2, 1.7, 'papers', 0.215); });
  const top = (i: number, d: number): V3 => { const [x, z] = M(poles[i][0]); return [x + d, heightAt(x, z) + poles[i][1] - 0.4, z]; }, cable = (a: V3, b: V3, sag: number) => { const n = 8, W = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n; i++) wires.pipe(W(i / n), W((i + 1) / n), 0.014, 0.014, 4); }, wires = new Shape(); wires.tint('#1c1e20');
  levelled([wires], 0, () => {
  // In front of Green Hub two iron arms keep them away from its round windows
  const arms = [10.35, -0.3].map((u) => M(hub(u, -1.45))), wall = [9.9, 0.1].map((u) => M(hub(u, 0)));
  for (let i = 1; i < poles.length; i++) for (let k = 0; k < 5; k++) { const d = (k - 2) * 0.24, q = [top(i - 1, d), ...(i === 2 ? arms.map(([x, z], n): V3 => [x, BASE + 8.55 - Math.abs(k - 2) * 0.03, z + (wall[n][1] - z) * k * 0.09]) : []), top(i, d)]; for (let n = 1; n < q.length; n++) cable(q[n - 1], q[n], q.length > 2 ? 0.12 + (k % 3) * 0.08 : 0.7 + (k % 3) * 0.28); }
  arms.forEach(([x, z], n) => wires.pipe([wall[n][0], BASE + 8.5, wall[n][1]], [x, BASE + 8.53, z], 0.03, 0.03, 6));
  { const [x, z] = M([-55, -36]), far: V3 = [x, heightAt(x, z) + 7.8, z]; for (let k = 0; k < 3; k++) cable(top(0, 0), [far[0] + k * 0.3, far[1] - k * 0.35, far[2]], 0.8 + k * 0.2); }
  });

  bend(road, 2); bend(paint, 2); bend(hard, 3); bend(iron, 3); bend(names);
  const map = worn(), pics = boards(); map.wrapS = THREE.RepeatWrapping; map.anisotropy = 8;
  g.add(road.mesh(new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.97, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), false), paint.mesh(new THREE.MeshStandardMaterial({ map: bars(), transparent: true, roughness: 0.85, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), false),
    hard.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })), iron.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 })), wires.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), false), names.mesh(new THREE.MeshStandardMaterial({ map: pics, roughness: 0.6 }), false));
  return g;
}
