import type { Pose } from './three/pose.js';

export interface CarHit { at: number; vx: number; vy: number }
export interface Stagger { x: number; y: number; brace: number; step: number; lift: number }

// Travel direction is signed, so reversing cars push the other way. All distances
// here are visual. The animation never changes the network position or inputs.
export function stagger(hit: CarHit, now: number): Stagger | undefined {
  const speed = Math.hypot(hit.vx, hit.vy);
  if (!speed) return;
  const strength = Math.min(1, speed / 14);
  const t = (now - hit.at) / (400 + 320 * strength);
  if (t >= 1) return;
  const pulse = (start: number, end: number) => {
    const k = (t - start) / (end - start);
    return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k) ** 2;
  };
  const brace = strength * (pulse(0, 0.38) + 0.42 * pulse(0.22, 0.94));
  const step = strength * pulse(0.06, 1);
  const lift = strength * (pulse(0.06, 0.38) + 0.65 * pulse(0.62, 1));
  return { x: hit.vx / speed, y: hit.vy / speed, brace, step, lift };
}

/** Shift the hips first, plant one foot, then bring it home. Keep held items in hand. */
export function bracePose(p: Pose, hit: Stagger, angle: number, airborne: boolean): Pose {
  const forward = hit.x * Math.sin(angle) + hit.y * Math.cos(angle);
  const right = -hit.x * Math.cos(angle) + hit.y * Math.sin(angle);
  const { brace, step, lift } = hit;
  const feet: Pose['feet'] = [...p.feet];
  if (!airborne) {
    const i = right < 0 ? 1 : 0;
    const [x, y, z, pitch, ...toes] = feet[i];
    feet[i] = [x + Math.abs(right) * step * 0.16, y + forward * step * 0.24, z + lift * 0.095, pitch + lift * 0.16, ...toes];
  }
  return {
    ...p, feet, hip: p.hip - 0.13 * brace, wide: (p.wide ?? 0) + 0.75 * brace,
    lean: (p.lean ?? 0) + forward * (0.29 * brace - 0.11 * step),
    sway: (p.sway ?? 0) + right * (0.085 * brace + 0.055 * step),
    back: (p.back ?? 0) - forward * 0.09 * step,
    twist: (p.twist ?? 0) - right * 0.32 * brace,
    nod: (p.nod ?? 0) - forward * 0.14 * brace + 0.09 * step,
  };
}
