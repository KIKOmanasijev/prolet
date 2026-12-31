/**
 * Making ајвар: buy what it takes on the green market, put the stove down wherever there is room, roast the peppers, peel them, and stir without a stop, or it burns.
 * Whoever stands by can help. One hand gets tired of stirring, so with two it goes faster, and more jars come out of it. Pure rules; server/ajvar.ts applies them.
 */
import { indoors, type ItemId } from './bag.js';
import { inMarket } from './market.js';
import { up } from './ponikva.js';
import { blocked, H, idx, T, W, type World } from './world.js';

/** What one pot takes, one of each. The stove and the pot come with it. */
export const KIT = ['peppers', 'aubergine', 'oil', 'salt', 'jars'] as const satisfies ItemId[];
export const missing = (has: (id: ItemId) => number) => KIT.filter((id) => has(id) < 1);

export const STAGES = ['Печење', 'Лупење', 'Мешање'] as const;
export const ROAST = 0, PEEL = 1, STIR = 2;
/** How much each stage takes: peppers roasted, peppers peeled, seconds of stirring. */
export const NEED = [34, 20, 70] as const;

/** Roasting: everybody has four places of their own on the stove. A pepper is ready after so many ms, and stays good for `GOOD`. */
export const PLACES = 4, RIPE = [3200, 5600] as const, GOOD = 2600, /** for the way through the net */ GRACE = 450;
/** Peeling: nobody is faster than one pepper in so many ms; it has so many strips of skin. */
export const PEELS = 1300, SKINS = 5;
/** Stirring: so many seconds until the arm is tired, and until it is rested again; from which part on it may go on after it was worn out. */
export const TIRES = 8, RESTS = 4.5, AGAIN = 0.4;
/** Nobody stirs: after so many seconds a jar is burnt; stirring makes it good again in so many. At most so many jars are lost. When nobody stirred for `COLD` seconds the fire goes down by itself. */
export const BURNS = 12, SOOTHES = 5, BURNT_MOST = 4, COLD = 20;
/** Wood on the fire: faster for so many seconds, and again after so many. */
export const WOOD = { lasts: 5, every: 5, faster: 1.3, worth: 1.2 };

/** How close one stands to work, how far away one has left, how many hands fit around it, and how far apart stoves stand. */
export const REACH = 2.6, LEAVES = 3.4, HANDS = 4, APART = 4, SIZE = 0.75, MOST = 16;
/** A stove where nobody works is cleared away after this long. */
export const IDLE = 15 * 60_000;

/* ---------- what it brings ---------- */
/** Jars for whoever brought everything; for each who helped; and what the owner gets more for each of them. */
export const JARS = { own: 8, helper: 3, more: 2 };
/** From this part of the work on somebody has helped; a little less brings one jar. */
export const HELPED = 0.1, TOUCHED = 0.04;
export const helped = (share: number) => (share >= HELPED ? JARS.helper : share >= TOUCHED ? 1 : 0);
/** `done`: how much of it was made, 1 when it is ready. */
export const ownJars = (helpers: number, burnt: number, done = 1) => Math.floor((JARS.own + JARS.more * Math.min(HANDS - 1, helpers) - burnt) * done + 1e-9);
/** What the stall pays for a jar, what a jar is worth in one's own shop (kilos of greens), and how many one can bring to both in a day. */
export const PRICE = 120, KILOS = 2.5, A_DAY = 24;
/** Experience for all of the work, and for how many pots a day. */
export const XP = 45, XP_POTS = 6;

/** Around everywhere, one of these at a time. */
export interface PotTold { i: number; x: number; y: number; /** whose, and their id while they are here */ n: string; w?: string; /** stage, how far it is, how burnt (0 to 1), jars lost */ s: number; p: number; b: number; l: number; /** who stirs now; wood on the fire */ by?: string; f?: 1; /** who is at it */ h: string[] }
/** What only I see: my peppers as [ms until ready], how tired my arm is and whether it has to rest. */
export interface MineTold { i: number; tray?: number[]; tired?: number; out?: boolean }
export type AjvarTold = { pots?: PotTold[]; pot?: PotTold; gone?: number; mine?: MineTold | null; /** one pepper came off the stove: was it good */ took?: [number, boolean]; /** it is ready: my jars, those of everybody, and who helped */ made?: { n: number; all: number; who: string[] }; /** jars I brought to the stall or my shop today */ day?: number };
export interface AjvarAsk { do: 'put' | 'join' | 'off' | 'take' | 'peel' | 'stir' | 'rest' | 'wood' | 'pack' | 'kit' | 'sell' | 'stock'; i?: number }

const around = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
/** May a stove stand here: outside, not on a road, and with room to walk around it. */
export function mayStand(w: World, x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 2 || y < 2 || x > W - 2 || y > H - 2 || up(x) || indoors(x, y) || inMarket(x, y, 1)) return false;
  for (const r of [0, SIZE, SIZE + 0.55]) for (const [a, b] of r ? around : [[0, 0]]) { const q = x + a * r, z = y + b * r, t = w.tiles[idx(Math.floor(q), Math.floor(z))]; if (blocked(w, q, z) || t === T.Road || t === T.Pitch || t === T.Water || t === T.Bridge || t === T.Floor || t === T.Building || t === T.Wall) return false; }
  return true;
}
/** Where it goes for somebody who stands here and looks that way (radians: 0 south, π/2 east), or null. */
export function spotFor(w: World, p: { x: number; y: number }, look: number, taken: { x: number; y: number }[]): { x: number; y: number } | null {
  if (taken.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < APART)) return null;
  for (const d of [1.7, 2.1]) for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) { const x = p.x + Math.sin(look + turn) * d, y = p.y + Math.cos(look + turn) * d; if (mayStand(w, x, y)) return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }; }
  return null;
}
