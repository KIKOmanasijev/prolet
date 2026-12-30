/** Health, 0 to 100. The server decides; browsers only show it. Speeds in m/s. */
export const FULL = 100;
/** Slower than this one simply steps out of a car, about 10 km/h. */
export const STEP_OUT = 2.9;
/** Jumping out of a car this fast, being in one that hits something, and being hit by one. Never deadly from full health. */
export const jumpHurts = (v: number) => (v <= STEP_OUT ? 0 : Math.min(60, Math.round((v - STEP_OUT) * 2.8)));
export const crashHurts = (v: number) => (v < 7 ? 0 : Math.min(45, Math.round((v - 7) * 2.5)));
export const runOver = (v: number) => (v < 3 ? 0 : Math.min(45, Math.round(v * 3)));
/** What does good: something to eat, a drink. A chair helps every second; on foot it takes longer, and only after a quiet moment. */
export const FOOD = 20, DRINK = 10, QUIET = 10_000, SLOWLY = 3_000;
/** Whoever has nothing left wakes up at Prolet with this much, and the doctor costs so many denars, or whatever they have. */
export const AWAKE = 60, DOCTOR = 50;
