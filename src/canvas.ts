export type Ctx = CanvasRenderingContext2D;
export type Canvas = HTMLCanvasElement;

let factory = (w: number, h: number): Canvas => Object.assign(document.createElement('canvas'), { width: w, height: h });
export const setCanvasFactory = (f: typeof factory) => { factory = f; };

export function sprite(w: number, h: number, draw: (r: Rect, c: Ctx) => void): Canvas {
  const cv = factory(w, h);
  const c = cv.getContext('2d') as Ctx;
  c.imageSmoothingEnabled = false;
  draw((x, y, rw, rh, color) => { c.fillStyle = color; c.fillRect(x, y, rw, rh); }, c);
  return cv;
}
export type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

/** Adds the one pixel dark outline that gives everything the same cartoon look. */
export function outlined(src: Canvas, color = '#1c1420'): Canvas {
  const w = src.width + 2, h = src.height + 2;
  return sprite(w, h, (_, c) => {
    for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) c.drawImage(src, x, y);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
    c.drawImage(src, 1, 1);
  });
}

/** Lightens (amount > 0) or darkens a #rrggbb colour. */
export function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16), to = amount > 0 ? 255 : 0, k = Math.abs(amount);
  const f = (v: number) => Math.round(v + (to - v) * k);
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
}

/** From one #rrggbb colour towards another. */
export function mix(a: string, b: string, k: number) {
  const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = (s: number) => Math.round(((p >> s) & 255) * (1 - k) + ((q >> s) & 255) * k);
  return `#${((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0')}`;
}
