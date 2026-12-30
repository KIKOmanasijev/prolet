/** The wall of concrete between the street and the yard of Autowelt, and the clean cut in the ground above it. Where: shared/pit.ts. */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { pitInto, pitSpot, STEP } from '../../shared/pit.js';
import { OX, OY, type Pt } from '../../shared/world.js';
import { surface } from './assets.js';
import { levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

const PANEL = 2.45; let stuff: THREE.Material | null = null;
/** Cast in panels, with the joints, the marks of the boards and the stains of the rain still on it. */
export function pitWall(mine: (p: Pt) => boolean): THREE.Mesh | null {
  const wall = new Shape(), n = Math.round((STEP.to - STEP.from) / PANEL), l = (STEP.to - STEP.from) / n, face = STEP.o + 0.2, back = STEP.o - 0.2;
  const at = (s: number, o: number, y: number): V3 => { const [x, z] = pitSpot(s, o); return [x + OX, y, z + OY]; }, high = (s: number, o: number) => { const [x, , z] = at(s, o, 0); return heightAt(x, z); };
  levelled([wall], 0, () => { for (let i = 0; i < n; i++) {
    const s = STEP.from + i * l, e = s + l; if (!mine(pitSpot(s, STEP.o))) continue;
    const top = [high(s, back) + 0.14, high(e, back) + 0.14], foot = [high(s, face) - 0.4, high(e, face) - 0.4], y = (u: number, v: number) => (foot[0] + (top[0] - foot[0]) * v) * (1 - u) + (foot[1] + (top[1] - foot[1]) * v) * u;
    const part = (u0: number, u1: number, v0: number, v1: number, c: string, out = 0) => wall.tint(c).sheet(at(s + l * u1, face + out, y(u1, v0)), at(s + l * u0, face + out, y(u0, v0)), at(s + l * u0, face + out, y(u0, v1)), at(s + l * u1, face + out, y(u1, v1)), 3);
    const tone = ['#c6c0b2', '#bdb7a9', '#ccc6b9', '#c1bbad', '#b8b2a4'][(i * 7) % 5]; part(0, 1, 0, 1, tone);
    for (const v of [0.28, 0.53, 0.77]) part(0, 1, v, v + 0.006, '#a19b8e', 0.006); part(0, 0.014, 0, 1, '#8c8679', 0.008); // marks of the boards, a joint
    part(0, 1, 0, 0.09, '#a39d90', 0.004); for (let k = 0; k < 3; k++) { const u = ((i * 0.37 + k * 0.31) % 0.86) + 0.03; part(u, u + 0.03 + (k % 2) * 0.04, 0.55 - ((i + k) % 4) * 0.12, 0.985, '#aea89b', 0.003); } // damp at the foot, rain from the top
    wall.tint('#d3cec2').sheet(at(s, face + 0.05, top[0]), at(e, face + 0.05, top[1]), at(e, back, top[1]), at(s, back, top[0]), 3); wall.sheet(at(e, back, top[1] - 0.4), at(s, back, top[0] - 0.4), at(s, back, top[0]), at(e, back, top[1]), 3); wall.sheet(at(e, face + 0.05, top[1] - 0.1), at(s, face + 0.05, top[0] - 0.1), at(s, face + 0.05, top[0]), at(e, face + 0.05, top[1]), 3);
  } });
  if (wall.empty) return null;
  stuff ??= new THREE.MeshStandardMaterial({ ...surface('concrete_wall_008'), color: new THREE.Color(2.7, 2.85, 3.5), vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }); return wall.mesh(stuff);
}

/** Cuts the triangles of a flat ground along the step, so that one side stays up and the other goes straight down. */
export function cutGround(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position as THREE.BufferAttribute), [a, b] = [pitSpot(STEP.from, STEP.o), pitSpot(STEP.to, STEP.o)];
  if (box.max.x < a[0] + OX || box.min.x > b[0] + OX || box.max.z < a[1] + OY || box.min.z > b[1] + OY) return geo;
  const pos = geo.attributes.position, uv = geo.attributes.uv, ix = geo.index!, P: number[] = [], T: number[] = [], over = (p: number[]) => pitInto(p[0], p[1])[1] - STEP.o, GAP = 0.004;
  for (let i = 0; i < ix.count; i += 3) {
    const tri = [0, 1, 2].map((k) => { const q = ix.getX(i + k); return [pos.getX(q), pos.getZ(q), uv.getX(q), uv.getY(q)]; });
    for (const side of [-1, 1]) {
      const d = tri.map((p) => over(p) * side - GAP), part: number[][] = [];
      tri.forEach((p, k) => { const j = (k + 1) % 3, q = tri[j]; if (d[k] >= 0) part.push(p); if ((d[k] >= 0) !== (d[j] >= 0)) { const t = d[k] / (d[k] - d[j]); part.push(p.map((v, m) => v + (q[m] - v) * t)); } });
      for (let k = 2; k < part.length; k++) for (const p of [part[0], part[k - 1], part[k]]) { P.push(p[0], 0, p[1]); T.push(p[2], p[3]); }
    }
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); out.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.dispose(); return out;
}
