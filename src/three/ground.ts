/** The ground, the deep river channel with its walls, and the hills around the town. */
import * as THREE from 'three';
import { across, H, layGround, OX, OY, RIVER, ROADS, T, W } from '../../shared/world.js';
import { STREETS } from '../../shared/town.js';
import { makeAround } from './around.js';
import { makeRoads, slate } from './roads.js';
import { layers, surface, texture, drawn } from './assets.js';
import { Shape, type V3 } from './shape.js';

export const DEPTH = 3.6;
/** Dark slate between the light slabs; only the 3D ground knows it. */
const SLATE = 17;
/** Surfaces the ground is mixed from. */
const NAMES = ['leafy_grass', 'sandy_gravel', 'pavement_03', 'concrete_tiles_02', 'asphalt_02', 'large_floor_tiles_02', 'wood_floor'];
/** For every kind of tile: surface, metres per repeat, tint, roughness. */
const LOOK: Record<number, [number, number, V3, number]> = {
  [T.Grass]: [0, 2.6, [0.62, 0.92, 0.40], 1], [T.Gravel]: [1, 2, [0.92, 0.84, 0.72], 1], [T.Paver]: [2, 2.2, [1.45, 1.36, 1.28], 0.9], [T.Concrete]: [3, 2.4, [2.5, 2.4, 2.25], 0.9],
  [T.Road]: [4, 3.4, [1.35, 1.32, 1.3], 0.92], [T.Basin]: [5, 2.6, [1.25, 0.5, 0.3], 0.34], [SLATE]: [5, 2.1, [0.52, 0.53, 0.58], 0.7], [T.Sand]: [1, 2, [1.12, 0.96, 0.72], 1], [T.Plaza]: [5, 2.6, [2.4, 1.98, 1.62], 0.85], [T.Floor]: [6, 2, [0.72, 0.62, 0.55], 0.55],
  [T.Court]: [1, 1, [0.62, 0.20, 0.13], 1], [T.Pitch]: [1, 1, [0.16, 0.36, 0.20], 1],
};
const other = LOOK[T.Concrete];

