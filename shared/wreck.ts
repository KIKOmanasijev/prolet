/** What driving does to a car: dents where it was hit, a weaker engine, smoke, and petrol that runs out. The server decides; browsers show it. */
import { CANOPIES } from './south.js';
import { OX, OY } from './world.js';

/** Dents at the front, back, left and right, 0 to 1, and how full the tank is, 0 to 1. */
export interface Wear { d: [number, number, number, number]; fuel: number }
/** A car's number, its dents and its petrol, all in hundredths. */
export type WearStep = [number, number, number, number, number, number];
export const step = (id: number, w: Wear): WearStep => [id, ...w.d.map((v) => Math.round(v * 100)), Math.ceil(w.fuel * 100)] as WearStep;
export const unstep = ([, f, b, l, r, fuel]: WearStep): Wear => ({ d: [f / 100, b / 100, l / 100, r / 100], fuel: fuel / 100 });
/** Nobody filled them all up: each stands there with what is left in it. */
export const fresh = (id: number): Wear => ({ d: [0, 0, 0, 0], fuel: 0.45 + ((id * 37) % 50) / 100 });

/** How deep a blow of this speed goes: a bump is a scratch, 50 km/h is half a wreck. */
export const dentOf = (v: number) => (v < 2 ? 0 : Math.min(0.9, 0.03 + ((v - 2) / 19) ** 1.35));
/** Which side a blow lands on. vx, vy: where the push goes; a: where the car points. */
export function sideOf(vx: number, vy: number, a: number): 0 | 1 | 2 | 3 {
  const along = vx * Math.sin(a) - vy * Math.cos(a), side = vx * Math.cos(a) + vy * Math.sin(a);
  return Math.abs(along) >= Math.abs(side) ? (along > 0 ? 1 : 0) : side > 0 ? 2 : 3;
}
/** 0 to 1: how much of the car is broken. The engine is at the front. */
export const broken = (w: Wear) => Math.min(1, w.d[0] * 0.6 + w.d[1] * 0.25 + (w.d[2] + w.d[3]) * 0.25);
/** From here on it smokes, grey at first, then black; and from here on it only just rolls. */
export const SMOKES = 0.3, BLACK = 0.6, DONE = 0.85;
/** m/s: what is left when the tank is empty or the car is a wreck. Enough to get to a station. */
export const LIMP = 6;
/** How well it still pulls, how fast it still goes, and how much it pulls to one side. */
export function fit(w: Wear | undefined, top: number) {
  if (!w) return { pull: 1, top: Infinity, drift: 0 };
  const b = broken(w), limps = w.fuel <= 0 || b >= DONE;
  return { pull: 1 - 0.4 * Math.max(0, (b - 0.15) / 0.85), top: limps ? LIMP : b > SMOKES ? top * (1 - 0.55 * ((b - SMOKES) / (1 - SMOKES))) : Infinity, drift: (w.d[2] - w.d[3]) * 0.12 };
}
/** Part of a tank for so many metres at so many m/s: 7 km in town, much less when racing. */
export const burns = (metres: number, v: number) => (metres / 7000) * (0.8 + (Math.abs(v) / 18) ** 2);

/** Where one gets petrol and a mechanic. In metres on the map. */
export const STATIONS = [['Лукоил', CANOPIES.lukoil.pumps], ['Макпетрол', CANOPIES.makpetrol.pumps], ['Макпетрол', CANOPIES['mak-karev'].pumps]].flatMap(([name, pumps]) => (pumps as [number, number][]).map(([x, y]) => ({ name: name as string, x: x + OX, y: y + OY })));
export const AT = 7;
export const stationAt = (x: number, y: number) => STATIONS.find((s) => Math.hypot(s.x - x, s.y - y) < AT);
/** Denars: a full tank, and a car that is all broken. */
export const FULL_TANK = 60, NEW_CAR = 160;
export const fuelCosts = (w: Wear) => Math.ceil((1 - w.fuel) * FULL_TANK), fixCosts = (w: Wear) => Math.ceil(Math.min(1, w.d.reduce((s, v) => s + v, 0) / 2.4) * NEW_CAR);
