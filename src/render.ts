import { PURPLE } from './bruise.js';
import { HUT, LAMPS as SLOPE_LAMPS, PX, PY, up } from '../shared/ponikva.js';
import { ground2d, sled2d, things2d } from './ponikva2d.js';
import { Chairs } from '../shared/chairs.js';
import { drawBursts, type Burst } from './bursts.js';
import type { Over } from '../shared/tops.js';
import { heldThing } from './items.js';
import { stove } from './stove.js';
import { BAR, fromBar, H, OX, OY, ROOF, onBench, T, W, idx, inMap, type Prop, type World } from '../shared/world.js';
import { groveItems } from './grove.js';
import { autoOf, HALF, lookOf, SHOWN, sizeOf, STICKERS, TAXI } from '../shared/cars.js';
import { isMoped } from '../shared/moped.js';
import { mopedItems, SEAT_UP } from './moped.js';
import { southPiece } from './south2d.js';
import { CANOPIES, SOUTH_LAMPS } from '../shared/south.js';
import { flash } from './siren.js';
import type { Shown } from '../shared/together.js';
import type { Litter } from '../shared/jobs.js';
import { FIRES, season } from '../shared/koleda.js';
import { FLOODS } from '../shared/football.js';
import { FENCES, FRONT, SHADES } from '../shared/walk.js';
import { chunk, CHUNK, DOG, have, pic } from './art.js';
import { DISH } from '../shared/food.js';
import { dish } from './dish.js';
import { sprite, type Canvas, type Ctx } from './canvas.js';
import { bubble, label, nameTag } from './labels.js';
import { auto, bankThing, helmet2d, dogSprite, footOf, handAt, person, silhouette, thing, type AnimName, type DogAnim, type Heading, type Outfit } from './sprites.js';
import { THINGS } from './art.js';

/** The cars in the yard of Autowelt: only to look at. */
const FOR_SALE = SHOWN.map((c) => ({ ...c, names: '', mine: false, talking: false, lights: false, siren: false }));
/** The roofs of the petrol stations are lit from below. */
const LIT = Object.values(CANOPIES).map(({ roof }) => [(roof[0][0] + roof[2][0]) / 2, (roof[0][1] + roof[2][1]) / 2]);
export const TILE = 32;
/** One metre up is this many tiles up the screen; the camera angle in art/common.py. */
const RISE = Math.tan((40 * Math.PI) / 180);
/** How far a shadow moves right and up for each pixel of height. */
const SHADE = [0.94, 0.44];

export interface Act { k: Shown | 'oro' | 'spark' | /** football */ 'kick' | 'spin' | 'cut' | 'slide' | 'trip' | 'fall' | 'cheer' | /** on a sledge, v: leaning and how high; pulled by the lift */ 'sled' | 'tow' | /** v: which machine */ 'train' | /** at weddings: blowing, beating the тапан, throwing something up */ 'play' | 'drum' | 'toss' | /** at a party in Пролет: t counts beats, v: which move */ 'groove'; /** in a circle: how far through a jump, 0 to 1 */ hop?: number; t: number; side: 0 | 1; v?: [number, number] }
export interface Actor {
  /** on a moped, see moped.ts; x and y are their seat */ ride?: import('./moped.js').Astride;
  stumble?: import('./three/contact.js').Stumble;
  recoil?: number;
  /** purple from a blow: 0 not at all, 1 all over */ bruise?: number;
  reaction?: import('./car-hit.js').Stagger;
  id: string; name: string; outfit: Outfit; x: number; y: number;
  anim: AnimName; frame: number; heading: Heading; blink?: boolean;
  /** the same, but smooth, for the 3D view: radians, 0..1 of a stride, 0..1 into the chair */ angle?: number; phase?: number; down?: number; /** metres per second */ speed?: number;
  /** table and chair direction once really sitting */ seat: { table: number; dir: number } | null;
  /** has an account */ verified?: boolean; /** not here, sleeps where they left */ asleep?: boolean;
  atTable: boolean; mic: boolean; muted?: boolean; talking: boolean; bubble?: string;
  /** drink on the table in front of them */ cup?: number | null; /** a plate, with so many thirds left */ plate?: { food: number; left: number } | null;
  /** on the table in front of them */ laptop?: 'open' | 'half' | null;
  /** has Emil's power bank */ bank?: boolean;
  /** drink in a hand, on a tray for the waiter */ holds?: { drink: number; tray: boolean } | null; npc?: boolean; /** what they reached in town */ level?: number; founder?: boolean; /** chief of a shift, see crews.ts */ chief?: boolean; /** married, or caught the bouquet: see wedding.ts */ wed?: number; /** pages begun after the first */ turn?: number;
  /** from the bag, see bag.ts */ hand?: number; /** the camera is up at the eye */ aims?: boolean;
  /** a hand up for a high five: 0 waiting, up to 1 while clapping; or, for the joints in 3D, all of `act` */ raise?: number | Act;
  /** stands there with a cigarette; clock: seconds, for the smoke and the hand */ smoking?: boolean; clock?: number;
  /** doing something with somebody: what, for how many seconds, whether they asked or were asked, and the two hands in a game; see friends.ts */ act?: Act; /** a small picture over the head */ badge?: Canvas; /** won last Friday in Пролет: 1 the quiz, 2 the karaoke */ trophy?: 1 | 2;
  /** in a jump: how far through it (0 to 1), and how high the feet are */ leap?: number; air?: number; /** over this */ over?: Over;
}
/** Paper, a can, a bottle and a banana skin for the map view. */
const INKS: Record<string, string> = { k: '#2a2430', w: '#f4f0e6', g: '#c9c4b8', r: '#d2382f', s: '#c8ccd2', b: '#3f8f4e', l: '#7fc98a', y: '#f2c62f', o: '#b98a1c' };
const LITTER2D = [['.kkk..', 'kwwgk.', 'kwgwwk', 'kgwwgk', '.kkkk.'], ['.kkkk.', 'ksrrsk', 'ksrrsk', 'ksrrsk', '.kkkk.'], ['kkk....', 'kblkkkk', 'kbbbblk', 'kbbbbbk', '.kkkkk.'], ['..kk..', '.kyyk.', 'kyokyk', 'yok.oy', 'k....k']];
export interface Scene {
  /** sledges at Пониква, see ponikva.ts */ sleds?: import('./three/ponikva.js').Slider[];
  actors: Actor[]; me: string | null; camX: number; camY: number; time: number; night: number;
  /** on a phone: its pixels per dot, so that names stay readable */ small?: number;
  /** chairs that are not in their places */ chairs?: { id: number; x: number; y: number; a: number; up?: number; tall: boolean }[];
  /** what E does here, and the spot it floats above */ hint: { x: number; y: number; label: string } | null;
  /** where my job wants me to go */ goal?: { x: number; y: number } | null; /** what I have to pick up */ litter?: Litter[];
  dog?: { x: number; y: number; anim: DogAnim; heading: Heading; frame: number; phase?: number; bubble?: string; hint?: string } | null;
  /** rockets, flashes and the like */ bursts?: Burst[];
  /** drink waiting on the bar */ ready?: { drink: number; x: number; y: number } | null;
  /** a leash from a hand to Serdzho's collar */
  leash?: { x: number; y: number; dx: number; dy: number } | null;
  /** who sits inside is in `names`; `lights` while somebody is at the wheel */
  cars?: { id: number; x: number; y: number; a: number; color: number; names: string; mine: boolean; talking: boolean; lights: boolean; /** the patrol car's siren is on */ siren?: boolean; /** how far we turn the wheel, -1 to 1 */ steer?: number; /** a moped: how it leans and so on */ moped?: import('./moped.js').MopedLook; /** where it was hit: front, back, left, right, 0 to 1; and how much of it is broken */ dents?: readonly [number, number, number, number]; broken?: number }[];
}

