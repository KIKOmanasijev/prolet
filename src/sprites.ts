import { WEAR_TIE, WEAR_VEIL } from '../shared/wedding.js';
import type { Dir } from '../shared/world.js';
import { SANTA, JACKET, SHADES } from '../shared/bag.js';
import { CAMO, DRESS, HAIR_COLOR, isGirl, isPig, isPress, jacketOf, PANTS, PIG_SKIN, SHIRT, shirtOf, SKIN, SKIRT, TIGHTS, type Look } from '../shared/look.js';
import { DOG, gaps, have, PEOPLE, pic, PIGS, sheet, SHEETS, THINGS } from './art.js';
import { mix, outlined, shade, sprite, type Canvas } from './canvas.js';
import { girlCell, paintCell, ramp, rgb, rim, type Rgb } from './tint.js';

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
export interface Outfit { look: Look; /** a big belly, only in 3D */ fat?: boolean; /** cargo trousers in camouflage */ camo?: boolean; /** Дедо Мраз: a red coat with fur, a long beard, only in 3D */ claus?: boolean; apron?: string; /** clothes from the bag, see bag.ts */ wear?: number; /** on a moped: its colour */ helmet?: string }

const ramps = new Map<string, Rgb[]>();
const R = (hex: string) => { let r = ramps.get(hex); if (!r) ramps.set(hex, (r = ramp(hex))); return r; };

export function cell(set: 'guest' | 'staff', anim: AnimName, heading: Heading, frame: number) {
  // Not every move is drawn with an apron: whoever runs in one walks quickly, everything else is standing
  const { anims } = PEOPLE[set] as { anims: Partial<Record<AnimName, { at: number; frames: number; heads: number[] }>> }, a = anims[anim] ?? (anim === 'run' ? anims.walk : undefined) ?? anims.idle!;
  let h = a.heads.indexOf(heading);
  if (h < 0) h = a.heads.reduce((best, q, i) => (Math.min((q - heading + 8) % 8, (heading - q + 8) % 8) < Math.min((a.heads[best] - heading + 8) % 8, (heading - a.heads[best] + 8) % 8) ? i : best), 0);
  return a.at + h * a.frames + (frame % a.frames);
}

/** The point of its picture somebody stands on. */
export const footOf = (o: Outfit): [number, number] => (isPig(o.look) ? [PIGS.ax, PIGS.ay] : [FOOT_X, FOOT_Y]);
/** Which picture of the pig; its legs are short, so they move twice as fast as ours. */
function pigCell(anim: AnimName, heading: Heading, frame: number, open = false) {
  const a = PIGS.anims[anim === 'walk' || anim === 'run' || anim === 'sip' || anim === 'lower' ? anim : /^(sit|talk|type)$/.test(anim) ? (open ? 'sittalk' : 'sit') : open ? 'talk' : 'idle'], f = open ? 0 : anim === 'walk' || anim === 'run' ? frame * 2 : frame;
  return a.at + heading * a.frames + (f % a.frames);
}
function pigPicture(o: Outfit, n: number, blink: boolean, shadow = false): Canvas {
  const { cw, ch, ax, ay, cols } = PIGS, wear = o.wear ?? 0;
  return memo(`pig${n}${wear}${wear & JACKET ? jacketOf(o.look) : ''}${blink}${shadow}`, () => {
    const s = sheet('guest-pig'), px = new Uint8ClampedArray(cw * ch * 4), [cx, cy, , lx, ly, l, rx, ry, r] = PIGS.spots[n]; if (!s) return blank(cw, ch);
    const dot = (x: number, y: number, c: string) => { const q = rgb(c); x += ax; y += ay; if (x >= 0 && y >= 0 && x < cw && y < ch) px.set([...q, 255], (y * cw + x) * 4); };
    paintCell(px, s, (n % cols) * cw, Math.floor(n / cols) * ch, cw, ch, [undefined, PIG_SKIN, wear & JACKET ? jacketOf(o.look) : PIG_SKIN, '#6d4c48', '#dd8793', blink ? shade(PIG_SKIN, -0.25) : '#1d1418'].map((c) => c && R(c)) as (Rgb[] | undefined)[]);
    if (wear & SHADES) for (const [x, y, on] of [[lx, ly, l], [rx, ry, r]]) if (on) for (let i = -1; i < 2; i++) for (let j = -1; j < 1; j++) dot(x + i, y + j, '#08070c');
    if (wear & SANTA) { for (let i = -4; i < 5; i++) for (let j = 0; j < 2; j++) dot(cx + i, cy + j, '#f6f1e6'); for (let j = 1; j < 7; j++) for (let i = -4 + Math.floor(j * 0.8); i < 5 - Math.floor(j * 0.5); i++) dot(cx + i, cy - j, i < 0 ? '#a01a24' : '#c8202c'); dot(cx + 2, cy - 7, '#f6f1e6'); dot(cx + 3, cy - 7, '#f6f1e6'); dot(cx + 3, cy - 6, '#f6f1e6'); }
    if (shadow) { for (let i = 0; i < px.length; i += 4) if (px[i + 3]) px.set([18, 14, 34], i); } else rim(px, cw, ch, 0.48);
    return sprite(cw, ch, (_, c) => { const im = c.createImageData(cw, ch); im.data.set(px); c.putImageData(im, 0, 0); });
  });
}

