/** Everybody in town: real bodies with clothes, hair and a face, dressed from seven numbers. */
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { JACKET, SANTA, SHADES } from '../../shared/bag.js';
import { HAIR_COLOR, jacketOf, PANTS, SHIRT, SKIN } from '../../shared/look.js';
import type { Actor } from '../render.js';
import type { Outfit } from '../sprites.js';
import { FIRST, texture, there, whole } from './assets.js';
import { Shape } from './shape.js';
import * as P from './pose.js';
import { santa, shades, type Fit } from './carry.js';

type Body = 'man' | 'tee' | 'woman';
const bodies = {} as Record<Body, THREE.Object3D>, tex: Record<string, THREE.Texture> = {};
/** Average colour of the pictures, so a tint gives the colour that was picked. */
const HAIR_LIGHT: Record<string, number> = { hair0: 3.4, hair1: 4.6, hair2: 7, hair4: 7, hair5: 3.6, hair7: 9 };

const look = (n: string) => ({ srgb: !/-(normal|ao)$/.test(n), flipY: false, rank: FIRST });
/** The pictures one body needs, with the hair on it. */
function needs(o: Outfit) {
  const body = bodyOf(o), has = o.wear ?? 0, hair = [...(PARTS[o.look[1]] ?? []), ...(has & SANTA ? ['hair4'] : [])].filter((n) => n.startsWith('hair'));
  return ['skin-' + (body === 'woman' ? 'woman' : 'man'), `suit-${body}-diffuse`, `suit-${body}-normal`, `suit-${body}-ao`, body === 'man' ? 'shoes04' : 'shoes02', 'brows', 'eyes', 'lashes', ...hair];
}
let light = false;
/** Bodies with fewer triangles, for weak graphics. */
export const lightBodies = (on: boolean) => { light = on; };
const ready = new Set<string>(), coming = new Set<string>();
/** Is everything here to dress this person? Asks for it when not. */
export function dressed(o: Outfit) {
  const body = bodyOf(o), list = needs(o); let all = !!bodies[body];
  for (const n of list) if (!ready.has(n)) { all = false; if (!coming.has(n)) { coming.add(n); tex[n] = texture(`${n}.webp`, look(n)); void there(`${n}.webp`, look(n)).then(() => ready.add(n)); } }
  if (!bodies[body] && !coming.has(body)) { coming.add(body); void whole(`m/${body}${light ? '-light' : ''}.glb`, FIRST).then((m) => { bodies[body] = m; }, () => coming.delete(body)); }
  return all;
}
const doll = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
/** Stands in for somebody until then: the right size and colours. */
export function figure(o: Outfit) {
  const [s, , hc, sh, pa] = o.look, d = new Shape();
  d.tint(worn(PANTS[pa]).getHex()); for (const x of [-0.09, 0.09]) d.pipe([x, 0.03, 0], [x, 0.86, 0], 0.065, 0.085, 10, true);
  d.tint(worn(o.apron ? '#1b1c20' : SHIRT[sh]).getHex()); d.lathe(0, 0.82, 0, [[0, 0], [0.16, 0], [0.17, 0.3], [0.19, 0.55], [0.08, 0.64], [0, 0.65]], 14); for (const x of [-1, 1]) d.pipe([x * 0.2, 1.38, 0], [x * 0.25, 0.92, 0.04], 0.05, 0.038, 8, true);
  d.tint(SKIN[s]).lathe(0, 1.46, 0.01, [[0.045, 0], [0.05, 0.06], [0.09, 0.12], [0.095, 0.22], [0.06, 0.3], [0, 0.32]], 14); d.tint(HAIR_COLOR[hc]).lathe(0, 1.63, -0.012, [[0.1, 0], [0.108, 0.07], [0.07, 0.16], [0, 0.175]], 14);
  const g = new THREE.Group(); g.add(d.mesh(doll)); return g;
}

