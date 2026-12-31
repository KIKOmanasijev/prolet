/**
 * The lie of the land. Everything in the town is built as if the ground were flat; the graphics card then lifts every
 * point by the height of the ground below it, so roads, trees, cars and people follow the hills by themselves.
 * Only houses have to stay level: levelled() takes the slope out of them beforehand.
 */
import * as THREE from 'three';
import { CELL, FROM, ground, heightAt, ROWS, SIDE } from '../../shared/heights.js';
import { EDGE, TABLE as UP, table as hill } from '../../shared/ponikva.js';
import { DUG, pitInto } from '../../shared/pit.js';
import { H as FULL_H, OX, OY, TOWN, W as FULL_W } from '../../shared/world.js';
import { texture } from './assets.js';
import { FAR, HILLS } from './hills-data.js';
import { NOISE } from './ground.js';
import { riverMask } from './rivermask.js';
import { Shape } from './shape.js';

const { w: W, h: H, y: N } = TOWN, EAST = FULL_W + 180, SOUTH = FULL_H + 60;
/** The long meadow to the north, under the streets to the market: from where to where. */
const UP_X = OX - 520, UP_E = OX + 330;
/** The town, and below it in the same picture Пониква; see shared/ponikva.ts. */
const ALL = ROWS + 1 + UP.rows, both = new Uint16Array(SIDE * ALL); ground.forEach((v, i) => { both[i] = THREE.DataUtils.toHalfFloat(v); }); hill.forEach((v, i) => { both[(ROWS + 1 + Math.floor(i / UP.side)) * SIDE + (i % UP.side)] = THREE.DataUtils.toHalfFloat(v); });
const table = new THREE.DataTexture(both, SIDE, ALL, THREE.RedFormat, THREE.HalfFloatType);
table.minFilter = table.magFilter = THREE.LinearFilter; table.unpackAlignment = 2; table.needsUpdate = true;
table.clone = () => table; // every material asks for its own copy; one is enough
export const LAND = { value: table };
/** For the few shaders that are written by hand; they need the uniform `land: LAND`. */
export const LANDED = `uniform sampler2D land; ${DUG}float landHeight(vec2 p){ vec2 q = p.x > ${EDGE}. ? clamp((p - vec2(${UP.x}., ${UP.y}.)) / ${UP.cell}., vec2(0.), vec2(${UP.side - 1}., ${UP.rows - 1}.)) + vec2(0., ${ROWS + 1}.) : clamp((p - vec2(${FROM.x}., ${FROM.y}.)) / ${CELL}., vec2(0.), vec2(${SIDE - 1}., ${ROWS - 1}.)); return dug(p, texture2D(land, (q + .5) / vec2(${SIDE}., ${ALL}.)).r); }\n`;

const chunk = THREE.ShaderChunk as Record<string, string>, swap = (name: string, a: string, b: string) => { if (!chunk[name].includes(a)) throw new Error(`three.js changed ${name}`); chunk[name] = chunk[name].replace(a, b); };
chunk.logdepthbuf_pars_vertex = '#define ON_LAND\n' + LANDED + chunk.logdepthbuf_pars_vertex; // in the vertex shader of everything that stands on the ground, before main; skies have none
swap('project_vertex', 'mvPosition = modelViewMatrix * mvPosition;', '\n#ifdef ON_LAND\nmvPosition = modelMatrix * mvPosition; mvPosition.y += landHeight(mvPosition.xz); mvPosition = viewMatrix * mvPosition;\n#else\nmvPosition = modelViewMatrix * mvPosition;\n#endif\n');
swap('worldpos_vertex', 'worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n#ifdef ON_LAND\nworldPosition.y += landHeight(worldPosition.xz);\n#endif\n');
for (const s of Object.values(THREE.ShaderLib)) if (s.vertexShader.includes('#include <logdepthbuf_pars_vertex>')) (s.uniforms as Record<string, unknown>).land = LAND;
// Haze over the valley: far hills turn blue but never go away
swap('fog_fragment', 'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );', 'float fogFactor = .8 * ( 1. - exp( - fogDensity * vFogDepth ) );');

// What is out of sight is found out with the height, too
let hilly = true;
/** For pictures of something that does not stand in the town, like the sky for the light: three.js's own helpers stand at 0, 0, and the hill at that corner of the map must not lift them out of sight. */
export function flat<R>(make: () => R): R { hilly = false; try { return make(); } finally { hilly = true; } }
{ const F = THREE.Frustum.prototype, old = F.intersectsSphere, s = new THREE.Sphere(); F.intersectsSphere = function (q) { if (!hilly || q.radius > 1e4) return old.call(this, q); s.center.copy(q.center); s.center.y += heightAt(q.center.x, q.center.z); s.radius = q.radius + Math.min(30, q.radius * 0.2); return old.call(this, s); }; }

