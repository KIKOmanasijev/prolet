/** Пониква in winter: the slope with its lift, the round hut, houses, and beech woods in the snow. Built when somebody goes there; see shared/ponikva.ts. */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { BLOCKS, COUNTER, COURSE, EDGE, FENCE, FENCES, FINISH, groundAt, HOUSES, HUT, JUMPS, LAMP, LAMPS, LIFT, LIFT_LONG, LIFT_SPEED, LOT, onLift, PX, PY, PYLON, PYLONS, RACK, ROADS, SIDES, SPOTS, SPRUCE, START, TABLE, trees, within } from '../../shared/ponikva.js';
import { ROUND, ROUND_DATA } from '../../shared/ponikva-data.js';
import { rng } from '../../shared/world.js';
import type { Actor } from '../render.js';
import { drawn, surface } from './assets.js';
import { WIDE } from './farsun.js';
import { NOISE } from './ground.js';
import { floorOf, LAND, LANDED, levelled } from './land.js';
import { Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

const TAU = Math.PI * 2, A = { x: TABLE.x - PX, y: TABLE.y - PY, w: (TABLE.side - 1) * TABLE.cell, h: (TABLE.rows - 1) * TABLE.cell }, SNOW = '#eef3fb';
const dice = (n: number) => { const s = Math.sin(n * 91.7 + 47.3) * 24634.6345; return s - Math.floor(s); };
/** What a shape gets from `make` stands at this spot, turned; a as in shared/ponikva.ts. */
function put(s: Shape, x: number, y: number, a: number, make: (s: Shape) => void, floor: number | null = heightAt(x + PX, y + PY)) {
  const c = Math.cos(a), q = Math.sin(a), work = () => { const from = s.pos.length; make(s); for (let k = from; k < s.pos.length; k += 3) { const u = s.pos[k], v = s.pos[k + 2], nu = s.nor[k], nv = s.nor[k + 2]; s.pos[k] = x + PX + u * c + v * q; s.pos[k + 2] = y + PY - u * q + v * c; s.nor[k] = nu * c + nv * q; s.nor[k + 2] = -nu * q + nv * c; } };
  if (floor === null) work(); else levelled([s], floor, work);
}

/* ---------- the ground ---------- */
/** Red: cleared asphalt. Green: rolled snow. Blue: snow that many feet and wheels went over. */
const mask = (quick: boolean) => { const k = quick ? 1.5 : 2.6; return drawn(Math.round(A.w * k), Math.round(A.h * k), (c) => {
  c.fillStyle = '#000'; c.fillRect(0, 0, 1e4, 1e4); c.scale(k, k); c.translate(-A.x, -A.y); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round';
  const line = (p: readonly (readonly number[])[], w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); };
  for (let i = 0; i < 5; i++) line(COURSE, 27 - i * 3, '#003000'); for (let i = 0; i < 4; i++) line(LIFT, 4 - i, '#003a00');
  for (const [w, p] of ROADS) { line(p, w + 1.2, '#000050'); line(p, w - 0.6, '#000060'); if (w > 6) { line(p, w - 1, '#800000'); line(p, w - 2.4, '#7f0000'); } else if (w > 5) for (const o of [-1, 1]) line(p.map(([x, y], i) => { const q = p[Math.min(p.length - 1, i + 1)], r = p[Math.max(0, i - 1)], l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; return [x - ((q[1] - r[1]) / l) * 0.85 * o, y + ((q[0] - r[0]) / l) * 0.85 * o]; }), 0.7, '#700000'); }
  c.fillStyle = '#0000a0'; c.beginPath(); LOT.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.fill();
  for (const p of [[[-72, 121], [-81, 134], [-86, 150], [-87, 165], [-80, 176], [-74, 186]], [[-86, 166], [HUT.x + 4, HUT.y - 3]], [[-74, 186], [-81, 178]], [[-74, 186], [-60, 200]], [[-39, 447], [-30, 440], [-26, 430]], [[-70, 192], [-74, 186]]]) { line(p, 2.6, '#000040'); line(p, 1.4, '#000060'); }
}, false); };

function ground(quick: boolean) {
  const { side, rows, cell } = TABLE, pos = new Float32Array(side * rows * 3), nor = new Float32Array(side * rows * 3), ix: number[] = [], up = new THREE.Vector3();
  for (let j = 0; j < rows; j++) for (let i = 0; i < side; i++) {
    const k = (j * side + i) * 3, x = TABLE.x + i * cell, z = TABLE.y + j * cell; pos[k] = x; pos[k + 2] = z; up.set(heightAt(x - 2, z) - heightAt(x + 2, z), 4, heightAt(x, z - 2) - heightAt(x, z + 2)).normalize().toArray(nor, k);
  }
  const g = new THREE.Group(), T = 24, m = new THREE.MeshStandardMaterial({ roughness: 0.9 }), map = { value: mask(quick) };
  m.onBeforeCompile = (s) => {
    s.uniforms.trod = map; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvAt = position.xz - vec2(${PX}., ${PY}.);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vAt; uniform sampler2D trod; ${NOISE}\nfloat drift(vec2 q){ return vnoise(q * .23) * .5 + vnoise(q * .9 + 7.) * .13; }\nvec3 lie; float bare, rolled, grit;`)
      .replace('#include <map_fragment>', `{
        vec2 q = vAt; float far = length(vViewPosition), n1 = vnoise(q * .09), n2 = vnoise(q * .8), n3 = vnoise(q * 5.1), fine = smoothstep(60., 10., far);
        vec3 t = texture2D(trod, (q - vec2(${A.x}., ${A.y}.)) / vec2(${A.w}., ${A.h}.) * vec2(1., -1.) + vec2(0., 1.) + (vec2(n2, vnoise(q.yx * .7 + 3.)) - .5) * .0022).rgb;
        bare = smoothstep(.42, .72, t.r + (n3 - .5) * .35 + (n2 - .5) * .3); rolled = smoothstep(.1, .7, t.g) * (1. - t.b); grit = smoothstep(.12, .75, t.b + (n2 - .5) * .3) * (1. - bare);
        vec3 snow = mix(vec3(.70, .77, .88), vec3(.80, .85, .92), n1 * .55 + n2 * .45) * (.97 + .05 * n3 * fine);
        snow = mix(snow, vec3(.80, .85, .92), rolled * .6);
        snow = mix(snow, vec3(.55, .555, .57) * (.82 + .36 * n2) * (.9 + .2 * n3), grit * .75);
        snow = mix(snow, vec3(.058, .062, .07) * (.8 + .5 * n3) + vec3(.09) * smoothstep(.55, .8, n2), bare);
        diffuseColor.rgb = snow;
        float e = .25, h = drift(q); lie = vec3(drift(q + vec2(e, 0.)) - h, 0., drift(q + vec2(0., e)) - h) / e * (1. - bare) * (1. - rolled * .8) * (1. - grit * .5) * .55;
        // The machine leaves fine furrows downhill
        float w = q.x * .97 + q.y * .24, r = w * 26., f = fwidth(r); lie += vec3(.97, 0., .24) * cos(r) * .2 * rolled * smoothstep(2.6, .6, f);
        lie += (vec3(vnoise(q * 9.), 0., vnoise(q.yx * 9. + 4.)) - vec3(.5, 0., .5)) * fine * mix(.16, .5, grit);
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .5, bare);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - (viewMatrix * vec4(lie, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 c = floor(vAt * 48.); float near = smoothstep(9., 2., length(vViewPosition)); totalEmissiveRadiance += vec3(.8, .9, 1.) * step(.9965, h21(c + floor(vViewPosition.xy * 5.))) * near * (1. - bare) * (1. - grit) * .5 * directionalLights[0].color.r * .2; }`);
  };
  const p = new THREE.BufferAttribute(pos, 3), n = new THREE.BufferAttribute(nor, 3);
  for (let J = 0; J < rows - 1; J += T) for (let I = 0; I < side - 1; I += T) { // in pieces, so that only those in sight are drawn
    ix.length = 0; for (let j = J; j < Math.min(rows - 1, J + T); j++) for (let i = I; i < Math.min(side - 1, I + T); i++) { const a = j * side + i, b = a + 1, c = a + side, d = c + 1; ix.push(a, c, b, b, c, d); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', p); q.setAttribute('normal', n); q.setIndex([...ix]); const r = (T * cell) / 2; q.boundingSphere = new THREE.Sphere(new THREE.Vector3(TABLE.x + I * cell + r, 0, TABLE.y + J * cell + r), r * 1.6); q.boundingBox = new THREE.Box3().setFromCenterAndSize(q.boundingSphere.center, new THREE.Vector3(r * 2, 40, r * 2));
    const o = new THREE.Mesh(q, m); o.receiveShadow = true; g.add(o);
  }
  return g;
}

/* ---------- everything further away ---------- */
const ring = (() => { let d: Int16Array | null = null; return () => (d ??= new Int16Array(Uint8Array.from(atob(ROUND_DATA), (c) => c.charCodeAt(0)).buffer)); })();
/** Metres above the car park, outside what one can walk on; metres from the name. */
function farAt(x: number, y: number) {
  const { rings, spokes, from, to } = ROUND, dx = x - ROUND.x, dy = y - ROUND.y, r = Math.hypot(dx, dy), u = Math.max(0, Math.min(rings - 1.001, (Math.log(r / from) / Math.log(to / from)) * (rings - 1))), v = (((Math.atan2(dx, dy) / TAU) % 1) + 1) % 1 * spokes, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, d = ring(), q = (k: number, l: number) => d[k * spokes + (l % spokes)] / 10;
  return (q(i, j) * (1 - b) + q(i, j + 1) * b) * (1 - a) + (q(i + 1, j) * (1 - b) + q(i + 1, j + 1) * b) * a;
}
function mountains() {
  const { rings, spokes, from, to } = ROUND, pos: number[] = [], ix: number[] = [], MORE = 2, S = spokes * MORE;
  for (let j = 0; j < rings; j++) for (let i = 0; i <= S; i++) {
    const r = from * (to / from) ** (j / (rings - 1)), a = ((i % S) / S) * TAU, x = ROUND.x + Math.sin(a) * r, y = ROUND.y + Math.cos(a) * r, inside = x > A.x + 1 && y > A.y + 1 && x < A.x + A.w - 1 && y < A.y + A.h - 1;
    pos.push(x + PX, farAt(x, y) - (inside ? 3 : 0) - heightAt(x + PX, y + PY), y + PY); if (j && i) { const q = j * (S + 1) + i, p = q - S - 1; ix.push(p - 1, q - 1, p, p, q - 1, q); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
  { const p = g.attributes.position as THREE.BufferAttribute, own = p.array.slice(); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + heightAt(p.getX(i), p.getZ(i))); g.computeVertexNormals(); (p.array as Float32Array).set(own); }
  const m = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvW = position - vec3(${PX}., 0., ${PY}.); vUp = normal.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying float vUp; ${NOISE}`).replace('#include <map_fragment>', `{
      if (vW.x > ${A.x + 1}. && vW.z > ${A.y + 1}. && vW.x < ${A.x + A.w - 1}. && vW.z < ${A.y + A.h - 1}.) discard;
      float big = vnoise(vW.xz * .0016 + 3.), mid = vnoise(vW.xz * .008), small = vnoise(vW.xz * .06), tiny = vnoise(vW.xz * .31), high = smoothstep(180., 520., vW.y);
      vec3 snow = mix(vec3(.70, .77, .88), vec3(.82, .87, .94), mid * .5 + small * .5), beech = mix(vec3(.20, .175, .17), vec3(.36, .33, .335), small * .6 + tiny * .4), dark = mix(vec3(.035, .06, .05), vec3(.10, .135, .125), tiny);
      float wood = smoothstep(.44, .56, big * .55 + mid * .33 + small * .16 + (1. - vUp) * .3 - high * .5), spruce = smoothstep(.58, .66, vnoise(vW.xz * .0043 + 21.) * .8 + small * .25);
      diffuseColor.rgb = mix(snow, mix(mix(beech, snow, .2 + .25 * tiny), dark, spruce), wood * .92); }`);
  };
  const o = new THREE.Mesh(g, m); o.receiveShadow = false; return o;
}

