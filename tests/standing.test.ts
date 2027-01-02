import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
vi.mock('../src/three/assets.js', () => {
  const T3 = () => new THREE.Texture(), later = () => new Promise<never>(() => {});
  return { FIRST: 0, NEAR: 1, SURFACE: 2, LAST: 3, breath: async () => {}, prepared: async () => {}, setPrepare() {}, go() {}, arrive() {}, modest() {}, loadStamps: async () => {}, texture: T3, there: async () => {}, picture: async () => T3(), surface: () => ({ map: T3(), normalMap: T3() }), layers: T3, drawn: T3, whole: later, model: () => { const scene = new THREE.Group(); scene.userData.later = later(); return { scene }; } };
});
import { buildWorld, H, layGround, OX, OY, T, W } from '../shared/world.js';
import { makePark } from '../src/three/park.js';
import { South } from '../src/three/south.js';
import { makeStation } from '../src/three/station.js';
import { makeStreet } from '../src/three/street.js';
import { HOUSES, makeTown } from '../src/three/town.js';

/** What stands on asphalt on purpose: a box in metres from Prolet (x0, y0, x1, y1) and why. A new pole in a lane is moved, not added here. */
const MEANT: [number, number, number, number, string][] = [
  [62, 65, 80, 83, 'the wall of the roundabout at Тодосија Паунов'],
  [96, 99, 100, 103, 'the no stopping stand, seen on the road'],
  [-47, 46, -43, 61, 'the red and white posts along the hatched lines, seen'],
  [32, -14, 60, 32, 'the yards beside La Cucina'],
  [-337, 288, -319, 311, 'the wire and the baskets of the asphalt court by the railway, seen'],
  [-237, 72, -106, 75, 'the lamps in the planted bed of the boulevard, seen'],
  [98, 90, 190, 190, 'the bed between the carriageways of Тодосија Паунов'],
  [145, 205, 195, 240, 'the bus station'],
  [540, 412, 662, 430, 'the yard of the rice factory and its halls'],
  [750, 170, 765, 185, 'the wall along the paved strip, seen'],
  [890, 108, 1003, 182, 'the fuel station and the car park of the gym'],
  [1258, 148, 1278, 160, 'the pumps of Макпетрол'],
  [1422, 165, 1482, 182, 'flags and wall of the car dealer'],
  [-866, 1185, -838, 1230, 'the pumps of Макпетрол at the way out to the west'],
  [-950, 1242, -922, 1274, 'the pumps of Лукоил at the way out to the west'],
  [-69, 166, -48, 187, 'the pumps and the tank of Макпетрол on ул. Никола Карев'],
  [-10, 499, 6, 500, 'the barrier where ул. Никола Карев ends'],
  [-99.5, -226.5, -95.5, -222.5, 'the booth in the car park of the shopping centre'],
  [-191.6, -295.1, -172, -294.3, 'rubber posts down the middle of the street at the square'], [-164.3, -294.7, -147.3, -293.9, 'the same, after the gap, as far as the crossing'], [-218, -296.6, -209.3, -295, 'the same, before the toy shop'],
];

test('nothing stands on the road: poles, signs, lamps, bins, fences', async () => {
  const S = 4, Q = 128, world = buildWorld(), grid = new Map<string, Uint8Array>(), found = new Map<string, string>(), built = new Set<unknown>();
  const road = (x: number, z: number) => {
    if (x < 0 || z < 0 || x >= W || z >= H) return false;
    const i = Math.floor(x / Q), j = Math.floor(z / Q), k = `${i},${j}`; let g = grid.get(k); if (!g) grid.set(k, (g = layGround(S, { x: i * Q, y: j * Q, w: Q, h: Q }).tiles));
    return g[Math.floor((z - j * Q) * S) * Q * S + Math.floor((x - i * Q) * S)] === T.Road;
  };
  // Everything is built as if the ground were flat, so what is between 0.3 and 2.1 m stands there; on the kerb is fine
  const see = (name: string, root: THREE.Object3D) => {
    const seen = new Set<number>(), v = new THREE.Vector3(), mat = new THREE.Matrix4(), one = new THREE.Matrix4(); root.updateMatrixWorld(true);
    root.traverse((o) => {
      const m = o as THREE.InstancedMesh; if (!m.isMesh || built.has(m.material)) return;
      const p = m.geometry.attributes.position, ix = m.geometry.index, at = (i: number) => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(mat).toArray();
      for (let q = 0; q < (m.isInstancedMesh ? m.count : 1); q++) {
        mat.copy(m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(q, one); mat.multiply(one); }
        for (let t = 0; t < (ix ?? p).count; t += 3) {
          const a = at(t), b = at(t + 1), c = at(t + 2); if (Math.max(a[1], b[1], c[1]) < 0.3 || Math.min(a[1], b[1], c[1]) > 2.1) continue;
          const far = (u: number[], w: number[]) => Math.hypot(u[0] - w[0], u[1] - w[1], u[2] - w[2]), k = Math.min(400, Math.ceil(Math.max(far(a, b), far(b, c), far(a, c)) / 0.2));
          for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) {
            const [x, y, z] = [0, 1, 2].map((n) => a[n] + ((b[n] - a[n]) * i + (c[n] - a[n]) * j) / (k || 1)); if (y < 0.3 || y > 2.1) continue;
            const key = Math.floor(z * S) * W * S + Math.floor(x * S); if (seen.has(key)) continue; seen.add(key);
            const X = x - OX, Y = z - OY; if ([-0.5, 0, 0.5].some((e) => [-0.5, 0, 0.5].some((f) => !road(x + e, z + f))) || MEANT.some(([x0, y0, x1, y1]) => X > x0 && X < x1 && Y > y0 && Y < y1)) continue;
            found.set(`${name} ${Math.round(X)}, ${Math.round(Y)}`, `${name} at ${X.toFixed(1)}, ${Y.toFixed(1)}`);
          }
        }
      }
    });
  };
  const town = (await makeTown([], true)).group; for (const m of HOUSES) built.add(m);
  see('town', town); see('park', await makePark(world, [])); see('street', (await makeStreet(world, [], true)).group); see('station', (await makeStation([])).group);
  const south = new South(true, [], () => new THREE.MeshStandardMaterial()) as unknown as { cells: unknown[]; make(c: unknown): Promise<THREE.Group> };
  for (const c of south.cells) see('south', await south.make(c));
  expect([...found.values()]).toEqual([]);
}, 120_000);
