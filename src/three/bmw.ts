/**
 * The BMW 3 Series Coupé E92 of 2009 in white, front towards -z: two doors, tan leather, seen through real glass.
 * 4.58 m long, 1.78 wide, 1.38 high, 2.76 between the axles. Both halves of the car share one picture; its clear spots are the windows.
 * The wheels are apart from the body, so that they can roll and steer.
 */
import { curve, line, poly } from './peugeot.js';
import { Shape, type V3 } from './shape.js';

type P2 = [number, number];
const L = 2.29, FC = -1.9, RC = 1.9, CF = -0.8, CR = 1.62, ARCH = 0.352, R = 0.322;
/** Where the wheels go: x is the middle of a tyre. A wheel looks towards +x and turns around x. */
export const WHEELS = { x: 0.768, y: R, z: [-1.49, 1.27] as const, r: R };

/* ---- lines of the body ---- */
const wide = curve([[FC, 0.835], [-1.7, 0.868], [-1.49, 0.882], [-1.1, 0.878], [-0.4, 0.868], [0.4, 0.872], [1, 0.886], [1.27, 0.891], [1.6, 0.876], [RC, 0.838]]);
const swell = curve([[0.17, 0.925], [0.28, 0.965], [0.45, 0.982], [0.6, 0.992], [0.73, 1], [0.78, 0.99], [0.86, 0.968], [0.96, 0.93]]);
const belt = curve([[FC, 0.755], [-1.7, 0.802], [-1.4, 0.85], [-0.9, 0.903], [0, 0.925], [0.8, 0.95], [1.3, 0.968], [RC, 0.945]]);
const shoulder = (z: number) => wide(z) * swell(belt(z));
const railY = curve([[CF, belt(CF)], [-0.5, 1.075], [-0.1, 1.24], [0.2, 1.298], [0.5, 1.298], [0.9, 1.232], [1.2, 1.138], [1.45, 1.03], [CR, belt(CR)]]);
const railX = curve([[CF, shoulder(CF)], [-0.5, 0.73], [-0.1, 0.632], [0.2, 0.598], [0.5, 0.585], [0.9, 0.592], [1.2, 0.622], [1.45, 0.7], [CR, shoulder(CR)]]);
const ridge = curve([[-2.2, 0.715], [-2.1, 0.77], [-1.9, 0.832], [-1.5, 0.91], [-1, 0.968], [-0.78, 1], [-0.4, 1.175], [-0.02, 1.33], [0.3, 1.376], [0.6, 1.368], [0.92, 1.302], [1.25, 1.165], [1.54, 1.028], [1.64, 1.012], [1.95, 1.002], [2.12, 1], [2.19, 1.012]]);
const inCab = (z: number) => z > CF && z < CR;
/** The side at a height: the body below the belt, leaning in above it. */
const side = (z: number, y: number): V3 => {
  const b = belt(z); if (y <= b || !inCab(z)) return [wide(z) * swell(y), y, z];
  const t = Math.min(1, (y - b) / Math.max(0.001, railY(z) - b)); return [shoulder(z) + (railX(z) - shoulder(z)) * t + Math.sin(t * Math.PI) * 0.014, y, z];
};
/** Bonnet, windscreen, roof, rear window, boot: u from the middle (0) to the edge (±1). The bonnet has two soft folds. */
const top = (z: number, u: number): V3 => {
  const cab = inCab(z), y = cab ? railY(z) : belt(z), a = Math.abs(u), fold = z < CF ? 0.012 * Math.exp(-(((a - 0.55) / 0.12) ** 2)) * Math.min(1, (CF - z) * 4) : 0;
  return [u * (cab ? railX(z) : shoulder(z)), y + (ridge(z) - y) * (1 - a ** 2.4) + fold, z];
};
const lip = (z: number, u: number): V3 => { const c = Math.min(RC, Math.max(FC, z)), p = top(c, u); p[2] = z; p[1] += (ridge(z) - ridge(c)) * (1 - Math.abs(u) ** 2.4); return p; };
const noseZ = curve([[0.17, -2.21], [0.24, -2.275], [0.38, -2.29], [0.5, -2.275], [0.62, -2.25], [0.72, -2.2]]);
const tailZ = curve([[0.2, 2.17], [0.27, 2.235], [0.4, 2.262], [0.53, 2.29], [0.58, 2.285], [0.64, 2.245], [0.9, 2.205], [1.01, 2.19]]);
/** The two ends, rounded into the sides. */
interface End { edge: number; bend: number; z: (y: number) => number; out: number }
const NOSE: End = { edge: FC, bend: 2.8, z: noseZ, out: -1 }, TAIL: End = { edge: RC, bend: 3.6, z: tailZ, out: 1 };
const end = (e: End, u: number, y: number): V3 => { const z = e.z(y); return [u * wide(e.edge) * swell(y), y, z + (e.edge - z) * Math.abs(u) ** e.bend]; };
/** Metres along the bumper from the middle, so that lamps on the corner are not drawn out: for each u, and back. */
const along = (e: End) => { const s = [0]; let p = end(e, 0, 0.6); for (let i = 1; i <= 100; i++) { const q = end(e, i / 100, 0.6); s.push(s[i - 1] + Math.hypot(q[0] - p[0], q[2] - p[2])); p = q; } return s; };
const RUN = new Map([[NOSE, along(NOSE)], [TAIL, along(TAIL)]]);
const toS = (e: End, u: number) => { const s = RUN.get(e)!, i = Math.min(99, Math.floor(u * 100)); return s[i] + (s[i + 1] - s[i]) * (u * 100 - i); };
const toU = (e: End, m: number) => { const s = RUN.get(e)!; let i = 0; while (i < 99 && s[i + 1] < m) i++; return Math.min(1, (i + (m - s[i]) / (s[i + 1] - s[i])) / 100); };
/** A spot on an end, m metres from the middle on side s, lifted off by o. */
const on = (e: End, s: number, m: number, y: number, o: number): V3 => {
  const u = toU(e, Math.abs(m)) * Math.sign(m || 1) * s, p = end(e, u, y), q = end(e, u + 0.002, y), w = end(e, u, y + 0.002), a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], b = [w[0] - p[0], w[1] - p[1], w[2] - p[2]];
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = (Math.hypot(...n) || 1) * Math.sign(n[2] * e.out || 1); return [p[0] + (n[0] / l) * o, p[1] + (n[1] / l) * o, p[2] + (n[2] / l) * o];
};

