/** The rest of Kočani beyond the edge of the map: simple houses where the real ones stand, and trees between them. */
import * as THREE from 'three';
import { EDGE } from '../../shared/size.js';
import { OX, OY } from '../../shared/world.js';
import { inside } from '../../shared/looks.js';
import { BEYOND, onStreet } from '../../shared/paunov.js';
import { inNorth } from '../../shared/north.js';
import { inEast } from '../../shared/east.js';
import { inWest } from '../../shared/west.js';
import { inFields } from '../../shared/fields.js';
import { inSeam } from '../../shared/seams.js';
import { bySouth } from '../../shared/south.js';
import { AROUND } from '../../shared/around-data.js';
import { drawn } from './assets.js';
import { heightAt } from '../../shared/heights.js';
import { levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

const mix = (n: number) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };

export function makeAround(quick: boolean) {
  const g = new THREE.Group(), walls = new Shape(), roofs = new Shape(), houses = AROUND.split(',').map((r) => r.split(' ').map(Number)).filter(([x, y, l, w, a]) => !(y < 148 && y > -356 && x < -266 && x + (Math.abs(Math.cos(a * Math.PI / 180)) * l + Math.abs(Math.sin(a * Math.PI / 180)) * w) / 2 > -367.5) && !BEYOND.some(([, p]) => inside(x, y, p)) && !inNorth(x, y) && !inEast(x, y) && !inWest(x, y) && !inFields(x, y) && !inSeam(x, y) && !bySouth(x, y, 5));
  // Two bays and two floors, repeated over every wall
  const map = drawn(256, 256, (c) => {
    c.fillStyle = '#f4f2ee'; c.fillRect(0, 0, 256, 256);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, y], i) => { const X = x * 128, Y = y * 128; c.fillStyle = '#d8d4ca'; c.fillRect(X, Y + 122, 128, 6); c.fillStyle = '#c9c4b8'; c.fillRect(X + 26, Y + 26, 76, i === 1 ? 96 : 66); c.fillStyle = '#39434c'; c.fillRect(X + 32, Y + 31, 64, i === 1 ? 88 : 54); c.fillStyle = '#eceae4'; c.fillRect(X + 61, Y + 31, 6, i === 1 ? 88 : 54); if (i === 2) { c.fillStyle = '#dcd8cc'; c.fillRect(X + 32, Y + 31, 64, 30); } if (i === 1) { c.fillStyle = '#5d6063'; c.fillRect(X + 14, Y + 84, 100, 4); for (let k = 14; k < 114; k += 9) c.fillRect(X + k, Y + 84, 2, 36); } });
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const PAINT = ['#e2dccf', '#d9c8a8', '#d2b48e', '#cfcdc4', '#dccbb8', '#c0aa90', '#a87055'], TILES = ['#a5543a', '#ae5f42', '#98503c', '#9f5a44', '#8a4a3c'];
  houses.forEach(([x, y, l, w, a, floors], n) => levelled([walls, roofs], heightAt(x + OX, y + OY), () => {
    const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), h = floors * 2.9 + 0.3, P = (u: number, v: number, q: number): V3 => [x + OX + (c * u * l - s * v * w) / 2, q, y + OY + (s * u * l + c * v * w) / 2], side = (p: V3, q: V3, len: number) => { const k = Math.max(1, Math.round(len / 3.2)) / 2; walls.quad([p[0], 0, p[2]], [q[0], 0, q[2]], [q[0], h, q[2]], [p[0], h, p[2]], [0, 0, k, floors / 2]); walls.quad([p[0], -7, p[2]], [q[0], -7, q[2]], [q[0], 0, q[2]], [p[0], 0, p[2]], [0.01, 0.005, 0.02, 0.01]); };
    walls.tint(floors > 5 ? ['#c9c5bc', '#b8755a', '#cbbfa8'][n % 3] : PAINT[Math.floor(mix(n) * PAINT.length)]);
    side(P(-1, 1, 0), P(1, 1, 0), l); side(P(1, 1, 0), P(1, -1, 0), w); side(P(1, -1, 0), P(-1, -1, 0), l); side(P(-1, -1, 0), P(-1, 1, 0), w);
    if (floors > 5 || l * w > 700) { roofs.tint(floors > 5 ? '#5d3a35' : '#8f8d87').quad(P(-1, 1, h), P(1, 1, h), P(1, -1, h), P(-1, -1, h)); return; }
    const e = 1 + 1 / l, f = 1 + 1 / w, k = mix(n + 5) < 0.5 ? 1 : Math.max(0.1, 1 - (w / l) * 0.95), top = h + Math.min(3.2, w * 0.25), A = P(-k * (k === 1 ? e : 1), 0, top), B = P(k * (k === 1 ? e : 1), 0, top);
    roofs.tint(TILES[Math.floor(mix(n + 9) * TILES.length)]); roofs.quad(P(-e, f, h), P(e, f, h), B, A); roofs.quad(P(e, -f, h), P(-e, -f, h), A, B);
    if (k === 1) walls.tint('#cfc6b6'); const q = k === 1 ? walls : roofs, d = k === 1 ? 1 : e, i = k === 1 ? 1 : f; q.tri(P(d, i, h), P(d, -i, h), k === 1 ? P(1, 0, top) : B, 1e6); q.tri(P(-d, -i, h), P(-d, i, h), k === 1 ? P(-1, 0, top) : A, 1e6);
  }));
  g.add(walls.mesh(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, color: '#c9c9c9' }), false, false), roofs.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, color: '#c0c0c0' }), false, false));
  // Round crowns, enough for a tree one never comes close to
  const ball = new THREE.IcosahedronGeometry(1, 1), at = ball.attributes.position; for (let i = 0; i < at.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(at, i), k = 0.86 + 0.24 * mix(Math.round(v.x * 50) + Math.round(v.y * 50) * 3 + Math.round(v.z * 50) * 7); at.setXYZ(i, v.x * k, v.y * k, v.z * k); } ball.computeVertexNormals();
  const count = quick ? 260 : 620, crowns = new THREE.InstancedMesh(ball, new THREE.MeshStandardMaterial({ roughness: 1 }), count), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(); let n = 0;
  for (let i = 0; n < count && i < 9000; i++) { const x = -430 + mix(i * 3.1) * 860, z = -470 + mix(i * 5.3 + 2) * 880, X = x + OX, Z = z + OY; if (X > -6 && x < EDGE.x + 6 && Z > -6 && z < EDGE.y + 6) continue; if (inNorth(x, z) || inWest(x, z) || inFields(x, z) || inSeam(x, z) || (x > -274 && x < 120 && z > 126 && z < 502)) continue; /* one walks there now, among real trees */ if (onStreet(x, z) || bySouth(x, z, 4) || houses.some(([hx, hy, l]) => Math.hypot(hx - x, hy - z) < l / 2 + 2.5)) continue; const r = 1.8 + mix(i) * 2.2; crowns.setMatrixAt(n, M.compose(new THREE.Vector3(X, r * 1.25, Z), Q, new THREE.Vector3(r, r * 1.25, r))); crowns.setColorAt(n++, C.setHSL(0.24 + mix(i + 7) * 0.06, 0.34, 0.13 + mix(i + 3) * 0.06)); }
  crowns.count = n; crowns.computeBoundingSphere(); g.add(crowns);
  return g;
}
