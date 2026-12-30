/**
 * The Peugeot 408 of 2024, front towards -z: a white one of the police, as they got them in December 2025, and a white GT with a black roof.
 * 4.69 m long, 1.85 wide, 1.48 high, 2.79 between the axles. One picture holds both sides, front, back, top and a wheel.
 * No page needed to build it: art/peugeot.ts makes the pictures of the map view from the same car.
 */
import { APP } from '../site.js';
import { Shape, type V3 } from './shape.js';

export type Model = 'police' | 'gt';
type Curve = [number, number][];
type Ctx = CanvasRenderingContext2D;
const L = 2.345, FC = -2.02, RC = 2.05, ARCH = 0.425, RING = 0.075;
export const AXLES = [-1.42, 1.37], WY = 0.355;

/* ---- lines of the body ---- */
/** Through all points, smooth, without swinging over. */
export function curve(p: Curve) {
  const n = p.length, d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (x: number) => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, u = 1 - t;
    return p[i][1] * (1 + 2 * t) * u * u + p[i + 1][1] * (3 - 2 * t) * t * t + h * (m[i] * t * u * u - m[i + 1] * t * t * u);
  };
}
const wide = curve([[FC, 0.845], [-1.75, 0.898], [-1.42, 0.922], [-0.9, 0.905], [0, 0.895], [0.9, 0.905], [1.37, 0.924], [1.8, 0.905], [RC, 0.862]]);
const swell = curve([[0.15, 0.93], [0.3, 0.975], [0.52, 0.998], [0.7, 0.985], [0.88, 0.992], [0.97, 0.98], [1.04, 0.955], [1.14, 0.925]]);
const belt = curve([[FC, 0.862], [-1.5, 0.965], [-0.9, 1.03], [0, 1.045], [1, 1.075], [1.6, 1.115], [RC, 1.095]]);
const shoulder = (z: number) => wide(z) * swell(belt(z));
const railY = curve([[-0.92, belt(-0.92)], [-0.6, 1.17], [-0.2, 1.33], [0.1, 1.398], [0.5, 1.422], [0.9, 1.4], [1.3, 1.322], [1.6, 1.238], [1.9, 1.135], [RC, belt(RC)]]);
const railX = curve([[-0.92, shoulder(-0.92)], [-0.6, 0.765], [-0.2, 0.668], [0.1, 0.628], [0.5, 0.612], [0.9, 0.615], [1.3, 0.635], [1.6, 0.675], [1.9, 0.76], [RC, shoulder(RC)]]);
const ridge = curve([[-2.3, 0.885], [-2.1, 0.94], [-1.6, 1.015], [-1.0, 1.085], [-0.9, 1.105], [-0.6, 1.225], [-0.15, 1.39], [0.2, 1.462], [0.6, 1.478], [1, 1.452], [1.4, 1.372], [1.58, 1.318], [2.0, 1.14], [2.08, 1.128], [2.2, 1.142]]);
const inCab = (z: number) => z > -0.92 && z < RC;
/** The side at a height: the body below the belt, leaning in above it. */
const side = (z: number, y: number): V3 => { const b = belt(z); if (y <= b || !inCab(z)) return [wide(z) * swell(y), y, z]; const t = Math.min(1, (y - b) / Math.max(0.001, railY(z) - b)); return [shoulder(z) + (railX(z) - shoulder(z)) * t + Math.sin(t * Math.PI) * 0.012, y, z]; };
/** Bonnet, windscreen, roof and rear window: u from the middle (0) to the edge (1). */
const top = (z: number, u: number): V3 => {
  const x = inCab(z) ? railX(z) : shoulder(z), y = inCab(z) ? railY(z) : belt(z), a = Math.abs(u), hood = z < -0.95 ? 0.012 * Math.exp(-(((a - 0.62) / 0.09) ** 2)) * Math.min(1, (-0.95 - z) * 4) : 0;
  return [u * x, y + (ridge(z) - y) * (1 - a ** 2.4) + hood, z];
};
const noseZ = curve([[0.18, -2.24], [0.3, -2.345], [0.5, -2.34], [0.58, -2.325], [0.8, -2.315], [0.9, -2.29]]), tailZ = curve([[0.2, 2.2], [0.34, 2.335], [0.56, 2.345], [0.62, 2.29], [0.78, 2.23], [0.96, 2.215], [1.04, 2.225], [1.12, 2.19], [1.15, 2.175]]);
const nose = (u: number, y: number): V3 => { const z = noseZ(y); return [u * wide(FC) * swell(y), y, z + (FC - z) * Math.abs(u) ** 2.8]; };
const tail = (u: number, y: number): V3 => { const z = tailZ(y); return [u * wide(RC) * swell(y), y, z + (RC - z) * Math.abs(u) ** 3.6]; };