/* ---- the picture ---- */
export const SHEET = { w: 2048, h: 2304 };
const K = 2048 / (2 * L), F = 930, T = 440, ROW = { side: 0, ends: 640, top: 1450, bits: 1890 };
const RIM = { x: 210, y: ROW.bits + 207, r: 200 }, ROUND = { x: 540, y: ROW.bits + 110, r: 96 }, PLATE = { x: 700, y: ROW.bits + 20, w: 620, h: 136 };
type To = (p: V3) => P2;
const SIDE: To = ([, y, z]) => [(z + L) * K, ROW.side + 632 - (y - 0.15) * 500], TOP: To = ([x, , z]) => [(z + L) * T, ROW.top + 4 + Math.abs(x) * T];
const ends = (e: End, x0: number): To => ([x, y]) => [x0 + toS(e, Math.min(1, Math.abs(x) / (wide(e.edge) * swell(y)))) * F, ROW.ends + 800 - (y - 0.16) * F], FRONT = ends(NOSE, 0), BACK = ends(TAIL, 1024);
const white = () => TOP([0.3, 0, -1.2]), FONT = '"Arial", "Helvetica Neue", "Liberation Sans", "DejaVu Sans", sans-serif';
const many = (a: number, b: number, n: number, f: (t: number) => P2) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));

/** Rounds the corners of an outline; an open line keeps its ends. */
const soft = (p: P2[], open = false, n = 3): P2[] => { for (; n--; ) { const q = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return open && i === p.length - 1 ? [] : [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]] as P2[]; }); p = open ? [p[0], ...q, p[p.length - 1]] : q; } return p; };
/** The side windows as one, leaning with the roof, with the kink at the foot of the last pillar; g makes it larger. */
const windows = (g = 0): P2[] => [...many(-0.6 - g * 2, 0.92, 24, (z) => [z, railY(z) - 0.045 + g]), [1.02 + g * 0.5, 1.135 + g], [1.075 + g, 1.07], [1.065 + g, 1.015], [1.0 + g * 0.6, 0.985 - g], ...many(0.92, -0.62 - g * 2, 12, (z) => [z, belt(z) + 0.022 - g] as P2)];
const screen = (g = 0): P2[] => [[-0.745 - g, -0.3], [-0.735 - g, 0.45], [-0.7 - g, 0.735 + g], ...many(-0.66, -0.1, 10, (z) => [z, railX(z) - 0.052 + g] as P2), [-0.055 + g, 0.54], [-0.04 + g, -0.3]];
const rear = (g = 0): P2[] => [[0.93 - g, -0.3], [0.94 - g, 0.5], [0.965 - g, 0.535 + g], [1.2, 0.565 + g], [1.4, 0.605 + g], [1.49 + g, 0.62 + g], [1.525 + g, 0.57], [1.55 + g, -0.3]];

