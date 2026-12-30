/** Speeding adds up. The meter goes from 0 to 100; seconds and metres. */
import { LAW } from './jobs.js';
/**
 * `cools`: how much it falls every second, also between two fast stretches; `seen`: enough for a player on patrol to notice.
 * The town's patrol car drives `top` at most, loses whoever is `lost` metres ahead, and writes down the plates after `gives` ms.
 */
export const STOP = { cools: 0.8, seen: 12, top: 22, lost: 75, gives: 60_000, fine: 50, fled: 120 };
/** How much it grows every second: about half a minute just above the limit, a quarter of one at full speed. */
export const heats = (v: number) => (v <= LAW.limit ? 0 : 3.2 + (v - LAW.limit) * 0.35);