/** Cloth is never as bright as paint. */
const worn = (c: string) => { const q = new THREE.Color(c), h = { h: 0, s: 0, l: 0 }; q.getHSL(h); return q.setHSL(h.h, h.s * 0.62, h.l * 0.92); };
const made = new Map<string, THREE.Material>();
const memo = <M extends THREE.Material>(k: string, make: () => M) => { let m = made.get(k) as M | undefined; if (!m) made.set(k, (m = make())); return m; };
/** Only how light the picture is counts; the colour comes from the outfit. */
const grey = (m: THREE.MeshStandardMaterial, gain: number, flat = 0) => { m.onBeforeCompile = (s) => { s.uniforms.gain = { value: gain }; s.uniforms.flatten = { value: flat }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gain, flatten;').replace('#include <map_fragment>', 'vec4 px = texture2D(map, vMapUv); float lum = mix(dot(px.rgb, vec3(.3, .59, .11)) * gain, 1., flatten); diffuseColor *= vec4(vec3(lum), px.a);'); }; m.customProgramCacheKey = () => 'grey'; return m; };

/** From the numbers stored in a model file, which are packed, to metres before anything moved. */
function unpacked(m: THREE.SkinnedMesh) { const i = Math.max(0, m.skeleton.bones.findIndex((b) => b.name === 'head')); return m.skeleton.bones[i].matrixWorld.clone().multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix); }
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
function material(name: string, body: Body, o: Outfit): THREE.Material | null {
  const [s, , hc, sh, pa, beard] = o.look, hair = HAIR_COLOR[hc], sex = body === 'woman' ? 'woman' : 'man';
  if (name === 'skin') return memo(`skin${sex}${s}${beard}${hc}`, () => {
    const c = new THREE.Color(SKIN[s]), base = new THREE.Color(SKIN[0]), m = new THREE.MeshStandardMaterial({ map: tex[`skin-${sex}`], roughness: 0.52, color: new THREE.Color(c.r / base.r, c.g / base.g, c.b / base.b), vertexColors: true });
    const dark = new THREE.Color(hair).multiplyScalar(0.55), grows = beard && sex === 'man' ? 0.92 : 0;
    m.onBeforeCompile = (q) => { q.uniforms.beard = { value: dark }; q.uniforms.grows = { value: grows }; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 beard; uniform float grows; float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }').replace('#include <color_fragment>', `{ vec2 u = vMapUv * vec2(900., 260.); float n = mix(hsh(floor(u)), hsh(floor(u * 1.7)), .5); float b = smoothstep(.12, .5, vColor.r) * grows; diffuseColor.rgb = mix(diffuseColor.rgb, beard * (.55 + n * .9), b * (.72 + .28 * n)); }`); };
    m.customProgramCacheKey = () => 'skin';
    return m;
  });
  const jacket = (o.wear ?? 0) & JACKET ? jacketOf(o.look) : null, ho = !!((o.wear ?? 0) & SANTA);
  const suit = { normalMap: tex[`suit-${body}-normal`], roughness: 0.88 };
  if (name === 'shirt') return memo(`shirt${body}${o.apron ? 'staff' : jacket ?? sh}`, () => grey(new THREE.MeshStandardMaterial({ ...suit, map: tex[`suit-${body}-ao`], color: o.apron ? '#1b1c20' : worn(jacket ?? SHIRT[sh]), side: THREE.DoubleSide }), 1));
  if (name === 'pants') return memo(`pants${body}${pa}`, () => grey(new THREE.MeshStandardMaterial({ ...suit, map: tex[`suit-${body}-diffuse`], color: worn(PANTS[pa]), side: THREE.DoubleSide }), body === 'man' ? 7 : 6, 0.12));
  if (name === 'shoes') return memo(`shoes${body}`, () => new THREE.MeshStandardMaterial({ map: tex[body === 'man' ? 'shoes04' : 'shoes02'], roughness: 0.6, color: body === 'man' ? '#d8c4b4' : '#ffffff' }));
  if (name === 'eyes') return memo('eyes', () => new THREE.MeshStandardMaterial({ map: tex.eyes, roughness: 0.12, color: '#d9d3cc' }));
  if (name === 'brows' || name === 'lashes') return memo(name + (name === 'brows' ? hc : ''), () => new THREE.MeshStandardMaterial({ map: tex[name], color: name === 'brows' ? new THREE.Color(hair).multiplyScalar(0.7) : '#120c0a', transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  if (name.startsWith('hair')) return memo(name + hc, () => grey(new THREE.MeshStandardMaterial({ map: tex[name], color: hair, roughness: 0.55, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), HAIR_LIGHT[name] ?? 3));
  if (name === 'hat') return memo(`hat${ho || sh}`, () => new THREE.MeshStandardMaterial({ color: ho ? '#b81a26' : SHIRT[(sh + 3) % SHIRT.length], roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -500 }));
  if (name === 'glasses') return memo('glasses', () => new THREE.MeshStandardMaterial({ color: '#141214', roughness: 0.3, metalness: 0.3 }));
  if (name === 'apron') return memo(`apron${o.apron}`, () => new THREE.MeshStandardMaterial({ color: o.apron ?? '#333', roughness: 0.9, side: THREE.DoubleSide }));
  return null;
}
/** Which parts of the model this person wears. */
const PARTS: string[][] = [['hair0'], ['hair1'], ['hair2'], [], ['hair4', 'cap'], ['hair5'], ['hair4', 'beanie'], ['hair7']];
export const bodyOf = (o: Outfit): Body => (o.look[1] === 1 || o.look[1] === 5 ? 'woman' : o.apron || o.look[3] % 2 || (o.wear ?? 0) & JACKET ? 'man' : 'tee');

export class Person {
  readonly root = new THREE.Group();
  readonly rig: P.Rig;
  private key = ''; private angle = 0; private fresh = true; private now: P.Pose | null = null; private lids: THREE.Mesh[] = []; private mouth = 0;
  used = 0; /** its programs are there, so it can be shown */ ready = false;
  private bits: THREE.Object3D[] = []; private casts: THREE.Object3D[] = []; private state = -1;
  /** close: with the face; shade: near enough to throw a shadow. */
  detail(close: boolean, shade: boolean) { const k = (close ? 1 : 0) + (shade ? 2 : 0); if (k === this.state) return; this.state = k; for (const b of this.bits) b.visible = close; for (const c of this.casts) c.castShadow = shade; }
  constructor(public outfit: Outfit) {
    const body = bodyOf(outfit), model = clone(bodies[body]), has = outfit.wear ?? 0, hair = PARTS[outfit.look[1]] ?? [], wear = new Set([...(has & SANTA ? [...(hair[0] ? [body === 'woman' ? hair[0] : 'hair4'] : []), 'beanie'] : hair), ...(outfit.look[6] || has & SHADES ? ['glasses'] : []), ...(outfit.apron ? ['apron'] : [])]);
    this.rig = new P.Rig(model); this.key = JSON.stringify(outfit);
    const drop: THREE.Object3D[] = [];
    model.traverse((o) => {
      const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
      // The clothes are one thing with two parts: the shirt, then the trousers
      const suit = m.parent?.name === 'suit', name = suit ? (m.parent!.children.indexOf(m) ? 'pants' : 'shirt') : m.name, optional = /^(hair|cap|beanie|glasses|apron)/.test(name);
      if (optional && !wear.has(name)) { drop.push(m); return; }
      const mat = material(name === 'body' ? 'skin' : name === 'cap' || name === 'beanie' ? 'hat' : name, body, outfit); if (mat) m.material = name === 'body' && body === 'woman' && has & JACKET ? memo(`sleeve${outfit.look[0]}${jacketOf(outfit.look)}`, () => sleeves(mat as THREE.MeshStandardMaterial, jacketOf(outfit.look), this.rig, m)) : mat;
      m.castShadow = !/^(eyes|brows|lashes)/.test(name); m.receiveShadow = true; m.frustumCulled = false;
      if (/^(eyes|brows|lashes)/.test(name)) this.bits.push(m); else this.casts.push(m);
      if (/^eyes/.test(name)) this.lids.push(m);
      if (name === 'beanie' && has & SANTA) this.top.add(santa(this.fit(m)));
      if (name === 'glasses' && has & SHADES) this.top.add(shades(this.fit(m)));
    });
    for (const d of drop) d.removeFromParent();
    this.root.add(model);
    if (this.top.children.length) { this.top.traverse((o) => { o.castShadow = true; this.casts.push(o); }); this.root.add(this.top); }
  }
  /** What sits on the head and is not part of the model. */
  private top = new THREE.Group();
  private fit(m: THREE.SkinnedMesh): Fit {
    m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!.clone().applyMatrix4(unpacked(m)), c = b.getCenter(new THREE.Vector3()).sub(this.rig.skull), s = b.getSize(new THREE.Vector3());
    return { x: c.x, y: c.y, z: c.z, w: s.x, h: s.y, d: s.z };
  }
  same(o: Outfit) { return JSON.stringify(o) === this.key; }

  update(a: Actor, dt: number, time: number, lift: number) {
    const t = time / 1000 + a.x * 0 + (a.id.charCodeAt(0) % 7), k = this.pose(a, t), aim = a.angle ?? (a.heading * Math.PI) / 4;
    let d = (aim - this.angle) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    this.angle += this.fresh ? d : d * (1 - Math.exp(-dt * 13));
    this.root.rotation.y = this.angle; this.root.position.set(a.x, 0, a.y);
    // Poses melt into each other; feet on the ground follow quickly, or they would slide
    const q = this.fresh ? 1 : 1 - Math.exp(-dt * (a.anim === 'walk' || a.anim === 'run' || a.anim === 'traywalk' ? 24 : 9));
    this.now = this.now ? blend(this.now, k, q) : k; this.fresh = false;
    if (lift) this.root.position.y = lift;
    this.rig.apply(this.now); this.top.position.copy(this.rig.head); this.top.quaternion.copy(this.rig.facing);
    void this.mouth;
  }
  private pose(a: Actor, t: number): P.Pose { const p = this.move(a, t); if (a.raise !== undefined) return P.raise(p, a.raise, t); if (a.hand && !/^(run|lower|sip)$/.test(a.anim)) return P.hold(p, a.hand, a.hand === 2 ? Date.now() / 1000 : t); return a.holds && !a.holds.tray && !a.npc && !a.seat && /^(idle|walk)$/.test(a.anim) ? P.carry(p) : p; }
  private move(a: Actor, t: number): P.Pose {
    const f = a.frame / 8, phase = a.phase ?? f;
    switch (a.anim) {
      case 'walk': return P.walk(phase); case 'run': return P.run(phase); case 'sit': return P.sit(t); case 'lower': return P.lower(a.down ?? a.frame / 3);
      case 'sip': return P.sip((a.frame + 1) / 4, t); case 'talk': return P.talk(t); case 'type': return P.typing(t, a.frame > 0);
      case 'trayidle': return P.tray(P.stand(t)); case 'traywalk': return P.tray(P.walk(phase)); case 'reach': return P.reach((a.frame + 1) / 3); case 'work': return P.work(t); case 'wipe': return P.wipe(t);
      default: return P.stand(t);
    }
  }
}
function blend(a: P.Pose, b: P.Pose, k: number): P.Pose {
  const n = (x = 0, y = 0) => x + (y - x) * k, l = (x: number[], y: number[]) => x.map((v, i) => n(v, y[i]));
  const arms = b.arms.map((m, i) => { const o = a.arms[i]; if ('swing' in m && 'swing' in o) return { swing: l(o.swing, m.swing) }; if ('to' in m && 'to' in o) return { to: l(o.to, m.to), palm: n(o.palm, m.palm) }; if ('to' in m) return { to: l([0.2, 0.12, 0.8], m.to), palm: n(0, m.palm) }; return m; }) as P.Pose['arms'];
  return { ...b, hip: n(a.hip, b.hip), sway: n(a.sway, b.sway), back: n(a.back, b.back), lean: n(a.lean, b.lean), twist: n(a.twist, b.twist), nod: n(a.nod, b.nod), turn: n(a.turn, b.turn), chest: n(a.chest, b.chest), grip: n(a.grip ?? 0.25, b.grip ?? 0.25), feet: b.feet.map((f, i) => l(a.feet[i], f)) as P.Pose['feet'], arms };
}
