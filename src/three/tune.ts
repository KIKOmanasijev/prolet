/** Makes three.js skip work that cannot be seen. The picture stays the same: a lamp that does not reach a spot adds nothing to it. */
import * as THREE from 'three';

const chunk = THREE.ShaderChunk as Record<string, string>, DIRECT = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
let s = chunk.lights_fragment_begin;
// Lamps: only for spots they reach, on the side that faces them; rough things have no highlight worth computing
s = s.replace(/(NUM_POINT_LIGHTS > 0[\s\S]*?)RE_Direct\( directLight/, `$1if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0. ) if ( material.roughness > .7 ) reflectedLight.directDiffuse += dot( geometryNormal, directLight.direction ) * directLight.color * BRDF_Lambert( material.diffuseContribution ); else RE_Direct( directLight`);
// The sun: no looking up shadows on sides that are turned away, and no light where the shadow is full
s = s.replace(/(NUM_DIR_LIGHTS > 0[\s\S]*?)\( directLight\.visible && receiveShadow \)([\s\S]*?)RE_Direct\( directLight/, '$1( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. )$2if ( dot( geometryNormal, directLight.direction ) > 0. ) RE_Direct( directLight');
if (s.split(DIRECT).length !== chunk.lights_fragment_begin.split(DIRECT).length) throw new Error('three.js changed its lights');
// three.js writes its loop out once for every lamp: seven times all the light in every program. One real loop is the same light, and much less to compile before the town can be shown
const once = (t: string) => { const u = t.replace(/#pragma unroll_loop_(start|end)/g, '').replace(/#if defined\( USE_SHADOWMAP \) && \( UNROLLED_LOOP_INDEX[\s\S]*?#endif/, ''); if (/UNROLLED|pragma/.test(u) || u.length > t.length - 300) throw new Error('three.js changed its loop over the lamps'); return u; };
// All lamps that shine lie in one ball: outside of it nobody looks at any of them. In the space of the eye; radius 0 for none
export const LIT = { value: new THREE.Vector4() }; LIT.value.clone = () => LIT.value;
{ const from = '#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', to = '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )', a = s.indexOf(from), b = s.indexOf(to); if (a < 0 || b < a) throw new Error('three.js changed its lamps');
  const part = once(s.slice(a, b)), end = part.lastIndexOf('#endif'), first = part.indexOf('\n') + 1; s = s.slice(0, a) + part.slice(0, first) + 'if ( dot( geometryPosition - litBall.xyz, geometryPosition - litBall.xyz ) < litBall.w * litBall.w ) {\n' + part.slice(first, end) + '}\n' + part.slice(end) + s.slice(b); }
for (const n of ['standard', 'physical', 'phong', 'lambert', 'toon'] as const) if (THREE.ShaderLib[n]) (THREE.ShaderLib[n].uniforms as Record<string, unknown>).litBall = LIT;
chunk.lights_pars_begin = 'uniform vec4 litBall;\n' + chunk.lights_pars_begin;
chunk.lights_fragment_begin = s;
const far = 'vec3 lVector = pointLight.position - geometryPosition;';
if (!chunk.lights_pars_begin.includes(far)) throw new Error('three.js changed its lamps');
chunk.lights_pars_begin = chunk.lights_pars_begin.replace(far, `${far}
\t\tif ( pointLight.color.r <= 0. || dot( lVector, lVector ) >= pointLight.distance * pointLight.distance ) { light.visible = false; light.color = vec3( 0. ); light.direction = vec3( 0., 1., 0. ); return; }`);

/**
 * Where the lamps are, seen from the eye, and what they give: four of them in one setting. three.js tells every program about every lamp for every
 * picture, dark ones too, because the eye moves: 480 orders for lamps that are off. These here stay all zero by day and are not sent again.
 * In the columns: where and how far it reaches; its light.
 */
const shared = () => { const u = { value: new THREE.Matrix4().set(...(Array(16).fill(0) as Parameters<THREE.Matrix4['set']>)) }; u.value.clone = () => u.value; return u; };
const LAMPS = { lampAtA: shared(), lampAtB: shared(), lampHueA: shared(), lampHueB: shared() };
/** How the shadow map lies in the town: one for all programs, sent again only when it moves. Belongs to the sun. */
export const SUNMAP = shared();
/** Most lamps that can shine at once. */ export const MOST = 8;
const at = new THREE.Vector3();
/** Once for every eye that looks at the town, before it is drawn. */
export function lampsFor(camera: THREE.Camera, lamps: THREE.PointLight[]) {
  for (let i = 0; i < MOST; i++) {
    const l = lamps[i], on = !!l && l.visible && l.intensity > 0, k = (i % 4) * 4, a = (i < 4 ? LAMPS.lampAtA : LAMPS.lampAtB).value.elements, h = (i < 4 ? LAMPS.lampHueA : LAMPS.lampHueB).value.elements;
    if (on) { at.copy(l.position).applyMatrix4(camera.matrixWorldInverse); a[k] = at.x; a[k + 1] = at.y; a[k + 2] = at.z; a[k + 3] = l.distance; h[k] = l.color.r * l.intensity; h[k + 1] = l.color.g * l.intensity; h[k + 2] = l.color.b * l.intensity; h[k + 3] = l.decay; }
    else for (let q = 0; q < 4; q++) a[k + q] = h[k + q] = 0;
  }
}
{
  const swap = (name: string, from: string, to: string) => { if (!chunk[name].includes(from)) throw new Error(`three.js changed ${name}`); chunk[name] = chunk[name].replace(from, to); };
  swap('lights_pars_begin', 'uniform PointLight pointLights[ NUM_POINT_LIGHTS ];', `uniform mat4 lampAtA, lampAtB, lampHueA, lampHueB;
\tPointLight lampOf( const in int n ) { vec4 a = n < 4 ? lampAtA[ n & 3 ] : lampAtB[ n & 3 ], h = n < 4 ? lampHueA[ n & 3 ] : lampHueB[ n & 3 ]; PointLight l; l.position = a.xyz; l.distance = a.w; l.color = h.rgb; l.decay = h.w; return l; }`);
  swap('lights_fragment_begin', 'pointLight = pointLights[ i ];', 'pointLight = lampOf( i );');
  swap('shadowmap_pars_vertex', 'uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];', 'uniform mat4 sunMap;'); swap('shadowmap_vertex', 'directionalShadowMatrix[ i ]', 'sunMap');
  for (const n of ['standard', 'physical', 'phong', 'lambert', 'toon', 'shadow'] as const) if (THREE.ShaderLib[n]) Object.assign(THREE.ShaderLib[n].uniforms, LAMPS, { sunMap: SUNMAP });
}

/** Real see-through glass draws the whole town twice. A thin pane that reflects looks the same on a small lamp. */
export function thin(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined; if (!m?.transmission) return;
    (o as THREE.Mesh).material = new THREE.MeshStandardMaterial({ name: m.name, color: m.color, map: m.map, normalMap: m.normalMap, roughness: m.roughness, roughnessMap: m.roughnessMap, transparent: true, opacity: 0.22, depthWrite: false, side: m.side, envMapIntensity: 1.6 });
  });
  return root;
}

/** Shadows are drawn with one material for everything, and its program is looked up anew whenever a crowd of the same thing follows a single thing: hundreds of times per picture. With one for each sort, never. */
const sorts = new Map<string, THREE.MeshDepthMaterial>();
export function sorted(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh, q = m.material as THREE.MeshStandardMaterial;
    // Thin sheets one sees through, like panes and eyelashes, were drawn twice, back and front, and set up anew each time
    if (m.isMesh && !Array.isArray(q) && q.transparent && q.side === THREE.DoubleSide) q.forceSinglePass = true;
    if (!m.isMesh || m.customDepthMaterial || Array.isArray(q) || q.alphaTest > 0 || q.alphaMap || q.alphaToCoverage || q.displacementMap) return; // those have their own already
    const i = m as THREE.InstancedMesh, key = `${i.isInstancedMesh ? (i.instanceColor ? 2 : 1) : 0}${(m as unknown as THREE.SkinnedMesh).isSkinnedMesh ? 's' : ''}${m.geometry.attributes.color?.itemSize === 4 ? 'a' : ''}`;
    m.customDepthMaterial = sorts.get(key) ?? sorts.set(key, new THREE.MeshDepthMaterial()).get(key)!;
  });
}