/* ---------- the woods ---------- */
interface Sort { near: [THREE.BufferGeometry, THREE.Material, THREE.Material?][]; far: [THREE.BufferGeometry, THREE.Material] }
/** All trees of one kind: whole ones around the eye, two crossed pictures further away. Filled again when one has walked on or turned. */
class Wood {
  private m: Float32Array; private x: Float32Array; private z: Float32Array; private sets: { o: THREE.InstancedMesh; from: number; to: number }[] = [];
  constructor(g: THREE.Group, at: [number, number, number, number][], sort: Sort, reach: number, shadows: boolean) {
    const n = at.length, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); this.m = new Float32Array(n * 16); this.x = new Float32Array(n); this.z = new Float32Array(n);
    at.forEach(([x, y, up, s], i) => { this.x[i] = x + PX; this.z[i] = y + PY; const q = dice(x * 3.1 + y); M.compose(new THREE.Vector3(x + PX, up, y + PY), Q.setFromAxisAngle(Y, q * TAU), new THREE.Vector3(s * (0.92 + q * 0.16), s * (0.9 + ((q * 7) % 1) * 0.24), s * (0.92 + q * 0.16))).toArray(this.m, i * 16); });
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, from: number, to: number, depth?: THREE.Material) => { const o = new THREE.InstancedMesh(geo, mat, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.frustumCulled = false; o.castShadow = from === 0; o.receiveShadow = from === 0; if (depth) o.customDepthMaterial = depth; o.userData.moves = true; g.add(o); this.sets.push({ o, from, to }); };
    for (const [a, b, c] of sort.near) add(a, b, 0, reach, c); add(...sort.far, reach, 1e9);
    if (shadows) { const w = new THREE.InstancedMesh(sort.far[0], sort.far[1], n); (w.instanceMatrix.array as Float32Array).set(this.m); w.castShadow = true; w.frustumCulled = false; w.layers.set(WIDE); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: (sort.far[1] as THREE.MeshStandardMaterial).map, alphaTest: 0.3 }); w.customDepthMaterial = d; w.userData.moves = true; g.add(w); }
  }
  fill(x: number, z: number, fx: number, fz: number, cos: number) {
    for (const { o, from, to } of this.sets) { const m = o.instanceMatrix.array; let n = 0;
      for (let i = 0; i < this.x.length; i++) { const dx = this.x[i] - x, dz = this.z[i] - z, d = Math.hypot(dx, dz); if (d < from || d >= to || (d > 26 && dx * fx + dz * fz < cos * d - 8)) continue; for (let k = 0; k < 16; k++) m[n * 16 + k] = this.m[i * 16 + k]; n++; }
      o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = true; }
  }
}
/** The branches of a bare beech, for the lines on a picture and for real ones. */
function limbs(seed: number, deep: number) {
  const r = rng(seed), out: { a: V3; b: V3; r0: number; r1: number; deep: number }[] = [];
  const grow = (a: V3, dir: THREE.Vector3, long: number, thick: number, d: number) => {
    const e = dir.clone().multiplyScalar(long), b: V3 = [a[0] + e.x, a[1] + e.y, a[2] + e.z]; out.push({ a, b, r0: thick, r1: thick * 0.72, deep: d }); if (d >= deep) return;
    const n = d === 0 ? 4 : d < 3 ? 3 : 2; for (let i = 0; i < n; i++) { const t = (i / n) * TAU + r() * 1.6, wide = (i === 0 && d < 2 ? 0.16 : 0.5) + r() * 0.3, side = new THREE.Vector3(Math.cos(t), 0, Math.sin(t)), k = i === 0 ? 0 : 0.35 * r(), s: V3 = [b[0] - e.x * k, b[1] - e.y * k, b[2] - e.z * k]; grow(s, dir.clone().multiplyScalar(Math.cos(wide)).addScaledVector(side, Math.sin(wide)).addScaledVector(new THREE.Vector3(0, 1, 0), 0.16).normalize(), long * (0.62 + r() * 0.22), thick * (i === 0 ? 0.7 : 0.5), d + 1); }
  };
  grow([0, -0.2, 0], new THREE.Vector3(0.03, 1, 0.02).normalize(), 3.1, 0.2, 0); return out;
}
const leafy = (map: THREE.Texture, cut: number) => { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, alphaTest: cut, alphaToCoverage: true }), old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <alphatest_fragment>', 'diffuseColor.a *= smoothstep(.6, 2.4, length(vViewPosition));\n#include <alphatest_fragment>'); }; return m; };
/** Two or three crossed cards with a whole tree on them, lit from above. */
function crossed(w: number, h: number, n: number) { const s = new Shape(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, c = Math.cos(a) * w, q = Math.sin(a) * w; s.quad([-c, -0.2, -q], [c, -0.2, q], [c, h, q], [-c, h, -q]); } for (let i = 0; i < s.nor.length; i += 3) { const x = s.pos[i], z = s.pos[i + 2], l = Math.hypot(x, z, 1.6 * w); s.nor[i] = x / l; s.nor[i + 1] = (1.6 * w) / l; s.nor[i + 2] = z / l; } return s.geometry(); }
const HB = 11, HS = 13;
function beech(quick: boolean): Sort {
  const all = limbs(17, 6), wood = new Shape(), px = quick ? 256 : 512, W2 = 4.6;
  for (const l of limbs(17, quick ? 3 : 4)) { wood.tint(l.deep ? '#6d625c' : '#807770').pipe(l.a, l.b, l.r0, l.r1, l.deep < 2 ? 7 : 4); if (l.deep && l.deep < 4 && l.b[1] - l.a[1] < Math.hypot(l.b[0] - l.a[0], l.b[2] - l.a[2]) * 1.6) wood.tint(SNOW).pipe([l.a[0], l.a[1] + l.r0 * 0.8, l.a[2]], [l.b[0], l.b[1] + l.r1 * 0.8, l.b[2]], l.r0 * 0.62, l.r1 * 0.6, 4); }
  const picture = drawn(px, px, (c) => { const k = px / (W2 * 2), v = px / (HB + 0.2); c.clearRect(0, 0, px, px); c.lineCap = 'round'; for (const pass of [0, 1]) for (const l of all) { const lift = pass ? l.r0 * 0.5 : 0; if (pass && l.deep < 1) continue; c.strokeStyle = pass ? 'rgba(232,240,250,.85)' : ['#7d736c', '#6b605a', '#6a5e58', '#6f645e', '#786e69', '#857b76', '#8f8680'][l.deep]; c.lineWidth = Math.max(pass ? 0.7 : px / 330, (l.r0 + l.r1) * k * (pass ? 0.45 : 1)); c.beginPath(); c.moveTo(px / 2 + l.a[0] * k, px - (l.a[1] + 0.2 + lift) * v); c.lineTo(px / 2 + l.b[0] * k, px - (l.b[1] + 0.2 + lift) * v); c.stroke(); } });
  const bark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), leaf = leafy(picture, 0.3), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: picture, alphaTest: 0.3 });
  // The thin twigs up in the crown are the picture again
  const twigs = crossed(W2, HB, 2); return { near: [[wood.geometry(), bark], [twigs, leaf, depth]], far: [crossed(W2, HB, 2), leaf] };
}
function spruce(quick: boolean): Sort {
  const px = quick ? 256 : 512, r = rng(23), needles = (c: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke(); };
  const bough = drawn(px, px, (c) => { c.scale(px / 512, px / 512); c.clearRect(0, 0, 512, 512);
    for (let k = 0; k < 6; k++) { const y = 78 + k * 76, w = 238 - (5 - k) * 12; c.strokeStyle = '#3d3024'; c.lineWidth = 6; c.beginPath(); c.moveTo(256 - w, y + 26); c.quadraticCurveTo(256, y - 26, 256 + w, y + 26); c.stroke();
      for (let i = 0; i < 900; i++) { const t = r() * 2 - 1; c.strokeStyle = `hsl(${128 + r() * 34},${24 + r() * 16}%,${9 + r() * 15}%)`; c.lineWidth = 2.6 + r() * 1.7; needles(c, 256 + t * w, y + 26 - (1 - t * t) * 26, (r() - 0.5) * 32 + t * 14, (r() - 0.3) * 62); }
      for (let i = 0; i < 90; i++) { const t = r() * 2 - 1, x = 256 + t * w, Y = y + 20 - (1 - t * t) * 26 + (r() - 0.5) * 22; if (Math.sin(t * 9 + k * 2.3) < -0.55) continue; c.fillStyle = `rgba(${226 + r() * 20},${234 + r() * 16},250,${0.55 + r() * 0.45})`; c.beginPath(); c.ellipse(x, Y, 9 + r() * 17, 4 + r() * 8, t * 0.4, 0, 7); c.fill(); } } });
  const crown = (cards: number, big: number) => { const q = rng(71), s = new Shape(); for (let i = 0; i < cards; i++) { const t = (i / cards) ** 0.78, y = 0.9 + t * (HS - 1.0), R = (1 - t) * HS * 0.2 + 0.1, a = i * 2.4 + q() * 0.5, c = Math.cos(a), e = Math.sin(a), droop = -0.34 * R - 0.1, w = (0.42 + R * 0.5) * big, k = 0.72 + q() * 0.4, n = s.nor.length; s.color = [k, k, k];
      s.quad([c * R * 1.1 - e * w * 0.85, y + droop, e * R * 1.1 + c * w * 0.85], [c * R * 1.1 + e * w * 0.85, y + droop, e * R * 1.1 - c * w * 0.85], [e * w * 0.35, y + 0.4, -c * w * 0.35], [-e * w * 0.35, y + 0.4, c * w * 0.35]); for (let v = 0; v < 4; v++) { s.nor[n + v * 3] = c * 0.72; s.nor[n + v * 3 + 1] = 0.7; s.nor[n + v * 3 + 2] = e * 0.72; } } return s.geometry(); };
  const whole = drawn(px / 2, px, (c) => { const w = px / 2; c.clearRect(0, 0, w, px); const q = rng(5); c.fillStyle = '#3a2f26'; c.fillRect(w / 2 - 3, px * 0.9, 6, px * 0.1); for (let i = 0; i < 1500; i++) { const t = (i / 1500) ** 0.8, y = px * (0.95 - t * 0.93), R = (1 - t) * w * 0.46 + 3, s = q() * 2 - 1, x = w / 2 + s * R; c.strokeStyle = q() < 0.3 ? `rgba(${222 + q() * 24},${232 + q() * 16},250,.92)` : `hsl(${130 + q() * 30},24%,${9 + q() * 13}%)`; c.lineWidth = (2 + q() * 3) * (px / 512); needles(c, x, y, s * 12 * (px / 512), (5 + q() * 9) * (px / 512)); } });
  const stem = new Shape().tint('#4d3d30'); stem.pipe([0, -0.2, 0], [0, HS * 0.92, 0], 0.24, 0.03, 7); const leaf = leafy(bough, 0.3);
  return { near: [[crown(quick ? 120 : 300, quick ? 1.35 : 1), leaf, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bough, alphaTest: 0.3 })], [stem.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })]], far: [crossed(HS * 0.23, HS, 3), leafy(whole, 0.35)] };
}
function woods(g: THREE.Group, quick: boolean) {
  const own = trees().map((t): [number, number, number, number, number] => [t[0], t[1], 0, t[3], t[2]]), r = rng(3);
  // And further on, where nobody comes, so that the wood does not end like a wall
  for (let i = 0; i < (quick ? 1500 : 5200); i++) { const a = r() * TAU, d = 215 + r() ** 1.5 * 560, x = ROUND.x + Math.sin(a) * d, y = ROUND.y + Math.cos(a) * d; if (x > A.x - 2 && y > A.y - 2 && x < A.x + A.w + 2 && y < A.y + A.h + 2) continue; if (Math.sin(x * 0.011 + 1) + Math.sin(y * 0.013 + x * 0.004) > 1.05 || ROADS.some(([w, p]) => p.some(([u, v]) => Math.hypot(u - x, v - y) < w + 6))) continue; own.push([x, y, farAt(x, y) - heightAt(x + PX, y + PY), 0.75 + r() * 0.65, Math.sin(x * 0.02 + 4) * Math.sin(y * 0.017) > 0.45 || r() < 0.08 ? SPRUCE : 0]); }
  const of = (k: number) => own.filter((t) => t[4] === k).map((t): [number, number, number, number] => [t[0], t[1], t[2], t[3]]), all = [new Wood(g, of(0), beech(quick), quick ? 24 : 48, !quick), new Wood(g, of(SPRUCE), spruce(quick), quick ? 26 : 60, !quick)];
  let sx = 1e9, sz = 0, sa = 0; return (x: number, z: number, fx: number, fz: number, wide: number) => { const a = Math.atan2(fx, fz), turn = Math.abs(Math.atan2(Math.sin(a - sa), Math.cos(a - sa))); if (Math.hypot(x - sx, z - sz) < 3 && turn < 0.14) return; sx = x; sz = z; sa = a; const cos = Math.cos(Math.min(Math.PI, wide + 0.24)); for (const w of all) w.fill(x, z, fx, fz, wide > 2.6 ? -2 : cos); };
}

