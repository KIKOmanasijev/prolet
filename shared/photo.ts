/** What the photographer can do: who is in a picture, what it brings, and how pictures are graded. */
export const SHOT = { /** metres */ reach: 20, /** radians to either side */ wide: 0.55, most: 8, den: 15, xp: 4, /** the same person brings something again after, ms */ again: 600_000, /** ms from the timer to the flash */ timer: 3000 };

/** Everybody in front of the camera, the nearest first. dx, dy: where it points. */
export function inPicture<P extends { id: string; x: number; y: number }>(from: P, dx: number, dy: number, people: Iterable<P>): P[] {
  const long = Math.hypot(dx, dy); if (!(long > 0) || !Number.isFinite(long)) return [];
  const far = (p: P) => Math.hypot(p.x - from.x, p.y - from.y);
  return [...people].filter((p) => { const d = far(p); return p.id !== from.id && d > 0.2 && d <= SHOT.reach && ((p.x - from.x) * dx + (p.y - from.y) * dy) / (d * long) >= Math.cos(SHOT.wide); }).sort((a, b) => far(a) - far(b)).slice(0, SHOT.most);
}

/** The same grading for the screen (css) and for the picture that is kept, because not every browser can put a filter on a canvas. */
export interface Grade { name: string; css: string; sepia: number; colour: number; contrast: number }
const grade = (name: string, sepia: number, colour: number, contrast: number): Grade => ({ name, sepia, colour, contrast, css: sepia || colour !== 1 || contrast !== 1 ? `sepia(${sepia}) saturate(${colour}) contrast(${contrast})` : 'none' });
export const GRADES = [grade('Colour', 0, 1, 1), grade('Black and white', 0, 0, 1.2), grade('Golden hour', 0.35, 1.45, 1.05), grade('Old film', 0.85, 0.8, 0.92)];
export function develop(px: Uint8ClampedArray, { sepia: s, colour: k, contrast: c }: Grade) {
  const o = 1 - s, clip = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2];
    const R = clip((0.393 + 0.607 * o) * r + (0.769 - 0.769 * o) * g + (0.189 - 0.189 * o) * b), G = clip((0.349 - 0.349 * o) * r + (0.686 + 0.314 * o) * g + (0.168 - 0.168 * o) * b), B = clip((0.272 - 0.272 * o) * r + (0.534 - 0.534 * o) * g + (0.131 + 0.869 * o) * b), l = 0.213 * R + 0.715 * G + 0.072 * B;
    [R, G, B].forEach((v, j) => { px[i + j] = (clip(l + (v - l) * k) - 127.5) * c + 127.5; });
  }
}
