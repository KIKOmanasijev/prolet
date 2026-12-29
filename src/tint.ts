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

/** Darkens the pixels on the silhouette, so people stand out from any floor. */
export function rim(d: Uint8ClampedArray, w: number, h: number, k = 0.5) {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const edge: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) edge.push((y * w + x) * 4);
  for (const o of edge) { d[o] *= k; d[o + 1] *= k; d[o + 2] = d[o + 2] * k + 6; }
}
