/** Now and then a short shower. Everybody works it out from the clock, so it rains for all at the same time and nobody has to be told. */
export interface Weather { /** 0 dry air to 1: how hard it rains */ rain: number; /** 0 to 1: how wet the streets are */ wet: number }
const MIN = 60_000;
/** One chance for a shower in every SLOT; it falls for RAIN, and the streets dry for DRY. */
export const SLOT = 60 * MIN, RAIN = 4 * MIN, DRY = 9 * MIN, SOAK = 1.2 * MIN;
const dice = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** When the shower of this slot begins, or null when it stays dry. It always dries within its slot. */
export function shower(slot: number): number | null { return dice(slot % 10_007) < 0.5 ? slot * SLOT + dice((slot % 10_007) + 0.37) * (SLOT - RAIN - DRY) : null; }
export function weather(now: number): Weather {
  const from = shower(Math.floor(now / SLOT)); if (from === null) return { rain: 0, wet: 0 };
  const t = now - from; if (t <= 0 || t >= RAIN + DRY) return { rain: 0, wet: 0 };
  return { rain: clamp(Math.min(t, RAIN - t) / (0.5 * MIN)), wet: t < RAIN ? clamp(t / SOAK) : clamp(1 - (t - RAIN) / DRY) };
}
