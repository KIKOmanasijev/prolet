import { expect, it } from 'vitest';
import * as THREE from 'three';
import { lookingGlass } from '../src/three/lookingglass';

it('the mirror draws with the programs the town already has', () => {
  // three picks the program by the colours of the target, and tone mapping only for the screen or what counts as one
  const t = lookingGlass(new THREE.PlaneGeometry(1, 1), 64, 64).getRenderTarget() as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean };
  expect(t.isXRRenderTarget).toBe(true); expect(t.texture.colorSpace).toBe(THREE.SRGBColorSpace);
});
