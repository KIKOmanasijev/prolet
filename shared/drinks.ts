export const DRINKS = ['Macchiato', 'Espresso', 'Turkish coffee', 'Cappuccino', 'Tea', 'Orange juice', 'Mineral water', 'Beer'] as const;
/** Player.drink: null = not asked yet, NOTHING = asked and declined, otherwise an index into DRINKS. */
export const NOTHING = -1;
/** Кафе станица sells the first five, the hot ones, to go. */
export const TO_GO = 5;
export const cleanDrink = (v: unknown): number | null =>
  (Number.isInteger(v) && (v as number) >= NOTHING && (v as number) < DRINKS.length ? (v as number) : null);
