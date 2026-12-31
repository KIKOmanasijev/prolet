/** What light and weather do to every surface. It is part of three.js's own shaders, so everything in the town shares it. Import before the first material. */
import * as THREE from 'three';
import { ROOF } from '../../shared/world.js';
import { LANDED, LAND } from './land.js';

/** 1 under the roof of the bar and its terrace, where it stays dry. */
const roofed = (v: string) => { const f = (n: number) => n.toFixed(2); return `(step(${f(ROOF.x)}, ${v}.x) * step(${v}.x, ${f(ROOF.x + ROOF.w)}) * step(${f(ROOF.y)}, ${v}.y) * step(${v}.y, ${f(ROOF.y + ROOF.h)}))`; };

/** x: how wet the streets are, y: how hard it rains, z: time in seconds. One for all materials. */
export const AIR = { value: new THREE.Vector4() };
AIR.value.clone = () => AIR.value;
const chunk = THREE.ShaderChunk as Record<string, string>;
for (const n of ['standard', 'physical'] as const) (THREE.ShaderLib[n].uniforms as Record<string, unknown>).air = AIR;
chunk.lights_physical_pars_fragment = `uniform vec4 air;
#ifdef WETS
float airHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float airNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(airHash(i), airHash(i + vec2(1,0)), f.x), mix(airHash(i + vec2(0,1)), airHash(i + vec2(1,1)), f.x), f.y); }
#endif
${chunk.lights_physical_pars_fragment}`;
// Whatever lies under the open sky and looks up gets dark and shiny; in the hollows of the street stand puddles
chunk.lights_physical_fragment = `
#ifdef WETS
if (air.x > 0.) { float airUp = dot(nonPerturbedNormal, viewMatrix[1].xyz);
  if (airUp > .55) { float soaked = air.x * smoothstep(.55, .9, airUp); vec2 airAt = (cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz).xz; soaked *= 1. - ${roofed('airAt')};
    #ifdef USE_INSTANCING
    float pool = 0.;
    #else
    float pool = airUp > .985 ? smoothstep(.0, .09, airNoise(airAt * .42) * .62 + airNoise(airAt * 1.5 + 9.) * .38 - mix(.86, .57, air.x)) : 0.;
    #endif
    float lush = smoothstep(1.35, 1.8, diffuseColor.g / (diffuseColor.b + .001)); pool *= (1. - lush) * step(.001, soaked); // grass drinks it
    diffuseColor.rgb *= 1. - soaked * mix(.36, .62, pool); roughnessFactor = mix(roughnessFactor, mix(min(roughnessFactor, mix(.42, .85, lush)), .03, pool), soaked);
    vec3 still_ = nonPerturbedNormal;
    if (air.y > 0. && pool > 0.) { vec2 g = airAt * 3.2, c = floor(g), f = fract(g) - .5; float w = airHash(c), t = fract(air.z * 1.4 + w), d = length(f + (vec2(airHash(c + 7.), airHash(c + 3.)) - .5) * .5), ring = sin((d - t * .5) * 42.) * smoothstep(.09, .0, abs(d - t * .5)) * (1. - t); still_ = normalize(still_ + (viewMatrix * vec4(f.x, 0., f.y, 0.)).xyz * ring * air.y * .9); }
    normal = normalize(mix(normal, still_, soaked * mix(.45, 1., pool))); } }
#endif
${chunk.lights_physical_fragment}`;

