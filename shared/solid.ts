/**
 * What stops a body on foot, by its real shape: a body is a round thing half a metre wide, fences are as thin as they look, corners are
 * round to walk around, and a car is a box that stands at any angle. Whoever walks into something at a slant slides along it.
 * The map of closed squares (blocked() in world.ts) stays what everybody uses who looks for a way.
 */
import { sizeOf } from './cars.js';
import { flag, Sectors, spot } from './grid.js';
import { HOUSE_ID } from './greenhub.js';
import { BEYOND } from './paunov.js';
import { SOUTH_BUILDINGS } from './south.js';
import { touching, up } from './ponikva.js';
import { bumps, STATION_ID } from './station.js';
import { apart, near, railAt } from './tops.js';
import { BUILDINGS, idx, inMap, OX, OY, T, type Pt, type World } from './world.js';

export const BODY_R = 0.28;
type Box = { x: number; y: number; a: number; color?: number };
/** Out of it: how deep, and which way. */
interface Push { deep: number; x: number; y: number }

/** What stands inside a closed square and is smaller than it: a box with round corners. A round table is a corner and nothing else. */
interface Piece { x0: number; y0: number; x1: number; y1: number; r: number }
const pieces = new WeakMap<World, Map<number, Piece[]>>();
function piecesOf(world: World) {
  let all = pieces.get(world); if (all) return all; pieces.set(world, (all = new Map()));
  const put = (x0: number, y0: number, x1: number, y1: number, r = 0.04) => {
    if (!flag(world.walking, idx(Math.floor((x0 + x1) / 2), Math.floor((y0 + y1) / 2)))) return; // not there
    const p = { x0: x0 + r, y0: y0 + r, x1: x1 - r, y1: y1 - r, r }; for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) { const k = idx(x, y); (all!.get(k) ?? all!.set(k, []).get(k)!).push(p); }
  };
  for (const t of world.tables) {
    if (!t.w || !t.h || t.turn !== undefined) continue; const [dx, dy] = t.cafe ? [0.1, 0.06] : t.look === 'booth' ? [0.04, 0.06] : t.look === 'high' ? [0.02, 0.02] : [0.03, 0.05];
    if (t.look === 'round') put(t.x + 0.03, t.y + 0.03, t.x + 0.97, t.y + 0.97, 0.47); else if (t.look === 'ledge') put(t.x - 0.16, t.y + 0.03, t.x + t.w + 0.16, t.y + 0.62); else put(t.x + dx, t.y + dy, t.x + t.w - dx, t.y + t.h - dy);
  }
  // The bar with everything behind it, and the shelves with beer
  put(OX + 3.75, OY + 1.35, OX + 6.97, OY + 7.95); put(OX + 13.56, OY + 4, OX + 14, OY + 8, 0.02);
  return all;
}
/** 1: closed as a whole, 2: only for the fences on it, 3: only for the furniture on it. */
const kinds = new WeakMap<World, Sectors>();
function kindOf(world: World, tx: number, ty: number) {
  if (up(tx)) return 0;
  if (!inMap(tx, ty)) return 1; const k = idx(tx, ty); if (!flag(world.walking, k)) return 0;
  let sectors = kinds.get(world); if (!sectors) kinds.set(world, (sectors = new Sectors(() => {}))); const all = sectors.at(tx, ty), i = spot(tx, ty); if (all[i]) return all[i]; // remembered one by one
  const t = world.tiles[k]; if (t !== T.Wall && t !== T.Building && piecesOf(world).has(k)) return (all[i] = 3);
  const r = t === T.Building || t === T.Wall || t === T.Water || t === T.Bank ? null : railAt(tx + 0.5, ty + 0.5);
  return (all[i] = r && apart(r, tx + 0.5, ty + 0.5) <= 0.75 + r.half ? 2 : 1);
}
/** Closed because of a fence and nothing else. */
export const fenced = (world: World, tx: number, ty: number) => kindOf(world, tx, ty) === 2;
const hash = (x: number, y: number) => Math.floor(x / 4) + 65536 * Math.floor(y / 4);

