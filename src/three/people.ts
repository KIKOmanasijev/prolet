/** Everybody in town: real bodies with clothes, hair and a face, dressed from eight numbers. */
import { stumblePose } from './contact.js';
import { bracePose } from '../car-hit.js';
import * as THREE from 'three';
import { shareBones } from './send.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CAMERA, JACKET, SANTA, SHADES } from '../../shared/bag.js';
import { CAMO, DRESS, HAIR_COLOR, isGirl, isPress, jacketOf, PANTS, PRESS_WORD, SHIRT, shirtOf, SKIN, SKIRT, TIGHTS } from '../../shared/look.js';
import type { Actor } from '../render.js';
import type { Outfit } from '../sprites.js';
import { FIRST, texture, there, whole } from './assets.js';
import * as P from './pose.js';
import { Carriage } from './carriage.js';
import { WEAR_TIE, WEAR_VEIL } from '../../shared/wedding.js';
import { bow, veil } from './wedding-wear.js';
import { santa, shades, type Fit } from './carry.js';
import { festive, whiskers } from './claus.js';
import { borrowed, skirt, socks } from './wear.js';
import { astride, helmet } from './moped.js';
import { leanMoving } from './lean.js';

type Body = 'man' | 'tee' | 'woman';
const bodies = {} as Record<Body, THREE.Object3D>, tex: Record<string, THREE.Texture> = {};
/** Average colour of the pictures, so a tint gives the colour that was picked. */
const HAIR_LIGHT: Record<string, number> = { hair0: 3.4, hair1: 4.6, hair2: 7, hair4: 7, hair5: 3.6, hair7: 9 };

