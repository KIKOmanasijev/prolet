import * as THREE from 'three';
import { expect, it } from 'vitest';
import { first, glance } from '../src/three/nature.js';

it('walking does not choose the trees anew for every picture', () => {
  const moved = glance(); let n = 0; for (let i = 0; i < 600; i++) if (moved(i * 0.03, 0, 0.02 * Math.sin(i / 9), 1.2 + 0.01 * Math.sin(i / 7))) n++;
  expect(n).toBeGreaterThan(5); expect(n).toBeLessThan(15);
});
it('what comes into view is never missing: the edge is 0.2 wide', () => { const moved = glance(); moved(0, 0, 0, 1.2); expect(moved(0, 0, 0.14, 1.2)).toBe(true); expect(moved(0, 0, 0.14, 1.27)).toBe(true); expect(moved(0, 0, 0.14, 3)).toBe(true); expect(moved(3, 0, 0.14, 3)).toBe(true); expect(moved(3, 0, 0.14, 3)).toBe(false); });
it('only what is drawn goes to the card', () => { const o = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.Material(), 2000); first(o, 30); first(o, 40); expect(o.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 640 }]); });
