/** Crumpled metal: the graphics card pushes a car in where it was hit, scratches the paint there and shows the primer. */
import * as THREE from 'three';

/** For the material of a car whose geometry has `dent`: front, back, left and right, 0 to 1. The car looks towards -z. */
export function dented<M extends THREE.Material>(m: M): M {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (q, r) => {
    old.call(m, q, r);
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 dent; varying float vHurt; varying vec3 vMetal;
float lump(vec3 p){ return sin(p.x * 7.3 + p.y * 4.1) * .45 + sin(p.y * 11.7 - p.z * 5.9 + 1.3) * .33 + sin(p.z * 13.1 + p.x * 9.7 + 4.) * .3; }
vec4 bruise(vec3 p){ return dent * vec4(smoothstep(.75, 2.15, -p.z), smoothstep(.95, 2.2, p.z), smoothstep(.3, .85, -p.x) * (1. - smoothstep(1.1, 1.9, abs(p.z))), smoothstep(.3, .85, p.x) * (1. - smoothstep(1.1, 1.9, abs(p.z)))); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec4 b = bruise(position); float n = lump(position * 1.6), f = lump(position * 4.3 + 2.); vHurt = hub.y == 0. ? max(max(b.x, b.y), max(b.z, b.w)) : 0.; vMetal = position;
  if (hub.y == 0.) {
    transformed.z += b.x * (.42 + .2 * n + .05 * f) - b.y * (.36 + .18 * n + .05 * f);
    transformed.y += (b.x * smoothstep(.55, .95, position.y) * (.13 + .14 * n) - (b.x + b.y) * .05 * (1. + f)) ;
    transformed.x += (b.z - b.w) * (.17 + .09 * n + .03 * f) - sign(position.x) * (b.x + b.y) * .06 * (1. + n);
  } }`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying float vHurt; varying vec3 vMetal;
float grime(vec3 p){ return sin(p.x * 23. + p.z * 7.) * sin(p.y * 31. - p.z * 11.) * .5 + sin(p.x * 61. + p.y * 53. + p.z * 47.) * .35; }`)
      .replace('#include <normal_fragment_begin>', `if (vHurt > .02) { float g = grime(vMetal), edge = grime(vMetal * .37 + 3.), bare = smoothstep(.62, .8, edge * .5 + g * .25 + vHurt * .62), line = smoothstep(.985, 1., sin(vMetal.y * 61. + vMetal.x * 9. + sin(vMetal.z * 5. + vMetal.x * 4.) * 2.)) * smoothstep(.1, .3, vHurt) * smoothstep(.1, .5, edge);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .235, .23), bare * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62), line * .45); diffuseColor.rgb *= 1. - .4 * vHurt * smoothstep(-.4, .7, g); roughnessFactor = mix(roughnessFactor, .85, min(1., vHurt * .9)); }
#include <normal_fragment_begin>`)
      // Creases catch the light: the surface as it is now, not as it was built
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (vHurt > .03) { vec3 flat_ = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (dot(flat_, normal) < 0.) flat_ = -flat_; normal = normalize(mix(normal, flat_, min(.9, vHurt * 1.6))); }`);
  };
  m.customProgramCacheKey = () => key + 'dents'; return m;
}
export const bruises = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
export const NONE: readonly [number, number, number, number] = [0, 0, 0, 0];
