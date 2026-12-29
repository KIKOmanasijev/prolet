/** Pictures rendered in Blender (see art/). Loaded once, before anything is drawn. */
import people from './art/people.json' with { type: 'json' };
import dog from './art/dog.json' with { type: 'json' };
import things from './art/things.json' with { type: 'json' };
import { sprite, type Canvas } from './canvas.js';
import type { Sheet } from './tint.js';

export type Pic = CanvasImageSource & { width: number; height: number };
export const CHUNK = { w: 1024, h: 960, cols: 8, rows: 10 }; // pieces of the ground, in pixels
type Anim = { at: number; frames: number; heads: number[] };
type Set_ = { cols: number; anims: Record<string, Anim>; hands: number[][][] };
export const PEOPLE = people as unknown as { cw: number; ch: number; ax: number; ay: number; guest: Set_; staff: Set_ };
export const DOG = dog as { cw: number; ch: number; ax: number; ay: number; cols: number; anims: Record<'idle' | 'walk' | 'trot' | 'sit' | 'bark' | 'sad' | 'slink', { at: number; frames: number }> };
/** x, y, width, height, then the point it stands on */
export const THINGS = things as unknown as Record<string, number[]>;

const LAYERS = { guest: ['body', 'hair0', 'hair1', 'hair2', 'hair4', 'hair5', 'hair6', 'hair7', 'beard', 'glasses'], staff: ['body', 'apron', 'hair0', 'hair1'] };
export const sheets = new Map<string, Sheet>();
export const pics = {} as { things: Pic; dog: Pic; roof: Pic; mini: Pic };
let fetchPic: (file: string) => Promise<Pic>;
const ground = new Map<string, Pic | null>();

export async function loadArt(load: (file: string) => Promise<Pic>) {
  fetchPic = load;
  const names = Object.entries(LAYERS).flatMap(([set, l]) => l.map((n) => `${set}-${n}`));
  await Promise.all([
    ...names.map(async (n) => {
      const im = await load(`${n}.png`);
      const cv = sprite(im.width, im.height, (_, c) => c.drawImage(im, 0, 0));
      const rgba = cv.getContext('2d')!.getImageData(0, 0, im.width, im.height).data, data = new Uint8Array(im.width * im.height);
      for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4];
      sheets.set(n, { width: im.width, height: im.height, data, step: 1 });
    }),
    load('things.png').then((p) => { pics.things = p; }), load('dog.png').then((p) => { pics.dog = p; }), load('roof.webp').then((p) => { pics.roof = p; }), load('mini.webp').then((p) => { pics.mini = p; }),
  ]);
}

/** A piece of the ground, or null while it is still on its way. */
export function chunk(i: number, j: number): Pic | null {
  if (i < 0 || j < 0 || i >= CHUNK.cols || j >= CHUNK.rows) return null;
  const file = `ground-${i}-${j}.webp`, have = ground.get(file);
  if (have === undefined) { ground.set(file, null); void groundPiece(file); }
  return have ?? null;
}
async function groundPiece(file: string, tries = 0) {
  try { ground.set(file, await fetchPic(file)); } catch { setTimeout(() => void groundPiece(file, tries + 1), Math.min(15_000, 1000 * 2 ** tries)); }
}
export const loadGround = () => Promise.all(Array.from({ length: CHUNK.cols * CHUNK.rows }, (_, n) => groundPiece(`ground-${n % CHUNK.cols}-${Math.floor(n / CHUNK.cols)}.webp`)));

export type { Canvas };
