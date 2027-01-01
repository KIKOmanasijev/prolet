import * as THREE from 'three';
import { expect, it } from 'vitest';
import { Distant, join } from '../src/three/distant.js';
import { Shape } from '../src/three/shape.js';

const box = (x: number) => { const s = new Shape(); s.tint('#808080').box(x, 0, 0, x + 1, 1, 1); return s; };
it('all squares far away are one thing, and each can be taken out', () => {
  const a = box(0), d = new Distant([a, new Shape(), box(5)], new THREE.MeshStandardMaterial()); expect(d.mesh.instanceCount).toBe(2);
  d.show(1, true); d.show(2, false); expect(d.mesh.getVisibleAt(0)).toBe(true); expect(d.mesh.getVisibleAt(1)).toBe(false); d.show(2, true); expect(d.mesh.getVisibleAt(1)).toBe(true);
});
it('joined shapes keep all their triangles', () => { const a = box(0), b = box(5), n = a.index.length, v = a.pos.length / 3; join(a, b); expect(a.index.length).toBe(n * 2); expect(Math.min(...a.index.slice(n))).toBe(v); expect(Math.max(...a.index)).toBe(a.pos.length / 3 - 1); });
