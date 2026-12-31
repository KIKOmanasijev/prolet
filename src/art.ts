/** Pictures rendered in Blender (see art/) and packed small (art/pack.ts). Each is fetched when something wants to draw it; until it is here, blanks and simple figures stand in. */
import people from './art/people.json' with { type: 'json' };
import pig from './art/pig.json' with { type: 'json' };
import dog from './art/dog.json' with { type: 'json' };
import things from './packed/things.json' with { type: 'json' };
import { sprite, type Canvas } from './canvas.js';
import type { Sheet } from './tint.js';
import { TOWN } from '../shared/size.js';

export type Pic = CanvasImageSource & { width: number; height: number };
export const CHUNK = { w: 1024, h: 960, cols: 17, rows: 17, /** the first row of them on the map */ from: TOWN.y / 30, /** and the first column */ left: TOWN.x / 32 }; // pieces of the ground, in pixels
type Anim = { at: number; frames: number; heads: number[] };
type Set_ = { cols: number; anims: Record<string, Anim>; hands: number[][][] };
export const PEOPLE = people as unknown as { cw: number; ch: number; ax: number; ay: number; guest: Set_; staff: Set_ };
export const DOG = dog as { cw: number; ch: number; ax: number; ay: number; cols: number; anims: Record<'idle' | 'walk' | 'trot' | 'sit' | 'bark' | 'sad' | 'slink', { at: number; frames: number }> };
/** Made by art/pig.ts. spots: crown, left eye, right eye and mouth in every picture, from the feet: x, y, and 1 when it can be seen */
export const PIGS = pig as { cw: number; ch: number; ax: number; ay: number; cols: number; anims: Record<'idle' | 'talk' | 'walk' | 'run' | 'sit' | 'sittalk' | 'sip' | 'lower', { at: number; frames: number }>; spots: number[][] };
/** x, y, width, height, the point it stands on, and which of SHEETS it is in */
export const THINGS = things as unknown as Record<string, number[]>;

const LAYERS = { guest: ['body', 'hair0', 'hair1', 'hair2', 'hair4', 'hair5', 'hair6', 'hair7', 'beard', 'glasses', 'pig'], staff: ['body', 'apron', 'hair0', 'hair1'] };
/** Small pictures for buttons and menus, the town, the cars. */
export const SHEETS = ['ui', 'things', 'autos'] as const;
export type PicName = (typeof SHEETS)[number] | 'dog' | 'roof' | 'map' | 'south' | 'north' | 'east' | 'west' | 'down' | 'south-ground';
let fetchPic: (file: string) => Promise<Pic>, trouble = () => {};
const got = new Map<string, Pic | Sheet>(), asked = new Set<string>(), ground = new Map<string, Pic | null>();
let missing = 0;
let again = new Set<() => void>();

/** Where pictures come from. `onTrouble` runs when one could not be fetched in several tries; it is tried again anyway. */
export function setArt(load: (file: string) => Promise<Pic>, onTrouble = () => {}) { fetchPic = load; trouble = onTrouble; }
/** How often something was not here yet: when it grows while drawing, the drawing has gaps. */
export const gaps = () => missing;
/** Paints now, and once more whenever a picture arrives, until nothing is missing in it. */
export function whenArt(paint: () => void) { const run = () => { const before = missing; paint(); if (missing !== before) again.add(run); }; run(); }

async function fetchOne(key: string, tries = 0): Promise<void> {
  try {
    let im = await fetchPic(`${key}.webp`);
    // One tall sheet with all cars from all sides. Browsers forget unpacked pictures, and would unpack all of it again in the middle of drawing whenever a new car comes along
    if (key === 'autos' && typeof createImageBitmap === 'function') im = await createImageBitmap(im as ImageBitmapSource).catch(() => im);
    if (modest && im.width * im.height > ROOM && MAPS_.includes(key)) im = smaller(im);
    got.set(key, /^(guest|staff)-/.test(key) ? numbers(im) : im);
  } catch { trouble(); await new Promise((ok) => setTimeout(ok, Math.min(15_000, 1000 * 2 ** tries))); return fetchOne(key, tries + 1); }
  const list = again; again = new Set(); for (const f of list) f();
}
/** Phones: the pictures of the big map take a hundred megabytes unpacked, and on a small screen nobody sees it. */
let modest = false; const ROOM = 1.6e6, MAPS_ = ['south', 'north', 'east', 'west', 'down'];
export const modestArt = (on: boolean) => { modest = on; };
function smaller(im: Pic): Pic { const k = Math.sqrt(ROOM / (im.width * im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const c = cv.getContext('2d'); if (!c) return im; c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, cv.width, cv.height); return cv; }
/** The view in 3D is there: what only the view from above draws can go, and is fetched again when somebody wants it. */
export function dropFlat() { ground.clear(); for (const k of [...got.keys()]) if (['things', 'autos', 'dog', 'roof'].includes(k) || /^(guest|staff)-/.test(k)) { got.delete(k); asked.delete(k); } }
function find<R>(key: string): R | null {
  const v = got.get(key); if (v) return v as R;
  missing++; if (!asked.has(key)) { asked.add(key); void fetchOne(key); }
  return null;
}
export const pic = (name: PicName) => find<Pic>(name);
export const sheet = (name: string) => find<Sheet>(name);
/** Runs once, when the next picture arrives. */
export const nextArt = (f: () => void) => { again.add(f); };
export const have = (name: PicName) => got.has(name);
/** Asks for pictures early, without drawing them. */
export const want = (...names: string[]) => { for (const n of names) if (!asked.has(n)) { asked.add(n); void fetchOne(n); } };
/** What the map view needs. */
export const wantMap = () => want('things', 'autos', 'dog', 'roof');

function numbers(im: Pic): Sheet {
  const cv = sprite(im.width, im.height, (_, c) => c.drawImage(im, 0, 0));
  const rgba = cv.getContext('2d')!.getImageData(0, 0, im.width, im.height).data, data = new Uint8Array(im.width * im.height);
  for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4];
  return { width: im.width, height: im.height, data, step: 1 };
}
/** Everything at once, for pictures made without a browser. */
export async function loadArt() {
  const all = [...SHEETS, 'dog', 'roof', 'map', ...Object.entries(LAYERS).flatMap(([set, l]) => l.map((n) => `${set}-${n}`))];
  for (const n of all) asked.add(n);
  await Promise.all(all.map((n) => fetchOne(n)));
}

/** A piece of the ground, or null while it is still on its way. */
export function chunk(col: number, row: number): Pic | null {
  const i = col - CHUNK.left, j = row - CHUNK.from; if (i < 0 || j < 0 || i >= CHUNK.cols || j >= CHUNK.rows) return null;
  const file = `ground-${i}-${j}.webp`, have = ground.get(file);
  if (have === undefined) { ground.set(file, null); void groundPiece(file); }
  return have ?? null;
}
async function groundPiece(file: string, tries = 0) {
  try { ground.set(file, await fetchPic(file)); } catch { setTimeout(() => void groundPiece(file, tries + 1), Math.min(15_000, 1000 * 2 ** tries)); }
}
export const loadGround = () => Promise.all(Array.from({ length: CHUNK.cols * CHUNK.rows }, (_, n) => groundPiece(`ground-${n % CHUNK.cols}-${Math.floor(n / CHUNK.cols)}.webp`)));

export type { Canvas };
