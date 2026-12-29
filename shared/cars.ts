/**
 * Cars anyone can drive. The driver's browser moves the car and the server passes it on;
 * the others ride along. Metres in map tiles, `a` is the heading: 0 north, π/2 east.
 */
import { blocked, OX, OY, type World } from './world.js';

/** Seat 0 is the driver's. */
export const SEATS = 5;
/** Half the length and half the width of a car. */
export const HALF = { l: 2.1, w: 0.95 };
export const TOP = 14; // metres per second forward, about 50 km/h
export const BACK = 4.5; // in reverse
/** How far from a car's middle somebody can still get in. */
export const REACH = 3.4;
/** A car's number, where it is, which way it points, how fast it goes, and when the server last heard of it. */
export type CarStep = [number, number, number, number, number, number];
export interface Car { id: number; x: number; y: number; a: number; v: number; color: number; at: number }

/** x, y relative to Prolet, heading, colour. Along Никола Карев, then the cars that stood around town. */
const PARKED: [number, number, number, number][] = [
  ...[[7, 0], [13, 1], [19, 2], [25, 3], [33, 4], [39, 5], [46, 0], [52, 1]].map(([y, c]) => {
    // the strip leans west as it goes south
    const x = y < 13 ? -7.5 : y < 32 ? -7.5 - ((y - 13) / 19) * 2.5 : y < 51 ? -10 - ((y - 32) / 19) * 3 : -13 - ((y - 51) / 11) * 2;
    return [x - 2.2, y, y % 2 ? Math.PI : 0, c] as [number, number, number, number];
  }),
  [-39, 36, 0, 0], [-38, 20, 0, 1], [-43, -30, 0, 2], [48, -44, 0, 3], [43, -66, 0, 4], [58, 0, 0, 5],
  [-46, 106, 0, 0], [-42, 106, 0, 1], [-36, 106, 0, 3], [-32, 106, 0, 2], [-44, 117, 0, 4], [-40, 117, 0, 5], [-54, 126, 0, 0], [-78, 96, 0, 1], [-86, 91, 0, 2], [-92, 91, 0, 3], [-104, 90, 0, 1],
  [-70, -132, 0, 5], [-62.5, -100, 0, 1], [98, -70, 0, 2], [95, -100, 0, 0],
];
export const parkedCars = (): Car[] => PARKED.map(([x, y, a, color], id) => ({ id, x: OX + x + 0.5, y: OY + y - 1, a, v: 0, color, at: 0 }));

/** Points along a car's edge, for bumping into walls. */
export function outline(x: number, y: number, a: number, grow = 0) {
  const fx = Math.sin(a), fy = -Math.cos(a), sx = Math.cos(a), sy = Math.sin(a), l = HALF.l + grow, w = HALF.w + grow, pts: [number, number][] = [];
  for (const i of [-1, -0.5, 0, 0.5, 1]) for (const j of [-1, 1]) pts.push([x + fx * l * i + sx * w * j, y + fy * l * i + sy * w * j]);
  pts.push([x + fx * l, y + fy * l], [x - fx * l, y - fy * l]);
  return pts;
}
/** Is a spot inside this car (with some room around it)? */
export function inCar(c: { x: number; y: number; a: number }, x: number, y: number, grow = 0) {
  const dx = x - c.x, dy = y - c.y, along = dx * Math.sin(c.a) - dy * Math.cos(c.a), side = dx * Math.cos(c.a) + dy * Math.sin(c.a);
  return Math.abs(along) <= HALF.l + grow && Math.abs(side) <= HALF.w + grow;
}
/** Would a car standing here hit a wall, a tree, or another car? */
export function crashes(world: World, cars: Iterable<Car>, me: number, x: number, y: number, a: number) {
  for (const [px, py] of outline(x, y, a)) {
    const tx = Math.floor(px), ty = Math.floor(py);
    if (blocked(world, px, py + 0.15) && blocked(world, px, py)) return true;
    if (tx < 0 || ty < 0) return true;
  }
  for (const c of cars) {
    if (c.id === me || Math.hypot(c.x - x, c.y - y) > HALF.l * 2 + 0.5) continue;
    if (outline(x, y, a).some(([px, py]) => inCar(c, px, py)) || outline(c.x, c.y, c.a).some(([px, py]) => inCar({ x, y, a }, px, py))) return true;
  }
  return false;
}
/** A free spot beside a car to get out at. */
export function door(world: World, c: Car, cars: Iterable<Car>, seat: number, free: (x: number, y: number) => boolean = () => true) {
  const fx = Math.sin(c.a), fy = -Math.cos(c.a), sx = Math.cos(c.a), sy = Math.sin(c.a), side = seat % 2 ? 1 : -1, list = [...cars];
  const tries: [number, number][] = [[side * 1.6, 0.4], [-side * 1.6, 0.4], [side * 1.6, -0.8], [-side * 1.6, -0.8], [0, -3], [0, 3], [side * 2.4, 0], [-side * 2.4, 0]];
  for (const [s, f] of tries) {
    const x = c.x + sx * s + fx * f, y = c.y + sy * s + fy * f;
    if (!blocked(world, x, y) && !list.some((o) => inCar(o, x, y, 0.2)) && free(x, y)) return { x, y };
  }
  return { x: c.x + sx * 2.4 * side, y: c.y + sy * 2.4 * side };
}
/** One step of driving. gas: -1 to 1, steer: -1 left to 1 right. */
export function drive(c: Car, dt: number, gas: number, steer: number, brake: boolean) {
  const v = c.v;
  let acc = 0;
  if (brake) acc = -Math.sign(v) * Math.min(Math.abs(v) / dt, 16);
  else if (gas > 0) acc = v < -0.2 ? 12 : 6.5 * gas * (1 - Math.max(0, v) / TOP);
  else if (gas < 0) acc = v > 0.2 ? -12 : 4 * gas * (1 - Math.max(0, -v) / BACK);
  else acc = -Math.sign(v) * Math.min(Math.abs(v) / dt, 2.2); // rolling to a stop
  c.v = Math.max(-BACK, Math.min(TOP, v + acc * dt));
  if (Math.abs(c.v) < 0.03 && !gas) c.v = 0;
  // Turning tighter when slow, like a real car with a wheelbase of 2.6 m
  const lock = 0.62 - 0.3 * Math.min(1, Math.abs(c.v) / TOP);
  c.a += (c.v / 2.6) * Math.tan(steer * lock) * dt;
  c.a = ((c.a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}
/** Which of the 16 pictures shows a car pointing this way. */
export const facing = (a: number) => ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16;
