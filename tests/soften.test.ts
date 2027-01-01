import { expect, it } from 'vitest';
import * as THREE from 'three';
import { soften } from '../src/three/cars.js';

it('shares the light between faces that meet at a soft edge, and only there', () => {
  // Two faces that meet at a slight bend, a third at a right angle to the first
  const face = (n: THREE.Vector3, m: number) => ({ n: n.clone().normalize(), at: [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(m, 0, 0)] });
  const faces = [face(new THREE.Vector3(0, 0, 1), 1), face(new THREE.Vector3(0.3, 0, 1), -1), face(new THREE.Vector3(0, -1, 0), 2)], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(faces.flatMap((f) => f.at.flatMap((p) => p.toArray())), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(faces.flatMap((f) => f.at.flatMap(() => f.n.toArray())), 3)); soften(g, 0.7);
  const n = (i: number) => new THREE.Vector3().fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, i), both = faces[0].n.clone().add(faces[1].n).normalize();
  for (const i of [0, 1, 3, 4]) expect(n(i).distanceTo(both)).toBeLessThan(1e-6); // the shared edge
  expect(n(2).distanceTo(faces[0].n)).toBeLessThan(1e-6); expect(n(6).distanceTo(faces[2].n)).toBeLessThan(1e-6);
});
