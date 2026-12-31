import * as THREE from 'three';
import { OX, OY, type Pt } from '../../shared/world.js';
import { sides } from './facade.js';
import { floorOf, levelled } from './land.js';
import { type Shape, type V3 } from './shape.js';

const M = (p: Pt): Pt => [p[0] + OX, p[1] + OY];
/** A plain block with a lid, for a house that is far away. */
export function crate(walls: Shape, p: Pt[], h: number, c: string, roof: string) {
  const q = p.map(M), f = floorOf(q); levelled([walls], f, () => { for (const s of sides(q)) { walls.tint(c); s.rect(walls, 0, -1.5, s.l, h, 0); } const b = new THREE.Color(roof); walls.color = [b.r, b.g, b.b]; const v = q.map(([x, z]) => new THREE.Vector2(x, z)); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, d, e] = t.map((i): V3 => [q[i][0], h + 0.2, q[i][1]]), up = (d[0] - a[0]) * (e[2] - a[2]) - (d[2] - a[2]) * (e[0] - a[0]) < 0; if (up) walls.tri(a, d, e); else walls.tri(a, e, d); } });
}
