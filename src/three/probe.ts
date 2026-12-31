/**
 * What shiny things mirror. Now and then the houses, trees and streets around the player are drawn small, one side per picture,
 * and paint, chrome and glass get that instead of an empty sky.
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { WIDE } from './farsun.js';
import { flat } from './land.js';
import { SIGHT } from './lean.js';
import { LIT } from './tune.js';

/** On this layer besides WIDE: the ground and the sky, which throw no shadow but show in a mirror. */
export const MIRRORED = 4;
const SIZE = 160, AGAIN = 14;

export class Probe {
  private cube: THREE.WebGLCubeRenderTarget; private eyes: THREE.CubeCamera; private dome = new THREE.Scene(); private side = -1; private at = new THREE.Vector3(1e9, 0, 0); private night = -1; private grey = -1;
  private made: THREE.WebGLRenderTarget | null = null; private shiny = new Set<THREE.MeshStandardMaterial>(); private inside = false; private wait = 0; private own = new WeakMap<THREE.Material, number>();
  /** moving: cars, whose shapes come and go. */
  constructor(private renderer: THREE.WebGLRenderer, private env: THREE.PMREMGenerator, private scene: THREE.Scene, private moving: THREE.Object3D, hdr = false) {
    // Drawn in final colours like the picture itself, so no other programs are needed; the light is guessed back from them
    const c = this.cube = hdr ? new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, generateMipmaps: false }) : new THREE.WebGLCubeRenderTarget(SIZE, { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false });
    if (!hdr) { (c as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; c.texture.internalFormat = 'RGBA8'; }
    const e = this.eyes = new THREE.CubeCamera(0.6, 950, c); e.coordinateSystem = renderer.coordinateSystem; e.updateCoordinateSystem(); for (const q of e.children as THREE.PerspectiveCamera[]) { q.layers.set(WIDE); q.layers.enable(MIRRORED); }
    this.dome.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { map: { value: c.texture } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: hdr ? 'varying vec3 d; uniform samplerCube map; void main(){ gl_FragColor = vec4(textureCube(map, d).rgb,1.); }' : 'varying vec3 d; uniform samplerCube map; void main(){ vec3 c = pow(textureCube(map, d).rgb, vec3(2.2)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * mix(.42, .8 + 2.4 * smoothstep(.72, 1., l), smoothstep(-.12, .12, normalize(d).y)), 1.); }' })));
  }
  /** Lights have to be on the layer too, or everything would be drawn with other programs. */
  static show(...all: THREE.Object3D[]) { for (const root of all) root.traverse((o) => o.layers.enable(MIRRORED)); }
  /** Smooth things in here mirror the town. */
  private polish(root: THREE.Object3D, most: number) {
    const consider = (m: THREE.MeshStandardMaterial) => {
      if (!m.isMeshStandardMaterial || this.shiny.has(m)) return;
      if (m.roughness > most && m.metalness < 1 && !(m.metalness >= .45 && m.roughness <= .52)) return;
      this.own.set(m, m.envMapIntensity); this.shiny.add(m); this.give(m);
    };
    root.traverse(o => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
      if (Array.isArray(m)) m.forEach(consider); else if (m) consider(m);
    });
  }
  private give(m: THREE.MeshStandardMaterial) { if (this.made) { m.envMap = this.made.texture; m.envMapIntensity = (this.own.get(m) ?? 1) * 1.05; } }
  still(...roots: THREE.Object3D[]) { for (const r of roots) this.polish(r, 0.12); }
  /** The graphics card forgot everything. */
  again(env: THREE.PMREMGenerator) { this.env = env; this.made = null; this.side = -1; this.at.set(1e9, 0, 0); }
  /** After each picture. */
  tend(x: number, z: number, night: number, grey: number, inside: boolean) {
    if (++this.wait % 40 === 0) this.polish(this.moving, 0.5);
    if (this.side < 0) { if (inside === this.inside && Math.hypot(x - this.at.x, z - this.at.z) < AGAIN && Math.abs(night - this.night) < 0.08 && Math.abs(grey - this.grey) < 0.2) return; this.side = 0; this.inside = inside; this.at.set(x, heightAt(x, z) + 1.3, z); this.night = night; this.grey = grey; }
    const r = this.renderer;
    if (this.side < 6) {
      const e = this.eyes, eye = e.children[this.side] as THREE.PerspectiveCamera, lit = [...LIT.value.toArray()] as [number, number, number, number], { pixel, shadow } = SIGHT, seen = SIGHT.eye.clone(), auto = this.scene.matrixWorldAutoUpdate;
      e.position.copy(this.at); e.updateMatrixWorld(); LIT.value.set(0, 0, 0, 1e5); SIGHT.pixel = 2.5 / SIZE; SIGHT.eye.copy(this.at); this.scene.matrixWorldAutoUpdate = false;
      try { r.setRenderTarget(this.cube, this.side); r.render(this.scene, eye); } finally { r.setRenderTarget(null); LIT.value.set(...lit); SIGHT.pixel = pixel; SIGHT.shadow = shadow; SIGHT.eye.copy(seen); this.scene.matrixWorldAutoUpdate = auto; }
      this.side++; return;
    }
    this.side = -1; const old = this.made; this.made = flat(() => this.env.fromScene(this.dome, 0)); for (const m of this.shiny) this.give(m); old?.dispose();
  }
}
