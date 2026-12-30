/** The fires of Коледе, the wood that lies around for them, and the doors with a wreath and a lantern. */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { DOORS, FIRES, WOOD } from '../../shared/koleda.js';
import { OX, OY } from '../../shared/size.js';
import { sizeOf, type Shown } from '../koleda.js';
import { drawn } from './assets.js';
import { levelled } from './land.js';
import { Shape } from './shape.js';

const FLAMES = 9, SPARKS = 22, QUADS = FLAMES + SPARKS, dice = (n: number) => { const s = Math.sin(n * 91.7 + 47.3) * 24634.6345; return s - Math.floor(s); };
interface Hearth { group: THREE.Group; pile: THREE.Mesh; fire: THREE.Mesh; glow: THREE.Mesh; size: number }
let hearths: Hearth[] = [], wood: THREE.InstancedMesh | undefined, all: THREE.Group | undefined, lights: THREE.Mesh[] = [], bulbs: THREE.MeshBasicMaterial | undefined, shownGone = ''; const NONE = new THREE.Matrix4().makeScale(0, 0, 0), C = new THREE.Color();

/** Left half: a tongue of fire. Right half: a soft round light. */
const picture = () => drawn(128, 64, (c) => {
  c.fillStyle = '#000'; c.fillRect(0, 0, 128, 64); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const t = i / 25, y = 56 - t * 48, r = 17 * Math.sin(Math.PI * (0.22 + 0.76 * t)) ** 0.8 * (1 - t * 0.45), q = c.createRadialGradient(32, y, 0, 32, y, Math.max(1, r)); q.addColorStop(0, `rgba(255,${Math.round(190 - t * 110)},${Math.round(70 - t * 60)},.17)`); q.addColorStop(1, 'rgba(120,20,0,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }
  const g = c.createRadialGradient(96, 32, 0, 96, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(64, 0, 64, 64);
});
function pile() {
  const s = new Shape(), n = 13; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.72 + dice(i) * 0.16, w = 0.05 + dice(i + 40) * 0.025, h = 0.72 + dice(i + 80) * 0.28; s.tint(['#4a3222', '#5d4029', '#3a2820', '#6b4a2e'][i % 4]).pipe([Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a + 0.3) * -0.1, h, Math.cos(a + 0.3) * -0.1], w, w * 0.8, 8, true); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; s.tint('#241a16').pipe([Math.sin(a) * 0.95, 0.09, Math.cos(a) * 0.95], [Math.sin(a + 2.6) * 0.8, 0.11, Math.cos(a + 2.6) * 0.8], 0.08, 0.07, 8, true); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = 0.1 + dice(i + 9) * 0.05; s.tint(['#7d7a74', '#8f8b84', '#6a6763'][i % 3]).lathe(Math.sin(a) * 1.1, 0, Math.cos(a) * 1.1, [[r * 1.1, 0], [r * 1.15, r * 0.5], [r * 0.75, r * 1.05], [0, r * 1.2]], 7); }
  return s;
}
function bundle() { const s = new Shape(); for (const [x, y, r, c, a] of [[-0.09, 0.05, 0.045, '#7a5434', 0.1], [0.06, 0.045, 0.04, '#9a6f44', -0.12], [0, 0.12, 0.038, '#6a482c', 0.03]] as const) s.tint(c).pipe([x - a, y, -0.45], [x + a, y + 0.01, 0.45], r, r * 0.85, 8, true); s.tint('#b98a54').box(-0.2, 0.005, -0.3, 0.24, 0.03, -0.18); s.box(0.14, 0.015, -0.4, 0.24, 0.035, 0.35); return s; }
/** The wall is at z = 0, the street at +z. */
function door(s: Shape) {
  s.tint('#e8e2d4').box(-0.62, 0, 0, 0.62, 2.28, 0.07); s.tint('#6b3f24').box(-0.5, 0.06, 0.02, 0.5, 2.16, 0.1); s.tint('#57321c'); for (const [a, b] of [[0.2, 0.95], [1.12, 2.0]]) { s.box(-0.38, a, 0.09, -0.05, b, 0.112); s.box(0.05, a, 0.09, 0.38, b, 0.112); } s.tint('#c9a24a').box(0.4, 1.02, 0.1, 0.45, 1.16, 0.15); s.tint('#8f8b84').box(-0.75, 0, 0, 0.75, 0.06, 0.5); s.tint('#7a4a2c').box(-0.4, 0.06, 0.14, 0.4, 0.075, 0.46);
  for (let i = 0; i < 20; i++) { const P = (t: number): [number, number, number] => [Math.sin(t) * 0.19, 1.58 + Math.cos(t) * 0.19, 0.15]; s.tint(i % 2 ? '#1f5a34' : '#2f7a42').pipe(P((i / 20) * Math.PI * 2), P(((i + 1.2) / 20) * Math.PI * 2), 0.055, 0.045, 7); if (i % 4 === 1) { const [x, y] = P((i / 20) * Math.PI * 2); s.tint('#d8303c').box(x - 0.022, y - 0.022, 0.185, x + 0.022, y + 0.022, 0.215); } }
  s.tint('#d8303c'); for (const q of [-1, 1]) { s.quad([0, 1.36, 0.2], [q * 0.13, 1.44, 0.21], [q * 0.13, 1.3, 0.21], [0, 1.34, 0.2]); s.quad([q * 0.13, 1.44, 0.21], [0, 1.36, 0.2], [0, 1.34, 0.2], [q * 0.13, 1.3, 0.21]); }
  s.tint('#26262a').box(0.72, 1.98, 0, 0.78, 2.02, 0.2); s.box(0.68, 1.94, 0.12, 0.84, 1.98, 0.28); s.box(0.69, 1.7, 0.13, 0.83, 1.72, 0.27);
}
/** Puts what `make` draws in front of door `d`: turned like its wall, and upright where the street goes uphill. */
function at(d: (typeof DOORS)[number], s: Shape, make: (s: Shape) => void) {
  const x = d.at[0] + OX + d.out[0] * 0.02, z = d.at[1] + OY + d.out[1] * 0.02, l = Math.hypot(...d.out), n = d.out[0] / l, c = d.out[1] / l;
  levelled([s], heightAt(x + n * 0.3, z + c * 0.3), () => { const from = s.pos.length; make(s); for (let k = from; k < s.pos.length; k += 3) { const a = s.pos[k], b = s.pos[k + 2], u = s.nor[k], v = s.nor[k + 2]; s.pos[k] = x + a * c + b * n; s.pos[k + 2] = z - a * n + b * c; s.nor[k] = u * c + v * n; s.nor[k + 2] = v * c - u * n; } });
}