/** Never exactly a value of the field, or a line would break there. */
const EDGE = 0.5037;
export function outline(field: Float32Array, w: number, h: number) {
  // Marching squares, with the lines joined into long ones
  const next = new Map<string, [number, number][]>(), key = (p: number[]) => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`;
  const cut = (a: number, b: number) => (EDGE - a) / (b - a);
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const a = field[y * w + x], b = field[y * w + x + 1], c = field[(y + 1) * w + x + 1], d = field[(y + 1) * w + x], m = (a > EDGE ? 1 : 0) | (b > EDGE ? 2 : 0) | (c > EDGE ? 4 : 0) | (d > EDGE ? 8 : 0);
    if (!m || m === 15) continue;
    const n: [number, number] = [x + cut(a, b), y], e: [number, number] = [x + 1, y + cut(b, c)], s: [number, number] = [x + cut(d, c), y + 1], q: [number, number] = [x, y + cut(a, d)];
    // the river on the right hand side when walking along
    const way: Record<number, [number, number][]> = { 1: [q, n], 2: [n, e], 3: [q, e], 4: [e, s], 5: [q, n, e, s], 6: [n, s], 7: [q, s], 8: [s, q], 9: [s, n], 10: [n, e, s, q], 11: [s, e], 12: [e, q], 13: [e, n], 14: [n, q] };
    const l = way[m];
    for (let i = 0; i < l.length; i += 2) { const k = key(l[i]); next.set(k, [l[i], l[i + 1]]); }
  }
  const lines: [number, number][][] = [], heads = new Set([...next.values()].map((v) => key(v[1])));
  const follow = (k: string) => { const p: [number, number][] = []; let v = next.get(k); while (v) { if (!p.length) p.push(v[0]); p.push(v[1]); next.delete(k); k = key(v[1]); v = next.get(k); } return p; };
  for (const k of [...next.keys()]) if (!heads.has(k) && next.has(k)) lines.push(follow(k));
  while (next.size) lines.push(follow(next.keys().next().value!));
  return lines;
}
/** Fewer points on a line, never more than `off` away from it. */
export function simple(p: [number, number][], off: number): [number, number][] {
  if (p.length < 3) return p;
  const a = p[0], b = p.at(-1)!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 0.01 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l; if (d > far) { far = d; at = i; } }
  return far <= off ? [a, b] : [...simple(p.slice(0, at + 1), off).slice(0, -1), ...simple(p.slice(at), off)];
}

export const NOISE = /* glsl */`
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }`;

export async function makeGround(quick: boolean) {
  const S = quick ? 4 : 8, F = S / 2, group = new THREE.Group(), { tiles } = layGround(S), w = W * S, h = H * S;
  const [diff, nor, wall, grass, stone] = await Promise.all([layers(NAMES, true), layers(NAMES.map((n) => `${n}-n`), false), surface('concrete_wall_008'), surface('leafy_grass'), surface('stone_wall_04')]);
  // Where the river is, slightly blurred so its edge is a smooth line
  const fw = W * 2, fh = H * 2, raw = new Float32Array(fw * fh), field = new Float32Array(fw * fh);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = tiles[y * w + x]; if (t === T.Bank || t === T.Water) raw[Math.floor(y / F) * fw + Math.floor(x / F)] += 1 / (F * F); }
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    let s = 0, n = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = Math.max(0, Math.min(fw - 1, x + i)), b = Math.max(0, Math.min(fh - 1, y + j)); s += raw[b * fw + a]; n++; }
    field[y * fw + x] = s / n;
  }
  const id = new Uint8Array(w * h);
  for (let i = 0; i < id.length; i++) id[i] = tiles[i] === T.Bank || tiles[i] === T.Water ? T.Paver : tiles[i];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (id[y * w + x] === T.Plaza && slate((x + 0.5) / S - OX, (y + 0.5) / S - OY)) id[y * w + x] = SLATE;
  const tileMap = new THREE.DataTexture(id, w, h, THREE.RedFormat); tileMap.needsUpdate = true;
  const hole = new THREE.DataTexture(Uint8Array.from(field, (v) => Math.round(v * 255)), fw, fh, THREE.RedFormat); hole.minFilter = hole.magFilter = THREE.LinearFilter; hole.needsUpdate = true;
  tileMap.unpackAlignment = hole.unpackAlignment = 1;
  const kinds = Array.from({ length: 18 }, (_, t) => LOOK[t] ?? other);
  const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tiles: { value: tileMap }, hole: { value: hole }, diffs: { value: diff }, nors: { value: nor }, look: { value: kinds.map(([l, m, , r]) => new THREE.Vector3(l, 1 / m, r)) }, tint: { value: kinds.map(([, , c]) => new THREE.Vector3(...c)) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      varying vec2 vAt; uniform sampler2D tiles, hole; uniform sampler2DArray diffs, nors; uniform vec3 look[18]; uniform vec3 tint[18];
      vec3 gN; float gR; ${NOISE}
      int tileAt(ivec2 p){ return int(texelFetch(tiles, clamp(p, ivec2(0), ivec2(${w - 1}, ${h - 1})), 0).r * 255. + .5); }`)
      .replace('#include <map_fragment>', `
      if (texture2D(hole, vAt / vec2(${W}., ${H}.)).r > .5) discard;
      { vec2 g = vAt * ${S}. - .5; ivec2 c = ivec2(floor(g)); vec2 f = fract(g), dx = dFdx(vAt), dy = dFdy(vAt);
        int k[4]; k[0] = tileAt(c); k[1] = tileAt(c + ivec2(1,0)); k[2] = tileAt(c + ivec2(0,1)); k[3] = tileAt(c + ivec2(1,1));
        bool soft = k[0]==0 || k[1]==0 || k[2]==0 || k[3]==0; float ragged = (vnoise(vAt * 9.) - .5) * (soft ? .5 : .08); vec2 q = smoothstep(${quick ? '.2, .8' : '0., 1.'}, f + ragged);
        float wt[4]; wt[0] = (1.-q.x)*(1.-q.y); wt[1] = q.x*(1.-q.y); wt[2] = (1.-q.x)*q.y; wt[3] = q.x*q.y;
        vec3 col = vec3(0.); gN = vec3(0.); gR = 0.; float road = 0.; bool same = k[0]==k[1] && k[0]==k[2] && k[0]==k[3];
        for (int i = 0; i < 4; i++) { if (same && i > 0) break; float a = same ? 1. : wt[i]; vec3 l = look[k[i]]; vec3 u = vec3(vAt * l.y, l.x);
          col += a * textureGrad(diffs, u, dx * l.y, dy * l.y).rgb * tint[k[i]]; gN += a * (textureGrad(nors, u, dx * l.y, dy * l.y).xyz * 2. - 1.); gR += a * l.z; if (k[i] == ${T.Road}) road += a; }
        float big = vnoise(vAt * .11) * .55 + vnoise(vAt * .47 + 7.) * .45, spots = smoothstep(.62, .8, vnoise(vAt * 1.3 + 31.)) * .16;
        col *= mix(.78, 1.16, big) - (k[0] == ${T.Grass} || k[0] == ${T.Floor} ? 0. : spots);
        if (k[0] == 0) { float dry = smoothstep(.46, .74, vnoise(vAt * .21 + 3.) * .6 + vnoise(vAt * .9) * .4); col = mix(col, vec3(dot(col, vec3(.4, .5, .1))) * vec3(1.3, 1.02, .58), dry * .62); }
        if (road > .9) { vec2 c2 = floor(vAt / vec2(5.3, 3.7)), l2 = fract(vAt / vec2(5.3, 3.7)); float pt = step(.88, h21(c2)) * step(.12, l2.x) * step(l2.x, .8) * step(.2, l2.y) * step(l2.y, .75); col *= 1. - .26 * pt; }
        if (!same && road > 0.) { float e = smoothstep(.12, .4, road) * (1. - smoothstep(.6, .9, road)); col = mix(col, vec3(.40, .39, .37), e * .75); col *= 1. - .35 * smoothstep(.55, .75, road) * (1. - smoothstep(.8, 1., road)); }
        diffuseColor.rgb = col; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3(gN.x, gN.z * 1.2, -gN.y)), 0.)).xyz);');
  };
  const flat = new THREE.PlaneGeometry(W, H, 1, 1).rotateX(-Math.PI / 2).translate(W / 2, 0, H / 2), top = new THREE.Mesh(flat, mat);
  top.receiveShadow = true; group.add(top);

  /* ---- walls of the channel ---- */
  const conc = new THREE.MeshStandardMaterial({ ...stone, roughness: 0.95, vertexColors: true, normalScale: new THREE.Vector2(1.6, 1.6) });
  conc.onBeforeCompile = (s) => { // rain has run down the walls for years, and moss grows at the bottom
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>
      if (vW.y < -.02) { float a = vW.x + vW.z * 1.31, run = vnoise(vec2(a * 2.2, vW.y * .16)) * vnoise(vec2(a * .45, 3.)), low = smoothstep(-1.4, -3.5, vW.y);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.42, .42, .40), smoothstep(.22, .55, run)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .14, .06), low * .6 * vnoise(vW.xz * 1.7 + vW.y));
        float joint = smoothstep(.035, .0, abs(fract(a / 6.) - .5) * 6.); diffuseColor.rgb *= 1. - .5 * joint; }`);
  };
  const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 }), capping = new THREE.MeshStandardMaterial({ ...wall, vertexColors: true, roughness: 0.95 });
  const walls = new Shape(), rail = new Shape(), caps = new Shape(), under = new Shape(); walls.color = [1.5, 1.36, 1.16]; caps.color = [1.15, 1.18, 1.42];
  for (const l of outline(field, fw, fh)) {
    if (l.length < 6) continue;
    const p = simple(l, 0.16).map(([x, y]) => [(x + 0.5) / 2, (y + 0.5) / 2]);
    let run = 0;
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i], len = Math.hypot(bx - ax, bz - az), m = 3;
      if (len < 0.01 || (az < 0.8 && bz < 0.8) || (az > H - 0.8 && bz > H - 0.8)) continue;
      const u: [number, number, number, number] = [run / m, -DEPTH / m, (run + len) / m, 0]; run += len;
      // The river is on the right hand, so the face looks that way
      const bridge = len > 2.5 && Math.abs(bx - ax) > Math.abs(bz - az) * 1.2, face = bridge ? under : walls;
      face.quad([ax, -DEPTH - 0.6, az], [bx, -DEPTH - 0.6, bz], [bx, 0.02, bz], [ax, 0.02, az], u);
      face.quad([bx, -DEPTH - 0.6, bz], [ax, -DEPTH - 0.6, az], [ax, 0.02, az], [bx, 0.02, bz], u);
      const nx = (bz - az) / len * 0.17, nz = -(bx - ax) / len * 0.17;
      if (bridge) { // a bridge: steel posts and bars like on the boulevard
        caps.beam(ax + nx, az + nz, bx + nx, bz + nz, 0.5, -0.78, 0.12, 3); for (const t of len > 9 ? [0.33, 0.67] : []) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t, d = 0.45 / len; caps.beam(x - (bx - ax) * d + nx, z - (bz - az) * d + nz, x + (bx - ax) * d + nx, z + (bz - az) * d + nz, 0.4, -DEPTH - 0.3, -0.7, 3); } rail.tint('#6f7f96');
        const n = Math.max(1, Math.round(len / 2.4)), at = (t: number, y: number): V3 => [ax + (bx - ax) * t + nx, y, az + (bz - az) * t + nz];
        for (let k = 0; k <= n; k++) for (const o of [-0.05, 0.05]) { const t = Math.max(0, Math.min(1, k / n + o / len)); rail.pipe(at(t, 0.1), at(t, 1.16), 0.034); }
        rail.tint('#a9d6d0');
        for (let y = 0; y < 5; y++) rail.pipe(at(0, 0.3 + y * 0.19), at(1, 0.3 + y * 0.19), y === 4 ? 0.036 : 0.021);
      } else { // along the river: a low concrete wall to lean on
        walls.beam(ax + nx, az + nz, bx + nx, bz + nz, 0.3, -0.3, 0.74, 3);
        caps.beam(ax + nx, az + nz, bx + nx, bz + nz, 0.46, 0.72, 0.86, 3);
      }
    }
  }
  // Where the river leaves the map
  for (const y of [-OY, 129]) { const [a, b] = across(RIVER, y), z = y + OY; walls.quad([a + OX - 2, -DEPTH - 0.6, z], [b + OX + 2, -DEPTH - 0.6, z], [b + OX + 2, 0.5, z], [a + OX - 2, 0.5, z], [0, 0, 8, 1.4]); walls.quad([b + OX + 2, -DEPTH - 0.6, z], [a + OX - 2, -DEPTH - 0.6, z], [a + OX - 2, 0.5, z], [b + OX + 2, 0.5, z], [0, 0, 8, 1.4]); }
  group.add(walls.mesh(conc), caps.mesh(capping), rail.mesh(steel), under.mesh(new THREE.MeshBasicMaterial({ color: '#0d0e0c' }), false, false));

  /* ---- the bottom: grass, with the stream winding through it ---- */
  const floor = new Shape(), water = new Shape(), grid: V3[][] = [], n = 16, mid = (y: number, a: number, b: number) => (a + b) / 2 + Math.sin(y / 13) * 2.4, half = (y: number) => 3.6 + 0.7 * Math.sin(y / 6);
  for (let y = -OY; y <= H - OY; y += 1) {
    const yy = Math.min(129, y), [a, b] = across(RIVER, yy), m = mid(y, a, b), r = half(y), row: V3[] = [];
    for (let i = 0; i <= n; i++) {
      const x = a - 1.4 + ((b - a + 2.8) * i) / n, d = Math.abs(x - m) - r, bump = Math.sin(x * 1.7 + y * 0.6) * 0.07 + Math.sin(x * 0.7 - y * 0.35) * 0.1;
      row.push([x + OX, -DEPTH + 0.25 + bump + (d < 0 ? -0.75 : Math.min(0.5, d * 0.35) - 0.15), y + OY]);
    }
    grid.push(row);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(grid.flat(2), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(grid.flat().flatMap(([x, , z]) => [x / 2.6, z / 2.6]), 2));
  const ix: number[] = []; for (let j = 0; j + 1 < grid.length; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i; ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
  // Dry patches, and darker, wetter grass near the stream
  g.setAttribute('color', new THREE.Float32BufferAttribute(grid.flat().flatMap(([x, y, z]) => { const v = 0.85 + Math.sin(x * 0.9 + z * 0.31) * 0.13 + Math.sin(x * 2.3 - z * 1.1) * 0.1, d = y < -DEPTH + 0.1 ? 0.72 : 1; return d < 1 ? [v * 1.05, v * 0.5, v * 0.5] : [v * (1 + Math.sin(z * 0.17 + x) * 0.14), v, v * 0.9]; }), 3));
  g.setIndex(ix); g.computeVertexNormals();
  const bed = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ ...grass, color: new THREE.Color(0.48, 0.86, 0.5), roughness: 1, vertexColors: true })); bed.receiveShadow = true;
  void floor;
  for (let y = -OY; y < H - OY; y += 1) {
    const [a, b] = across(RIVER, Math.min(129, y)), [c, d] = across(RIVER, Math.min(129, y + 1)), l = -DEPTH - 0.02, m0 = mid(y, a, b), m1 = mid(y + 1, c, d), r0 = half(y) + 0.9, r1 = half(y + 1) + 0.9;
    water.quad([m0 - r0 + OX, l, y + OY], [m1 - r1 + OX, l, y + 1 + OY], [m1 + r1 + OX, l, y + 1 + OY], [m0 + r0 + OX, l, y + OY]);
  }
  /** How high the grass at the bottom is. */
  const bed_ = (x: number, z: number) => { const y = z - OY, [a, b] = across(RIVER, Math.min(129, y)), X = x - OX, d = Math.abs(X - mid(y, a, b)) - half(y); return X < a + 0.4 || X > b - 0.4 || d < 0.35 ? null : -DEPTH + 0.1 + Math.sin(X * 1.7 + y * 0.6) * 0.07 + Math.sin(X * 0.7 - y * 0.35) * 0.1 + Math.min(0.5, d * 0.35); };
  const waves = drawn(256, 256, (c) => { // bumps that tile
    const im = c.createImageData(256, 256), ripples = Array.from({ length: 26 }, (_, i) => { const n = 2 + i * 0.8, t = i * 2.399; return [Math.round(Math.cos(t) * n), Math.round(Math.sin(t) * n * 0.7), i * 1.9, 1.5 / n]; }), hgt = (x: number, y: number) => { let s = 0; for (const [a, b, p, k] of ripples) s += Math.sin(((x * a + y * b) / 256) * Math.PI * 2 + p) * k; return s; };
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1); im.data.set([128 - dx * 170, 128 - dy * 170, 230, 255], (y * 256 + x) * 4); }
    c.putImageData(im, 0, 0);
  }, false);
  waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
  const wet = new THREE.MeshStandardMaterial({ color: '#4a4c3e', roughness: 0.08, metalness: 0.1, normalMap: waves, normalScale: new THREE.Vector2(0.12, 0.12), transparent: true, opacity: 0.74 });
  const flow = { value: 0 };
  wet.onBeforeCompile = (s) => { s.uniforms.flow = flow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float flow;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvNormalMapUv = (modelMatrix * vec4(position, 1.)).xz * vec2(.23, .11) - vec2(0., flow);'); };
  const stream = water.mesh(wet, false); group.add(bed, stream);
  // A few stones in the stream
  const rock = new THREE.MeshStandardMaterial({ ...stone, color: '#9a958a', roughness: 0.9 }), stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), rock, quick ? 120 : 420), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  for (let i = 0; i < stones.count; i++) { const f = (k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, y = -140 + f(1) * 205, [a, b] = across(RIVER, y), side = f(2) > 0.5 ? 1 : -1, r = 0.06 + f(3) ** 3 * 0.34; stones.setMatrixAt(i, M.compose(new THREE.Vector3(OX + mid(y, a, b) + side * (half(y) + 0.5 - f(4) ** 0.5 * 3.4), -DEPTH - 0.05, OY + y), Q.setFromEuler(E.set(f(5) * 6, f(6) * 6, 0)), new THREE.Vector3(r, r * 0.6, r * 0.85))); }
  stones.receiveShadow = true; stones.computeBoundingSphere(); group.add(stones);

  /* ---- lines on the roads ---- */
  const paint = new Shape();
  for (const [width, p] of [...ROADS, ...STREETS]) if (width > 4) for (let i = 1, off = 0; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay);
    for (; off < l; off += 5) {
      const a = off / l, b = Math.min(1, (off + 2) / l), x = ax + (bx - ax) * a + OX, z = ay + (by - ay) * a + OY, X = ax + (bx - ax) * b + OX, Z = ay + (by - ay) * b + OY, nx = ((by - ay) / l) * 0.06, nz = (-(bx - ax) / l) * 0.06;
      if (id[Math.floor(z * S) * w + Math.floor(x * S)] !== T.Road || id[Math.floor(Z * S) * w + Math.floor(X * S)] !== T.Road) continue;
      paint.quad([x + nx, 0.012, z + nz], [x - nx, 0.012, z - nz], [X - nx, 0.012, Z - nz], [X + nx, 0.012, Z + nz]);
    }
    off -= l;
  }
  group.add(paint.mesh(new THREE.MeshStandardMaterial({ color: '#d8d6cc', roughness: 0.8, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }), false));

  /* ---- beyond the map: meadows, then the hills around Kočani ---- */
  const far = new THREE.PlaneGeometry(2400, 2400, 1, 1).rotateX(-Math.PI / 2).translate(W / 2, -0.35, H / 2), meadow = new THREE.MeshStandardMaterial({ map: (await texture('t/leafy_grass.webp')).clone(), color: new THREE.Color(0.6, 0.85, 0.42), roughness: 1 });
  meadow.map!.repeat.set(500, 500); meadow.onBeforeCompile = (s) => { // not under the map, where it would fill the river
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <map_fragment>', `if (vAt.x > 0. && vAt.y > 0. && vAt.x < ${W}. && vAt.y < ${H}.) discard;\n#include <map_fragment>`);
  };
  group.add(new THREE.Mesh(far, meadow), makeAround(quick), makeRoads(id, S));
  const rows = 9, cols = 120, hill = new THREE.PlaneGeometry(1, 1, cols, rows), P = hill.attributes.position as THREE.BufferAttribute, C = new Float32Array(P.count * 3);
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const a = (i / cols) * Math.PI * 2, r = 330 + j * 75, bumps = Math.sin(a * 3 + 1) * 0.35 + Math.sin(a * 7 + 2) * 0.22 + Math.sin(a * 17) * 0.1 + Math.sin(a * 31 + j) * 0.05, north = 0.65 + 0.5 * Math.max(0, -Math.cos(a - 0.3)), k = j / rows;
    P.setXYZ(j * (cols + 1) + i, W / 2 + Math.sin(a) * r, -2 + Math.max(0, (0.75 + bumps) * north) * 150 * k ** 1.4 + Math.sin(a * 53 + j * 2) * 2 * k, H / 2 + Math.cos(a) * r);
    const c = new THREE.Color().setHSL(0.17 + 0.09 * (Math.sin(a * 41 + j * 1.7) * Math.sin(a * 13 + j) > 0.12 ? 1 : 0), 0.24, 0.2 + Math.sin(a * 23 + j * 2.1) * 0.03 - (Math.sin(a * 41 + j * 1.7) * Math.sin(a * 13 + j) > 0.12 ? 0.07 : 0)); C.set([c.r, c.g, c.b], (j * (cols + 1) + i) * 3);
  }
  hill.setAttribute('color', new THREE.BufferAttribute(C, 3)); hill.computeVertexNormals();
  group.add(new THREE.Mesh(hill, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })));

  return { group, bed: bed_, tick: (time: number) => { flow.value = (time / 9000) % 1000; } };
}
