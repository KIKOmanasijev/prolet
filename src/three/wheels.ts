/** Wheels that roll and steer, although a car is drawn in one piece: the graphics card turns them. */
import * as THREE from 'three';

/** How far the front wheels turn, in radians. */
export const LOCK = 0.42;
/** Tells the wheels from the rest of a car: each corner of a wheel knows the middle of it, and if it steers. axles: front and back; r: radius, which is also how high the middle is; x: from here outwards it is wheel. */
export function hubs(g: THREE.BufferGeometry, axles: readonly number[], r: number, x: number) {
  const p = g.attributes.position, hub = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { const k = axles.findIndex((z) => Math.hypot(p.getY(i) - r, p.getZ(i) - z) < r + 0.004); if (k >= 0 && Math.abs(p.getX(i)) > x) hub.set([Math.sign(p.getX(i)) * (x + 0.1), r, axles[k], k ? 0 : 1], i * 4); }
  g.setAttribute('hub', new THREE.BufferAttribute(hub, 4)); return g;
}
/** For the material of a car with hubs: `go` is how far the wheels of each car have rolled and where they point. */
export function turning<M extends THREE.Material>(m: M): M {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (q, r) => {
    old.call(m, q, r); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 hub; attribute vec2 go; vec3 wheel(vec3 p){ if (hub.y == 0.) return p; float c = cos(go.x), s = sin(go.x); p.yz = vec2(c * p.y - s * p.z, s * p.y + c * p.z); c = cos(go.y * hub.w); s = sin(go.y * hub.w); p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x); return p; }')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = wheel(objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = wheel(transformed - hub.xyz) + hub.xyz;');
  };
  m.customProgramCacheKey = () => key + 'wheels'; return m;
}
export const goes = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); a.setUsage(THREE.DynamicDrawUsage); return a; };
