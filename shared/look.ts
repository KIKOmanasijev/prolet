/** A look is eight small numbers: skin, hair, hairColor, shirt, pants, beard, glasses, body. */
export type Look = [number, number, number, number, number, number, number, number];

export const SKIN = ['#f6c9a0', '#eab58a', '#d99a6c', '#b87749', '#8a5433', '#5f3822'];
export const HAIR_COLOR = ['#2b2230', '#5a3620', '#8f5a2b', '#d9a441', '#c4532d', '#8d8f99', '#e9e4d8', '#4a6fd0'];
export const SHIRT = ['#c0392b', '#2e6fbf', '#3f8f4a', '#d98e2b', '#7a4fb0', '#33364a', '#e4dfd2', '#1f9a9a', '#b8487c', '#6b4a2f'];
/** A jacket goes with the shirt underneath. */
export const JACKETS = ['#434a5e', '#74482f', '#4b6a44', '#355488'];
export const jacketOf = (l: Look) => JACKETS[l[3] % JACKETS.length];
export const PANTS = ['#2f4270', '#3a3a44', '#6a5238', '#4d5b3a', '#7a7f8c', '#7b2f36'];
/** Camouflage: nobody can choose it, see busstop.ts. */
export const CAMO = ['#6f7348', '#3f4a2c', '#a39468', '#2b2a20'];
export const HAIR_STYLES = ['Кратка', 'Долга', 'Бодликава', 'Без коса', 'Капа', 'Пунџа', 'Плетена капа', 'Кадрава'];
export const BODIES = ['Момче', 'Девојка', 'Девојка со здолниште', 'Девојка со фустан'];
/** The pig is not a body to choose, and cleanLook takes it away: only a name gives it, see lookFor in names.ts. */
export const SKIRT = 2, DRESS = 3, PIG = 4, /** the photographer, given by a name like the pig */ PRESS = 5;
export const isGirl = (l: Look) => l[7] > 0 && l[7] < PIG;
export const isPig = (l: Look) => l[7] === PIG;
/** The photographer: a black shirt with three letters on it, and a camera. */
export const isPress = (l: Look) => l[7] === PRESS;
export const PRESS_LOOK: Look = [0, 0, 0, 5, 1, 1, 0, PRESS], PRESS_WORD = 'vkr';
export const shirtOf = (l: Look) => (isPress(l) ? '#1a1a1e' : SHIRT[l[3]]);
export const PIG_SKIN = '#f0a3ac';
/** Under a skirt or a dress. */
export const TIGHTS = '#3b3644';

export const LOOK_SIZES: Look = [
  SKIN.length, HAIR_STYLES.length, HAIR_COLOR.length, SHIRT.length, PANTS.length, 2, 2, BODIES.length,
];

export function cleanLook(v: unknown): Look {
  const a = Array.isArray(v) ? v : [];
  const l = LOOK_SIZES.map((n, i) => (Number.isInteger(a[i]) && a[i] >= 0 && a[i] < n ? a[i] : 0)) as Look;
  // Looks from before there was a choice: long hair and a bun were women
  if (a.length === 7 && (l[1] === 1 || l[1] === 5)) l[7] = 1;
  if (l[7]) l[5] = 0;
  return l;
}

export const randomGirl = () => 1 + Math.floor(Math.random() * (PIG - 1));

export function randomLook(): Look {
  const l = LOOK_SIZES.map((n, i) => Math.floor(Math.random() ** (i === 5 || i === 6 ? 2 : 1) * n)) as Look;
  l[7] = Math.random() < 0.5 ? 0 : randomGirl(); // as many boys as girls
  if (isGirl(l) && l[1] === 3) l[1] = 1;
  return cleanLook(l);
}