/** How long the graphics card really worked on the last pictures, in ms. Zero while unknown: not every browser tells. */
export class Meter {
  ms = 0;
  private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; private asked: WebGLQuery[] = []; private open = false; private n = 0;
  constructor(private gl: WebGL2RenderingContext) { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); }
  /** One picture in eight is enough. */
  begin() { if (!this.ext || this.n++ % 8 || this.asked.length > 3) return; const q = this.gl.createQuery(); if (!q) return; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.asked.push(q); this.open = true; }
  end() {
    if (!this.ext) return; const gl = this.gl;
    if (this.open) { gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.open = false; return; }
    const q = this.asked[0]; if (!q || !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return;
    const t = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); this.asked.shift();
    if (!gl.getParameter(this.ext.GPU_DISJOINT_EXT) && t > 0 && t < 200) this.ms = this.ms ? this.ms * 0.8 + t * 0.2 : t;
  }
}

/** Cuts big things into squares of the town, so what is out of sight is not drawn. Everything in root stands still. */
export function cells(root: THREE.Object3D, size = 90) {
  const todo: THREE.Mesh[] = []; root.updateMatrixWorld(true);
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && m.frustumCulled && !Array.isArray(m.material) && !m.material.transparent) todo.push(m); });
  const key = (x: number, z: number) => `${Math.floor(x / size)},${Math.floor(z / size)}`, v = new THREE.Vector3();
  for (const m of todo) {
    const like = (o: THREE.Mesh) => { o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; o.renderOrder = m.renderOrder; o.name = m.name; o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); if (m.customDepthMaterial) o.customDepthMaterial = m.customDepthMaterial; m.parent!.add(o); };
    if ((m as THREE.InstancedMesh).isInstancedMesh) {
      const all = m as THREE.InstancedMesh, by = new Map<string, number[]>(), M = new THREE.Matrix4(), C = new THREE.Color(); if (all.count < 20) continue;
      for (let i = 0; i < all.count; i++) { all.getMatrixAt(i, M); v.setFromMatrixPosition(M).applyMatrix4(m.matrixWorld); const k = key(v.x, v.z); (by.get(k) ?? by.set(k, []).get(k)!).push(i); }
      if (by.size < 2) continue;
      for (const list of by.values()) { const o = new THREE.InstancedMesh(m.geometry, m.material, list.length); list.forEach((i, n) => { all.getMatrixAt(i, M); o.setMatrixAt(n, M); if (all.instanceColor) { all.getColorAt(i, C); o.setColorAt(n, C); } }); o.computeBoundingSphere(); like(o); }
      m.removeFromParent(); all.dispose(); continue;
    }
    const g = m.geometry, ix = g.index, p = g.attributes.position; if (!ix || ix.count < 45000) continue;
    const by = new Map<number, number[]>(), n = p.count, e = m.matrixWorld.elements, X = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); X[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; Z[i] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    const at = ix.array; let k = NaN, l: number[] = [];
    for (let i = 0; i < ix.count; i += 3) { const a = at[i], b = at[i + 1], c = at[i + 2], q = Math.floor((X[a] + X[b] + X[c]) / 3 / size) * 8192 + Math.floor((Z[a] + Z[b] + Z[c]) / 3 / size); if (q !== k) { k = q; l = by.get(q) ?? []; if (!l.length) by.set(q, l); } l.push(a, b, c); }
    { const rest: number[] = []; for (const [k, l] of by) if (l.length < 1800) { for (const i of l) rest.push(i); by.delete(k); } if (rest.length) by.set(NaN, rest); } // wide things, like the hills, are not worth cutting
    if (by.size < 2) continue; const own = new Int32Array(n);
    for (const list of by.values()) {
      // Each with its own corners, so that it can be simplified, stored and let go by itself
      const back: number[] = [], q = new THREE.BufferGeometry(), index = list.map((v) => { if (!own[v]) { back.push(v); own[v] = back.length; } return own[v] - 1; }); for (const v of back) own[v] = 0;
      for (const [n, a] of Object.entries(g.attributes)) q.setAttribute(n, picked(a as THREE.BufferAttribute, back)); q.setIndex(index);
      const box = new THREE.Box3(); for (const i of list) box.expandByPoint(v.fromBufferAttribute(p as THREE.BufferAttribute, i)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      like(new THREE.Mesh(q, m.material));
    }
    m.removeFromParent();
  }
  return still(root);
}
/** Some corners out of many. */
function picked(a: THREE.BufferAttribute, which: number[]) {
  const s = a.itemSize; if (!(a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) { const from = a.array, to = new (from.constructor as new (n: number) => THREE.TypedArray)(which.length * s); which.forEach((v, i) => { for (let k = 0; k < s; k++) to[i * s + k] = from[v * s + k]; }); const b = new THREE.BufferAttribute(to, s, a.normalized); b.setUsage(a.usage); return b; }
  const b = new THREE.BufferAttribute(new Float32Array(which.length * s), s); which.forEach((v, i) => { for (let k = 0; k < s; k++) b.setComponent(i, k, a.getComponent(v, k)); }); return b;
}
/** Nothing in here ever moves, so nobody has to ask every time. */
export function still<O extends THREE.Object3D>(root: O): O { root.updateMatrixWorld(true); root.updateMatrixWorld = () => {}; return root; }
