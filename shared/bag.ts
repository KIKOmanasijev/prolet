/** What everybody carries around. Clothes and things in the hand live on the Player, so others see them. */
import { BAR } from './world.js';

/** Player.wear adds these up. */
export const JACKET = 1, SANTA = 2, SHADES = 4;
/** Player.hand: one of these, or 0 for nothing. */
export const UMBRELLA = 1, GUITAR = 2;
/** Things done once, which everybody around sees. */
export const DEEDS = ['photo', 'treat', 'firework'] as const;
export type Deed = (typeof DEEDS)[number];
/** How far a rocket may fly, in metres. */
export const FLIGHT = 28;

export const cleanWear = (v: unknown) => (Number.isInteger(v) ? (v as number) & (JACKET | SANTA | SHADES) : 0);
export const cleanHand = (v: unknown) => (v === UMBRELLA || v === GUITAR ? v : 0);
export const indoors = (x: number, y: number) => x >= BAR.x0 && x <= BAR.x1 + 1 && y >= BAR.y0 && y <= BAR.y1 + 1;

interface Hands { table: number | null; car?: number | null; leash?: boolean; laptop?: boolean }
/** Why this cannot be in the hand now, or null when it can. */
export function handsFull(p: Hands, thing: number): string | null {
  if (!thing) return null;
  if (p.car != null) return 'Get out of the car first';
  if (p.leash) return 'Your hand holds the leash';
  if (thing === UMBRELLA && p.table !== null) return 'Not at the table';
  if (thing === GUITAR && p.laptop) return 'Put the laptop away first';
  return null;
}
