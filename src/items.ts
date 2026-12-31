/** Small pictures of everything in the bag, 16 by 16, and the bigger ones held in a hand on the map. */
import { CAMERA, ROD, SPARKLER, WOOD, GUITAR, IDS, ITEMS, UMBRELLA, type Item, type ItemId } from '../shared/bag.js';
import { outlined, sprite, type Canvas, type Rect } from './canvas.js';

const made = new Map<string, Canvas>();
const once = (k: string, make: () => Canvas) => { let c = made.get(k); if (!c) made.set(k, (c = make())); return c; };
const ball = (r: Rect, x: number, y: number, w: number, h: number, c: string) => { r(x + 1, y, w - 2, h, c); r(x, y + 1, w, h - 2, c); };
const guitar = (r: Rect) => { ball(r, 1, 8, 7, 6, '#c47a35'); ball(r, 4, 6, 5, 5, '#c47a35'); r(4, 9, 2, 2, '#3a2010'); for (let i = 0; i < 6; i++) r(7 + i, 7 - i, 2, 2, '#5a3620'); r(12, 0, 2, 3, '#2c1b12'); r(2, 9, 1, 3, '#e6a45c'); };
const umbrella = (r: Rect) => { r(5, 0, 4, 1, '#d8434e'); r(3, 1, 8, 2, '#d8434e'); r(1, 3, 12, 2, '#d8434e'); r(0, 5, 14, 2, '#b4303c'); r(5, 1, 3, 6, '#f0757c'); r(7, 7, 1, 6, '#c9ccd8'); r(5, 12, 1, 2, '#7a4a2a'); r(5, 13, 3, 1, '#7a4a2a'); };
const mug = (r: Rect, c: string, inside: string) => { r(2, 4, 8, 9, c); r(10, 6, 2, 1, c); r(11, 7, 1, 3, c); r(10, 10, 2, 1, c); r(3, 4, 6, 2, inside); r(3, 7, 1, 5, '#ffffff55'); r(4, 0, 1, 2, '#ffffffaa'); r(6, 1, 1, 2, '#ffffffaa'); };
/** An open box: what is in it, and what lies on top. */
const lunch = (r: Rect, c: string, top: string) => { r(1, 1, 12, 5, '#f1f1ec'); r(2, 2, 10, 3, '#dcdcd4'); r(0, 6, 14, 3, c); for (const x of [2, 6, 10]) r(x, 6 + (x % 4 ? 1 : 0), 2, 1, top); r(0, 8, 14, 1, '#ffffff'); r(1, 9, 12, 4, '#e4e4dc'); };
const DRAW: Record<ItemId, (r: Rect) => void> = {
  laptop: (r) => { r(2, 2, 10, 7, '#a9adb3'); r(3, 3, 8, 5, '#16202e'); r(4, 4, 4, 1, '#7fd1ff'); r(4, 6, 6, 1, '#c3e88d'); r(0, 9, 14, 2, '#c9ccd8'); },
  bank: (r) => { r(3, 0, 6, 1, '#c9ccd8'); r(2, 1, 8, 12, '#3a4152'); r(6, 3, 2, 3, '#ffe57a'); r(4, 6, 4, 1, '#ffe57a'); r(4, 7, 2, 3, '#ffe57a'); },
  jacket: (r) => { r(3, 1, 8, 12, '#3d5a86'); r(0, 2, 3, 8, '#33507a'); r(11, 2, 3, 8, '#33507a'); r(5, 0, 4, 2, '#22375a'); r(7, 2, 1, 11, '#d9c27a'); r(4, 9, 2, 1, '#22375a'); r(9, 9, 2, 1, '#22375a'); },
  umbrella, guitar,
  camera: (r) => { r(4, 1, 5, 2, '#5b6580'); r(0, 3, 14, 9, '#3a4152'); r(0, 5, 14, 1, '#c9ccd8'); ball(r, 4, 4, 6, 7, '#11131a'); r(6, 6, 2, 2, '#7fd1ff'); r(11, 3, 2, 1, '#ff5f52'); },
  santa: (r) => { r(5, 1, 6, 2, '#c8202c'); r(3, 3, 8, 3, '#d8303c'); r(2, 6, 10, 3, '#c8202c'); r(0, 9, 14, 3, '#fbf6ea'); ball(r, 10, 1, 4, 4, '#fbf6ea'); },
  shades: (r) => { r(0, 4, 14, 1, '#5b6580'); r(1, 5, 5, 4, '#1a1c28'); r(8, 5, 5, 4, '#1a1c28'); r(2, 6, 2, 1, '#8fa8e8'); r(9, 6, 2, 1, '#8fa8e8'); },
  treat: (r) => { r(3, 5, 8, 4, '#e8cfa0'); ball(r, 0, 3, 4, 4, '#e8cfa0'); ball(r, 0, 7, 4, 4, '#e8cfa0'); ball(r, 10, 3, 4, 4, '#e8cfa0'); ball(r, 10, 7, 4, 4, '#e8cfa0'); r(4, 8, 6, 1, '#c4a672'); },
  rocket: (r) => { r(6, 0, 2, 1, '#ffe57a'); r(5, 1, 4, 2, '#ffe57a'); r(4, 3, 6, 6, '#d8303c'); r(4, 5, 6, 1, '#fbf6ea'); r(4, 7, 6, 1, '#fbf6ea'); r(9, 9, 1, 5, '#b08a5a'); r(6, 9, 1, 2, '#ff9a3a'); },
  wine: (r) => mug(r, '#d8303c', '#5a1020'), cocoa: (r) => mug(r, '#4a78c0', '#6b3a1c'),
  donut: (r) => { ball(r, 1, 3, 12, 9, '#d99a4c'); ball(r, 1, 3, 12, 6, '#f08ab0'); r(5, 6, 4, 3, '#1c1420'); r(3, 4, 1, 1, '#fff'); r(8, 4, 1, 1, '#ffe57a'); r(11, 6, 1, 1, '#7fd1ff'); r(3, 7, 1, 1, '#6ff08a'); },
  ginger: (r) => { ball(r, 4, 0, 6, 5, '#b06a30'); r(1, 5, 12, 3, '#b06a30'); r(4, 7, 6, 4, '#b06a30'); r(3, 10, 3, 4, '#b06a30'); r(8, 10, 3, 4, '#b06a30'); r(5, 2, 1, 1, '#fff'); r(8, 2, 1, 1, '#fff'); r(6, 3, 2, 1, '#fff'); r(6, 6, 2, 1, '#ff5f52'); r(6, 8, 2, 1, '#6ff08a'); },
  chestnuts: (r) => { r(2, 5, 10, 2, '#e9e4d8'); r(3, 7, 8, 3, '#e9e4d8'); r(4, 10, 6, 3, '#cfc7b4'); ball(r, 2, 2, 4, 4, '#6b3a1c'); ball(r, 5, 1, 4, 4, '#7d4522'); ball(r, 8, 2, 4, 4, '#6b3a1c'); r(6, 2, 1, 1, '#d9a066'); },
  floss: (r) => { ball(r, 2, 0, 10, 8, '#f9a8d0'); ball(r, 4, 1, 5, 4, '#ffd0e8'); r(6, 8, 2, 6, '#f1ead8'); },
  stew: (r) => lunch(r, '#a8441e', '#d8743a'), rice: (r) => lunch(r, '#f0e2b0', '#c98a3a'), grill: (r) => lunch(r, '#7a4326', '#5f9a3a'),
  gift: (r) => { r(1, 5, 12, 9, '#3f8f4a'); r(0, 4, 14, 3, '#4eae5b'); r(6, 4, 2, 10, '#ffe57a'); r(3, 1, 3, 3, '#ffe57a'); r(8, 1, 3, 3, '#ffe57a'); },
};
export const itemIcon = (id: ItemId) => once(id, () => outlined(sprite(14, 14, DRAW[id])));
const BY_HAND = new Map<number, ItemId>(IDS.flatMap((id) => { const h = (ITEMS[id] as Item).hand; return h ? [[h, id] as [number, ItemId]] : []; }));
/** What is in the hand on the map: picture, size in map pixels, and where it is held inside the picture. */
export function heldThing(hand: number): { im: Canvas; w: number; h: number; x: number; y: number } | null {
  if (hand === CAMERA) return { im: itemIcon('camera'), w: 13, h: 13, x: 5, y: 9 };
  if (hand === ROD) return { im: rodIcon(), w: 34, h: 34, x: 4, y: 31 };
  if (hand === WOOD) return { im: woodIcon(), w: 22, h: 14, x: 11, y: 7 };
  if (hand === SPARKLER) return { im: sparklerIcon(), w: 13, h: 13, x: 3, y: 12 };
  const id = BY_HAND.get(hand); if (!id) return null;
  const im = itemIcon(id);
  if (hand === UMBRELLA) return { im, w: 44, h: 44, x: 21, y: 38 };
  if (hand === GUITAR) return { im, w: 30, h: 30, x: 14, y: 20 };
  return { im, w: 13, h: 13, x: 6, y: 10 };
}
export const woodIcon = () => once('wood', () => outlined(sprite(22, 14, (r) => { for (const [x, y, c] of [[2, 1, '#8a5f38'], [0, 5, '#a4743f'], [3, 9, '#7a5230']] as const) { r(x, y, 18, 4, c); r(x, y, 18, 1, '#c1925a'); r(x, y, 2, 4, '#e0bb85'); } })));
export const sparklerIcon = () => once('sparkler', () => sprite(14, 14, (r) => { for (let i = 0; i < 9; i++) r(2 + (i >> 1), 12 - i, 1, 1, '#8d9197'); r(6, 3, 3, 3, '#fff6c8'); r(7, 0, 1, 9, '#ffcf3a'); r(3, 4, 9, 1, '#ffcf3a'); for (const [x, y] of [[4, 1], [10, 1], [4, 7], [10, 7], [12, 3], [2, 2]]) r(x, y, 1, 1, '#ffe57a'); }));
const rodIcon = () => once('rod', () => sprite(34, 34, (r) => { for (let i = 0; i < 26; i++) r(3 + i, 31 - i, i < 6 ? 3 : 2, 1, i < 6 ? '#5a3a20' : '#8a6a3a'); r(7, 27, 3, 3, '#2b2d33'); for (let i = 0; i < 24; i++) r(29 + (i > 12 ? 1 : 0), 6 + i, 1, 1, '#dfe6ee'); r(29, 29, 3, 2, '#e0402f'); r(29, 31, 3, 2, '#ffffff'); }));
export const bagIcon = () => once('bag', () => outlined(sprite(14, 14, (r) => { r(5, 0, 4, 1, '#8a5a34'); r(4, 1, 1, 2, '#8a5a34'); r(9, 1, 1, 2, '#8a5a34'); ball(r, 1, 2, 12, 12, '#b0713c'); r(1, 6, 12, 1, '#7a4a2a'); r(4, 8, 6, 4, '#c98a50'); r(6, 5, 2, 4, '#ffe57a'); })));
/** An open hand, palm forward. */
export const handIcon = () => once('hand', () => outlined(sprite(12, 13, (r) => { const c = '#ffd9a8'; r(2, 2, 2, 6, c); r(4, 0, 2, 8, c); r(6, 0, 2, 8, c); r(8, 1, 2, 7, c); r(2, 6, 8, 6, c); r(0, 6, 2, 3, c); r(1, 8, 2, 2, c); r(3, 8, 6, 1, '#e0a878'); r(4, 12, 5, 1, c); })));
