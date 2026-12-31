/** Whoever is hit turns purple, and slowly gets their own colours back. */
export const PURPLE = '#7a1fd0';
const FULL = 1500, FADE = 1000;
/** 0: as always, 1: purple all over. at: when they were hit last. */
export function bruise(at: number | undefined, now: number) {
  if (at === undefined) return 0; const t = now - at;
  return t < 0 || t >= FULL + FADE ? 0 : t <= FULL ? 1 : 1 - (t - FULL) / FADE;
}