/* ---------- houses ---------- */
interface Paint { wall: Shape; stone: Shape; wood: Shape; snow: Shape; glass: Shape; dark: Shape }
function house(p: Paint, h: [number, number][], n: number) {
  const big = n < 3, floor = floorOf(h.map(([x, y]) => [x + PX, y + PY])), top = big ? 6.2 : 2.9, [ax, ay] = h[0];
  let long = 0, a = 0; h.forEach(([x, y], i) => { const [u, v] = h[(i + 1) % h.length], l = Math.hypot(u - x, v - y); if (l > long) { long = l; a = Math.atan2(v - y, u - x); } }); const c = Math.cos(a), s = Math.sin(a), us = h.map(([x, y]) => (x - ax) * c + (y - ay) * s), vs = h.map(([x, y]) => -(x - ax) * s + (y - ay) * c), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), at = (u: number, y: number, v: number): V3 => [ax + u * c - v * s + PX, y, ay + u * s + v * c + PY];
  const turn = h.reduce((q, [x, y], i) => { const [u, v] = h[(i + 1) % h.length]; return q + x * v - u * y; }, 0) > 0, wall = big ? '#e4dccb' : ['#e9e2d2', '#d9c3a0', '#c9d3d6', '#e6d6bd', '#b98f66'][n % 5];
  levelled([p.wall, p.stone, p.wood, p.snow, p.glass, p.dark], floor, () => {
    h.forEach((q, i) => { let b = h[(i + 1) % h.length], d = q; if (turn) [d, b] = [b, d]; const l = Math.hypot(b[0] - d[0], b[1] - d[1]), e = [(b[0] - d[0]) / l, (b[1] - d[1]) / l], o = [-e[1], e[0]], P = (t: number, y: number, k = 0): V3 => [d[0] + e[0] * t + o[0] * k + PX, y, d[1] + e[1] * t + o[1] * k + PY];
      p.stone.tint('#9d968c').sheet(P(0, -2.5, 0.05), P(l, -2.5, 0.05), P(l, 0.75, 0.05), P(0, 0.75, 0.05), 2.2); p.wall.tint(wall).sheet(P(0, 0.75), P(l, 0.75), P(l, top), P(0, top), 2.4);
      for (let f = 0; f < (big ? 2 : 1); f++) for (let k = 0, m = Math.floor(l / 2.7); k < m; k++) { const t = ((k + 0.5) / m) * l, y = 1.15 + f * 2.75; if (n > 2 && dice(n * 7 + i * 3 + k) < 0.25) continue; if (!f && i === (n % h.length) && k === Math.floor(m / 2)) { p.wood.tint('#5a3a24').quad(P(t - 0.5, 0, 0.07), P(t + 0.5, 0, 0.07), P(t + 0.5, 2.1, 0.07), P(t - 0.5, 2.1, 0.07)); continue; }
        p.wood.tint(big ? '#6b4a30' : '#f1ede2').quad(P(t - 0.62, y - 0.1, 0.03), P(t + 0.62, y - 0.1, 0.03), P(t + 0.62, y + 1.3, 0.03), P(t - 0.62, y + 1.3, 0.03)); p.glass.quad(P(t - 0.5, y, 0.05), P(t + 0.5, y, 0.05), P(t + 0.5, y + 1.18, 0.05), P(t - 0.5, y + 1.18, 0.05)); p.snow.quad(P(t - 0.66, y - 0.06, 0.16), P(t + 0.66, y - 0.06, 0.16), P(t + 0.66, y - 0.02, 0.02), P(t - 0.66, y - 0.02, 0.02)); } });
    // The roof runs along the longer side, steep because of the snow
    const E = 0.55, mid = (v0 + v1) / 2, half = (v1 - v0) / 2 + E, up = Math.min(4.6, half * (big ? 0.55 : 0.8)), low = top - 0.15, U0 = u0 - E, U1 = u1 + E;
    for (const k of [-1, 1]) for (const [q, th, lift] of [[p.dark, 0.1, 0], [p.snow, 0.26, 0.1]] as const) { const a0 = at(U0, low + lift, mid + k * half), a1 = at(U1, low + lift, mid + k * half), r1 = at(U1, low + up + lift, mid), r0 = at(U0, low + up + lift, mid), T = (v: V3): V3 => [v[0], v[1] + th, v[2]]; q.tint(q === p.snow ? SNOW : '#4a3a30'); const f = (x: V3, y: V3, z: V3, w: V3) => { if (k > 0) q.quad(x, y, z, w); else q.quad(y, x, w, z); }; f(T(a0), T(a1), T(r1), T(r0)); f(a0, a1, T(a1), T(a0)); f(a1, r1, T(r1), T(a1)); f(r0, a0, T(a0), T(r0)); if (q === p.dark) f(a1, a0, r0, r1); }
    for (const u of [u0, u1]) { const x = at(u, low + 0.1, v0), y = at(u, low + 0.1, v1), z = at(u, low + up, mid); p.wood.tint('#7a5636'); if (u === u1) p.wood.tri(x, y, z); else p.wood.tri(y, x, z); if (u === u1) p.wood.tri(y, x, z); else p.wood.tri(x, y, z); }
    { const [x, , z] = at(u0 + (u1 - u0) * 0.3, 0, mid + half * 0.35), y = low + up * 0.5; p.stone.tint('#8d6a58').box(x - 0.32, y, z - 0.32, x + 0.32, low + up + 0.8, z + 0.32, 1.2); p.snow.tint(SNOW).box(x - 0.38, low + up + 0.8, z - 0.38, x + 0.38, low + up + 0.95, z + 0.38); }
  });
}