const look = (n: string) => ({ srgb: !/-(normal|ao)$/.test(n), flipY: false, rank: FIRST });
/** The pictures one body needs, with the hair on it. */
function needs(o: Outfit) {
  const body = bodyOf(o), hair = parts(o).filter((n) => n.startsWith('hair'));
  return ['skin-' + (body === 'woman' ? 'woman' : 'man'), `suit-${body}-diffuse`, `suit-${body}-normal`, `suit-${body}-ao`, body === 'man' ? 'shoes04' : 'shoes02', 'brows', 'eyes', 'lashes', ...hair];
}
let light = false;
/** Bodies with fewer triangles, for weak graphics. */
export const lightBodies = (on: boolean) => { light = on; };
const ready = new Set<string>(), coming = new Set<string>();
/** Is everything here to dress this person? Asks for it when not. */
export function dressed(o: Outfit) {
  const list = needs(o); let all = true;
  for (const n of list) if (!ready.has(n)) { all = false; if (!coming.has(n)) { coming.add(n); tex[n] = texture(`${n}.webp`, look(n)); void there(`${n}.webp`, look(n)).then(() => ready.add(n)); } }
  for (const body of from(o)) if (!bodies[body]) { all = false; if (!coming.has(body)) { coming.add(body); void whole(`m/${body}${light ? '-light' : ''}.glb`, FIRST).then((m) => { m.updateMatrixWorld(true); if (body === 'woman') socks(m); bodies[body] = m; }, () => coming.delete(body)); } }
  return all;
}
/** Cloth is never as bright as paint. */
const worn = (c: string) => { const q = new THREE.Color(c), h = { h: 0, s: 0, l: 0 }; q.getHSL(h); return q.setHSL(h.h, h.s * 0.62, h.l * 0.92); };
const made = new Map<string, THREE.Material>();
const memo = <M extends THREE.Material>(k: string, make: () => M) => { let m = made.get(k) as M | undefined; if (!m) made.set(k, (m = make())); return m; };
/** The fine hairs of cloth catch light at the edge. */
const FUZZ = '#include <lights_fragment_end>\n{ float edge = 1. - saturate(dot(normal, normalize(vViewPosition))); reflectedLight.indirectDiffuse *= .92 + .75 * edge * edge * edge; }';
/** Light goes a little way through skin: red where it turns into the shade. */
const SKIN_LIGHT = `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float turned = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(.036, .011, .006) * smoothstep(-.4, .05, turned) * (1. - smoothstep(.05, .55, turned)); }
#endif`;
/** Only how light the picture is counts; the colour comes from the outfit. */
const grey = (m: THREE.MeshStandardMaterial, gain: number, flat = 0) => { m.onBeforeCompile = (s) => { s.uniforms.gain = { value: gain }; s.uniforms.flatten = { value: flat }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gain, flatten;').replace('#include <map_fragment>', 'vec4 px = texture2D(map, vMapUv); float lum = mix(dot(px.rgb, vec3(.3, .59, .11)) * gain, 1., flatten); diffuseColor *= vec4(vec3(lum), px.a);').replace('#include <lights_fragment_end>', FUZZ); }; m.customProgramCacheKey = () => 'grey'; return m; };

/** From the numbers stored in a model file, which are packed, to metres before anything moved. */
function unpacked(m: THREE.SkinnedMesh) { const i = Math.max(0, m.skeleton.bones.findIndex((b) => b.name === 'head')); return m.skeleton.bones[i].matrixWorld.clone().multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix); }
/** A big belly, a double chin and thick limbs: every point of skin and clothes moves out from the bone it hangs on. */
function fatten(mesh: THREE.SkinnedMesh, rig: P.Rig) {
  const g = mesh.geometry.clone(), p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, to = unpacked(mesh), back = to.clone().invert(), names = mesh.skeleton.bones.map((b) => b.name);
  const v = new THREE.Vector3(), head = rig.skull, hill = (y: number, at: number, wide: number) => Math.exp(-(((y - at) / wide) ** 2)), [sr, er, hr, sl, el, hl] = rig.arms, out = new Float32Array(p.count * 3), q = new THREE.Vector3(), d = new THREE.Vector3();
  const limb = (a: THREE.Vector3, b: THREE.Vector3, by: number) => { d.copy(b).sub(a); q.copy(d).multiplyScalar(v.clone().sub(a).dot(d) / d.lengthSq()).add(a); return v.clone().sub(q).multiplyScalar(by); };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(to); const move = new THREE.Vector3();
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k); if (!w) continue; const n = names[si.getComponent(i, k)], s = n.endsWith('_l');
      if (/^(pelvis|spine|clavicle|thigh)/.test(n)) { const belly = hill(v.y, head.y - 0.53, 0.2), chest = hill(v.y, head.y - 0.28, 0.12), side = belly * 0.55 + chest * 0.22, ahead = v.z > head.z ? belly * 1.35 + chest * 0.3 : belly * 0.3; move.x += v.x * side * w; move.z += (v.z - head.z + (v.z > head.z ? 0.05 : 0)) * ahead * w; if (n.startsWith('thigh')) move.x += (v.x - Math.sign(v.x) * 0.09) * 0.25 * w; }
      else if (n.startsWith('upperarm')) move.addScaledVector(limb(s ? sl : sr, s ? el : er, 0.42), w);
      else if (n.startsWith('lowerarm')) move.addScaledVector(limb(s ? el : er, s ? hl : hr, 0.25), w);
      else if (n.startsWith('neck')) { move.x += v.x * 0.35 * w; move.z += (v.z - head.z) * 0.3 * w; }
      else if (n === 'head') { const jaw = hill(v.y, head.y + 0.03, 0.075); move.x += v.x * (0.05 + jaw * 0.24) * w; move.z += Math.max(0, v.z - head.z) * jaw * 0.06 * w; move.y -= jaw * 0.008 * w; }
    }
    v.add(move).applyMatrix4(back).toArray(out, i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(out, 3));
  // Light as on the new shape; points that share a place share it, so no seams show
  const flat = new THREE.BufferGeometry(); flat.setIndex(g.index); flat.setAttribute('position', g.attributes.position); flat.computeVertexNormals(); const n = flat.attributes.normal, sum = new Map<string, THREE.Vector3>(), key = (i: number) => `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`;
  for (let i = 0; i < p.count; i++) { const c = key(i), a = sum.get(c); v.fromBufferAttribute(n, i); if (a) a.add(v); else sum.set(c, v.clone()); }
  const nor = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) sum.get(key(i))!.clone().normalize().toArray(nor, i * 3);
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); mesh.geometry = g;
}
/** Sleeves for a body that has none: the skin of the arms, down to the wrists, becomes cloth. */
function sleeves(skin: THREE.MeshStandardMaterial, color: string, rig: P.Rig, mesh: THREE.SkinnedMesh) {
  const real = unpacked(mesh), back = real.clone().invert(), arm = rig.arms.map((p) => p.clone().applyMatrix4(back)), size = real.getMaxScaleOnAxis(), m = skin.clone(), f = (v: number) => (v / size).toFixed(5);
  m.onBeforeCompile = (q, r) => {
    skin.onBeforeCompile(q, r);
    q.uniforms.cloth = { value: worn(color) }; q.uniforms.limb = { value: arm };
    q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>
uniform vec3 limb[6]; varying float vSleeve;
float along(vec3 p, vec3 a, vec3 b, float from, float to) { vec3 d = b - a; float t = dot(p - a, d) / dot(d, d); return step(from, t) * step(t, to) * step(length(p - a - d * t), ${f(0.11)}); }`).replace('#include <begin_vertex>', `#include <begin_vertex>
vSleeve = 0.; for (int i = 0; i < 2; i++) vSleeve = max(vSleeve, max(along(position, limb[i * 3], limb[i * 3 + 1], -.1, 1.), along(position, limb[i * 3 + 1], limb[i * 3 + 2], -.15, .93)));
transformed += normal * vSleeve * ${f(0.008)};`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 cloth; varying float vSleeve;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vSleeve > .5) { diffuseColor.rgb = cloth; roughnessFactor = .92; }');
  };
  m.customProgramCacheKey = () => `sleeves${skin.customProgramCacheKey()}`;
  return m;
}
/** Trousers in camouflage: patches in four colours, by where the cloth is before anything moves. */
function camouflage(base: THREE.MeshStandardMaterial, mesh: THREE.SkinnedMesh) {
  const m = base.clone(), size = unpacked(mesh).getMaxScaleOnAxis(); m.color.set('#ffffff');
  m.onBeforeCompile = (q, r) => {
    base.onBeforeCompile(q, r); CAMO.forEach((c, i) => { q.uniforms['camo' + i] = { value: new THREE.Color(c) }; });
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCloth;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvCloth = position * ${size.toFixed(6)};`);
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCloth; uniform vec3 camo0, camo1, camo2, camo3;
float dice(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float cloudy(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(dice(i), dice(i + e.yxx), f.x), mix(dice(i + e.xyx), dice(i + e.yyx), f.x), f.y), mix(mix(dice(i + e.xxy), dice(i + e.yxy), f.x), mix(dice(i + e.xyy), dice(i + e.yyy), f.x), f.y), f.z); }
float patches(vec3 p) { return cloudy(p) * .7 + cloudy(p * 2.7) * .3; }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{ vec3 p = vCloth * vec3(15., 11., 15.); vec3 k = camo0; if (patches(p + 7.) > .56) k = camo1; if (patches(p + 31.) > .6) k = camo2; if (patches(p * 1.3 + 53.) > .64) k = camo3; diffuseColor.rgb *= k; }`);
  };
  m.customProgramCacheKey = () => 'camo' + size.toFixed(6); return m;
}
/** The photographer's shirt: the word on the chest and, bigger, on the back, laid on where the cloth is before anything moves. */
function lettered(base: THREE.MeshStandardMaterial, mesh: THREE.SkinnedMesh, rig: P.Rig, o: Outfit) {
  const m = base.clone(), cv = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), c = cv.getContext('2d')!; m.color.set(shirtOf(o.look));
  c.fillStyle = '#fff'; c.font = 'italic 900 112px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(PRESS_WORD, 124, 58, 236);
  const word = new THREE.CanvasTexture(cv); word.anisotropy = 8; const to = unpacked(mesh), skull = rig.skull.clone();
  m.onBeforeCompile = (q, r) => {
    base.onBeforeCompile(q, r); Object.assign(q.uniforms, { word: { value: word }, metres: { value: to }, skull: { value: skull } });
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 metres; varying vec3 vCloth;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = (metres * vec4(position, 1.)).xyz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCloth; uniform sampler2D word; uniform vec3 skull;
float written(vec2 mid, float wide, float side) { vec2 u = vec2(side * (vCloth.x - mid.x), vCloth.y - mid.y) / vec2(wide, wide * .5) + .5; return u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1. ? texture2D(word, u).a : 0.; }`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86), vCloth.z > skull.z ? written(vec2(0., skull.y - .27), .24, 1.) : written(vec2(0., skull.y - .25), .3, -1.));`);
  };
  m.customProgramCacheKey = () => 'lettered'; return m;
}
function material(name: string, body: Body, o: Outfit): THREE.Material | null {
  const [s, , hc, sh, pa, beard] = o.look, hair = HAIR_COLOR[hc], sex = body === 'woman' ? 'woman' : 'man';
  if (name === 'skin') return memo(`skin${sex}${s}${beard}${hc}`, () => {
    const c = new THREE.Color(SKIN[s]), base = new THREE.Color(SKIN[0]), m = new THREE.MeshStandardMaterial({ map: tex[`skin-${sex}`], roughness: 0.52, color: new THREE.Color(c.r / base.r, c.g / base.g, c.b / base.b), vertexColors: true });
    const dark = new THREE.Color(hair).multiplyScalar(0.55), grows = beard && sex === 'man' ? 0.92 : 0;
    m.onBeforeCompile = (q) => { q.uniforms.beard = { value: dark }; q.uniforms.grows = { value: grows }; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 beard; uniform float grows; float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }').replace('#include <color_fragment>', `{ vec2 u = vMapUv * vec2(900., 260.); float detail = 1. - smoothstep(.55, 2., length(fwidth(u))); float n = mix(.5, mix(hsh(floor(u)), hsh(floor(u * 1.7)), .5), detail); float b = smoothstep(.12, .5, vColor.r) * grows; diffuseColor.rgb = mix(diffuseColor.rgb, beard * (.55 + n * .9), b * (.72 + .28 * n)); }`).replace('#include <roughnessmap_fragment>', 'float pore = hsh(floor(vMapUv*840.)) - .5; float resolved = 1. - smoothstep(.48,1.8,length(fwidth(vMapUv*840.))); float roughnessFactor = roughness + pore * .18 * resolved + .06 * smoothstep(.12,.5,vColor.r) * grows; diffuseColor.rgb *= 1. + .09 * pore * resolved;').replace('#include <lights_fragment_end>', SKIN_LIGHT); };
    m.customProgramCacheKey = () => 'skin';
    return m;
  });
  const jacket = (o.wear ?? 0) & JACKET ? jacketOf(o.look) : null, ho = !!((o.wear ?? 0) & SANTA);
  const suit = { normalMap: tex[`suit-${body}-normal`], roughness: .79, normalScale: new THREE.Vector2(1.22,1.22) };
  if (name === 'shirt') return memo(`shirt${body}${o.apron ? 'staff' : jacket ?? sh}`, () => grey(new THREE.MeshStandardMaterial({ ...suit, map: tex[`suit-${body}-ao`], color: o.apron ? '#1b1c20' : worn(jacket ?? SHIRT[sh]), side: THREE.DoubleSide }), 1));
  const legs = skirted(o) ? TIGHTS : PANTS[pa];
  if (name === 'skirt') { const c = o.look[7] === DRESS ? SHIRT[sh] : PANTS[pa]; return memo(`skirt${c}`, () => new THREE.MeshStandardMaterial({ color: worn(c), roughness: 0.9, side: THREE.DoubleSide })); }
  if (name === 'pants') return memo(`pants${body}${legs}`, () => grey(new THREE.MeshStandardMaterial({ ...suit, map: tex[`suit-${body}-diffuse`], color: worn(legs), side: THREE.DoubleSide }), body === 'man' ? 7 : 6, legs === TIGHTS ? 1 : 0.12));
  if (name === 'shoes') return memo(`shoes${body}`, () => new THREE.MeshStandardMaterial({ map: tex[body === 'man' ? 'shoes04' : 'shoes02'], roughness: 0.6, color: body === 'man' ? '#d8c4b4' : '#ffffff' }));
  if (name === 'eyes') return memo('eyes', () => new THREE.MeshStandardMaterial({ map: tex.eyes, roughness: 0.045, envMapIntensity: 1.7, color: '#d9d3cc' }));
  if (name === 'brows' || name === 'lashes') return memo(name + (name === 'brows' ? hc : ''), () => new THREE.MeshStandardMaterial({ map: tex[name], color: name === 'brows' ? new THREE.Color(hair).multiplyScalar(0.7) : '#120c0a', transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  if (name.startsWith('hair')) return memo(name + hc, () => grey(new THREE.MeshStandardMaterial({ map: tex[name], color: hair, roughness: .59, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), HAIR_LIGHT[name] ?? 3));
  if (name === 'hat') return memo(`hat${ho || sh}`, () => new THREE.MeshStandardMaterial({ color: ho ? '#b81a26' : SHIRT[(sh + 3) % SHIRT.length], roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -500 }));
  if (name === 'glasses') return memo('glasses', () => new THREE.MeshStandardMaterial({ color: '#141214', roughness: 0.3, metalness: 0.3 }));
  if (name === 'apron') return memo(`apron${o.apron}`, () => new THREE.MeshStandardMaterial({ color: o.apron ?? '#333', roughness: 0.9, side: THREE.DoubleSide }));
  return null;
}
/** Which parts of the model this person wears. */
const PARTS: string[][] = [['hair0'], ['hair1'], ['hair2'], [], ['hair4', 'cap'], ['hair5'], ['hair4', 'beanie'], ['hair7']];
export const bodyOf = (o: Outfit): Body => (isGirl(o.look) ? 'woman' : o.apron || o.claus || o.look[3] % 2 || (o.wear ?? 0) & JACKET ? 'man' : 'tee');
const skirted = (o: Outfit) => isGirl(o.look) && !o.apron && o.look[7] >= SKIRT;
/** What this person has on, by the names in the models. */
function parts(o: Outfit): string[] {
  const has = o.wear ?? 0; if (o.helmet) return [o.look[6] || has & SHADES ? 'glasses' : '', o.apron ? 'apron' : ''].filter(Boolean); // no hair fits under it
  const girl = isGirl(o.look), own = PARTS[o.look[1]] ?? [], hat = has & SANTA ? 'beanie' : own[1], long = own[0] === 'hair1' || own[0] === 'hair5';
  // Under a hat hair lies flat, or hangs out of it
  const under = own[0] && hat ? (long ? own[0] : !girl ? 'hair4' : own[1] === 'beanie' ? 'hair1' : 'hair5') : own[0];
  return [under, hat, o.look[6] || has & SHADES ? 'glasses' : '', o.apron ? 'apron' : ''].filter(Boolean);
}
/** The bodies to load for that: long hair comes with the woman, short hair with the men. */
const LONG = ['hair1', 'hair5'];
function from(o: Outfit): Body[] {
  const body = bodyOf(o), hair = parts(o).find((n) => n.startsWith('hair')), other: Body = LONG.includes(hair ?? '') ? 'woman' : 'tee';
  return hair && LONG.includes(hair) !== (body === 'woman') ? [body, other] : [body];
}

export class Person {
  readonly root = new THREE.Group();
  readonly rig: P.Rig;
  private key = ''; private angle = 0; private fresh = true; private now: P.Pose | null = null; private lids: THREE.Mesh[] = []; private mouth = 0; private doing = ''; private left = 0;
  used = 0; /** its programs are there, so it can be shown */ ready = false;
  private far = 0; private bits: THREE.Object3D[] = []; private casts: THREE.Object3D[] = []; private state = -1;
  /** close: with the face; shade: near enough to throw a shadow. */
  detail(close: boolean, shade: boolean, far = 0) { this.far = Math.max(0, far - 0.4); const k = (close ? 1 : 0) + (shade ? 2 : 0); if (k === this.state) return; this.state = k; for (const b of this.bits) b.visible = close; for (const c of this.casts) c.castShadow = shade; }
  constructor(public outfit: Outfit) {
    const body = bodyOf(outfit), model = clone(bodies[body]), has = outfit.wear ?? 0, wear = new Set(parts(outfit));
    this.rig = new P.Rig(model); this.key = JSON.stringify(outfit);
    const drop: THREE.Object3D[] = [];
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
      // The clothes are one thing with two parts: the shirt, then the trousers
      const suit = m.parent?.name === 'suit', name = suit ? (m.parent!.children.indexOf(m) ? 'pants' : 'shirt') : m.name, optional = /^(hair|cap|beanie|glasses|apron)/.test(name);
      if (optional && !wear.has(name)) { drop.push(m); return; }
      let mat = material(name === 'body' ? 'skin' : name === 'cap' || name === 'beanie' ? 'hat' : name, body, outfit); if (outfit.claus && (name === 'shirt' || name === 'pants')) mat = memo(`claus${name}`, () => festive(mat as THREE.MeshStandardMaterial, name, unpacked(m), this.rig)); if (outfit.camo && name === 'pants') mat = memo(`camo${body}`, () => camouflage(mat as THREE.MeshStandardMaterial, m)); if (isPress(outfit.look) && !outfit.apron && name === 'shirt') mat = memo(`lettered${body}`, () => lettered(mat as THREE.MeshStandardMaterial, m, this.rig, outfit)); if (mat) m.material = name === 'body' && body === 'woman' && has & JACKET ? memo(`sleeve${outfit.look[0]}${jacketOf(outfit.look)}`, () => sleeves(mat as THREE.MeshStandardMaterial, jacketOf(outfit.look), this.rig, m)) : mat;
      if (outfit.fat && !/^(eyes|brows|lashes|shoes)/.test(name)) fatten(m, this.rig);
      m.castShadow = !/^(eyes|brows|lashes)/.test(name); m.receiveShadow = true; m.frustumCulled = false;
      if (/^(eyes|brows|lashes)/.test(name)) this.bits.push(m); else this.casts.push(m);
      if (/^eyes/.test(name)) this.lids.push(m);
      if (name === 'beanie' && has & SANTA) this.top.add(santa(this.fit(m)));
      if (name === 'glasses' && has & SHADES) this.top.add(shades(this.fit(m)));
    });
    for (const d of drop) d.removeFromParent();
    if (outfit.claus) this.top.add(whiskers());
    if (outfit.helmet) this.top.add(helmet(outfit.helmet)); else { if (has & WEAR_VEIL) this.top.add(veil()); if (has & WEAR_TIE) this.top.add(bow()); }
    const add = (m: THREE.Mesh, name: string) => { m.name = name; m.material = material(name, body, outfit)!; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.casts.push(m); };
    // Hair that this body does not have by itself comes from another one
    for (const n of wear) if (n.startsWith('hair') && !model.getObjectByName(n)) add(borrowed(n, body, bodies[body], bodies[LONG.includes(n) ? 'woman' : 'tee'], model), n);
    if (skirted(outfit)) add(skirt(bodies.woman, model, outfit.look[7] === DRESS), 'skirt');
    if (outfit.camo) this.pockets(model);
    leanMoving(model, () => this.far, (m) => ((m as THREE.SkinnedMesh).isSkinnedMesh ? unpacked(m as THREE.SkinnedMesh).getMaxScaleOnAxis() : 1)); this.root.add(model);
    if (this.top.children.length) { this.top.traverse((o) => { o.castShadow = true; this.casts.push(o); }); this.root.add(this.top); }
    shareBones(this.root);
  }
  /** Big pockets with a flap on the outside of both thighs, which move with them. */
  private pockets(model: THREE.Object3D) {
    model.updateMatrixWorld(true); const cloth = [CAMO[0], CAMO[1]].map((c) => new THREE.MeshStandardMaterial({ color: worn(c), roughness: 0.92 }));
    for (const s of ['r', 'l']) {
      const thigh = model.getObjectByName(`thigh_${s}`), knee = model.getObjectByName(`calf_${s}`); if (!thigh || !knee) continue;
      const a = thigh.getWorldPosition(new THREE.Vector3()), b = knee.getWorldPosition(new THREE.Vector3()), at = a.clone().lerp(b, 0.66), side = Math.sign(at.x), lean = Math.atan2(b.x - a.x, a.y - b.y);
      for (const [w, h, d, up, q] of [[0.03, 0.17, 0.135, 0, 0], [0.036, 0.055, 0.142, 0.07, 1]]) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cloth[q]); box.position.copy(at); box.position.x += side * 0.083; box.position.y += up; box.rotation.z = lean; box.updateMatrix();
        box.matrix.premultiply(thigh.matrixWorld.clone().invert()); box.matrix.decompose(box.position, box.quaternion, box.scale); box.receiveShadow = true; box.frustumCulled = false; this.casts.push(box); thigh.add(box);
      }
    }
  }
  /** What sits on the head and is not part of the model. */
  private top = new THREE.Group();
  private fit(m: THREE.SkinnedMesh): Fit {
    m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!.clone().applyMatrix4(unpacked(m)), c = b.getCenter(new THREE.Vector3()).sub(this.rig.skull), s = b.getSize(new THREE.Vector3());
    return { x: c.x, y: c.y, z: c.z, w: s.x, h: s.y, d: s.z };
  }
  /** Seen through their own eyes: without the head and what sits on it. */
  headless(on: boolean) { if (this.top.visible === on) { this.top.visible = !on; this.root.getObjectByName('head')?.scale.setScalar(on ? 0.001 : 1); } }
  same(o: Outfit) { return JSON.stringify(o) === this.key; }

  /** How often bones move: from far away every second or third picture is enough. d: metres to the eye. */
  every(d: number) { return d > 45 ? 3 : d > 22 ? 2 : 1; }
  private carriage = new Carriage();
  private turn = Math.floor(Math.random() * 6); private owed = 0;
  update(a: Actor, dt: number, time: number, lift: number, every = 1) {
    if (every > 1 && !this.fresh && ++this.turn % every) { this.owed += dt; this.root.position.set(a.x, lift, a.y); return; }
    dt += this.owed; this.owed = 0;
    const t = time / 1000 + a.x * 0 + (a.id.charCodeAt(0) % 7), k = this.pose(a, t), aim = a.angle ?? (a.heading * Math.PI) / 4;
    let d = (aim - this.angle) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    this.angle += this.fresh || a.ride ? d : d * (1 - Math.exp(-dt * 13));
    this.root.rotation.set(0, this.angle, a.ride?.lean ?? 0); this.root.position.set(a.x, 0, a.y);
    // Poses melt into each other. After a fifth of a second a step is exactly the step, or feet would slide
    const steps = !a.over && (a.anim === 'walk' || a.anim === 'run' || a.anim === 'traywalk'); if (a.anim !== this.doing) { this.doing = a.anim; this.left = steps ? 0.2 : 0; }
    const q = this.fresh ? 1 : steps ? (this.left > dt ? dt / this.left : 1) : 1 - Math.exp(-dt * (a.over ? 22 : typeof a.raise === 'object' && QUICK.has(a.raise.k) ? 30 : 9)); this.left = Math.max(0, this.left - dt);
    this.now = this.now ? blend(this.now, k, q) : k; this.fresh = false;
    if (lift) this.root.position.y = lift;
    const recoil = a.recoil ?? 0, held = a.ride ? this.now : this.carriage.move(this.now, a, this.angle, aim, dt);
    const pose = a.reaction && !a.seat ? bracePose(held, a.reaction, this.angle, !!a.air)
      : a.stumble && !a.seat ? stumblePose(held, a.stumble, this.angle) : held;
    this.rig.apply(recoil && !a.seat ? { ...pose, lean: (pose.lean ?? 0) - 0.17 * recoil, nod: (pose.nod ?? 0) + 0.12 * recoil, hip: pose.hip - 0.045 * recoil } : pose);
    this.top.position.copy(this.rig.head); this.top.quaternion.copy(this.rig.facing);
    void this.mouth;
  }
  private pose(a: Actor, t: number): P.Pose { if (a.ride) return astride(a.ride, t); if (a.asleep) return P.sleep(t, a.seat ? (a.atTable ? 'table' : 'bench') : 'ground'); if (a.smoking) return P.smoke(a.clock ?? t); if (a.aims && a.hand === CAMERA) return P.aim(this.move(a, t)); const p = this.move(a, t); if (a.leap !== undefined && !a.seat) return a.over ? P.climb(p, a.leap, a.over) : P.leap(p, a.leap, a.speed ?? 0); if (a.raise !== undefined) return P.raise(p, a.raise, t); if (a.hand && !/^(run|lower|sip)$/.test(a.anim)) return P.hold(p, a.hand, a.hand === 2 ? Date.now() / 1000 : t); return a.holds && !a.holds.tray && !a.npc && !a.seat && /^(idle|walk)$/.test(a.anim) ? P.carry(p) : p; }
  private stride(a: Actor, phase: number) { return P.stride(phase, a.speed ?? (a.anim === 'run' ? 7 : 2.2), a.anim === 'run', this.rig.legs, this.rig.tall); }
  private move(a: Actor, t: number): P.Pose {
    const f = a.frame / 8, phase = a.phase ?? f;
    switch (a.anim) {
      case 'walk': case 'run': return this.stride(a, phase); case 'sit': return P.sit(t); case 'lower': return P.lower(a.down ?? a.frame / 3);
      case 'sip': return P.sip((a.frame + 1) / 4, t); case 'talk': return P.talk(t); case 'type': return P.typing(t, a.frame > 0);
      case 'trayidle': return P.tray(P.stand(t)); case 'traywalk': return P.tray(this.stride(a, phase)); case 'reach': return P.reach((a.frame + 1) / 3); case 'work': return P.work(t); case 'wipe': return P.wipe(t);
      default: return this.outfit.fat ? { ...P.stand(t), wide: 0.22 } : P.stand(t);
    }
  }
}
/** Football is too fast for a slow change of pose. */
const QUICK = new Set(['drum', 'toss', 'kick', 'spin', 'cut', 'slide', 'trip', 'fall']);
function blend(a: P.Pose, b: P.Pose, k: number): P.Pose {
  const n = (x = 0, y = 0) => x + (y - x) * k, l = (x: number[], y: number[]) => y.map((v, i) => n(x[i], v));
  const arms = b.arms.map((m, i) => { const o = a.arms[i]; if ('swing' in m && 'swing' in o) return { swing: l(o.swing, m.swing) }; if ('to' in m && 'to' in o) return { to: l(o.to, m.to), palm: n(o.palm, m.palm) }; if ('to' in m) return { to: l([0.2, 0.12, 0.8], m.to), palm: n(0, m.palm) }; return m; }) as P.Pose['arms'];
  return { ...b, hip: n(a.hip, b.hip), sway: n(a.sway, b.sway), back: n(a.back, b.back), lean: n(a.lean, b.lean), twist: n(a.twist, b.twist), pelvis: n(a.pelvis ?? -(a.twist ?? 0) * 0.7, b.pelvis ?? -(b.twist ?? 0) * 0.7), list: n(a.list, b.list), nod: n(a.nod, b.nod), turn: n(a.turn, b.turn), chest: n(a.chest, b.chest), grip: n(a.grip ?? 0.25, b.grip ?? 0.25), feet: b.feet.map((f, i) => l(a.feet[i], f)) as P.Pose['feet'], arms };
}
