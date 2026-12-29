/** Turns a shade + part sheet from Blender into coloured pixels. One byte: part number * 32 + brightness (0-31). */
export type Rgb = [number, number, number];
export const rgb = (hex: string): Rgb => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

/** 32 steps from cool shadow over the real colour to warm light. */
export function ramp(hex: string): Rgb[] {
  const c = rgb(hex);
  return Array.from({ length: 32 }, (_, i) => {
    const s = i / 31, mid = 0.72;
    if (s < mid) { const k = Math.max(0, (s - 0.12) / (mid - 0.12)) ** 0.9, dark = [c[0] * 0.30 + 8, c[1] * 0.26 + 5, c[2] * 0.40 + 14]; return c.map((v, j) => dark[j] + (v - dark[j]) * k) as Rgb; }
    const k = ((s - mid) / (1 - mid)) * 0.42, lit = [255, 246, 220];
    return c.map((v, j) => v + (lit[j] - v) * k) as Rgb;
  });
}

export interface Sheet { width: number; height: number; data: Uint8Array | Uint8ClampedArray; /** bytes per pixel in data */ step: number }

/** Paints one w x h cell of the sheet into out (RGBA); parts without a colour are skipped. */
export function paintCell(out: Uint8ClampedArray, s: Sheet, x0: number, y0: number, w: number, h: number, ramps: (Rgb[] | undefined)[]) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = s.data[((y0 + y) * s.width + x0 + x) * s.step], c = ramps[v >> 5]?.[v & 31];
    if (!v || !c) continue;
    const o = (y * w + x) * 4;
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255;
  }
}

const PANTS = 3, EYE = 5, CLOTH = 7;
/** One body cell made into a girl's: lashes, and a skirt of this many pixels (0 for trousers) in part 7. */
export function girlCell(s: Sheet, x0: number, y0: number, w: number, h: number, skirt: number): Sheet {
  const src = new Uint8Array(w * h), part = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[y * w + x] >> 5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) src[y * w + x] = s.data[((y0 + y) * s.width + x0 + x) * s.step];
  const data = src.slice();
  // Lashes: one pixel up and outwards from the top of each eye
  const eyes: [number, number][] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (part(x, y) === EYE && part(x, y - 1) !== EYE) eyes.push([x, y]);
  if (eyes.length) {
    const xs = eyes.map((e) => e[0]), lo = Math.min(...xs), hi = Math.max(...xs), two = hi - lo > 3;
    for (const [x, d] of two ? [[lo, -1], [hi, 1]] : []) { const y = eyes.find((e) => e[0] === x)![1]; if (part(x + d, y) === 1) data[y * w + x + d] = src[y * w + x]; }
  }
  let top = -1;
  for (let y = 0; y < h && top < 0; y++) for (let x = 0; x < w; x++) if (part(x, y) === PANTS) { top = y; break; }
  if (skirt && top >= 0) {
    let l = w, r = -1;
    for (let y = top; y < Math.min(h, top + skirt); y++) {
      let a = w, b = -1;
      for (let x = 0; x < w; x++) if (part(x, y) === PANTS) { a = Math.min(a, x); b = Math.max(b, x); }
      const k = (y - top) / skirt, flare = k > 0.6 ? 2 : k > 0.25 ? 1 : 0;
      if (b >= 0) { l = Math.min(l, a); r = Math.max(r, b); }
      for (let x = Math.max(0, l - flare); x <= Math.min(w - 1, r + flare); x++) {
        const p = part(x, y); if (p !== 0 && p !== PANTS) continue; // hands and sleeves stay in front
        const light = p ? src[y * w + x] & 31 : 13;
        data[y * w + x] = CLOTH * 32 + Math.max(1, Math.min(31, light + ((x - l) % 4 === 3 ? -3 : 1))); // folds
      }
    }
  }
  return { width: w, height: h, data, step: 1 };
}

/** Darkens the pixels on the silhouette, so people stand out from any floor. */
export function rim(d: Uint8ClampedArray, w: number, h: number, k = 0.5) {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const edge: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) edge.push((y * w + x) * 4);
  for (const o of edge) { d[o] *= k; d[o + 1] *= k; d[o + 2] = d[o + 2] * k + 6; }
}
