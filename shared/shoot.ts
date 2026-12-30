/** Photographer: places, smiles, portraits and orders. How good a picture is comes from where one stands, where the camera points and when; the picture itself never leaves the browser. server/shoot.ts applies this. */
import type { Grade } from './careers.js';
import { lookOfNo, type Resident } from './calendar.js';
import { OX, OY } from './size.js';

type Pt = [number, number];
/** From this level on; the names of what opens when are in careers.ts and levels.ts. */
export const FROM = 8, ORDERS = 17, SMILES = 2, FACES = 3, SCENES = 4;
export const KINDS = ['place', 'smile', 'face', 'order'] as const;
export type Kind = (typeof KINDS)[number];
/** Worth in minutes. */
export const WORTHS: Record<Kind, number> = { place: 0.8, smile: 0.6, face: 1, order: 1 };
/** Radians from the middle: great, good; `wide` is still in the picture. */
export const AIM = { great: 0.12, good: 0.3, wide: 0.55 };
/** Somebody this close to the line, nearer than what one wants to have, is in the way. */
const SLIM = 0.4;
/** The right second, in ms to either side: great, good, poor. */
export const SECOND = [400, 1000, 2000] as const;
/** How long they get ready before they smile, and how long until the next one. */
export const READY = [2600, 5200] as const, AGAIN = 2600;
/** A question for a portrait waits so long, a yes is good for so long, and the same person again after. */
export const ASKS = 15_000, YES = 60_000, REST = 600_000, NEAR = 15;
/** How close and how far for people. */
export const PEOPLE = { near: 1.3, far: 9 };

/** `at`: the middle of it, `stand`: a good spot, both in metres from Prolet. `size`: how much of it is in front of the middle. */
export interface Place { name: string; at: Pt; stand: Pt; near: number; far: number; size: number }
/** Kept by index. */
export const PLACES: Place[] = [
  { name: 'Фонтаната на плоштадот', at: [1.5, -77.5], stand: [1.5, -66.5], near: 5, far: 24, size: 1 },
  { name: 'Споменикот на Никола Карев', at: [17, -34], stand: [17, -26], near: 5, far: 20, size: 3 },
  { name: 'Фонтаната на оризот', at: [-163.5, -245.5], stand: [-163.5, -234], near: 8, far: 26, size: 7 },
  { name: 'Детското игралиште', at: [-7, -27], stand: [-7, -19], near: 5, far: 20, size: 3 },
  { name: 'Мостот кај Стоковната', at: [-96, -295], stand: [-88.3, -288.6], near: 6, far: 24, size: 5 },
  { name: 'Спортските терени', at: [-122, 111], stand: [-122, 99], near: 6, far: 26, size: 5 },
  { name: 'Ривер', at: [-14.5, -38.5], stand: [-5.1, -35.1], near: 6, far: 20, size: 3 },
  { name: 'Пролет', at: [12, 2], stand: [12, -18], near: 10, far: 28, size: 9 },
];
/** People of the town who like to be photographed; `wish`: what should be behind them, a place. They stand there all day. */
const SPOTS: { at: Pt; dir: 0 | 1 | 2 | 3; wish: number }[] = [
  { at: [9.5, -74], dir: 2, wish: 0 }, { at: [20.5, -28.5], dir: 0, wish: 1 }, { at: [-159.8, -235.6], dir: 0, wish: 2 }, { at: [-11.5, -21.5], dir: 0, wish: 3 }, { at: [-92.3, -290.2], dir: 0, wish: 4 }, { at: [-118.5, 102.5], dir: 3, wish: 5 }, { at: [-8.5, -32.8], dir: 2, wish: 6 }, { at: [15.5, -10.5], dir: 3, wish: 7 },
];
const CALLED = ['Лидија', 'Гоце', 'Весна', 'Ристо', 'Благица', 'Славе', 'Дафина', 'Миле'];
export const MODELS: (Resident & { wish: number })[] = SPOTS.map((s, i) => ({ id: `model${i}`, name: CALLED[i], look: lookOfNo(i + 1, 3), x: s.at[0] + OX, y: s.at[1] + OY, dir: s.dir, wish: s.wish }));

/** How far something is from where the camera points, in radians. */
export function offOf(from: { x: number; y: number }, dx: number, dy: number, to: { x: number; y: number }) {
  const a = Math.atan2(dy, dx) - Math.atan2(to.y - from.y, to.x - from.x); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
}
/** To the right (more than 0) or to the left, for the arrow in the camera. */
export function turnOf(from: { x: number; y: number }, dx: number, dy: number, to: { x: number; y: number }) { const a = Math.atan2(to.y - from.y, to.x - from.x) - Math.atan2(dy, dx); return Math.atan2(Math.sin(a), Math.cos(a)); }
/** Somebody in front of it, close to the middle of the line. */
export function hidden(from: { x: number; y: number }, to: { x: number; y: number }, people: Iterable<{ x: number; y: number }>, near = 1) {
  const lx = to.x - from.x, ly = to.y - from.y, l = Math.hypot(lx, ly) || 1;
  for (const p of people) { const px = p.x - from.x, py = p.y - from.y, on = (px * lx + py * ly) / l; if (on > 0.3 && on < l - near && Math.abs(px * ly - py * lx) / l < SLIM) return true; }
  return false;
}
/** By the frame alone; null when it is not in the picture. */
export const framed = (off: number): Grade | null => (off <= AIM.great ? 0 : off <= AIM.good ? 1 : off <= AIM.wide ? 2 : null);
/** By the second; null when nobody smiled yet, or long ago. */
export const timed = (ms: number): Grade | null => { const d = Math.abs(ms); return d <= SECOND[0] ? 0 : d <= SECOND[1] ? 1 : d <= SECOND[2] ? 2 : null; };
/** One grade lower, but a picture is a picture. */
export const lower = (g: Grade): Grade => Math.min(2, g + 1) as Grade;

/* ---------- what goes over the wire ---------- */
/** What I shall photograph. `x`, `y`: the middle of it, in world metres; `smile`: they smile in so many ms; `behind`: this has to be in the picture, too; `who`: a real person */
export interface Shot { kind: Kind | 'group'; name: string; x: number; y: number; near: number; far: number; smile?: number; behind?: { name: string; x: number; y: number }; who?: string; left?: number }
/** give me something to photograph; a picture, which way, and how many ms after the smile I pressed; ask somebody, by id; my answer */
export type ShootAsk = { t: 'shoot'; do: 'start'; k: Kind | 'group' } | { t: 'shoot'; do: 'take'; dx: number; dy: number; s?: number } | { t: 'shoot'; do: 'ask'; id: string } | { t: 'shoot'; do: 'yes' | 'no' };
/** `ask`: this one wants to photograph me */
export type ShootTold = { t: 'shoot'; shot: Shot | null; done?: true } | { t: 'shoot'; ask: { id: string; name: string } };
