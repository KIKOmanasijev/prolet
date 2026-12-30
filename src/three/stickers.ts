/** Stickers all over a taxi: on both sides, on the bonnet and on the back. They lie on the skin of the car, which comes as lines across it. */
import * as THREE from 'three';
import { drawn } from './assets.js';
import { Shape, type V3 } from './shape.js';

type Ctx = CanvasRenderingContext2D;
const W = 2048, H = 1536, SIDE = 560; // two sides above each other, then bonnet and back
const FONT = '"Arial Black", Arial, sans-serif';

/** Cut out with a white edge, like a real one. */
function cut(c: Ctx, x: number, y: number, turn: number, shape: (c: Ctx) => void, fill: string, inside: (c: Ctx) => void = () => {}) {
  c.save(); c.translate(x, y); c.rotate(turn); c.lineJoin = 'round'; c.beginPath(); shape(c); c.strokeStyle = '#f7f7f3'; c.lineWidth = 18; c.stroke(); c.fillStyle = fill; c.fill(); c.clip(); inside(c); c.restore();
}
const round = (r: number) => (c: Ctx) => c.arc(0, 0, r, 0, 7), oval = (a: number, b: number) => (c: Ctx) => c.ellipse(0, 0, a, b, 0, 0, 7), card = (w: number, h: number, r = 18) => (c: Ctx) => c.roundRect(-w / 2, -h / 2, w, h, r);
const say = (t: string, size: number, color: string, y = 0) => (c: Ctx) => { c.fillStyle = color; c.font = `900 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, y); };
const flag = (c: Ctx) => { c.fillStyle = '#f8d118'; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, d = 170; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - 0.13) * d, Math.sin(a - 0.13) * d); c.lineTo(Math.cos(a + 0.13) * d, Math.sin(a + 0.13) * d); c.fill(); } c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fillStyle = '#d3202c'; c.fill(); c.beginPath(); c.arc(0, 0, 27, 0, 7); c.fillStyle = '#f8d118'; c.fill(); };
const smile = (c: Ctx) => { c.fillStyle = '#1c1c1e'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 24, -18, 9, 15, 0, 0, 7); c.fill(); } c.strokeStyle = '#1c1c1e'; c.lineWidth = 9; c.beginPath(); c.arc(0, 2, 42, 0.35, Math.PI - 0.35); c.stroke(); };
const ball = (c: Ctx) => { c.fillStyle = '#1c1c1e'; const five = (x: number, y: number, r: number, t: number) => { c.beginPath(); for (let k = 0; k < 5; k++) c.lineTo(x + Math.sin(t + k * 1.2566) * r, y - Math.cos(t + k * 1.2566) * r); c.fill(); }; five(0, 0, 26, 0); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + 0.628; five(Math.sin(a) * 68, -Math.cos(a) * 68, 24, a); } };
const eye = (c: Ctx) => { for (const [r, q] of [[72, '#1f4fb4'], [48, '#f4f6f8'], [32, '#5fb4e6'], [16, '#121316']] as const) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = q; c.fill(); } };
const cigarette = (c: Ctx) => { c.fillStyle = '#e9e4d8'; c.fillRect(-46, -8, 66, 16); c.fillStyle = '#d98b3a'; c.fillRect(-46, -8, 20, 16); c.fillStyle = '#e2461f'; c.fillRect(20, -8, 8, 16); c.strokeStyle = '#8d8f94'; c.lineWidth = 5; c.beginPath(); c.moveTo(34, -10); c.bezierCurveTo(20, -26, 50, -34, 36, -52); c.stroke(); };
const flames = (c: Ctx) => { // from the front wheel along the door
  for (const [k, q] of [[1, '#d2261c'], [0.72, '#f07a18'], [0.44, '#ffd83a']] as const) {
    c.beginPath(); c.moveTo(0, 170); for (const [x, y, u, v] of [[190, 40, 560, -30], [300, 90, 480, 95], [330, 110, 760, 90], [360, 165, 560, 190], [330, 200, 640, 235], [240, 250, 0, 250]]) c.quadraticCurveTo(x * k, 170 + (y - 170) * k, u * k, 170 + (v - 170) * k); c.closePath(); c.fillStyle = q; c.fill();
  }
};
function sheet(c: Ctx) {
  c.clearRect(0, 0, W, H);
  for (let i = 0; i < 2; i++) {
    c.save(); c.translate(0, i * SIDE); c.beginPath(); c.rect(0, 0, W, SIDE); c.clip();
    // A row of black and white squares low on the doors, the oldest sign of a taxi
    for (let x = 0; x < W; x += 46) for (let y = 0; y < 2; y++) { c.fillStyle = (x / 46 + y) % 2 ? '#17181a' : '#f2f1ea'; c.fillRect(x, 452 + y * 46, 46, 46); }
    if (i) { c.save(); c.translate(W, 90); c.scale(-1, 1); flames(c); c.restore(); } else { c.save(); c.translate(0, 90); flames(c); c.restore(); }
    c.save(); c.translate(1024, 300); c.font = `italic 900 190px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#f7f7f3'; c.lineWidth = 30; c.strokeText('ТАКСИ', 0, 0); c.fillStyle = '#17181a'; c.fillText('ТАКСИ', 0, 0); c.restore();
    const X = (x: number) => (i ? W - x : x);
    cut(c, X(1500), 120, 0.1, card(250, 130), '#d3202c', flag);
    cut(c, X(1760), 300, -0.16, round(82), '#ffd53a', smile);
    cut(c, X(1500), 372, -0.06, oval(150, 56), '#1f4fb4', say(i ? 'КОЧАНИ' : 'KOČANI', 50, '#ffffff', 3));
    cut(c, X(1905), 130, 0.12, round(78), '#f4f4f0', ball);
    cut(c, X(1905), 372, 0.05, round(66), '#1f4fb4', eye);
    cut(c, X(900), 104, -0.07, card(330, 92), '#17181a', say('TURBO', 66, '#ff5a1f', 3));
    cut(c, X(1230), 112, 0.06, card(230, 104, 50), '#2f8f46', say('ОРИЗ №1', 42, '#fff6c8', 3));
    c.restore();
  }
  // The bonnet, read by whoever stands in front
  c.save(); c.translate(0, SIDE * 2); c.beginPath(); c.rect(0, 0, 1024, 416); c.clip();
  cut(c, 512, 250, 0, card(540, 180, 30), '#17181a', (q) => { say('ТАКСИ', 112, '#ffcf1f', -22)(q); say('24 ЧАСА', 44, '#f4f4f0', 58)(q); });
  cut(c, 140, 130, -0.2, round(84), '#ffd53a', smile); cut(c, 884, 130, 0.12, card(240, 140), '#d3202c', flag); cut(c, 130, 320, 0.1, round(70), '#1f4fb4', eye); cut(c, 896, 320, -0.1, round(76), '#f4f4f0', ball); cut(c, 512, 74, 0.02, card(420, 84, 40), '#f07a18', say('ВО СТРУМИЦА ЗА 1 СААТ', 31, '#ffffff', 2));
  c.restore();
  // The back, for those who drive behind
  c.save(); c.translate(1024, SIDE * 2); c.fillStyle = '#17181a'; c.fillRect(0, 0, 1024, 200); c.translate(512, 100); say('НЕ ТРУБИ, ПУШАМ!', 84, '#ffcf1f', 4)(c); c.restore();
  c.save(); c.translate(1024 + 180, SIDE * 2 + 306); cut(c, 0, 0, 0, round(84), '#fbfbf7', cigarette); c.restore();
  cut(c, 1024 + 512, SIDE * 2 + 306, 0, round(84), '#ffd53a', smile);
}

