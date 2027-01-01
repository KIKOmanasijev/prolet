/** The front between REBOOT and RED HOT on ул. Тодосија Паунов: a low white house with Lollipop and a narrow one of bare brick with GSP. On the map the two are one outline. Seen on photographs (January 2027). */
import type { Look, Name } from './looks.js';
import type { Pt } from './world.js';

export const GSP_ROW = 'row-9';
/** From the corner at REBOOT along the pavement: where the white house ends, and how long both are. */
const NW: Pt = [55.8, -22.4], SW: Pt = [59, -8], SE: Pt = [71.2, -10.7], NE: Pt = [68, -25.1], LONG = Math.hypot(SW[0] - NW[0], SW[1] - NW[1]), SPLIT = 9.6;
const on = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], F = on(NW, SW, SPLIT / LONG), B = on(NE, SE, SPLIT / LONG);
/** What only these two have: frames of the shop windows in one colour. */
export type Front = Look & { glaze?: string };
const BOTH = { low: 3.4, plinth: '#6b6e71', frame: '#f4f4f1', front: [270], up: '.', side: '.', yard: 'w.w', clad: '#85888b', base: '#8b8e90', sill: 0.16, glaze: '#f1f1ee', roof: 'flat', chimneys: 0, ac: 0 } as const;
export const WHITE: Front = { ...BOTH, front: [270], floors: 2, tall: 3.3, wall: '#dcdcda', trim: '#b9bbbd', ground: '=SEE', bays: [[3.25, 2.35, 4]], shops: '=nnd', tiles: '#a9aaa8' };
export const BRICKS: Front = { ...BOTH, front: [270], floors: 3, tall: 3, wall: '#b58d72', trim: '#b3a895', ground: '=.E', bays: [[1.65, 3.5]], shops: '=aa', tiles: '#8f8a84' };
/** Outline and description of both houses. */
export const GSP_HOUSES: [Pt[], Front][] = [[[NW, F, B, NE], WHITE], [[F, SW, SE, B], BRICKS]];

/** A name over the shops, its middle s metres from the corner. */
const over = (s: number, n: Omit<Name, 'x' | 'y'>): Name => { const [x, y] = on(NW, SW, s / LONG); return { ...n, x, y }; };
export const GSP_NAMES: Name[] = [
  over(1.65, { text: 'Lollipop', w: 2.85, z: 2.78, h: 0.5, bg: '#f5f3ef', fg: '#d3262b,#e8862a,#d3262b,#d3262b,#2f6fd0,#2f9e52,#d3262b,#2f6fd0' }),
  over(4.45, { text: 'Lollipop', w: 2.1, z: 2.72, h: 0.62, bg: '#fbfbf9', fg: '#2f9e52,#e0352f,#2f6fd0,#f0a01e,#c2479a,#2f9e52,#e0352f,#2f6fd0' }),
  over(7.7, { text: 'ЦЕЦА креација', w: 3.1, z: 2.42, h: 0.5, bg: '#24282b', fg: '#eef0ea' }),
  over(12.35, { text: 'GSP PRO AUDIO', w: 1.55, z: 2.72, h: 0.62, bg: '#1b86cf', fg: '#ffffff' }),
  over(13.75, { text: 'ГСП', w: 1.05, z: 2.72, h: 0.62, bg: '#f4f5f6', fg: '#1d3f8f' }),
];
/** Whether a name of the old list hangs on this front. */
export const onGsp = (n: { x: number; y: number }) => { const t = ((n.x - NW[0]) * (SW[0] - NW[0]) + (n.y - NW[1]) * (SW[1] - NW[1])) / LONG, d = Math.abs((n.x - NW[0]) * (SW[1] - NW[1]) - (n.y - NW[1]) * (SW[0] - NW[0])) / LONG; return t > 0 && t < LONG && d < 1.2; };
/** Across the street, at the low stone wall of the park (see FENCES in walk.ts): two benches that somebody bolted on it, looking at the shops, and the round container of zinc. Metres along the wall from its northern end. */
export const WALL: [Pt, Pt] = [[37.9, -36.8], [42.8, -14.6]], WALL_BENCHES = [15.6, 19.4], ZINC: Pt = [44.5, -15.5];
