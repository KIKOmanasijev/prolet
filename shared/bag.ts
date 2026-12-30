/** What everybody carries around. Clothes and things in the hand live on the Player, so others see them. */
import { inStation } from './station.js';
import { BAR } from './world.js';


/** Player.wear adds these up. */
export const JACKET = 1, SANTA = 2, SHADES = 4;
/** Player.hand: one of these, or 0 for nothing. */
export const UMBRELLA = 1, GUITAR = 2, WINE = 3, COCOA = 4, DONUT = 5, GINGER = 6, CHESTNUTS = 7, FLOSS = 8, GIFT = 9;
/** In the photographer's hand when there is nothing else; not sent, everybody knows. */
export const CAMERA = 10;
export const isFood = (hand: number) => hand >= WINE && hand <= FLOSS;
/** Things done once, which everybody around sees. */
export const DEEDS = ['photo', 'treat', 'firework', 'eat', 'gift', /** a picture in three seconds */ 'timer'] as const;
export type Deed = (typeof DEEDS)[number];
/** How far a rocket may fly, in metres. */
export const FLIGHT = 28;

export const cleanWear = (v: unknown) => (Number.isInteger(v) ? (v as number) & (JACKET | SANTA | SHADES) : 0);
export const cleanHand = (v: unknown) => (Number.isInteger(v) && (v as number) >= UMBRELLA && (v as number) <= GIFT ? (v as number) : 0);
export const indoors = (x: number, y: number) => x >= BAR.x0 && x <= BAR.x1 + 1 && y >= BAR.y0 && y <= BAR.y1 + 1 || inStation(x, y);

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

/** Everything a bag can hold. `n`: these get used up. */
export interface Item { name: string; about: string; wear?: number; hand?: number; deed?: Deed; n?: true }
export const ITEMS = {
  laptop: { name: 'Laptop', about: 'Opens on the table in front of you' },
  bank: { name: 'Power bank', about: "Emil's Anker 90W, when it is around" },
  jacket: { name: 'Jacket', about: 'Put it on or take it off', wear: JACKET },
  umbrella: { name: 'Umbrella', about: 'Open it over your head', hand: UMBRELLA },
  guitar: { name: 'Guitar', about: 'Play. Two guitars play together', hand: GUITAR },
  camera: { name: 'Camera', about: 'Takes a picture you can keep', deed: 'photo' },
  santa: { name: 'Santa hat', about: 'Ho ho ho', wear: SANTA },
  shades: { name: 'Sunglasses', about: 'Also at night', wear: SHADES },
  treat: { name: 'Dog treat', about: 'Serdzho forgives everything for one', deed: 'treat', n: true },
  rocket: { name: 'Firework', about: 'Outside only. Everybody sees it', deed: 'firework', n: true },
  wine: { name: 'Mulled wine', about: 'Греено вино', hand: WINE, n: true },
  cocoa: { name: 'Hot chocolate', about: 'Топло чоколадо', hand: COCOA, n: true },
  donut: { name: 'Doughnut', about: 'Крофна', hand: DONUT, n: true },
  ginger: { name: 'Gingerbread', about: 'Медењак', hand: GINGER, n: true },
  chestnuts: { name: 'Roast chestnuts', about: 'Печени костени', hand: CHESTNUTS, n: true },
  floss: { name: 'Candyfloss', about: 'Шеќерна волна', hand: FLOSS, n: true },
  gift: { name: 'Gift', about: 'Who knows what is inside', hand: GIFT, n: true },
} satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
export const IDS = Object.keys(ITEMS) as ItemId[];
/** What the stalls of the Christmas market sell, in denars; the index is the kind of stall. */
export const STALLS: { name: string; sells: [ItemId, number][] }[] = [
  { name: 'Греено вино', sells: [['wine', 80], ['cocoa', 70]] },
  { name: 'Слатки', sells: [['donut', 40], ['ginger', 50], ['treat', 30]] },
  { name: 'Подароци', sells: [['santa', 200], ['shades', 180], ['gift', 150], ['rocket', 60]] },
  { name: 'Костени', sells: [['chestnuts', 100], ['floss', 60]] },
];