/** rows: lines across the car from front to back, each from low on the left over the roof side to low on the right. */
export function stickers(rows: V3[][]) {
  const s = new Shape(), last = rows[0].length - 1;
  /** The spot on the skin at this z, i points along the line; a hair outside of it. */
  const on = (z: number, i: number): V3 => {
    let j = 1; while (j < rows.length - 1 && rows[j][0][2] < z) j++; const a = rows[j - 1], b = rows[j], t = (z - a[0][2]) / (b[0][2] - a[0][2]), k = Math.min(last - 1, Math.floor(i)), f = i - k, p = (n: number, d: number) => a[n][d] + (b[n][d] - a[n][d]) * t;
    const [x0, y0, x1, y1] = [p(k, 0), p(k, 1), p(k + 1, 0), p(k + 1, 1)], l = Math.hypot(x1 - x0, y1 - y0) || 1, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
    return [x - ((y1 - y0) / l) * 0.006, y + ((x1 - x0) / l) * 0.006, z];
  };
  /** From one corner of the picture to the other; u and v in pixels, v down. */
  const patch = (z: (u: number) => number, i: (v: number) => number, [u0, v0, u1, v1]: number[], n: number, m: number, lying = false) => {
    for (let q = 0; q < n; q++) for (let r = 0; r < m; r++) {
      const a = q / n, b = (q + 1) / n, lo = r / m, hi = (r + 1) / m, P = (h: number, v: number) => (lying ? on(z(v), i(h)) : on(z(h), i(v))), U = (h: number) => (u0 + (u1 - u0) * h) / W, V = (v: number) => 1 - (v1 + (v0 - v1) * v) / H;
      s.quad(P(a, lo), P(b, lo), P(b, hi), P(a, hi), [U(a), V(lo), U(b), V(hi)]);
    }
  };
  const mix = (a: number, b: number) => (t: number) => a + (b - a) * t;
  patch(mix(-0.9, 0.86), mix(0.75, 3.95), [0, 0, W, SIDE], 14, 10); patch(mix(0.86, -0.9), mix(last - 0.75, last - 3.95), [0, SIDE, W, SIDE * 2], 14, 10);
  patch(mix(-1.95, -1.02), mix(7.15, 4.85), [0, SIDE * 2, 1024, H], 10, 8, true);
  const back = rows.at(-1)![0][2] + 0.012, flat = (x0: number, y0: number, x1: number, y1: number, [u0, v0, u1, v1]: number[]) => s.quad([x0, y0, back], [x1, y0, back], [x1, y1, back], [x0, y1, back], [u0 / W, 1 - v1 / H, u1 / W, 1 - v0 / H]);
  flat(-0.3, 0.685, 0.3, 0.8, [1024, 1120, 2048, 1320]); flat(-0.45, 0.5, -0.29, 0.66, [1104, 1326, 1304, 1526]); flat(0.29, 0.5, 0.45, 0.66, [1436, 1326, 1636, 1526]);
  const k = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, map = drawn(W * k, H * k, (c) => { c.scale(k, k); sheet(c); }); map.anisotropy = 8;
  return { geometry: s.geometry(), material: new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.38, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
}
