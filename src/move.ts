/**
 * How a body moves on foot. The ground brakes and the legs push, as in the shooters of the Source engine: a moment to get going, a moment to
 * stop, a quick stop by pressing the other way. In the air nothing brakes, and one can only steer a little, best by turning along with it.
 * Whoever jumps again just when they land keeps their speed and gains a bit; whoever does not, stumbles on more slowly for a moment.
 */
export type V = { vx: number; vy: number };
/** m/s and 1/s. air: how much speed the legs can still add in the air; hop: what a good hop adds; most: how many times faster than running that ever gets. */
export const FEET = { grip: 5.2, push: 5.5, slow: 2, air: 0.85, airPush: 12, hop: 1.07, most: 1.55 };
/** ms: how long after landing a jump still counts as at once, how early it may be pressed, and how long the legs are heavy otherwise. */
export const HOP = { late: 90, early: 170, heavy: 330 };

/** One moment. dx, dy: where to, any length; want: how fast; top: how fast this body runs at best; landed: ms since the feet came down. */
export function push(m: V, dt: number, dx: number, dy: number, want: number, top: number, air: boolean, landed = Infinity) {
  const len = Math.hypot(dx, dy), ux = len ? dx / len : 0, uy = len ? dy / len : 0;
  if (!len) want = 0;
  if (!air && landed > HOP.late) {
    const v = Math.hypot(m.vx, m.vy), grip = FEET.grip * (landed < HOP.heavy ? 1.7 : 1), k = v ? Math.max(0, v - Math.max(v, FEET.slow) * grip * dt) / v : 0;
    m.vx *= k; m.vy *= k;
  }
  if (want > 0) {
    const before = Math.hypot(m.vx, m.vy), most = air ? Math.min(want, FEET.air) : want, room = most - (m.vx * ux + m.vy * uy);
    if (room > 0) { const add = Math.min(room, (air ? FEET.airPush : FEET.push) * Math.max(want, FEET.slow * 1.15) * dt); m.vx += ux * add; m.vy += uy * add; }
    const v = Math.hypot(m.vx, m.vy), cap = Math.max(before, top * FEET.most); if (v > cap) { m.vx *= cap / v; m.vy *= cap / v; }
  }
}
/** Jumping again right after landing. */
export function hop(m: V, top: number, landed: number) {
  const v = Math.hypot(m.vx, m.vy); if (landed > HOP.late || v < top * 0.55) return false;
  const k = Math.max(1, Math.min(FEET.hop, (top * FEET.most) / v)); m.vx *= k; m.vy *= k; return true;
}

/** Bodies are soft: nobody can shut a door with theirs, but nobody walks through one as if it were air. */
export const BODY = 0.52, BUMP = 2.4;
/** Slows down whoever walks into somebody. Gives how hard it was, and which way, when the two really collided. */
export function against(m: V, x: number, y: number, ox: number, oy: number, dt: number): { v: number; dx: number; dy: number } | null {
  const d = Math.hypot(ox - x, oy - y); if (d >= BODY || d < 0.02) return null;
  const dx = (ox - x) / d, dy = (oy - y) / d, v = m.vx * dx + m.vy * dy; if (v <= 0) return null;
  const k = v > BUMP ? 0.55 : 1 - Math.exp(-dt * 8);
  m.vx -= dx * v * k; m.vy -= dy * v * k; return { v, dx, dy };
}
