/**
 * Steps of people and cars in as few bytes as they need: 8 for a person and 12 for a car, where the same in words took 40 and 55.
 * People have a short number instead of their id; `who` in protocol.ts says which. Pieces of voice begin with a letter, these with a 1.
 */
import type { CarStep } from './cars.js';
import type { Step } from './protocol.js';
import type { Dir } from './world.js';

export const STEPS = 1;
/** Within so many metres everybody hears of every step, of the others once a second, for the map. Nobody sees people further than 75 m, and cars than 200. */
export const NEAR = 105, NEAR_CAR = 215, REST = 1000;
export type NumStep = [number, ...(Step extends [string, ...infer R] ? R : never)];

const spot = (d: DataView, o: number, x: number, y: number, more = 0) => { const a = Math.round(x * 100), b = Math.round(y * 100); d.setUint32(o, a + ((b >> 16) & 3) * 2 ** 19 + more * 2 ** 21); d.setUint16(o + 4, b & 65535); };
const from = (d: DataView, o: number): [number, number, number] => { const v = d.getUint32(o); return [(v & 0x7ffff) / 100, (d.getUint16(o + 4) + ((v >>> 19) & 3) * 65536) / 100, v >>> 21]; };

export function packSteps(people: NumStep[], cars: CarStep[]): Uint8Array {
  const out = new Uint8Array(3 + people.length * 8 + (cars.length ? 8 + cars.length * 12 : 0)), d = new DataView(out.buffer); let o = 3;
  out[0] = STEPS; d.setUint16(1, people.length);
  for (const [n, x, y, dir, on] of people) { d.setUint16(o, n); spot(d, o + 2, x, y, dir | (on << 2)); o += 8; }
  if (!cars.length) return out;
  // One time for all, and for each how much earlier it was there, in steps of 2 ms
  const last = Math.max(...cars.map((c) => c[5])); d.setFloat64(o, last); o += 8;
  for (const [id, x, y, a, v, at] of cars) { d.setUint16(o, id); spot(d, o + 2, x, y, Math.min(2047, Math.max(0, Math.round((last - at) / 2)))); d.setUint16(o + 8, Math.round((((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * 10_000)); d.setInt16(o + 10, Math.round(v * 100)); o += 12; }
  return out;
}
export function readSteps(b: Uint8Array): { people: NumStep[]; cars: CarStep[] } {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), n = d.getUint16(1), people: NumStep[] = [], cars: CarStep[] = []; let o = 3;
  for (let i = 0; i < n; i++, o += 8) { const [x, y, m] = from(d, o + 2); people.push([d.getUint16(o), x, y, (m & 3) as Dir, ((m >> 2) & 1) as 0 | 1]); }
  if (o < b.length) { const at = d.getFloat64(o); for (o += 8; o + 12 <= b.length; o += 12) { const [x, y, ago] = from(d, o + 2); cars.push([d.getUint16(o), x, y, d.getUint16(o + 8) / 10_000, d.getInt16(o + 10) / 100, at - ago * 2]); } }
  return { people, cars };
}
