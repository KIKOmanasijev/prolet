import { rng } from '../../shared/world.js';
import { drawn } from './assets.js';

type Brush = CanvasRenderingContext2D;
type Random = () => number;

function stem(c: Brush, x: number, y: number, X: number, Y: number, w: number) {
  c.strokeStyle = '#59482c'; c.lineWidth = w;
  c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke();
}

// Work in units of blade length. Vary foreshortening and fold independently.
function blade(c: Brush, r: Random, x: number, y: number, a: number, light: number) {
  const len = 24 + r() * 21, width = len * (.13 + r() * .22);
  c.save(); c.translate(x, y); c.rotate(a); c.scale(len, width);
  const h = r() < .055 ? 53 + r() * 16 : 81 + r() * 23;
  const l = 13 + light * 14 + r() * 10, sat = 32 + r() * 17;
  const g = c.createLinearGradient(0, -1, .24, 1);
  const tint = (v: number, shift = 0) => 'hsl(' + (h + shift) + ',' + sat + '%,' + (l + v) + '%)';
  g.addColorStop(0, tint(3)); g.addColorStop(.49, tint(8, -5));
  g.addColorStop(.52, tint(-5, 4)); g.addColorStop(1, tint(1));
  c.fillStyle = g;
  c.beginPath(); c.moveTo(.08, 0);
  c.bezierCurveTo(.15, -1.36, .56, -1.06, 1, -.12);
  c.bezierCurveTo(.72, .46, .26, 1.56, .08, 0); c.fill();
  c.strokeStyle = tint(14, -7); c.globalAlpha = .62; c.lineWidth = .034;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.44, .07, .94, -.1); c.stroke();
  c.globalAlpha = .36; c.lineWidth = .014; c.beginPath();
  for (let i = 0; i < 5; i++) {
    const t = .18 + i * .12, w = .67 - i * .078;
    c.moveTo(t, 0); c.quadraticCurveTo(t + .09, -.4, t + .18, -w);
    c.moveTo(t, 0); c.quadraticCurveTo(t + .11, .29, t + .19, w * .8);
  }
  c.stroke(); c.restore();
}

function crown(c: Brush, r: Random) {
  // Each fork carries pairs of alternating leaves. Younger tips catch more sky.
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4 + r() * .23, reach = 106 + r() * 66;
    let x = 256, y = 247;
    const exposure = r() * .43;
    for (let j = 0; j < 5; j++) {
      const b = a + r() * .64 - .32;
      const X = x + Math.cos(b) * reach / 5, Y = y + Math.sin(b) * reach / 5;
      stem(c, x, y, X, Y, 3.6 - j * .55);
      const side = j % 2 ? 1 : -1, dir = b + side * (.77 + .52 * r());
      const dx = Math.cos(dir) * 13, dy = Math.sin(dir) * 13;
      stem(c, X, Y, X + 4 * dx, Y + 4 * dy, 1.6);
      for (let k = 0; k < 8; k++) {
        const t = k / 2, tilt = (k % 2 ? 1 : -1) * (.48 + r() * .9) * (1 - .075 * k);
        blade(c, r, X + t * dx, Y + t * dy, dir + tilt, exposure + .093 * j + .026 * k);
      }
      x = X; y = Y;
    }
  }
}

function conifer(c: Brush, r: Random) {
  stem(c, 256, 6, 254, 479, 5);
  for (let i = 0; i < 24; i++) {
    const u = i / 24, y = 17 + u * 431, side = i % 2 ? 1 : -1;
    const dx = side * (148 + 45 * r()) * (1 - u ** 3), dy = (67 + r() * 66) * (1 - u * .8);
    stem(c, 256, y, 256 + dx, y + dy, 2.6);
    for (let j = 0; j < 12; j++) {
      const t = j / 12, x = 256 + dx * t, Y = y + dy * t;
      const a = Math.atan2(dy, dx) + (j % 2 ? 1 : -1) * (.45 + r() * .67);
      const w = 24 + 22 * r(), X = w * Math.cos(a), Z = w * Math.sin(a);
      stem(c, x, Y, x + X, Y + Z, 1.5);
      for (let k = 0; k < 22; k++) {
        const p = k / 22, b = a + (r() - .5) * 2.88, len = 11 + 19 * r();
        c.strokeStyle = 'hsl(' + (96 + 28 * r()) + ',32%,' + (12 + 12 * p + 11 * r()) + '%)';
        c.lineWidth = 2 + 1.7 * r(); c.beginPath(); c.moveTo(x + p * X, Y + p * Z);
        c.lineTo(x + p * X + len * Math.cos(b), Y + p * Z + len * Math.sin(b)); c.stroke();
      }
    }
  }
}

// Canvas downsamples premultiplied colour, keeping black out of the edges.
// Match the original visible area at the material cutoff, using an alpha histogram.
// Use the uncorrected level for the next reduction to avoid accumulating errors.
export function leaves(needles: boolean, cut: number, fine: boolean) {
  const size = fine ? 1024 : 512;
  const map = drawn(size, size, c => {
    c.scale(size / 512, size / 512); c.lineCap = 'round';
    if (needles) conifer(c, rng(5)); else crown(c, rng(9));
  }, true, true);
  const levels: HTMLCanvasElement[] = [];
  let source = map.image as HTMLCanvasElement;
  const alpha = source.getContext('2d')!.getImageData(0, 0, size, size).data;
  let visible = 0;
  for (let i = 3; i < alpha.length; i += 4) if (alpha[i] >= cut * 255) visible++;
  const fraction = visible / (size * size);
  levels.push(source);
  for (let n = size / 2; n >= 1; n /= 2) {
    const next = document.createElement('canvas'); next.width = next.height = n;
    const ctx = next.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(source, 0, 0, n, n); source = next;
    if (n < 4) { levels.push(next); continue; }
    const pixels = ctx.getImageData(0, 0, n, n), data = pixels.data;
    const hist = new Uint32Array(256);
    for (let i = 3; i < data.length; i += 4) hist[data[i]]++;
    let target = n * n * fraction, threshold = 255;
    while (threshold > 1 && target > hist[threshold]) target -= hist[threshold--];
    const scale = Math.min(1.65, Math.max(.72, cut * 255 / threshold));
    for (let i = 3; i < data.length; i += 4) data[i] *= scale;
    const corrected = document.createElement('canvas'); corrected.width = corrected.height = n;
    corrected.getContext('2d')!.putImageData(pixels, 0, 0); levels.push(corrected);
  }
  map.mipmaps = levels; map.generateMipmaps = false;
  return map;
}
