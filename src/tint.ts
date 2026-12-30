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

/** Ears, a snout and a curly tail on a painted body. */
export function pigFace(px: Uint8ClampedArray, s: Sheet, x0: number, y0: number, w: number, h: number, heading: number, skin: Rgb[], dark: Rgb[], shades = false) {
  const part = (x: number, y: number) => s.data[((y0 + y) * s.width + x0 + x) * s.step] >> 5, side = Math.sin((heading * Math.PI) / 4), front = Math.cos((heading * Math.PI) / 4);
  const dot = (x: number, y: number, c: Rgb) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) px.set([...c, 255], (y * w + x) * 4); };
  let top = 0; while (top < h - 20 && !Array.from({ length: w }, (_, x) => part(x, top)).some(Boolean)) top++;
  // The head is what there is in the rows under the crown
  let l = w, r = -1; for (let y = top + 3; y < top + 8; y++) for (let x = 0; x < w; x++) if (part(x, y) === 1 || part(x, y) === EYE) { l = Math.min(l, x); r = Math.max(r, x); }
  if (r < 0) return;
  const mid = (l + r) / 2, half = (r - l) / 2, flat = Math.abs(front), light = skin[22], ear = dark[17], nose = dark[19], hole = dark[4];
  // Its own eyes sit higher than ours, to leave room for the snout
  for (let y = top; y < top + 16; y++) for (let x = 0; x < w; x++) if (part(x, y) === EYE || part(x, y) === 6) dot(x, y, skin[20]);
  for (const e of [-1, 1]) { const x = mid + e * Math.max(1.6, flat * half * 0.7) - side * 1.5; for (let j = 0; j < 4; j++) for (let i = j < 1 ? 0 : -1; i <= 1; i++) dot(x + i * e, top - 2 + j, j > 1 && i === 0 && front > 0.3 ? ear : light); }
  if (front > -0.3) {
    const eye = top + 7, x = mid + side * half * 0.95, y = top + 9, wide = front > 0.9 ? 2 : 1;
    for (const e of [-1, 1]) if (front > 0.9 || front > 0.3 || e === Math.sign(side)) for (let j = 0; j < 2; j++) for (let i = shades ? -1 : 0; i <= (shades ? 1 : 0); i++) dot(mid + side * half * 0.45 + e * (front > 0.9 ? 3 : front > 0.3 ? 2 : 0) + i, eye + j - 1, hole);
    for (let j = 0; j < 4; j++) for (let i = -wide; i <= wide; i++) if (wide < 2 || Math.abs(i) < 2 || (j > 0 && j < 3)) dot(x + i, y + j, j < 1 ? light : nose);
    if (front > 0.9) for (const e of [-1, 1]) dot(x + e, y + 2, hole); else dot(x + Math.sign(side), y + 2, hole);
  }
  if (front < 0.3) {
    let belt = top; while (belt < h - 4 && !Array.from({ length: w }, (_, x) => part(x, belt)).includes(PANTS)) belt++;
    const row = Array.from({ length: w }, (_, x) => x).filter((x) => part(x, belt) === PANTS || part(x, belt) === 2), back = side > 0.3 ? row[0] - 1 : side < -0.3 ? row[row.length - 1] + 1 : mid, d = side > 0 ? -1 : 1;
    if (belt < h - 4) for (const [i, j] of [[0, 1], [d, 0], [d, -1], [0, -1]]) dot(back + i, belt + j, light);
  }
}

/** Darkens the pixels on the silhouette, so people stand out from any floor. */
export function rim(d: Uint8ClampedArray, w: number, h: number, k = 0.5) {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const edge: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y) && !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) edge.push((y * w + x) * 4);
  for (const o of edge) { d[o] *= k; d[o + 1] *= k; d[o + 2] = d[o + 2] * k + 6; }
}
