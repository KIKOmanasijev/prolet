import type { Dir } from '../shared/world.js';
import { SANTA, JACKET, SHADES } from '../shared/bag.js';
import { DRESS, HAIR_COLOR, isGirl, isPig, jacketOf, PANTS, PIG_SKIN, SHIRT, SKIN, SKIRT, TIGHTS, type Look } from '../shared/look.js';
import { DOG, gaps, PEOPLE, pic, sheet, SHEETS, THINGS } from './art.js';
import { mix, outlined, shade, sprite, type Canvas } from './canvas.js';
import { girlCell, paintCell, pigFace, ramp, rim, type Rgb } from './tint.js';

// Two halves: what was not used since the last swap is forgotten, so a crowd never repaints everybody at once
let fresh = new Map<string, Canvas>(), old = new Map<string, Canvas>();
const memo = (key: string, make: () => Canvas) => {
  let v = fresh.get(key);
  if (!v) {
    if (fresh.size > 2500) { old = fresh; fresh = new Map(); }
    // Drawn with pictures that are still on their way: shown, but not kept
    const before = gaps(); v = old.get(key) ?? make();
    if (gaps() === before) fresh.set(key, v);
  }
  return v;
};
const stand = new Map<string, Canvas>();
const blank = (w: number, h: number) => { const k = `${w},${h}`; let v = stand.get(k); if (!v) stand.set(k, (v = sprite(w, h, () => {}))); return v; };
/** Stands in for somebody whose picture is still on its way. */
function figure(skin: string, shirt: string, pants: string, hair: string) {
  const k = `f${skin}${shirt}${pants}${hair}`; let v = stand.get(k);
  if (!v) stand.set(k, (v = outlined(sprite(PERSON_W - 2, PERSON_H - 2, (r) => { const x = FOOT_X - 1, y = FOOT_Y; r(x - 5, y - 16, 4, 15, pants); r(x + 1, y - 16, 4, 15, pants); r(x - 6, y - 33, 12, 18, shirt); r(x - 9, y - 32, 3, 15, shirt); r(x + 6, y - 32, 3, 15, shirt); r(x - 5, y - 46, 10, 12, skin); r(x - 6, y - 48, 12, 6, hair); }))));
  return v;
}

/* ---------- people ---------- */

export const { cw: PERSON_W, ch: PERSON_H, ax: FOOT_X, ay: FOOT_Y } = PEOPLE;
export type AnimName = 'idle' | 'walk' | 'run' | 'sit' | 'sip' | 'talk' | 'type' | 'lower' | 'trayidle' | 'traywalk' | 'reach' | 'work' | 'wipe';
/** Eight ways to face, 45 degrees apart: 0 down, 2 right, 4 up, 6 left. */
export type Heading = number;
export const HEADING: Record<Dir, Heading> = { 0: 0, 1: 6, 2: 2, 3: 4 };
/** the waiter and the bartender wear an apron and have their own moves. */
export interface Outfit { look: Look; apron?: string; /** clothes from the bag, see bag.ts */ wear?: number }

const ramps = new Map<string, Rgb[]>();
const R = (hex: string) => { let r = ramps.get(hex); if (!r) ramps.set(hex, (r = ramp(hex))); return r; };

export function cell(set: 'guest' | 'staff', anim: AnimName, heading: Heading, frame: number) {
  const a = PEOPLE[set].anims[anim];
  let h = a.heads.indexOf(heading);
  if (h < 0) h = a.heads.reduce((best, q, i) => (Math.min((q - heading + 8) % 8, (heading - q + 8) % 8) < Math.min((a.heads[best] - heading + 8) % 8, (heading - a.heads[best] + 8) % 8) ? i : best), 0);
  return a.at + h * a.frames + (frame % a.frames);
}

