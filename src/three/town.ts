/** Every building of the town, made from its real outline and its description in shared/looks.ts. Prolet itself is in bar.ts. */
import * as THREE from 'three';
import { BUILDINGS, OX, OY, type Pt } from '../../shared/world.js';
import { lookOf, NAMES, type Name } from '../../shared/looks.js';
import { BEYOND } from '../../shared/paunov.js';
import { REAR, STATION_ID } from '../../shared/station.js';
import { SIGNS } from '../../shared/town.js';
import { breath, drawn, surface } from './assets.js';
import { Builder, Side, sides } from './facade.js';
import { corners } from './corners.js';
import { culture, mast } from './landmarks.js';
import { heightAt } from '../../shared/heights.js';
import { floorOf, levelled } from './land.js';
import { ON_TERRACE } from '../../shared/centre.js';
import { maalo } from './maalo.js';
import { paunov } from './paunov.js';
import { front } from './front.js';
import { makeHub } from './greenhub-inside.js';
import { greenhub, greenSign } from './greenhub.js';
import { innoverse } from './innoverse.js';
import { vlahov } from './vlahov.js';
import { steps } from './steps.js';
import { walk } from './walk.js';
import { Shape, type V3 } from './shape.js';

export interface Lit { material: THREE.MeshStandardMaterial; day: number; night: number }
const CULTURE = 'w37879846', GREENHUB = 'w1046995284';

/** The materials of all houses in the order of Builder.finish, for those that are built later (south.ts). */
export const HOUSES: THREE.Material[] = [];
/** How far around the player the houses stand before the game opens; the others follow while one already walks. */
export const NEAR = 150;
/** Where somebody is, and how far they see. */
export interface Reach { x: number; y: number; reach: number }
const away = (p: Pt[], at: { x: number; y: number }) => Math.min(...p.map(([x, y]) => Math.hypot(x + OX - at.x, y + OY - at.y)));
/** From a spot to the nearest wall of an outline. */
const beside = (p: Pt[], x: number, y: number) => Math.min(...p.map(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)); return Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y); }));

