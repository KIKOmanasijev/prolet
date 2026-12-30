/** The pig among the people of the 3D view. */
import * as THREE from 'three';
import { JACKET, SANTA, SHADES } from '../../shared/bag.js';
import { jacketOf, PIG_SKIN } from '../../shared/look.js';
import type { Actor } from '../render.js';
import type { Outfit } from '../sprites.js';
import { breath } from './assets.js';
import { santa } from './carry.js';
import { apply, DARK, melt, PIG_BONES, pigPose, shape, SIZE, SNOUT, type PigPose, type PigShape } from './pig-shape.js';

let made: PigShape | null = null, making = false;
/** Is its skin worked out? Starts on it when not. */
export function pigReady(quick: boolean) {
  if (!made && !making) { making = true; let last = performance.now(); void shape(quick ? 0.032 : 0.024, async () => { if (performance.now() - last > 8) { await breath(); last = performance.now(); } }).then((s) => { made = s; }); }
  return !!made;
}
const matt = (color: string, roughness: number, side: THREE.Side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ color, roughness, side });
const LOOKS = { skin: matt(PIG_SKIN, 0.68, THREE.DoubleSide), snout: matt(SNOUT, 0.5, THREE.DoubleSide), dark: matt(DARK, 0.15), white: matt('#ffffff', 0.3) }, HIDE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
const coats = new Map<string, THREE.BufferGeometry>();
/** The jacket of a pig: the same skin, a little further out, from the shoulders to the hips. */
function coat(color: string) {
  let g = coats.get(color); if (g) return g;
  g = made!.skin.clone(); const p = g.attributes.position, n = g.attributes.normal, i = g.index!, c = new THREE.Color(color), keep: number[] = [], pos = p.clone(), col = new Float32Array(p.count * 3);
  for (let v = 0; v < p.count; v++) { pos.setXYZ(v, p.getX(v) + n.getX(v) * 0.014, p.getY(v) + n.getY(v) * 0.014, p.getZ(v) + n.getZ(v) * 0.014); const hem = p.getZ(v) < -0.24 || p.getZ(v) > 0.19 || p.getY(v) < 0.37 ? 0.6 : 1; col.set([c.r * hem, c.g * hem, c.b * hem], v * 3); }
  for (let k = 0; k < i.count; k += 3) { const t = [i.getX(k), i.getX(k + 1), i.getX(k + 2)]; if (t.every((v) => p.getZ(v) > -0.33 && p.getZ(v) < 0.28 && p.getY(v) > 0.28)) keep.push(...t); }
  g.setAttribute('position', pos); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(keep); coats.set(color, g);
  return g;
}
const FELT = matt('#b81a26', 0.95), CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
// Cut off straight, not along the triangles
CLOTH.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLay = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLay;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vLay.z < -.28 || vLay.z > .23 || vLay.y < .33) discard;'); };