/** The whole picture; c is SHEET large. */
export function paint(c: CanvasRenderingContext2D) {
  const gap = '#7d8389', dark = '#0b0c0e';
  const cut = (at: (a: number, b: number) => P2, p: P2[]) => { c.save(); c.globalCompositeOperation = 'destination-out'; poly(c, at, p, '#000'); c.restore(); };
  const part = (x: number, y: number, w: number, h: number, f: () => void) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); };
  const disc = (x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  c.fillStyle = '#f2f3f3'; c.fillRect(0, 0, SHEET.w, SHEET.h);

  part(0, ROW.side, 2048, 640, () => {
    const at = (z: number, y: number) => SIDE([0, y, z]), y = (h: number) => at(0, h)[1];
    // Light above the fold in the doors, shade under it
    const g = c.createLinearGradient(0, y(0.95), 0, y(0.18)); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(0.26, 'rgba(255,255,255,.5)'); g.addColorStop(0.31, 'rgba(60,70,82,.10)'); g.addColorStop(0.62, 'rgba(60,70,82,0)'); g.addColorStop(0.86, 'rgba(60,70,82,.12)'); g.addColorStop(1, 'rgba(40,46,54,.3)'); c.fillStyle = g; c.fillRect(0, y(0.95), 2048, 500);
    line(c, at, [[-1.12, 0.3], [0.9, 0.31]], 3, 'rgba(70,78,88,.3)');
    // Joints: the one long door, bonnet, bumpers, tank
    line(c, at, soft([[-0.66, 0.92], [-0.75, 0.86], [-0.78, 0.7], [-0.77, 0.3], [0.42, 0.3], [0.5, 0.6], [0.55, 0.945]], true), 3.4, gap);
    line(c, at, [[1.63, 0.63], [1.8, 0.63], [2.3, 0.64]], 3, gap); line(c, at, [[-2.3, 0.62], [-1.86, 0.62]], 3, gap);
    poly(c, at, soft(windows(0.02)), dark); cut(at, soft(windows())); poly(c, at, [[0.482, 0.94], [0.54, 0.94], [0.492, 1.262], [0.442, 1.262]], dark); poly(c, at, [[-0.7, 0.9], [-0.47, 0.92], [-0.5, 1.06], [-0.62, 1.02]], dark);
    line(c, at, many(-0.6, 0.97, 12, (z) => [z, belt(z) + 0.008]), 5, '#0a0b0c');
    // The lamps come around the corners
    poly(c, at, [[-2.3, 0.79], [-1.72, 0.79], [-1.75, 0.745], [-1.9, 0.655], [-2.3, 0.6]], '#1a1d20'); poly(c, at, [[-2.3, 0.78], [-1.75, 0.782], [-1.78, 0.75], [-1.9, 0.675], [-2.3, 0.6]], '#b4bec5'); poly(c, at, [[-1.75, 0.782], [-1.82, 0.782], [-1.84, 0.725], [-1.78, 0.75]], '#e0a765');
    poly(c, at, soft([[2.3, 0.9], [1.84, 0.9], [1.785, 0.88], [1.785, 0.8], [1.83, 0.755], [2.3, 0.75]]), '#7d0b0e'); poly(c, at, [[2.3, 0.89], [1.85, 0.888], [1.81, 0.86], [1.81, 0.8], [2.3, 0.79]], '#a90d12'); poly(c, at, [[2.3, 0.785], [1.85, 0.79], [1.86, 0.77], [2.3, 0.762]], '#d9bdb9');
    c.fillStyle = '#e0a765'; c.fillRect(...at(-1.02, 0.7), 40, 12);
  });

  part(0, ROW.ends, 1024, 810, () => {
    const at = (m: number, y: number): P2 => [m * F, ROW.ends + 800 - (y - 0.16) * F];
    line(c, at, [[0.4, 0.7], [0, 0.712]], 3, gap); line(c, at, [[0.385, 0.69], [0.4, 0.62], [0.365, 0.5], [0.33, 0.44]], 5, 'rgba(70,78,88,.22)');
    // Lamp: clear at the outer end, dark towards the grille
    const lamp = soft([[1.2, 0.79], [0.97, 0.768], [0.86, 0.745], [0.62, 0.71], [0.45, 0.682], [0.405, 0.665], [0.395, 0.615], [0.42, 0.596], [0.6, 0.592], [0.8, 0.61], [0.9, 0.635], [1.2, 0.68]]);
    poly(c, at, lamp, '#101214'); const g = c.createLinearGradient(at(0.44, 0)[0], 0, at(0.97, 0)[0], 0); g.addColorStop(0, '#24282c'); g.addColorStop(0.5, '#59626a'); g.addColorStop(1, '#c2cbd1');
    c.save(); poly(c, at, lamp.map(([m, y]) => [0.7 + (m - 0.7) * 0.97, 0.668 + (y - 0.668) * 0.87]), g); c.restore(); line(c, at, [[0.44, 0.675], [0.62, 0.7], [0.86, 0.734]], 4, '#dfe6ea');
    // Below: a wide opening in the middle, one on each side that ends at the fog lamp, all with a grid
    const mid: P2[] = [[-0.1, 0.33], [0.285, 0.33], [0.255, 0.245], [-0.1, 0.24]], out = soft([[0.4, 0.36], [0.64, 0.375], [0.8, 0.415], [0.88, 0.41], [0.88, 0.31], [0.78, 0.29], [0.44, 0.288]], false, 2);
    for (const o of [mid, out]) { poly(c, at, o, '#0d0e10'); c.save(); poly(c, at, o, 'transparent'); c.clip(); for (let y = 0.24; y < 0.42; y += 0.016) line(c, at, [[0, y], [1, y]], 2.5, '#2a2d31'); c.restore(); }
    c.save(); poly(c, at, out, 'transparent'); c.clip(); poly(c, at, [[0.67, 0.45], [1, 0.45], [1, 0.2], [0.7, 0.2]], '#2a2d31'); c.restore(); line(c, at, [[0.3, 0.33], [0.335, 0.225]], 12, 'rgba(70,78,88,.16)');
    c.strokeStyle = '#b6bbc0'; c.lineWidth = 3; c.beginPath(); c.arc(...at(0.36, 0.475), 7, 0, 6.29); c.moveTo(at(0.85, 0)[0] + 7, at(0, 0.5)[1]); c.arc(...at(0.85, 0.5), 7, 0, 7); c.stroke(); c.strokeRect(...at(0.68, 0.575), 52, 34);
    poly(c, at, [[-0.1, 0.19], [0.75, 0.185], [0.9, 0.1], [-0.1, 0.1]], '#26292c');
  });

  part(1024, ROW.ends, 1024, 810, () => {
    const at = (m: number, y: number): P2 => [1024 + m * F, ROW.ends + 800 - (y - 0.16) * F];
    // Outer lamp on the body, inner one on the lid, with the joint of the lid between them; white strip below: together an L
    const outer: P2[] = [[1.1, 0.9], [0.76, 0.9], [0.627, 0.895], [0.587, 0.748], [0.8, 0.745], [1.1, 0.752]], inner: P2[] = [[0.612, 0.893], [0.612, 0.893], ...soft([[0.54, 0.888], [0.43, 0.88], [0.4, 0.79], [0.52, 0.787]], true), [0.58, 0.785], [0.58, 0.785]];
    for (const o of [outer, inner]) { poly(c, at, o, '#c40f15'); c.save(); poly(c, at, o, 'transparent'); c.clip(); for (let y = 0.74; y < 0.91; y += 0.012) line(c, at, [[0.3, y], [1.1, y]], 2, 'rgba(255,90,80,.35)'); c.restore(); line(c, at, [...o, o[0]], 5, '#7d0b0e'); }
    poly(c, at, [[1.1, 0.785], [0.61, 0.782], [0.602, 0.758], [1.1, 0.762]], '#e3d5d2'); poly(c, at, [[1.1, 0.89], [0.86, 0.89], [0.83, 0.79], [1.1, 0.79]], 'rgba(120,8,12,.5)');
    poly(c, at, [[0.67, 0.842], [0.77, 0.842], [0.77, 0.826], [0.67, 0.826]], '#f3e4df'); poly(c, at, [[0.47, 0.842], [0.54, 0.842], [0.545, 0.824], [0.475, 0.824]], '#6d0a0d');
    line(c, at, soft([[0.66, 1.02], [0.622, 0.92], [0.581, 0.745], [0.555, 0.642], [0.4, 0.638], [0, 0.638]], true), 4, gap); line(c, at, [[1.1, 0.64], [0.75, 0.64]], 3.4, gap);
    // The step in the bumper, the place for the plate, the lower edge
    poly(c, at, [[-0.1, 0.915], [0.33, 0.915], [0.315, 0.745], [-0.1, 0.745]], 'rgba(60,70,82,.10)'); line(c, at, [[0, 0.915], [0.33, 0.912]], 6, 'rgba(40,46,54,.45)');
    line(c, at, [[0, 0.445], [0.72, 0.445], [0.9, 0.47]], 6, 'rgba(60,70,82,.22)'); poly(c, at, [[-0.1, 0.44], [0.7, 0.44], [0.62, 0.33], [-0.1, 0.32]], 'rgba(60,70,82,.10)'); poly(c, at, soft([[-0.1, 0.24], [0.62, 0.24], [0.72, 0.19], [0.8, 0.1], [-0.1, 0.1]], true), '#1b1d20');
    c.strokeStyle = '#c3c7cb'; c.lineWidth = 3; for (const m of [0.25, 0.7]) { c.beginPath(); c.arc(...at(m, 0.54), 7, 0, 7); c.stroke(); }
    c.fillStyle = '#8b1216'; c.fillRect(...at(0.74, 0.42), 90, 18);
  });

  part(0, ROW.top, 2048, 440, () => {
    const at = (z: number, x: number): P2 => [(z + L) * T, ROW.top + 4 + x * T]; // unlike TOP, past the middle it is cut off
    line(c, at, soft([[-2.2, 0.41], [-2.05, 0.6], [-1.85, 0.69], [-1.4, 0.76], [-0.82, 0.79]], true), 3, gap); line(c, at, [[1.6, 0.66], [2.2, 0.655]], 3, gap);
    poly(c, at, [[-0.81, -0.1], [-0.8, 0.5], [-0.73, 0.79], [-0.68, 0.76], [-0.7, -0.1]], '#101214');
    poly(c, at, soft(screen(0.018), true), dark); cut(at, soft(screen(), true)); poly(c, at, soft([[-0.17, -0.2], [-0.17, 0.08], [-0.03, 0.13], [-0.03, -0.2]], true), dark);
    poly(c, at, soft(rear(0.02), true), dark); cut(at, soft(rear(), true));
  });

  /* The face of a wheel: a silver dish with eight curved openings, in pairs that lean towards each other */
  {
    const { x, y, r } = RIM, g = c.createRadialGradient(x, y, r * 0.15, x, y, r); g.addColorStop(0, '#9fa4a9'); g.addColorStop(0.45, '#d4d7d9'); g.addColorStop(0.85, '#c3c7ca'); g.addColorStop(0.96, '#eceeef'); g.addColorStop(1, '#9a9fa4'); c.fillStyle = dark; c.fillRect(x - 207, y - 207, 414, 414); disc(x, y, r, g as never);
    const hole = (k: number) => { c.beginPath(); c.moveTo(-0.02 * r, -0.4 * r); c.bezierCurveTo(-0.13 * r, -0.55 * r, -0.17 * r, -0.72 * r, -0.1 * r, -0.88 * r); c.bezierCurveTo(-0.02 * r, -0.93 * r, 0.14 * r, -0.92 * r, 0.21 * r, -0.86 * r); c.bezierCurveTo(0.1 * r, -0.74 * r, 0.12 * r, -0.52 * r, 0.09 * r, -0.4 * r); c.closePath(); if (k) { c.lineWidth = k; c.strokeStyle = '#6b7176'; c.stroke(); } else { c.globalCompositeOperation = 'destination-out'; c.fill(); } };
    for (let k = 0; k < 8; k++) { c.save(); c.translate(x, y); c.rotate(((k + 0.5) * Math.PI) / 4); if (k % 2) c.scale(-1, 1); c.lineJoin = 'round'; hole(11); hole(0); c.restore(); }
    for (let k = 0; k < 5; k++) { const a = k * 1.2566; disc(x + Math.sin(a) * r * 0.27, y + Math.cos(a) * r * 0.27, r * 0.052, '#3a3e42'); } disc(x, y, r * 0.17, '#5a6066');
  }
  /* The maker's sign, and a number that nobody has */
  {
    const { x, y, r } = ROUND; disc(x, y, r, '#c9cdd1'); disc(x, y, r * 0.93, '#101216'); disc(x, y, r * 0.6, '#c9cdd1');
    for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#f4f6f7' : '#2f8fd0'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.55, (k * Math.PI) / 2, ((k + 1) * Math.PI) / 2); c.fill(); }
    c.fillStyle = '#f4f6f7'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${r * 0.3}px ${FONT}`; for (const [l, a] of [['B', -0.72], ['M', 0], ['W', 0.72]] as const) { c.save(); c.translate(x, y); c.rotate(a); c.fillText(l, 0, -r * 0.76); c.restore(); }
    const p = PLATE; c.fillStyle = '#111214'; c.fillRect(p.x, p.y, p.w, p.h); c.fillStyle = '#f4f4f1'; c.fillRect(p.x + 7, p.y + 7, p.w - 14, p.h - 14); c.fillStyle = '#1c5fb4'; c.fillRect(p.x + 7, p.y + 7, 52, p.h - 14); c.fillStyle = '#f4f4f1'; c.font = `700 19px ${FONT}`; c.fillText('NMK', p.x + 33, p.y + p.h - 28);
    c.fillStyle = '#c8202a'; c.fillRect(p.x + 200, p.y + 40, 38, 56); c.fillStyle = '#17181a'; c.font = `700 98px ${FONT}`; c.fillText('KO', p.x + 128, p.y + 73, 124); c.fillText('0092', p.x + 345, p.y + 73, 196); c.fillText('EE', p.x + 530, p.y + 73, 126);
  }
}

/* ---- the shape ---- */
/** A net of quads; uv from the picture. `out` tells which way it looks, so that no corner order has to be thought about. */
function net(s: Shape, nu: number, nv: number, at: (i: number, j: number) => V3, out: (p: V3) => V3, uv?: To) {
  const p = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => at(i / nu, j / nv)));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    let q: V3[] = [p[i][j], p[i + 1][j], p[i + 1][j + 1], p[i][j + 1]]; const [a, b, d, e] = q, x = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], y = [e[0] - b[0], e[1] - b[1], e[2] - b[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    if (Math.hypot(...n) < 1e-7) continue; const o = out(a); if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) q = [q[1], q[0], q[3], q[2]];
    s.quad(q[0], q[1], q[2], q[3]); if (uv) s.uv.splice(-8, 8, ...q.flatMap((v) => { const [X, Y] = uv(v); return [X / SHEET.w, 1 - Y / SHEET.h]; }));
  }
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t, UP = (): V3 => [0, 1, 0];
/** A round thing: [radius, x] around the axle. */
const turned = (s: Shape, prof: P2[], tint: string, out = 1) => net(s.tint(tint), 36, prof.length - 1, (i, j) => { const [r, x] = prof[Math.round(j * (prof.length - 1))], a = i * Math.PI * 2; return [x, Math.sin(a) * r, Math.cos(a) * r]; }, (p) => [0.15, p[1] * 3 * out, p[2] * 3 * out]);
/** An egg, for headrests and mirrors. */
const egg = (s: Shape, [x, y, z]: V3, [a, b, d]: V3, uv?: To, e = 0.6) => { const f = (v: number) => Math.sign(v) * Math.abs(v) ** e; net(s, 16, 8, (i, j) => { const t = i * Math.PI * 2, h = (j - 0.5) * Math.PI, r = f(Math.cos(h)); return [x + f(Math.sin(h)) * a, y + f(Math.sin(t)) * r * b, z + f(Math.cos(t)) * r * d]; }, (p) => [(p[0] - x) / a / a, (p[1] - y) / b / b, (p[2] - z) / d / d], uv); };

/** paint and rim take the picture (clear spots are holes, seen from both sides), glass is see-through; black, shine and lamps have colours of their own. */
export interface Coupe { paint: Shape; glass: Shape; black: Shape; shine: Shape; lamps: Shape; wheel: { black: Shape; shine: Shape; rim: Shape } }
export function bmw(): Coupe {
  const body = new Shape(), glass = new Shape(), black = new Shape(), shine = new Shape(), lamps = new Shape(), wheel = { black: new Shape(), shine: new Shape(), rim: new Shape() };
  /* The sides, in pieces, so that the round openings for the wheels stay sharp */
  const [A, B] = WHEELS.z, cuts = [FC, A - ARCH, A + ARCH, B - ARCH, B + ARCH, RC];
  for (const s of [-1, 1]) {
    const out = (): V3 => [s, 0, 0], put = ([x, y, z]: V3, o = 0): V3 => [s * (x + o), y, z];
    for (let k = 0; k < 5; k++) {
      const arch = k % 2 ? WHEELS.z[(k - 1) / 2] : null, zAt = (t: number) => (arch !== null ? arch - ARCH * Math.cos(t * Math.PI) : mix(cuts[k] - (k ? 0.004 : 0), cuts[k + 1] + (k < 4 ? 0.004 : 0), t));
      const low = (z: number) => (arch !== null ? R + Math.sqrt(Math.max(0, ARCH * ARCH - (z - arch) ** 2)) : 0.18);
      net(body, arch !== null ? 28 : k === 2 ? 34 : 6, 16, (i, j) => { const z = zAt(i); return put(side(z, mix(low(z), belt(z), j))); }, out, SIDE);
      if (arch !== null) { net(black.tint('#0c0d0e'), 20, 1, (i, j) => { const a = i * Math.PI; return [s * mix(0.55, 0.8, j), R + Math.sin(a) * ARCH, arch - Math.cos(a) * ARCH]; }, (p) => [0, R - p[1], arch - p[2]]); net(body, 28, 1, (i, j) => { const z = zAt(i), p = side(z, low(z)); return put(p, -0.07 * j); }, (p) => [0, R - p[1], arch - p[2]], white); }
    }
    net(body, 72, 8, (i, j) => { const z = mix(CF, CR, i); return put(side(z, mix(belt(z), railY(z), j))); }, () => [s, 0.2, 0], SIDE);
    net(glass, 48, 6, (i, j) => { const z = mix(-0.72, 1.14, i); return put(side(z, mix(belt(z), railY(z) - 0.01, j)), -0.007); }, () => [s, 0.2, 0]);
  }
  /* Front, back and everything seen from above */
  for (const [e, map, foot, high] of [[NOSE, FRONT, 0.17, 0.72], [TAIL, BACK, 0.2, 1.01]] as const) {
    const zEnd = (u: number) => { const z = e.z(high); return z + (e.edge - z) * Math.abs(u) ** e.bend; };
    net(body, 56, 20, (i, j) => { const u = i * 2 - 1, y = mix(foot, lip(zEnd(u), u)[1], j), p = end(e, u, y); return j === 1 ? [p[0], y, zEnd(u)] : p; }, () => [0, 0, e.out], map);
    net(body, 56, 16, (i, j) => { const u = i * 2 - 1; return lip(mix(e === NOSE ? CF : CR, zEnd(u), j), u); }, UP, TOP);
  }
  net(body, 48, 60, (i, j) => lip(mix(CF, CR, j), i * 2 - 1), UP, TOP);
  for (const [a, b] of [[-0.77, -0.02], [0.9, 1.57]]) net(glass, 32, 14, (i, j) => { const p = lip(mix(a, b, j), (i * 2 - 1) * 0.96); p[1] -= 0.008; return p; }, UP);

  /* The kidneys: a dark frame around upright bars */
  for (const s of [-1, 1]) {
    const edge = many(0, Math.PI * 2, 36, (t) => { const f = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55; return [0.182 + f(Math.cos(t)) * 0.148 - Math.max(0, -Math.sin(t)) * Math.cos(t) * 0.012, 0.602 + f(Math.sin(t)) * 0.086]; });
    black.tint('#050607'); net(black, 36, 3, (i, j) => { const [m, y] = edge[Math.round(i * 36)]; return on(NOSE, s, 0.182 + (m - 0.182) * j, 0.602 + (y - 0.602) * j, 0.004); }, () => [0, 0, -1]);
    black.tint('#17191c'); for (let k = 0; k < 11; k++) { const m = 0.058 + k * 0.0248, h = 0.076 - Math.max(0, Math.abs(k - 5) - 3) * 0.01; black.pipe(on(NOSE, s, m, 0.602 - h, 0.008), on(NOSE, s, m, 0.602 + h, 0.008), 0.0045, 0.0045, 6); }
    net(shine.tint('#24272b'), 36, 4, (i, j) => { const [m, y] = edge[Math.round(i * 36)], k = 0.97 + j * 0.11; return on(NOSE, s, 0.182 + (m - 0.182) * k, 0.602 + (y - 0.602) * k, 0.002 + Math.sin(j * Math.PI) * 0.012); }, () => [0, 0, -1]);
    /* Lamps: two round ones, and the fog lamp in its opening */
    const ring = (sh: Shape, m: number, y: number, r0: number, r1: number, o0: number, o1: number, tint: string) => net(sh.tint(tint), 28, 1, (i, j) => { const a = i * Math.PI * 2, r = mix(r0, r1, j); return on(NOSE, s, m + Math.cos(a) * r, y + Math.sin(a) * r, mix(o0, o1, j)); }, () => [s * 0.3, 0, -1]);
    for (const [m, y, r] of [[0.545, 0.642, 0.041], [0.72, 0.662, 0.046]]) { ring(black, m, y, 0, r * 1.12, 0.003, 0.003, '#15181b'); ring(lamps, m, y, 0, r * 0.62, 0.009, 0.005, '#aebac3'); ring(shine, m, y, r * 0.62, r * 0.74, 0.005, 0.007, '#6d757c'); ring(lamps, m, y, r * 0.82, r, 0.006, 0.009, '#f3f7fa'); ring(shine, m, y, r, r * 1.12, 0.009, 0.004, '#aab2b8'); }
    ring(shine, 0.765, 0.348, 0.032, 0.04, 0.008, 0.003, '#c2c8cc'); ring(lamps, 0.765, 0.348, 0, 0.032, 0.012, 0.006, '#d5dde2');
  }

  /* Plates and signs */
  const card = (e: End, w: number, h: number, y: number, o: number, at: { x: number; y: number; w: number; h: number }) => { const f = e.out, z = end(e, w / 2 / wide(e.edge), y)[2] + (e === TAIL ? 0.035 : -0.03) * 1, zz = Math.abs(z) > Math.abs(end(e, 0, y)[2]) ? z : end(e, 0, y)[2] + f * o; black.tint('#111214').box(-w / 2 - 0.005, y - h / 2 - 0.005, Math.min(zz, zz - f * 0.03), w / 2 + 0.005, y + h / 2 + 0.005, Math.max(zz, zz - f * 0.03)); net(body, 1, 1, (i, j) => [(i - 0.5) * w, y + (j - 0.5) * h, zz + f * 0.002], () => [0, 0, f], ([x, v]) => [at.x + (f * x / w + 0.5) * at.w, at.y + (0.5 - (v - y) / h) * at.h]); };
  card(NOSE, 0.52, 0.112, 0.398, 0.012, PLATE); card(TAIL, 0.52, 0.112, 0.83, 0.012, PLATE);
  const sign = (mid: V3, right: V3, up: V3, r: number) => net(body, 24, 1, (i, j) => { const a = i * Math.PI * 2; return [0, 1, 2].map((k) => mid[k] + (right[k] * Math.cos(a) + up[k] * Math.sin(a)) * r * j) as V3; }, () => [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]], (p) => { const d = [p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]], dot = (q: V3) => (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / r; return [ROUND.x + dot(right) * ROUND.r, ROUND.y - dot(up) * ROUND.r]; });
  { const a = lip(-2.17, 0), b = lip(-2.09, 0), l = Math.hypot(b[1] - a[1], b[2] - a[2]), up: V3 = [0, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; sign([0, (a[1] + b[1]) / 2 + 0.006, -2.13 - 0.004], [-1, 0, 0], up, 0.041); const t = tailZ(0.955); sign([0, 0.955, t + 0.006], [1, 0, 0], [0, 0.99, -0.12], 0.036); }

  /* Below and inside: tan leather, four headrests, the wheel on the left */
  black.tint('#0c0d0e'); black.box(-0.56, 0.18, -2.05, 0.56, 0.64, 2.05); black.box(-0.82, 0.18, A + ARCH, 0.82, 0.42, B - ARCH);
  const tan = '#a9784f', deep = '#8a5f3d'; black.tint('#17181a'); net(black, 12, 4, (i, j) => [mix(-0.78, 0.78, i), mix(0.7, 0.965, Math.sin(j * Math.PI * 0.5)), mix(-0.32, -0.72, j)], () => [0, 1, 0.5]); black.box(-0.09, 0.42, -0.5, 0.09, 0.66, 0.5);
  for (const s of [-1, 1]) {
    net(black.tint('#1c1d20'), 24, 2, (i, j) => { const z = mix(-0.72, 1.3, i), y = mix(0.42, belt(z) - 0.004, j); return [s * (side(z, y)[0] - 0.05 + 0.035 * j), y, z]; }, () => [-s, 0, 0]);
    egg(black.tint(tan), [s * 0.37, 0.55, 0.0], [0.25, 0.09, 0.27]); // a front seat: cushion, back, headrest
    for (const [q, tint] of [[0, tan], [1, '#202124']] as const) net(black.tint(tint), 8, 8, (i, j) => { const u = i * 2 - 1, w = 0.24 - 0.05 * j ** 3; return [s * 0.37 + u * w, mix(0.55, 1.01, j) - 0.05 * u ** 4 * j, 0.24 + j * 0.13 + (q ? 0.075 - 0.05 * u ** 4 : -0.045 - 0.03 * u ** 4)]; }, () => [0, 0, q ? 1 : -1]);
    egg(black.tint(tan), [s * 0.37, 1.095, 0.39], [0.125, 0.068, 0.045]); for (const d of [-0.05, 0.05]) shine.tint('#8d9398').pipe([s * 0.37 + d, 0.98, 0.385], [s * 0.37 + d, 1.06, 0.39], 0.006);
    egg(black.tint(tan), [s * 0.34, 0.97, 1.2], [0.14, 0.065, 0.055]); // and one in the back
  }
  egg(black.tint(tan), [0, 0.56, 0.86], [0.62, 0.09, 0.22]); net(black.tint(deep), 16, 4, (i, j) => { const u = i * 2 - 1; return [u * 0.62, mix(0.55, 0.92, j), 1.02 + j * 0.16 - 0.06 * u ** 4]; }, () => [0, 0, -1]); net(black.tint('#26231f'), 12, 2, (i, j) => [mix(-0.7, 0.7, i), 0.915 + j * 0.02, mix(1.16, 1.58, j)], UP);
  { const m: V3 = [-0.37, 0.88, -0.24], q = (a: number, r: number): V3 => [m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r * 0.9, m[2] - Math.sin(a) * r * 0.42]; black.tint('#121315'); for (let i = 0; i < 24; i++) black.pipe(q((i * Math.PI) / 12, 0.18), q(((i + 1) * Math.PI) / 12, 0.18), 0.014, 0.014, 6); for (const a of [0, Math.PI, -Math.PI / 2]) black.pipe(m, q(a, 0.18), 0.02, 0.014, 6); egg(black, m, [0.06, 0.055, 0.03]); black.pipe(m, [-0.37, 0.8, -0.5], 0.03); }

  /* Mirrors, handles, wipers, fin, exhaust */
  for (const s of [-1, 1]) {
    egg(body, [s * 0.955, 0.985, -0.555], [0.105, 0.062, 0.055], white, 0.8); egg(shine.tint('#58636b'), [s * 0.958, 0.986, -0.522], [0.088, 0.05, 0.028], undefined, 0.75); black.tint('#101113').beam(s * 0.8, -0.58, s * 0.9, -0.56, 0.05, 0.925, 0.965);
    const x = side(0.38, 0.795)[0]; net(body, 10, 6, (i, j) => { const a = i * 2 - 1, b = j * Math.PI; return [s * (x - 0.004 + 0.034 * Math.sin(b) ** 0.6 * (1 - a ** 6)), 0.797 - Math.cos(b) * 0.014, 0.38 + a * 0.1]; }, () => [s, 0, 0], white);
  }
  black.tint('#0a0b0c'); for (const [a, b] of [[-0.62, -0.02], [0.04, 0.66]]) { const p = (x: number, z: number): V3 => { const q = lip(z, x / railX(z)); return [x, q[1] + 0.012, z]; }; black.pipe(p(a, -0.71), p((a + b) / 2, -0.735), 0.008); black.pipe(p((a + b) / 2, -0.735), p(b, -0.73), 0.008); }
  { const f = (z: number, h: number, w: number): V3[] => { const y = ridge(z) - 0.006; return [[-w, y, z], [w, y, z], [0, y + h, z + 0.025]]; }, r = [f(0.66, 0.004, 0.008), f(0.72, 0.03, 0.022), f(0.79, 0.06, 0.022), f(0.83, 0.05, 0.012)]; for (let i = 1; i < 4; i++) for (const q of [0, 1]) net(body, 1, 1, (a, b) => r[i - 1 + a][b ? 2 : q], () => [q ? 1 : -1, 0.3, 0], white); net(body, 1, 1, (a, b) => r[3][b ? 2 : a], () => [0, 0, 1], white); }
  { const oval = (z: number, k: number, t: number): V3 => [-0.5 + Math.cos(t) * 0.052 * k, 0.226 + Math.sin(t) * 0.032 * k, z], o = (sh: Shape, z0: number, k0: number, z1: number, k1: number, inside = 1) => net(sh, 24, 1, (i, j) => oval(mix(z0, z1, j), mix(k0, k1, j), i * Math.PI * 2), (p) => [(p[0] + 0.5) * inside, (p[1] - 0.226) * inside, 0.02]); shine.tint('#a9aeb3'); o(shine, 1.95, 0.9, 2.225, 1); o(shine, 2.225, 1, 2.225, 0.84); o(shine.tint('#3a3d40'), 2.225, 0.84, 2.12, 0.8, -1); o(black.tint('#050506'), 2.12, 0.8, 2.12, 0); }

  /* A wheel: tyre, bright edge, the dish with its openings, the brake behind it */
  turned(wheel.black, [[0.24, -0.1], [0.31, -0.112], [R, -0.09], [R, 0.09], [0.312, 0.108], [0.29, 0.114], [0.236, 0.108]], '#17181a'); turned(wheel.shine, [[0.236, 0.108], [0.23, 0.111], [0.222, 0.1]], '#c9cdd0'); turned(wheel.shine, [[0.222, 0.1], [0.212, 0.02], [0.21, -0.09]], '#5b6065', -1);
  turned(wheel.black, [[0.21, -0.03], [0, -0.03]], '#0b0c0d'); turned(wheel.shine, [[0.15, 0], [0.15, 0.018], [0.07, 0.018]], '#80868b');
  const dish = (r: number) => 0.074 + 0.03 * (r / 0.223) ** 2 + 0.012 * Math.max(0, 1 - r / 0.05);
  net(wheel.rim, 40, 8, (i, j) => { const a = i * Math.PI * 2, r = 0.223 * j; return [dish(r), Math.sin(a) * r, Math.cos(a) * r]; }, () => [1, 0, 0], (p) => [RIM.x + (p[2] / 0.223) * RIM.r, RIM.y - (p[1] / 0.223) * RIM.r]);
  net(wheel.rim, 24, 1, (i, j) => { const a = i * Math.PI * 2, r = 0.031 * j; return [0.091, Math.sin(a) * r, Math.cos(a) * r]; }, () => [1, 0, 0], (p) => [ROUND.x - (p[2] / 0.031) * ROUND.r, ROUND.y - (p[1] / 0.031) * ROUND.r]);
  return { paint: body, glass, black, shine, lamps, wheel };
}