/** Builds all of it into this group, which is in the picture already. */
export function stand(into: THREE.Group) {
  all = new THREE.Group(); const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }), map = picture(), fire = new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const logs = pile().geometry();
  hearths = FIRES.map((f) => {
    const group = new THREE.Group(); group.position.set(f.at[0] + OX, 0, f.at[1] + OY); const p = new THREE.Mesh(logs, matte); p.castShadow = p.receiveShadow = true;
    const g = new THREE.BufferGeometry(), uv = new Float32Array(QUADS * 8), idx: number[] = []; for (let i = 0; i < QUADS; i++) { const a = i < FLAMES ? 0.01 : 0.51, b = a + 0.48; uv.set([a, 0, b, 0, b, 1, a, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(QUADS * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(QUADS * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const flames = new THREE.Mesh(g, fire); flames.frustumCulled = false; flames.renderOrder = 4; flames.onBeforeRender = (_r, _s, cam) => { const e = cam.matrixWorld.elements; flames.rotation.y = Math.atan2(e[12] - group.position.x, e[14] - group.position.z); flames.updateMatrixWorld(true); };
    const flat = new THREE.PlaneGeometry(2, 2, 8, 8).rotateX(-Math.PI / 2), q = flat.attributes.uv; for (let i = 0; i < q.count; i++) q.setX(i, 0.505 + q.getX(i) * 0.49); flat.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.count * 3).map((_, i) => [1, 0.42, 0.12][i % 3]), 3));
    const glow = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); glow.position.y = 0.04;
    group.add(p, glow, flames); all!.add(group); return { group, pile: p, fire: flames, glow, size: 0.8 };
  });
  const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number, at: (i: number) => THREE.Matrix4, shadow = true) => { const q = new THREE.InstancedMesh(g, m, n); for (let i = 0; i < n; i++) q.setMatrixAt(i, at(i)); q.frustumCulled = false; q.castShadow = shadow; q.receiveShadow = shadow; all!.add(q); return q; };
  wood = many(bundle().geometry(), matte, WOOD.length, heap); const fronts = new Shape(), bulb = new Shape(); for (const d of DOORS) { at(d, fronts, door); at(d, bulb, (s) => { s.box(0.71, 1.73, 0.15, 0.81, 1.93, 0.25); }); } all.add(fronts.mesh(matte)); shownGone = '';
  // The lantern beside the door, and the warm light of the hall while the door is open
  bulbs = new THREE.MeshBasicMaterial({ color: '#ffc46a' }); all.add(bulb.mesh(bulbs, false, false)); const warm = new THREE.MeshBasicMaterial({ color: '#ffcf86', side: THREE.DoubleSide });
  lights = DOORS.map((d) => { const s = new Shape(); at(d, s, (q) => { q.quad([-0.5, 0.06, 0.24], [0.5, 0.06, 0.24], [0.5, 2.16, 0.24], [-0.5, 2.16, 0.24]); }); const m = s.mesh(warm, false, false); m.visible = false; all!.add(m); return m; });
  into.add(all); all.updateMatrixWorld(true);
}
const heap = (i: number) => new THREE.Matrix4().makeRotationY(dice(i) * 6.28).setPosition(WOOD[i][0] + OX, 0, WOOD[i][1] + OY);

