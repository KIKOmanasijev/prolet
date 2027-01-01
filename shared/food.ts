/** What the kitchen of Prolet makes. Served only at its own tables. */
export const FOODS = ['Пиде', 'Пица', 'Пилешко со ориз'] as const;
/** Denars, by the index in FOODS. */
export const FOOD_PRICES = [90, 130, 150];
/** Health a meal gives back, and how long a plate stays on the table at most, in ms. */
export const MEAL_HEALS = 35, PLATE = 120_000;
/** How long one eats at each third of it, in ms. */
export const BITE = 13_000, THIRDS = 3;
/** On the waiter's tray, food has these numbers and drinks have their own: see drinks.ts. */
export const DISH = 100;
export const cleanFood = (v: unknown): number | null => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < FOODS.length ? (v as number) : null);