type Item = { chair?: number; x: number; y: number; draw: (c: Ctx, s: Scene) => void };

export class Renderer {
  private low: Canvas;
  private shadow: Canvas;
  private glow = new Map<number, Canvas>();
  private roofAlpha = 1;
  private still: Item[] = [];
  scale = 2;
  /** Only until the 3D view is ready: the ground as a blur and people on it, so that nothing big is fetched for it. */ rough = false;
  /** steps closer (+) or further away (-) than what suits the screen */ zoom = 0;
  /** Painted over the ground: somebody's home, see homes.ts. True when there is one. */ under: ((c: Ctx, tile: number) => boolean) | null = null;
  /** top left corner of the last frame, in tiles */
  view = [0, 0];

  constructor(private world: World) {
    this.low = sprite(4, 4, () => {});
    this.shadow = sprite(4, 4, () => {});
    for (const p of world.props) if (p.kind !== 'barista') this.still.push(this.propItem(p));
    const ids = new Chairs(world);
    for (const t of world.tables) {
      if (t.bench) continue;
      // The desks of Green Hub: any size, so plain tops
      if (t.turn !== undefined) { const lift = (t.top ?? 0.75) * RISE; for (const s of t.seats) this.still.push({ x: s.x, y: s.y - 0.01, draw: (c) => { c.fillStyle = '#2a2c30'; c.fillRect(Math.round((s.x - 0.2) * TILE), Math.round((s.y - 0.2 - 0.45 * RISE) * TILE), Math.round(0.4 * TILE), Math.round(0.4 * TILE)); } }); this.still.push({ x: t.x + t.w / 2, y: t.y + t.h - 0.5, draw: (c) => { c.fillStyle = '#4a4d50'; c.fillRect(Math.round(t.x * TILE), Math.round((t.y - lift + 0.1) * TILE), Math.round(t.w * TILE), Math.round((t.h + lift - 0.1) * TILE)); c.fillStyle = '#8d9793'; c.fillRect(Math.round(t.x * TILE), Math.round((t.y - lift) * TILE), Math.round(t.w * TILE), Math.round(t.h * TILE)); } }); continue; }
      const x = t.x + t.w / 2, z = t.y + t.h - 1;
      this.still.push({ x, y: z + 0.49, draw: (c) => this.put(c, t.look === 'ledge' ? 'long2' : t.h > 1 ? `long${t.tall ? 1 : 0}` : t.tall ? 'tall0' : `table${t.w}`, x, z + 0.5) });
      if (t.smoke) this.still.push({ x, y: t.y + 0.495, draw: (c) => this.put(c, 'ashtray0', x + 0.12, t.y + 0.62 - 0.75 * RISE) });
      for (const [i, s] of t.seats.entries()) {
        if (onBench(t, s.dir)) continue; // painted with the floor
        const chair = ids.idOf(t.id, i);
        if (t.tall) { this.still.push({ chair, x: s.x, y: s.y - 0.02, draw: (c) => this.put(c, 'stool0', s.x, s.y) }); continue; }
        this.still.push({ chair, x: s.x, y: s.y - 0.02, draw: (c) => this.put(c, `seat${s.dir}`, s.x, s.y) });
        // The back of a chair facing away covers the person sitting in it
        this.still.push({ chair, x: s.x, y: s.y + (s.dir === 3 ? 0.02 : -0.02), draw: (c) => this.put(c, `back${s.dir}`, s.x, s.y) });
      }
    }
    // Gates and fences, sunshades: only here until the picture of the town is made again
    // The green frames around Prolet's terrace, with their planters, the steel post, the covered table and the ashtray
    { const Y = (y: number, up: number) => (y + OY - up * RISE) * TILE, X = (x: number) => (x + OX) * TILE;
      for (const [a, b, planter] of FRONT.panels) this.still.push({ x: (a + b) / 2 + OX, y: FRONT.z + OY, draw: (c) => {
        if (planter) { c.fillStyle = '#55665a'; c.fillRect(X(a + 0.1), Y(FRONT.z, 0.62), (b - a - 0.2) * TILE, 0.5 * RISE * TILE); }
        c.fillStyle = 'rgba(107,125,112,.35)'; c.fillRect(X(a), Y(FRONT.z, 1.1), (b - a) * TILE, RISE * TILE);
        c.fillStyle = '#6b7d70'; for (const x of [a, b - 0.08]) c.fillRect(X(x), Y(FRONT.z, 1.1), 0.08 * TILE, 1.1 * RISE * TILE); c.fillRect(X(a), Y(FRONT.z, 0.16), (b - a) * TILE, 0.07 * TILE);
        c.fillStyle = '#6a5647'; c.fillRect(X(a), Y(FRONT.z, 1.2), (b - a) * TILE, 0.13 * TILE); } });
      this.still.push({ x: FRONT.x1 + OX, y: FRONT.side[1] + OY, draw: (c) => { c.fillStyle = 'rgba(107,125,112,.6)'; c.fillRect(X(FRONT.x1 - 0.05), Y(FRONT.side[0], 1.1), 0.1 * TILE, (FRONT.side[1] - FRONT.side[0] + 1.1 * RISE) * TILE); c.fillStyle = '#6a5647'; c.fillRect(X(FRONT.x1 - 0.1), Y(FRONT.side[0], 1.2), 0.2 * TILE, (FRONT.side[1] - FRONT.side[0]) * TILE); } });
      const stand = ([x, y]: readonly [number, number], w: number, h: number, colour: string) => this.still.push({ x: x + OX, y: y + OY, draw: (c) => { c.fillStyle = colour; c.fillRect(X(x - w / 2), Y(y, h), w * TILE, h * RISE * TILE); } });
      stand([FRONT.post[0] + 0.5, FRONT.post[1] + 0.5], 0.28, 4.9, '#4a4540'); stand(FRONT.ash, 0.26, 0.72, '#8e9296'); stand(FRONT.covered, 1.4, 0.8, '#9a9ea6'); stand([FRONT.covered[0] - 1.35, FRONT.covered[1] + 0.5], 0.72, 0.75, '#2a2c30'); }
    for (const [kind, [ax, ay], [bx, by]] of FENCES) this.still.push({ x: (ax + bx) / 2 + OX, y: Math.max(ay, by) + OY, draw: (c) => { const low = kind === 'slabs', h = low ? 0.5 : 1.3; c.strokeStyle = low ? '#e6e3da' : kind === 'wall' ? '#cfc8b8' : '#3b3e44'; c.lineWidth = low || kind === 'wall' ? 4 : 2; for (const q of low ? [h] : [0.2, h * 0.6, h]) { c.beginPath(); c.moveTo((ax + OX) * TILE, (ay + OY - q * RISE) * TILE); c.lineTo((bx + OX) * TILE, (by + OY - q * RISE) * TILE); c.stroke(); } } });
    this.still.push(...groveItems(RISE), stove(TILE, RISE));
    for (const [x, y] of SHADES) this.still.push({ x: x + OX, y: y + OY + 1, draw: (c) => { c.fillStyle = '#efe6cf'; c.fillRect((x + OX - 1.3) * TILE, (y + OY - 2.6) * TILE, 2.6 * TILE, 2 * TILE); c.strokeStyle = '#b9ab88'; c.lineWidth = 1; c.beginPath(); c.moveTo((x + OX - 1.3) * TILE, (y + OY - 2.6) * TILE); c.lineTo((x + OX + 1.3) * TILE, (y + OY - 0.6) * TILE); c.moveTo((x + OX + 1.3) * TILE, (y + OY - 2.6) * TILE); c.lineTo((x + OX - 1.3) * TILE, (y + OY - 0.6) * TILE); c.stroke(); } });
  }