export function person(o: Outfit, anim: AnimName, heading: Heading, frame: number, face: { blink?: boolean; open?: boolean } = {}): Canvas {
  const set = o.apron ? 'staff' : 'guest', n = cell(set, anim, heading, frame);
  return memo(`p${o.look.join()}${o.apron ?? ''}w${o.wear ?? 0}|${n}|${face.blink ? 1 : 0}${face.open ? 1 : 0}`, () => {
    const [s, hair, hc, sh, pa, beard, glasses, body] = o.look, before = gaps(), girl = isGirl(o.look), pig = isPig(o.look), skirt = girl && !o.apron && body >= SKIRT, skin = pig ? PIG_SKIN : SKIN[s], hairC = pig ? PIG_SKIN : HAIR_COLOR[hc], wear = o.wear ?? 0, santa = !!(wear & SANTA), hat = santa ? '#c8202c' : SHIRT[(sh + 3) % SHIRT.length], top = santa ? 6 : pig ? 3 : hair;
    const x = (n % PEOPLE[set].cols) * PERSON_W, y = Math.floor(n / PEOPLE[set].cols) * PERSON_H, px = new Uint8ClampedArray(PERSON_W * PERSON_H * 4);
    const put = (layer: string, ...colors: string[]) => { const q = sheet(`${set}-${layer}`); if (q) paintCell(px, q, x, y, PERSON_W, PERSON_H, [undefined, ...colors.map(R)]); };
    const colors = [skin, wear & JACKET ? jacketOf(o.look) : SHIRT[sh], skirt ? TIGHTS : PANTS[pa], '#3a2a24', face.blink ? shade(skin, -0.25) : '#2c2430', face.open ? '#5a1f24' : girl ? mix(skin, '#c2304f', 0.65) : shade(skin, -0.3), body === DRESS ? SHIRT[sh] : PANTS[pa]], figureSheet = sheet(`${set}-body`);
    if (girl && figureSheet) paintCell(px, girlCell(figureSheet, x, y, PERSON_W, PERSON_H, skirt ? (body === DRESS ? 12 : 9) : 0), 0, 0, PERSON_W, PERSON_H, [undefined, ...colors.map(R)]);
    else put('body', ...colors);
    if (o.apron) put('apron', o.apron);
    if (beard) put('beard', hairC);
    if (top !== 3) put(`hair${top}`, hairC, hat, santa ? '#f6f1e6' : shade(hat, -0.25));
    if (pig && figureSheet) { const a = PEOPLE[set].anims[anim]; pigFace(px, figureSheet, x, y, PERSON_W, PERSON_H, a.heads[Math.floor((n - a.at) / a.frames)], R(PIG_SKIN), R(shade(PIG_SKIN, -0.22)), !!(wear & SHADES)); }
    else if (glasses || wear & SHADES) put('glasses', wear & SHADES ? '#08070c' : '#2a2630');
    if (gaps() !== before) return figure(skin, o.apron ? '#1b1c20' : wear & JACKET ? jacketOf(o.look) : SHIRT[sh], PANTS[pa], hairC);
    rim(px, PERSON_W, PERSON_H, 0.48);
    return sprite(PERSON_W, PERSON_H, (_, c) => { const im = c.createImageData(PERSON_W, PERSON_H); im.data.set(px); c.putImageData(im, 0, 0); });
  });
}

/** Black outline of a body, laid on the ground as its shadow. */
export function silhouette(set: 'guest' | 'staff', anim: AnimName, heading: Heading, frame: number): Canvas {
  const n = cell(set, anim, heading, frame), s = sheet(`${set}-body`);
  if (!s) return blank(PERSON_W, PERSON_H);
  return memo(`s${set}${n}`, () => sprite(PERSON_W, PERSON_H, (_, c) => {
    const x0 = (n % PEOPLE[set].cols) * PERSON_W, y0 = Math.floor(n / PEOPLE[set].cols) * PERSON_H, im = c.createImageData(PERSON_W, PERSON_H);
    for (let y = 0; y < PERSON_H; y++) for (let x = 0; x < PERSON_W; x++) if (s.data[(y0 + y) * s.width + x0 + x]) im.data.set([18, 14, 34, 255], (y * PERSON_W + x) * 4);
    c.putImageData(im, 0, 0);
  }));
}
export type DogAnim = keyof typeof DOG.anims;
export function dogSprite(anim: DogAnim, heading: Heading, frame: number, shadow = false): Canvas {
  const a = DOG.anims[anim], n = a.at + heading * a.frames + (frame % a.frames), im = pic('dog');
  if (!im) return blank(DOG.cw, DOG.ch);
  return memo(`dog${n}${shadow}`, () => sprite(DOG.cw, DOG.ch, (_, c) => {
    c.drawImage(im, (n % DOG.cols) * DOG.cw, Math.floor(n / DOG.cols) * DOG.ch, DOG.cw, DOG.ch, 0, 0, DOG.cw, DOG.ch);
    if (shadow) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#120e22'; c.fillRect(0, 0, DOG.cw, DOG.ch); }
  }));
}
/** Where a hand is, in pixels from the feet; `behind` when the body is in front of it. hand 0 is the right one. */
export function handAt(set: 'guest' | 'staff', anim: AnimName, heading: Heading, frame: number, hand: 0 | 1) {
  const [x, y, behind] = PEOPLE[set].hands[cell(set, anim, heading, frame)][hand];
  return { x, y, behind: behind === 1 };
}

/** The face, for menus. */
export function portrait(o: Outfit): Canvas {
  return memo(`f${o.look.join()}${o.apron ?? ''}w${o.wear ?? 0}`, () => sprite(24, 24, (_, c) => c.drawImage(person(o, 'idle', 0, 0), -(FOOT_X - 12), -(FOOT_Y - 51))));
}

/* ---------- things ---------- */

