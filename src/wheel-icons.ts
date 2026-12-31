/** Small pictures for the wheel, in the style of the bag. */
import { outlined, sprite, type Canvas, type Rect } from './canvas.js';
const SKIN = '#ffd9a8', SHADE = '#e0a878', made = new Map<string, Canvas>();
const DRAW = {
  wave: (r: Rect) => { r(5, 1, 2, 6, SKIN); r(7, 0, 2, 7, SKIN); r(9, 1, 2, 6, SKIN); r(11, 3, 1, 5, SKIN); r(5, 6, 7, 6, SKIN); r(3, 6, 2, 3, SKIN); r(4, 8, 2, 2, SKIN); r(6, 9, 5, 1, SHADE); r(1, 1, 1, 3, '#ffe57a'); r(0, 5, 1, 2, '#ffe57a'); r(13, 0, 1, 2, '#ffe57a'); },
  shake: (r: Rect) => { r(0, 4, 4, 6, '#34609c'); r(10, 4, 4, 6, '#c4562f'); r(3, 5, 5, 4, SKIN); r(6, 5, 5, 4, '#d99b6c'); r(5, 8, 5, 2, SKIN); r(6, 4, 3, 1, SKIN); r(5, 9, 4, 1, SHADE); },
  heart: (r: Rect) => { r(1, 2, 5, 5, '#ff5f7a'); r(8, 2, 5, 5, '#ff5f7a'); r(0, 3, 14, 4, '#ff5f7a'); r(1, 7, 12, 2, '#ff5f7a'); r(3, 9, 8, 2, '#e0405e'); r(5, 11, 4, 1, '#e0405e'); r(6, 12, 2, 1, '#e0405e'); r(2, 4, 2, 2, '#ffc0cc'); },
  say: (r: Rect) => { r(0, 1, 14, 9, '#fdf8ea'); r(3, 10, 3, 2, '#fdf8ea'); r(3, 12, 1, 1, '#fdf8ea'); r(4, 3, 2, 2, '#ff5f7a'); r(8, 3, 2, 2, '#ff5f7a'); r(4, 5, 6, 1, '#ff5f7a'); r(5, 6, 4, 1, '#ff5f7a'); r(6, 7, 2, 1, '#ff5f7a'); },
  dance: (r: Rect) => { r(5, 1, 8, 2, '#ffe57a'); r(5, 1, 2, 9, '#ffe57a'); r(11, 1, 2, 7, '#ffe57a'); r(2, 8, 5, 4, '#ffe57a'); r(8, 6, 5, 4, '#ffe57a'); r(3, 9, 1, 1, '#fff'); r(9, 7, 1, 1, '#fff'); },
  oro: (r: Rect) => { for (const [x, c] of [[0, '#c4562f'], [5, '#fdf8ea'], [10, '#c4562f']] as const) { r(x + 1, 1, 3, 3, SKIN); r(x + 1, 4, 3, 5, c); r(x + 1, 9, 1, 4, '#4a2f22'); r(x + 3, 9, 1, 4, '#4a2f22'); } r(3, 5, 3, 1, SKIN); r(9, 5, 2, 1, SKIN); },
  tabla: (r: Rect) => { r(0, 1, 14, 12, '#4a2a17'); r(1, 2, 5, 10, '#c99a5e'); r(8, 2, 5, 10, '#c99a5e'); for (const x of [1, 4, 8, 11]) { r(x, 2, 1, 4, '#7b2f22'); r(x + 1, 8, 1, 4, '#f0dcae'); } r(2, 3, 2, 2, '#f4e9cf'); r(10, 9, 2, 2, '#5a2420'); r(9, 5, 3, 3, '#fffaf0'); r(10, 6, 1, 1, '#2a1a12'); },
  toast: (r: Rect) => { for (const [x, c] of [[1, '#ffcf3a'], [8, '#d8303c']] as const) { r(x, 4, 5, 7, '#dfeaf5'); r(x + 1, 6, 3, 4, c); r(x, 11, 5, 1, '#a9b6cc'); } r(6, 1, 1, 2, '#ffe57a'); r(4, 0, 1, 2, '#ffe57a'); r(9, 0, 1, 2, '#ffe57a'); },
  scissors: (r: Rect) => { r(3, 0, 2, 7, '#dfe4f0'); r(9, 0, 2, 7, '#dfe4f0'); r(5, 5, 4, 3, '#dfe4f0'); r(6, 6, 2, 1, '#5b6580'); r(1, 8, 5, 5, '#d8303c'); r(8, 8, 5, 5, '#d8303c'); r(3, 10, 1, 1, '#1c1420'); r(10, 10, 1, 1, '#1c1420'); },
  rock: (r: Rect) => { r(3, 2, 8, 10, '#9aa3b8'); r(1, 4, 12, 7, '#9aa3b8'); r(4, 3, 4, 3, '#c9d0de'); r(4, 10, 7, 1, '#6f7890'); },
  paper: (r: Rect) => { r(2, 0, 10, 13, '#fdf8ea'); for (let i = 0; i < 4; i++) r(4, 3 + i * 2, i === 3 ? 4 : 6, 1, '#8b9be0'); r(9, 0, 3, 3, '#d9ceb4'); },
  walk: (r: Rect) => { for (const [x, y] of [[2, 6], [8, 1]]) { r(x, y, 4, 4, '#ffe57a'); r(x + 1, y + 5, 3, 2, '#ffe57a'); } },
  chair: (r: Rect) => { r(1, 4, 12, 3, '#c47a35'); r(2, 7, 2, 6, '#8a5a34'); r(10, 7, 2, 6, '#8a5a34'); r(1, 4, 12, 1, '#e6a45c'); r(5, 0, 4, 4, '#fdf8ea'); r(9, 1, 1, 2, '#fdf8ea'); r(6, 0, 2, 1, '#6b3a1c'); },
  car: (r: Rect) => { r(3, 2, 8, 4, '#d8434e'); r(4, 3, 3, 3, '#bfe4ff'); r(8, 3, 2, 3, '#bfe4ff'); r(0, 6, 14, 4, '#d8434e'); r(0, 7, 1, 1, '#ffe57a'); r(2, 9, 3, 3, '#1c1420'); r(9, 9, 3, 3, '#1c1420'); r(3, 10, 1, 1, '#c9ccd8'); r(10, 10, 1, 1, '#c9ccd8'); },
  coin: (r: Rect) => { r(3, 0, 8, 13, '#e8b92e'); r(1, 2, 12, 9, '#e8b92e'); r(4, 2, 6, 9, '#ffe07a'); r(3, 4, 8, 5, '#ffe07a'); r(6, 3, 2, 7, '#b8860b'); r(5, 4, 4, 1, '#b8860b'); r(5, 8, 4, 1, '#b8860b'); },
  gift: (r: Rect) => { r(1, 5, 12, 8, '#3f8f4a'); r(0, 4, 14, 3, '#4eae5b'); r(6, 4, 2, 9, '#ffe57a'); r(3, 1, 3, 3, '#ffe57a'); r(8, 1, 3, 3, '#ffe57a'); },
  drink: (r: Rect) => { r(2, 4, 8, 7, '#fdf8ea'); r(10, 5, 2, 1, '#fdf8ea'); r(11, 6, 1, 2, '#fdf8ea'); r(10, 8, 2, 1, '#fdf8ea'); r(3, 4, 6, 2, '#6b3a1c'); r(0, 11, 12, 1, '#c9ccd8'); r(4, 0, 1, 3, '#dfe4f0'); r(7, 1, 1, 2, '#dfe4f0'); },
  people: (r: Rect) => { r(2, 1, 4, 4, SKIN); r(2, 0, 4, 2, '#4a2f22'); r(1, 5, 6, 6, '#34609c'); r(8, 2, 4, 4, '#d99b6c'); r(8, 1, 4, 2, '#1c1420'); r(7, 6, 6, 6, '#c4562f'); },
  dots: (r: Rect) => { for (const x of [1, 6, 11]) r(x, 5, 3, 3, '#fdf8ea'); },
  mute: (r: Rect) => { r(1, 4, 3, 5, '#fdf8ea'); r(4, 3, 2, 7, '#fdf8ea'); r(6, 1, 2, 11, '#fdf8ea'); r(10, 4, 1, 1, '#ff5f52'); r(13, 4, 1, 1, '#ff5f52'); r(11, 5, 2, 3, '#ff5f52'); r(10, 8, 1, 1, '#ff5f52'); r(13, 8, 1, 1, '#ff5f52'); },
  ring: (r: Rect) => { r(5, 0, 4, 2, '#bfe9ff'); r(4, 1, 6, 2, '#eafaff'); r(6, 3, 2, 1, '#bfe9ff'); r(4, 4, 6, 1, '#ffd45c'); r(2, 5, 3, 2, '#ffd45c'); r(9, 5, 3, 2, '#ffd45c'); r(1, 7, 2, 3, '#ffd45c'); r(11, 7, 2, 3, '#e8b92e'); r(2, 10, 3, 2, '#e8b92e'); r(9, 10, 3, 2, '#e8b92e'); r(4, 12, 6, 1, '#e8b92e'); },
  flag: (r: Rect) => { r(2, 0, 2, 13, '#fdf8ea'); r(4, 1, 8, 6, '#ff5f52'); r(10, 3, 2, 2, '#1c1420'); },
  stop: (r: Rect) => { r(3, 0, 7, 13, '#d8303c'); r(1, 2, 11, 9, '#d8303c'); r(0, 3, 13, 7, '#d8303c'); r(3, 5, 7, 3, '#fff'); },
  news: (r: Rect) => { r(0, 1, 14, 9, '#fdf8ea'); r(8, 10, 3, 2, '#fdf8ea'); r(6, 2, 2, 4, '#34448c'); r(6, 7, 2, 2, '#34448c'); },
};
export type WheelIcon = keyof typeof DRAW;
export const wheelIcon = (k: WheelIcon) => { let c = made.get(k); if (!c) made.set(k, (c = outlined(sprite(14, 14, DRAW[k])))); return c; };