  /** Draws a thing standing on this spot. */
  private put(c: Ctx, name: string, x: number, y: number) {
    const [, , , , ax, ay] = THINGS[name];
    c.drawImage(thing(name), Math.round(x * TILE) - ax, Math.round(y * TILE) - ay);
  }

  /** A drink or a dish, by its number on the tray. */
  private serve(c: Ctx, what: number, x: number, y: number) { if (what >= DISH) dish(c, what - DISH, 3, Math.round(x * TILE), Math.round(y * TILE) - 3); else this.put(c, `drink${what}`, x, y); }
  private propItem(p: Prop): Item {
    const name = `${p.kind}${p.kind === 'pine' ? p.v % 2 : p.kind === 'tree' ? [0, 1, 2, 3, 2, 1, 3, 3][p.v] : p.kind === 'slide' ? 0 : p.v}`;
    const tall = p.kind === 'tree' || p.kind === 'pine' || p.kind === 'sign' || p.kind === 'xmas' || p.kind === 'stall';
    return {
      x: p.x, y: p.kind === 'espresso' ? p.y + 0.01 : p.y,
      draw: (c, s) => {
        const me = s.actors.find((a) => a.id === s.me);
        // Tall things fade when you would be hidden behind them
        if (me && tall && Math.abs(me.x - p.x) < 1.9 && me.y < p.y + 0.2 && me.y > p.y - 4.4) c.globalAlpha = 0.5;
        this.put(c, name, p.x, p.y);
        c.globalAlpha = 1;
      },
    };
  }

