/** Health. The server decides; browsers only show it. Speeds in m/s. */
/** What a newcomer has. More comes with every level up to the tenth, and a little with what one owns. */
export const FULL = 100, GROWS = 10;
export const fullOf = (level: number, coins: number) => FULL + (Math.min(level, GROWS) - 1) * 12 + Math.min(40, Math.floor(coins / 500) * 5);
/** Slower than this one simply steps out of a car, about 10 km/h. */
export const STEP_OUT = 2.9;
/** Jumping out of a car this fast, being in one that hits something, and being hit by one. Never deadly from full health. */
export const jumpHurts = (v: number) => (v <= STEP_OUT ? 0 : Math.min(60, Math.round((v - STEP_OUT) * 2.8)));
/** Every bump costs a little, a hard crash a lot. */
export const crashHurts = (v: number) => (v < 2.5 ? 0 : Math.min(60, Math.round(1 + (v - 2.5) ** 1.3)));
export const runOver = (v: number) => (v < 3 ? 0 : Math.min(45, Math.round(v * 3)));
/** What does good: something to eat, a drink. A chair helps every second; on foot it takes longer, and only after a quiet moment. */
export const FOOD = 20, DRINK = 10, QUIET = 10_000, SLOWLY = 3_000;
/** Whoever has nothing left wakes up at Prolet with this part of it, and the doctor costs so many denars, or whatever they have. */
export const AWAKE = 0.6, DOCTOR = 50;

/**
 * A fist fight. How close, how long between two blows, how soon the next one must follow to count as a row, and how long nobody can be hit after waking up (ms).
 * Whoever jumps at the right moment is missed. Every third blow in a row is a strong one.
 */
export const FIST = { reach: 1.9, pause: 550, row: 1500, dodge: 750, mercy: 15_000, xp: 10, again: 600_000 };
export const blow = (level: number, dice: number, strong: boolean) => Math.round((5 + Math.min(level, GROWS) + dice * 4) * (strong ? 1.8 : 1));
