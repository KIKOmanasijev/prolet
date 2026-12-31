import { expect, it } from 'vitest';
import { OX, OY } from '../shared/size.js';
import * as THREE from 'three';
import { CLEAR, judge, LEVELS, LOOKS, Pacer, starts, strongPhone } from '../src/three/quality.js';
import { Far } from '../src/three/far.js';

const level = (gpu: string, cores: number, memory: number, touch: boolean) => starts(judge(gpu, cores, memory, touch), gpu, cores, memory, touch);
it('old phones start light, others in the middle, computers with everything', () => {
  expect(level('Adreno (TM) 506', 8, 3, true)).toBe('light'); expect(level('Mali-G52', 8, 4, true)).toBe('light'); expect(level('Mali-G715', 4, 4, true)).toBe('light');
  expect(level('Apple GPU', 4, 8, true)).toBe('middle'); expect(level('Adreno (TM) 740', 8, 8, true)).toBe('middle');
  expect(level('Apple M2', 8, 8, false)).toBe('high'); expect(level('Google SwiftShader', 8, 8, false)).toBe('light');
});
it('graphics inside the processor of a laptop are not a real card', () => {
  const quick = (gpu: string) => judge(`ANGLE (${gpu} Direct3D11 vs_5_0 ps_5_0, D3D11)`, 12, 32, false).quick;
  for (const g of ['Intel, Intel(R) Graphics (0x00007D45)', 'Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6)', 'Intel, Intel(R) UHD Graphics 620', 'Intel, Intel(R) Arc(TM) Graphics', 'AMD, AMD Radeon(TM) Graphics', 'AMD, AMD Radeon(TM) Vega 8 Graphics', 'AMD, AMD Radeon 780M Graphics']) expect(quick(g), g).toBe(true);
  expect(judge('Intel(R) Graphics', 12, 32, false).laptop).toBe(true); expect(judge('Apple M2', 8, 8, false).laptop).toBe(false);
  for (const g of ['NVIDIA, NVIDIA GeForce RTX 3060', 'AMD, AMD Radeon RX 6600', 'Intel, Intel(R) Arc(TM) A750 Graphics', 'Intel, Intel(R) Arc(TM) B580 Graphics', 'Apple, Apple M2']) expect(quick(g), g).toBe(false);
});
it('every level asks for less than the next', () => {
  for (let i = 1; i < LEVELS.length; i++) { const a = LOOKS[LEVELS[i - 1]], b = LOOKS[LEVELS[i]]; expect(a.far).toBeLessThan(b.far); expect(a.pixels).toBeLessThan(b.pixels); expect(a.folk).toBeLessThan(b.folk); expect(a.rough).toBeGreaterThan(b.rough); }
});
it('leaves out what is far, small things first, and brings it all back', () => {
  const at = (x: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()); m.position.set(x + OX, 1, OY + 50); m.updateMatrixWorld(); return m; };
  const house = at(110), bench = at(110), near = at(60), far = new Far(), eye = new THREE.Vector3(OX + 50, 1, OY + 50); far.add(house, 1); far.add(bench, 0.45); far.add(near, 0.45);
  far.look(eye, 100); expect([house, bench, near].map((o) => o.layers.mask)).toEqual([1, 0, 1]); expect(far.out).toBe(1);
  far.look(eye.clone().setX(OX + 90), 100); expect(bench.layers.mask).toBe(1);
  far.look(eye, 20); far.look(eye, Infinity); expect(far.out).toBe(0); expect(house.visible).toBe(true);
});
it('good phones get everything from the start', () => {
  expect(strongPhone('Apple GPU', 8, 402, 3)).toBe(true); expect(strongPhone('Apple GPU', 8, 375, 3)).toBe(false); expect(strongPhone('Apple GPU', 8, 414, 2)).toBe(false);
  expect(strongPhone('Adreno (TM) 750', 8, 412, 3.5)).toBe(true); expect(strongPhone('Adreno (TM) 619', 8, 412, 3.5)).toBe(false); expect(strongPhone('Mali-G715', 4, 412, 3)).toBe(false);
  expect(starts(judge('Apple GPU', 6, 8, true), 'Apple GPU', 6, 8, true, true)).toBe('high');
});
it('a phone that shows 30 pictures a second to save its battery stays sharp', () => {
  const p = new Pacer(); let low = 0; for (let i = 0; i < 200; i++) { p.step(33.4, true, 0); if (p.quality < 1) low++; } expect(low).toBeLessThan(25); expect(LOOKS.middle.shade).toBe(true);
});
it('fewer pixels where they help, and no swinging up and down', () => {
  const p = new Pacer(), seen: number[] = []; let turns = 0, dir = 0; for (let i = 0; i < 120; i++) { const mean = 8 + 26 * p.quality ** 2; p.step(mean, mean > 27, 0); seen.push(p.quality); }
  expect(seen.at(-1)!).toBeLessThan(0.92); expect(seen.at(-1)!).toBeGreaterThan(0.6); for (let i = 1; i < seen.length; i++) { const d = Math.sign(seen[i] - seen[i - 1]); if (d && dir && d !== dir) turns++; if (d) dir = d; } expect(turns).toBeLessThan(9);
});

it('a phone never gets a picture nobody can make out, however slow it is', () => {
  const p = new Pacer(0.8); for (let i = 0; i < 60; i++) p.step(90 - i, true, 0); expect(p.quality).toBeGreaterThanOrEqual(0.8);
  expect(874 * Math.sqrt(CLEAR.pixels / (874 * 402)) * 0.8).toBeGreaterThan(1200);
});
