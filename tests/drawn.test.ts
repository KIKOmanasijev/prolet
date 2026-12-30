import * as THREE from 'three';
import { expect, test } from 'vitest';
import { heightAt } from '../shared/heights.js';
import { glide, housed, OUTLINES, stuck, within } from '../shared/solid.js';
import { buildWorld, SPAWN } from '../shared/world.js';
import { Drawn } from '../src/three/drawn.js';

const X = SPAWN.x, Z = SPAWN.y - 20, up = heightAt(X, Z), at = (x: number, y: number, z: number) => new THREE.Vector3(X + x, heightAt(X + x, Z + z) + y, Z + z), floor = (x: number, z: number) => heightAt(x, z);
function town(...things: [w: number, h: number, d: number, x: number, y: number, z: number, material?: THREE.Material][]) {
  const g = new THREE.Group(); for (const [w, h, d, x, y, z, m] of things) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m ?? new THREE.MeshBasicMaterial()); o.position.set(X + x, y, Z + z); g.add(o); } g.updateMatrixWorld(true);
  const d = new Drawn(() => [g]); for (let i = 0; i < 200 && !d.ready; i++) d.tend(X, Z, 50); return d;
}
/** Looking from a head up and back, over the shoulder. */
const back = (d: Drawn, dir: THREE.Vector3, most: number) => { const head = at(0, 1.64, 0); d.around(head, head.clone().addScaledVector(dir, most)); return d.free(head, dir, most); };

test('an awning stops the camera below it, a wire and a pane of glass do not', () => {
  const dir = new THREE.Vector3(0, 0.6, 0.8), glass = new THREE.MeshBasicMaterial({ transparent: true });
  const under = back(town([4, 0.1, 3, 0, 2.6, 1]), dir, 5); expect(under).toBeGreaterThan(1.2); expect(under).toBeLessThan(1.8);
  expect(back(town([4, 0.02, 0.02, 0, 2.6, 1.2]), dir, 5)).toBe(5); expect(back(town([4, 0.1, 3, 0, 2.6, 1, glass]), dir, 5)).toBe(5);
});
test('the camera is told when a surface is too close, but what the head leans on does not count', () => {
  const d = town([0.4, 3, 0.4, 0, 1.5, 2]); d.around(at(0, 1.64, 0), at(0, 1.64, 4)); expect(d.touches(at(0, 1.64, 1.7))).toBe(true); expect(d.touches(at(0, 1.64, 1.2))).toBe(false); expect(d.touches(at(0.8, 1.64, 2))).toBe(false);
  const e = town([4, 3, 0.2, 0, 1.5, -0.11]); e.around(at(0, 1.64, 0), at(0, 1.64, 3)); expect(e.touches(at(0, 1.64, 0.05))).toBe(false);
});
test('a body slides along a pillar, stays out of it, and walks out when it is inside', () => {
  const d = town([0.6, 3, 0.6, 0, 1.5, 0]), go = () => true; let x = X - 1.5, z = Z + 0.2;
  for (let i = 0; i < 60; i++) { const q = d.step(x, z, x + 0.05, z + 0.02, floor, go); x = q.x; z = q.y; expect(d.sunk(x, z, floor(x, z))).toBeNull(); } expect(x).toBeGreaterThan(X + 0.5);
  const q = d.step(X + 0.29, Z, X + 0.35, Z, floor, go); expect(q.x).toBeCloseTo(X + 0.35);
  expect(town([2, 0.2, 2, 0, 0.1, 0]).sunk(X, Z, up)).toBeNull(); expect(town([2, 0.2, 2, 0, 2.3, 0]).sunk(X, Z, up)).toBeNull(); // a step below, a sign above
});
test('nobody walks into a house, whichever way its walls run, and whoever stands in one gets out', () => {
  const world = buildWorld(); let n = 0, left = 0, tried = 0;
  for (const p of OUTLINES) for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); if (l < 6) continue; const mx = (ax + bx) / 2, my = (ay + by) / 2, s = within(mx + ((by - ay) / l) * 0.3, my - ((bx - ax) / l) * 0.3, p) ? -1 : 1, nx = ((by - ay) / l) * s, ny = (-(bx - ax) / l) * s;
    let q = { x: mx + nx * 1.2, y: my + ny * 1.2 }; if (stuck(world, q.x, q.y)) continue; n++; for (let k = 0; k < 30; k++) q = glide(world, q.x, q.y, -nx * 0.08, -ny * 0.08); expect(within(q.x, q.y, p)).toBe(false); expect(housed(q.x, q.y)).toBe(false);
    q = { x: mx - nx * 0.25, y: my - ny * 0.25 }; if (stuck(world, q.x, q.y, [], 0.03, false)) continue; tried++; for (let k = 0; k < 30; k++) q = glide(world, q.x, q.y, nx * 0.08, ny * 0.08); if (!within(q.x, q.y, p)) left++;
  }
  expect(n).toBeGreaterThan(300); expect(tried).toBeGreaterThan(20); expect(left / tried).toBeGreaterThan(0.95);
});