/* ---------- the hut ---------- */
function hut(p: Paint, bulb: Shape, fire: Shape) {
  const r = HUT.r, wall = 2.35, tip = 5.4, eave = r + 0.85, F = heightAt(HUT.x + PX, HUT.y + PY), P = (a: number, d: number, y: number): V3 => [HUT.x + PX + Math.cos(a) * d, y, HUT.y + PY + Math.sin(a) * d], step = TAU / SIDES;
  levelled([p.wood, p.snow, p.stone, p.glass, p.dark, bulb, fire], F, () => {
    for (let i = 0; i < SIDES; i++) { const a = HUT.door + (i - 0.5) * step, b = a + step, sides: [number, number][] = [[a, b]]; 
      if (i) for (const [u, v] of sides) { const window = i % 3 === 2, m = 5; for (let k = 0; k < m; k++) { const s = u + ((v - u) * k) / m, e = u + ((v - u) * (k + 1)) / m, tone = ['#8f6644', '#7d5839', '#986d49', '#855e3f'][(i * m + k) % 4], cut = window && k > 0 && k < 4; const chord = (t: number, d: number, y: number): V3 => { const A2 = P(u, d, y), B2 = P(v, d, y), q = (t - u) / (v - u); return [A2[0] + (B2[0] - A2[0]) * q, y, A2[2] + (B2[2] - A2[2]) * q]; };
          for (const [y0, y1] of cut ? [[-0.4, 0.95], [1.85, wall]] : [[-0.4, wall]]) { p.wood.tint(tone); p.wood.sheet(chord(e, r, y0), chord(s, r, y0), chord(s, r, y1), chord(e, r, y1), 1.6); p.wood.tint('#b08a62').sheet(chord(s, r - 0.16, y0), chord(e, r - 0.16, y0), chord(e, r - 0.16, y1), chord(s, r - 0.16, y1), 1.6); }
          if (k === 2 && window) { const x = P(u, r - 0.06, 0), y = P(v, r - 0.06, 0), l = (t: number, h: number): V3 => [x[0] + (y[0] - x[0]) * t, h, x[2] + (y[2] - x[2]) * t]; p.glass.quad(l(0.8, 0.95), l(0.2, 0.95), l(0.2, 1.85), l(0.8, 1.85)); p.wood.tint('#e9dfc8'); p.wood.beam(l(0.5, 0)[0], l(0.5, 0)[2], l(0.52, 0)[0], l(0.52, 0)[2], 0.05, 0.95, 1.85); p.snow.tint(SNOW); const z = (t: number, h: number, d: number): V3 => { const q = l(t, h), g = P((u + v) / 2, d, 0); return [q[0] + g[0] - HUT.x - PX, h, q[2] + g[2] - HUT.y - PY]; }; p.snow.quad(z(0.82, 0.93, 0.2), z(0.18, 0.93, 0.2), z(0.18, 1.0, 0.02), z(0.82, 1.0, 0.02)); } } }
      p.wood.tint('#5f412a').pipe(P(a, r + 0.02, -0.4), P(a, r + 0.02, wall + 0.1), 0.09, 0.09, 7);
      // The roof in two layers: shingles seen from inside and at the edge, a thick white cover on top
      p.wood.tint(i % 2 ? '#6b4a31' : '#73513a'); p.wood.tri(P(a, eave, wall - 0.3), P(b, eave, wall - 0.3), P(a, 0.02, tip - 0.1)); p.wood.pipe(P(a, eave, wall - 0.36), P(a, 0.1, tip - 0.2), 0.055, 0.04, 5);
      p.dark.tint('#3f2f25').quad(P(b, eave, wall - 0.32), P(a, eave, wall - 0.32), P(a, eave, wall - 0.16), P(b, eave, wall - 0.16));
      p.snow.tint(SNOW); const s0 = eave + 0.04, y0 = wall - 0.16; p.snow.quad(P(b, s0, y0), P(a, s0, y0), P(a, s0 + 0.05, y0 + 0.2), P(b, s0 + 0.05, y0 + 0.2)); p.snow.quad(P(b, s0 + 0.05, y0 + 0.2), P(a, s0 + 0.05, y0 + 0.2), P(a, 0.5, tip - 0.05), P(b, 0.5, tip - 0.05)); p.snow.tri(P(b, 0.5, tip - 0.05), P(a, 0.5, tip - 0.05), P(a, 0, tip + 0.18));
      if (i % 2) { p.snow.tint('#cfe2f2'); for (let k = 0; k < 3; k++) { const q = a + step * (0.2 + k * 0.27), l = 0.12 + dice(i * 5 + k) * 0.3; p.snow.pipe(P(q, eave, wall - 0.3), P(q, eave, wall - 0.3 - l), 0.022, 0.002, 5); } }
    }
    // The floor of boards, a doorstep, and the sign over the door
    p.wood.tint('#9a7650'); for (let i = 0; i < SIDES; i++) p.wood.tri(P(HUT.door + (i + 0.5) * step, r - 0.1, 0.035), P(HUT.door + (i - 0.5) * step, r - 0.1, 0.035), P(0, 0, 0.035)); 
    { const a = HUT.door, x = (t: number, d: number, y: number): V3 => { const q = P(a, d, y); return [q[0] - Math.sin(a) * t, y, q[2] + Math.cos(a) * t]; }; p.stone.tint('#a8a098').quad(x(0.8, r + 0.9, 0.06), x(-0.8, r + 0.9, 0.06), x(-0.8, r - 0.3, 0.06), x(0.8, r - 0.3, 0.06)); p.wood.tint('#5f412a'); for (const t of [-0.98, 0.98]) p.wood.pipe(x(t, r - 0.03, 0), x(t, r - 0.03, 2.2), 0.09, 0.09, 7); p.wood.pipe(x(-1.05, r - 0.03, 2.2), x(1.05, r - 0.03, 2.2), 0.1, 0.1, 7);
      // The door stands open against the wall
      p.wood.tint('#6e4a2e'); const h0 = x(-0.95, r + 0.08, 0), h1 = P(a - step * 1.02, r + 0.28, 0); p.wood.beam(h0[0], h0[2], h1[0], h1[2], 0.07, 0.06, 2.12); }
    // The stove in the middle, its pipe through the roof
    const [cx, , cz] = P(0, 0, 0), X = HUT.x + PX, Z = HUT.y + PY; void cx; void cz; p.stone.tint('#7d766d').lathe(X, 0, Z, [[0.62, 0], [0.62, 0.14], [0, 0.14]], 14); p.dark.tint('#26272a').lathe(X, 0.14, Z, [[0.4, 0], [0.42, 0.1], [0.42, 0.85], [0.36, 0.95], [0.1, 1.0]], 18); p.dark.pipe([X, 1.0, Z], [X, tip + 1.0, Z], 0.09, 0.09, 10); p.dark.lathe(X, tip + 1.0, Z, [[0.09, 0], [0.2, 0.06], [0, 0.24]], 10); p.snow.tint(SNOW).lathe(X, tip + 1.09, Z, [[0.17, 0], [0.12, 0.1], [0, 0.17]], 10);
    { const a = HUT.door, q = (t: number, y: number): V3 => [X + Math.cos(a) * 0.43 - Math.sin(a) * t, y, Z + Math.sin(a) * 0.43 + Math.cos(a) * t]; fire.quad(q(0.17, 0.38), q(-0.17, 0.38), q(-0.17, 0.68), q(0.17, 0.68)); }
    for (const a of [HUT.door + 0.9, HUT.door + 2.9, HUT.door + 5.0]) { const [x, , z] = P(a, 2.5, 0); p.dark.tint('#2b2420').pipe([x, 2.25, z], [x, 3.6, z], 0.012, 0.012, 4); p.dark.lathe(x, 2.2, z, [[0.15, 0], [0.04, 0.12], [0, 0.13]], 12); bulb.lathe(x, 2.1, z, [[0, 0], [0.05, 0.03], [0.05, 0.08], [0, 0.11]], 10); }
    // Along the wall: skis of old, a wreath
    for (const [i, a] of [HUT.door + 2.55, HUT.door + 4.2].entries()) for (const t of [-0.12, 0.1]) { const [x, , z] = P(a + t * 0.25, r - 0.28, 0), [u, , w] = P(a + t * 0.25 + 0.03, r - 0.24, 0); p.dark.tint(i ? '#a33a2c' : '#2f5f8a').beam(x, z, x + (u - x) * 1.4, z + (w - z) * 1.4, 0.03, 0.1, 1.95); }
  });
  const T = (s: Shape, x: number, y: number, a: number, top: number, w: number, d: number) => put(s, x, y, a, (q) => { q.tint('#a37a50').box(-w, top - 0.05, -d, w, top, d, 1); q.tint('#6b4a30'); for (const u of [-1, 1]) for (const v of [-1, 1]) q.box(u * (w - 0.08) - 0.035, 0, v * (d - 0.08) - 0.035, u * (w - 0.08) + 0.035, top - 0.05, v * (d - 0.08) + 0.035); });
  for (const b of BLOCKS) {
    if (b.k === 'table') { T(p.wood, b.x, b.y, b.a, 0.765, b.w, b.d); put(p.wood, b.x, b.y, b.a, (q) => { for (const [u, v] of [[0, 0.8], [-0.95, 0], [0.95, 0]]) { q.tint('#8b6543').lathe(u, 0.42, v, [[0.17, 0], [0.17, 0.05], [0, 0.05]], 12); q.tint('#5f412a'); for (let k = 0; k < 3; k++) q.pipe([u + Math.cos(k * 2.1) * 0.14, 0, v + Math.sin(k * 2.1) * 0.14], [u + Math.cos(k * 2.1) * 0.08, 0.43, v + Math.sin(k * 2.1) * 0.08], 0.02, 0.02, 5); } }); }
    if (b.k === 'picnic') { T(p.wood, b.x, b.y, b.a, 0.765, b.w, b.d); put(p.wood, b.x, b.y, b.a, (q) => { q.tint('#8b6543'); for (const v of [-0.75, 0.75]) { q.box(-0.95, 0.4, v - 0.15, 0.95, 0.45, v + 0.15); q.box(-0.8, 0, v - 0.05, -0.72, 0.4, v + 0.05); q.box(0.72, 0, v - 0.05, 0.8, 0.4, v + 0.05); } }); put(p.snow, b.x, b.y, b.a, (q) => { q.tint(SNOW).box(-0.95, 0.76, -0.4, 0.1, 0.82, -0.1); }); }
    if (b.k === 'counter') { put(p.wood, b.x, b.y, b.a, (q) => { q.tint('#7a5538').box(-b.w, 0, -b.d, b.w, 1.0, b.d, 1.2); q.tint('#a98056').box(-b.w - 0.06, 1.0, -b.d - 0.06, b.w + 0.06, 1.05, b.d + 0.06); }); }
  }
  // On the counter: a samovar and glasses
  const [sx, sy] = [COUNTER.x, COUNTER.y]; put(p.dark, sx, sy, COUNTER.a, (q) => { q.tint('#c59a4e').lathe(-0.55, 1.05, 0, [[0.1, 0], [0.13, 0.03], [0.07, 0.08], [0.17, 0.2], [0.18, 0.36], [0.1, 0.46], [0.05, 0.5], [0.07, 0.56], [0, 0.6]], 18); q.pipe([-0.55, 1.2, -0.15], [-0.55, 1.18, -0.27], 0.018, 0.014, 6); q.tint('#e8f0f0'); for (let i = 0; i < 6; i++) q.lathe(-0.1 + (i % 3) * 0.12, 1.05, -0.12 + Math.floor(i / 3) * 0.13, [[0.025, 0], [0.034, 0.1]], 8); q.tint('#d4402f').box(0.5, 1.05, -0.12, 0.8, 1.2, 0.1); });
}

