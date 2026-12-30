/** The big rockets over the square as real lights in the sky, and the sparks of a sparkler in somebody's hand. */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import type { Burst } from '../bursts.js';
import { SPARKS, sparks } from '../fireworks.js';
import { LAND, LANDED } from './land.js';

const MOST = 24, N = MOST * SPARKS;
export class Shells {
  readonly lights: THREE.Points; private at = new Float32Array(N * 3); private ink = new Float32Array(N * 4); private u = { scale: { value: 800 } };
  constructor() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('ink', new THREE.BufferAttribute(this.ink, 4).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
    this.lights = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: 'attribute vec4 ink; uniform float scale; varying vec4 k; void main(){ k = ink; vec4 v = viewMatrix * vec4(position, 1.); gl_PointSize = clamp(scale * 1.9 / max(1., -v.z), 4., 60.); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying vec4 k; void main(){ float r = length(gl_PointCoord * 2. - 1.); float hot = 1. - smoothstep(.0, .42, r), soft = pow(max(0., 1. - r), 2.); gl_FragColor = vec4((k.rgb * soft * .9 + mix(k.rgb, vec3(1.), .6) * hot * 1.8) * k.a, 1.); }' }));
    this.lights.frustumCulled = false; this.lights.renderOrder = 4; this.lights.visible = false;
  }
  /** scale: pixels that one metre has a metre away. */
  update(bursts: Burst[] | undefined, now: number, scale: number) {
    let n = 0; for (const b of bursts ?? []) if (b.kind === 'rocket' && b.high) { const base = heightAt(b.x, b.y); sparks(b, now, (s) => { if (n >= N) return; this.at.set([s.x, s.h + base, s.y], n * 3); this.ink.set([s.r, s.g, s.b, s.a], n * 4); n++; }); }
    if (!n && !this.lights.visible) return; this.lights.visible = n > 0; this.u.scale.value = scale; const g = this.lights.geometry; g.setDrawRange(0, n); g.attributes.position.needsUpdate = g.attributes.ink.needsUpdate = true;
  }
}
/** Seconds, for all sparklers. */
export const SPARKLING = { value: 0 };
let shine: THREE.ShaderMaterial | undefined;
/** Sparks that fly off the tip, at this height over the fist. */
export function sparkle(tip: number): THREE.Points {
  const n = 110, g = new THREE.BufferGeometry(), at = new Float32Array(n * 3), way = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const z = 1 - (2 * i + 1) / n, a = i * 2.39996, w = Math.sqrt(1 - z * z); at.set([0, tip, 0], i * 3); way.set(i ? [Math.cos(a) * w, z, Math.sin(a) * w, (i * 0.61803) % 1] : [0, 0, 0, -1], i * 4); }
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('way', new THREE.BufferAttribute(way, 4));
  shine ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { land: LAND, time: SPARKLING },
    vertexShader: LANDED + 'attribute vec4 way; uniform float time; varying float a; varying float core; void main(){ core = way.w < 0. ? 1. : 0.; float q = time * 3.4 + way.w, t = fract(q), turn = floor(q) * 2.4 + way.w * 9.; vec3 d = vec3(way.x * cos(turn) - way.z * sin(turn), way.y, way.x * sin(turn) + way.z * cos(turn)); vec3 p = position + (d * .27 * sqrt(t) * (.5 + fract(way.w * 7.3)) - vec3(0., .1 * t * t, 0.)) * (1. - core); a = core > .5 ? .8 + .2 * sin(time * 47.) : 1. - t; vec4 v = modelMatrix * vec4(p, 1.); v.y += landHeight(modelMatrix[3].xz); v = viewMatrix * v; gl_PointSize = clamp((core > .5 ? 330. : 24.) / max(.3, -v.z), 1.5, 420.); gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying float a; varying float core; void main(){ float r = length(gl_PointCoord * 2. - 1.), s = pow(max(0., 1. - r), core > .5 ? 3. : 1.); gl_FragColor = vec4(mix(vec3(1., .82, .45), vec3(1., .74, .36), core) * s * a * (core > .5 ? .9 : 1.7), 1.); }' });
  const p = new THREE.Points(g, shine); p.frustumCulled = false; p.renderOrder = 4; return p;
}