/** The true outlines of the houses. Their squares leave out a strip along every slanted wall. One can go into the police station, the gym and Green Hub, so those have walls of their own; the low row of the arcade carries a gallery, see galleryEdge in steps.ts. */
export const OUTLINES: Pt[][] = [...BUILDINGS.filter((b) => b[3] !== STATION_ID && b[3] !== HOUSE_ID && !b[3]?.startsWith('gtc-front')).map((b) => b[2]), ...[...BEYOND, ...SOUTH_BUILDINGS.filter((b) => b[0] !== 'premium')].map((b) => b[1])].map((p) => p.map(([x, y]): Pt => [x + OX, y + OY]));
export function within(x: number, y: number, p: Pt[]) {
  let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; } return r;
}
interface Edge { ax: number; ay: number; bx: number; by: number; house: Pt[] }
/** Which houses reach into a square of 64 metres, and the walls near every spot of it: worked out where somebody is, not for the whole town. */
let blocks: Map<number, Pt[][]> | null = null; const edges = new Map<number, Map<number, Edge[]>>(), ROOM = 1.5, big = (v: number) => Math.floor(v / 64);
/** The houses that reach into the square of this spot, or within `room` metres of it. */
export function housesIn(i: number, j: number): Pt[][] {
  if (!blocks) { blocks = new Map(); for (const p of OUTLINES) { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); for (let i = big(Math.min(...xs) - 8); i <= big(Math.max(...xs) + 8); i++) for (let j = big(Math.min(...ys) - 8); j <= big(Math.max(...ys) + 8); j++) { const k = i + 65536 * j, l = blocks.get(k); if (l) l.push(p); else blocks.set(k, [p]); } } }
  return blocks.get(i + 65536 * j) ?? [];
}
function edgesAt(x: number, y: number) {
  const I = big(x), J = big(y), at = I + 65536 * J; let here = edges.get(at);
  if (!here) {
    edges.set(at, (here = new Map())); for (const p of housesIn(I, J)) p.forEach(([ax, ay], n) => {
      const [bx, by] = p[(n + 1) % p.length], e = { ax, ay, bx, by, house: p };
      for (let i = Math.max(I * 16, Math.floor((Math.min(ax, bx) - ROOM) / 4)); i <= Math.min(I * 16 + 15, Math.floor((Math.max(ax, bx) + ROOM) / 4)); i++) for (let j = Math.max(J * 16, Math.floor((Math.min(ay, by) - ROOM) / 4)); j <= Math.min(J * 16 + 15, Math.floor((Math.max(ay, by) + ROOM) / 4)); j++) { const k = i + 65536 * j, l = here!.get(k); if (l) l.push(e); else here!.set(k, [e]); }
    });
  }
  return here.get(hash(x, y));
}
/** Out of the house a body is in or touches, by its nearest wall. */
function outOf(x: number, y: number, r: number): Push | null {
  const all = edgesAt(x, y); if (!all) return null; const least = new Map<Pt[], { d: number; dx: number; dy: number; e: Edge }>();
  for (const e of all) { const ex = e.bx - e.ax, ey = e.by - e.ay, t = Math.max(0, Math.min(1, ((x - e.ax) * ex + (y - e.ay) * ey) / (ex * ex + ey * ey || 1))), dx = x - e.ax - ex * t, dy = y - e.ay - ey * t, d = Math.hypot(dx, dy), b = least.get(e.house); if (d < 1.5 && (!b || d < b.d)) least.set(e.house, { d, dx, dy, e }); }
  let best: Push | null = null;
  for (const [house, { d, dx, dy }] of least) { const s = within(x, y, house) ? -1 : 1, deep = r - s * d; if (deep > 1e-4 && d > 1e-6 && (!best || deep > best.deep)) best = { deep, x: (dx / d) * s, y: (dy / d) * s }; }
  return best;
}
/** Would a body here be partly in a house? */
export const housed = (x: number, y: number) => (outOf(x, y, BODY_R)?.deep ?? 0) > 0.03;