/* ---------- lift, slope, and small things ---------- */
/** A picture with words. */
const words = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => new THREE.MeshStandardMaterial({ map: drawn(w, h, draw), roughness: 0.7, side: THREE.DoubleSide });
const text = (c: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, col: string, most = 1e4) => { c.fillStyle = col; c.font = `800 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, most); };
export function sledge() { // 1.1 m long, the front to +z
  const s = new Shape(); for (const x of [-0.19, 0.19]) { s.tint('#b9bec4').box(x - 0.012, 0, -0.5, x + 0.012, 0.012, 0.36); s.tint('#a8703a'); s.box(x - 0.014, 0.012, -0.5, x + 0.014, 0.05, 0.36); let p: V3 = [x, 0.03, 0.36]; for (let i = 1; i <= 5; i++) { const a = (i / 5) * 1.75, q: V3 = [x, 0.03 + (1 - Math.cos(a)) * 0.17, 0.36 + Math.sin(a) * 0.17]; s.pipe(p, q, 0.018, 0.018, 6); p = q; } for (const z of [-0.36, 0, 0.26]) s.pipe([x, 0.04, z], [x * 0.92, 0.215, z], 0.015, 0.015, 6); }
  s.tint('#c98b4c'); for (let i = 0; i < 5; i++) s.box(-0.19 + i * 0.078, 0.215, -0.52, -0.122 + i * 0.078, 0.235, 0.34); s.tint('#8d5c30'); for (const z of [-0.36, 0, 0.26]) s.box(-0.2, 0.195, z - 0.02, 0.2, 0.215, z + 0.02); s.tint('#d23c32').pipe([-0.19, 0.2, 0.5], [0.19, 0.2, 0.5], 0.012, 0.012, 6); return s;
}
function lift(p: Paint) {
  const [[x0, y0], [x1, y1]] = LIFT, l = LIFT_LONG, ex = (x1 - x0) / l, ey = (y1 - y0) / l, a = Math.atan2(ex, ey), green = '#3d6b55';
  PYLONS.forEach(([x, y], i) => put(p.dark, x, y, a, (q) => { const end = i === 0 || i === PYLONS.length - 1; q.tint(green).pipe([1.5, -0.3, 0], [1.5, PYLON, 0], end ? 0.24 : 0.15, end ? 0.2 : 0.12, 10); q.box(-0.95, PYLON - 0.12, -0.08, 1.6, PYLON + 0.02, 0.08); q.tint('#8b9096'); for (const u of [-0.85, 0.85]) for (const z of [-0.25, 0, 0.25]) q.pipe([u - 0.04, PYLON - 0.2, z], [u + 0.04, PYLON - 0.2, z], 0.1, 0.1, 10, true); if (end) q.tint('#c8a53a').pipe([0, PYLON - 0.32, 0], [0, PYLON - 0.22, 0], 0.88, 0.88, 26, true); q.tint(SNOW).box(-0.95, PYLON + 0.02, -0.1, 1.6, PYLON + 0.1, 0.1); }, null));
  // The two ropes hang a little between the pylons
  for (const s of [-0.85, 0.85]) for (let i = 1; i < PYLONS.length; i++) { const [a0, b0] = PYLONS[i - 1], [a1, b1] = PYLONS[i], n = 8, P = (t: number): V3 => [a0 + (a1 - a0) * t + ey * s + PX, PYLON - 0.1 - Math.sin(t * Math.PI) * 0.35, b0 + (b1 - b0) * t - ex * s + PY]; for (let k = 0; k < n; k++) p.dark.tint('#3a3d42').pipe(P(k / n), P((k + 1) / n), 0.016, 0.016, 5); }
  // Where one gets on: a small house for the motor
  put(p.wood, x0 + 4.2, y0 - 3.6, a, (q) => { q.tint('#a9744a').box(-1.1, 0, -0.9, 1.1, 2.2, 0.9, 1.2); }); put(p.snow, x0 + 4.2, y0 - 3.6, a, (q) => { q.tint(SNOW).box(-1.3, 2.2, -1.1, 1.3, 2.42, 1.1); });
}
const GAP = 14;
class Bars {
  readonly mesh: THREE.InstancedMesh; private n = Math.floor((LIFT_LONG * 2) / GAP); private M = new THREE.Matrix4(); private a: number;
  constructor() { const s = new Shape(); s.tint('#8b9096').pipe([0, -0.15, 0], [0, -1.0, 0], 0.05, 0.05, 6); s.tint('#2c2e33').pipe([0, -1.0, 0], [0, -4.4, 0.35], 0.012, 0.012, 4); s.tint('#c33a2e').pipe([-0.42, -4.4, 0.35], [0.42, -4.4, 0.35], 0.03, 0.03, 6, true); this.a = Math.atan2(LIFT[1][0] - LIFT[0][0], LIFT[1][1] - LIFT[0][1]); this.mesh = new THREE.InstancedMesh(s.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), this.n + 16); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.userData.moves = true; }
  update(now: number, held: [number, number][]) { this.mesh.count = this.n + Math.min(16, held.length); held.slice(0, 16).forEach(([x, y], i) => this.mesh.setMatrixAt(this.n + i, this.M.makeRotationY(this.a).setPosition(x, PYLON - 0.1, y))); const c = Math.cos(this.a), q = Math.sin(this.a); for (let i = 0; i < this.n; i++) { const d = ((now / 1000) * LIFT_SPEED + i * GAP) % (LIFT_LONG * 2), back = d > LIFT_LONG, t = (back ? 2 * LIFT_LONG - d : d) / LIFT_LONG, p = onLift(t), side = back ? 0.85 : -0.85; this.M.makeRotationY(this.a + (back ? Math.PI : 0)).setPosition(p.x + c * side, PYLON - 0.1, p.y - q * side); this.mesh.setMatrixAt(i, this.M); } this.mesh.instanceMatrix.needsUpdate = true; }
}
function things(p: Paint, g: THREE.Group, bulbs: Shape) {
  for (const b of BLOCKS) switch (b.k) {
    case 'kiosk': case 'cabin': { const c = b.k === 'cabin', tone = c ? '#a9744a' : b.x > -75 ? '#d9772c' : '#a5683c'; put(p.wood, b.x, b.y, b.a, (q) => { q.tint(tone).box(-b.w, -0.6, -b.d, b.w, b.h - 0.5, b.d, 1.3); q.tint('#5c3c26').box(-b.w * 0.75, 0.95, b.d + 0.01, b.w * 0.75, 1.02, b.d + 0.35); for (const x of [-b.w, b.w]) { q.pipe([x, -0.6, b.d], [x, b.h - 0.4, b.d], 0.08, 0.08, 6); q.pipe([x, -0.6, -b.d], [x, b.h - 0.4, -b.d], 0.08, 0.08, 6); } });
      put(p.glass, b.x, b.y, b.a, (q) => { q.quad([-b.w * 0.75, 1.05, b.d + 0.02], [b.w * 0.75, 1.05, b.d + 0.02], [b.w * 0.75, 1.95, b.d + 0.02], [-b.w * 0.75, 1.95, b.d + 0.02]); });
      put(p.snow, b.x, b.y, b.a, (q) => { q.tint(SNOW); const e = 0.45, w = b.w + e, d = b.d + e, y = b.h - 0.5, r = 0.85; for (const k of [-1, 1]) { const f = (a: V3, bb: V3, cc: V3, dd: V3) => (k > 0 ? q.quad(a, bb, cc, dd) : q.quad(bb, a, dd, cc)); f([-w, y, k * d], [w, y, k * d], [w, y + r, 0], [-w, y + r, 0]); f([-w, y - 0.22, k * d], [w, y - 0.22, k * d], [w, y, k * d], [-w, y, k * d]); } });
      put(p.wood, b.x, b.y, b.a, (q) => { q.tint('#6b4a30'); const y = b.h - 0.72, w = b.w + 0.45; for (const x of [-w, w]) { q.tri([x, y, b.d + 0.45], [x, y, -b.d - 0.45], [x, y + 1.05, 0]); q.tri([x, y, -b.d - 0.45], [x, y, b.d + 0.45], [x, y + 1.05, 0]); } q.box(-w, y - 0.02, -b.d - 0.45, w, y + 0.02, b.d + 0.45); }); break; }
    case 'groomer': put(p.dark, b.x, b.y, b.a, (q) => { q.tint('#202225'); for (const x of [-1.25, 1.25]) { q.box(x - 0.42, 0.08, -2.1, x + 0.42, 0.75, 1.7); for (let i = 0; i < 9; i++) q.box(x - 0.45, 0.05, -2.0 + i * 0.44, x + 0.45, 0.8, -1.94 + i * 0.44); } q.tint('#c22b24').box(-1.2, 0.6, -2.0, 1.2, 1.25, 1.8); q.box(-1.0, 1.25, 0.1, 1.0, 2.45, 1.6); q.tint('#15191d').box(-0.92, 1.5, 0.08, 0.92, 2.3, 1.63); q.box(-1.02, 1.5, 0.3, 1.02, 2.3, 1.45); q.tint('#c22b24').box(-1.05, 2.4, 0, 1.05, 2.55, 1.7); q.tint('#d8a127').box(-1.9, 0.12, 2.2, 1.9, 1.0, 2.35); q.tint('#3c3f44'); for (const x of [-0.6, 0.6]) q.pipe([x, 0.6, 1.7], [x, 0.5, 2.25], 0.08, 0.08, 6); q.box(-1.7, 0.1, -2.9, 1.7, 0.45, -2.3); }); put(p.snow, b.x, b.y, b.a, (q) => { q.tint(SNOW).box(-1.0, 2.55, 0.05, 1.0, 2.68, 1.65); q.box(-1.1, 1.25, -1.9, 1.1, 1.36, -0.1); }); break;
    case 'gun': put(p.dark, b.x, b.y, b.a, (q) => { q.tint('#c22b24'); for (let k = 0; k < 3; k++) q.pipe([0, 1.0, 0], [Math.cos(k * 2.1) * 0.75, 0, Math.sin(k * 2.1) * 0.75], 0.05, 0.05, 6); q.pipe([0, 0.9, 0], [0, 1.45, 0], 0.09, 0.09, 8); q.pipe([0, 1.6, -0.45], [0, 1.85, 0.5], 0.36, 0.42, 18); q.tint('#191a1c').pipe([0, 1.6, -0.45], [0, 1.6, -0.44], 0.35, 0.35, 18, true); q.pipe([0, 1.84, 0.48], [0, 1.845, 0.5], 0.36, 0.36, 18, true); }); break;
    case 'shelter': put(p.wood, b.x, b.y, b.a, (q) => { q.tint('#7a5538').box(-1.9, 0, -0.1, 1.9, 2.1, 0.0, 1.2); for (const x of [-1.85, 1.85]) q.pipe([x, 0, 1.3], [x, 2.35, 1.3], 0.06, 0.06, 6); q.box(-1.5, 0.42, 0.05, 1.5, 0.47, 0.42); q.tint('#5f412a').quad([-2.1, 2.05, 1.6], [2.1, 2.05, 1.6], [2.1, 2.45, -0.4], [-2.1, 2.45, -0.4]); q.quad([2.1, 2.04, 1.6], [-2.1, 2.04, 1.6], [-2.1, 2.44, -0.4], [2.1, 2.44, -0.4]); }); put(p.snow, b.x, b.y, b.a, (q) => { q.tint(SNOW).quad([-2.1, 2.23, 1.6], [2.1, 2.23, 1.6], [2.1, 2.63, -0.4], [-2.1, 2.63, -0.4]); q.quad([-2.1, 2.05, 1.6], [2.1, 2.05, 1.6], [2.1, 2.23, 1.6], [-2.1, 2.23, 1.6]); }); break;
    case 'rack': put(p.wood, b.x, b.y, b.a, (q) => { q.tint('#7a5538'); for (const x of [-1.45, 0, 1.45]) q.pipe([x, -0.2, 0], [x, 0.95, 0], 0.05, 0.05, 6); q.pipe([-1.5, 0.85, 0], [1.5, 0.85, 0], 0.045, 0.045, 6); }); break;
  }
  // Sledges leaning against the rail
  { const m = new THREE.InstancedMesh(sledge().geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 5), M = new THREE.Matrix4(), T = new THREE.Matrix4(); for (let i = 0; i < 5; i++) m.setMatrixAt(i, M.makeRotationY(0.16).setPosition(RACK[0] + PX, 0.02, RACK[1] + PY).multiply(T.makeRotationX(-1.12).setPosition(-1.15 + i * 0.57, 0.48, 0.32))); m.castShadow = m.receiveShadow = true; g.add(m); }
  for (const [x, y] of LAMPS) { put(p.dark, x, y, 0, (q) => { q.tint('#565b62').pipe([0, -0.3, 0], [0, LAMP, 0], 0.1, 0.055, 8); q.pipe([0, LAMP, 0], [0.9, LAMP + 0.12, 0], 0.04, 0.035, 6); q.box(0.7, LAMP + 0.05, -0.13, 1.25, LAMP + 0.16, 0.13); }, null); put(bulbs, x, y, 0, (q) => { q.quad([0.75, LAMP + 0.045, -0.1], [1.2, LAMP + 0.045, -0.1], [1.2, LAMP + 0.045, 0.1], [0.75, LAMP + 0.045, 0.1]); }, null); put(p.snow, x, y, 0, (q) => { q.tint(SNOW).box(0.7, LAMP + 0.16, -0.12, 1.24, LAMP + 0.24, 0.12); }, null); }
  // Fences: posts and three wires, a white cap on every post
  for (const f of FENCES) for (let i = 1; i < f.length; i++) { const [a, b] = [f[i - 1], f[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.6)), at = (k: number): [number, number] => [a[0] + ((b[0] - a[0]) * k) / n + PX, a[1] + ((b[1] - a[1]) * k) / n + PY]; for (let k = 0; k <= n; k++) { const [x, z] = at(k); p.wood.tint('#6d5238').pipe([x, -0.2, z], [x, FENCE, z], 0.055, 0.05, 6); p.snow.tint(SNOW).lathe(x, FENCE, z, [[0.07, 0], [0.06, 0.06], [0, 0.09]], 7); if (k) { const [u, w] = at(k - 1); for (const h of [0.4, 0.75, 1.1]) p.dark.tint('#6a6e73').pipe([u, h, w], [x, h, z], 0.007, 0.007, 3); } } }
  // Little hills to jump over
  for (const j of JUMPS) { const N = 10, M = 8, W2 = j.half, L = 3.2, h = (t: number) => (t < 0.72 ? (t / 0.72) ** 1.5 : Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2)) * j.high, s = p.snow.tint('#e3ebf7'), P = (i: number, k: number): V3 => { const u = (i / N) * 2 - 1, t = k / M, e = Math.max(0, 1 - Math.abs(u) ** 5); return [j.x + u * W2 + PX, 0.02 + h(t) * e - (e < 0.02 ? 0.1 : 0), j.y + L * 0.72 - t * L + PY]; }; for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) s.quad(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)); }
  // Poles along the way down, blue on one side, red on the other
  for (let i = 1; i < COURSE.length; i++) { const [a, b] = [COURSE[i - 1], COURSE[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 17), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const x = a[0] + ((b[0] - a[0]) * k) / n + nx * 11 * s + PX, z = a[1] + ((b[1] - a[1]) * k) / n + ny * 11 * s + PY; p.dark.tint(s > 0 ? '#2b62b8' : '#cf3a2c').pipe([x, -0.2, z], [x + 0.03, 1.7, z], 0.022, 0.018, 6); p.dark.quad([x, 1.35, z], [x + 0.42, 1.4, z + 0.05], [x + 0.42, 1.62, z + 0.05], [x, 1.66, z]); p.dark.quad([x + 0.42, 1.4, z + 0.05], [x, 1.35, z], [x, 1.66, z], [x + 0.42, 1.62, z + 0.05]); } }
  // The two arches
  for (const [q, word, col] of [[START, 'СТАРТ', '#1f5fae'], [FINISH, 'ЦЕЛ', '#c4302a']] as const) {
    const m = words(1024, 96, (c) => { c.fillStyle = col; c.fillRect(0, 0, 1024, 96); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff' : '#111'; c.fillRect(i * 12, 0, 12, 48); c.fillRect(1024 - i * 12 - 12, 48, 12, 48); c.fillStyle = i % 2 ? '#111' : '#fff'; c.fillRect(i * 12, 48, 12, 48); c.fillRect(1024 - i * 12 - 12, 0, 12, 48); } text(c, `${word} · ПОНИКВА`, 512, 52, 62, '#fff', 600); }), s = new Shape(), H0 = 3.1, H1 = 4.0;
    put(s, q.x, q.y, 0, (o) => { o.quad([-q.half, H0, 0.03], [q.half, H0, 0.03], [q.half, H1, 0.03], [-q.half, H1, 0.03]); o.quad([q.half, H0, -0.03], [-q.half, H0, -0.03], [-q.half, H1, -0.03], [q.half, H1, -0.03]); }); g.add(s.mesh(m)); put(p.dark, q.x, q.y, 0, (o) => { o.tint('#d7dade'); for (const x of [-q.half, q.half]) o.pipe([x, -1.6, 0], [x, H1 + 0.1, 0], 0.09, 0.09, 8); }); put(p.snow, q.x, q.y, 0, (o) => { o.tint(SNOW).box(-q.half, H1, -0.07, q.half, H1 + 0.08, 0.07); });
  }
  // The boards that show the way, and the name beside the car park
  SPOTS.forEach(({ board: [x, y], name }, i) => { const others = SPOTS.filter((s) => s.name !== name), m = words(512, 384, (c) => { c.fillStyle = '#5a3d28'; c.fillRect(0, 0, 512, 384); c.strokeStyle = '#e8d7b4'; c.lineWidth = 6; c.strokeRect(14, 14, 484, 356); text(c, 'ПОНИКВА', 256, 62, 52, '#ffe9b8'); others.forEach((o, k) => { c.fillStyle = ['#d8a127', '#3c7d56', '#2b62b8'][k]; c.beginPath(); c.moveTo(40, 112 + k * 84); c.lineTo(430, 112 + k * 84); c.lineTo(472, 144 + k * 84); c.lineTo(430, 176 + k * 84); c.lineTo(40, 176 + k * 84); c.fill(); text(c, o.name, 236, 146 + k * 84, 34, '#fff', 370); }); }), a = [0.4, 0.9, Math.PI - 0.2, 0.9][i], s = new Shape();
    put(s, x, y, a, (q) => { q.quad([-0.8, 0.95, 0.05], [0.8, 0.95, 0.05], [0.8, 2.15, 0.05], [-0.8, 2.15, 0.05]); q.quad([0.8, 0.95, -0.05], [-0.8, 0.95, -0.05], [-0.8, 2.15, -0.05], [0.8, 2.15, -0.05]); }); g.add(s.mesh(m)); put(p.wood, x, y, a, (q) => { q.tint('#5f412a'); for (const u of [-0.86, 0.86]) q.pipe([u, -0.2, 0], [u, 2.3, 0], 0.06, 0.06, 7); q.box(-0.8, 0.95, -0.045, 0.8, 2.15, 0.045); }); put(p.snow, x, y, a, (q) => { q.tint(SNOW).box(-0.95, 2.15, -0.1, 0.95, 2.26, 0.1); }); });
  { const m = words(1024, 256, (c) => { c.fillStyle = '#1d5a3a'; c.fillRect(0, 0, 1024, 256); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(16, 16, 992, 224); text(c, 'ПОНИКВА', 512, 100, 118, '#fff'); text(c, 'Осоговски Планини · 1570 м', 512, 194, 48, '#e6f2e2'); }), s = new Shape(); put(s, -80, 116.5, 0.35, (q) => { q.quad([-1.9, 1.3, 0.04], [1.9, 1.3, 0.04], [1.9, 2.25, 0.04], [-1.9, 2.25, 0.04]); q.quad([1.9, 1.3, -0.04], [-1.9, 1.3, -0.04], [-1.9, 2.25, -0.04], [1.9, 2.25, -0.04]); }); g.add(s.mesh(m)); put(p.dark, -80, 116.5, 0.35, (q) => { q.tint('#8d9298'); for (const u of [-1.5, 1.5]) q.pipe([u, -0.2, 0], [u, 2.3, 0], 0.045, 0.045, 7); }); put(p.snow, -80, 116.5, 0.35, (q) => { q.tint(SNOW).box(-1.9, 2.25, -0.06, 1.9, 2.33, 0.06); }); }
  for (const f of [{ b: [-66, 158, -0.42, 2.3, 3], t: 'САНКИ' }, { b: [-70, 195, 0.35, 1.3, 2.6], t: 'ТОПОЛ ЧАЈ' }] as const) { const [x, y, a, d, h] = f.b, m = words(512, 96, (c) => { c.fillStyle = '#fff4d8'; c.fillRect(0, 0, 512, 96); text(c, f.t, 256, 52, 66, '#8a2f1e', 480); }), s = new Shape(); put(s, x, y, a, (q) => { const w = d > 2 ? 1.6 : 1.1; q.quad([-w, h - 1.05, d + 0.06], [w, h - 1.05, d + 0.06], [w, h - 0.62, d + 0.06], [-w, h - 0.62, d + 0.06]); }); g.add(s.mesh(m)); }
}
/** Heaps the plough left at the edge of the car park and beside the big road. */
function banks(p: Paint) {
  const s = p.snow.tint('#dfe7f2'), heap = (x: number, y: number, r: number, h: number, k: number) => { const n = 9, P = (i: number, t: number): V3 => { const a = (i / n) * TAU, q = 1 + 0.25 * Math.sin(a * 3 + k); return [x + Math.cos(a) * r * t * q + PX, h * (1 - t * t) - 0.04, y + Math.sin(a) * r * t * q + PY]; }; for (let i = 0; i < n; i++) { s.tri(P(i, 0), P(i + 1, 0.55), P(i, 0.55)); s.quad(P(i, 0.55), P(i + 1, 0.55), P(i + 1, 1), P(i, 1)); } };
  LOT.forEach(([x, y], i) => { const [u, v] = LOT[(i + 1) % LOT.length], l = Math.hypot(u - x, v - y), n = Math.floor(l / 1.7); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, X = x + (u - x) * t, Y = y + (v - y) * t; if (groundAt(X + PX + 1.6 * Math.sign(X + 75), Y + PY + 1.6 * Math.sign(Y - 106)) === 1 || Math.hypot(X + 72, Y - 122) < 6 || Math.hypot(X + 84, Y - 119) < 9) continue; heap(X, Y, 1.2 + dice(i * 31 + k) * 0.6, 0.35 + dice(i * 17 + k) * 0.5, k); } });
}

/* ---------- moving ---------- */
class Flakes {
  readonly mesh: THREE.Points; private u = { land: LAND, eye: { value: new THREE.Vector3() }, time: { value: 0 }, much: { value: 0 }, light: { value: 1 }, big: { value: 600 } };
  constructor(n: number) {
    const at = new Float32Array(n * 3).map(() => Math.random()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `${LANDED}uniform vec3 eye; uniform float time, much, big; varying float a;
      void main(){ vec3 box = vec3(26., 13., 26.), p = position * box; float k = fract(position.x * 91.7); p.y -= time * (.9 + .7 * k); p.x += time * .5 + sin(time * (.7 + k) + position.z * 40.) * .35; p.z += cos(time * (.6 + k) + position.x * 50.) * .35; p = mod(p - eye, box) - box * .5; float far = length(p.xz); p += eye; vec2 h = p.xz - vec2(${(HUT.x + PX).toFixed(1)}, ${(HUT.y + PY).toFixed(1)});
        a = .9 * smoothstep(13., 8., far) * smoothstep(.3, 1.2, far) * step(fract(position.z * 57.3), much) * step(${(HUT.r + 0.8).toFixed(1)}, length(h)); vec4 v = viewMatrix * vec4(p, 1.); gl_PointSize = clamp(big * (.016 + .022 * k) / -v.z, 1., 26.); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'uniform float light; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.93, .96, 1.) * light, a * smoothstep(1., .35, d)); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.userData.moves = true;
  }
  update(eye: THREE.Vector3, time: number, much: number, light: number, big: number) { this.mesh.visible = much > 0.02; const u = this.u; u.eye.value.copy(eye); u.time.value = time % 2000; u.much.value = much; u.light.value = light; u.big.value = big; }
}
/** Steps and the lines of sledges in the snow: they stay until new ones take their place. */
class Tracks {
  readonly mesh: THREE.InstancedMesh; private k = 0; private last = new Map<string, { x: number; y: number; side: number }>(); private M = new THREE.Matrix4(); private S = new THREE.Vector3(); private Q = new THREE.Quaternion(); private Y = new THREE.Vector3(0, 1, 0); private P = new THREE.Vector3();
  constructor(private n: number) { const m = new THREE.MeshBasicMaterial({ color: '#7f93b4', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: drawn(32, 64, (c) => { c.clearRect(0, 0, 32, 64); const g = c.createRadialGradient(16, 32, 2, 16, 32, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.setTransform(1, 0, 0, 2, 0, -32); c.fillRect(0, 0, 32, 64); }) }); this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, n); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = -4; this.mesh.userData.moves = true; }
  private stamp(x: number, y: number, a: number, w: number, l: number) { this.mesh.setMatrixAt(this.k, this.M.compose(this.P.set(x, 0.012, y), this.Q.setFromAxisAngle(this.Y, a), this.S.set(w, 1, l))); this.k = (this.k + 1) % this.n; this.mesh.count = Math.max(this.mesh.count, this.k); this.mesh.instanceMatrix.needsUpdate = true; }
  step(id: string, x: number, y: number, slides: boolean) {
    const l = this.last.get(id); if (!l) { this.last.set(id, { x, y, side: 1 }); return; } const d = Math.hypot(x - l.x, y - l.y), most = slides ? 0.9 : 0.62; if (d < most) return; if (d > 4) { l.x = x; l.y = y; return; }
    const a = Math.atan2(x - l.x, y - l.y), g = groundAt(x, y); if (g !== 1 && g !== 3) { if (slides) for (const s of [-0.19, 0.19]) this.stamp((x + l.x) / 2 + Math.cos(a) * s, (y + l.y) / 2 - Math.sin(a) * s, a, 0.06, d * 1.12); else { this.stamp(x + Math.cos(a) * 0.1 * l.side, y - Math.sin(a) * 0.1 * l.side, a, 0.15, 0.34); l.side = -l.side; } } l.x = x; l.y = y;
  }
}