// A diffuse visibility approximation for the bar, independent of time and of the camera.
// The shopfront admits a wide band of sky, the high back windows a narrower one.
chunk.lights_fragment_end += `
#ifdef STANDARD
{
  vec3 room = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz - vec3(${ROOF.x}.0,0.,${ROOF.y}.0);
  if (room.x > 0. && room.x < 29. && room.z > 0. && room.z < 24. && room.y < 3.35) {
    float depth = smoothstep(.1,11.,room.z);
    float roof = smoothstep(0.,2.,min(room.x,29.-room.x)) * smoothstep(0.,3.,room.z) * (1. - smoothstep(21.,24.,room.z));
    float windowLight = exp(-.35 * abs(room.z-5.5)) + .38 * exp(-.55 * abs(room.z-21.));
    float access = mix(1., .32 + .48 * windowLight + .2 * (1. - depth), roof);
    reflectedLight.indirectDiffuse *= vec3(access) + vec3(.08,.032,.008) * (1. - access);
    reflectedLight.indirectSpecular *= mix(access, 1., .42);
    // Window tables stay lit from across the park, beyond the nearest real point lights.
    float inside = smoothstep(4.8,6.,room.z);
    float fixtures = .53 + .47 * cos((room.x-1.3)*2.8) * cos((room.z-9.4)*2.4);
    float spill = mix(.24 * smoothstep(0.,4.8,room.z), .19 + fixtures * 1.32, inside);
    reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.,.49,.165) * roof * air.w * spill * (1. - .6*smoothstep(2.5,3.35,room.y));
    reflectedLight.indirectSpecular += vec3(.075,.043,.016) * air.w * inside * roof;
  }
}
#endif
`;

/** The picture as a good lens sees it: bright parts roll off softly, shadows keep a little blue, light a little gold. */
chunk.tonemapping_pars_fragment = chunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure / .6; const mat3 inM = mat3( vec3( 0.59719, 0.07600, 0.02840 ), vec3( 0.35458, 0.90834, 0.13383 ), vec3( 0.04823, 0.01566, 0.83777 ) ), outM = mat3( vec3( 1.60475, -0.10208, -0.00327 ), vec3( -0.53108, 1.10813, -0.07276 ), vec3( -0.07367, -0.00605, 1.07602 ) );
  // Leave headroom for sunlit render and car paint. Keep black at zero
  // while lifting the toe slightly, before the single display transfer.
  color = max(color, vec3(0.));
  color /= 1. + .10 * max(color.r, max(color.g, color.b));
  color = clamp(outM * RRTAndODTFit(inM * color), 0., 1.);
  color += .075 * color * (1. - color) * (1. - color);
  float l = dot(color, vec3(.2126, .7152, .0722)); color = mix(vec3(l), color, .965);
  vec3 tint = mix(vec3(.977, 1., 1.04), vec3(1.014, 1., .978), smoothstep(.03, .55, l));
  return clamp(color * mix(tint, vec3(1.), smoothstep(.65, .96, l)), 0., 1.); }`);

/** These surfaces lie under the open sky and get wet. Before their first picture. */
export function wets(root: THREE.Object3D) { root.traverse((o) => { const m = (o as THREE.Mesh).material; for (const q of Array.isArray(m) ? m : m ? [m] : []) if ((q as THREE.MeshStandardMaterial).isMeshStandardMaterial && !q.transparent && !(q.alphaTest > 0)) (q as THREE.MeshStandardMaterial).defines = { ...(q as THREE.MeshStandardMaterial).defines, WETS: '' }; }); }

/** Rain around the camera: every drop is a short line that starts again on top. */
export class Rain {
  readonly mesh: THREE.LineSegments; private u = { land: LAND, eye: { value: new THREE.Vector3() }, time: { value: 0 }, much: { value: 0 }, light: { value: 1 } };
  constructor(n: number) {
    const at = new Float32Array(n * 6), end = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const p = [Math.random(), Math.random(), Math.random()]; at.set([...p, ...p], i * 6); end.set([0, 1], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('end', new THREE.BufferAttribute(end, 1));
    this.mesh = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `${LANDED}attribute float end; uniform vec3 eye; uniform float time, much; varying float a;
      void main(){ vec3 box = vec3(22., 11., 22.), p = position * box; p.y -= time * (9. + 3. * fract(position.x * 91.7)); p.x += time * .9; p = mod(p - eye, box) - box * .5; float far = length(p.xz); p += eye; a = (1. - end * .8) * .22 * smoothstep(11., 6., far) * smoothstep(.4, 1.6, far) * step(fract(position.z * 57.3), much) * (1. - ${roofed('p.xz')}); p.y += end * .19; p.x -= end * .03; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'uniform float light; varying float a; void main(){ gl_FragColor = vec4(vec3(.74, .8, .86) * light, a); }' }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  update(eye: THREE.Vector3, time: number, much: number, light: number) { this.mesh.visible = much > 0.01; this.u.eye.value.copy(eye); this.u.time.value = time % 1000; this.u.much.value = much; this.u.light.value = light; }
}
