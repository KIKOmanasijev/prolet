import { expect, it } from 'vitest';
import * as THREE from 'three';
import { judge, LEVELS, LOOKS, starts } from '../src/three/quality.js';
import { Far } from '../src/three/far.js';

const level = (gpu: string, cores: number, memory: number, touch: boolean) => starts(judge(gpu, cores, memory, touch), gpu, cores, memory, touch);
it('old phones start light, others in the middle, computers with everything', () => {
  expect(level('Adreno (TM) 506', 8, 3, true)).toBe('light'); expect(level('Mali-G52', 8, 4, true)).toBe('light'); expect(level('Mali-G715', 4, 4, true)).toBe('light');
  expect(level('Apple GPU', 4, 8, true)).toBe('middle'); expect(level('Adreno (TM) 740', 8, 8, true)).toBe('middle');
  expect(level('Apple M2', 8, 8, false)).toBe('high'); expect(level('Google SwiftShader', 8, 8, false)).toBe('light');
});
it('every level asks for less than the next', () => {
  for (let i = 1; i < LEVELS.length; i++) { const a = LOOKS[LEVELS[i - 1]], b = LOOKS[LEVELS[i]]; expect(a.far).toBeLessThan(b.far); expect(a.pixels).toBeLessThan(b.pixels); expect(a.folk).toBeLessThan(b.folk); expect(a.rough).toBeGreaterThan(b.rough); }
});
it('leaves out what is far, small things first, and brings it all back', () => {
  const at = (x: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()); m.position.set(x, 1, 50); m.updateMatrixWorld(); return m; };
  const house = at(110), bench = at(110), near = at(60), far = new Far(), eye = new THREE.Vector3(50, 1, 50); far.add(house, 1); far.add(bench, 0.45); far.add(near, 0.45);
  far.look(eye, 100); expect([house, bench, near].map((o) => o.layers.mask)).toEqual([1, 0, 1]); expect(far.out).toBe(1);
  far.look(eye.clone().setX(90), 100); expect(bench.layers.mask).toBe(1);
  far.look(eye, 20); far.look(eye, Infinity); expect(far.out).toBe(0); expect(house.visible).toBe(true);
});