export interface Slider { id: string; x: number; y: number; /** which way the front points */ a: number; h: number; /** somebody sits on it */ rides: boolean; /** pulled up by the lift: where the bar hangs */ bar?: [number, number] }
export interface Mountain { group: THREE.Group; /** what stands still, for the camera */ still: THREE.Object3D; lamps: THREE.Vector3[]; warm: THREE.Vector3[]; look: (x: number, z: number, fx: number, fz: number, wide: number) => void; update: (o: { eye: THREE.Vector3; time: number; now: number; night: number; big: number; snow: number; actors: Actor[]; sleds: Slider[] }) => void }
export async function makeMountain(quick: boolean, lit: Lit[], breath: () => Promise<unknown>): Promise<Mountain> {
  const group = new THREE.Group(), still = new THREE.Group(), p: Paint = { wall: new Shape(), stone: new Shape(), wood: new Shape(), snow: new Shape(), glass: new Shape(), dark: new Shape() }, bulb = new Shape(), lampShape = new Shape(), fire = new Shape();
  group.add(ground(quick)); await breath(); group.add(mountains()); await breath(); const look = woods(group, quick); await breath();
  HOUSES.forEach((h, i) => house(p, h, i)); await breath(); hut(p, bulb, fire); lift(p); things(p, still, lampShape); banks(p); await breath();
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o }), glass = new THREE.MeshStandardMaterial({ color: '#27343f', roughness: 0.12, emissive: '#ffc070', emissiveIntensity: 0 }), glow = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf8a', emissiveIntensity: 0.6 }), lamp = new THREE.MeshStandardMaterial({ color: '#f4f4f0', emissive: '#ffd9a0', emissiveIntensity: 0 }), coal = new THREE.MeshStandardMaterial({ color: '#30120a', emissive: '#ff6a1e', emissiveIntensity: 2.2 });
  lit.push({ material: glass, day: 0, night: 1.1 }, { material: glow, day: 1.2, night: 2.6 }, { material: lamp, day: 0, night: 4 });
  const plaster = surface('painted_plaster_wall'), planks = surface('wood_planks'), stone = surface('stone_wall_04');
  still.add(p.wall.mesh(std({ map: plaster.map, normalMap: plaster.normalMap })), p.stone.mesh(std({ map: stone.map, normalMap: stone.normalMap })), p.wood.mesh(std({ map: planks.map, normalMap: planks.normalMap, side: THREE.DoubleSide, color: '#ffffff' })), p.snow.mesh(std({ roughness: 0.92 })), p.dark.mesh(std({ roughness: 0.6, metalness: 0.15 })), p.glass.mesh(glass, false, true), bulb.mesh(glow, false, false), lampShape.mesh(lamp, false, false), fire.mesh(coal, false, false));
  const bars = new Bars(), flakes = new Flakes(quick ? 900 : 2600), tracks = new Tracks(quick ? 500 : 1400), sled = new THREE.InstancedMesh(sledge().geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), 40); sled.count = 0; sled.frustumCulled = false; sled.castShadow = sled.receiveShadow = true; sled.userData.moves = true;
  // Smoke from the chimney of the hut
  const smoke = new THREE.Group(), puff = new THREE.SpriteMaterial({ map: drawn(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(235,238,244,.8)'); g.addColorStop(1, 'rgba(235,238,244,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false }), puffs = Array.from({ length: 12 }, () => { const s = new THREE.Sprite(puff.clone()); smoke.add(s); return s; }); smoke.userData.moves = true;
  group.add(still, bars.mesh, flakes.mesh, tracks.mesh, sled, smoke); group.traverse((o) => { o.updateMatrix(); }); group.updateMatrixWorld(true);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4();
  return { group, still, look, lamps: LAMPS.map(([x, y]) => new THREE.Vector3(x + 0.95 + PX, LAMP - 0.4, y + PY)), warm: [HUT.door + 0.9, HUT.door + 2.9, HUT.door + 5.0].map((a) => new THREE.Vector3(HUT.x + Math.cos(a) * 2.5 + PX, 2.0, HUT.y + Math.sin(a) * 2.5 + PY)),
    update: ({ eye, time, now, night, big, snow, actors, sleds }) => {
      bars.update(now, sleds.flatMap((s) => (s.bar ? [s.bar] : []))); flakes.update(eye, time / 1000, snow, 1 - 0.7 * night, big); coal.emissiveIntensity = 2 + 0.5 * Math.sin(time / 90) + 0.4 * Math.sin(time / 37);
      const riding = new Set(sleds.filter((s) => s.rides).map((s) => s.id)); for (const a of actors) if (!riding.has(a.id) && !a.seat && !a.asleep && !a.air && a.raise === undefined) tracks.step(a.id, a.x, a.y, false);
      sled.count = Math.min(40, sleds.length); sleds.slice(0, 40).forEach((s, i) => { if (!s.h) tracks.step(`s${s.id}`, s.x, s.y, true); M.makeRotationY(s.a).setPosition(s.x, s.h + 0.01, s.y); if (s.h) M.multiply(T.makeRotationX(-0.12)); sled.setMatrixAt(i, M); }); sled.instanceMatrix.needsUpdate = true;
      puffs.forEach((s, i) => { const t = (time / 5200 + i / 12) % 1; s.position.set(HUT.x + PX + t * 2.6 + Math.sin(i * 3 + time / 1900) * 0.25 * t, 6.3 + heightAt(HUT.x + PX, HUT.y + PY) + t * 5, HUT.y + PY + t * 0.8); s.scale.setScalar(0.4 + t * 2.4); s.material.opacity = 0.4 * (1 - t) * Math.min(1, t * 8) * (1 - 0.6 * night); s.updateMatrix(); });
    } };
}
void EDGE; void within;
