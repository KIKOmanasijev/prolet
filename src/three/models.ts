/**
 * The cars one meets in Macedonia, front towards -z, built from their real measures. One picture holds both sides, front, back, top, a wheel and the badge.
 * What is pure magenta there is paint and takes the colour of each car, light and shade on it included.
 * No page needed: art/peugeot.ts makes the pictures of the map view from the same cars.
 */
import type { ModelId } from '../../shared/cars.js';
import { badgeOf } from './badges.js';
import { Shape, type V3 } from './shape.js';
import { onBack, onBonnet, onSide, SIDES } from './stickers.js';

type P2 = [number, number]; type Poly = P2[]; type Ctx = CanvasRenderingContext2D;
const KEY = '#ff00ff', DARK = '#0b0c0e', GAP = 'rgba(0,0,0,.5)', FONT = 'Arial, "Helvetica Neue", "Liberation Sans", sans-serif';

/* ---------- every model ---------- */
/** Metres. d is counted from the front bumper, y from the road. */
interface Spec {
  badge: string; text: string; len: number; wid: number; hei: number; base: number; front: number; tyre: number; sill?: number; body: 'hatch' | 'sedan' | 'wagon' | 'suv';
  /** height of the bonnet's edge, foot of the windscreen, its top, end of the roof, end of the rear window, top of the tail */ nose: number; cowl: P2; wind: P2; roof: P2; rear: P2; deck: number;
  belt: P2; /** 0 round, 1 like a box */ box?: number;
  /** pillars: door front, middle, door end; and where the side glass ends at the belt and at the roof */ doors: [number, number, number]; glass: P2;
  wheel: 'five' | 'seven' | 'ten' | 'star' | 'cover' | 'steel'; clad?: boolean; strip?: string; low?: string; chrome?: boolean; two?: boolean; rails?: boolean;
  /** a star that stands on the bonnet */ star?: boolean; /** a taxi covered in stickers */ stuck?: boolean;
  /** height and size of the badges in front and behind */ at: [number, number, number, number];
  /** lamps on the sides: distance from the front, and from the back */ lampSide: Poly; tailSide: Poly;
  face: (h: Hand) => void; tail: (h: Hand) => void; plate?: number; /** in front, when it is not in the middle */ plateAt?: P2;
}
/** What paints a front or a back: x from the middle, both sides at once. */
class Hand {
  constructor(private c: Ctx, private at: (x: number, y: number) => P2) {}
  path(p: Poly, s = 1) { this.c.beginPath(); p.forEach(([x, y], i) => { const q = this.at(x * s, y); if (i) this.c.lineTo(...q); else this.c.moveTo(...q); }); this.c.closePath(); }
  one(p: Poly, f: string, line?: string, w = 4) { this.path(p); this.c.fillStyle = f; this.c.fill(); if (line) { this.c.strokeStyle = line; this.c.lineWidth = w; this.c.lineJoin = 'round'; this.c.stroke(); } }
  both(p: Poly, f: string, line?: string, w = 4) { for (const s of [-1, 1]) { this.path(p, s); this.c.fillStyle = f; this.c.fill(); if (line) { this.c.strokeStyle = line; this.c.lineWidth = w; this.c.lineJoin = 'round'; this.c.stroke(); } } }
  /** Symmetric: the right half from top to bottom. */
  mid(p: Poly, f: string, line?: string, w = 4) { this.one([...p, ...p.map(([x, y]): P2 => [-x, y]).reverse()], f, line, w); }
  line(p: Poly, s: string, w: number) { for (const k of [-1, 1]) { this.c.beginPath(); p.forEach(([x, y], i) => { const q = this.at(x * k, y); if (i) this.c.lineTo(...q); else this.c.moveTo(...q); }); this.c.strokeStyle = s; this.c.lineWidth = w; this.c.lineCap = 'round'; this.c.stroke(); } }
  round(x: number, y: number, r: number, f = 'lamp', line = '#8b939a') {
    for (const s of x ? [-1, 1] : [1]) { const [X, Y] = this.at(x * s, y), R = r * 519, c = this.c; let g: string | CanvasGradient = f; if (f === 'lamp') { g = c.createRadialGradient(X - R * 0.2, Y - R * 0.25, R * 0.05, X, Y, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#cfd9e0'); g.addColorStop(0.8, '#79858e'); g.addColorStop(1, '#3b4248'); } c.beginPath(); c.arc(X, Y, R, 0, 7); c.fillStyle = g; c.fill(); c.strokeStyle = line; c.lineWidth = Math.max(2, R * 0.1); c.stroke(); }
  }
  /** Bars inside a symmetric opening. */
  grille(p: Poly, how: 'bars' | 'slats' | 'mesh', n: number, color: string, edge?: string, w = 5) {
    const c = this.c, q = [...p, ...p.map(([x, y]): P2 => [-x, y]).reverse()]; this.one(q, DARK); c.save(); this.path(q); c.clip();
    const ys = p.map((v) => v[1]), xs = p.map((v) => v[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), X = Math.max(...xs); c.strokeStyle = color;
    if (how !== 'slats') { c.lineWidth = how === 'mesh' ? 2 : w; for (let i = 1; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n; c.beginPath(); c.moveTo(...this.at(-X, y)); c.lineTo(...this.at(X, y)); c.stroke(); } }
    if (how !== 'bars') { c.lineWidth = how === 'mesh' ? 2 : w; const m = how === 'mesh' ? n * 5 : n; for (let i = 0; i <= m; i++) { const x = -X + (2 * X * i) / m; c.beginPath(); c.moveTo(...this.at(x, y0)); c.lineTo(...this.at(x, y1)); c.stroke(); } }
    c.restore(); if (edge) { this.path(q); c.strokeStyle = edge; c.lineWidth = 8; c.lineJoin = 'round'; c.stroke(); }
  }
  /** A headlamp: clear glass over silver, with its round lights. */
  lamp(p: Poly, rounds: [number, number, number][], inside = '#aeb8bf') { this.both(p, inside, '#15171a', 7); for (const [x, y, r] of rounds) this.round(x, y, r); }
  /** A rear lamp: red, with lighter fields for the indicator and the reversing light. */
  red(p: Poly, fields: [Poly, string][] = []) { this.both(p, '#a80f14', '#3a0507', 5); for (const [q, f] of fields) this.both(q, f); }
  text(t: string, x: number, y: number, size: number, f = '#cfd4d8') { const c = this.c, [X, Y] = this.at(x, y); c.fillStyle = f; c.font = `700 ${size * 519}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (f === '#cfd4d8') { c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeText(t, X, Y); } c.fillText(t, X, Y); }
  /** The hollow for the plate and lines of the boot lid. */
  lid(w: number, y0: number, y1: number) { this.line([[0, y0], [w, y0], [w + 0.05, y0 + 0.06], [w + 0.07, y1]], GAP, 3); }
}
/** The two kidneys of a BMW: inner and outer edge, top and bottom. */
const kidneys = (h: Hand, x0: number, x1: number, y0: number, y1: number) => { h.both([[x0, y1 - 0.012], [x0 + 0.03, y1], [x1 - 0.03, y1], [x1, y1 - 0.03], [x1 - 0.025, y0 + 0.012], [x1 - 0.06, y0], [x0 + 0.03, y0], [x0, y0 + 0.035]], DARK, '#dfe4e8', 9); for (let x = x0 + 0.04; x < x1 - 0.03; x += 0.036) h.line([[x, y1 - 0.02], [x, y0 + 0.02]], '#5b6268', 4); };
/** A tilted oval lamp. */
const oval = (x: number, y: number, a: number, b: number, t: number): Poly => Array.from({ length: 24 }, (_, i) => { const k = (i * Math.PI) / 12, u = Math.cos(k) * a, v = Math.sin(k) * b; return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; });
const AMBER = '#e08a24', CLEAR = '#e8dcdc', PALE = '#e4443f';

export const SPECS: Record<ModelId, Spec> = {
  golf: { badge: 'vw', text: 'Golf', len: 4.204, wid: 1.759, hei: 1.479, base: 2.578, front: 0.87, tyre: 0.316, body: 'hatch', nose: 0.79, cowl: [1.2, 1.01], wind: [2.0, 1.42], roof: [3.74, 1.4], rear: [4.04, 1.04], deck: 1.02, belt: [0.93, 1.0], doors: [1.28, 2.42, 3.36], glass: [3.62, 3.4], wheel: 'five', at: [0.685, 0.13, 0.93, 0.12],
    lampSide: [[0.1, 0.78], [0.62, 0.82], [0.36, 0.66], [0.1, 0.6]], tailSide: [[0.1, 1.03], [0.44, 1.0], [0.36, 0.84], [0.1, 0.8]],
    face: (h) => { h.lamp([[0.4, 0.74], [0.6, 0.79], [0.9, 0.8], [0.9, 0.62], [0.6, 0.6], [0.45, 0.63]], [[0.56, 0.695], [0.73, 0.7]].map(([x, y]) => [x, y, 0.062])); h.grille([[0.4, 0.735], [0.34, 0.625]], 'bars', 3, '#3b4046', undefined, 6); h.grille([[0.3, 0.5], [0.42, 0.27]], 'bars', 6, '#2a2d31'); h.both([[0.5, 0.42], [0.76, 0.44], [0.72, 0.3], [0.52, 0.28]], DARK); h.round(0.63, 0.36, 0.045); },
    tail: (h) => { h.lid(0.56, 0.62, 1.0); h.red([[0.5, 1.02], [0.9, 1.02], [0.9, 0.8], [0.56, 0.81]], [[[[0.6, 0.94], [0.72, 0.94], [0.72, 0.86], [0.6, 0.86]], CLEAR]]); h.round(0.76, 0.93, 0.055, PALE, '#7a0b0e'); h.one([[-0.55, 0.36], [0.55, 0.36], [0.5, 0.24], [-0.5, 0.24]], '#16181a'); } },
  golf2: { badge: 'vw', text: 'Golf', len: 3.985, wid: 1.665, hei: 1.415, base: 2.475, front: 0.77, tyre: 0.29, body: 'hatch', box: 0.75, nose: 0.8, cowl: [1.12, 0.95], wind: [1.72, 1.36], roof: [3.5, 1.35], rear: [3.86, 0.98], deck: 0.96, belt: [0.88, 0.92], doors: [1.16, 2.24, 3.1], glass: [3.42, 3.24], wheel: 'steel', strip: '#191b1d', low: '#1b1d1f', at: [0.68, 0.11, 0.82, 0.09],
    lampSide: [[0.0, 0.5], [0.24, 0.5], [0.24, 0.44], [0, 0.44]], tailSide: [[0.05, 0.86], [0.2, 0.86], [0.2, 0.62], [0.05, 0.62]],
    face: (h) => { h.grille([[0.74, 0.775], [0.74, 0.585]], 'bars', 7, '#2b2e32', '#1a1c1e', 6); h.round(0.62, 0.68, 0.088); h.mid([[0.83, 0.55], [0.83, 0.33]], '#1b1d1f'); h.both([[0.5, 0.5], [0.72, 0.5], [0.72, 0.43], [0.5, 0.43]], AMBER); h.grille([[0.36, 0.4], [0.36, 0.34]], 'bars', 3, '#303438'); },
    tail: (h) => { h.lid(0.6, 0.58, 0.95); h.red([[0.56, 0.86], [0.8, 0.86], [0.8, 0.62], [0.56, 0.62]], [[[[0.58, 0.845], [0.78, 0.845], [0.78, 0.79], [0.58, 0.79]], AMBER], [[[0.58, 0.69], [0.67, 0.69], [0.67, 0.635], [0.58, 0.635]], CLEAR]]); h.mid([[0.83, 0.56], [0.83, 0.34]], '#1b1d1f'); h.text('GL', 0.42, 0.82, 0.05); } },
  passat: { badge: 'vw', text: 'PASSAT', len: 4.774, wid: 1.82, hei: 1.517, base: 2.709, front: 0.93, tyre: 0.325, body: 'wagon', nose: 0.78, cowl: [1.4, 1.0], wind: [2.24, 1.42], roof: [4.3, 1.44], rear: [4.6, 1.06], deck: 1.04, belt: [0.92, 1.0], doors: [1.44, 2.6, 3.56], glass: [4.42, 4.24], wheel: 'seven', chrome: true, rails: true, at: [0.67, 0.15, 0.96, 0.13],
    lampSide: [[0.1, 0.78], [0.66, 0.83], [0.4, 0.68], [0.1, 0.62]], tailSide: [[0.1, 1.04], [0.42, 1.03], [0.38, 0.86], [0.1, 0.82]],
    face: (h) => { h.lamp([[0.42, 0.75], [0.62, 0.79], [0.92, 0.8], [0.92, 0.64], [0.6, 0.61], [0.45, 0.64]], [[0.57, 0.695, 0.058], [0.74, 0.705, 0.064]]); h.grille([[0.39, 0.77], [0.3, 0.4]], 'bars', 6, '#c6ccd1', '#dfe4e8', 9); h.both([[0.42, 0.42], [0.8, 0.46], [0.8, 0.3], [0.42, 0.29]], DARK); h.round(0.66, 0.375, 0.042); },
    tail: (h) => { h.lid(0.6, 0.62, 1.03); h.red([[0.5, 1.03], [0.92, 1.05], [0.92, 0.83], [0.52, 0.86]], [[[[0.54, 0.97], [0.68, 0.97], [0.68, 0.91], [0.54, 0.91]], CLEAR]]); h.round(0.78, 0.94, 0.062, PALE, '#7a0b0e'); h.mid([[0.52, 0.845], [0.52, 0.825]], '#dfe4e8'); h.text('PASSAT', -0.38, 0.79, 0.045); h.text('TDI', 0.42, 0.79, 0.045); } },
  a4: { badge: 'audi', text: 'A4', len: 4.703, wid: 1.826, hei: 1.427, base: 2.808, front: 0.82, tyre: 0.33, body: 'sedan', nose: 0.76, cowl: [1.46, 0.98], wind: [2.34, 1.37], roof: [3.42, 1.35], rear: [4.1, 1.0], deck: 0.99, belt: [0.9, 0.955], doors: [1.42, 2.58, 3.56], glass: [3.9, 3.5], wheel: 'ten', chrome: true, at: [0.705, 0.1, 0.88, 0.095],
    lampSide: [[0.1, 0.77], [0.56, 0.79], [0.36, 0.67], [0.1, 0.62]], tailSide: [[0.1, 0.95], [0.4, 0.93], [0.32, 0.8], [0.1, 0.78]],
    face: (h) => { h.lamp([[0.42, 0.72], [0.62, 0.765], [0.92, 0.785], [0.92, 0.65], [0.62, 0.6], [0.45, 0.63]], [[0.6, 0.685, 0.05], [0.76, 0.705, 0.052]], '#59636b'); h.line([[0.46, 0.635], [0.62, 0.613], [0.9, 0.66]], '#ffffff', 9); h.grille([[0.33, 0.775], [0.38, 0.66], [0.34, 0.5], [0.28, 0.31]], 'bars', 11, '#3d4348', '#d5dade', 5); h.both([[0.46, 0.5], [0.8, 0.52], [0.82, 0.33], [0.5, 0.29]], DARK); h.round(0.65, 0.41, 0.042); },
    tail: (h) => { h.lid(0.56, 0.62, 0.97); h.red([[0.42, 0.93], [0.92, 0.96], [0.92, 0.78], [0.46, 0.79]], [[[[0.46, 0.85], [0.6, 0.85], [0.6, 0.81], [0.47, 0.81]], CLEAR]]); h.line([[0.5, 0.915], [0.86, 0.93], [0.86, 0.82]], '#ff5a4e', 7); h.text('A4', -0.34, 0.9, 0.06); h.text('TDI', 0.33, 0.9, 0.05); h.one([[-0.6, 0.36], [0.6, 0.36], [0.54, 0.22], [-0.54, 0.22]], '#17191b'); h.round(0.5, 0.27, 0.035, '#0a0a0b', '#c8cdd1'); } },
  bmw3: { badge: 'bmw', text: '320d', len: 4.52, wid: 1.817, hei: 1.421, base: 2.76, front: 0.76, tyre: 0.328, body: 'sedan', nose: 0.77, cowl: [1.5, 0.98], wind: [2.34, 1.36], roof: [3.3, 1.34], rear: [3.94, 1.02], deck: 1.0, belt: [0.9, 0.965], doors: [1.44, 2.54, 3.46], glass: [3.82, 3.42], wheel: 'star', chrome: true, at: [0.8, 0.085, 0.9, 0.085],
    lampSide: [[0.1, 0.77], [0.52, 0.8], [0.36, 0.68], [0.1, 0.63]], tailSide: [[0.1, 0.97], [0.44, 0.93], [0.36, 0.8], [0.1, 0.79]],
    face: (h) => { h.lamp([[0.38, 0.73], [0.6, 0.765], [0.92, 0.785], [0.92, 0.655], [0.62, 0.61], [0.41, 0.62]], [[0.53, 0.687, 0.057], [0.7, 0.695, 0.06]], '#6d7880'); for (const s of [1]) h.both([[0.03 * s, 0.735], [0.25, 0.745], [0.3, 0.71], [0.28, 0.625], [0.05, 0.62], [0.025, 0.66]], DARK, '#dfe4e8', 9); for (const x of [0.07, 0.11, 0.15, 0.19, 0.23]) h.line([[x, 0.725], [x + 0.005, 0.635]], '#5b6268', 4); h.grille([[0.42, 0.48], [0.38, 0.29]], 'mesh', 6, '#2c3034'); h.both([[0.5, 0.46], [0.8, 0.49], [0.8, 0.34], [0.54, 0.3]], DARK); h.round(0.66, 0.4, 0.045); },
    tail: (h) => { h.lid(0.55, 0.64, 0.98); h.red([[0.42, 0.93], [0.92, 0.98], [0.92, 0.79], [0.6, 0.77], [0.44, 0.82]], [[[[0.46, 0.89], [0.62, 0.905], [0.62, 0.86], [0.46, 0.855]], CLEAR], [[[0.66, 0.955], [0.9, 0.97], [0.9, 0.925], [0.66, 0.915]], AMBER]]); h.text('320d', -0.36, 0.95, 0.055); h.one([[-0.45, 0.34], [0.45, 0.34], [0.42, 0.22], [-0.42, 0.22]], '#17191b'); h.round(0.36, 0.26, 0.032, '#0a0a0b', '#c8cdd1'); } },
  cclass: { badge: 'mercedes', text: 'C 220', len: 4.581, wid: 1.77, hei: 1.447, base: 2.76, front: 0.79, tyre: 0.325, body: 'sedan', nose: 0.8, cowl: [1.42, 1.0], wind: [2.26, 1.39], roof: [3.3, 1.37], rear: [3.96, 1.05], deck: 1.02, belt: [0.92, 0.985], doors: [1.4, 2.52, 3.48], glass: [3.86, 3.44], wheel: 'seven', chrome: true, at: [0.66, 0.2, 0.93, 0.09],
    lampSide: [[0.1, 0.8], [0.6, 0.84], [0.38, 0.68], [0.1, 0.63]], tailSide: [[0.1, 0.99], [0.42, 0.95], [0.3, 0.8], [0.1, 0.78]],
    face: (h) => { h.lamp([[0.42, 0.77], [0.6, 0.81], [0.9, 0.82], [0.9, 0.67], [0.68, 0.6], [0.46, 0.62]], [[0.56, 0.7, 0.06], [0.73, 0.72, 0.058]]); h.grille([[0.37, 0.79], [0.38, 0.74], [0.32, 0.56], [0.27, 0.54]], 'bars', 4, '#cfd5d9', '#e3e8eb', 11); h.grille([[0.42, 0.45], [0.38, 0.3]], 'mesh', 5, '#2c3034'); h.both([[0.5, 0.45], [0.78, 0.47], [0.78, 0.34], [0.54, 0.3]], DARK); h.round(0.64, 0.385, 0.045); },
    tail: (h) => { h.lid(0.55, 0.64, 1.0); h.red([[0.46, 0.94], [0.9, 1.0], [0.9, 0.78], [0.5, 0.78]], [[[[0.5, 0.9], [0.64, 0.92], [0.64, 0.86], [0.5, 0.85]], CLEAR], [[[0.68, 0.93], [0.88, 0.955], [0.88, 0.9], [0.68, 0.885]], AMBER]]); h.mid([[0.32, 0.86], [0.32, 0.835]], '#dfe4e8'); h.text('C 220', -0.36, 0.97, 0.05); h.text('CDI', 0.36, 0.97, 0.05); } },
  astra: { badge: 'opel', text: 'Astra', len: 4.249, wid: 1.753, hei: 1.46, base: 2.614, front: 0.88, tyre: 0.316, body: 'hatch', nose: 0.79, cowl: [1.2, 1.0], wind: [2.04, 1.41], roof: [3.7, 1.37], rear: [4.08, 1.04], deck: 1.01, belt: [0.92, 1.0], doors: [1.28, 2.44, 3.38], glass: [3.72, 3.4], wheel: 'cover', at: [0.705, 0.12, 0.9, 0.11],
    lampSide: [[0.1, 0.8], [0.74, 0.88], [0.44, 0.68], [0.1, 0.61]], tailSide: [[0.08, 1.12], [0.34, 1.1], [0.42, 0.84], [0.08, 0.8]],
    face: (h) => { h.lamp([[0.38, 0.72], [0.6, 0.79], [0.9, 0.83], [0.9, 0.65], [0.64, 0.59], [0.44, 0.63]], [[0.55, 0.69, 0.055], [0.71, 0.705, 0.06]]); h.grille([[0.36, 0.735], [0.32, 0.6]], 'bars', 3, '#33383c'); h.mid([[0.36, 0.72], [0.36, 0.69]], '#d9dde0'); h.grille([[0.4, 0.49], [0.46, 0.27]], 'mesh', 6, '#2a2e32'); h.both([[0.56, 0.42], [0.76, 0.44], [0.74, 0.32], [0.58, 0.3]], DARK); h.round(0.66, 0.37, 0.042); },
    tail: (h) => { h.lid(0.56, 0.6, 1.0); h.red([[0.64, 1.12], [0.9, 1.14], [0.9, 0.8], [0.52, 0.8], [0.58, 0.92]], [[[[0.62, 0.88], [0.72, 0.88], [0.72, 0.82], [0.58, 0.82]], CLEAR], [[[0.72, 1.06], [0.86, 1.07], [0.86, 1.0], [0.72, 0.99]], AMBER]]); h.text('ASTRA', -0.38, 0.84, 0.042); } },
  octavia: { badge: 'skoda', text: 'OCTAVIA', len: 4.569, wid: 1.769, hei: 1.462, base: 2.578, front: 0.92, tyre: 0.318, body: 'sedan', nose: 0.81, cowl: [1.34, 1.01], wind: [2.12, 1.41], roof: [3.5, 1.36], rear: [4.3, 1.04], deck: 1.02, belt: [0.92, 0.99], doors: [1.38, 2.5, 3.44], glass: [3.94, 3.5], wheel: 'five', at: [0.79, 0.1, 0.92, 0.1],
    lampSide: [[0.1, 0.79], [0.54, 0.82], [0.38, 0.67], [0.1, 0.62]], tailSide: [[0.1, 1.0], [0.4, 0.97], [0.34, 0.74], [0.1, 0.72]],
    face: (h) => { h.lamp([[0.42, 0.77], [0.6, 0.8], [0.9, 0.81], [0.9, 0.64], [0.6, 0.6], [0.46, 0.62]], [[0.56, 0.7, 0.06], [0.73, 0.705, 0.06]]); h.grille([[0.4, 0.765], [0.33, 0.6]], 'slats', 19, '#4a5056', '#d9dee2', 5); h.grille([[0.42, 0.47], [0.44, 0.29]], 'bars', 5, '#2b2f33'); h.both([[0.52, 0.45], [0.78, 0.46], [0.76, 0.32], [0.55, 0.3]], DARK); h.round(0.65, 0.385, 0.045); },
    tail: (h) => { h.lid(0.56, 0.62, 1.0); h.red([[0.54, 0.99], [0.9, 1.01], [0.9, 0.72], [0.66, 0.72], [0.54, 0.86]], [[[[0.62, 0.8], [0.7, 0.8], [0.72, 0.74], [0.66, 0.74]], CLEAR]]); h.line([[0.84, 0.95], [0.64, 0.95], [0.64, 0.87], [0.84, 0.77]], '#ff5a4e', 8); h.text('ŠKODA', 0.36, 0.83, 0.042); h.text('OCTAVIA', -0.36, 0.83, 0.042); } },
  p206: { badge: 'peugeot', text: '206', len: 3.835, wid: 1.652, hei: 1.428, base: 2.442, front: 0.79, tyre: 0.29, body: 'hatch', nose: 0.7, cowl: [1.06, 0.95], wind: [1.86, 1.38], roof: [3.3, 1.35], rear: [3.68, 1.0], deck: 0.97, belt: [0.88, 0.96], doors: [1.12, 2.24, 3.06], glass: [3.36, 3.06], wheel: 'cover', at: [0.7, 0.11, 0.86, 0.1],
    lampSide: [[0.05, 0.68], [0.86, 0.87], [0.5, 0.66], [0.05, 0.56]], tailSide: [[0.08, 0.97], [0.36, 0.95], [0.3, 0.7], [0.08, 0.68]],
    face: (h) => { h.lamp([[0.32, 0.62], [0.56, 0.72], [0.86, 0.8], [0.86, 0.66], [0.6, 0.57], [0.38, 0.55]], [[0.5, 0.63, 0.045], [0.67, 0.675, 0.058]]); h.grille([[0.3, 0.5], [0.4, 0.44], [0.32, 0.27]], 'bars', 6, '#2c3034'); h.both([[0.5, 0.42], [0.72, 0.45], [0.7, 0.33], [0.54, 0.31]], DARK); h.round(0.61, 0.38, 0.042); },
    tail: (h) => { h.lid(0.5, 0.58, 0.96); h.red([[0.52, 0.96], [0.86, 0.98], [0.86, 0.68], [0.6, 0.68]], [[[[0.6, 0.93], [0.84, 0.94], [0.84, 0.88], [0.6, 0.875]], AMBER], [[[0.62, 0.77], [0.74, 0.77], [0.74, 0.7], [0.64, 0.7]], CLEAR]]); h.text('206', -0.34, 0.84, 0.06); } },
  clio: { badge: 'renault', text: 'CLIO', len: 3.986, wid: 1.707, hei: 1.493, base: 2.575, front: 0.78, tyre: 0.305, body: 'hatch', nose: 0.78, cowl: [1.04, 1.0], wind: [1.88, 1.43], roof: [3.42, 1.41], rear: [3.82, 1.05], deck: 1.02, belt: [0.93, 1.01], doors: [1.12, 2.28, 3.16], glass: [3.42, 3.2], wheel: 'cover', at: [0.71, 0.15, 0.94, 0.13],
    lampSide: [[0.08, 0.8], [0.72, 0.9], [0.44, 0.7], [0.08, 0.62]], tailSide: [[0.08, 1.05], [0.34, 1.04], [0.3, 0.76], [0.08, 0.74]],
    face: (h) => { h.lamp([[0.34, 0.7], [0.56, 0.8], [0.88, 0.84], [0.88, 0.66], [0.6, 0.6], [0.4, 0.62]], [[0.53, 0.69, 0.052], [0.7, 0.72, 0.06]]); h.grille([[0.32, 0.66], [0.28, 0.6]], 'bars', 2, '#383d42'); h.grille([[0.46, 0.48], [0.54, 0.3], [0.46, 0.25]], 'bars', 6, '#2b2f33'); h.both([[0.62, 0.42], [0.76, 0.44], [0.74, 0.34], [0.62, 0.32]], DARK); h.round(0.69, 0.38, 0.036); },
    tail: (h) => { h.lid(0.54, 0.6, 1.02); h.red([[0.58, 1.04], [0.88, 1.06], [0.88, 0.74], [0.62, 0.74]], [[[[0.64, 0.85], [0.76, 0.85], [0.76, 0.78], [0.65, 0.78]], CLEAR]]); h.round(0.75, 0.96, 0.052, PALE, '#7a0b0e'); h.text('CLIO', -0.38, 0.84, 0.045); } },
  focus: { badge: 'ford', text: 'Focus', len: 4.342, wid: 1.8, hei: 1.497, base: 2.64, front: 0.87, tyre: 0.318, body: 'hatch', nose: 0.79, cowl: [1.22, 1.01], wind: [2.08, 1.44], roof: [3.78, 1.39], rear: [4.18, 1.06], deck: 1.03, belt: [0.94, 1.02], doors: [1.3, 2.48, 3.44], glass: [3.84, 3.5], wheel: 'five', at: [0.73, 0.075, 0.93, 0.07],
    lampSide: [[0.1, 0.8], [0.66, 0.87], [0.42, 0.68], [0.1, 0.62]], tailSide: [[0.08, 1.3], [0.32, 1.26], [0.38, 0.98], [0.08, 0.94]],
    face: (h) => { h.lamp([[0.4, 0.74], [0.6, 0.8], [0.9, 0.83], [0.9, 0.66], [0.62, 0.6], [0.43, 0.64]], [[0.56, 0.7, 0.056], [0.73, 0.715, 0.06]]); h.grille([[0.37, 0.77], [0.36, 0.68]], 'bars', 2, '#8f979d', '#c9ced2'); h.grille([[0.36, 0.52], [0.52, 0.28]], 'mesh', 7, '#2b2f33'); h.both([[0.6, 0.45], [0.8, 0.47], [0.78, 0.33], [0.64, 0.3]], DARK); h.round(0.7, 0.39, 0.045); },
    tail: (h) => { h.lid(0.6, 0.64, 1.02); h.red([[0.64, 1.2], [0.92, 1.2], [0.92, 0.94], [0.72, 0.96]], [[[[0.72, 1.06], [0.82, 1.06], [0.83, 1.0], [0.74, 1.0]], CLEAR]]); h.text('Focus', -0.4, 0.9, 0.055); } },
  punto: { badge: 'fiat', text: 'PUNTO', len: 3.84, wid: 1.66, hei: 1.48, base: 2.46, front: 0.76, tyre: 0.29, body: 'hatch', nose: 0.74, cowl: [1.0, 0.98], wind: [1.8, 1.42], roof: [3.36, 1.4], rear: [3.7, 1.02], deck: 0.99, belt: [0.9, 0.98], doors: [1.08, 2.24, 3.08], glass: [3.36, 3.12], wheel: 'steel', at: [0.67, 0.095, 0.88, 0.09],
    lampSide: [[0.06, 0.75], [0.64, 0.85], [0.4, 0.67], [0.06, 0.58]], tailSide: [[0.06, 1.36], [0.24, 1.34], [0.32, 0.9], [0.06, 0.86]],
    face: (h) => { h.lamp([[0.34, 0.67], [0.54, 0.75], [0.86, 0.79], [0.86, 0.64], [0.6, 0.56], [0.4, 0.58]], [[0.51, 0.655, 0.048], [0.67, 0.68, 0.056]]); h.mid([[0.3, 0.69], [0.28, 0.65]], DARK); h.grille([[0.42, 0.46], [0.46, 0.28]], 'bars', 5, '#2b2f33'); h.both([[0.55, 0.42], [0.74, 0.44], [0.72, 0.33], [0.57, 0.32]], DARK); h.round(0.64, 0.38, 0.04); },
    tail: (h) => { h.lid(0.58, 0.6, 0.98); h.red([[0.68, 1.2], [0.88, 1.2], [0.88, 0.86], [0.64, 0.88]], [[[[0.7, 1.1], [0.86, 1.1], [0.86, 1.03], [0.7, 1.03]], AMBER], [[[0.67, 0.95], [0.78, 0.95], [0.78, 0.89], [0.66, 0.9]], CLEAR]]); h.text('PUNTO', -0.36, 0.86, 0.042); } },
  yugo: { badge: 'yugo', text: 'YUGO 45', len: 3.49, wid: 1.542, hei: 1.392, base: 2.15, front: 0.67, tyre: 0.27, body: 'hatch', box: 1, two: true, nose: 0.74, cowl: [1.0, 0.9], wind: [1.52, 1.34], roof: [3.04, 1.33], rear: [3.36, 0.93], deck: 0.9, belt: [0.84, 0.88], doors: [1.04, 2.14, 2.14], glass: [2.98, 2.82], wheel: 'steel', strip: '#191b1d', low: '#1b1d1f', at: [0.64, 0.07, 0.815, 0.055],
    lampSide: [[0, 0.5], [0.2, 0.5], [0.2, 0.44], [0, 0.44]], tailSide: [[0.04, 0.8], [0.16, 0.8], [0.16, 0.6], [0.04, 0.6]],
    face: (h) => { h.grille([[0.7, 0.72], [0.7, 0.55]], 'bars', 8, '#34383c', '#17191b', 5); h.both([[0.42, 0.71], [0.67, 0.71], [0.67, 0.56], [0.42, 0.56]], '#c9d1d6', '#17191b', 6); h.round(0.545, 0.635, 0.06); h.mid([[0.8, 0.52], [0.8, 0.31]], '#1b1d1f'); h.both([[0.48, 0.47], [0.66, 0.47], [0.66, 0.41], [0.48, 0.41]], AMBER); },
    tail: (h) => { h.lid(0.54, 0.56, 0.88); h.red([[0.42, 0.79], [0.75, 0.79], [0.75, 0.61], [0.42, 0.61]], [[[[0.63, 0.775], [0.735, 0.775], [0.735, 0.625], [0.63, 0.625]], AMBER], [[[0.43, 0.775], [0.5, 0.775], [0.5, 0.625], [0.43, 0.625]], CLEAR]]); h.mid([[0.8, 0.53], [0.8, 0.32]], '#1b1d1f'); h.text('YUGO 45', -0.24, 0.84, 0.045, '#23272a'); } },
  duster: { badge: 'dacia', text: 'DUSTER', len: 4.315, wid: 1.822, hei: 1.63, base: 2.673, front: 0.82, tyre: 0.355, sill: 0.28, body: 'suv', nose: 0.96, cowl: [1.22, 1.14], wind: [1.98, 1.55], roof: [3.76, 1.54], rear: [4.12, 1.18], deck: 1.15, belt: [1.05, 1.13], doors: [1.3, 2.46, 3.4], glass: [3.86, 3.6], wheel: 'five', clad: true, low: '#1e2022', rails: true, at: [0.86, 0.1, 1.0, 0.085],
    lampSide: [[0.1, 0.97], [0.56, 1.0], [0.4, 0.82], [0.1, 0.78]], tailSide: [[0.08, 1.12], [0.28, 1.12], [0.3, 0.86], [0.08, 0.84]],
    face: (h) => { h.lamp([[0.44, 0.93], [0.62, 0.96], [0.92, 0.97], [0.92, 0.79], [0.62, 0.76], [0.47, 0.79]], [[0.58, 0.86, 0.066], [0.76, 0.87, 0.062]]); h.grille([[0.41, 0.93], [0.36, 0.77]], 'bars', 3, '#c4cacf', '#aab1b6', 9); h.mid([[0.92, 0.52], [0.92, 0.2]], '#1e2022'); h.mid([[0.5, 0.42], [0.42, 0.26]], '#b9bfc3'); h.grille([[0.5, 0.68], [0.46, 0.54]], 'bars', 4, '#2b2f33'); h.round(0.7, 0.47, 0.05); },
    tail: (h) => { h.lid(0.6, 0.72, 1.14); h.red([[0.7, 1.13], [0.92, 1.13], [0.92, 0.84], [0.72, 0.84]], [[[[0.73, 0.94], [0.83, 0.94], [0.83, 0.87], [0.73, 0.87]], CLEAR]]); h.mid([[0.92, 0.56], [0.92, 0.2]], '#1e2022'); h.mid([[0.46, 0.42], [0.4, 0.28]], '#b9bfc3'); h.text('DUSTER', -0.44, 0.92, 0.05); }, plate: 0.8 },
  yaris: { badge: 'toyota', text: 'YARIS', len: 3.75, wid: 1.695, hei: 1.53, base: 2.46, front: 0.74, tyre: 0.297, body: 'hatch', nose: 0.78, cowl: [0.92, 1.0], wind: [1.76, 1.46], roof: [3.26, 1.44], rear: [3.6, 1.06], deck: 1.03, belt: [0.94, 1.03], doors: [1.04, 2.2, 3.02], glass: [3.24, 3.06], wheel: 'cover', at: [0.71, 0.085, 0.95, 0.085],
    lampSide: [[0.06, 0.79], [0.68, 0.92], [0.42, 0.7], [0.06, 0.62]], tailSide: [[0.06, 1.12], [0.28, 1.1], [0.3, 0.82], [0.06, 0.8]],
    face: (h) => { h.lamp([[0.34, 0.68], [0.56, 0.79], [0.87, 0.84], [0.87, 0.67], [0.62, 0.58], [0.42, 0.6]], [[0.54, 0.685, 0.052], [0.7, 0.715, 0.058]]); h.mid([[0.3, 0.68], [0.26, 0.64]], DARK); h.grille([[0.42, 0.5], [0.5, 0.27]], 'bars', 6, '#2b2f33'); h.both([[0.58, 0.42], [0.76, 0.44], [0.74, 0.33], [0.6, 0.31]], DARK); h.round(0.67, 0.38, 0.04); },
    tail: (h) => { h.lid(0.56, 0.62, 1.03); h.red([[0.62, 1.12], [0.88, 1.13], [0.88, 0.8], [0.64, 0.82]], [[[[0.67, 0.91], [0.79, 0.91], [0.79, 0.84], [0.67, 0.84]], CLEAR]]); h.text('YARIS', -0.38, 0.86, 0.045); } },
  c3: { badge: 'citroen', text: 'C3', len: 3.85, wid: 1.667, hei: 1.519, base: 2.46, front: 0.77, tyre: 0.297, body: 'hatch', nose: 0.8, cowl: [0.96, 1.02], wind: [1.8, 1.46], roof: [3.2, 1.42], rear: [3.7, 1.04], deck: 1.01, belt: [0.94, 1.02], doors: [1.08, 2.24, 3.06], glass: [3.38, 3.1], wheel: 'seven', at: [0.755, 0.1, 0.92, 0.1],
    lampSide: [[0.06, 0.81], [0.62, 0.92], [0.4, 0.71], [0.06, 0.64]], tailSide: [[0.06, 1.08], [0.28, 1.06], [0.28, 0.78], [0.06, 0.76]],
    face: (h) => { h.lamp([[0.36, 0.76], [0.56, 0.82], [0.86, 0.85], [0.86, 0.68], [0.62, 0.61], [0.4, 0.65]], [[0.54, 0.72, 0.056], [0.7, 0.735, 0.058]]); h.line([[0.05, 0.745], [0.4, 0.735]], '#c6ccd0', 8); h.line([[0.05, 0.715], [0.4, 0.695]], '#c6ccd0', 8); h.grille([[0.38, 0.5], [0.46, 0.28]], 'bars', 6, '#2b2f33'); h.both([[0.55, 0.43], [0.74, 0.45], [0.72, 0.33], [0.57, 0.31]], DARK); h.round(0.64, 0.38, 0.042); },
    tail: (h) => { h.lid(0.54, 0.6, 1.0); h.red([[0.6, 1.07], [0.86, 1.09], [0.86, 0.76], [0.62, 0.78]], [[[[0.65, 0.87], [0.78, 0.87], [0.78, 0.8], [0.65, 0.8]], CLEAR]]); h.round(0.745, 0.98, 0.046, PALE, '#7a0b0e'); h.text('C3', -0.36, 0.86, 0.065); } },
  e92: { badge: 'bmw', text: '335i', len: 4.58, wid: 1.782, hei: 1.378, base: 2.76, front: 0.78, tyre: 0.332, body: 'sedan', two: true, nose: 0.75, cowl: [1.52, 0.955], wind: [2.42, 1.325], roof: [3.26, 1.305], rear: [4.02, 0.99], deck: 0.975, belt: [0.87, 0.945], doors: [1.46, 2.86, 2.86], glass: [3.84, 3.34], wheel: 'star', chrome: true, at: [0.785, 0.085, 0.885, 0.085],
    lampSide: [[0.1, 0.745], [0.56, 0.775], [0.4, 0.665], [0.1, 0.625]], tailSide: [[0.1, 0.945], [0.5, 0.9], [0.4, 0.79], [0.1, 0.775]],
    face: (h) => { h.lamp([[0.36, 0.7], [0.6, 0.745], [0.92, 0.765], [0.92, 0.65], [0.64, 0.605], [0.4, 0.61]], [[0.53, 0.675, 0.05], [0.7, 0.688, 0.055]], '#4d565d'); for (const x of [0.53, 0.7]) h.round(x, x < 0.6 ? 0.675 : 0.688, 0.028, '#ffffff', '#f6e9c0'); kidneys(h, 0.022, 0.29, 0.615, 0.725); h.grille([[0.4, 0.44], [0.46, 0.27]], 'mesh', 6, '#2c3034'); h.both([[0.54, 0.45], [0.84, 0.5], [0.84, 0.32], [0.6, 0.28]], DARK); h.round(0.7, 0.39, 0.042); },
    tail: (h) => { h.lid(0.55, 0.62, 0.955); h.red([[0.42, 0.895], [0.92, 0.95], [0.92, 0.775], [0.66, 0.755], [0.6, 0.825], [0.43, 0.835]], [[[[0.46, 0.862], [0.58, 0.868], [0.58, 0.842], [0.46, 0.846]], CLEAR]]); for (const y of [0.91, 0.87]) h.line([[0.5, y - 0.025], [0.7, y], [0.88, y + 0.012], [0.88, y - 0.06]], '#ff5a4e', 6); h.text('335i', -0.36, 0.925, 0.055); h.one([[-0.55, 0.35], [0.55, 0.35], [0.5, 0.21], [-0.5, 0.21]], '#17191b'); h.round(0.44, 0.27, 0.042, '#0a0a0b', '#c8cdd1'); } },
  p407: { badge: 'peugeot', text: '407', len: 4.676, wid: 1.811, hei: 1.445, base: 2.725, front: 1.02, tyre: 0.328, body: 'sedan', nose: 0.73, cowl: [1.3, 0.97], wind: [2.38, 1.385], roof: [3.42, 1.37], rear: [4.14, 1.05], deck: 1.025, belt: [0.89, 0.99], doors: [1.56, 2.68, 3.62], glass: [3.94, 3.5], wheel: 'five', chrome: true, at: [0.69, 0.13, 0.935, 0.105],
    lampSide: [[0.05, 0.7], [0.98, 0.86], [0.62, 0.7], [0.05, 0.6]], tailSide: [[0.08, 1.0], [0.42, 0.98], [0.34, 0.8], [0.08, 0.78]],
    face: (h) => { h.lamp([[0.43, 0.645], [0.62, 0.725], [0.92, 0.8], [0.92, 0.68], [0.7, 0.6], [0.47, 0.585]], [[0.6, 0.65, 0.04], [0.75, 0.695, 0.052]]); h.grille([[0.26, 0.6], [0.52, 0.52], [0.56, 0.42], [0.44, 0.26]], 'bars', 9, '#3a4046', '#cdd3d7', 6); h.both([[0.66, 0.43], [0.84, 0.47], [0.82, 0.35], [0.68, 0.32]], DARK); h.round(0.75, 0.395, 0.04); },
    tail: (h) => { h.lid(0.56, 0.62, 1.005); h.red([[0.46, 0.97], [0.92, 1.01], [0.92, 0.79], [0.52, 0.8]], [[[[0.5, 0.88], [0.64, 0.885], [0.64, 0.83], [0.53, 0.83]], CLEAR], [[[0.68, 0.965], [0.88, 0.98], [0.88, 0.93], [0.68, 0.92]], AMBER]]); h.mid([[0.34, 0.85], [0.34, 0.83]], '#dfe4e8'); h.text('407', -0.38, 0.955, 0.06); h.text('HDi', 0.36, 0.955, 0.05); } },
  f11: { badge: 'bmw', text: '520d', len: 4.907, wid: 1.86, hei: 1.462, base: 2.968, front: 0.83, tyre: 0.342, body: 'wagon', nose: 0.8, cowl: [1.58, 1.0], wind: [2.5, 1.39], roof: [4.36, 1.375], rear: [4.76, 1.04], deck: 1.02, belt: [0.92, 0.985], doors: [1.56, 2.72, 3.72], glass: [4.56, 4.22], wheel: 'star', chrome: true, rails: true, at: [0.825, 0.085, 0.93, 0.09],
    lampSide: [[0.1, 0.79], [0.6, 0.83], [0.42, 0.7], [0.1, 0.645]], tailSide: [[0.1, 0.99], [0.62, 0.95], [0.5, 0.84], [0.1, 0.8]],
    face: (h) => { h.lamp([[0.38, 0.745], [0.62, 0.79], [0.94, 0.81], [0.94, 0.68], [0.64, 0.63], [0.4, 0.64]], [[0.55, 0.71, 0.056], [0.73, 0.725, 0.058]], '#4d565d'); for (const x of [0.55, 0.73]) h.round(x, x < 0.6 ? 0.71 : 0.725, 0.03, '#ffffff', '#f6e9c0'); kidneys(h, 0.022, 0.33, 0.6, 0.765); h.grille([[0.42, 0.44], [0.46, 0.29]], 'bars', 5, '#2c3034'); h.both([[0.54, 0.45], [0.86, 0.49], [0.86, 0.33], [0.6, 0.29]], DARK); h.round(0.71, 0.395, 0.043); },
    tail: (h) => { h.lid(0.6, 0.62, 1.01); h.red([[0.44, 0.955], [0.94, 1.0], [0.94, 0.8], [0.68, 0.785], [0.62, 0.86], [0.46, 0.875]], [[[[0.48, 0.905], [0.62, 0.912], [0.62, 0.882], [0.48, 0.885]], CLEAR]]); for (const y of [0.955, 0.91]) h.line([[0.52, y - 0.02], [0.72, y], [0.9, y + 0.012], [0.9, y - 0.07]], '#ff5a4e', 6); h.text('520d', -0.38, 0.985, 0.05); h.one([[-0.55, 0.36], [0.55, 0.36], [0.5, 0.22], [-0.5, 0.22]], '#17191b'); h.round(0.44, 0.275, 0.042, '#0a0a0b', '#c8cdd1'); } },
  giulia: { badge: 'alfa', text: 'Giulia', len: 4.643, wid: 1.86, hei: 1.436, base: 2.82, front: 0.8, tyre: 0.335, body: 'sedan', nose: 0.77, cowl: [1.56, 0.985], wind: [2.44, 1.37], roof: [3.36, 1.355], rear: [4.16, 1.04], deck: 1.03, belt: [0.9, 0.99], doors: [1.5, 2.62, 3.56], glass: [3.92, 3.44], wheel: 'five', chrome: true, at: [0.725, 0.1, 0.925, 0.1], plateAt: [-0.5, 0.5],
    lampSide: [[0.1, 0.765], [0.62, 0.8], [0.42, 0.7], [0.1, 0.655]], tailSide: [[0.08, 1.0], [0.46, 0.965], [0.36, 0.86], [0.08, 0.845]],
    face: (h) => { h.lamp([[0.42, 0.7], [0.64, 0.75], [0.94, 0.785], [0.94, 0.69], [0.68, 0.64], [0.45, 0.645]], [[0.6, 0.69, 0.034], [0.72, 0.705, 0.036], [0.83, 0.722, 0.034]], '#343b41'); h.line([[0.46, 0.655], [0.68, 0.65], [0.92, 0.7]], '#ffffff', 7); h.grille([[0.17, 0.68], [0.215, 0.63], [0.17, 0.47], [0.045, 0.3], [0.02, 0.285]], 'mesh', 9, '#3d4449', '#dfe4e8', 5); h.both([[0.27, 0.41], [0.86, 0.45], [0.84, 0.29], [0.2, 0.27]], DARK); for (const y of [0.36, 0.32]) h.line([[0.27, y], [0.82, y + 0.01]], '#2c3135', 5); },
    tail: (h) => { h.lid(0.56, 0.64, 1.01); h.red([[0.46, 0.955], [0.7, 0.985], [0.93, 1.0], [0.93, 0.855], [0.7, 0.845], [0.5, 0.87]], [[[[0.5, 0.905], [0.62, 0.91], [0.62, 0.88], [0.51, 0.885]], CLEAR]]); h.line([[0.52, 0.935], [0.72, 0.96], [0.88, 0.965], [0.88, 0.89], [0.68, 0.87]], '#ff6a5c', 7); h.text('Giulia', -0.32, 0.88, 0.06); h.one([[-0.68, 0.4], [0.68, 0.4], [0.6, 0.21], [-0.6, 0.21]], '#17191b'); h.round(0.5, 0.29, 0.045, '#0a0a0b', '#c8cdd1'); } },
  // The E-Class of 2002 to 2009: 4.818 m long, 1.822 wide, 2.854 between the axles, four oval lamps
  eclass: { badge: 'mercedes', text: 'E 220', len: 4.818, wid: 1.822, hei: 1.452, base: 2.854, front: 0.83, tyre: 0.328, body: 'sedan', nose: 0.8, cowl: [1.5, 0.99], wind: [2.4, 1.395], roof: [3.46, 1.385], rear: [4.2, 1.055], deck: 1.02, belt: [0.92, 1.0], doors: [1.47, 2.62, 3.62], glass: [4.06, 3.62], wheel: 'seven', chrome: true, strip: '#c3c9ce', star: true, stuck: true, at: [0.785, 0.055, 0.945, 0.095],
    lampSide: [[0.12, 0.79], [0.38, 0.835], [0.5, 0.78], [0.36, 0.67], [0.12, 0.63]], tailSide: [[0.1, 1.0], [0.5, 0.975], [0.36, 0.8], [0.1, 0.77]],
    face: (h) => {
      for (const [x, y, a, b, t] of [[0.735, 0.72, 0.125, 0.092, 0.3], [0.515, 0.69, 0.082, 0.074, 0.2]] as const) { h.both(oval(x, y, a + 0.014, b + 0.014, t), 'rgba(0,0,0,.4)'); h.both(oval(x, y, a, b, t), '#c3ccd2', '#eef2f4', 6); h.both(oval(x, y, a * 0.84, b * 0.84, t), '#7d8890'); h.round(x, y, b * 0.72); h.both(oval(x - a * 0.3, y + b * 0.4, a * 0.28, b * 0.13, t), 'rgba(255,255,255,.85)'); }
      h.grille([[0.3, 0.8], [0.35, 0.765], [0.29, 0.565], [0.22, 0.54]], 'bars', 6, '#c6ccd1', '#eef2f4', 9); h.mid([[0.012, 0.79], [0.012, 0.545]], '#dfe4e8');
      h.grille([[0.44, 0.41], [0.38, 0.29]], 'mesh', 5, '#2c3034'); h.both([[0.52, 0.42], [0.8, 0.44], [0.78, 0.32], [0.55, 0.29]], DARK); h.round(0.65, 0.368, 0.044); h.line([[0.34, 0.525], [0.9, 0.545]], '#c3c9ce', 7);
    },
    tail: (h) => { h.lid(0.56, 0.62, 1.0); h.red([[0.5, 0.955], [0.62, 0.99], [0.92, 1.01], [0.92, 0.76], [0.68, 0.745], [0.54, 0.8]], [[[[0.54, 0.91], [0.9, 0.93], [0.9, 0.885], [0.54, 0.87]], CLEAR], [[[0.56, 0.86], [0.9, 0.872], [0.9, 0.84], [0.57, 0.832]], AMBER]]); h.line([[0.54, 0.9], [0.92, 0.918]], 'rgba(255,255,255,.35)', 3); h.mid([[0.3, 0.845], [0.3, 0.818]], '#dfe4e8'); h.text('E 220', -0.36, 0.93, 0.05); h.text('CDI', 0.36, 0.93, 0.05); h.line([[0, 0.655], [0.9, 0.655]], '#c3c9ce', 6); } },
};

/* ---------- lines of a body ---------- */
/** Through all points, smooth, without swinging over. */
function curve(p: Poly) {
  const n = p.length, d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (x: number) => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, u = 1 - t; return p[i][1] * (1 + 2 * t) * u * u + p[i + 1][1] * (3 - 2 * t) * t * t + h * (m[i] * t * u * u - m[i + 1] * t * t * u); };
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const SHEET = { w: 2048, h: 2416 };
const ROW = { left: 0, right: 656, front: 1312, back: 1312, top: 1900 }, F = 519, WHITE: P2 = [1984, 2300];
const ARCH = 1.17, up = (h: number) => Math.max(1.02, h + 0.03);

function lines(s: Spec) {
  const L = s.len / 2, box = s.box ?? 0, at = (d: number) => d - L, sill = s.sill ?? 0.19, hw = s.wid / 2, axles = [at(s.front), at(s.front + s.base)], C0 = at(s.cowl[0]), C1 = at(s.rear[0]);
  const FC = -L + mix(0.3, 0.13, box), RC = s.body === 'sedan' ? L - 0.24 : C1, bow = mix(2.8, 6, box), arch = s.tyre * ARCH;
  const wide = curve([[FC, hw * mix(0.925, 0.985, box)], [axles[0], hw], [0, hw * mix(0.978, 0.995, box)], [axles[1], hw], [RC, hw * mix(0.94, 0.985, box)]]);
  const belt = curve([[FC, s.nose - 0.035], [C0, s.belt[0]], [(C0 + C1) / 2, (s.belt[0] + s.belt[1]) / 2 + 0.005], [Math.min(C1, RC - 0.02), s.belt[1]], ...(s.body === 'sedan' ? [[RC, s.deck - 0.035] as P2] : [])]);
  const mid = (s.belt[0] + s.belt[1]) / 2, form = curve(box > 0.5 ? [[0, 0.95], [0.14, 0.985], [0.5, 1], [0.62, 0.995], [0.95, 0.985], [1.1, 0.965]] : [[0, 0.92], [0.14, 0.97], [0.42, 1], [0.62, 0.984], [0.78, 0.99], [0.92, 0.97], [1, 0.945], [1.15, 0.92]]), swell = (y: number) => form((y - sill) / (mid - sill));
  const shoulder = (z: number) => wide(z) * swell(belt(z));
  const W = at(s.wind[0]), R = at(s.roof[0]), peak = (W + R) / 2 - 0.12, sag = 0.02;
  const ridge = curve([[-L + 0.03, s.nose - 0.02], [-L + 0.16, s.nose + 0.03], [mix(-L, C0, 0.55), mix(s.nose, s.cowl[1], 0.68) + 0.03], [C0 - 0.02, s.cowl[1]], [mix(C0, W, 0.5), mix(s.cowl[1], s.wind[1], 0.5) + sag], [W, s.wind[1]], [peak, s.hei], [R, s.roof[1]], [mix(R, C1, 0.5), mix(s.roof[1], s.rear[1], 0.5) + sag], [C1, s.rear[1]], ...(s.body === 'sedan' ? [[L - 0.16, s.deck] as P2, [L - 0.05, s.deck - 0.02] as P2] : [[L - 0.01, s.deck - 0.03] as P2])]);
  const cab = (z: number) => z > C0 && z < C1, drop = 0.042, railY = (z: number) => (cab(z) ? Math.max(belt(z), ridge(z) - drop * Math.min(1, (z - C0) / 0.2 + 0.4)) : belt(z));
  const lean = mix(0.225, 0.15, box) - (s.body === 'suv' ? 0.04 : 0), high = s.hei - drop - mid, railX = (z: number) => shoulder(z) - lean * Math.max(0, Math.min(1, (railY(z) - belt(z)) / high)) ** 0.9;
  const side = (z: number, y: number): V3 => { const b = belt(z); if (y <= b || !cab(z)) return [wide(z) * swell(y), y, z]; const t = Math.min(1, (y - b) / Math.max(0.001, railY(z) - b)); return [mix(shoulder(z), railX(z), t) + Math.sin(t * Math.PI) * 0.01, y, z]; };
  const top = (z: number, u: number): V3 => { const a = Math.abs(u), x = cab(z) ? railX(z) : shoulder(z), y = railY(z); return [u * x, y + (ridge(z) - y) * (1 - a ** mix(2.4, 5, box)), z]; };
  const lean0 = mix(0.09, 0.02, box), noseZ = curve([[sill, -L + 0.09], [sill + 0.13, -L + 0.012], [0.45, -L], [0.55, -L + 0.012], [0.62, -L + mix(0.035, 0.05, box)], [s.nose - 0.01, -L + 0.04 + lean0]]);
  const tailZ = curve([[sill, L - 0.09], [sill + 0.13, L - 0.01], [0.5, L], [0.57, L - 0.012], [0.64, L - 0.05], [s.deck - 0.06, L - (s.body === 'sedan' ? 0.06 : 0.07)], [s.deck + 0.02, L - (s.body === 'sedan' ? 0.05 : 0.1)]]);
  const nose = (u: number, y: number): V3 => { const z = noseZ(y); return [u * wide(FC) * swell(y), y, mix(z, FC, Math.abs(u) ** bow)]; }, tail = (u: number, y: number): V3 => { const z = tailZ(y); return [u * wide(RC) * swell(y), y, mix(z, RC, Math.abs(u) ** (bow + 0.8))]; };
  const Kx = 2048 / s.len, Ky = 646 / up(s.hei), T = 1410 / s.len, Y0 = up(Math.max(s.nose, s.deck) + 0.18);
  const map = {
    side: (k: number) => ([, y, z]: V3): P2 => [(k < 0 ? z + L : L - z) * Kx, (k < 0 ? ROW.left : ROW.right) + 650 - y * Ky],
    front: ([x, y]: V3): P2 => [512 - x * F, ROW.front + (Y0 - y) * F], back: ([x, y]: V3): P2 => [1536 + x * F, ROW.back + (Y0 - y) * F],
    top: ([x, , z]: V3): P2 => [(z + L) * T, ROW.top + 256 - x * 268],
  };
  return { L, box, at, sill, hw, axles, C0, C1, FC, RC, bow, arch, wide, belt, swell, shoulder, W, R, ridge, cab, railY, railX, side, top, noseZ, tailZ, nose, tail, map, Kx, Ky, T, clad: s.clad ? 0.06 : 0.012 };
}
export type Lines = ReturnType<typeof lines>;

/* ---------- the picture ---------- */
export function paint(c: Ctx, id: ModelId) {
  const s = SPECS[id], g = lines(s); c.fillStyle = KEY; c.fillRect(0, 0, SHEET.w, SHEET.h);
  const poly = (at: (a: number, b: number) => P2, p: Poly, f: string | CanvasGradient) => { c.beginPath(); p.forEach((q, i) => { const v = at(...q); if (i) c.lineTo(...v); else c.moveTo(...v); }); c.closePath(); c.fillStyle = f; c.fill(); };
  const line = (at: (a: number, b: number) => P2, p: Poly, w: number, col: string) => { c.beginPath(); p.forEach((q, i) => { const v = at(...q); if (i) c.lineTo(...v); else c.moveTo(...v); }); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
  /* sides */
  for (const k of [-1, 1]) {
    const m = g.map.side(k), at = (d: number, y: number) => m([0, y, g.at(d)]), belt = (d: number) => g.belt(g.at(d)), y0 = k < 0 ? ROW.left : ROW.right;
    c.save(); c.beginPath(); c.rect(0, y0, 2048, 654); c.clip();
    const v = c.createLinearGradient(0, at(0, s.belt[1])[1], 0, at(0, g.sill)[1]); v.addColorStop(0, 'rgba(255,255,255,.1)'); v.addColorStop(0.13, 'rgba(255,255,255,.26)'); v.addColorStop(0.22, 'rgba(0,0,0,.1)'); v.addColorStop(0.6, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.28)'); c.fillStyle = v; c.fillRect(0, at(0, s.belt[1])[1], 2048, 640);
    // Side glass with what one sees through it, and the pillars
    const [e0, e1] = s.glass, d0 = s.cowl[0] - 0.1, far = s.len + 0.1, bottom = Array.from({ length: 13 }, (_, i): P2 => { const d = mix(d0, e0, i / 12); return [d, belt(d) + 0.018]; }), G: Poly = [...bottom, [mix(e0, e1, 0.5) + 0.03, mix(s.belt[1], s.roof[1], 0.5)], [e1, s.hei + 0.02], [d0, s.hei + 0.02]];
    c.save(); poly(at, G, '#10161a'); c.clip(); const w = c.createLinearGradient(0, at(0, s.hei - 0.06)[1], 0, at(0, s.belt[0])[1]); w.addColorStop(0, '#11171b'); w.addColorStop(0.55, '#2a363e'); w.addColorStop(1, '#0e1215'); c.fillStyle = w; c.fillRect(0, y0, 2048, 654);
    for (const d of [s.doors[1] - 0.42, s.doors[1] + 0.46]) poly(at, [[d - 0.1, 0.8], [d - 0.08, s.belt[1] + 0.17], [d, s.belt[1] + 0.26], [d + 0.14, s.belt[1] + 0.25], [d + 0.16, 0.8]], 'rgba(3,4,6,.75)');
    c.restore(); line(at, bottom, 10, s.chrome ? '#cfd5d9' : DARK); line(at, [bottom.at(-1)!, G[13], G[14]], 9, DARK);
    const B = s.doors[1], roof = s.hei; poly(at, [[B - 0.05, belt(B)], [B + 0.07, belt(B)], [B + 0.03, roof], [B - 0.07, roof]], s.box ? KEY : DARK); poly(at, [[s.doors[0] - 0.12, belt(s.doors[0]) + 0.004], [s.doors[0] + 0.12, belt(s.doors[0]) + 0.012], [s.doors[0] + 0.1, belt(s.doors[0]) + 0.1], [s.doors[0] - 0.02, belt(s.doors[0]) + 0.02]], DARK);
    if (!s.two && e0 - s.doors[2] > 0.2) line(at, [[s.doors[2] - 0.02, belt(s.doors[2])], [s.doors[2] - 0.12, roof]], 16, DARK);
    void far;
    // Joints of the doors, tank, handles, strips
    const low = g.sill + 0.09, J = (p: Poly) => line(at, p, 3.4, GAP), A1 = s.front + s.base; J([[s.doors[0], belt(s.doors[0])], [s.doors[0] - 0.05, 0.7], [s.doors[0] - 0.03, low]]); J([[B, belt(B)], [B + 0.01, 0.6], [B, low]]); J([[s.doors[0] - 0.03, low], [B, low]]);
    if (!s.two) { const q = Math.min(s.doors[2], A1 + 0.05); J([[q, belt(q)], [q, 0.82], [A1 - g.arch * 0.75, s.tyre + g.arch * 0.75], [A1 - g.arch - 0.03, 0.42], [A1 - g.arch - 0.03, low]]); J([[B, low], [A1 - g.arch - 0.03, low]]); }
    J([[s.cowl[0] - 0.05, belt(s.cowl[0] - 0.05) - 0.012], [0.7, belt(0.7) - 0.012], [0.42, belt(0.42) - 0.01]]); J([[s.len - 0.36, 0.56], [s.len - 0.36, 0.7]]); J([[0.36, 0.52], [0.36, 0.66]]);
    if (k > 0) { const [x, y] = at(s.len - 0.62, s.belt[1] - 0.13); c.strokeStyle = GAP; c.lineWidth = 3; c.strokeRect(x - 32, y - 30, 64, 60); }
    for (const d of s.two ? [B - 0.16] : [B - 0.16, Math.min(s.doors[2], A1) - 0.12]) { const [x, y] = at(d, belt(d) - 0.115); c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(x, y, 40, 17, 0, 0, 7); c.fill(); }
    if (s.strip) { line(at, [[0.32, 0.53], [s.len - 0.3, 0.53]], 17, s.strip); }
    if (s.low) { poly(at, [[0, g.sill + (s.clad ? 0.2 : 0.06)], [s.len, g.sill + (s.clad ? 0.2 : 0.06)], [s.len, 0], [0, 0]], s.low); if (s.box) for (const a of [0, s.len - 0.34]) poly(at, [[a, s.nose - 0.21], [a + 0.34, s.nose - 0.21], [a + 0.34, 0.33], [a, 0.33]], s.low); }
    if (!s.box) { poly(at, s.lampSide, '#aab5bc'); line(at, [...s.lampSide, s.lampSide[0]], 7, '#15171a'); poly(at, [s.lampSide[1], [s.lampSide[1][0] - 0.12, s.lampSide[1][1] - 0.012], [s.lampSide[2][0] - 0.02, s.lampSide[2][1] + 0.02], s.lampSide[2]], AMBER); } else poly(at, s.lampSide, AMBER);
    const T = s.tailSide.map(([d, y]): P2 => [s.len - d, y]); poly(at, T, '#a80f14'); line(at, [...T, T[0]], 5, '#3a0507');
    if (s.stuck) { const [x0, y] = at(s.doors[0] + (k < 0 ? 0.02 : 2.12), 0.875), z = Math.abs(at(2.1, 0)[0] - at(0, 0)[0]) / SIDES[0]; c.save(); c.translate(x0, y); c.scale(z, z); onSide(c, k < 0 ? 0 : 1); c.restore(); }
    c.restore();
  }
  const Z = (n: 'front' | 'back') => new Hand(c, (x, y) => g.map[n]([x, y, 0])), plate = (h: Hand, y: number, x = 0) => { for (const [w, v, f] of [[0.27, 0.063, '#101113'], [0.26, 0.056, '#f4f4f1']] as const) h.one([[x - w, y + v], [x + w, y + v], [x + w, y - v], [x - w, y - v]], f); h.text(number, x, y, 0.088, '#17181a'); };
  const number = `KO ${String(100 + Object.keys(SPECS).indexOf(id) * 53).padStart(4, '0')} PR`;
  const shade = (x: number, n: 'front' | 'back') => { const y1 = g.map[n]([0, 0.62, 0])[1], y2 = g.map[n]([0, g.sill, 0])[1], q = c.createLinearGradient(0, y1, 0, y2); q.addColorStop(0, 'rgba(0,0,0,.12)'); q.addColorStop(0.12, 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = q; c.fillRect(x, y1, 1024, y2 - y1 + 40); };
  { const h = Z('front'); c.save(); c.beginPath(); c.rect(0, ROW.front, 1024, 584); c.clip(); shade(0, 'front'); h.line([[0, s.nose - 0.012], [0.95, s.nose - 0.012]], GAP, 3); h.mid([[1, g.sill + 0.06], [1, 0]], '#17191b'); s.face(h); const y = s.sill ? 0.6 : s.box ? 0.44 : s.badge === 'audi' ? 0.41 : s.nose < 0.74 || s.badge === 'vw' ? 0.43 : 0.49; if (s.plateAt) plate(h, s.plateAt[1], s.plateAt[0]); else plate(h, y); c.restore(); }
  { const h = Z('back'); c.save(); c.beginPath(); c.rect(1024, ROW.back, 1024, 584); c.clip(); shade(1024, 'back'); h.mid([[1, g.sill + 0.07], [1, 0]], '#17191b'); h.line([[0, 0.585], [0.95, 0.585]], GAP, 3); s.tail(h); const y = s.plate ?? (s.box ? 0.7 : 0.735); plate(h, y); if (s.stuck) { const [x, v] = g.map.back([-0.36, 0.56, 0]), z = Math.abs(g.map.back([0.36, 0, 0])[0] - x) / 1024; c.save(); c.translate(x, v); c.scale(z, z); onBack(c); c.restore(); } c.restore(); }
  /* from above */
  {
    const at = (d: number, x: number) => g.map.top([x, 0, g.at(d)]), H = 520; c.save(); c.beginPath(); c.rect(0, ROW.top, 1410, 512); c.clip();
    for (const k of [-1, 1]) { line(at, [[0.1, 0.5 * k], [s.cowl[0] - 0.12, 0.6 * k]], 9, 'rgba(0,0,0,.09)'); line(at, [[0.05, (g.hw - 0.12) * k], [s.cowl[0] - 0.08, (g.hw - 0.09) * k]], 3, GAP); if (s.body === 'sedan') line(at, [[s.rear[0] + 0.06, 0.66 * k], [s.len - 0.1, 0.7 * k]], 3, GAP); }
    const pane = (a: number, b: number, flip: boolean) => { const x = at(a, 0)[0], w = at(b, 0)[0] - x, q = c.createLinearGradient(x, 0, x + w, 0), t = ['#090b0d', '#25313a', '#182026', '#07090b']; (flip ? [...t].reverse() : t).forEach((v, i) => q.addColorStop([0, 0.16, 0.8, 1][i], v)); c.fillStyle = q; c.fillRect(x, ROW.top, w, H); };
    pane(s.cowl[0] - 0.09, s.wind[0], false); pane(s.roof[0], s.rear[0] + 0.02, true);
    if (s.body !== 'sedan') { c.fillStyle = KEY; c.fillRect(at(s.rear[0] - 0.02, 0)[0], ROW.top, 300, H); }
    const rx = at(s.roof[0] + 0.05, 0)[0]; c.strokeStyle = 'rgba(140,100,60,.3)'; c.lineWidth = 1; for (let q = 0; q < 6; q++) { c.beginPath(); c.moveTo(rx + q * 14, ROW.top + 90); c.lineTo(rx + q * 14, ROW.top + 420); c.stroke(); }
    if (s.stuck) { const [x, y] = at(1.3, 0.62), z = (1.24 * g.T) / 1024; c.save(); c.transform(0, z, -z, 0, x, y); onBonnet(c); c.restore(); }
    c.fillStyle = DARK; const [mx, my] = at(s.wind[0] - 0.16, 0.08); c.fillRect(mx, my, 0.1 * g.T, 40);
    c.restore();
  }
  rim(c, s); c.fillStyle = '#ffffff'; c.fillRect(1924, 2190, 124, 226);
  const b = badgeOf(s.badge); for (const [i, y] of [[0, 1904], [1, 2036]] as const) { void i; c.save(); c.beginPath(); c.rect(1924, y, 124, 124); c.clip(); c.fillStyle = !b.round && i === 0 && /audi|renault/.test(s.badge) ? DARK : KEY; c.fillRect(1924, y, 124, 124); c.translate(1986, y + 62); c.scale(1.2, 1.2); if (!b.round) { c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 7; } b.draw(c); c.restore(); }
}
function rim(c: Ctx, s: Spec) {
  const X = 1664, Y = ROW.top + 256, R = 250, wedge = (a0: number, a1: number, r0: number, r1: number, f: string) => { c.fillStyle = f; c.beginPath(); c.moveTo(Math.sin(-a0) * r0, -Math.cos(a0) * r0); c.lineTo(Math.sin(-a1) * r1, -Math.cos(a1) * r1); c.lineTo(Math.sin(a1) * r1, -Math.cos(a1) * r1); c.lineTo(Math.sin(a0) * r0, -Math.cos(a0) * r0); c.fill(); };
  c.save(); c.beginPath(); c.rect(X - 254, Y - 256, 508, 512); c.clip(); c.fillStyle = '#0b0c0d'; c.fillRect(X - 256, Y - 256, 512, 512); c.translate(X, Y);
  const metal = s.wheel === 'steel' ? '#8c9398' : '#b9bfc4'; c.fillStyle = '#383c40'; c.beginPath(); c.arc(0, 0, R * 0.62, 0, 7); c.fill();
  if (s.wheel === 'cover' || s.wheel === 'steel') { c.fillStyle = metal; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); const n = s.wheel === 'steel' ? 10 : 7; for (let k = 0; k < n; k++) { c.save(); c.rotate((k * Math.PI * 2) / n); c.fillStyle = '#1a1c1e'; if (s.wheel === 'steel') { c.beginPath(); c.ellipse(0, -R * 0.68, 22, 30, 0, 0, 7); c.fill(); } else wedge(0.14, 0.2, R * 0.5, R * 0.84, '#26292c'); c.restore(); } c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, R * 0.44, 0, 7); c.stroke(); }
  else { const n = { five: 5, seven: 7, ten: 10, star: 5 }[s.wheel]; for (let k = 0; k < n; k++) { c.save(); c.rotate((k * Math.PI * 2) / n); if (s.wheel === 'star') for (const a of [-0.17, 0.17]) { c.save(); c.rotate(a); wedge(0.25, 0.07, R * 0.2, R * 0.97, metal); c.restore(); } else { const w = { five: 0.23, seven: 0.15, ten: 0.09 }[s.wheel]; wedge(w * 2.3, w, R * 0.2, R * 0.97, metal); wedge(w, w * 0.45, R * 0.2, R * 0.93, 'rgba(255,255,255,.3)'); } c.restore(); } c.strokeStyle = metal; c.lineWidth = 20; c.beginPath(); c.arc(0, 0, R - 10, 0, 7); c.stroke(); }
  c.fillStyle = '#5a6066'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(Math.sin(k * 1.2566) * R * 0.25, -Math.cos(k * 1.2566) * R * 0.25, 9, 0, 7); c.fill(); } c.fillStyle = '#2a2d30'; c.beginPath(); c.arc(0, 0, 37, 0, 7); c.fill(); c.scale(0.66, 0.66); const b = badgeOf(s.badge); if (b.wide < 1.3) b.draw(c); else { c.scale(1, 1 / b.wide); b.draw(c); } c.restore();
}

/* ---------- the shape ---------- */
/** skin: paint and everything painted on it. All share the picture; matte and metal take their colour from their corners. */
export interface Parts { skin: Shape; glass: Shape; matte: Shape; metal: Shape }
/** fine: 1 close by, less far away. */
export function build(id: ModelId, fine = 1): Parts {
  const s = SPECS[id], g = lines(s), { L, FC, RC, C0, C1, axles, map } = g, skin = new Shape(), glass = new Shape(), matte = new Shape(), metal = new Shape(), near = fine > 0.7, N = (n: number, least = 2) => Math.max(least, Math.round(n * fine)), WY = s.tyre;
  const net = (o: Shape, nu: number, nv: number, at: (i: number, j: number) => V3, out: (p: V3) => V3, uv?: (p: V3) => P2) => {
    const p = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => at(i / nu, j / nv)));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      let q: V3[] = [p[i][j], p[i + 1][j], p[i + 1][j + 1], p[i][j + 1]]; const [a, b, d, e] = q, x = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], y = [e[0] - b[0], e[1] - b[1], e[2] - b[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      if (Math.hypot(...n) < 2e-6) continue; const w = out(a); if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0) q = [q[1], q[0], q[3], q[2]];
      o.quad(q[0], q[1], q[2], q[3]); if (uv) o.uv.splice(-8, 8, ...q.flatMap((v) => { const [X, Y] = uv(v); return [X / SHEET.w, 1 - Y / SHEET.h]; }));
    }
  };
  const plain = () => map.top([0.3, 0, g.at(s.stuck ? 0.22 : s.cowl[0] * 0.6)]);
  /* Along the car in pieces, so that the openings for the wheels stay round */
  const cuts = [FC, axles[0] - g.arch, axles[0] + g.arch, axles[1] - g.arch, axles[1] + g.arch, RC];
  for (let k = 0; k < 5; k++) {
    const arch = k % 2 ? axles[(k - 1) / 2] : 0, n = k === 2 ? N(18, 5) : k % 2 ? N(16, 8) : N(5), zAt = (t: number) => (k % 2 ? arch - g.arch * Math.cos(t * Math.PI) : mix(cuts[k], cuts[k + 1], t));
    const low = (z: number) => (k % 2 ? WY + Math.sqrt(Math.max(0, g.arch ** 2 - (z - arch) ** 2)) : g.sill + 0.01);
    for (const e of [-1, 1]) {
      const uv = map.side(e), put = ([x, y, z]: V3): V3 => [e * x, y, z], out = (): V3 => [e, 0, 0];
      net(skin, n, N(9, 4), (i, j) => { const z = zAt(i); return put(g.side(z, mix(low(z), g.belt(z), j))); }, out, uv);
      if (k % 2) { matte.tint('#0c0d0e'); net(matte, N(12, 6), 1, (i, j) => { const a = i * Math.PI; return [e * mix(g.hw - 0.27, g.hw - 0.012, j), WY + Math.sin(a) * g.arch, arch - Math.cos(a) * g.arch]; }, (p) => [0, WY - p[1], arch - p[2]]);
        // The lip of the wheel arch
        matte.tint('#1b1d1f'); net(s.clad ? matte : skin, N(16, 8), 1, (i, j) => { const a = i * Math.PI, r = g.arch + j * (s.clad ? 0.07 : 0.022), y = WY + Math.sin(a) * r, z = arch - Math.cos(a) * r; return [e * (g.side(z, Math.min(y, g.belt(z)))[0] + 0.012 * (1 - j * 0.9)), y, z]; }, out, s.clad ? undefined : plain); }
    }
  }
  /* Above the belt: frame, glass, roof edge */
  const wb = (z: number) => Math.min(g.railY(z), g.belt(z) + 0.012), wt = (z: number) => Math.max(wb(z), g.railY(z) - 0.04);
  for (const e of [-1, 1]) for (const [o, a, b, rows] of [[skin, g.belt, wb, 1], [glass, wb, wt, N(3, 1)], [skin, wt, g.railY, 1]] as const)
    net(o, N(34, 12), rows, (i, j) => { const z = mix(C0, C1, i), [x, y] = g.side(z, mix(a(z), b(z), j)); return [e * x, y, z]; }, () => [e, 0.2, 0], a === wt ? plain : map.side(e));
  /* Front, back and everything seen from above */
  const yn = s.nose - 0.02, zn = (u: number) => mix(g.noseZ(yn), FC, Math.abs(u) ** g.bow), yt = s.deck - 0.02, zt = (u: number) => mix(g.tailZ(yt), RC, Math.abs(u) ** (g.bow + 0.8)), sy = (): V3 => [0, 1, 0], across = N(22, 10);
  const lip = (z: number, u: number): V3 => { const q = Math.min(RC, Math.max(FC, z)), p = g.top(q, u); p[2] = z; p[1] += (g.ridge(z) - g.ridge(q)) * (1 - Math.abs(u) ** 2.4); return p; };
  net(skin, across, N(13, 6), (i, j) => { const u = i * 2 - 1, y = mix(g.sill, lip(zn(u), u)[1], j), p = g.nose(u, y); return j === 1 ? [p[0], y, zn(u)] : p; }, () => [0, 0, -1], map.front);
  net(skin, across, N(13, 6), (i, j) => { const u = i * 2 - 1, y = mix(g.sill, lip(zt(u), u)[1], j), p = g.tail(u, y); return j === 1 ? [p[0], y, zt(u)] : p; }, () => [0, 0, 1], map.back);
  net(skin, across, N(8, 3), (i, j) => { const u = i * 2 - 1; return lip(mix(zn(u), C0 - 0.05, j), u); }, sy, map.top); net(skin, across, N(5), (i, j) => { const u = i * 2 - 1; return lip(mix(C1, zt(u), j), u); }, sy, map.top);
  const span = (z0: number, z1: number, n: number, pane: boolean) => { const edge = (z: number) => (pane ? 1 - 0.055 / g.railX(Math.max(C0, z)) : 1); net(pane ? glass : skin, across, n, (i, j) => { const z = mix(z0, z1, j); return lip(z, (i * 2 - 1) * edge(z)); }, sy, map.top); if (pane) for (const e of [-1, 1]) net(skin, 1, n, (i, j) => { const z = mix(z0, z1, j); return lip(z, e * mix(edge(z), 1, i)); }, sy, plain); };
  span(C0 - 0.05, g.W, N(8, 3), true); span(g.W, g.R, N(12, 5), false); span(g.R, C1, N(7, 3), true);
  if (s.body !== 'sedan' && !g.box) { const y = s.roof[1]; net(skin, across, 1, (i, j) => { const u = (i * 2 - 1) * 0.93, p = g.top(g.R - 0.05, u); return [p[0], p[1] + 0.012 - j * 0.012, g.R - 0.05 + j * 0.15]; }, sy, plain); matte.tint('#0c0d0f'); net(matte, across, 1, (i, j) => { const u = (i * 2 - 1) * 0.93, p = g.top(g.R - 0.05, u); return [p[0], p[1] - j * 0.03, g.R + 0.1 - j * 0.03]; }, () => [0, 0, 1]); void y; }
  matte.tint('#0c0d0e'); matte.box(-g.hw + 0.27, g.sill + 0.01, -L + 0.24, g.hw - 0.27, 0.66, L - 0.22); matte.box(-g.hw + 0.07, g.sill + 0.02, axles[0] + g.arch, g.hw - 0.07, 0.6, axles[1] - g.arch);
  /* Wheels */
  const rr = s.tyre * 0.72, X = g.hw - 0.015;
  for (const e of [-1, 1]) for (const z of axles) {
    const ring = (o: Shape, prof: Poly, tint: string) => { o.tint(tint); net(o, N(22, 12), prof.length - 1, (i, j) => { const [r, x] = prof[Math.round(j * (prof.length - 1))], a = i * Math.PI * 2; return [e * x, WY + Math.sin(a) * r, z + Math.cos(a) * r]; }, (p) => [e, (p[1] - WY) * 3, (p[2] - z) * 3]); };
    ring(matte, near ? [[s.tyre, X - 0.19], [s.tyre, X - 0.02], [s.tyre * 0.965, X], [rr * 1.02, X]] : [[s.tyre, X - 0.19], [s.tyre * 0.98, X], [rr, X]], '#17181a'); if (near) ring(metal, [[rr * 1.02, X], [rr * 0.985, X + 0.004], [rr * 0.95, X - 0.006]], '#a9afb4');
    skin.tint('#ffffff'); net(skin, N(22, 12), 1, (i, j) => { const a = i * Math.PI * 2, r = rr * 0.99 * j; return [e * (X - 0.028 + 0.02 * j), WY + Math.sin(a) * r, z + Math.cos(a) * r]; }, () => [e, 0, 0], (p) => [1664 + ((p[2] - z) / rr) * 250, ROW.top + 256 - ((p[1] - WY) / rr) * 250]);
  }
  /* Mirrors, handles, rails, badges */
  const zm = g.at(s.doors[0] + 0.12), ym = g.belt(zm) + 0.075, xm = g.shoulder(zm);
  for (const e of [-1, 1]) {
    net(s.box ? matte.tint('#17191b') : skin, N(10, 6), N(5, 3), (i, j) => { const a = i * Math.PI * 2, b = (j - 0.5) * Math.PI, r = Math.cos(b) ** 0.7; return [e * (xm + 0.085 + Math.sin(b) * 0.1), ym + Math.sin(a) * r * 0.066, zm + Math.cos(a) * r * (Math.cos(a) < 0 ? 0.085 : 0.035)]; }, (p) => [p[0] - e * (xm + 0.085), (p[1] - ym) * 2, p[2] - zm], s.box ? undefined : plain);
    if (!near) continue; matte.tint('#0e0f11'); matte.beam(e * (xm - 0.05), zm + 0.02, e * (xm + 0.04), zm, 0.045, ym - 0.065, ym - 0.03);
    for (const d of s.two ? [s.doors[1] - 0.16] : [s.doors[1] - 0.16, Math.min(s.doors[2], s.front + s.base) - 0.12]) { const z = g.at(d), y = g.belt(z) - 0.115, x = g.side(z, y)[0]; net(s.box ? matte : skin, 4, 3, (i, j) => { const a = (i - 0.5) * 2, b = j * Math.PI; return [e * (x - 0.002 + 0.026 * Math.sin(b) ** 0.6 * (1 - a ** 6)), y + 0.012 - Math.cos(b) * 0.012, z + a * 0.08]; }, () => [e, 0, 0], s.box ? undefined : plain); }
    if (s.rails) { metal.tint('#8f969b'); const a = g.W + 0.12, b = g.R - 0.1, q = (z: number): V3 => { const p = g.top(z, e * 0.93); return [p[0], p[1] + 0.05, z]; }; for (let i = 0; i < 6; i++) metal.pipe(q(mix(a, b, i / 6)), q(mix(a, b, (i + 1) / 6)), 0.016, 0.016, 6); for (const z of [a, b]) { const p = q(z); metal.pipe([p[0], p[1] - 0.06, z], p, 0.016, 0.016, 6); } }
  }
  if (near) {
    const b = badgeOf(s.badge), [yf, hf, yb, hb] = s.at;
    for (const [y, h, e, cell] of [[yf, hf, -1, 1904], [yb, hb, 1, 2036]] as const) { const wide = (h * b.wide) / 2, on = (x: number, v: number): V3 => { const p = e < 0 ? g.nose(x / (g.wide(FC) * g.swell(v)), v) : g.tail(x / (g.wide(RC) * g.swell(v)), v); return [x, v, p[2] + e * 0.011]; };
      const uv = (p: V3): P2 => [1986 + ((e * p[0]) / wide) * (b.round ? 59 : 60), cell + 62 - ((p[1] - y) / (h / 2)) * (b.round ? 59 : 60)];
      if (b.round) net(skin, 20, 2, (i, j) => { const a = i * Math.PI * 2; return on(Math.cos(a) * wide * j, y + (Math.sin(a) * h * j) / 2); }, () => [0, 0, e], uv); else net(skin, 4, 2, (i, j) => on((i * 2 - 1) * wide, y + (j - 0.5) * h), () => [0, 0, e], uv); }
    matte.tint('#0a0b0c'); for (const x of [-0.5, 0.1]) { const p = lip(C0 - 0.05, x), q = lip(C0 + 0.1, x + 0.62); matte.pipe([p[0], p[1] + 0.012, p[2]], [q[0], q[1] + 0.012, q[2]], 0.009, 0.009, 5); }
  }
  if (s.star) { // on its little foot, the ring around it
    const z = g.at(0.2), [, y] = lip(z, 0), r = 0.042, m: V3 = [0, y + 0.03 + r, z]; metal.tint('#e3e8eb'); metal.pipe([0, y - 0.01, z], [0, y + 0.03, z], 0.009, 0.005, 5);
    const n = N(14, 7), on = (a: number, q: number): V3 => [Math.sin(a) * q, m[1] + Math.cos(a) * q, z]; for (let i = 0; i < n; i++) metal.pipe(on((i / n) * Math.PI * 2, r), on(((i + 1) / n) * Math.PI * 2, r), 0.0045, 0.0045, 4); for (let i = 0; i < 3; i++) metal.pipe(m, on((i / 3) * Math.PI * 2, r), 0.0055, 0.0025, 4);
  }
  for (const o of [matte, metal]) for (let i = 0; i < o.uv.length; i += 2) { o.uv[i] = WHITE[0] / SHEET.w; o.uv[i + 1] = 1 - WHITE[1] / SHEET.h; }
  return { skin, glass, matte, metal };
}
