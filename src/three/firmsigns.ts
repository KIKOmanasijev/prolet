/** Carts, kiosks and shop fronts that people can own: what stands there never changes, only the cloth, the name and the light do. */
import * as THREE from 'three';
import { COLORS, nameOf, realOf, rivalOf, SPOTS, type FirmTold } from '../../shared/firms.js';
import { OX, OY } from '../../shared/size.js';
import { drawn } from './assets.js';
import { Shape, type V3 } from './shape.js';

const ALL = SPOTS.flatMap((l, kind) => l.map((s, spot) => ({ ...s, kind, spot }))), COLS = 4, ROWS = Math.ceil(ALL.length / COLS), WIDE = 512, HIGH = 96;
let inside: THREE.MeshStandardMaterial | undefined, board: HTMLCanvasElement | undefined, picture: THREE.CanvasTexture | undefined, face: THREE.MeshStandardMaterial | undefined, bulbs: THREE.MeshStandardMaterial | undefined, cloth: THREE.Mesh | undefined, list: FirmTold[] = [], told = ''; const from: [number, number][] = [];
/** The striped cloth: every second stripe has the colour of the place. */
const stripes = (i: number, put: (color: string) => void, n: number) => put(n % 2 ? '#f4efe2' : COLORS[i][0]);

/** Everything that stands there, into a group that is in the picture already. */
export function stand(into: THREE.Group) {
  const wood = new Shape(), tent = new Shape(), names = new Shape(), glow = new Shape(), steel = new Shape(), goods = new Shape(), rooms = new Shape();
  ALL.forEach((s, n) => {
    // u to the right as seen from the front, y up, o out of the front
    const cos = Math.cos(s.a), sin = Math.sin(s.a), at = (u: number, y: number, o: number): V3 => [s.x + OX + u * cos + o * sin, y, s.y + OY - u * sin + o * cos];
    const box = (q: Shape, u0: number, y0: number, o0: number, u1: number, y1: number, o1: number) => { q.sheet(at(u0, y0, o1), at(u1, y0, o1), at(u1, y1, o1), at(u0, y1, o1), 1); q.sheet(at(u1, y0, o0), at(u0, y0, o0), at(u0, y1, o0), at(u1, y1, o0), 1); q.sheet(at(u1, y0, o1), at(u1, y0, o0), at(u1, y1, o0), at(u1, y1, o1), 1); q.sheet(at(u0, y0, o0), at(u0, y0, o1), at(u0, y1, o1), at(u0, y1, o0), 1); q.sheet(at(u0, y1, o1), at(u1, y1, o1), at(u1, y1, o0), at(u0, y1, o0), 1); q.sheet(at(u0, y0, o0), at(u1, y0, o0), at(u1, y0, o1), at(u0, y0, o1), 1); };
    const c = n % COLS, r = Math.floor(n / COLS), plate = (w: number, h: number, y: number, o: number) => { box(wood.tint('#4a3626'), -w / 2 - 0.05, y - 0.05, o - 0.08, w / 2 + 0.05, y + h + 0.05, o - 0.005); names.quad(at(-w / 2, y, o), at(w / 2, y, o), at(w / 2, y + h, o), at(-w / 2, y + h, o), [(c + 0.004) / COLS, 1 - (r + 0.97) / ROWS, (c + 0.996) / COLS, 1 - (r + 0.03) / ROWS]); };
    const awning = (w: number, back: number, front: number, high: number, low: number, parts: number) => { from[n] = [tent.pos.length / 3, 0]; for (let i = 0; i < parts; i++) { const a = -w / 2 + (w * i) / parts, b = a + w / parts; stripes(s.spot % COLORS.length, (t) => tent.tint(t), i); tent.quad(at(a, low, front), at(b, low, front), at(b, high, back), at(a, high, back)); tent.quad(at(b, low - 0.01, front), at(a, low - 0.01, front), at(a, high - 0.01, back), at(b, high - 0.01, back)); tent.quad(at(a, low - 0.17, front), at(b, low - 0.17, front), at(b, low, front), at(a, low, front)); tent.quad(at(b, low - 0.17, front - 0.01), at(a, low - 0.17, front - 0.01), at(a, low, front - 0.01), at(b, low, front - 0.01)); } from[n][1] = tent.pos.length / 3; };
    if (s.kind === 0) { // a cart on two wheels
      box(wood.tint('#9a6d42'), -1.05, 0.42, -0.55, 1.05, 0.95, 0.5); box(wood.tint('#c99a64'), -1.13, 0.95, -0.62, 1.13, 1.01, 0.6); for (const u of [-0.98, 0.98]) for (const o of [-0.5, 0.5]) box(wood.tint('#6b4a2c'), u - 0.035, u < 0 && o < 0 ? 0 : 0.42, o - 0.035, u + 0.035, o > 0 ? 2.12 : 2.42, o + 0.035); for (const u of [-1.1, 1.1]) steel.tint('#2b2d31').pipe(at(u - 0.04, 0.34, 0), at(u + 0.04, 0.34, 0), 0.34, 0.34, 18, true); for (const u of [-1.15, 1.15]) steel.tint('#b9402f').pipe(at(u - 0.02, 0.34, 0), at(u + 0.02, 0.34, 0), 0.12, 0.12, 12, true);
      awning(2.5, -0.68, 0.98, 2.5, 2.08, 8); plate(1.7, 0.34, 0.5, 0.54);
      for (let i = 0; i < 12; i++) { goods.tint(['#c98d4b', '#e6c066', '#a8662c', '#d8453a', '#efe3c4', '#7a4326'][(i + n) % 6]); const u = -0.9 + (i % 6) * 0.36, o = i < 6 ? 0.3 : -0.08, p = at(u, 1.01, o); goods.lathe(p[0], p[1], p[2], i % 2 ? [[0, 0], [0.1, 0], [0.11, 0.05], [0.05, 0.1], [0, 0.11]] : [[0, 0], [0.055, 0], [0.07, 0.17], [0.05, 0.2], [0, 0.21]], 10); } for (let i = 0; i < 7; i++) { const p = at(-1.05 + i * 0.35, 1.86, 0.98); glow.tint('#ffffff').lathe(p[0], p[1] - 0.03, p[2], [[0, 0], [0.035, 0.03], [0, 0.07]], 6); }
    } else if (s.kind === 1) { // a box with a big window
      const wall = ['#3f6f8f', '#7d8f4e', '#a5573c', '#6a5a86'][s.spot % 4]; box(steel.tint('#5a5d63'), -1.35, 0, -1.05, 1.35, 0.12, 1.05); box(wood.tint(wall), -1.3, 0.12, -1, 1.3, 1.02, 0.95); box(wood, -1.3, 1.02, -1, 1.3, 2.35, -0.9); for (const u of [-1.3, 1.18]) box(wood, u, 1.02, -0.9, u + 0.12, 2.35, 0.95); box(wood, -1.3, 2.05, 0.83, 1.3, 2.35, 0.95); box(wood.tint('#d9c7a2'), -1.35, 1.02, 0.6, 1.35, 1.08, 1.12); box(steel.tint('#43464c'), -1.42, 2.35, -1.12, 1.42, 2.46, 1.05);
      box(wood.tint('#caa876'), -1.1, 1.55, -0.88, 1.1, 1.59, -0.6); for (let i = 0; i < 18; i++) { goods.tint(['#d8453a', '#e6b23c', '#3f8f5a', '#3f6fae', '#efe3c4', '#8a4fa0'][(i * 5 + n) % 6]); const u = -1.02 + (i % 9) * 0.25, y = i < 9 ? 1.59 : 1.08, o = i < 9 ? -0.72 : -0.5, h = 0.16 + ((i * 7) % 5) * 0.04; box(goods, u - 0.08, y, o - 0.07, u + 0.08, y + h, o + 0.07); }
      awning(2.7, 0.95, 1.75, 2.32, 2, 8); plate(2.3, 0.42, 2.5, 0.98); glow.tint('#ffffff'); box(glow, -0.9, 2.26, -0.2, 0.9, 2.3, 0.1);
    } else if (realOf(s.kind, s.spot) !== undefined) { from[n] = [tent.pos.length / 3, tent.pos.length / 3]; plate(1.5, 0.28, 1.75, s.kind === 4 ? 0.42 : 0.09); // Prolet and Сетек have their own front: only a plaque
    } else { // a shop that was closed, a café or a big house: cloth, a name and a lamp over the window
      const w = Math.min(3.1, s.w ?? 2.8), wide = (s.w ?? 2.8) - 0.12, top = 2.6; box(wood.tint('#6b4630'), -wide / 2 - 0.03, 0.05, 0, wide / 2 + 0.03, 0.66, 0.09); const out = s.kind > 2 ? 0.055 : 0.02; rooms.quad(at(-wide / 2, 0.64, out), at(wide / 2, 0.64, out), at(wide / 2, top, out), at(-wide / 2, top, out)); steel.tint('#e8e6df'); for (const u of [-wide / 6, wide / 6]) box(steel, u - 0.03, 0.66, 0.01, u + 0.03, top, 0.06); awning(w, 0.06, 0.9, 2.95, 2.62, 8); plate(Math.min(2.7, w - 0.2), 0.46, 3.02, 0.16); steel.tint('#2b2d31'); for (const u of [-w / 4, w / 4]) { steel.pipe(at(u, 3.75, 0.02), at(u, 3.75, 0.42), 0.02, 0.02, 6); const p = at(u, 3.62, 0.42); steel.lathe(p[0], p[1], p[2], [[0.11, 0], [0.05, 0.13], [0, 0.14]], 12); glow.tint('#ffffff').lathe(p[0], p[1] - 0.03, p[2], [[0, 0], [0.05, 0.03], [0, 0.06]], 8); }
    }
  });
  const room = drawn(512, 384, café); inside = new THREE.MeshStandardMaterial({ map: room, emissiveMap: room, emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.25 }); into.add(rooms.mesh(inside, false));
  const map = drawn(WIDE * COLS, HIGH * ROWS, (q) => { board = q.canvas as HTMLCanvasElement; paint(q); }, true, false, true) as THREE.CanvasTexture; picture = map; const plain = (roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness });
  face = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.6 }); bulbs = new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffc061', emissiveIntensity: 0.4 });
  into.add(wood.mesh(plain(0.8)), steel.mesh(plain(0.45, 0.5)), goods.mesh(plain(0.55)), (cloth = tent.mesh(plain(0.9))), names.mesh(face, false), glow.mesh(bulbs, false, false)); (cloth.geometry.attributes.color as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage); into.updateMatrixWorld(true); if (list.length) { told = ''; signs(list); }
}
/** What one sees through the window of an open shop: shelves, a counter, lamps. */
function café(q: CanvasRenderingContext2D) {
  const box = (x: number, y: number, w: number, h: number, c: string) => { q.fillStyle = c; q.fillRect(x, y, w, h); }, back = q.createLinearGradient(0, 0, 0, 384); back.addColorStop(0, '#5a3d2a'); back.addColorStop(0.6, '#a57a4e'); back.addColorStop(1, '#4a3222'); q.fillStyle = back; q.fillRect(0, 0, 512, 384);
  for (const y of [120, 172, 224]) { box(24, y, 464, 7, '#3a261a'); for (let x = 32, i = y; x < 470; i += 3) { const w = 10 + ((i * 13) % 12), h = 18 + ((i * 29) % 20); box(x, y - h, w, h, ['#e9e2d2', '#a8282a', '#2c6a45', '#e0b02e', '#c98d4b', '#2f5488', '#7a4326'][(i * 5) % 7]); box(x + 2, y - h + 3, 2, h - 6, 'rgba(255,255,255,.35)'); x += w + 5; } }
  box(0, 268, 512, 14, '#d9b98a'); box(0, 282, 512, 102, '#6b4630'); for (let x = 0; x < 512; x += 43) box(x, 286, 3, 98, '#54361f'); box(330, 216, 92, 54, '#b9bcc0'); box(338, 224, 76, 14, '#43464c'); for (const x of [352, 390]) box(x, 244, 12, 18, '#2b2d31');
  for (let i = 0; i < 5; i++) { box(60 + i * 38, 252, 26, 16, '#fdf8ea'); box(66 + i * 38, 256, 14, 4, '#7a4326'); }
  for (const x of [96, 256, 416]) { box(x - 1, 0, 3, 44, '#1d1d1f'); const g = q.createRadialGradient(x, 62, 4, x, 62, 90); g.addColorStop(0, 'rgba(255,226,160,.95)'); g.addColorStop(0.2, 'rgba(255,206,120,.55)'); g.addColorStop(1, 'rgba(255,190,90,0)'); q.fillStyle = g; q.fillRect(x - 90, 0, 180, 160); box(x - 16, 42, 32, 10, '#2b2d31'); }
}
function paint(q: CanvasRenderingContext2D) {
  ALL.forEach((s, n) => {
    const o = list.find((f) => f.kind === s.kind && f.spot === s.spot), [bg, fg] = COLORS[o?.col ?? s.spot % COLORS.length], text = o && o.name >= 0 ? nameOf(o.name) : rivalOf(s.kind, s.spot).name, x = (n % COLS) * WIDE, y = Math.floor(n / COLS) * HIGH;
    q.fillStyle = bg; q.fillRect(x, y, WIDE, HIGH); q.strokeStyle = fg; q.lineWidth = 4; q.strokeRect(x + 7, y + 7, WIDE - 14, HIGH - 14); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = "700 50px 'Rubik Variable', Arial, sans-serif"; q.fillText(text, x + WIDE / 2, y + HIGH / 2 + 3, WIDE - 44);
  });
}
/** Somebody bought one, or gave it another name. */
export function signs(l: FirmTold[]) {
  list = l; const now = JSON.stringify(l.map((f) => [f.kind, f.spot, f.name, f.col])); if (!board || !picture || !cloth || now === told) return; told = now; paint(board.getContext('2d')!); picture.needsUpdate = true;
  const col = cloth.geometry.attributes.color as THREE.BufferAttribute, c = new THREE.Color(); ALL.forEach((s, n) => { const o = l.find((f) => f.kind === s.kind && f.spot === s.spot); if (!o) return; for (let i = from[n][0]; i < from[n][1]; i++) { stripes(o.col, (t) => c.set(t), Math.floor((i - from[n][0]) / 16)); col.setXYZ(i, c.r, c.g, c.b); } }); col.needsUpdate = true;
}
/** Every picture: lamps go on when it gets dark. */
export function light(night: number) { if (face) face.emissiveIntensity = 0.55 * night; if (inside) inside.emissiveIntensity = 0.3 + 0.45 * night; if (bulbs) bulbs.emissiveIntensity = 0.4 + 3 * night; }
