/** Stickers all over a taxi: on both sides, on the bonnet and on the back. Painted into the picture of the car, see models.ts. */
type Ctx = CanvasRenderingContext2D;
const W = 2048, SIDE = 560;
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
/** One side, 2048 x 560; i: 0 with the front on the left, 1 on the right. */
export const SIDES = [W, SIDE] as const;
export function onSide(c: Ctx, i: number) {
    c.save(); c.beginPath(); c.rect(0, 0, W, SIDE); c.clip();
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
/** The bonnet, 1024 x 416, read by whoever stands in front. */
export function onBonnet(c: Ctx) {
  cut(c, 512, 250, 0, card(540, 180, 30), '#17181a', (q) => { say('ТАКСИ', 112, '#ffcf1f', -22)(q); say('24 ЧАСА', 44, '#f4f4f0', 58)(q); });
  cut(c, 140, 130, -0.2, round(84), '#ffd53a', smile); cut(c, 884, 130, 0.12, card(240, 140), '#d3202c', flag); cut(c, 130, 320, 0.1, round(70), '#1f4fb4', eye); cut(c, 896, 320, -0.1, round(76), '#f4f4f0', ball); cut(c, 512, 74, 0.02, card(420, 84, 40), '#f07a18', say('ВО СТРУМИЦА ЗА 1 СААТ', 31, '#ffffff', 2));
}
/** The back, 1024 x 200, for those who drive behind. */
export function onBack(c: Ctx) {
  c.save(); c.fillStyle = '#17181a'; c.fillRect(0, 0, 1024, 200); c.translate(512, 100); say('НЕ ТРУБИ, ПУШАМ!', 84, '#ffcf1f', 4)(c); c.restore();
  cut(c, -130, 100, 0, round(84), '#fbfbf7', cigarette); cut(c, 1154, 100, 0, round(84), '#ffd53a', smile);
}
