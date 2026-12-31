/**
 * Tyres that let go. drive() in cars.ts turns the nose and rolls the car along it; here the weight of the car keeps going where it went,
 * and the tyres pull it back in line as well as they can: on a dry road at the speed limit always, less with the foot down, in the rain,
 * and hardly at all with the handbrake pulled. Steering against the slide catches it, as in a real car.
 */
import { crashes, drive, type Car } from './cars.js';
import { isMoped } from './moped.js';
import type { World } from './world.js';

/** side: how fast it slides to its right, in m/s; spin: how fast the tail swings round, in rad/s. */
export interface Slide { side: number; spin: number }
export const still = (): Slide => ({ side: 0, spin: 0 });
/** From here on the tyres squeal and leave marks, m/s. */
export const SQUEALS = 1.5;
const DRY = 11, PUSHED = 7.6, HAND = 3.4; // what the tyres hold, in m/s²
type Fit = Parameters<typeof drive>[7];

/** One step at the wheel, instead of drive(). wet: 0 to 1. */
export function steerOn(c: Car, s: Slide, dt: number, gas: number, steer: number, hand: boolean, grade: number, boost: boolean, fit: Fit, wet = 0) {
  const from = c.a, swing = hand && !isMoped(c.color) && c.v > 4 && (Math.abs(steer) > 0.2 || Math.abs(s.side) > 1);
  // The handbrake holds only the back wheels: straight ahead it stops the car, in a bend the tail comes round
  drive(c, dt, swing ? 0 : gas, steer, hand && !swing, grade, boost, fit);
  if (swing) c.v = Math.max(0, c.v - 4.5 * (c.v / Math.hypot(c.v, s.side)) * dt);
  const slow = Math.hypot(c.v, s.side) < 1.5; if (slow) { s.side *= Math.exp(-dt * 12); s.spin *= Math.exp(-dt * 10); if (Math.abs(s.side) < 0.02) s.side = 0; }
  const slip = Math.atan2(s.side, Math.max(1, c.v)), want = swing ? steer * 1.9 * Math.min(1, c.v / 7) * Math.max(0, Math.min(1, (1.15 - Math.abs(slip)) * 3)) : 0;
  s.spin += (want - s.spin) * (1 - Math.exp(-dt * (swing ? 5 : 4)));
  // The nose wants to go where the car goes, so it never ends up backwards by itself
  if (Math.abs(s.side) > 0.3) s.spin += slip * dt * (swing ? 2.6 : 5) * Math.min(1, c.v / 4);
  c.a = (c.a + s.spin * dt + 2 * Math.PI) % (2 * Math.PI);
  if (slow || c.v < 0) { if (c.v < 0) { const left = Math.max(0, Math.abs(s.side) - DRY * dt); s.side = Math.sign(s.side) * left; } return; } // backwards it never slides
  // The way it was going, seen from the new heading
  const d = Math.atan2(Math.sin(c.a - from), Math.cos(c.a - from)), v = c.v, k = Math.cos(d), q = Math.sin(d);
  c.v = v * k + s.side * q; s.side = s.side * k - v * q;
  const holds = (swing ? HAND : boost && gas > 0.5 ? PUSHED : DRY) * (1 - 0.35 * wet) * (Math.abs(s.side) > SQUEALS ? 0.8 : 1) * (fit?.grip ?? 1), left = Math.max(0, Math.abs(s.side) - holds * dt);
  // Sliding rubs off speed
  c.v = Math.max(0, c.v - Math.min(3, Math.abs(s.side) * 0.35) * dt); s.side = Math.sign(s.side) * left;
}
/** The way to the side, before roll() takes the car forward. Returns how hard its flank hit something, in m/s. */
export function slip(world: World, cars: Iterable<Car>, c: Car, s: Slide, dt: number): number {
  if (!s.side) return 0; const list = [...cars], go = s.side * dt, x = c.x + Math.cos(c.a) * go, y = c.y + Math.sin(c.a) * go;
  if (!crashes(world, list, c.id, x, y, c.a, c.color)) { c.x = x; c.y = y; return 0; }
  const hit = Math.abs(s.side); s.side *= hit > 2 ? -0.2 : 0; s.spin = 0; return hit;
}