export function thing(name: string): Canvas {
  const [x, y, w, h, , , i] = THINGS[name], im = pic(SHEETS[i]);
  return im ? memo(`t${name}`, () => sprite(w, h, (_, c) => c.drawImage(im, x, y, w, h, 0, 0, w, h))) : blank(w, h);
}

/* ---------- interface icons ---------- */

export const tableIcon = () => memo('tableicon', () => sprite(16, 16, (_, c) => { c.imageSmoothingEnabled = true; const im = thing('table3'); c.drawImage(im, 0, 0, im.width, im.height, 0, 3, 16, 9); }));
export const cup = () => thing('drink0');
export const micIcon = (on: boolean) => memo(`m${on}`, () => outlined(sprite(9, 11, (r) => {
  const c = on ? '#6ff08a' : '#c9ccd8';
  r(3, 0, 3, 6, c); r(1, 4, 1, 3, c); r(7, 4, 1, 3, c); r(2, 7, 5, 1, c); r(4, 8, 1, 2, c); r(2, 10, 5, 1, c);
  if (!on) for (let i = 0; i < 9; i++) r(i, 1 + i, 2, 1, '#ff5f52');
})));

export const noteIcon = (on: boolean) => memo(`note${on}`, () => outlined(sprite(12, 12, (r) => {
  const c = on ? '#ffe57a' : '#c9ccd8';
  r(4, 0, 8, 3, c); r(4, 0, 2, 9, c); r(10, 0, 2, 7, c); r(1, 8, 5, 3, c); r(7, 6, 5, 3, c);
  if (!on) for (let i = 0; i < 12; i++) r(i, i, 2, 1, '#ff5f52');
})));

/** Shouting: a mouth and sound waves. */
export const yellIcon = () => memo('yell', () => outlined(sprite(13, 12, (r) => {
  r(0, 4, 3, 4, '#ff9a5a'); r(3, 3, 2, 6, '#ff9a5a'); r(5, 2, 2, 8, '#ffb84a'); r(7, 1, 1, 10, '#ffe57a');
  r(9, 5, 3, 1, '#ffe57a'); r(9, 2, 1, 1, '#ffe57a'); r(10, 1, 1, 1, '#ffe57a'); r(9, 8, 1, 1, '#ffe57a'); r(10, 9, 1, 1, '#ffe57a'); r(1, 8, 2, 3, '#c9672f');
})));

/** Emil's power bank: a battery with a lightning bolt. */
export const bankIcon = () => memo('bankicon', () => outlined(sprite(8, 12, (r) => {
  r(2, 0, 4, 1, '#c9ccd8'); r(0, 1, 8, 11, '#3a4152'); r(0, 1, 1, 11, '#5b6580');
  r(4, 3, 2, 2, '#ffe57a'); r(3, 5, 2, 1, '#ffe57a'); r(2, 6, 4, 1, '#ffe57a'); r(3, 7, 2, 1, '#ffe57a'); r(2, 8, 2, 2, '#ffe57a');
})));
/** The same one lying on a table. */
export const bankThing = () => memo('bankthing', () => outlined(sprite(6, 8, (r) => {
  r(0, 0, 6, 6, '#3a4152'); r(0, 0, 6, 1, '#5b6580'); r(0, 6, 6, 2, '#232838'); r(1, 2, 3, 1, '#6ff08a');
})));

/** Shown beside people you muted: a speaker with a cross. */
export const mutedIcon = () => memo('muted', () => outlined(sprite(11, 10, (r) => {
  r(0, 3, 3, 4, '#ff8a7a'); r(3, 2, 1, 6, '#ff8a7a'); r(4, 1, 1, 8, '#ff8a7a'); for (let i = 0; i < 4; i++) { r(7 + i, 3 + i, 1, 1, '#ff5f52'); r(10 - i, 3 + i, 1, 1, '#ff5f52'); }
})));

/* ---------- the sign ---------- */

const GLYPHS: Record<string, string[]> = {
  П: ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#'],
  Р: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  О: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  Л: ['..###', '.#..#', '.#..#', '.#..#', '.#..#', '.#..#', '#...#'],
  Е: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  Т: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
};
export const sign = () => memo('sign', () => outlined(sprite(154, 34, (r) => {
  r(0, 0, 154, 34, '#4d3019'); r(2, 2, 150, 30, '#7b4c2b'); for (let y = 8; y < 32; y += 7) r(2, y, 150, 1, '#5b361d');
  [...'ПРОЛЕТ'].forEach((ch, i) => GLYPHS[ch].forEach((row, y) => [...row].forEach((p, x) => {
    if (p === '#') { r(8 + i * 24 + x * 4, 5 + y * 3 + 2, 4, 3, '#3a1f0c'); r(7 + i * 24 + x * 4, 5 + y * 3, 4, 3, y < 3 ? '#ffe28a' : '#ffbf3f'); }
  })));
})));
