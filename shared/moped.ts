/**
 * Mopeds: they stand in the same list as the cars and drive by the same rules, only smaller, lighter and slower. What makes one a moped is its colour.
 * Nothing from cars.ts in here, which needs all this.
 */
import { OX, OY } from './size.js';
import type { Engine } from './speeds.js';

/** Far above every number of a car model. The first is the work moped with the box, then one for each paint. */
const FIRST = 1000;
export const WORK_MOPED = FIRST;
/** Red, mint, cream, blue, black, yellow. */
export const MOPED_PAINTS = ['#b3231f', '#7fb9a2', '#e4d8bb', '#2a5a92', '#1d1f23', '#e0a51f'];
const WORK_PAINT = '#d9611e';
export const mopedColor = (paint: number) => FIRST + 1 + paint;
export const isMoped = (color: number | undefined): color is number => color !== undefined && color >= FIRST && color <= FIRST + MOPED_PAINTS.length;
/** One that somebody may own. */
export const isOwnMoped = (v: unknown): v is number => Number.isInteger(v) && isMoped(v as number) && v !== WORK_MOPED;
export const paintOf = (color: number) => MOPED_PAINTS[color - FIRST - 1] ?? WORK_PAINT;
/** Made up, like the works that built it. */
export const MOPED_NAME = 'мопед „Оризар“';

/** Metres, as it is drawn: see src/three/moped.ts. */
export const MOPED = { long: 1.8, wide: 0.7, base: 1.25, wheel: 0.225 };
export const MOPED_HALF = { l: MOPED.long / 2, w: MOPED.wide / 2 };
/** The rider and one behind; on the work moped the box sits there. */
export const mopedSeats = (color: number) => (color === WORK_MOPED ? 1 : 2);
/** Pulls away like a fast car and is done at 49 km/h, just below what the police cares about. */
export const MOPED_ENGINE: Engine = { class: 'slow', top: 13.6, pull: 9.5, name: 'мопед' };
/** Backwards one pushes it with the feet, m/s. */
export const MOPED_BACK = 1.4;
/** What the tyres hold in a bend, m/s²: less than a car, so nobody tips over. */
export const MOPED_BEND = 7.4;
/** Petrol, compared to a car. */
export const SIPS_LESS = 0.35;

/** Who hits something faster than this, m/s, falls off and sits on the ground for a moment (ms). */
export const FALL = { from: 7, down: 1400 };
export const falls = (v: number) => Math.abs(v) >= FALL.from;

/** To buy: denars, and from which level in town. */
export const MOPED_PRICE = 900, MOPED_LEVEL = 2;

/** Those for couriers: from which rank, how many, and where they stand in front of Prolet (0 is north). */
export const COURIER = { rank: 2, /** ms that one may stand alone while the work goes on */ left: 180_000, /** ms to stop when the work is over */ stop: 45_000 };
export const STANDS = [0, 1, 2, 3].map((i) => ({ x: OX - 3.1 + i * 1.05, y: OY - 6.7, a: 0.12 }));

/** How far it leans over in a bend, in radians, to the right: v in m/s, turn in radians a second. */
export const leanOf = (v: number, turn: number) => Math.max(-0.62, Math.min(0.62, Math.atan((v * turn) / 9.81)));