/** Everything `make` adds to these shapes keeps its form and stands with its floor at this height, whatever the slope. */
export function levelled(shapes: Shape[], floor: number, make: () => void) {
  const from = shapes.map((s) => s.pos.length); make();
  shapes.forEach((s, k) => { for (let i = from[k]; i < s.pos.length; i += 3) s.pos[i + 1] += floor - heightAt(s.pos[i], s.pos[i + 2]); });
}
/** Where a house has its floor: a little above its lowest corner, so uphill it stands in the ground like the real ones. */
export function floorOf(outline: [number, number][]) { const h = outline.map(([x, z]) => heightAt(x, z)), a = Math.min(...h); return a + (Math.max(...h) - a) * 0.35; }
/** Cuts long pieces, so that they can bend with the ground. */
export function bend(s: Shape, most = 5) {
  const { pos, nor, uv, col } = s, out: number[] = [], mids = new Map<number, number>(), far = most * most, long = (a: number, b: number) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
  const mid = (a: number, b: number) => {
    const key = Math.min(a, b) * 4194304 + Math.max(a, b); let m = mids.get(key); if (m !== undefined) return m;
    m = pos.length / 3; for (const [list, n] of [[pos, 3], [nor, 3], [uv, 2], [col, 3]] as const) for (let i = 0; i < n; i++) list.push((list[a * n + i] + list[b * n + i]) / 2);
    mids.set(key, m); return m;
  };
  const stack: number[] = []; for (let i = s.index.length - 1; i >= 0; i--) stack.push(s.index[i]);
  while (stack.length) {
    const a = stack.pop()!, b = stack.pop()!, c = stack.pop()!, ab = long(a, b), bc = long(b, c), ca = long(c, a), l = Math.max(ab, bc, ca);
    if (l <= far) { out.push(a, b, c); continue; }
    if (l === ab) { const m = mid(a, b); stack.push(c, b, m, c, m, a); } else if (l === bc) { const m = mid(b, c); stack.push(a, c, m, a, m, b); } else { const m = mid(c, a); stack.push(b, a, m, b, m, c); }
  }
  s.index = out; return s;
}

