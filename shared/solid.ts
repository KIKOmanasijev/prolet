/**
 * What stops a body on foot, by its real shape: a body is a round thing half a metre wide, fences are as thin as they look, corners are
 * round to walk around, and a car is a box that stands at any angle. Whoever walks into something at a slant slides along it.
 * The map of closed squares (blocked() in world.ts) stays what everybody uses who looks for a way.
 */
import { HALF } from './cars.js';
import { bumps } from './station.js';
import { apart, near, railAt } from './tops.js';
import { idx, inMap, T, type World } from './world.js';

export const BODY_R = 0.28;
type Box = { x: number; y: number; a: number };
/** Out of it: how deep, and which way. */
interface Push { deep: number; x: number; y: number }

/** 1: closed as a whole, 2: only for the fences on it. */
const kinds = new WeakMap<World, Uint8Array>();
function kindOf(world: World, tx: number, ty: number) {
  if (!inMap(tx, ty)) return 1; const k = idx(tx, ty); if (!world.walking[k]) return 0;
  let all = kinds.get(world); if (!all) kinds.set(world, (all = new Uint8Array(world.walking.length))); if (all[k]) return all[k];
  const t = world.tiles[k], r = t === T.Building || t === T.Wall || t === T.Water || t === T.Bank ? null : railAt(tx + 0.5, ty + 0.5);
  return (all[k] = r && apart(r, tx + 0.5, ty + 0.5) <= 0.75 + r.half ? 2 : 1);
}
/** Closed because of a fence and nothing else. */
export const fenced = (world: World, tx: number, ty: number) => kindOf(world, tx, ty) === 2;
const hash = (x: number, y: number) => Math.floor(x / 4) + 65536 * Math.floor(y / 4);

/** The deepest thing a body at this spot is in. */
function worst(world: World, x: number, y: number, cars: Iterable<Box>, r = BODY_R): Push | null {
  let best: Push | null = null; const take = (deep: number, nx: number, ny: number) => { if (deep > 1e-4 && (!best || deep > best.deep)) best = { deep, x: nx, y: ny }; };
  for (let ty = Math.floor(y - r); ty <= Math.floor(y + r); ty++) for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) {
    if (kindOf(world, tx, ty) !== 1) continue; const px = Math.max(tx, Math.min(tx + 1, x)), py = Math.max(ty, Math.min(ty + 1, y)), dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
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
  { const c = world.footprints.contact(x, y); if (c) { const dx = c.x - x, dy = c.y - y, d = Math.hypot(dx, dy); if (d) take(d, dx / d, dy / d); } }
  for (const c of cars) {
    if (Math.abs(c.x - x) > 3.2 || Math.abs(c.y - y) > 3.2) continue; const s = Math.sin(c.a), k = Math.cos(c.a), dx = x - c.x, dy = y - c.y, along = dx * s - dy * k, side = dx * k + dy * s, round = 0.25, l = HALF.l - round, w = HALF.w - round, R = r + round;
    const u = along - Math.max(-l, Math.min(l, along)), v = side - Math.max(-w, Math.min(w, side)), d = Math.hypot(u, v); let nu: number, nv: number, deep: number;
    if (d > 1e-6) { deep = R - d; nu = u / d; nv = v / d; } else { const a = l - Math.abs(along), b = w - Math.abs(side); if (a < b) { nu = along < 0 ? -1 : 1; nv = 0; deep = a + R; } else { nu = 0; nv = side < 0 ? -1 : 1; deep = b + R; } }
    take(deep, nu * s + nv * k, -nu * k + nv * s);
  }
  return best;
}
/** Does something stop a body here? slack: how much of it may be in there. */
export const stuck = (world: World, x: number, y: number, cars: Iterable<Box> = [], slack = 0.03) => !inMap(Math.floor(x), Math.floor(y)) || bumps(x, y - 0.15) || (worst(world, x, y, cars)?.deep ?? 0) > slack;

/** From a spot by dx, dy, along whatever is in the way. Cars that drove over the spot already do not hold anybody. */
export function glide(world: World, x: number, y: number, dx: number, dy: number, cars: Iterable<Box> = []) {
  const close = [...cars].filter((c) => Math.abs(c.x - x) < 6 && Math.abs(c.y - y) < 6 && !((worst0(c, x, y)) > 0.3)), n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.12));
  for (let i = 0; i < n; i++) {
    const ox = x, oy = y; x += dx / n; y += dy / n;
    for (let pass = 0; pass < 6; pass++) { const p = worst(world, x, y, close); if (!p) break; x += p.x * (p.deep + 1e-5); y += p.y * (p.deep + 1e-5); }
    // Too narrow, or a door of the station: along one side only, or not at all
    if (stuck(world, x, y, close) && !stuck(world, ox, oy, close)) { const tx = ox + dx / n, ty = oy + dy / n; if (!stuck(world, tx, oy, close, 1e-3)) { x = tx; y = oy; } else if (!stuck(world, ox, ty, close, 1e-3)) { x = ox; y = ty; } else { x = ox; y = oy; } }
    if (Math.hypot(x - ox, y - oy) > 0.5) { if (n > 1 || stuck(world, x, y, close)) return { x: ox, y: oy }; } // thrown out of something, not walked
  }
  return { x, y };
}
/** How far a spot is inside a car, without the body around it. */
function worst0(c: Box, x: number, y: number) { const dx = x - c.x, dy = y - c.y; return Math.min(HALF.l - Math.abs(dx * Math.sin(c.a) - dy * Math.cos(c.a)), HALF.w - Math.abs(dx * Math.cos(c.a) + dy * Math.sin(c.a))); }