/** Every picture. `x`, `y`: where I am; fires far away stand still. */
export function burn(s: Shown, x: number, y: number, now: number, night: number) {
  if (!all || !wood || !bulbs) return; all.visible = s.on; if (!s.on) return; const t = now / 1000;
  const gone = [...s.gone].join(); if (gone !== shownGone) { shownGone = gone; WOOD.forEach((_, i) => wood!.setMatrixAt(i, s.gone.has(i) ? NONE : heap(i))); wood.instanceMatrix.needsUpdate = true; }
  s.open.forEach((o, i) => { lights[i].visible = o > 0.3; });
  bulbs.color.set('#ffc46a').multiplyScalar(0.5 + 1.6 * night);
  hearths.forEach((h, n) => {
    const near = Math.hypot(h.group.position.x - x, h.group.position.z - y) < 130; h.group.visible = near; if (!near) return; h.size += (sizeOf(s.logs[n]) - h.size) * 0.04; const k = h.size, pos = h.fire.geometry.attributes.position as THREE.BufferAttribute, col = h.fire.geometry.attributes.color as THREE.BufferAttribute;
    h.pile.scale.setScalar(0.45 + k * 0.4); const wide = 0.45 + k * 0.4, day = 0.62 + 0.38 * night;
    const quad = (i: number, cx: number, y0: number, w: number, hh: number, lean: number, z: number, r: number, g: number, b: number) => { pos.array.set([cx - w, y0, z, cx + w, y0, z, cx + w + lean, y0 + hh, z, cx - w + lean, y0 + hh, z], i * 12); for (let j = 0; j < 4; j++) col.array.set([r, g, b], i * 12 + j * 3); };
    for (let i = 0; i < FLAMES; i++) { const o = (i - (FLAMES - 1) / 2) / ((FLAMES - 1) / 2), a = dice(i + n * 20) * 6.28, puff = 0.5 + 0.5 * Math.sin(t * (6 + dice(i) * 4) + a), big = (1 - 0.62 * o * o) * (0.78 + 0.34 * puff); quad(i, o * wide * 0.62, 0.05, wide * 0.55, k * 1.75 * big, Math.sin(t * 2.3 + a) * 0.16 * k, (dice(i + 7) - 0.5) * wide * 0.7, 1.5 * day, 1.15 * day, 0.9 * day); }
    for (let i = 0; i < SPARKS; i++) { const p = (t * (0.28 + dice(i + 3) * 0.3) + dice(i)) % 1, r = 0.018 + 0.02 * dice(i + 5), f = (1 - p) * 1.6; quad(FLAMES + i, (dice(i + 11) - 0.5) * wide * 1.2 + Math.sin(t * 1.7 + i) * 0.3 * p, 0.5 + p * k * 3.4, r, r * 2, 0, (dice(i + 17) - 0.5) * wide, f, f * 0.55, f * 0.15); }
    pos.needsUpdate = col.needsUpdate = true; const beat = 1 + 0.06 * Math.sin(t * 9 + n) + 0.04 * Math.sin(t * 23); h.glow.scale.setScalar(k * 5.2 * beat); (h.glow.material as THREE.MeshBasicMaterial).color.copy(C.setScalar((0.1 + 0.5 * night) * beat)); h.group.updateMatrixWorld(true);
  });
}