/** at: where the player is. Without it everything is built at once; with it `rest` makes what is farther away, in pieces of a few houses, nearest first, and only what `who` can reach: the others wait until somebody comes closer. */
export async function makeTown(lit: Lit[], quick: boolean, at?: { x: number; y: number }) {
  const group = new THREE.Group(), near = (p: Pt[]) => !at || away(p, at) < NEAR;
  const all: Pt[][] = [...BUILDINGS.map((h) => h[2]), ...BEYOND.map((h) => h[1])], here = new Set(all.filter(near));
  // A name goes up together with the house it hangs on
  const names = new Map<Pt[], Name[]>(); for (const s of NAMES) { let best = all[0], d = Infinity; for (const p of all) { if (Math.abs(p[0][0] - s.x) > 120 || Math.abs(p[0][1] - s.y) > 120) continue; const q = beside(p, s.x, s.y); if (q < d) { d = q; best = p; } } const l = names.get(best); if (l) l.push(s); else names.set(best, [s]); }
  const stage = (these: Set<Pt[]>, first: boolean, slow: () => Promise<void>) => houses(lit, quick, these, [...these].flatMap((p) => names.get(p) ?? []), first, slow);
  group.add(...await stage(here, true, breath));
  let later = all.filter((p) => !here.has(p)); const LOT = 45;
  /** Each with its own pause between the houses. */
  async function* rest(slow: () => Promise<void>, who: () => Reach) {
    while (later.length) {
      const w = who(), lot = later.map((p) => ({ p, d: away(p, w) })).filter((h) => h.d < w.reach).sort((a, b) => a.d - b.d).slice(0, LOT); if (!lot.length) { await new Promise((ok) => setTimeout(ok, 1200)); continue; }
      const these = new Set(lot.map((h) => h.p)), g = new THREE.Group(); later = later.filter((p) => !these.has(p)); g.add(...await stage(these, false, slow)); yield g;
    }
  }
  return { group, rest: later.length ? rest : null };
}
/** Shops can be walked into from the street, so their floor is where the signs hang. */
function floorFor(p: Pt[], all = sides(p)) {
  const signs = NAMES.filter((s) => all.some((w) => { const a = w.p(0, 0), e = w.p(1, 0), x = s.x + OX - a[0], z = s.y + OY - a[2], t = x * (e[0] - a[0]) + z * (e[2] - a[2]); return t > 0 && t < w.l && Math.abs(x * (e[2] - a[2]) - z * (e[0] - a[0])) < 1.2; })).map((s) => heightAt(s.x + OX, s.y + OY));
  return signs.length ? signs.reduce((a, b) => a + b, 0) / signs.length + 0.05 : floorOf(p);
}
async function houses(lit: Lit[], quick: boolean, these: Set<Pt[]>, own: Name[], first: boolean, slow: () => Promise<void>) {
  const group: THREE.Object3D[] = [], [tiles, slate, plaster] = [surface('clay_roof_tiles_02'), surface('grey_roof_01'), surface('painted_plaster_wall')];
  const b = new Builder(), walls: Side[] = [], floors = new Map<Side, number>(), parts = [b.walls, b.trim, b.roof, b.flat, b.metal, b.glass, b.shops.rooms, b.shops.panes, b.shops.frames, b.shops.decals];
  /** Level on its plot, with a plinth down to the ground where that falls away. */
  const put = (p: Pt[], make: () => void, street?: number) => {
    const all = sides(p);
    // Shops can be walked into from the street, so their floor is where the signs hang
    const floor = street ?? floorFor(p, all); walls.push(...all); for (const s of all) floors.set(s, floor); levelled(parts, floor, make);
    for (const s of all) for (let k = 0, n = Math.max(1, Math.round(s.l / 5)); k < n; k++) { const a = s.p((s.l * k) / n, 0, 0.03), e = s.p((s.l * (k + 1)) / n, 0, 0.03), up = floor - heightAt(a[0], a[2]), to = floor - heightAt(e[0], e[2]); if (Math.max(up, to) < 0.06) continue; b.walls.tint('#a9a498').quad([a[0], -0.4, a[2]], [e[0], -0.4, e[2]], [e[0], Math.max(-0.4, to), e[2]], [a[0], Math.max(-0.4, up), a[2]], [0, 0, s.l / n / 3, 0.5]); }
  };
  let n = 0;
  for (const [style, , outline, id] of BUILDINGS) {
    if (!these.has(outline)) continue; if (first ? n++ % 12 === 11 : n++) await slow();
    if (id === STATION_ID) { // the wing along the street is in station.ts
      const rear = REAR.map(([x, y]): Pt => [x + OX, y + OY]); put(rear, () => b.house(rear, { ...lookOf(id, style, outline), ac: 0 })); continue;
    }
    const p = outline.map(([x, y]): Pt => [x + OX, y + OY]); put(p, () => { if (id === CULTURE) culture(b, p); else if (id === GREENHUB) greenhub(b); else b.house(p, lookOf(id, style, outline)); }, ON_TERRACE[id ?? ""]);
  }
  for (const [id, outline] of BEYOND) { if (!these.has(outline)) continue; // level with the pavement in front of them, with or without a sign
    const p = outline.map(([x, y]): Pt => [x + OX, y + OY]), look = lookOf(id, 'house', outline), off = (s: Side) => Math.abs(((s.heading - (look.front?.[0] ?? 225) + 540) % 360) - 180), w = sides(p).filter((s) => off(s) < 50).sort((a, b) => b.l - a.l)[0], h = (s: number) => { const q = w.p(s, 0, 0.4); return heightAt(q[0], q[2]); };
    put(p, () => b.house(p, look), w && Math.max(h(0.5), h(w.l - 0.5)) + 0.05);
  }
  if (first) levelled(parts, heightAt(OX - 87, OY - 15), () => mast(b, OX - 87, OY - 15));

  /* ---- names on the walls, and small boards on the pavement ---- */
  const boards = first ? SIGNS.filter((s) => s.stand && !s.gone) : [], list: Name[] = [...own, ...boards.map((s) => ({ ...s, w: 0.62, h: 0.9 }))], R = 64, rows = Math.max(1, Math.ceil(list.length / 2)), tall = (s: Name) => s.h ?? 0.7;
  // Two columns, so that no side gets longer than a phone can take
  const cv = drawn(2048, R * rows, (c) => { c.clearRect(0, 0, 2048, R * rows); list.forEach((s, i) => {
    const k = 1024 / s.w / (R / tall(s)), words = s.w < 1 ? s.text.split(' ') : [s.text], inks = s.fg.split(','), face = s.script ? 'italic 600' : '700', kind = s.script ? "'Snell Roundhand', 'Segoe Script', 'Brush Script MT', cursive" : 'Arial, sans-serif';
    c.save(); c.translate(i < rows ? 0 : 1024, (i % rows) * R); c.beginPath(); if (s.round) c.ellipse(512, R / 2, 508, R / 2 - 1, 0, 0, 7); else c.rect(0, 0, 1024, R); c.clip(); c.fillStyle = s.bg; c.fillRect(0, 0, 1024, R); c.textAlign = 'left'; c.textBaseline = 'middle';
    if (s.down) { c.fillStyle = s.fg; c.textAlign = 'center'; c.font = `700 40px ${kind}`; [...s.text].forEach((l, j, all) => { c.save(); c.translate(((j + 0.5) * 1024) / all.length, R / 2); c.scale((1024 / tall(s)) / (R / s.w), 1); c.rotate(-Math.PI / 2); c.fillText(l, 0, 0); c.restore(); }); c.restore(); return; } // lies on its side in the picture
    words.forEach((t, q) => { const size = s.round ? 14 : Math.min(44, 46 / words.length); c.save(); c.font = `${face} ${size}px ${kind}`; const w = c.measureText(t).width, f = Math.min(1, 930 / (w * k)); c.translate(512 - (w * k * f) / 2, (R * (q + 0.5)) / words.length + 2); c.scale(k * f, f); let x = 0; if (inks.length === 1) { c.fillStyle = inks[0]; c.fillText(t, 0, 0); } else [...t].forEach((l, j) => { c.fillStyle = inks[j % inks.length]; c.fillText(l, x, 0); x += c.measureText(l).width; }); c.restore(); });
    c.restore();
  }); });
  const names = new Shape(), back = new Shape().tint('#4b4e54');
  const uv = (i: number): [number, number, number, number] => { const u = i < rows ? 0 : 0.5, v = i % rows; return [u + 0.001, 1 - (v + 0.98) / rows, u + 0.499, 1 - (v + 0.02) / rows]; };
  own.forEach((s, i) => { // flat against the nearest wall
    const x = s.x + OX, z = s.y + OY, h = s.h ?? 0.7; let best: { d: number; w: Side; at: number } | null = null;
    for (const w of walls) { const o = w.p(0, 0), e = w.p(1, 0), t = Math.max(0, Math.min(w.l, (x - o[0]) * (e[0] - o[0]) + (z - o[2]) * (e[2] - o[2]))), q = w.p(t, 0), d = Math.hypot(q[0] - x, q[2] - z); if (w.l > s.w * 0.6 && (!best || d < best.d)) best = { d, w, at: t }; }
    if (!best) return;
    const { w, at } = best, m = Math.max(s.w / 2 + 0.1, Math.min(w.l - s.w / 2 - 0.1, at)); levelled([names, back], floors.get(w)!, () => { const l = m - s.w / 2, r = m + s.w / 2; if (s.down) names.quad(w.p(l, s.z + h, 0.2), w.p(l, s.z, 0.2), w.p(r, s.z, 0.2), w.p(r, s.z + h, 0.2), uv(i)); else w.rect(names, l, s.z, r, s.z + h, 0.2, uv(i)); if (!s.round) w.box(back, m - s.w / 2 - 0.04, s.z - 0.04, m + s.w / 2 + 0.04, s.z + h + 0.04, 0, 0.19); });
  });
  boards.forEach((s, i) => { // a folding board, the kind that is carried in at night
    const x = s.x + OX, z = s.y + OY, u = uv(own.length + i), w = 0.31, P = (a: number, y: number, o: number): V3 => [x + a, y, z + o];
    for (const d of [1, -1]) { const q = [P(-w * d, 0.12, 0.27 * d), P(w * d, 0.12, 0.27 * d), P(w * d, 1.05, 0.03 * d), P(-w * d, 1.05, 0.03 * d)]; names.quad(q[0], q[1], q[2], q[3], u); back.quad(P(w * d, 0, 0.29 * d), P(-w * d, 0, 0.29 * d), P(-w * d, 1.1, 0.01 * d), P(w * d, 1.1, 0.01 * d)); back.quad(P(-w * d - 0.02 * d, 0, 0.285 * d), P(w * d + 0.02 * d, 0, 0.285 * d), P(w * d + 0.02 * d, 1.1, 0.015 * d), P(-w * d - 0.02 * d, 1.1, 0.015 * d)); }
  });
  const board = new THREE.MeshStandardMaterial({ map: cv, alphaTest: 0.5, roughness: 0.5, emissive: '#ffffff', emissiveMap: cv, emissiveIntensity: 0 });

  await slow();
  const done = b.finish(quick, { tiles, slate, plaster }); if (first) HOUSES.push(...done.meshes.map((m) => m.material as THREE.Material)); lit.push({ material: done.face, day: 0.16, night: 0.62 }, { material: done.inner, day: 0.42, night: 0.72 }, { material: board, day: 0.04, night: 0.75 });
  group.push(...done.meshes); if (!names.empty) group.push(names.mesh(board, false)); if (!back.empty) group.push(back.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide })));
  if (!first) return group;
  group.push(paunov(), maalo()); await breath(); group.push(walk(), corners(), front(), steps());
  const level = ([x, z]: Pt) => { const w = walls.find((q) => { const p = q.p(0, 0); return Math.hypot(p[0] - x, p[2] - z) < 0.1; }); if (w) return floors.get(w)!; const far = BUILDINGS.find((h) => h[2].some(([a, c]) => Math.hypot(a + OX - x, c + OY - z) < 0.1)); return far ? ON_TERRACE[far[3] ?? ""] ?? floorFor(far[2].map(([a, c]): Pt => [a + OX, c + OY])) : heightAt(x, z); };
  group.push(innoverse(lit, level), vlahov(), greenSign(lit, level), makeHub());
  return group;
}