const VKR = ['10101010111', '10101100101', '10101100110', '01001010101'];
/** Three letters across the chest or the back, wherever this picture has the shirt. */
function letters(px: Uint8ClampedArray, shirt: (i: number, j: number) => boolean) {
  const wide = (j: number) => { let a = -1, b = -1; for (let i = 0; i < PERSON_W; i++) if (shirt(i, j)) { if (a < 0) a = i; b = i; } return [a, b, b - a] as const; };
  let top = 0; while (top < PERSON_H && wide(top)[2] < 9) top++; const [a, b] = wide(top + 2), left = Math.round((a + b) / 2 - 5);
  VKR.forEach((row, j) => [...row].forEach((on, i) => { const u = left + i, v = top + 4 + j; if (on === '1' && v < PERSON_H && shirt(u, v)) px.set([244, 244, 240], (v * PERSON_W + u) * 4); }));
}

export function person(o: Outfit, anim: AnimName, heading: Heading, frame: number, face: { blink?: boolean; open?: boolean } = {}): Canvas {
  if (isPig(o.look)) return pigPicture(o, pigCell(anim, heading, frame, face.open), !!face.blink);
  const set = o.apron ? 'staff' : 'guest', n = cell(set, anim, heading, frame);
  return memo(`p${o.look.join()}${o.apron ?? ''}${o.camo ? 'c' : ''}w${o.wear ?? 0}|${n}|${face.blink ? 1 : 0}${face.open ? 1 : 0}`, () => {
    const [s, hair, hc, sh, pa, beard, glasses, body] = o.look, before = gaps(), girl = isGirl(o.look), skirt = girl && !o.apron && body >= SKIRT, skin = SKIN[s], hairC = HAIR_COLOR[hc], wear = o.wear ?? 0, santa = !!(wear & SANTA), hat = santa ? '#c8202c' : SHIRT[(sh + 3) % SHIRT.length], top = santa ? 6 : hair;
    const x = (n % PEOPLE[set].cols) * PERSON_W, y = Math.floor(n / PEOPLE[set].cols) * PERSON_H, px = new Uint8ClampedArray(PERSON_W * PERSON_H * 4);
    const put = (layer: string, ...colors: string[]) => { const q = sheet(`${set}-${layer}`); if (q) paintCell(px, q, x, y, PERSON_W, PERSON_H, [undefined, ...colors.map(R)]); };
    const colors = [skin, wear & JACKET ? jacketOf(o.look) : shirtOf(o.look), skirt ? TIGHTS : PANTS[pa], '#3a2a24', face.blink ? shade(skin, -0.25) : '#2c2430', face.open ? '#5a1f24' : girl ? mix(skin, '#c2304f', 0.65) : shade(skin, -0.3), body === DRESS ? SHIRT[sh] : PANTS[pa]], figureSheet = sheet(`${set}-body`);
    if (girl && figureSheet) paintCell(px, girlCell(figureSheet, x, y, PERSON_W, PERSON_H, skirt ? (body === DRESS ? 12 : 9) : 0), 0, 0, PERSON_W, PERSON_H, [undefined, ...colors.map(R)]);
    else put('body', ...colors);
    if (o.camo && figureSheet) for (let j = 0; j < PERSON_H; j++) for (let i = 0; i < PERSON_W; i++) { // patches of three by two pixels
      const v = figureSheet.data[((y + j) * figureSheet.width + x + i) * figureSheet.step]; if (v >> 5 !== 3) continue;
      const a = Math.floor((i + (j >> 1) % 2) / 3), b = j >> 1, q = R(CAMO[(a * 7 + b * 5 + ((a * b) % 3)) % CAMO.length])[v & 31]; px.set(q, (j * PERSON_W + i) * 4);
    }
    if (isPress(o.look) && !o.apron && figureSheet && (heading === 0 || heading === 4)) letters(px, (i, j) => figureSheet.data[((y + j) * figureSheet.width + x + i) * figureSheet.step] >> 5 === 2);
    if (o.apron) put('apron', o.apron);
    if (beard) put('beard', hairC);
    if (top !== 3) put(`hair${top}`, hairC, hat, santa ? '#f6f1e6' : shade(hat, -0.25));
    if (glasses || wear & SHADES) put('glasses', wear & SHADES ? '#08070c' : '#2a2630');
    if (wear & (WEAR_VEIL | WEAR_TIE)) festive2d(px, heading, wear);
    if (gaps() !== before) return figure(skin, o.apron ? '#1b1c20' : wear & JACKET ? jacketOf(o.look) : shirtOf(o.look), PANTS[pa], hairC);
    rim(px, PERSON_W, PERSON_H, 0.48);
    return sprite(PERSON_W, PERSON_H, (_, c) => { const im = c.createImageData(PERSON_W, PERSON_H); im.data.set(px); c.putImageData(im, 0, 0); });
  });
}

