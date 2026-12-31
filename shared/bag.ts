/** What everybody carries around. Clothes and things in the hand live on the Player, so others see them. */
import { inHub } from './greenhub.js';
import { inGym } from './gym.js';
import { inStation } from './station.js';
import { BAR } from './world.js';


/** Player.wear adds these up. */
export const JACKET = 1, SANTA = 2, SHADES = 4;
/** Player.hand: one of these, or 0 for nothing. */
export const UMBRELLA = 1, GUITAR = 2, WINE = 3, COCOA = 4, DONUT = 5, GINGER = 6, CHESTNUTS = 7, FLOSS = 8, GIFT = 9;
/** In the photographer's hand when there is nothing else; not sent, everybody knows. */
export const CAMERA = 10;
/** Whoever fishes holds one; only the server gives it, see fish.ts. */
export const ROD = 11;
/** Burns on the square around New Year; only the server gives it, see newyear.ts. */
export const SPARKLER = 12;
/** An armful for the fire; only the server gives it, see koleda.ts. */
export const WOOD = 13;
/** Boxes with a warm lunch from Blagica Kitchen. */
export const STEW = 14, RICE = 15, GRILL = 16;
/** From the green market, see market.ts. */
export const APPLE = 17, MANDARIN = 18, GRAPES = 19, TOMATO = 20, CHEESE = 21, HONEY = 22, GEVREK = 23, AJVAR = 24, FLOWERS = 25;
export const isFood = (hand: number) => (hand >= WINE && hand <= FLOSS) || (hand >= STEW && hand <= AJVAR);
/** Things done once, which everybody around sees. */
export const DEEDS = ['photo', 'treat', 'firework', 'eat', 'gift', /** a picture in three seconds */ 'timer'] as const;
export type Deed = (typeof DEEDS)[number];
/** How far a rocket may fly, in metres. */
export const FLIGHT = 28;

export const cleanWear = (v: unknown) => (Number.isInteger(v) ? (v as number) & (JACKET | SANTA | SHADES) : 0);
export const cleanHand = (v: unknown) => (Number.isInteger(v) && (((v as number) >= UMBRELLA && (v as number) <= GIFT) || v === FLOWERS || isFood(v as number)) ? (v as number) : 0);
export const indoors = (x: number, y: number) => x >= BAR.x0 && x <= BAR.x1 + 1 && y >= BAR.y0 && y <= BAR.y1 + 1 || inStation(x, y) || inGym(x, y) || inHub(x, y);

interface Hands { table: number | null; car?: number | null; leash?: boolean; laptop?: boolean }
/** Why this cannot be in the hand now, or null when it can. */
export function handsFull(p: Hands, thing: number): string | null {
  if (!thing) return null;
  if (p.car != null) return 'Прво излези од колата';
  if (p.leash) return 'Во раката го држиш поводникот';
  if (thing === UMBRELLA && p.table !== null) return 'Не на маса';
  if (thing === GUITAR && p.laptop) return 'Прво тргни го лаптопот';
  return null;
}

