import { blocked, type World } from '../shared/world.js';
import type { Shape } from '../shared/footprints.js';
import { height, LANDS, UPWARD } from './motion.js';

type Point = { x: number; y: number };
export interface Vault {
  start: Point; end: Point; dx: number; dy: number;
  enter: number; exit: number; distance: number; obstacle: Shape;
}

export function jumpHeight(k: number, vault: boolean) {
  return height(k) * (vault ? 2.3 : 1);
}

/** Only cross the short dimension of a single low object. Check the whole
 * corridor, including the space behind it, before committing to takeoff. */
export function planVault(world: World, start: Point, vx: number, vy: number,
  occupied: (table: number) => boolean, unsafe: (x: number, y: number) => boolean): Vault | undefined {
  const speed = Math.hypot(vx, vy);
  if (speed < 0.1 || blocked(world, start.x, start.y)) return;
  const dx = vx / speed, dy = vy / speed;
  let obstacle: Shape | undefined;
  for (let i = 1; i <= 20; i++) {
    const hit = world.footprints.contact(start.x + dx * i / 20, start.y + dy * i / 20);
    if (hit) { obstacle = hit.obstacle; break; }
  }
  if (!obstacle?.low || (obstacle.table !== undefined && occupied(obstacle.table))) return;
  const { x, y, s, c, halfWidth, halfDepth, radius } = obstacle;
  const across = dx * s + dy * c;
  if (Math.abs(across) < 0.8) return;
  const middle = ((x - start.x) * s + (y - start.y) * c) / across;
  const along = (start.x + dx * middle - x) * c - (start.y + dy * middle - y) * s;
  if (middle <= 0 || Math.abs(along) > halfWidth) return;
  const side = (halfDepth + radius) / Math.abs(across);
  const enter = Math.max(0, middle - side);
  const exit = middle + side;
  const distance = exit + 0.42;
  if (distance > 3) return;
  const count = Math.ceil(distance / 0.05);
  for (let i = 1; i <= count; i++) {
    const d = i * distance / count, px = start.x + dx * d, py = start.y + dy * d;
    if (blocked(world, px, py, obstacle) || unsafe(px, py)) return;
  }
  const end = { x: start.x + dx * distance, y: start.y + dy * distance };
  if (blocked(world, end.x, end.y)) return;
  return { start: { x: start.x, y: start.y }, end, dx, dy, enter, exit, distance, obstacle };
}

/** Pass the obstacle only during the high part of the arc. A jump from
 * directly against a bench rises in place until the feet clear its back. */
export function vaultPoint(v: Vault, k: number): Point {
  const t = (k - UPWARD) / (LANDS - UPWARD);
  if (t <= 0) return v.start;
  if (t >= 1) return v.end;
  const edge = v.obstacle.low === 'bench' ? 0.29 : 0.18;
  const d = t < edge ? v.enter * t / edge
    : t > 1 - edge ? v.exit + (v.distance - v.exit) * (t - 1 + edge) / edge
    : v.enter + (v.exit - v.enter) * (t - edge) / (1 - 2 * edge);
  return { x: v.start.x + v.dx * d, y: v.start.y + v.dy * d };
}