  private light(radius: number) {
    let g = this.glow.get(radius);
    if (!g) {
      g = sprite(radius * 2, radius * 2, (_, c) => {
        const q = c.createRadialGradient(radius, radius, 0, radius, radius, radius);
        q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(0.35, 'rgba(0,0,0,.72)'); q.addColorStop(0.7, 'rgba(0,0,0,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = q; c.fillRect(0, 0, radius * 2, radius * 2);
      });
      this.glow.set(radius, g);
    }
    return g;
  }
  private warmth: Canvas | null = null; private frame = 0;

  /** About 22 metres across on a desktop and 12 on a phone held upright, on any kind of screen. */
  fit(width: number, height: number) { return Math.max(2, Math.round(Math.min(height / 430, width / (width < height ? 380 : 720)))); }

  /** width and height are device pixels. */
  draw(out: Ctx, width: number, height: number, s: Scene) {
    this.scale = Math.max(1, this.fit(width, height) + this.zoom);
    const k = this.scale, w = Math.ceil(width / k) + 1, h = Math.ceil(height / k) + 1;
    if (this.low.width !== w || this.low.height !== h) for (const cv of [this.low, this.shadow]) { cv.width = w; cv.height = h; }
    const c = this.low.getContext('2d') as Ctx;
    c.imageSmoothingEnabled = false;

    const limit = (v: number, size: number, max: number) => (size >= max ? (max - size) / 2 : Math.max(0, Math.min(max - size, v)));
    const high = up(s.camX), cx = high ? Math.round(s.camX * TILE - w / 2) : Math.round(limit(s.camX * TILE - w / 2, w, W * TILE)), cy = high ? Math.round(s.camY * TILE - 20 - h / 2) : Math.round(limit(s.camY * TILE - 20 - h / 2, h, H * TILE));
    this.view = [cx / TILE, cy / TILE];

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#5f8c3e';
    c.fillRect(0, 0, w, h);
    c.translate(-cx, -cy);
    // One piece beyond the screen is fetched early, so walking never uncovers an empty spot
    const mini = pic('map'); c.imageSmoothingEnabled = true; // soft, not in big squares, while the real ones are on their way
    const M = 420, i0 = Math.floor((cx - M) / CHUNK.w), i1 = Math.floor((cx + w + M) / CHUNK.w), j0 = Math.floor((cy - M) / CHUNK.h), j1 = Math.floor((cy + h + M) / CHUNK.h);
    this.frame++; if (high) ground2d(c, TILE);
    if (!high) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const r = j - CHUNK.from, l = i - CHUNK.left, old = l >= 0 && l < CHUNK.cols && r >= 0 && r < CHUNK.rows, im = this.rough ? null : old ? chunk(i, j) : i < 0 || j < 0 || i * 32 >= W || j * 30 >= H ? null : southPiece(i, j, this.frame);
      if (im) c.drawImage(im, i * CHUNK.w, j * CHUNK.h);
      else if (mini && old) c.drawImage(mini, (l * CHUNK.w) / 16, (r * CHUNK.h) / 16, CHUNK.w / 16, CHUNK.h / 16, i * CHUNK.w, j * CHUNK.h, CHUNK.w, CHUNK.h);
    }
    c.imageSmoothingEnabled = false;
    const home = !!this.under?.(c, TILE); if (!home && !high) this.ripples(c, cx, cy, w, h, s.time);

    const x0 = cx / TILE - 3, x1 = (cx + w) / TILE + 3, y0 = cy / TILE - 1, y1 = (cy + h) / TILE + 6;
    const gone = new Set(s.chairs?.map((q) => q.id)); if (high) for (const q of s.sleds ?? []) sled2d(c, q.x, q.y - q.h * RISE, q.a, TILE);
    const items: Item[] = this.rough && !have('things') ? [] : this.still.filter((i) => !(i.chair !== undefined && gone.has(i.chair)) && i.x > x0 && i.x < x1 && i.y > y0 && i.y < y1);
    if (high) items.push(...things2d(x0, x1, y0, y1, TILE, RISE, { x: s.camX, y: s.camY }));
    for (const q of s.chairs ?? []) {
      const u = Math.sin(q.a), v = Math.cos(q.a), dir = Math.abs(u) > Math.abs(v) ? (u > 0 ? 2 : 1) : v > 0 ? 0 : 3, x = q.x + (q.up ? u * 0.4 : 0), y = q.y + (q.up ? v * 0.3 : 0), at = y - (q.up ?? 0) * RISE;
      if (q.tall) items.push({ x, y: y - 0.02, draw: (c) => this.put(c, 'stool0', x, at) }); else items.push({ x, y: y - 0.02, draw: (c) => this.put(c, `seat${dir}`, x, at) }, { x, y: y + (dir === 3 ? 0.02 : -0.02), draw: (c) => this.put(c, `back${dir}`, x, at) });
    }
    for (const a of s.actors) {
      if (a.x < x0 || a.x > x1 || a.y < y0 || a.y > y1) continue;
      if (!a.seat && !a.ride) this.castShadow(c, cx, cy, a.x, a.y, silhouette(a.outfit, a.anim, a.heading, a.frame), ...footOf(a.outfit), 8, s.night);
      items.push({ x: a.x, y: a.seat && a.seat.dir !== 0 && a.seat.dir !== 3 ? a.y + 0.005 : a.y, draw: () => this.actor(c, a) });
      if (!a.seat || (a.cup == null && !a.plate && !a.laptop && !a.bank)) continue;
      const t = this.world.tables[a.seat.table], d = a.seat.dir, seat = a.seat, top = (t.tall ? 1.05 : 0.75) * RISE, z = t.y + t.h - 1;
      if (a.laptop) {
        const lx = d === 2 ? t.x + 0.27 : d === 1 ? t.x + t.w - 0.27 : a.x, ly = t.y + (d === 0 ? 0.28 : d === 3 ? t.h - 0.27 : a.y - t.y), name = `${a.laptop === 'open' ? 'laptop' : 'lapshut'}${seat.dir}`;
        items.push({ x: lx, y: z + 0.508, draw: () => this.put(c, name, lx, ly - top) });
      }
      if (a.bank) {
        // Further in than the drink, with a cable when there is a laptop to charge
        const side = a.x < t.x + t.w / 2 - 0.1 ? 1 : -1, im = bankThing();
        const bx = d === 2 ? t.x + 0.3 : d === 1 ? t.x + t.w - 0.3 : a.x + side * 0.42, by = t.y + (d === 0 ? 0.62 : d === 3 ? t.h - 0.5 : a.y - t.y - 0.36);
        items.push({ x: bx, y: z + 0.509, draw: () => {
          const x = Math.round(bx * TILE), y = Math.round((by - top) * TILE);
          c.fillStyle = '#1c1420';
          if (a.laptop && (d === 0 || d === 3)) c.fillRect(side > 0 ? x - 8 : x + 3, y, 6, 1);
          c.drawImage(im, x - (im.width >> 1), y - (im.height >> 1));
        } });
      }
      if (a.plate) {
        const { food, left } = a.plate, fx = d === 2 ? t.x + 0.34 : d === 1 ? t.x + t.w - 0.34 : a.x, fy = t.y + (d === 0 ? 0.36 : d === 3 ? t.h - 0.26 : a.y - t.y);
        items.push({ x: fx, y: z + 0.505, draw: () => dish(c, food, left, Math.round(fx * TILE), Math.round((fy - top) * TILE)) });
      }
      if (a.cup == null) continue;
      // Beside the laptop, on the side with more room
      const aside = a.plate ? (d === 0 ? -0.42 : 0.42) : a.laptop ? (a.x < t.x + t.w / 2 - 0.1 ? 0.36 : -0.36) : d === 0 ? -0.16 : 0.2;
      const px = d === 2 ? t.x + 0.34 : d === 1 ? t.x + t.w - 0.34 : a.x + aside, py = t.y + (d === 0 ? 0.36 : d === 3 ? t.h - 0.22 : a.y - t.y + (a.plate ? 0.42 : a.laptop ? 0.34 : 0.12)), drink = a.cup;
      items.push({ x: px, y: z + 0.51, draw: () => this.put(c, `drink${drink}`, px, py - top) });
    }
    if (s.dog) {
      const g = s.dog;
      this.castShadow(c, cx, cy, g.x, g.y, dogSprite(g.anim, g.heading, g.frame, true), DOG.ax, DOG.ay, 7, s.night);
      items.push({ x: g.x, y: g.y, draw: () => c.drawImage(dogSprite(g.anim, g.heading, g.frame), Math.round(g.x * TILE) - DOG.ax, Math.round(g.y * TILE) - DOG.ay) });
    }
    for (const car of x1 > SHOWN[0].x - 60 ? [...(s.cars ?? []), ...FOR_SALE] : s.cars ?? []) {
      if (this.rough && !have('autos')) break;
      if (car.x < x0 - 2 || car.x > x1 + 2 || car.y < y0 - 2 || car.y > y1 + 3) continue;
      this.carShadow(c, car.x, car.y, car.a, s.night, sizeOf(car.color)); if (isMoped(car.color)) { items.push(...mopedItems(car, TILE, RISE)); continue; }
      // Sorted by the corner nearest the bottom of the screen
      const low = car.y + (Math.abs(Math.cos(car.a)) * HALF.l + Math.abs(Math.sin(car.a)) * HALF.w) * 0.55;
      items.push({ x: car.x, y: low, draw: () => {
        const name = autoOf(car.color, car.a), [, , , , ax, ay] = THINGS[name]; c.drawImage(auto(name, lookOf(car.color)?.paint), Math.round(car.x * TILE) - ax, Math.round(car.y * TILE) - ay);
        const on = car.siren ? flash(s.time) : null; if (!on) return;
        // The half of the light bar that is lit, and its glow
        const k = on === 'red' ? -1 : 1, X = (car.x + Math.cos(car.a) * 0.37 * k) * TILE, Y = (car.y + Math.sin(car.a) * 0.37 * k - 1.55 * RISE) * TILE, g = c.createRadialGradient(X, Y, 2, X, Y, 80), q = on === 'red' ? '255,40,30' : '50,90,255';
        g.addColorStop(0, `rgba(${q},.95)`); g.addColorStop(0.12, `rgba(${q},.5)`); g.addColorStop(1, `rgba(${q},0)`); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(X - 80, Y - 80, 160, 160); c.restore();
      } });
    }
    if (s.ready) { const r = s.ready; items.push({ x: r.x, y: r.y + 0.6, draw: () => this.serve(c, r.drink, r.x, r.y - 1.05 * RISE) }); }
    this.smoke(items, s, x0, x1, y0, y1);
    items.sort((a, b) => a.y - b.y);
    for (const i of items) i.draw(c, s);
    if (s.leash) {
      const l = s.leash, hx = (l.x + 0.28) * TILE, hy = (l.y - 0.62) * TILE, dx = l.dx * TILE, dy = (l.dy - 0.42) * TILE, sag = Math.max(0, 1.6 - Math.hypot(l.x - l.dx, l.y - l.dy)) * 10;
      c.strokeStyle = '#5a2a1c'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo((hx + dx) / 2, Math.max(hy, dy) + sag, dx, dy); c.stroke();
    }

    // Roof
    const me = s.actors.find((a) => a.id === s.me);
    const px = me?.x ?? s.camX, py = me?.y ?? s.camY;
    const d = fromBar(px, py);
    const target = d > 5 ? 1 : 0;
    this.roofAlpha += Math.sign(target - this.roofAlpha) * Math.min(0.06, Math.abs(target - this.roofAlpha));
    if (this.roofAlpha > 0.01) {
      const roof = this.rough ? null : pic('roof');
      if (roof) { c.globalAlpha = this.roofAlpha; c.drawImage(roof, ROOF.x * TILE, ROOF.y * TILE); c.globalAlpha = 1; }
    }

    if (s.night > 0.02 && !home) this.darkness(c, cx, cy, w, h, s);

    out.imageSmoothingEnabled = false;
    out.drawImage(this.low, 0, 0, w * k, h * k);
    this.labels(out, s, (x, y) => [(x * TILE - cx) * k, (y * TILE - cy) * k], width, height);
  }