export class Pig3D {
  readonly root = new THREE.Group();
  /** What it holds is in its mouth. */
  readonly rig = { hands: [new THREE.Vector3(), new THREE.Vector3()] };
  used = 0; ready = false;
  private key: string; private bones: THREE.Bone[] = []; private casts: THREE.Mesh[] = []; private bits: THREE.Object3D[] = []; private state = -1;
  private angle = 0; private now: PigPose | null = null; private turn = Math.floor(Math.random() * 6); private owed = 0;
  constructor(outfit: Outfit) {
    this.key = JSON.stringify(outfit); const s = made!, wear = outfit.wear ?? 0, body = new THREE.Group(); body.scale.setScalar(SIZE); this.root.add(body);
    for (const n of PIG_BONES) { const b = new THREE.Bone(); b.name = n; this.bones.push(b); body.add(b); }
    const skeleton = new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4()));
    const skinned = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; body.add(o); o.bind(skeleton, new THREE.Matrix4()); this.casts.push(o); };
    skinned(s.skin, HIDE); if (wear & JACKET) skinned(coat(jacketOf(outfit.look)), CLOTH);
    for (const p of s.parts) { const o = new THREE.Mesh(p.g, LOOKS[p.kind]); o.castShadow = o.receiveShadow = p.kind === 'skin'; if (PIG_BONES[p.bone].startsWith('ear')) o.receiveShadow = false; o.frustumCulled = false; this.bones[p.bone].add(o); if (p.kind === 'skin') this.casts.push(o); else if (p.kind === 'white') this.bits.push(o); }
    const head = this.bones[PIG_BONES.indexOf('head')];
    if (wear & SANTA) { const y = s.crown.y + 0.012, z = s.crown.z + 0.02, hat = santa({ x: 0, y, z, w: 0.21, h: 0.1, d: 0.2 }), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), FELT); dome.scale.set(0.1, 0.085, 0.095); dome.position.set(0, y - 0.035, z); hat.add(dome); hat.traverse((o) => { o.castShadow = true; }); head.add(hat); }
    if (wear & SHADES) { const e = s.eyes, add = (g: THREE.BufferGeometry, x: number, y: number, z: number, turn = 0) => { const o = new THREE.Mesh(g, LOOKS.dark); o.position.set(x, y, z); o.rotation.y = turn; head.add(o); }; for (const q of [1, -1]) { add(new THREE.SphereGeometry(1, 20, 14).scale(0.044, 0.034, 0.012), q * (e.x + 0.004), e.y, e.z + 0.012, q * 0.75); add(new THREE.BoxGeometry(0.008, 0.01, 0.16), q * (e.x + 0.034), e.y + 0.012, e.z - 0.09, q * 0.15); } add(new THREE.BoxGeometry(e.x * 1.7, 0.012, 0.01), 0, e.y + 0.016, e.z + 0.036); }
  }
  same(o: Outfit) { return JSON.stringify(o) === this.key; }
  detail(close: boolean, shade: boolean, _far = 0) { const k = (close ? 1 : 0) + (shade ? 2 : 0); if (k === this.state) return; this.state = k; for (const b of this.bits) b.visible = close; for (const c of this.casts) c.castShadow = shade; }
  every(d: number) { return d > 45 ? 3 : d > 22 ? 2 : 1; }
  update(a: Actor, dt: number, time: number, lift: number, every = 1) {
    const hit = a.reaction;
    this.root.position.set(a.x + (hit ? hit.x * hit.step * 0.16 : 0), lift + (hit?.lift ?? 0) * 0.06, a.y + (hit ? hit.y * hit.step * 0.16 : 0));
    if (a.stumble) {
      const h = a.stumble;
      this.root.position.x -= h.dx * h.step * 0.14;
      this.root.position.z -= h.dy * h.step * 0.14;
      this.root.position.y += h.lift * 0.06;
    }
    if (every > 1 && this.now && ++this.turn % every) { this.owed += dt; return; }
    dt += this.owed; this.owed = 0;
    const aim = a.angle ?? (a.heading * Math.PI) / 4; let d = (aim - this.angle) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    this.angle += this.now ? d * (1 - Math.exp(-dt * 11)) : d; this.root.rotation.y = this.angle;
    const moving = a.anim === 'walk' || a.anim === 'run', want = pigPose({ anim: a.anim, phase: a.phase ?? 0, speed: a.speed ?? (a.anim === 'run' ? 7 : 2.2), time: time / 1000 + (a.id.charCodeAt(0) % 7), talking: a.talking, raise: typeof a.raise === 'number' ? a.raise : undefined });
    this.now = this.now ? melt(this.now, want, 1 - Math.exp(-dt * (moving ? 22 : 8))) : want;
    apply(this.now, (i, p, q) => { this.bones[i].position.copy(p); this.bones[i].quaternion.copy(q); });
    const head = this.bones[PIG_BONES.indexOf('head')], h = this.rig.hands[0].copy(made!.mouth).applyQuaternion(head.quaternion).add(head.position).multiplyScalar(SIZE); this.rig.hands[1].copy(h);
  }
}