/** A veil with flowers, or a bow tie, painted onto a figure of the map view wherever its head is. */
function festive2d(px: Uint8ClampedArray, heading: Heading, wear: number) {
  const W = PERSON_W, on = (x: number, y: number) => px[(y * W + x) * 4 + 3] > 0; let top = 0; const row = (y: number) => { let a = -1, b = -1; for (let x = 0; x < W; x++) if (on(x, y)) { if (a < 0) a = x; b = x; } return [a, b]; };
  while (top < PERSON_H - 24 && row(top)[1] - row(top)[0] < 4) top++; if (top >= PERSON_H - 24) return; const [a, b] = row(top + 6), mid = (a + b) / 2, side = Math.sin((heading * Math.PI) / 4), back = Math.cos((heading * Math.PI) / 4) < -0.3;
  const dot = (x: number, y: number, c: Rgb, k = 1) => { x = Math.round(x); if (x < 0 || y < 0 || x >= W || y >= PERSON_H) return; const i = (y * W + x) * 4, was = px[i + 3] ? k : 1; for (let q = 0; q < 3; q++) px[i + q] = px[i + q] * (1 - was) + c[q] * was; px[i + 3] = 255; }, white: Rgb = [250, 248, 252], shade_: Rgb = [214, 212, 228];
  if (wear & WEAR_VEIL) {
    for (let y = 1; y < 25; y++) { const wide = y / 9; for (let x = a - 1 - wide; x <= b + 1 + wide; x++) { const u = (x - mid) / ((b - a) / 2 + 1 + wide); if (back || (side && u * -side > 0.35) || (!side && Math.abs(u) > 0.86) || y < 3) if (y > 2 || Math.abs(u) < 0.8) dot(x, top + y, (Math.round(x) + y) % 5 ? white : shade_, back ? 0.82 : 0.9); } }
    if (!back) for (const [u, c] of [[-0.6, [255, 143, 182]], [-0.2, [255, 255, 255]], [0.2, [255, 143, 182]], [0.6, [255, 224, 122]]] as [number, Rgb][]) for (const j of [1, 2]) dot(mid + u * ((b - a) / 2), top + j, c);
  }
  if (wear & WEAR_TIE && !back) { const y = top + 16, x = mid + side * 2.5; for (const [i, j] of [[-3, -1], [-3, 0], [-3, 1], [-2, 0], [-2, -1], [-2, 1], [2, 0], [2, -1], [2, 1], [3, -1], [3, 0], [3, 1], [-1, 0], [1, 0]]) dot(x + i, y + j, [24, 22, 34]); dot(x, y, [190, 40, 60]); }
}
/** A helmet on the head of somebody who sits at x, y in the map view. */
export function helmet2d(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, o: Outfit, heading: Heading, x: number, y: number) {
  const [dx, dy] = isPig(o.look) ? [0, -30] : [0, -41], face = [0, 1, 1, 1, 0, -1, -1, -1][heading], front = heading !== 4 && heading !== 3 && heading !== 5; x += dx; y += dy;
  c.fillStyle = '#120e22'; c.beginPath(); c.ellipse(x, y, 7.6, 7.2, 0, Math.PI, Math.PI * 2); c.lineTo(x + 7.6, y + 3); c.lineTo(x - 7.6, y + 3); c.fill();
  c.fillStyle = o.helmet!; c.beginPath(); c.ellipse(x, y, 6.6, 6.2, 0, Math.PI, Math.PI * 2); c.lineTo(x + 6.6, y + 2); c.lineTo(x - 6.6, y + 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 3, y - 5, 3, 1.5);
  if (front) { c.fillStyle = '#11161b'; c.fillRect(x - 4 + face * 3.4, y + 0.5, face ? 6.5 : 8, 2.5); }
}