  /** The body's own outline, laid flat on the ground away from the sun. */
  private castShadow(c: Ctx, cx: number, cy: number, tx: number, ty: number, shape: Canvas, fx: number, fy: number, half: number, night: number) {
    const x = Math.round(tx * TILE) - cx, y = Math.round(ty * TILE) - cy;
    c.save();
    c.globalAlpha = 0.34 * (1 - night * 0.75);
    c.setTransform(1, 0, -SHADE[0], SHADE[1], x - fx + SHADE[0] * fy, y - SHADE[1] * fy);
    c.drawImage(shape, 0, 0);
    c.restore();
    c.fillStyle = 'rgba(18,14,34,.22)';
    const X = x + cx, Y = y + cy;
    c.fillRect(X - half, Y - 2, half * 2, 4); c.fillRect(X - half + 2, Y - 3, half * 2 - 4, 6);
  }

  /** A car's shadow: its footprint, pushed away from the sun. */
  private carShadow(c: Ctx, x: number, y: number, a: number, night: number, half = HALF) {
    const fx = Math.sin(a), fy = -Math.cos(a), sx = Math.cos(a), sy = Math.sin(a), l = half.l * 0.98, w = half.w * 1.05, ox = 0.32, oy = -0.1;
    c.fillStyle = `rgba(18,14,34,${0.3 * (1 - night * 0.7)})`;
    c.beginPath();
    for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) c.lineTo((x + fx * l * i + sx * w * j + ox) * TILE, (y + fy * l * i + sy * w * j + oy) * TILE);
    c.fill();
  }

  /** Thin smoke over the ashtrays of tables where somebody sits. */
  private smoke(items: Item[], s: Scene, x0: number, x1: number, y0: number, y1: number) {
    const busy = new Set(s.actors.map((a) => a.seat?.table));
    for (const t of this.world.tables) {
      if (!t.smoke || !busy.has(t.id) || t.x < x0 || t.x > x1 || t.y < y0 || t.y > y1) continue;
      const X = (t.x + t.w / 2 + 0.2) * TILE, Y = (t.y + 0.6 - 0.8 * RISE) * TILE;
      items.push({ x: t.x, y: t.y + 0.52, draw: (c) => {
        for (let i = 0; i < 9; i++) {
          const k = (s.time / 3200 + i / 9 + t.id * 0.37) % 1, size = 1 + Math.round(k * 4);
          c.fillStyle = `rgba(222,222,230,${0.34 * (1 - k)})`;
          c.fillRect(Math.round(X + Math.sin(k * 7 + t.id + s.time / 2600) * k * 7) - (size >> 1), Math.round(Y - k * 40), size, size);
        }
      } });
    }
  }

  /** A bar stool is higher than a chair. */
  private lift(a: Actor) { return a.ride ? (SEAT_UP - 0.46) * RISE : a.air ? a.air * RISE : a.seat && this.world.tables[a.seat.table].tall ? 0.27 * RISE : 0; }

  private dye = document.createElement('canvas');
  private purple(body: Canvas, k: number) {
    this.dye.width = body.width; this.dye.height = body.height; const d = this.dye.getContext('2d')!; d.drawImage(body, 0, 0);
    d.globalCompositeOperation = 'source-atop'; d.globalAlpha = 0.65 * k; d.fillStyle = PURPLE; d.fillRect(0, 0, body.width, body.height); return this.dye;
  }
  private actor(c: Ctx, a: Actor) {
    const r = a.reaction, h = a.stumble;
    const dx = r ? r.x * r.step * 0.22 : h ? -h.dx * h.step * 0.18 : 0;
    const dy = r ? r.y * r.step * 0.22 - r.lift * 0.07 : h ? -h.dy * h.step * 0.18 + h.dip * 0.06 : 0;
    const x = Math.round((a.x + dx) * TILE);
    const y = Math.round((a.y + dy - this.lift(a)) * TILE), [fx, fy] = footOf(a.outfit);
    const hand = a.holds ? handAt(a.outfit, a.anim, a.heading, a.frame, a.holds.tray ? 1 : 0) : null;
    const held = () => {
      if (!hand || !a.holds) return;
      const hx = (x + hand.x) / TILE, hy = (y + hand.y) / TILE;
      if (a.holds.tray) { this.put(c, 'drinktray', hx, hy - 0.05); this.serve(c, a.holds.drink, hx, hy - 0.09); } else this.serve(c, a.holds.drink, hx, hy + 0.12);
    };
    if (hand?.behind) held();
    const body = person(a.outfit, a.anim, a.heading, a.frame, { blink: a.blink, open: a.talking && a.frame % 2 === 0 }); c.drawImage(a.bruise ? this.purple(body, a.bruise) : body, x - fx, y - fy);
    if (hand && !hand.behind) held(); if (a.outfit.helmet) helmet2d(c, a.outfit, a.heading, x, y);
    if (a.smoking) {
      const q = handAt(a.outfit, a.anim, a.heading, a.frame, 0), X = x + q.x, Y = y + q.y; c.fillStyle = '#f4f2ea'; c.fillRect(X, Y, 4, 1); c.fillStyle = '#ff6a1c'; c.fillRect(X + 4, Y, 1, 1);
      for (let i = 0; i < 9; i++) { const k = (performance.now() / 3200 + i / 9) % 1, size = 1 + Math.round(k * 4); c.fillStyle = `rgba(222,222,230,${0.4 * (1 - k)})`; c.fillRect(Math.round(X + 5 + Math.sin(k * 7) * k * 6) - (size >> 1), Math.round(Y - 1 - k * 40), size, size); }
    }
    const t = a.hand ? heldThing(a.hand) : null;
    if (t) { const q = a.hand === 2 ? { x: 0, y: a.seat ? -20 : -26 } : handAt(a.outfit, a.anim, a.heading, a.frame, 0), up = a.hand === 1 ? 14 : 0; c.drawImage(t.im, Math.round(x + q.x - t.x), Math.round(y + q.y - t.y - up), t.w, t.h); }
  }

  private ripples(c: Ctx, cx: number, cy: number, w: number, h: number, time: number) {
    const slow = time / 90;
    for (let ty = Math.floor(cy / TILE) - 1; ty <= (cy + h) / TILE; ty++) for (let tx = Math.floor(cx / TILE); tx <= (cx + w) / TILE; tx++) {
      if (!inMap(tx, ty)) continue;
      const t = this.world.tiles[idx(tx, ty)];
      if (t !== T.Water && t !== T.Basin) continue;
      const q = (tx * 37 + ty * 53 + slow) % 96;
      if (t === T.Water && q < 32) { // the stream runs south, one metre below the street
        c.fillStyle = `rgba(214,240,240,${0.34 * Math.sin((q / 32) * Math.PI)})`;
        c.fillRect(tx * TILE + 4 + ((tx * 11 + ty * 5) % 18), ty * TILE + 32 + Math.round(q), 9, 1);
        c.fillRect(tx * TILE + 8 + ((tx * 7 + ty * 3) % 16), ty * TILE + 34 + Math.round(q), 5, 1);
      }
      if (t === T.Basin && q < 40 && inMap(tx, ty - 1) && this.world.tiles[idx(tx, ty - 1)] === T.Basin) { c.fillStyle = `rgba(226,246,250,${0.5 * Math.sin((q / 40) * Math.PI)})`; c.fillRect(tx * TILE + 8 + ((tx * 5) % 12), ty * TILE + ((ty * 9) % 20), 8, 1); }
    }
  }

  private darkness(c: Ctx, cx: number, cy: number, w: number, h: number, s: Scene) {
    const d = this.shadow.getContext('2d') as Ctx, lamps: [number, number, number][] = [];
    const flicker = Math.sin(s.time / 170) + Math.sin(s.time / 61) > 1.6 ? 2 : 0;
    for (const p of this.world.props) {
      if (p.kind === 'lamp') lamps.push([p.x, p.y - 1.6, 150]);
      else if (p.kind === 'stall') lamps.push([p.x, p.y - 1.4, 120]);
      else if (p.kind === 'xmas') lamps.push([p.x, p.y - 2.6, 190]);
    }
    for (const [x, y] of [[-1, 1], [-1, 6], [0, 11], [6, 3], [6, 6], [9, 0], [7, 10], [11, 5], [15, 5], [15, 0], [20, 0], [19, 11]]) lamps.push([OX + x + 0.5, OY + y, 184 + flicker]);
    for (const [x, y] of [[-70, -4], [-7, -103], [3, 122], [53, 55], [-131, -138]]) lamps.push([OX + x, OY + y, 150]); // lit names on the walls
    lamps.push([OX - 17, OY - 41, 130]);
    for (const [x, y] of SOUTH_LAMPS) lamps.push([OX + x, OY + y, 260]); for (const [x, y] of LIT) lamps.push([OX + x, OY + y, 260]);
    if (up(s.camX)) { for (const [x, y] of SLOPE_LAMPS) lamps.push([x + PX, y + PY, 230]); lamps.push([HUT.x + PX, HUT.y + PY, 260 + flicker]); }
    for (const [x, y] of FLOODS) lamps.push([x, y, 330]);
    if (season(Date.now())) for (const { at: [x, y] } of FIRES) lamps.push([OX + x, OY + y, 240 + flicker]);
    for (const car of s.cars ?? []) if (car.lights) lamps.push([car.x + Math.sin(car.a) * 3.4, car.y - Math.cos(car.a) * 3.4, 110]); // headlights
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, w, h);
    d.fillStyle = `rgba(13,16,48,${0.70 * s.night})`;
    d.fillRect(0, 0, w, h);
    d.globalCompositeOperation = 'destination-out';
    d.translate(-cx, -cy);
    const on = (x: number, y: number, r: number) => x * TILE > cx - r && x * TILE < cx + w + r && y * TILE > cy - r && y * TILE < cy + h + r;
    const at = (x: number, y: number, r: number) => { if (on(x, y, r)) d.drawImage(this.light(r), Math.round(x * TILE - r), Math.round(y * TILE - r)); };
    for (const [x, y, r] of lamps) at(x, y, r);
    for (const a of s.actors) if (a.id === s.me) at(a.x, a.y - 0.7, 76); else if (a.laptop === 'open') at(a.x, a.y - 0.8, 40); // the screen lights a face
    c.drawImage(this.shadow, cx, cy);
    // Lamplight is warm
    this.warmth ??= sprite(300, 300, (_, g) => { const q = g.createRadialGradient(150, 150, 0, 150, 150, 150); q.addColorStop(0, 'rgba(255,170,70,.30)'); q.addColorStop(0.5, 'rgba(255,140,50,.10)'); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 300, 300); });
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = s.night * 0.8;
    for (const [x, y, r] of lamps) if (on(x, y, r)) c.drawImage(this.warmth, Math.round(x * TILE - r), Math.round(y * TILE - r), r * 2, r * 2);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  private labels(c: Ctx, s: Scene, at: (x: number, y: number) => number[], width: number, height: number) {
    const k = Math.max(this.scale * 0.75 + 1, (s.small ?? 0) * 1.75); // text grows a little slower than the picture
    const z = this.scale;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const text = (str: string, x: number, y: number, size: number, color: string) => label(c, str, x, y, size, color);
    const size = Math.round(6.5 * k);
    if (s.bursts?.length) drawBursts(c, s.bursts, s.time, (x, h, y) => { const [a, b] = at(x, y - h); return [a, b, TILE * z]; });

    for (const q of s.litter ?? []) { const [x, y] = at(q.x, q.y); LITTER2D[q.what].forEach((r, j) => [...r].forEach((ch, i) => { const col = INKS[ch]; if (col) { c.fillStyle = col; c.fillRect(Math.round(x + (i - r.length / 2) * z), Math.round(y + (j - 5) * z), Math.ceil(z), Math.ceil(z)); } })); }

    const roofed = (q: { x: number; y: number }) => this.roofAlpha > 0.5 && q.x > BAR.x0 && q.x < BAR.x1 + 1 && q.y > BAR.y0 && q.y < BAR.y1 + 1;
    if (s.dog && !roofed(s.dog)) {
      const [x, y] = at(s.dog.x, s.dog.y);
      if (x > -200 && y > -50 && x < width + 200 && y < height + 200) {
        const top = y - 34 * z;
        text('Серџо', x, top, size, '#ffc98a');
        if (s.dog.hint && !s.dog.bubble) text(s.dog.hint, x, top - 9 * k, size, '#ffe57a');
        if (s.dog.bubble) bubble(c, s.dog.bubble, x, top - 10 * k, size, k);
      }
    }
    for (const a of [...s.actors].sort((p, q) => p.y - q.y)) {
      if (a.npc && roofed(a)) continue; // he is under the roof
      const [x, y] = at(a.x, a.y - this.lift(a));
      if (x < -200 || y < -50 || x > width + 200 || y > height + 200) continue;
      const top = y - (a.seat ? 41 : 53) * z;
      // People facing away have their name below, so it never covers the table
      const nameY = a.seat?.dir === 3 ? y + 12 * z : top;
      nameTag(c, a, x, nameY, size, k, a.id === s.me, s.time);
      if (a.bubble) bubble(c, a.bubble, x, (nameY === top ? top - 10 * k : top), size, k);
    }
    for (const car of s.cars ?? []) {
      if (!car.names) continue;
      const [x, y] = at(car.x, car.y);
      if (x < -200 || y < -50 || x > width + 200 || y > height + 200) continue;
      const top = y - 46 * z;
      text(car.names, x, top, size, car.mine ? '#ffe57a' : '#ffffff');
      if (car.talking) {
        const half = c.measureText(car.names).width / 2;
        for (let i = 0; i < 3; i++) {
          const bar = (2 + Math.abs(Math.sin(s.time / 90 + i * 1.7)) * 6) * k;
          c.fillStyle = '#16101c'; c.fillRect(x - half - (11 - i * 3) * k - k * 0.5, top - bar - k * 0.5, 3 * k, bar + k);
          c.fillStyle = '#6ff08a'; c.fillRect(x - half - (11 - i * 3) * k, top - bar, 2 * k, bar);
        }
      }
    }
    for (const car of s.cars ?? []) if (car.color === TAXI || car.color === STICKERS) { const [x, y] = at(car.x, car.y); text('TAXI', x, y - 26 * z, size, '#ffcf3a'); }
    if (s.goal) { const [x, y] = at(s.goal.x, s.goal.y), up = (44 + Math.round(Math.sin(s.time / 220) * 4)) * z; c.fillStyle = '#ffcf3a'; c.strokeStyle = '#12101f'; c.lineWidth = 2 * z; c.beginPath(); c.moveTo(x, y - up + 12 * z); c.lineTo(x - 8 * z, y - up); c.lineTo(x + 8 * z, y - up); c.closePath(); c.stroke(); c.fill(); }
    if (s.hint) {
      const [x, y] = at(s.hint.x, s.hint.y);
      text(s.hint.label, x, y - (30 + Math.round(Math.sin(s.time / 220) * 2)) * z, Math.round(size * 1.15), '#ffe57a');
    }
  }
}

/** 0 by day, 1 at night, on Kočani's clock. */
export function nightAt(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Skopje', hour: 'numeric', minute: 'numeric', month: 'numeric', hour12: false }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const h = (get('hour') % 24) + get('minute') / 60;
  const summer = (1 - Math.cos(((get('month') - 0.5) / 12) * Math.PI * 2)) / 2;
  const rise = 7.2 - summer * 1.6, set = 16.3 + summer * 4;
  const k = Math.max(rise + 0.5 - h, h - set + 0.3);
  return Math.max(0, Math.min(1, k));
}