/** Everything beyond the map: the meadows between the last houses, then the real hills of Kočani and Plačkovica behind the plain. */
export function makeLand() {
  const g = new THREE.Group(), cx = FAR.x + OX, cz = FAR.y + OY, C = 8, R = 584, near = new Shape(), at = new Map<number, number>(), n = Math.ceil(R / C);
  // Its squares are too large for the step at Autowelt, so there it goes along the bottom
  const low = (x: number, z: number) => { const [s, o] = pitInto(x, z); if (s < -65 || s > 157 || o < -10 || o > 110) return 0; const h = heightAt(x, z); let l = h; for (let i = -C; i <= C; i += 2) for (let j = -C; j <= C; j += 2) l = Math.min(l, heightAt(x + i, z + j)); return l - h; };
  const spot = (i: number, j: number) => { const key = (j + n) * 2000 + i + n; let k = at.get(key); if (k === undefined) { k = near.pos.length / 3; const x = cx + i * C, z = cz + j * C; near.pos.push(x, -0.35 + low(x, z), z); near.nor.push(0, 1, 0); near.uv.push(x / 4.8, z / 4.8); near.col.push(1, 1, 1); at.set(key, k); } return k; };
  // A round meadow around the centre, and a long one along ул. Тодосија Паунов to the east
  const wide = (x: number, z: number) => (x > W - 60 && x < EAST && z > OY - 330 && z < SOUTH) || (x > UP_X && x < UP_E && z > -80 && z < N + 90);
  for (let j = -n; j < Math.ceil((SOUTH - cz) / C); j++) for (let i = -n; i < Math.ceil((EAST - cx) / C); i++) {
    const x = cx + (i + 0.5) * C, z = cz + (j + 0.5) * C; if ((Math.hypot(x - cx, z - cz) > R && !wide(x, z)) || (x > C && z > N + C && x < W - C && z < N + H - C)) continue;
    const a = spot(i, j), b = spot(i + 1, j), c = spot(i + 1, j + 1), d = spot(i, j + 1); near.index.push(a, d, b, b, d, c);
  }
  const meadow = new THREE.MeshStandardMaterial({ map: texture('t/leafy_grass.webp'), color: new THREE.Color(0.6, 0.85, 0.42), roughness: 1 });
  const LOW = [OX - 272, N + H - 4, 200, 290], wet = riverMask(LOW[0], LOW[1], LOW[2], LOW[3]), HIGH = [OX - 250, 0, 180, N + 4], wetUp = riverMask(HIGH[0], HIGH[1], HIGH[2], HIGH[3]);
  meadow.onBeforeCompile = (s) => { // not under the map, where it would fill the river, nor in the river further south
    s.uniforms.wet = { value: wet }; s.uniforms.wetUp = { value: wetUp };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vAt; uniform sampler2D wet, wetUp; ${NOISE}`).replace('#include <map_fragment>', `{ vec2 q = (vAt - vec2(${LOW[0]}., ${LOW[1]}.)) / vec2(${LOW[2]}., ${LOW[3]}.); if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1. && texture2D(wet, q).r > .5) discard; q = (vAt - vec2(${HIGH[0]}., ${HIGH[1]}.)) / vec2(${HIGH[2]}., ${HIGH[3]}.); if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1. && texture2D(wetUp, q).r > .5) discard; }\nif (vAt.x > 0. && vAt.y > ${N}. && vAt.x < ${W}. && vAt.y < ${N + H}.) discard;\n#include <map_fragment>\n{ float dry = smoothstep(.35, .75, vnoise(vAt * .021) * .6 + vnoise(vAt * .09) * .4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.5, .4, .1))) * vec3(1.7, 1.35, .75), dry * .75); }`);
  };
  { // in pieces, so that only those in sight are drawn
    const all = near.geometry(), by = new Map<number, number[]>(); for (let k = 0; k < near.index.length; k += 3) { const x = near.pos[near.index[k] * 3], q = Math.floor(x / 320); (by.get(q) ?? by.set(q, []).get(q)!).push(near.index[k], near.index[k + 1], near.index[k + 2]); }
    for (const list of by.values()) { const q = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(all.attributes)) q.setAttribute(name, a); q.setIndex(list); const box = new THREE.Box3(), v = new THREE.Vector3(), p = all.attributes.position as THREE.BufferAttribute; for (const i of list) box.expandByPoint(v.fromBufferAttribute(p, i)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(q, meadow); o.receiveShadow = true; g.add(o); }
  }

  const raw = Uint8Array.from(atob(HILLS), (c) => c.charCodeAt(0)), dm = new Int16Array(raw.buffer), { rings, spokes, from, to } = FAR, pos: number[] = [], ix: number[] = [];
  for (let j = 0; j < rings; j++) for (let i = 0; i <= spokes; i++) {
    const r = from * (to / from) ** (j / (rings - 1)), a = ((i % spokes) / spokes) * Math.PI * 2, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
    pos.push(x, dm[j * spokes + (i % spokes)] / 10 - (j ? 0.6 : 4) - heightAt(x, z), z); // the shader adds the height at the edge of the table
    if (j && i) { const q = j * (spokes + 1) + i, p = q - spokes - 1; ix.push(p - 1, q - 1, p, p, q - 1, q); }
  }
  const hill = new THREE.BufferGeometry(); hill.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hill.setIndex(ix);
  // Lit by their true shape
  { const p = hill.attributes.position as THREE.BufferAttribute, flat = p.array.slice(); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + heightAt(p.getX(i), p.getZ(i))); hill.computeVertexNormals(); (p.array as Float32Array).set(flat); }
  const slope = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
  slope.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvW = position - vec3(${cx}., 0., ${cz}.); vUp = normal.y;`);
    // Dry grass with groves of pine on the slopes, oak woods higher up, small fields in the plain
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying float vUp; ${NOISE}`).replace('#include <map_fragment>', `{
      { vec2 at = vW.xz + vec2(${cx}., ${cz}.); if (at.x > ${W - 30}. && at.x < ${EAST - 24}. && at.y > ${OY - 306}. && at.y < ${SOUTH - 24}.) discard; if (at.x > ${UP_X + 24}. && at.x < ${UP_E - 24}. && at.y > -56. && at.y < ${N + 66}.) discard; } // the long meadow is there
      float big = vnoise(vW.xz * .0021 + 9.), mid = vnoise(vW.xz * .009), small = vnoise(vW.xz * .045), up = smoothstep(18., 70., vW.y);
      vec3 dry = mix(vec3(.30, .245, .115), vec3(.20, .185, .08), mid), wood = mix(vec3(.028, .05, .02), vec3(.06, .075, .03), small);
      vec2 f = vW.xz * mat2(.94, .34, -.34, .94) / vec2(95., 48.); float k = h21(floor(f)); vec3 field = k < .34 ? vec3(.12, .17, .05) : k < .6 ? vec3(.27, .22, .10) : k < .8 ? vec3(.17, .13, .075) : vec3(.09, .13, .045); field = mix(vec3(.10, .12, .05), field, smoothstep(0., .05, min(min(fract(f.x), 1. - fract(f.x)), min(fract(f.y), 1. - fract(f.y)))));
      float trees = smoothstep(.50, .62, big * .55 + mid * .3 + small * .2 + smoothstep(150., 600., vW.y) * .2 + (1. - vUp) * .5);
      diffuseColor.rgb = mix(field * (.85 + .3 * small), mix(dry, wood, trees), up); }`);
  };
  g.add(new THREE.Mesh(hill, slope)); return g;
}
