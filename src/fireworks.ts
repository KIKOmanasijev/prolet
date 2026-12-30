/** New Year's rockets. Where every spark is follows from the time and the seed, so both views and all browsers agree. */
export interface Rocket { x: number; y: number; tx: number; ty: number; at: number; seed: number; /** a big one, over the square: how high it bursts, how wide compared to a small one, and golden like a willow */ high?: number; wide?: number; gold?: boolean }
export interface Spark { x: number; y: number; /** metres above the ground */ h: number; r: number; g: number; b: number; a: number }
export const RISE_TIME = 1.15, LIFE = 4.2, SPARKS = 220;
export const HIGH = 7.5, COLORS = [[1, 0.35, 0.3], [1, 0.85, 0.35], [0.4, 1, 0.55], [0.45, 0.7, 1], [1, 0.5, 0.95], [1, 1, 1]];
const GOLD = [1, 0.72, 0.28];
const dice = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function sparks(r: Rocket, now: number, put: (s: Spark) => void) {
  const t = (now - r.at) / 1000, high = r.high ?? HIGH, wide = r.wide ?? 1;
  if (t < 0 || t > LIFE) return;
  if (t < RISE_TIME) {
    for (let i = 0; i < 14; i++) {
      const u = Math.max(0, t - i * 0.022) / RISE_TIME, k = 1 - (1 - u) ** 2;
      put({ x: r.x + (r.tx - r.x) * u, y: r.y + (r.ty - r.y) * u, h: 1 + (high - 1) * k, r: 1, g: 0.85 - i * 0.03, b: 0.5 - i * 0.03, a: 1 - i / 14 });
    }
    return;
  }
  const s = t - RISE_TIME, left = 1 - s / (LIFE - RISE_TIME), out = 1 - Math.exp(-2.4 * s), one = r.gold ? GOLD : COLORS[Math.floor(dice(r.seed) * COLORS.length)], two = r.gold ? COLORS[5] : COLORS[Math.floor(dice(r.seed + 1) * COLORS.length)];
  for (let i = 0; i < SPARKS; i++) {
    // Evenly over a ball, in two shells of two colours
    const z = 1 - (2 * i + 1) / SPARKS, a = i * 2.39996 + r.seed, w = Math.sqrt(1 - z * z), inner = i % 3 === 0, far = wide * (inner ? 2.2 : 4.3) * (0.88 + 0.24 * dice(i + r.seed)) * out, c = inner ? two : one;
    const glow = left < 0.45 && dice(i + Math.floor(s * 14)) < 0.4 ? 0.25 : 1; // crackles at the end
    put({ x: r.tx + Math.cos(a) * w * far, y: r.ty + Math.sin(a) * w * far, h: Math.max(0, high + z * far - (r.gold ? 0.95 : 0.55) * wide * s * s), r: c[0], g: c[1], b: c[2], a: Math.min(1, left * 1.6) * glow });
  }
}
