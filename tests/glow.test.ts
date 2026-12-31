import * as THREE from 'three';
import { expect, test } from 'vitest';
import { Lens } from '../src/three/lens.js';

/** What the glow is made of: every pass that was drawn, with the size of what it drew into. */
function passes(hdr: boolean, open = 0) {
  const all: { shader: string; u: Record<string, THREE.IUniform>; w: number; h: number; dir?: [number, number] }[] = []; let to: THREE.WebGLRenderTarget | null = null, reads = 0;
  const renderer = { toneMappingExposure: 1, setRenderTarget(t: THREE.WebGLRenderTarget | null) { to = t; }, render(scene: THREE.Scene) {
    const m = (scene.children[0] as THREE.Mesh | undefined)?.material as THREE.ShaderMaterial | undefined; if (!m) return;
    if (to) for (const v of Object.values(m.uniforms)) if (v.value === to.texture) reads++;
    const d = m.uniforms.dir?.value as THREE.Vector2 | undefined; all.push({ shader: m.fragmentShader, u: m.uniforms, w: to?.width ?? 0, h: to?.height ?? 0, dir: d && [d.x, d.y] }); } };
  const lens = new Lens(renderer as unknown as THREE.WebGLRenderer, new THREE.DepthTexture(4, 4), hdr); lens.size(1919, 1079); lens.haze.much.value = 1; lens.draw(new THREE.Scene(), new THREE.PerspectiveCamera(), 1, 10, open); return { all, reads };
}
test('one pixel that is no number never gets into the glow or onto the page', () => {
  for (const hdr of [false, true]) { const { all } = passes(hdr), first = all.find((p) => p.u.cut)!, last = all.at(-1)!; for (const p of [first, last]) expect(p.shader).toContain('floatBitsToUint'); expect(first.shader).toContain('if (!good(c)) continue'); expect(last.shader).toMatch(/if \(!\(good\(n\).*good\(c\)\)\)/); }
});
test('the glow reaches far and leaves no lattice', () => {
  for (const hdr of [false, true]) for (const open of [0, 1]) {
    const { all, reads } = passes(hdr, open), blur = all.filter((p) => p.dir && p.shader.includes('3.231')); expect(reads).toBe(0); // no pass reads what it draws into
    for (const p of blur) expect(Math.round(Math.hypot(p.dir![0] * p.w, p.dir![1] * p.h) * 100)).toBeLessThanOrEqual(100);
    expect(Math.min(...blur.map((p) => p.w))).toBe(Math.ceil(1919 / 64));
  }
});
