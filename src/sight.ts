/** Where the town is seen from: over your shoulder, from above, or through your own eyes. */
export type Sight = 'first' | '3d' | 'map';
const ORDER: Sight[] = ['first', '3d', 'map'];
/** What V and the eye button show next. */
export const nextSight = (now: Sight) => ORDER[(ORDER.indexOf(now) + 1) % ORDER.length];