/** Everything a bag can hold. `n`: these get used up. */
export interface Item { name: string; about: string; wear?: number; hand?: number; deed?: Deed; n?: true }
export const ITEMS = {
  laptop: { name: 'Лаптоп', about: 'Се отвора на масата пред тебе' },
  bank: { name: 'Пауербанк', about: 'Anker 90W, кога е тука Emil' },
  jacket: { name: 'Јакна', about: 'Облечи ја или соблечи ја', wear: JACKET },
  umbrella: { name: 'Чадор', about: 'Отвори го над глава', hand: UMBRELLA },
  guitar: { name: 'Гитара', about: 'Свири. Две гитари свират заедно', hand: GUITAR },
  camera: { name: 'Фотоапарат', about: 'Слика што можеш да ја зачуваш', deed: 'photo' },
  santa: { name: 'Капа на Дедо Мраз', about: 'Хо хо хо', wear: SANTA },
  shades: { name: 'Очила за сонце', about: 'И навечер', wear: SHADES },
  treat: { name: 'Посластица за куче', about: 'За една, Серџо сѐ простува', deed: 'treat', n: true },
  rocket: { name: 'Огномет', about: 'Само надвор. Го гледаат сите', deed: 'firework', n: true },
  wine: { name: 'Греано вино', about: 'Греено вино', hand: WINE, n: true },
  cocoa: { name: 'Топло чоколадо', about: 'Топло чоколадо', hand: COCOA, n: true },
  donut: { name: 'Крофна', about: 'Крофна', hand: DONUT, n: true },
  ginger: { name: 'Медењак', about: 'Медењак', hand: GINGER, n: true },
  chestnuts: { name: 'Печени костени', about: 'Печени костени', hand: CHESTNUTS, n: true },
  floss: { name: 'Шеќерна волна', about: 'Шеќерна волна', hand: FLOSS, n: true },
  stew: { name: 'Гулаш', about: 'Гулаш за носење', hand: STEW, n: true },
  rice: { name: 'Пилешко со ориз', about: 'Пилешко со ориз за носење', hand: RICE, n: true },
  grill: { name: 'Скара со салата', about: 'Скара за носење', hand: GRILL, n: true },
  apple: { name: 'Јаболко', about: 'Од Осоговските села', hand: APPLE, n: true },
  mandarin: { name: 'Мандарина', about: 'Слатка и без семки', hand: MANDARIN, n: true },
  grapes: { name: 'Грозје', about: 'Цел грозд', hand: GRAPES, n: true },
  tomato: { name: 'Домат', about: 'Домашен, мириса на градина', hand: TOMATO, n: true },
  cheese: { name: 'Сирење', about: 'Бело, парче за појадок', hand: CHEESE, n: true },
  honey: { name: 'Мед', about: 'Планински, со лажичка', hand: HONEY, n: true },
  gevrek: { name: 'Ѓеврек', about: 'Со сусам, уште топол', hand: GEVREK, n: true },
  ajvar: { name: 'Ајвар', about: 'Тегла домашен ајвар. Се јаде, се подарува и се продава', hand: AJVAR, n: true },
  flowers: { name: 'Цвеќе', about: 'Букет за некого', hand: FLOWERS, n: true },
  peppers: { name: 'Гајба пиперки', about: 'За ајвар: црвени, десет кила', n: true },
  aubergine: { name: 'Модар патлиџан', about: 'За ајвар', n: true },
  oil: { name: 'Масло', about: 'За ајвар', n: true },
  salt: { name: 'Сол', about: 'За ајвар', n: true },
  jars: { name: 'Празни тегли', about: 'За ајвар', n: true },
  gift: { name: 'Подарок', about: 'Кој знае што има внатре', hand: GIFT, n: true },
} satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
export const IDS = Object.keys(ITEMS) as ItemId[];
/** What the stalls of the Christmas market sell, in denars, the counter of Blagica Kitchen, and the green market; the index is the kind of stall. */
export const STALLS: { name: string; sells: [ItemId, number][] }[] = [
  { name: 'Греено вино', sells: [['wine', 80], ['cocoa', 70]] },
  { name: 'Слатки', sells: [['donut', 40], ['ginger', 50], ['treat', 30]] },
  { name: 'Подароци', sells: [['santa', 200], ['shades', 180], ['gift', 150], ['rocket', 60]] },
  { name: 'Костени', sells: [['chestnuts', 100], ['floss', 60]] },
  { name: 'Blagica Kitchen', sells: [['stew', 140], ['rice', 150], ['grill', 160]] },
  // The green market, see market.ts: from here on by its order
  { name: 'Зеленчук', sells: [['peppers', 180], ['aubergine', 40], ['tomato', 25]] },
  { name: 'Овошје', sells: [['apple', 20], ['mandarin', 20], ['grapes', 40]] },
  { name: 'Сирење и мед', sells: [['cheese', 90], ['honey', 120]] },
  { name: 'За зимница', sells: [['oil', 60], ['salt', 20], ['jars', 60]] },
  { name: 'Печива', sells: [['gevrek', 25], ['donut', 40]] },
  { name: 'Цвеќе', sells: [['flowers', 60]] },
  { name: 'Сè по малку', sells: [['shades', 180], ['gift', 150], ['rocket', 60], ['treat', 30]] },
  { name: 'Откуп на ајвар', sells: [['ajvar', 190]] },
];
