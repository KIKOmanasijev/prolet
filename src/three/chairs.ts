/**
 * Chairs that can be somewhere else. In their places they are part of the big meshes of the rooms and terraces and cost nothing;
 * one that is moved is taken out of there and drawn by itself until it is back.
 */
import * as THREE from 'three';
import { plain } from './lean.js';
import type { Shape } from './shape.js';

interface Spot { x: number; z: number; turn: number }
interface Kept { hide: (on: boolean) => void; copy: () => THREE.Object3D }
const kept = new Map<number, Kept>(), out = new Map<number, { o: THREE.Object3D; turn: number }>(), meshes = new WeakMap<Shape, THREE.Mesh>();
export const looseChairs = new THREE.Group();

export const meshOf = (s: Shape, m: THREE.Mesh) => { meshes.set(s, m); return m; };
/** Remembers what `draw` adds to these shapes as chair number id, which stands at this spot. */
export function keepDrawn(id: number, all: Shape[], at: Spot, draw: () => void) {
  const from = all.map((s) => [s.pos.length / 3, s.index.length]); draw();
  const parts = all.map((s, i) => ({ s, v0: from[i][0], v1: s.pos.length / 3, i0: from[i][1], i1: s.index.length })).filter((p) => p.i1 > p.i0);
  kept.set(id, {
    hide: (on) => { for (const p of parts) { const g = meshes.get(p.s)?.geometry; if (!g?.index) continue; plain(g); const { index } = g; for (let i = p.i0; i < p.i1; i++) index.setX(i, on ? p.v0 : p.s.index[i]); index.needsUpdate = true; } },
    copy: () => {
      const g = new THREE.Group(), c = Math.cos(-at.turn), n = Math.sin(-at.turn);
      for (const p of parts) {
        const mesh = meshes.get(p.s); if (!mesh) continue; const o = new THREE.BufferGeometry(), pos = p.s.pos.slice(p.v0 * 3, p.v1 * 3), nor = p.s.nor.slice(p.v0 * 3, p.v1 * 3);
        for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - at.x, z = pos[i + 2] - at.z, u = nor[i], v = nor[i + 2]; pos[i] = x * c + z * n; pos[i + 2] = z * c - x * n; nor[i] = u * c + v * n; nor[i + 2] = v * c - u * n; }
        o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(p.s.uv.slice(p.v0 * 2, p.v1 * 2), 2)); o.setAttribute('color', new THREE.Float32BufferAttribute(p.s.col.slice(p.v0 * 3, p.v1 * 3), 3));
        o.setIndex(p.s.index.slice(p.i0, p.i1).map((i) => i - p.v0)); g.add(new THREE.Mesh(o, mesh.material));
      }
      return g;
    },
  });
}
/** The same for chairs that are copies of one model. */
export function keepCopies(ids: (number | undefined)[], group: THREE.Object3D) {
  const was = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0), all: THREE.InstancedMesh[] = []; group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) all.push(o as THREE.InstancedMesh); });
  ids.forEach((id, i) => {
    if (id === undefined) return; const at = all.map((m) => { m.getMatrixAt(i, was); return was.clone(); });
    kept.set(id, { hide: (on) => all.forEach((m, k) => { m.setMatrixAt(i, on ? none : at[k]); m.instanceMatrix.needsUpdate = true; }), copy: () => { const g = new THREE.Group(); for (const m of all) g.add(new THREE.Mesh(m.geometry, m.material)); return g; } });
  });
}

export interface ChairAt { id: number; x: number; y: number; a: number; /** in somebody's hands: metres above the ground */ up?: number }
/** Every picture: where all the chairs are that are not in their places. */
export function placeChairs(list: ChairAt[], dt: number) {
  const here = new Set(list.map((c) => c.id));
  for (const [id, { o }] of out) if (!here.has(id)) { looseChairs.remove(o); out.delete(id); kept.get(id)?.hide(false); }
  for (const c of list) {
    let q = out.get(c.id);
    if (!q) { const k = kept.get(c.id); if (!k) continue; k.hide(true); q = { o: k.copy(), turn: c.a }; q.o.traverse((m) => { m.castShadow = m.receiveShadow = true; }); looseChairs.add(q.o); out.set(c.id, q); }
    const d = Math.atan2(Math.sin(c.a - q.turn), Math.cos(c.a - q.turn)); q.turn = c.up === undefined ? c.a : q.turn + d * (1 - Math.exp(-dt * 13));
    if (c.up === undefined) q.o.position.set(c.x, 0, c.y); else q.o.position.set(c.x + Math.sin(q.turn) * 0.46, c.up, c.y + Math.cos(q.turn) * 0.46); // carried in front, its back towards whoever carries it
    q.o.rotation.set(c.up === undefined ? 0 : -0.12, q.turn, 0, 'YXZ'); q.o.updateMatrixWorld(true); // the town around them stands still and is not asked again
  }
}