/* ---- the picture ---- */
const K = 2048 / (2 * L), F = 1024 / 1.76, T = 300;
export const SHEET = { w: 2048, h: 2416 };
const ROW = { left: 0, right: 656, front: 1312, back: 1312, top: 1900 };
const map = {
  side: (s: number) => ([, y, z]: V3): [number, number] => [(s < 0 ? z + L : L - z) * K, (s < 0 ? ROW.left : ROW.right) + 650 - y * K],
  front: ([x, y]: V3): [number, number] => [512 - x * F, ROW.front + (0.95 - y) * F],
  back: ([x, y]: V3): [number, number] => [1024 + 512 + x * F, ROW.back + (1.17 - y) * F],
  top: ([x, , z]: V3): [number, number] => [(z + L) * T, ROW.top + 256 - x * T],
};
const FONT = '"Arial", "Helvetica Neue", "Liberation Sans", "DejaVu Sans", sans-serif';

/** The arms on the doors: a dark shield with a gold edge. */
function badge(c: Ctx, x: number, y: number, h: number) {
  const w = h * 0.84, path = (k: number) => { const a = (w / 2) * k, b = (h / 2) * k; c.beginPath(); c.moveTo(x - a, y - b * 0.8); c.quadraticCurveTo(x - a * 0.5, y - b * 0.82, x, y - b); c.quadraticCurveTo(x + a * 0.5, y - b * 0.82, x + a, y - b * 0.8); c.quadraticCurveTo(x + a * 1.05, y + b * 0.35, x, y + b); c.quadraticCurveTo(x - a * 1.05, y + b * 0.35, x - a, y - b * 0.8); c.closePath(); };
  c.fillStyle = '#1b2050'; path(1); c.fill(); c.strokeStyle = '#c9803a'; c.lineWidth = h * 0.028; path(0.9); c.stroke();
  c.fillStyle = '#f1f2f6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.145}px ${FONT}`; c.fillText('ПОЛИЦИЈА', x, y - h * 0.2, w * 0.74); c.font = `700 ${h * 0.125}px ${FONT}`; c.fillText('POLICE', x, y - h * 0.05, w * 0.62);
  c.fillStyle = '#c8452f'; c.beginPath(); c.arc(x, y + h * 0.19, h * 0.115, 0, 7); c.fill(); c.fillStyle = '#e9c34a'; c.beginPath(); c.arc(x, y + h * 0.17, h * 0.06, 0, 7); c.fill(); c.fillStyle = '#e8ecf4'; c.beginPath(); c.moveTo(x - h * 0.1, y + h * 0.24); c.lineTo(x, y + h * 0.16); c.lineTo(x + h * 0.1, y + h * 0.24); c.closePath(); c.fill();
}
/** The lion's head of the maker, on its shield. */
export function lion(c: Ctx, x: number, y: number, h: number, metal = '#c9ced3', flip = 1) {
  if (APP) { c.save(); c.translate(x, y); c.scale(h / 100, h / 100); c.fillStyle = metal; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.fill(); c.fillStyle = '#2f7d38'; c.beginPath(); c.arc(0, 0, 38, 0, 7); c.fill(); c.strokeStyle = '#f4f4f0'; c.lineWidth = 11; c.beginPath(); c.moveTo(-18, 20); c.lineTo(-18, -20); c.lineTo(18, -20); c.lineTo(18, 20); c.stroke(); c.restore(); return; } // our own sign, see badges.ts
  c.save(); c.translate(x, y); c.scale((h / 100) * flip, h / 100);
  c.beginPath(); c.moveTo(-40, -40); c.quadraticCurveTo(0, -56, 40, -40); c.quadraticCurveTo(44, 18, 0, 50); c.quadraticCurveTo(-44, 18, -40, -40); c.closePath(); c.fillStyle = '#0c0d0f'; c.fill(); c.strokeStyle = metal; c.lineWidth = 5; c.stroke();
  c.fillStyle = metal; c.beginPath(); for (const [i, [a, b]] of ([[-24, -14], [-12, -30], [6, -33], [20, -24], [27, -8], [22, 6], [25, 18], [12, 32], [0, 40], [2, 24], [-8, 16], [-20, 14], [-13, 6], [-26, 0]] as const).entries()) if (i) c.lineTo(a, b); else c.moveTo(a, b); c.closePath(); c.fill();
  c.strokeStyle = '#0c0d0f'; c.lineWidth = 3.4; for (const [a, b, d, e] of [[-2, -30, 12, -8], [10, -30, 19, 2], [-6, -18, 6, 2], [4, 2, 14, 22], [-16, -8, -8, -10]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
  c.restore();
}
export const poly = (c: Ctx, at: (a: number, b: number) => [number, number], p: Curve, fill: string | CanvasGradient) => { c.beginPath(); p.forEach(([a, b], i) => { const [x, y] = at(a, b); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.fillStyle = fill; c.fill(); };
export const line = (c: Ctx, at: (a: number, b: number) => [number, number], p: Curve, w: number, color: string) => { c.beginPath(); p.forEach(([a, b], i) => { const [x, y] = at(a, b); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.strokeStyle = color; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
function plate(c: Ctx, x: number, y: number, w: number, police: boolean) {
  const h = w * 0.215, box = (a: number, b: number, d: number, e: number, f: string) => { c.fillStyle = f; c.fillRect(a, b, d, e); };
  box(x - w / 2 - 5, y - h / 2 - 5, w + 10, h + 10, '#111214'); box(x - w / 2, y - h / 2, w, h, '#f4f4f1'); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (police) { box(x - w / 2, y - h / 2, w, h * 0.16, '#c8202a'); box(x - w / 2, y + h * 0.34, w, h * 0.16, '#c8202a'); c.fillStyle = '#c8202a'; c.font = `700 ${h * 0.66}px ${FONT}`; c.fillText('ПОЛИЦИЈА', x, y + h * 0.02, w * 0.9); }
  else { box(x - w / 2, y - h / 2, w * 0.09, h, '#1c3f94'); c.fillStyle = '#17181a'; c.font = `700 ${h * 0.82}px ${FONT}`; c.fillText('KO 1580 AC', x + w * 0.045, y + h * 0.05, w * 0.84); }
}

/** The whole picture; c is SHEET large. */
export function paint(c: Ctx, model: Model) {
  const police = model === 'police', body = police ? '#eceef0' : '#f1f2f2', gap = '#8b9096', glow = (a: number) => `rgba(255,255,255,${a})`, dark = '#0b0c0e';
  c.fillStyle = body; c.fillRect(0, 0, SHEET.w, SHEET.h);

  /* ---- both sides, windows too ---- */
  for (const s of [-1, 1]) {
    const m = map.side(s), at = (z: number, y: number): [number, number] => m([0, y, z]), [, y0] = at(0, 1.488);
    c.save(); c.beginPath(); c.rect(0, y0, 2048, 654); c.clip();
    // Light on the shoulder, shade under it
    const g = c.createLinearGradient(0, at(0, 1.05)[1], 0, at(0, 0.3)[1]), d = 0.1; g.addColorStop(0, glow(0.12)); g.addColorStop(0.16, glow(0.4)); g.addColorStop(0.24, `rgba(0,0,0,${d * 0.4})`); g.addColorStop(0.62, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${d})`); c.fillStyle = g; c.fillRect(0, at(0, 1.05)[1], 2048, at(0, 0.3)[1] - at(0, 1.05)[1]);
    line(c, at, [[-0.7, 0.44], [0.1, 0.52], [0.86, 0.44]], 5, 'rgba(90,96,104,.35)');
    // Glass: darker at the back, frames in black
    const G: Curve = [[-1.0, 0.99], [-0.9, 1.02], [0, 1.036], [1, 1.062], [1.25, 1.08], [1.75, 1.2], [1.4, 1.36], [0.9, 1.46], [0.3, 1.48], [-0.2, 1.46], [-0.75, 1.2]];
    const v = c.createLinearGradient(0, at(0, 1.42)[1], 0, at(0, 1.03)[1]); v.addColorStop(0, '#11171b'); v.addColorStop(0.55, '#27323a'); v.addColorStop(1, '#0d1114');
    c.save(); c.beginPath(); G.forEach(([z, y], i) => { const p = at(z, y); if (i) c.lineTo(...p); else c.moveTo(...p); }); c.closePath(); c.clip(); c.fillStyle = v; c.fillRect(0, y0, 2048, 300);
    for (const z of [-0.02, 0.86]) { poly(c, at, [[z - 0.11, 1.0], [z - 0.1, 1.2], [z - 0.02, 1.3], [z + 0.12, 1.29], [z + 0.14, 1.18], [z + 0.1, 1.0]], 'rgba(3,4,6,.75)'); } // seats
    poly(c, at, [[0.2, 1.0], [1.8, 1.0], [1.8, 1.5], [0.2, 1.5]], 'rgba(4,6,8,.5)');
    c.restore();
    line(c, at, [[-0.8, 1.05], [0, 1.053], [1, 1.083], [1.25, 1.1], [1.7, 1.2]], 9, dark);
    poly(c, at, [[0.13, 1.03], [0.27, 1.03], [0.24, 1.46], [0.12, 1.46]], dark); poly(c, at, [[1.1, 1.05], [1.15, 1.05], [1.02, 1.42], [0.98, 1.42]], dark); poly(c, at, [[-0.8, 1.03], [-0.5, 1.03], [-0.52, 1.19], [-0.6, 1.16]], dark);
    if (!police) { // black roof; the line above the windows stays bright
      line(c, at, [[-0.8, 1.05], [0, 1.053], [1, 1.083], [1.25, 1.1], [1.7, 1.2]], 3, '#8d959b');
    }
    // Joints of the doors, the cap of the tank, handles
    const W = 3.2; line(c, at, [[-0.62, 1.03], [-0.66, 0.9], [-0.7, 0.62], [-0.68, 0.3]], W, gap); line(c, at, [[0.21, 1.04], [0.23, 0.8], [0.2, 0.3]], W, gap); line(c, at, [[1.2, 1.08], [1.2, 1.0], [1.08, 0.86], [0.93, 0.7], [0.88, 0.5], [0.87, 0.3]], W, gap); line(c, at, [[-0.68, 0.3], [0.87, 0.3]], W, gap);
    line(c, at, [[-0.95, 1.02], [-1.2, 0.985], [-1.72, 0.885]], W, gap); line(c, at, [[1.86, 0.62], [1.84, 0.8], [1.95, 0.96]], W * 0.8, gap);
    if (s > 0) { c.strokeStyle = gap; c.lineWidth = 2.6; const [x, y] = at(1.62, 0.99); c.strokeRect(x - 34, y - 26, 68, 62); }
    for (const z of [0.04, 0.93]) { const [x, y] = at(z, 0.925); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y, 45, 17, 0, 0, 7); c.fill(); }
    // The ends of the lamps, front and back
    poly(c, at, [[-1.7, 0.825], [-1.86, 0.835], [-2.1, 0.83], [-2.1, 0.68], [-1.96, 0.7]], dark); poly(c, at, [[-1.8, 0.81], [-2.1, 0.815], [-2.1, 0.74], [-1.94, 0.755]], '#b9c6cf'); line(c, at, [[-1.76, 0.822], [-2.1, 0.826]], 5, '#f6fbff');
    poly(c, at, [[1.7, 1.045], [1.85, 1.07], [2.2, 1.07], [2.2, 0.965], [1.95, 0.965]], dark); for (const q of [0, 1, 2]) line(c, at, [[1.83 + q * 0.09, 1.052], [1.89 + q * 0.09, 0.985]], 8, '#d5161c');
    if (police) {
      c.save(); const [x, y] = at(0.28, 0.655); c.fillStyle = '#1d2a86'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 78px ${FONT}`; [...'ПОЛИЦИЈА'].forEach((l, i) => c.fillText(l, x + (i - 3.5) * 74, y)); c.restore();
      const b = at(-0.5, 0.72); badge(c, b[0], b[1], 104);
    } else lion(c, ...at(-0.53, 0.86), 62, '#aab2b8', s);
    c.restore();
  }

  /* ---- the front ---- */
  {
    const at = (x: number, y: number) => map.front([x, y, 0]), both = (p: Curve, f: string) => { for (const s of [-1, 1]) poly(c, at, p.map(([x, y]) => [x * s, y]), f); };
    c.save(); c.beginPath(); c.rect(0, ROW.front, 1024, 560); c.clip();
    line(c, at, [[-0.8, 0.868], [-0.4, 0.862], [0, 0.858], [0.4, 0.862], [0.8, 0.868]], 3, gap);
    // The grille: rows of short bars that thin out into the paint
    poly(c, at, [[-0.5, 0.815], [0.5, 0.815], [0.6, 0.7], [0.42, 0.545], [-0.42, 0.545], [-0.6, 0.7]], '#0d0e10');
    c.fillStyle = police ? '#8d949a' : '#d3d7da'; for (let j = 0; j < 9; j++) for (let i = -17; i <= 17; i++) { const y = 0.802 - j * 0.029, half = j < 4 ? 0.51 + j * 0.026 : 0.6 - (j - 4) * 0.036, x = (i + (j % 2) / 2) * 0.0345, e = Math.abs(x) / half; if (e > 0.97) continue; const [X, Y] = at(x, y), h = 9 + e * 5, w = 2 + e * e * 7; c.fillRect(X - w / 2, Y - h / 2, w, h); }
    lion(c, ...at(0, 0.69), 92, '#dfe4e8');
    // Lower opening, corners, lip
    both([[0.56, 0.6], [0.72, 0.62], [0.9, 0.56], [0.9, 0.34], [0.66, 0.36]], '#101113'); for (let q = 0; q < 6; q++) for (const s of [-1, 1]) line(c, at, [[0.62 * s, 0.56 - q * 0.033], [0.88 * s, 0.54 - q * 0.033]], 2, '#25272b');
    poly(c, at, [[-0.56, 0.49], [0.56, 0.49], [0.62, 0.3], [-0.62, 0.3]], '#0e0f11'); c.strokeStyle = '#26292c'; c.lineWidth = 2; for (let q = 0; q < 6; q++) line(c, at, [[-0.57, 0.47 - q * 0.03], [0.57, 0.47 - q * 0.03]], 2, '#26292c');
    poly(c, at, [[-1, 0.3], [1, 0.3], [1, 0.1], [-1, 0.1]], '#17181a'); poly(c, at, [[-0.62, 0.3], [-0.9, 0.36], [-0.9, 0.1], [0.9, 0.1], [0.9, 0.36], [0.62, 0.3]], '#17181a');
    // Lamps: slim, with the fang below
    both([[0.5, 0.79], [0.9, 0.84], [0.9, 0.7], [0.62, 0.7]], dark); both([[0.6, 0.775], [0.9, 0.815], [0.9, 0.735], [0.65, 0.722]], '#a8b6c0');
    for (const s of [-1, 1]) { for (const x of [0.66, 0.73, 0.8]) { const [X, Y] = at(x * s, 0.755); const g = c.createRadialGradient(X, Y, 1, X, Y, 19); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#dbe6ee'); g.addColorStop(1, '#59646c'); c.fillStyle = g; c.fillRect(X - 17, Y - 14, 34, 28); } line(c, at, [[0.56 * s, 0.797], [0.9 * s, 0.832]], 6, '#f8fcff'); line(c, at, [[0.79 * s, 0.72], [0.72 * s, 0.56], [0.67 * s, 0.4]], 21, dark); line(c, at, [[0.785 * s, 0.715], [0.722 * s, 0.56], [0.68 * s, 0.42]], 9, '#f4fafd'); }
    plate(c, ...at(0, 0.415), 0.52 * F, police); c.restore();
  }

  /* ---- the back ---- */
  {
    const at = (x: number, y: number) => map.back([x, y, 0]);
    c.save(); c.beginPath(); c.rect(1024, ROW.back, 1024, 584); c.clip();
    line(c, at, [[-0.68, 0.96], [-0.64, 0.64], [-0.5, 0.6], [0.5, 0.6], [0.64, 0.64], [0.68, 0.96]], 3, gap);
    poly(c, at, [[-0.9, 1.07], [0.9, 1.07], [0.9, 0.965], [0.4, 0.975], [0, 0.985], [-0.4, 0.975], [-0.9, 0.965]], '#0a0b0d'); line(c, at, [[-0.88, 1.066], [0.88, 1.066]], 2, '#3a3e44');
    for (const s of [-1, 1]) for (const q of [0, 1, 2]) { const x = (0.52 + q * 0.105) * s; poly(c, at, [[x, 1.055], [x + 0.045 * s, 1.055], [x + 0.095 * s, 0.98], [x + 0.055 * s, 0.98]], '#e01a20'); line(c, at, [[x + 0.025 * s, 1.045], [x + 0.072 * s, 0.988]], 4, '#ff7d72'); }
    lion(c, ...at(0, 1.02), 62, '#dfe4e8');
    poly(c, at, [[-0.33, 0.83], [0.33, 0.83], [0.31, 0.665], [-0.31, 0.665]], '#d3d6d9'); plate(c, ...at(0, 0.745), 0.52 * F, police);
    c.textBaseline = 'middle'; c.textAlign = 'center'; if (police) { c.fillStyle = '#1d2a86'; c.font = `700 40px ${FONT}`; [...'ПОЛИЦИЈА'].forEach((l, i) => { const [x, y] = at((i - 3.5) * 0.085, 0.9); c.fillText(l, x, y); }); const b = at(-0.52, 0.86); badge(c, b[0], b[1], 74); }
    c.fillStyle = '#5e646a'; c.font = `700 25px ${FONT}`; c.fillText('408', ...at(-0.5, 0.7)); if (!police) c.fillText('GT', ...at(0.52, 0.7));
    // The dark bumper climbs at the corners
    poly(c, at, [[-1, 0.7], [-0.74, 0.64], [-0.6, 0.6], [0.6, 0.6], [0.74, 0.64], [1, 0.7], [1, 0.1], [-1, 0.1]], '#1d1f22'); poly(c, at, [[-0.5, 0.52], [0.5, 0.52], [0.44, 0.4], [-0.44, 0.4]], '#121315'); poly(c, at, [[-0.62, 0.36], [0.62, 0.36], [0.54, 0.24], [-0.54, 0.24]], '#2c2f33');
    for (const s of [-1, 1]) poly(c, at, [[0.66 * s, 0.52], [0.78 * s, 0.5], [0.83 * s, 0.4], [0.75 * s, 0.4]], '#b3151a');
    c.restore();
  }

  /* ---- from above: bonnet, windscreen, roof, rear window ---- */
  {
    const at = (z: number, x: number) => map.top([x, 0, z]);
    c.save(); c.beginPath(); c.rect(0, ROW.top, 1410, 512); c.clip();
    if (!police) poly(c, at, [[-0.2, -0.9], [-0.2, 0.9], [1.5, 0.9], [1.5, -0.9]], '#0a0c0e');
    for (const s of [-1, 1]) line(c, at, [[-2.3, 0.7 * s], [-1.9, 0.76 * s], [-1.0, 0.78 * s]], 2.4, gap);
    const w = c.createLinearGradient(at(-1.02, 0)[0], 0, at(-0.08, 0)[0], 0); w.addColorStop(0, '#0a0c0e'); w.addColorStop(0.12, '#26323a'); w.addColorStop(0.8, '#182026'); w.addColorStop(1, '#07090b');
    c.fillStyle = w; c.fillRect(at(-1.02, 0)[0], ROW.top, 0.9 * T, 512); c.fillStyle = '#07090b'; c.fillRect(at(-0.3, 0)[0], at(0, 0.09)[1], 0.18 * T, 0.18 * T);
    const [ax] = at(1.58, 0), r = c.createLinearGradient(ax, 0, ax + 0.45 * T, 0); r.addColorStop(0, '#07090b'); r.addColorStop(0.4, '#1c252b'); r.addColorStop(1, '#0a0c0e'); c.fillStyle = r; c.fillRect(ax, ROW.top, 0.45 * T, 512); c.strokeStyle = 'rgba(120,90,60,.35)'; c.lineWidth = 1; for (let q = 1; q < 9; q++) { c.beginPath(); c.moveTo(ax + q * 14, ROW.top + 80); c.lineTo(ax + q * 14, ROW.top + 432); c.stroke(); }
    if (police) { const [x, y] = at(-1.62, 0); c.save(); c.translate(x, y); c.rotate(Math.PI / 2); badge(c, 0, 0, 148); c.restore(); }
    c.restore();
  }

  /* ---- a wheel ---- */
  {
    const X = 1664, Y = ROW.top + 256, R = 250; c.save(); c.beginPath(); c.arc(X, Y, R + 6, 0, 7); c.clip(); c.fillStyle = '#0b0c0d'; c.fillRect(X - 256, Y - 256, 512, 512);
    c.fillStyle = '#3c4044'; c.beginPath(); c.arc(X, Y, R * 0.66, 0, 7); c.fill(); c.fillStyle = '#25282b'; c.beginPath(); c.arc(X, Y, R * 0.4, 0, 7); c.fill(); // brake disc
    for (let k = 0; k < 5; k++) {
      c.save(); c.translate(X, Y); c.rotate((k * Math.PI * 2) / 5);
      if (police) for (const s of [-1, 1]) { c.fillStyle = '#121315'; c.beginPath(); c.moveTo(s * 10, 0); c.lineTo(s * 22, -R * 0.96); c.lineTo(s * 88, -R * 0.94); c.lineTo(s * 40, 0); c.fill(); c.fillStyle = '#c4c9cd'; c.beginPath(); c.moveTo(s * 22, -R * 0.2); c.lineTo(s * 36, -R * 0.95); c.lineTo(s * 70, -R * 0.93); c.lineTo(s * 34, -R * 0.2); c.fill(); }
      else { c.fillStyle = '#17191b'; c.beginPath(); c.moveTo(-44, 0); c.lineTo(-20, -R * 0.97); c.lineTo(118, -R * 0.88); c.lineTo(52, 0); c.fill(); c.fillStyle = '#c4c9cd'; c.beginPath(); c.moveTo(-18, -R * 0.96); c.lineTo(22, -R * 0.97); c.lineTo(40, -R * 0.3); c.lineTo(22, -R * 0.26); c.fill(); c.fillStyle = '#7d8388'; c.beginPath(); c.moveTo(80, -R * 0.93); c.lineTo(118, -R * 0.88); c.lineTo(96, -R * 0.62); c.fill(); }
      c.restore();
    }
    c.strokeStyle = '#9da3a8'; c.lineWidth = 9; c.beginPath(); c.arc(X, Y, R - 5, 0, 7); c.stroke(); c.strokeStyle = '#17181a'; c.lineWidth = 8; c.beginPath(); c.arc(X, Y, R - 15, 0, 7); c.stroke();
    c.fillStyle = '#141517'; c.beginPath(); c.arc(X, Y, 42, 0, 7); c.fill(); lion(c, X, Y, 46); c.restore();
  }
}

/* ---- the shape ---- */
/** matte: the plastic of the bumpers, with the same picture as the paint. */
export interface Parts { paint: Shape; matte: Shape; glass: Shape; black: Shape; shine: Shape; lamps: Shape }
export function peugeot(model: Model): Parts {
  const paint_ = new Shape(), matte = new Shape(), glass = new Shape(), black = new Shape(), shine = new Shape(), lamps = new Shape();
  /** A net of quads; uv from the picture. `out` tells which way it looks, so that no corner order has to be thought about. */
  const net = (s: Shape, nu: number, nv: number, at: (i: number, j: number) => V3, out: (p: V3) => V3, uv?: (p: V3) => [number, number]) => {
    const p = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => at(i / nu, j / nv)));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      let q: V3[] = [p[i][j], p[i + 1][j], p[i + 1][j + 1], p[i][j + 1]]; const [a, b, d, e] = q, x = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], y = [e[0] - b[0], e[1] - b[1], e[2] - b[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      if (Math.hypot(...n) < 2e-6) continue; const o = out(a); if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) q = [q[1], q[0], q[3], q[2]];
      s.quad(q[0], q[1], q[2], q[3]); if (uv) s.uv.splice(-8, 8, ...q.flatMap((v) => { const [X, Y] = uv(v); return [X / SHEET.w, 1 - Y / SHEET.h]; }));
    }
  };
  const mix = (a: number, b: number, t: number) => a + (b - a) * t, plain = () => map.top([0.3, 0, -1.25]), hug = (z: number) => 0.012 * Math.min(1, (z - FC) / 0.06, (RC - z) / 0.06);

  /* Along the car in pieces, so that the round openings for the wheels stay sharp */
  const cuts = [FC, AXLES[0] - ARCH, AXLES[0] + ARCH, AXLES[1] - ARCH, AXLES[1] + ARCH, RC];
  const base = curve([[FC, 0.34], [-1.87, 0.32], [-0.9, 0.33], [0.9, 0.37], [1.83, 0.5], [RC, 0.68]]);
  for (let k = 0; k < 5; k++) {
    const arch = k % 2 ? AXLES[(k - 1) / 2] : 0, n = k === 2 ? 34 : k % 2 ? 26 : 8, zAt = (t: number) => (k % 2 ? arch - ARCH * Math.cos(t * Math.PI) : mix(cuts[k], cuts[k + 1], t));
    const low = (t: number, z: number) => (k % 2 ? WY + Math.sqrt(Math.max(0, ARCH * ARCH - (z - arch) ** 2)) : k === 2 ? 0.2 : 0.21);
    const trim = (z: number) => { let y = base(z); for (const a of AXLES) { const d = Math.abs(z - a), r = ARCH + RING; if (d < r) y = Math.max(y, WY + Math.sqrt(r * r - d * d)); } return y; };
    for (const s of [-1, 1]) {
      const out = (): V3 => [s, 0, 0], uv = map.side(s), put = ([x, y, z]: V3, o = 0): V3 => [s * (x + o), y, z];
      black.tint('#1c1e20'); net(black, n, 3, (i, j) => { const z = zAt(i); return put(side(z, mix(low(i, z), trim(z), j)), hug(z)); }, out);
      net(black, n, 1, (i, j) => { const z = zAt(i); return put(side(z, trim(z)), hug(z) * (1 - j)); }, (): V3 => [0, 1, 0]);
      net(paint_, n, 12, (i, j) => { const z = zAt(i), y = mix(trim(z) - 0.004, belt(z), j); return put(side(z, y)); }, out, uv);
      if (k % 2) { black.tint('#0c0d0e'); net(black, 18, 1, (i, j) => { const a = i * Math.PI; return [s * mix(0.6, 0.9, j), WY + Math.sin(a) * ARCH, arch - Math.cos(a) * ARCH]; }, (p) => [0, WY - p[1], arch - p[2]]); }
    }
  }
  // Above the belt: frame, glass, roof edge
  const wb = (z: number) => Math.min(railY(z), belt(z) + 0.012 + Math.max(0, z - 1.25) * 0.16), wt = (z: number) => Math.max(wb(z), railY(z) - 0.045);
  for (const s of [-1, 1]) for (const [shape, a, b, rows, o] of [[paint_, belt, wb, 1, 0], [glass, wb, wt, 5, -0.004], [paint_, wt, railY, 2, 0]] as const)
    net(shape, 64, rows, (i, j) => { const z = mix(-0.92, RC, i), [x, y] = side(z, mix(a(z), b(z), j)); return [s * (x + o), y, z]; }, () => [s, 0.2, 0], shape === paint_ && a === wt ? plain : map.side(s));

  /* Front, back and everything seen from above */
  const upY = (): V3 => [0, 1, 0], zn = (u: number) => { const z = noseZ(0.9); return z + (FC - z) * Math.abs(u) ** 2.8; }, zt = (u: number) => 2.175 + (RC - 2.175) * Math.abs(u) ** 3.6;
  const lip = (z: number, u: number): V3 => { const c = Math.min(RC, Math.max(FC, z)), p = top(c, u); p[2] = z; p[1] += (ridge(z) - ridge(c)) * (1 - Math.abs(u) ** 2.4); return p; };
  net(matte, 40, 3, (i, j) => nose(i * 2 - 1, mix(0.19, 0.3, j)), () => [0, 0, -1], map.front); net(matte, 40, 9, (i, j) => tail(i * 2 - 1, mix(0.21, 0.595, j)), () => [0, 0, 1], map.back);
  net(paint_, 40, 15, (i, j) => { const u = i * 2 - 1, y = mix(0.3, lip(zn(u), u)[1], j), p = nose(u, y); return j === 1 ? [p[0], y, zn(u)] : p; }, () => [0, 0, -1], map.front);
  net(paint_, 40, 12, (i, j) => { const u = i * 2 - 1, y = mix(0.595, lip(zt(u), u)[1], j), p = tail(u, y); return j === 1 ? [p[0], y, zt(u)] : p; }, () => [0, 0, 1], map.back);
  net(paint_, 40, 14, (i, j) => { const u = i * 2 - 1; return lip(mix(zn(u), -0.98, j), u); }, upY, map.top);
  net(paint_, 40, 6, (i, j) => { const u = i * 2 - 1; return lip(mix(2.0, zt(u), j), u); }, upY, map.top);
  // Windscreen, roof, rear window: a painted pillar on either side of the glass
  const span = (z0: number, z1: number, n: number, pane: boolean) => { const edge = (z: number) => (pane ? 1 - 0.055 / railX(Math.max(-0.92, z)) : 1);
    net(pane ? glass : paint_, 40, n, (i, j) => { const z = mix(z0, z1, j); return lip(z, (i * 2 - 1) * edge(z)); }, upY, map.top);
    if (pane) for (const s of [-1, 1]) net(paint_, 2, n, (i, j) => { const z = mix(z0, z1, j); return lip(z, s * mix(edge(z), 1, i)); }, upY, plain); };
  span(-0.98, -0.12, 14, true); span(-0.12, 1.58, 24, false); span(1.58, 2.0, 8, true);
  // The edge at the end of the roof with its two ears
  const ear = (u: number) => 0.02 * Math.exp(-(((Math.abs(u) - 0.74) / 0.16) ** 2)), end = (u: number, j: number): V3 => { const z = 1.44 + 0.17 * j, p = top(1.44, u * 0.95); return [p[0], p[1] - j * 0.045 + 0.005 + ear(u) * j * 1.3, z]; };
  for (const s of [-1, 1]) net(paint_, 6, 1, (i, j) => { const p = end(s, i); return [p[0], mix(top(p[2], 0.97)[1] - 0.02, p[1], j), p[2]]; }, () => [s, 0, 0], plain);
  net(paint_, 24, 3, (i, j) => end(i * 2 - 1, j), upY, (p) => map.top([p[0], 0, model === 'gt' ? 1.45 : 1.2])); black.tint('#0c0d0f'); net(black, 24, 1, (i, j) => { const p = end(i * 2 - 1, 1); return [p[0], p[1] - 0.028 * j, p[2] - 0.05 * j]; }, () => [0, 0, 1]); net(black, 24, 1, (i, j) => { const p = end(i * 2 - 1, j); return [p[0], p[1] - 0.026, p[2] - 0.04]; }, () => [0, -1, 0]);

  /* Below and inside */
  black.tint('#0c0d0e'); black.box(-0.64, 0.19, -2.0, 0.64, 0.8, 2.0); black.box(-0.84, 0.2, AXLES[0] + ARCH, 0.84, 0.6, AXLES[1] - ARCH);
  /* Wheels: round shoulders, a lip, and the picture of the rim set back a little */
  for (const s of [-1, 1]) for (const z of AXLES) {
    const ring = (prof: Curve, tint: string, shape = black) => { shape.tint(tint); net(shape, 36, prof.length - 1, (i, j) => { const [r, x] = prof[Math.round(j * (prof.length - 1))], a = i * Math.PI * 2; return [s * x, WY + Math.sin(a) * r, z + Math.cos(a) * r]; }, (p) => [s, (p[1] - WY) * 3, (p[2] - z) * 3], shape === shine ? () => [1664 + 245, ROW.top + 256] : undefined); };
    ring([[0.345, 0.655], [0.354, 0.69], [0.354, 0.85], [0.348, 0.874], [0.33, 0.89], [0.268, 0.892]], '#17181a'); ring([[0.268, 0.892], [0.262, 0.896], [0.254, 0.888]], '#ffffff', shine);
    net(shine.tint('#ffffff'), 36, 3, (i, j) => { const a = i * Math.PI * 2, r = 0.256 * j; return [s * (0.868 + 0.02 * j * j), WY + Math.sin(a) * r, z + Math.cos(a) * r]; }, () => [s, 0, 0], (p) => [1664 + ((p[2] - z) / 0.256) * 250, ROW.top + 256 - ((p[1] - WY) / 0.256) * 250]);
  }
  /* Mirrors, handles, aerial, wipers */
  for (const s of [-1, 1]) {
    black.tint('#0e0f11'); net(black, 14, 8, (i, j) => { const a = i * Math.PI * 2, b = (j - 0.5) * Math.PI, r = Math.cos(b); return [s * (0.975 + Math.sin(b) * 0.115), 1.09 + Math.sin(a) * r * 0.072 + Math.sin(b) * 0.01, -0.57 + Math.cos(a) * r * (Math.cos(a) < 0 ? 0.1 : 0.045)]; }, (p) => [p[0] - s * 0.975, (p[1] - 1.09) * 2, p[2] + 0.57]);
    black.beam(s * 0.84, -0.55, s * 0.93, -0.57, 0.05, 1.035, 1.065);
    for (const z of [0.04, 0.93]) { const x = side(z, 0.925)[0]; net(paint_, 6, 4, (i, j) => { const a = (i - 0.5) * 2, b = j * Math.PI; return [s * (x - 0.002 + 0.026 * Math.sin(b) ** 0.6 * (1 - a ** 6)), 0.937 - Math.cos(b) * 0.012, z + a * 0.085]; }, () => [s, 0, 0], () => map.side(s)([0, 0.8, -0.3])); }
  }
  black.tint('#0a0b0c'); black.pipe([0.1, 1.105, -0.99], [0.62, 1.12, -0.86], 0.011); black.pipe([-0.55, 1.105, -0.99], [-0.02, 1.135, -0.88], 0.011);
  { const y = ridge(1.3) - 0.01, f = (z: number, h: number, w: number): V3[] => [[-w, y, z], [w, y, z], [0, y + h, z + 0.03]], a = f(1.2, 0.004, 0.012), b = f(1.36, 0.066, 0.014); black.quad(a[0], b[0], b[2], a[2]); black.quad(b[1], a[1], a[2], b[2]); black.tri(b[0], b[1], b[2]); }
  if (model === 'police') {
    // The bar on the roof: blue on its right half, red on the left, a dark box in the middle
    black.tint('#1a1b1d'); for (const x of [-0.46, 0.46]) black.box(x - 0.05, 1.42, 0.22, x + 0.05, 1.525, 0.3); black.box(-0.6, 1.515, 0.13, 0.6, 1.532, 0.39); black.box(-0.12, 1.53, 0.12, 0.12, 1.618, 0.4);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = 0.125 + k * 0.163, x0 = s > 0 ? a : -a - 0.155; lamps.tint(s > 0 ? '#1636ee' : '#e3141c'); lamps.box(x0, 1.533, 0.125, x0 + 0.155, 1.606, 0.395); } for (const s of [-1, 1]) lamps.tint(s > 0 ? '#4a66f4' : '#ee4a50').box(s > 0 ? 0.125 : -0.606, 1.606, 0.13, s > 0 ? 0.606 : -0.125, 1.618, 0.39);
  }
  return { paint: paint_, matte, glass, black, shine, lamps };
}
