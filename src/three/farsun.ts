/**
 * Shadows for the rest of the town. The sharp ones reach only a few steps around the player; beyond them lies a second, wide picture of
 * everything that stands still, drawn anew only after a longer way. Import before the first material.
 */
import * as THREE from 'three';
import { light } from './behind.js';
import { SIGHT } from './lean.js';

/** What is on this layer throws wide shadows; what is only on this layer is not seen otherwise. */
export const WIDE = 3;
const SIZE = 2048, REACH = 190, AGAIN = 32;
const map = new THREE.WebGLRenderTarget(SIZE, SIZE), deep = (map.depthTexture = new THREE.DepthTexture(SIZE, SIZE, THREE.UnsignedIntType)); deep.format = THREE.DepthFormat; deep.compareFunction = THREE.LessEqualCompare; deep.minFilter = deep.magFilter = THREE.LinearFilter; deep.clone = () => deep;
/** From a place in the near shadows to the same place in the wide ones. */
const FROM = { value: new THREE.Matrix4() }, ON = { value: 0 }; FROM.value.clone = () => FROM.value; const MAP = { value: deep }, on = new THREE.Vector2(); (ON as { value: unknown }).value = on; on.clone = () => on;

const chunk = THREE.ShaderChunk as Record<string, string>;
chunk.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0 && defined( SHADOWMAP_TYPE_PCF )
#ifdef WIDE_SUN
uniform highp sampler2DShadow wideMap; uniform mat4 wideFrom; uniform vec2 wideOn;
#endif
float sunShadow( sampler2DShadow shadowMap, vec2 size, float much, float bias, float soft, vec4 at, float facing ) {
  vec2 e = abs( at.xy * 2. - 1. ); float edge = max( e.x, e.y );
  float close = edge < 1. ? getShadow( shadowMap, size, much, bias, soft, at ) : 1.;
  #ifndef WIDE_SUN
  return close;
  #else
  if ( edge < .9 || wideOn.x < .5 ) return close;
  vec3 w = ( wideFrom * at ).xyz; vec2 q = abs( w.xy * 2. - 1. ); float rim = max( q.x, q.y ); if ( rim >= 1. ) return close;
  w.z -= wideOn.y * ( .16 + .2 * min( 4., sqrt( 1. - facing * facing ) / max( facing, .1 ) ) );
  float a = interleavedGradientNoise( gl_FragCoord.xy ) * 6.2831853; vec2 d = vec2( cos( a ), sin( a ) ) * .8 / ${SIZE}.;
  float s = ( texture( wideMap, vec3( w.xy + d, w.z ) ) + texture( wideMap, vec3( w.xy - d, w.z ) ) ) * .5;
  return mix( close, mix( s, 1., smoothstep( .88, 1., rim ) ), smoothstep( .9, 1., edge ) );
  #endif
}
#endif
`;
{ const l = chunk.lights_fragment_begin, a = l.replace(/getShadow\( (directionalShadowMap\[ i \][^;]*?), vDirectionalShadowCoord\[ i \] \)/, 'sunShadow( $1, vDirectionalShadowCoord[ i ], dot( geometryNormal, directLight.direction ) )'); if (a === l) throw new Error('three.js changed its shadows'); chunk.lights_fragment_begin = a; }
for (const n of ['standard', 'physical', 'phong', 'lambert', 'toon'] as const) if (THREE.ShaderLib[n]) Object.assign(THREE.ShaderLib[n].uniforms, { wideMap: MAP, wideFrom: FROM, wideOn: ON });

export class FarSun {
  private light = new THREE.DirectionalLight(); private at = new THREE.Vector3(1e9, 0, 0);
  private sun: THREE.DirectionalLight | null = null; private to = new THREE.Vector3(0, 1, 0);
  /** Before the first program is made. Without it no shader asks for the wide map: a map that was never drawn stops the whole picture. */
  constructor(renderer: THREE.WebGLRenderer) {
    if (!chunk.shadowmap_pars_fragment.startsWith('#define WIDE_SUN')) chunk.shadowmap_pars_fragment = '#define WIDE_SUN\n' + chunk.shadowmap_pars_fragment;
    const s = this.light.shadow, c = s.camera; s.map = map; s.mapSize.setScalar(SIZE); c.left = c.bottom = -REACH; c.right = c.top = REACH; c.near = 1; c.far = 520; c.layers.set(WIDE); c.updateProjectionMatrix(); light(this.light); on.y = 1 / (c.far - c.near); this.light.castShadow = true;
    // three.js can draw shadows only in the middle of a picture, so this goes in front of the near ones
    const all = renderer.shadowMap, near = all.render; all.render = (lights: THREE.Light[], scene: THREE.Scene, camera: THREE.Camera) => {
      const sun = this.sun; if (!sun || !lights.includes(sun)) { near.call(all, lights, scene, camera); return; }
      const t = sun.target.position; if (Math.hypot(t.x - this.at.x, t.z - this.at.z) > AGAIN) {
        this.at.copy(t); const l = this.light; l.target.position.copy(t); l.position.copy(t).addScaledVector(this.to, 260); l.updateMatrixWorld(); l.target.updateMatrixWorld();
        const fine = SIGHT.shadow; all.needsUpdate = true; SIGHT.shadow = 0.14; near.call(all, [l], scene, camera); SIGHT.shadow = fine; all.needsUpdate = true;
      }
      near.call(all, lights, scene, camera); FROM.value.copy(sun.shadow.matrix).invert().premultiply(this.light.shadow.matrix); on.x = 1;
    };
  }
  /** Everything here that throws shadows throws wide ones, too. */
  static cast(root: THREE.Object3D) { root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.castShadow) m.layers.enable(WIDE); }); }
  /** For whoever wants to know what lies in the sun: the map, and the way from the world into it. */
  get map() { return deep; } get matrix() { return this.light.shadow.matrix; }
  /** The graphics card forgot everything. */
  again() { this.at.set(1e9, 0, 0); }
  /** sun: the light of the near shadows; to: from the ground to the sun. */
  follow(sun: THREE.DirectionalLight, to: THREE.Vector3) { this.sun = sun; this.to.copy(to); }
}
