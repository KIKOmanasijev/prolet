/** Every building of the town, made from its real outline and its description in shared/looks.ts. Prolet itself is in bar.ts. */
import * as THREE from 'three';
import { BUILDINGS, OX, OY, type Pt } from '../../shared/world.js';
import { lookOf, NAMES } from '../../shared/looks.js';
import { BEYOND } from '../../shared/paunov.js';
import { SIGNS } from '../../shared/town.js';
import { breath, drawn, surface } from './assets.js';
import { Builder, Side, sides } from './facade.js';
import { culture, mast } from './landmarks.js';
import { paunov } from './paunov.js';
import { Shape, type V3 } from './shape.js';

export interface Lit { material: THREE.MeshStandardMaterial; day: number; night: number }
const CULTURE = 'w37879846';

export async function makeTown(lit: Lit[], quick: boolean) {
  const group = new THREE.Group(), [tiles, slate, plaster] = [surface('clay_roof_tiles_02'), surface('grey_roof_01'), surface('painted_plaster_wall')];
  const b = new Builder(), walls: Side[] = [];
  let n = 0;
  for (const [style, , outline, id] of BUILDINGS) {
    if (n++ % 12 === 11) await breath();
    const p = outline.map(([x, y]): Pt => [x + OX, y + OY]); walls.push(...sides(p));
    if (id === CULTURE) culture(b, p); else b.house(p, lookOf(id, style, outline));
  }
  for (const [id, outline] of BEYOND) { const p = outline.map(([x, y]): Pt => [x + OX, y + OY]); walls.push(...sides(p)); b.house(p, lookOf(id, 'house', outline)); }
  mast(b, OX - 86, OY - 24);

  /* ---- names on the walls, and small boards on the pavement ---- */
  const list = [...NAMES.map((n) => ({ ...n, h: n.h ?? 0.7 })), ...SIGNS.filter((s) => s.stand).map((s) => ({ ...s, w: 0.62, h: 0.9 }))], rows = list.length, R = 64;
  const cv = drawn(1024, R * rows, (c) => list.forEach((s, i) => {
    const k = 1024 / s.w / (R / s.h), words = s.w < 1 ? s.text.split(' ') : [s.text]; c.save(); c.beginPath(); c.rect(0, i * R, 1024, R); c.clip(); c.fillStyle = s.bg; c.fillRect(0, i * R, 1024, R); c.fillStyle = s.fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    words.forEach((t, q) => { const size = Math.min(44, 46 / words.length); c.save(); c.font = `700 ${size}px Arial, sans-serif`; c.translate(512, i * R + (R * (q + 0.5)) / words.length + 2); const w = c.measureText(t).width * k, f = Math.min(1, 930 / w); c.scale(k * f, f); c.fillText(t, 0, 0); c.restore(); });
    c.restore();
  }));
  const names = new Shape(), back = new Shape().tint('#4b4e54');
  const uv = (i: number): [number, number, number, number] => [0, 1 - (i + 0.98) / rows, 1, 1 - (i + 0.02) / rows];
  NAMES.forEach((s, i) => { // flat against the nearest wall
    const x = s.x + OX, z = s.y + OY, h = s.h ?? 0.7; let best: { d: number; w: Side; at: number } | null = null;
    for (const w of walls) { const o = w.p(0, 0), e = w.p(1, 0), t = Math.max(0, Math.min(w.l, (x - o[0]) * (e[0] - o[0]) + (z - o[2]) * (e[2] - o[2]))), q = w.p(t, 0), d = Math.hypot(q[0] - x, q[2] - z); if (w.l > s.w * 0.6 && (!best || d < best.d)) best = { d, w, at: t }; }
    if (!best) return;
    const { w, at } = best, m = Math.max(s.w / 2 + 0.1, Math.min(w.l - s.w / 2 - 0.1, at)); w.rect(names, m - s.w / 2, s.z, m + s.w / 2, s.z + h, 0.2, uv(i)); w.box(back, m - s.w / 2 - 0.04, s.z - 0.04, m + s.w / 2 + 0.04, s.z + h + 0.04, 0, 0.19);
  });
  SIGNS.filter((s) => s.stand).forEach((s, i) => { // a folding board, the kind that is carried in at night
    const x = s.x + OX, z = s.y + OY, u = uv(NAMES.length + i), w = 0.31, P = (a: number, y: number, o: number): V3 => [x + a, y, z + o];
    for (const d of [1, -1]) { const q = [P(-w * d, 0.12, 0.27 * d), P(w * d, 0.12, 0.27 * d), P(w * d, 1.05, 0.03 * d), P(-w * d, 1.05, 0.03 * d)]; names.quad(q[0], q[1], q[2], q[3], u); back.quad(P(w * d, 0, 0.29 * d), P(-w * d, 0, 0.29 * d), P(-w * d, 1.1, 0.01 * d), P(w * d, 1.1, 0.01 * d)); back.quad(P(-w * d - 0.02 * d, 0, 0.285 * d), P(w * d + 0.02 * d, 0, 0.285 * d), P(w * d + 0.02 * d, 1.1, 0.015 * d), P(-w * d - 0.02 * d, 1.1, 0.015 * d)); }
  });
  const board = new THREE.MeshStandardMaterial({ map: cv, roughness: 0.5, emissive: '#ffffff', emissiveMap: cv, emissiveIntensity: 0 });

  await breath();
  const done = b.finish(quick, { tiles, slate, plaster }); lit.push({ material: done.face, day: 0.16, night: 0.62 }, { material: board, day: 0.04, night: 0.75 });
  group.add(...done.meshes, names.mesh(board, false), back.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide })));
  group.add(paunov());
  return group;
}