/** Black outline of a body, laid on the ground as its shadow. */
export function silhouette(o: Outfit, anim: AnimName, heading: Heading, frame: number): Canvas {
  if (isPig(o.look)) return pigPicture(o, pigCell(anim, heading, frame), false, true);
  const set = o.apron ? 'staff' : 'guest', n = cell(set, anim, heading, frame), s = sheet(`${set}-body`);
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
export function handAt(o: Outfit, anim: AnimName, heading: Heading, frame: number, hand: 0 | 1) {
  if (isPig(o.look)) { const s = PIGS.spots[pigCell(anim, heading, frame)]; return { x: s[9], y: s[10], behind: !s[11] }; } // in its mouth
  const set = o.apron ? 'staff' : 'guest', [x, y, behind] = PEOPLE[set].hands[cell(set, anim, heading, frame)][hand];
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

/** A car of the map view in its paint: magenta in the picture is where the paint goes. */
export function auto(name: string, paint: string | undefined): Canvas {
  const im = thing(name); if (!paint || !have('autos')) return im;
  return memo(`t${name}${paint}`, () => sprite(im.width, im.height, (_, c) => {
    c.drawImage(im, 0, 0); const d = c.getImageData(0, 0, im.width, im.height), p = d.data, [r, g, b] = [1, 3, 5].map((i) => parseInt(paint.slice(i, i + 2), 16) / 255);
    for (let i = 0; i < p.length; i += 4) { const q = Math.max(0, Math.min(p[i], p[i + 2]) - p[i + 1]); if (q) { p[i] += q * (r - 1); p[i + 1] += q * g; p[i + 2] += q * (b - 1); } }
    c.putImageData(d, 0, 0);
  }));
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

/** Jump: up, off the ground; at the wheel the same button is the handbrake. */
export const jumpIcon = () => memo('jump', () => outlined(sprite(12, 12, (r) => {
  r(5, 0, 2, 9, '#ffe57a'); r(4, 1, 4, 1, '#ffe57a'); r(3, 2, 6, 1, '#ffe57a'); r(2, 3, 8, 1, '#ffe57a'); r(1, 4, 10, 1, '#ffb84a'); r(5, 5, 2, 4, '#ffb84a'); r(1, 10, 10, 2, '#8fdc85');
})));
export const brakeIcon = () => memo('brake', () => outlined(sprite(12, 12, (r) => {
  r(3, 0, 6, 1, '#ff5f52'); r(1, 1, 10, 10, '#ff5f52'); r(0, 3, 12, 6, '#ff5f52'); r(3, 11, 6, 1, '#c9372f'); r(4, 2, 5, 1, '#ffffff'); r(4, 2, 2, 8, '#ffffff'); r(8, 3, 1, 2, '#ffffff'); r(4, 5, 5, 1, '#ffffff');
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
