import type { Pose } from './pose.js';

type Edge = { x: number; y: number; dx: number; dy: number; length2: number; radius: number };

/** The player is a disc. Index the actual wall beams once, in eight-metre squares. */
export class Walls {
  private cells = new Map<number, Edge[]>();

  add(x: number, y: number, bx: number, by: number, width: number) {
    const dx = bx - x, dy = by - y, radius = width / 2 + 0.32;
    const edge = { x, y, dx, dy, length2: dx * dx + dy * dy, radius };
    if (!edge.length2) return;
    for (let i = Math.floor((Math.min(x, bx) - radius) / 8); i <= Math.floor((Math.max(x, bx) + radius) / 8); i++) {
      for (let j = Math.floor((Math.min(y, by) - radius) / 8); j <= Math.floor((Math.max(y, by) + radius) / 8); j++) {
        const key = i + j * 65536, edges = this.cells.get(key) ?? [];
        edges.push(edge);
        this.cells.set(key, edges);
      }
    }
  }

  slide(ox: number, oy: number, x: number, y: number) {
    // A boosted run can move 70 cm in one frame, beyond the centre of a beam.
    if ((x - ox) ** 2 + (y - oy) ** 2 > 0.25) {
      const half = this.step(ox, oy, (x + ox) / 2, (y + oy) / 2);
      if (half.x === (x + ox) / 2 && half.y === (y + oy) / 2) return this.step(half.x, half.y, x, y);
      return this.step(half.x, half.y, half.x + (x - ox) / 2, half.y + (y - oy) / 2);
    }
    return this.step(ox, oy, x, y);
  }

  private step(ox: number, oy: number, x: number, y: number) {
    // Remove the inward part of a step, keeping movement along the wall.
    for (let pass = 0; pass < 3; pass++) {
      const edges = this.cells.get(Math.floor(x / 8) + Math.floor(y / 8) * 65536);
      if (!edges) break;
      let changed = false;
      for (const e of edges) {
        const t = Math.max(0, Math.min(1, ((x - e.x) * e.dx + (y - e.y) * e.dy) / e.length2));
        const ax = e.x + t * e.dx, ay = e.y + t * e.dy;
        let nx = x - ax, ny = y - ay;
        if (nx * nx + ny * ny >= e.radius * e.radius) continue;
        // If already overlapping, stay on the starting side.
        if (nx * (ox - ax) + ny * (oy - ay) <= 0) {
          nx = ox - ax; ny = oy - ay;
          if (!nx && !ny) { nx = e.dy; ny = -e.dx; }
        }
        const scale = (e.radius + 0.00001) / Math.hypot(nx, ny);
        x = ax + nx * scale; y = ay + ny * scale;
        changed = true;
      }
      if (!changed) break;
    }
    return { x, y };
  }
}

export interface Stumble {
  dx: number; dy: number; foot: 0 | 1; dip: number; step: number; lift: number; reach: number;
}

export class Impact {
  private last = -Infinity;
  private start = -Infinity;
  private strength = 0;
  private sprint?: { dx: number; dy: number; foot: 0 | 1; duration: number };

  /** The blocked part of the step gives the contact normal, even when the
   * player only reached the obstacle in the last fraction of the frame. */
  contact(now: number, vx: number, vy: number, blockedX: number, blockedY: number, running: boolean, angle = 0) {
    const lost = Math.hypot(blockedX, blockedY);
    if (lost <= 0.05) return;
    const dx = blockedX / lost, dy = blockedY / lost;
    const normal = vx * dx + vy * dy;
    const direct = running && normal >= 4.8 && normal >= 0.8 * Math.hypot(vx, vy);
    this.hit(now, direct ? normal : Math.min(lost, normal), direct ? { dx, dy, foot: dy * Math.sin(angle) - dx * Math.cos(angle) > 0.25 ? 1 : 0 } : undefined);
  }

  hit(now: number, speed: number, direction?: { dx: number; dy: number; foot: 0 | 1 }) {
    if (now - this.last > 150 && now - this.start > (this.sprint?.duration ?? 350) && speed > 1) {
      this.start = now;
      this.strength = Math.min(1, speed / (direction ? 8 : 6));
      this.sprint = direction && { ...direction, duration: 420 + 180 * this.strength };
    }
    this.last = now;
  }

  cancel() { this.start = -Infinity; this.sprint = undefined; }

  recoil(now: number) {
    if (this.sprint) return 0;
    const t = (now - this.start) / 260;
    return t > 0 && t < 1 ? this.strength * Math.sin(Math.PI * t) * (1 - t) * 1.7 : 0;
  }

  stumble(now: number): Stumble | undefined {
    if (!this.sprint) return;
    const { dx, dy, foot, duration } = this.sprint, t = (now - this.start) / duration;
    if (t <= 0 || t >= 1) return;
    const pulse = (a: number, b: number) => t <= a || t >= b ? 0 : this.strength * Math.sin(Math.PI * (t - a) / (b - a)) ** 2;
    return { dx, dy, foot, reach: pulse(0, 0.52), dip: pulse(0, 0.64) + 0.25 * pulse(0.54, 1),
      step: pulse(0.04, 1), lift: pulse(0.04, 0.38) + 0.72 * pulse(0.62, 1) };
  }
}

/** Brace, sink onto the planted leg, then bring the recovery foot back. */
export function stumblePose(p: Pose, h: Stumble, angle: number): Pose {
  const forward = h.dx * Math.sin(angle) + h.dy * Math.cos(angle);
  const right = -h.dx * Math.cos(angle) + h.dy * Math.sin(angle);
  const feet: Pose['feet'] = [...p.feet];
  const i = h.foot; // Keep the same recovery foot even if the player turns.
  const [x, y, z, pitch, ...toes] = feet[i];
  feet[i] = [x + (0.05 + 0.13 * Math.abs(right)) * h.step, y - 0.22 * forward * h.step,
    z + 0.09 * h.lift, pitch - 0.18 * h.lift, ...toes];
  return {
    ...p, feet, hip: p.hip - 0.16 * h.dip,
    back: (p.back ?? 0) + 0.11 * forward * h.step,
    sway: (p.sway ?? 0) - 0.09 * right * h.step,
    lean: (p.lean ?? 0) + forward * (0.21 * h.dip - 0.25 * h.reach - 0.12 * h.step),
    twist: (p.twist ?? 0) + (i ? -1 : 1) * 0.18 * h.step,
    nod: (p.nod ?? 0) + 0.24 * h.dip - 0.14 * h.reach,
    wide: (p.wide ?? 0) + 0.76 * h.reach + 0.29 * h.step,
  };
}
