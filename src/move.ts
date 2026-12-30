/**
 * How a body moves on foot. The ground brakes and the legs push, as in the shooters of the Source engine: a moment to get going, a moment to
 * stop, a quick stop by pressing the other way. In the air nothing brakes, and the speed one has can be turned to any side, even back.
 * Whoever jumps again just when they land keeps their speed and gains a bit.
 */
export type V = { vx: number; vy: number };
/** m/s and 1/s. air: m/s² of steering in the air; hop: what a good hop adds; most: how many times faster than running that ever gets. */
export const FEET = { grip: 5.2, push: 5.5, slow: 2, air: 17, hop: 1.07, most: 1.55 };
/** ms: how long after landing a jump still counts as at once, how early it may be pressed, and how long the legs are a bit heavy otherwise. */
export const HOP = { late: 130, early: 190, heavy: 200 };

/** One moment. dx, dy: where to, any length; want: how fast; top: how fast this body runs at best; landed: ms since the feet came down. */
export function push(m: V, dt: number, dx: number, dy: number, want: number, top: number, air: boolean, landed = Infinity) {
  const len = Math.hypot(dx, dy), ux = len ? dx / len : 0, uy = len ? dy / len : 0;
  if (!len) want = 0;
  if (!air && landed > HOP.late) {
    const v = Math.hypot(m.vx, m.vy), grip = FEET.grip * (landed < HOP.heavy ? 1.12 : 1), k = v ? Math.max(0, v - Math.max(v, FEET.slow) * grip * dt) / v : 0;
    m.vx *= k; m.vy *= k;
  }
  if (want > 0) {
    const before = Math.hypot(m.vx, m.vy);
    if (air) { // towards where one wants to go, as fast as one flies already
      const v = Math.max(want, before), x = ux * v - m.vx, y = uy * v - m.vy, d = Math.hypot(x, y), k = d ? Math.min(1, (FEET.air * dt) / d) : 0; m.vx += x * k; m.vy += y * k;
      const now = Math.hypot(m.vx, m.vy), keep = before * Math.max(0, (m.vx * ux + m.vy * uy) / (now || 1)); if (now && now < keep) { m.vx *= keep / now; m.vy *= keep / now; } // a turn costs no speed
    } else { const room = want - (m.vx * ux + m.vy * uy); if (room > 0) { const add = Math.min(room, FEET.push * Math.max(want, FEET.slow * 1.15) * dt); m.vx += ux * add; m.vy += uy * add; } }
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
