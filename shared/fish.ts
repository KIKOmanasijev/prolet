/** Fishing in the river: where one can stand, what bites, and how quick one has to be. */
import type { Pt } from './world.js';

/** Metres from Prolet, and which way the water is, as in Dir. */
export const FISHING: { at: Pt; dir: 0 | 1 | 2 | 3 }[] = [
  { at: [-11.5, 1.5], dir: 1 }, { at: [-14.5, 25.5], dir: 1 }, { at: [-37.5, -16.5], dir: 2 }, { at: [-36.5, 35.5], dir: 2 },
  { at: [-41.5, 60.5], dir: 2 }, { at: [-35.5, -139.5], dir: 1 },
];
export const FISH_REACH = 2;
/** It bites after so many ms; then one has this long to pull. */
export const BITES_AFTER = [4000, 13_000], PULL = 2200;
/** `often`: how likely, against the others. `kilo`: denars for each kilogram. */
export interface Fish { name: string; often: number; kg: [number, number]; kilo: number; den?: number; xp: number }
export const FISH: Fish[] = [
  { name: 'Стара чизма', often: 10, kg: [0.6, 1.2], kilo: 0, den: 0, xp: 1 },
  { name: 'Пластично шише', often: 8, kg: [0.1, 0.1], kilo: 0, den: 5, xp: 3 },
  { name: 'Плашица', often: 30, kg: [0.05, 0.2], kilo: 70, xp: 3 },
  { name: 'Мрена', often: 22, kg: [0.2, 0.9], kilo: 45, xp: 4 },
  { name: 'Клен', often: 17, kg: [0.3, 1.2], kilo: 40, xp: 5 },
  { name: 'Пастрмка', often: 11, kg: [0.3, 1.8], kilo: 65, xp: 8 },
  { name: 'Сом', often: 2, kg: [3, 12], kilo: 22, xp: 25 },
];
/** Big ones are rare; a and b are between 0 and 1. */
export function caught(a: number, b: number): { what: number; kg: number; den: number } {
  let left = a * FISH.reduce((s, f) => s + f.often, 0), what = FISH.findIndex((f) => (left -= f.often) < 0); if (what < 0) what = 2;
  const f = FISH[what], kg = Math.round((f.kg[0] + (f.kg[1] - f.kg[0]) * b * b) * 100) / 100;
  return { what, kg, den: f.den ?? Math.max(5, Math.round((kg * f.kilo) / 5) * 5) };
}
/** Something that lives, so it counts as a catch. */
export const alive = (what: number) => what >= 2;
