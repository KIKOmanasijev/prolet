/** A look is seven small numbers: skin, hair, hairColor, shirt, pants, beard, glasses. */
export type Look = [number, number, number, number, number, number, number];

export const SKIN = ['#f6c9a0', '#eab58a', '#d99a6c', '#b87749', '#8a5433', '#5f3822'];
export const HAIR_COLOR = ['#2b2230', '#5a3620', '#8f5a2b', '#d9a441', '#c4532d', '#8d8f99', '#e9e4d8', '#4a6fd0'];
export const SHIRT = ['#c0392b', '#2e6fbf', '#3f8f4a', '#d98e2b', '#7a4fb0', '#33364a', '#e4dfd2', '#1f9a9a', '#b8487c', '#6b4a2f'];
/** A jacket goes with the shirt underneath. */
export const JACKETS = ['#2a2d36', '#4a2f22', '#2f3d2c', '#2b3a57'];
export const jacketOf = (l: Look) => JACKETS[l[3] % JACKETS.length];
export const PANTS = ['#2f4270', '#3a3a44', '#6a5238', '#4d5b3a', '#7a7f8c', '#7b2f36'];
export const HAIR_STYLES = ['Short', 'Long', 'Spiky', 'Bald', 'Cap', 'Bun', 'Beanie', 'Curly'];

export const LOOK_SIZES: Look = [
  SKIN.length, HAIR_STYLES.length, HAIR_COLOR.length, SHIRT.length, PANTS.length, 2, 2,
];

export function cleanLook(v: unknown): Look {
  const a = Array.isArray(v) ? v : [];
  return LOOK_SIZES.map((n, i) => (Number.isInteger(a[i]) && a[i] >= 0 && a[i] < n ? a[i] : 0)) as Look;
}

export const randomLook = (): Look => LOOK_SIZES.map((n, i) => Math.floor(Math.random() ** (i > 4 ? 2 : 1) * n)) as Look;