/** The deepest thing a body at this spot is in. */
function worst(world: World, x: number, y: number, cars: Iterable<Box>, houses = true, r = BODY_R): Push | null {
  let best: Push | null = null; const take = (deep: number, nx: number, ny: number) => { if (deep > 1e-4 && (!best || deep > best.deep)) best = { deep, x: nx, y: ny }; };
  for (let ty = Math.floor(y - r); ty <= Math.floor(y + r); ty++) for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) {
    if (kindOf(world, tx, ty) !== 1) {
      for (const p of (inMap(tx, ty) && piecesOf(world).get(idx(tx, ty))) || []) {
        const dx = x - Math.max(p.x0, Math.min(p.x1, x)), dy = y - Math.max(p.y0, Math.min(p.y1, y)), d = Math.hypot(dx, dy);
        if (d > 1e-6) take(r + p.r - d, dx / d, dy / d);
        else { const [e, nx, ny] = [[x - p.x0, -1, 0], [p.x1 - x, 1, 0], [y - p.y0, 0, -1], [p.y1 - y, 0, 1]].reduce((a, b) => (b[0] < a[0] ? b : a)); take(e + r + p.r, nx, ny); }
      }
      continue;
    } const px = Math.max(tx, Math.min(tx + 1, x)), py = Math.max(ty, Math.min(ty + 1, y)), dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
    if (d > 0) take(r - d, dx / d, dy / d);
    else { // in the middle of it: to the nearest open side
      let least = 9, nx = 0, ny = 0; for (const [a, b, e] of [[-1, 0, x - tx], [1, 0, tx + 1 - x], [0, -1, y - ty], [0, 1, ty + 1 - y]]) if (e < least && kindOf(world, tx + a, ty + b) !== 1) { least = e; nx = a; ny = b; }
      if (least < 9) take(least + r, nx, ny);
    }
  }
  for (const f of near.get(hash(x, y)) ?? []) {
    const ex = f.bx - f.ax, ey = f.by - f.ay, t = Math.max(0, Math.min(1, ((x - f.ax) * ex + (y - f.ay) * ey) / (ex * ex + ey * ey || 1))), px = f.ax + ex * t, py = f.ay + ey * t, dx = x - px, dy = y - py, d = Math.hypot(dx, dy), deep = r + f.half - d;
    if (deep <= 1e-4 || !fenced(world, Math.floor(px), Math.floor(py))) continue; // an open gate, or somebody else's wall
    if (d > 1e-6) take(deep, dx / d, dy / d); else { const l = Math.hypot(ex, ey) || 1; take(deep, ey / l, -ex / l); }
  }
  if (up(x)) { const p = touching(x, y, r); if (p) take(p.deep, p.x, p.y); } else { const c = world.footprints.contact(x, y); if (c) { const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy); if (d) take(d, dx / d, dy / d); } }
  if (houses) { const h = outOf(x, y, r); if (h) take(h.deep, h.x, h.y); }
  for (const c of cars) {
    if (Math.abs(c.x - x) > 3.2 || Math.abs(c.y - y) > 3.2) continue; const s = Math.sin(c.a), k = Math.cos(c.a), dx = x - c.x, dy = y - c.y, along = dx * s - dy * k, side = dx * k + dy * s, round = 0.25, half = sizeOf(c.color), l = half.l - round, w = half.w - round, R = r + round;
    const u = along - Math.max(-l, Math.min(l, along)), v = side - Math.max(-w, Math.min(w, side)), d = Math.hypot(u, v); let nu: number, nv: number, deep: number;
    if (d > 1e-6) { deep = R - d; nu = u / d; nv = v / d; } else { const a = l - Math.abs(along), b = w - Math.abs(side); if (a < b) { nu = along < 0 ? -1 : 1; nv = 0; deep = a + R; } else { nu = 0; nv = side < 0 ? -1 : 1; deep = b + R; } }
    take(deep, nu * s + nv * k, -nu * k + nv * s);
  }
  return best;
}
/** Does something stop a body here? slack: how much of it may be in there. */
export const stuck = (world: World, x: number, y: number, cars: Iterable<Box> = [], slack = 0.03, houses = true) => (!up(x) && (!inMap(Math.floor(x), Math.floor(y)) || bumps(x, y - 0.15))) || (worst(world, x, y, cars, houses)?.deep ?? 0) > slack;

/** From a spot by dx, dy, along whatever is in the way. Cars that drove over the spot already do not hold anybody, and neither does a house somebody stands in from before. */
export function glide(world: World, x: number, y: number, dx: number, dy: number, cars: Iterable<Box> = []) {
  const close = [...cars].filter((c) => Math.abs(c.x - x) < 6 && Math.abs(c.y - y) < 6 && !((worst0(c, x, y)) > 0.3)), n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.12)), houses = (outOf(x, y, BODY_R)?.deep ?? 0) < BODY_R;
  for (let i = 0; i < n; i++) {
    const ox = x, oy = y; x += dx / n; y += dy / n;
    for (let pass = 0; pass < 6; pass++) { const p = worst(world, x, y, close, houses); if (!p) break; x += p.x * (p.deep + 1e-5); y += p.y * (p.deep + 1e-5); }
    // Too narrow, or a door of the station: along one side only, or not at all
    if (stuck(world, x, y, close, 0.03, houses) && !stuck(world, ox, oy, close, 0.03, houses)) { const tx = ox + dx / n, ty = oy + dy / n; if (!stuck(world, tx, oy, close, 1e-3, houses)) { x = tx; y = oy; } else if (!stuck(world, ox, ty, close, 1e-3, houses)) { x = ox; y = ty; } else { x = ox; y = oy; } }
    if (Math.hypot(x - ox, y - oy) > 0.5) { if (n > 1 || stuck(world, x, y, close, 0.03, houses)) return { x: ox, y: oy }; } // thrown out of something, not walked
  }
  return { x, y };
}
/** How far a spot is inside a car, without the body around it. */
function worst0(c: Box, x: number, y: number) { const dx = x - c.x, dy = y - c.y, half = sizeOf(c.color); return Math.min(half.l - Math.abs(dx * Math.sin(c.a) - dy * Math.cos(c.a)), half.w - Math.abs(dx * Math.cos(c.a) + dy * Math.sin(c.a))); }
