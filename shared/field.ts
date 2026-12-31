/** The rice field at the southern end of ул. Никола Карев: where it is, what it looks like through the season, and the four small pieces of work. Pure rules; server/field.ts applies them. */
import type { Grade } from './careers.js';
import { OX, OY } from './size.js';

/** Metres from Prolet. An invented field: the real ones lie further south. */
export const PADDY = { x0: -27.5, y0: 245, x1: -8.5, y1: 256.5 };
/** The purchase shed beside it: the middle, its front looks north to the field. Half the width and half the depth. */
export const SHED = { x: -19.5, y: 261.3, a: Math.PI, w: 1.9, d: 1.2, near: 1.7 };
/** Where one stands in front of the shed, in world metres. */
export const SHED_AT = { x: SHED.x + OX, y: SHED.y - SHED.d - 0.75 + OY };
export const atShed = (p: { x: number; y: number }, more = 0) => Math.hypot(p.x - SHED_AT.x, p.y - SHED_AT.y) < SHED.near + more;
/** How far from the field, 0 inside. World metres. */
export const fromField = (x: number, y: number) => Math.hypot(Math.max(PADDY.x0 + OX - x, 0, x - PADDY.x1 - OX), Math.max(PADDY.y0 + OY - y, 0, y - PADDY.y1 - OY));
/** For footprints.ts and for cars, like firmBlocks and firmPosts. */
export const shedBlocks = (): [number, number, number, number, number][] => [[SHED.x + OX, SHED.y + OY, SHED.a, SHED.w, SHED.d]];
export const shedPosts = () => Array.from({ length: 12 }, (_, i): [number, number] => [Math.floor(SHED.x + OX - 1.7 + (i % 4) * 1.13), Math.floor(SHED.y + OY - 1 + Math.floor(i / 4))]);

/* ---------- the season ---------- */
/** One stage after the other, for everybody together; the field shows how far it is. */
export const STAGES = ['plant', 'water', 'weed', 'reap'] as const;
export type StageId = (typeof STAGES)[number];
export const STAGE_NAMES = ['Садење', 'Наводнување', 'Плевење', 'Жетва'], STAGE_SAYS = ['Полето чека расад', 'Оризот е жеден', 'Каков ориз, таков плевел', 'Класјето е златно, време е за жетва'];
/** Good pieces that finish a stage: the field has as many strips. */
export const STRIPS = 8;
/** Residents work, too: one strip in so many ms. */
export const SLOW = 20 * 60_000;
/** How many steps a piece has at this rank, and what it is worth in minutes. */
export const stepsAt = (rank: number) => Math.min(3, Math.max(1, rank));
export const WORTH = [0, 0.45, 0.75, 1];

/* ---------- planting: a hand moves over the row, press above an empty hole ---------- */
export const HOLES = 5, SWEEP = 3.4, CLOSE = [0.03, 0.055, 0.09] as const;
/** 0 to 1 and back again. */
export const handAt = (s: number) => { const t = ((s / SWEEP) % 1 + 1) % 1; return t < 0.5 ? t * 2 : 2 - t * 2; };
/** The empty hole closest to the hand, and how well that is hit. */
export function planted(s: number, holes: number[], done: number[]): { i: number; g: Grade } {
  const x = handAt(s); let i = -1, d = 9; holes.forEach((h, k) => { const e = Math.abs(h - x); if (!done.includes(k) && e < d) { d = e; i = k; } }); d -= 1e-9; return { i, g: d <= CLOSE[0] ? 0 : d <= CLOSE[1] ? 1 : d <= CLOSE[2] ? 2 : 3 };
}
/* ---------- water: hold the gate open, let go at the line ---------- */
export const FLOW = 0.26, WET = [0.05, 0.11, 0.2] as const;
/** From rank 4 on the eye is better. */
export const eased = (rank: number) => (rank >= 4 ? 1.35 : 1);
export const waterGrade = (level: number, line: number, ease = 1): Grade => { const d = (Math.abs(level - line) - 1e-9) / ease; return d <= WET[0] ? 0 : d <= WET[1] ? 1 : d <= WET[2] ? 2 : 3; };
/* ---------- weeds: pull what is not rice ---------- */
export const BED = { cols: 5, rows: 4 }, PLANTS = BED.cols * BED.rows, WEEDS = 6;
/* ---------- harvest: the sickle goes through all of it, only not through a frog ---------- */
export const CROP = { cols: 6, rows: 4 }, SHEAVES = CROP.cols * CROP.rows, FROGS = 2;
export const reapGrade = (left: number, frogs: number): Grade => Math.min(3, (left <= 0 ? 0 : left <= 3 ? 1 : left <= 8 ? 2 : 3) + frogs) as Grade;

export type FieldStep =
  | { k: 'plant'; holes: number[]; done: number[]; hits: Grade[]; /** ms since the hand began */ at: number }
  | { k: 'water'; line: number; ease: number; /** it flows, for so many ms */ at?: number }
  | { k: 'weed'; weeds: number[]; slips: number }
  | { k: 'reap'; left: number[]; frogs: number[]; slips: number };
export interface FieldTask { steps: StageId[]; i: number; now: FieldStep; grades: Grade[] }
/** What went wrong, for the slip of paper on the screen. */
export const WHY: Record<StageId, string> = { plant: 'расадот не е во ред', water: 'водата не е до цртата', weed: 'отиде и по некој ориз', reap: 'остана неожнеано' };
/** Everybody sees the field: which stage, how many strips are done, and harvests so far. */
export type FieldTold = { t: 'field'; s: number; n: number; r: number };
