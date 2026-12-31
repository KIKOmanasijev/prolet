/** The ground, the deep river channel with its walls, and the hills around the town. */
import * as THREE from 'three';
import { Walls } from './contact.js';
import { LOWER, STREAM } from '../../shared/karev.js';
import { BRIDGES, UPPER } from '../../shared/north.js';
import { across, OX, OY, RIVER, RIVER_END, ROADS, T, TOWN } from '../../shared/world.js';
import { UNDER } from '../../shared/steps.js';
import { STREETS } from '../../shared/town.js';
import { makeAround } from './around.js';
import { breath, layers, surface } from './assets.js';
import { lay, SLATE, type Laid } from './lay.js';
import { bend, makeLand } from './land.js';
import { RING, ROUND } from '../../shared/walk.js';
import { makeRoads } from './roads.js';
import { Shape, type V3 } from './shape.js';

const { w: W, h: H, y: N } = TOWN;
export const DEPTH = 3.6;
/** Where the river drops over a low step, metres south of Prolet. */
const WEIRS = [-118, -34, 47];
/** Surfaces the ground is mixed from. */
const NAMES = ['leafy_grass', 'sandy_gravel', 'pavement_03', 'concrete_tiles_02', 'asphalt_02', 'large_floor_tiles_02', 'wood_floor'];
/** For every kind of tile: surface, metres per repeat, tint, roughness. */
const LOOK: Record<number, [number, number, V3, number]> = {
  [T.Grass]: [0, 2.6, [0.62, 0.92, 0.40], 1], [T.Gravel]: [1, 2, [0.92, 0.84, 0.72], 1], [T.Paver]: [2, 2.2, [1.45, 1.36, 1.28], 0.9], [T.Concrete]: [4, 2.4, [3.7, 3.5, 3.2], 0.9],
  [T.Road]: [4, 3.4, [2.65, 2.52, 2.32], 0.92], [T.Basin]: [5, 2.6, [1.25, 0.5, 0.3], 0.34], [SLATE]: [5, 2.1, [0.52, 0.53, 0.58], 0.7], [T.Sand]: [1, 2, [1.12, 0.96, 0.72], 1], [T.Plaza]: [5, 2.6, [2.4, 1.98, 1.62], 0.85], [T.Floor]: [6, 2, [0.72, 0.62, 0.55], 0.55],
  [T.Court]: [1, 1, [0.62, 0.20, 0.13], 1], [T.Pitch]: [1, 1, [0.16, 0.36, 0.20], 1],
};
const other = LOOK[T.Concrete];

/** Fewer points on a line, never more than `off` away from it. */
export function simple(p: [number, number][], off: number): [number, number][] {
  if (p.length < 3) return p;
  const a = p[0], b = p.at(-1)!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 0.01 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l; if (d > far) { far = d; at = i; } }
  return far <= off ? [a, b] : [...simple(p.slice(0, at + 1), off).slice(0, -1), ...simple(p.slice(at), off)];
}

/** Soft noise comes out of a small picture: working it out for every point took a good part of the time for the ground. */
const cloud = new THREE.DataTexture((() => { let a = 20260; return Uint16Array.from({ length: 256 * 256 }, () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return THREE.DataUtils.toHalfFloat(((t ^ (t >>> 14)) >>> 0) / 4294967296); }); })(), 256, 256, THREE.RedFormat, THREE.HalfFloatType);
cloud.wrapS = cloud.wrapT = THREE.RepeatWrapping; cloud.minFilter = cloud.magFilter = THREE.LinearFilter; cloud.unpackAlignment = 2; cloud.needsUpdate = true; cloud.clone = () => cloud; // one for every material
for (const n of ['standard', 'physical'] as const) (THREE.ShaderLib[n].uniforms as Record<string, unknown>).cloud = { value: cloud };
/** For materials of three.js's standard kind; they all have the uniform `cloud`. */
export const NOISE = /* glsl */`
uniform sampler2D cloud;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return textureLod(cloud, (i + f + .5) / 256., 0.).r; }`;

const fine = (quick: boolean) => (quick ? 4 : 8);
/** Beside the page, so nothing stops for it. Without workers, or when it does not answer, right here. */
export const laying = (quick: boolean) => new Promise<Laid>((ok) => {
  const S = fine(quick); let done = false; const self = () => { if (!done) { done = true; ok(lay(S)); } };
  try {
    const w = new Worker(new URL('./lay.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<Laid>) => { if (!done) { done = true; ok(e.data); } w.terminate(); };
    w.onerror = () => { w.terminate(); self(); }; // Doing the same work here as well would only make a busy device slower: only when there has been no sign of life at all, and never before an answer that already lies there was read
    let alive = false; const old = w.onmessage; w.onmessage = (e: MessageEvent<Laid | 0>) => { if (e.data === 0) alive = true; else old!.call(w, e); };
    setTimeout(() => setTimeout(() => { if (!alive) self(); }, 500), 4000); setTimeout(self, 30_000); w.postMessage(S);
  } catch { self(); }
});

export async function makeGround(quick: boolean, laid: Promise<Laid>) {
  const S = fine(quick), group = new THREE.Group(), w = W * S, h = H * S, fw = W * 2, fh = H * 2;
  const diff = layers(NAMES, true), nor = layers(NAMES.map((n) => `${n}-n`), false), wall = surface('concrete_wall_008'), grass = surface('leafy_grass'), stone = surface('stone_wall_04');
  const { id, hole: river, lines, waves: ripples } = await laid;
  const tileMap = new THREE.DataTexture(id, w, h, THREE.RedFormat); tileMap.needsUpdate = true;
  const hole = new THREE.DataTexture(river, fw, fh, THREE.RedFormat); hole.minFilter = hole.magFilter = THREE.LinearFilter; hole.needsUpdate = true;
  tileMap.unpackAlignment = hole.unpackAlignment = 1;
  const kinds = Array.from({ length: 18 }, (_, t) => LOOK[t] ?? other);
  /** The ground of a piece of the map: x, y, width, height in tiles, and how much of the river is in it. */
  const paint_ = (tileMap: THREE.Texture, area: [number, number, number, number], hole: THREE.Texture) => { const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { area: { value: new THREE.Vector4(...area) }, tiles: { value: tileMap }, hole: { value: hole }, diffs: { value: diff }, nors: { value: nor }, look: { value: kinds.map(([l, m, , r]) => new THREE.Vector3(l, 1 / m, r)) }, tint: { value: kinds.map(([, , c]) => new THREE.Vector3(...c)) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt, vSlope;').replace('#include <project_vertex>', '#include <project_vertex>\nvSlope = vec2(landHeight(vAt + vec2(3., 0.)) - landHeight(vAt - vec2(3., 0.)), landHeight(vAt + vec2(0., 3.)) - landHeight(vAt - vec2(0., 3.))) / 6.;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      varying vec2 vAt, vSlope; uniform vec4 area; uniform sampler2D tiles, hole; uniform sampler2DArray diffs, nors; uniform vec3 look[18]; uniform vec3 tint[18];
      vec3 gN; float gR; ${NOISE}
      int tileAt(ivec2 p){ return int(texelFetch(tiles, clamp(p, ivec2(0), ivec2(area.zw * ${S}.) - 1), 0).r * 255. + .5); }`)
      .replace('#include <map_fragment>', `
      if (texture2D(hole, (vAt - area.xy) / area.zw).r > .5 || ${UNDER('vAt', OX, OY)}) discard;
      { vec2 g = (vAt - area.xy) * ${S}. - .5; ivec2 c = ivec2(floor(g)); vec2 f = fract(g), dx = dFdx(vAt), dy = dFdy(vAt);
        int k[4]; k[0] = tileAt(c); k[1] = tileAt(c + ivec2(1,0)); k[2] = tileAt(c + ivec2(0,1)); k[3] = tileAt(c + ivec2(1,1));
        bool soft = k[0]==0 || k[1]==0 || k[2]==0 || k[3]==0; float ragged = (vnoise(vAt * 9.) - .5) * (soft ? .5 : .08); vec2 q = smoothstep(${quick ? '.2, .8' : '0., 1.'}, f + ragged);
        float wt[4]; wt[0] = (1.-q.x)*(1.-q.y); wt[1] = q.x*(1.-q.y); wt[2] = (1.-q.x)*q.y; wt[3] = q.x*q.y;
        vec3 col = vec3(0.); gN = vec3(0.); gR = 0.; float road = 0.; bool same = k[0]==k[1] && k[0]==k[2] && k[0]==k[3];
        for (int i = 0; i < 4; i++) { if (same && i > 0) break; float a = same ? 1. : wt[i]; vec3 l = look[k[i]]; vec3 u = vec3(vAt * l.y, l.x), c1 = textureGrad(diffs, u, dx * l.y, dy * l.y).rgb;
          if (k[i] == ${T.Concrete}) { // small light blocks, laid like bricks
            vec2 b = vAt / vec2(.24, .12); b.x += .5 * mod(floor(b.y), 2.); vec2 e = min(fract(b), 1. - fract(b)) * vec2(.24, .12); float far = max(length(dx), length(dy)), seen = 1. - smoothstep(.012, .05, far), j = 1. - smoothstep(.003, .007 + far, min(e.x, e.y));
            c1 = mix(vec3(.105, .102, .098), c1, .4) * (1. + (h21(floor(b)) - .5) * .22 * seen) * (1. - .42 * j * seen); }
          ${quick ? '' : `if (i == 0 && (l.x < .5 || k[i] == ${T.Road})) { // another cut of the same surface here and there, so nobody sees it repeat
            float o = smoothstep(.4, .6, vnoise(vAt * .31 + l.x * 7.)); mat2 R = mat2(.8, .6, -.6, .8) * (l.y * .73); if (o > 0.) c1 = mix(c1, textureGrad(diffs, vec3(R * vAt + .37, l.x), R * dx, R * dy).rgb, o); }`}
          if (k[i] == ${T.Road}) c1 = mix(vec3(.105, .102, .098), c1, .5); // bleached by the sun, cracks hardly darker than the rest
          col += a * c1 * tint[k[i]]; gN += a * (textureGrad(nors, u, dx * l.y, dy * l.y).xyz * 2. - 1.); gR += a * l.z; if (k[i] == ${T.Road}) road += a; }
        float big = vnoise(vAt * .11) * .55 + vnoise(vAt * .47 + 7.) * .45, spots = smoothstep(.62, .8, vnoise(vAt * 1.3 + 31.)) * .16;
        col *= mix(.78, 1.16, big) - (k[0] == ${T.Grass} || k[0] == ${T.Floor} ? 0. : spots);
        if (k[0] == 0) { float dry = smoothstep(.46, .74, vnoise(vAt * .21 + 3.) * .6 + vnoise(vAt * .9) * .4); col = mix(col, vec3(dot(col, vec3(.4, .5, .1))) * vec3(1.3, 1.02, .58), dry * .62); }
        if (road > .9) { vec2 c2 = floor(vAt / vec2(5.3, 3.7)), l2 = fract(vAt / vec2(5.3, 3.7)); float pt = step(.88, h21(c2)) * step(.12, l2.x) * step(l2.x, .8) * step(.2, l2.y) * step(l2.y, .75); col *= 1. - .26 * pt;
          // drops of oil, and cracks that were closed with tar
          vec2 o = vAt * .8, oi = floor(o), of_ = fract(o) - .5 - (vec2(h21(oi), h21(oi + 5.)) - .5) * .6; float dot_ = step(.8, h21(oi + 11.)) * smoothstep(.2, .02, length(of_) * (1.6 + h21(oi + 3.))); col *= 1. - .3 * dot_; gR -= .25 * dot_;
          float tar = abs(vnoise(vAt * .23 + vnoise(vAt * 1.1) * .22) - .5); float w_ = fwidth(tar); tar = (1. - smoothstep(.0035, .0045 + w_, tar)) * smoothstep(.5, .6, vnoise(vAt * .07 + 50.)) * min(1., .008 / (w_ + .0001)); col = mix(col, vec3(.055, .055, .058), tar * .75); gR -= .3 * tar; }
        if (!same && road > 0.) { float e = smoothstep(.12, .4, road) * (1. - smoothstep(.6, .9, road)); col = mix(col, vec3(.40, .39, .37), e * .75); col *= 1. - .35 * smoothstep(.55, .75, road) * (1. - smoothstep(.8, 1., road)); }
        diffuseColor.rgb = col; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(normalize(vec3(gN.x, gN.z * 1.2, -gN.y)) + vec3(-vSlope.x, 0., -vSlope.y)), 0.)).xyz);');
  };
  return mat; }, mat = paint_(tileMap, [0, N, W, H], hole);
  const flat = new THREE.PlaneGeometry(W, H, W / 2, H / 2).rotateX(-Math.PI / 2).translate(W / 2, 0, N + H / 2), top = new THREE.Mesh(flat, mat);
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
  const barriers = new Walls(), bridged = (x: number, y: number) => BRIDGES.some(([[a, b], w]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, s = (x - a[0]) * u + (y - a[1]) * v; return s > -1 && s < l + 1 && Math.abs((y - a[1]) * u - (x - a[0]) * v) < w / 2; });
  // Behind the edge of the old town the walls follow the drawn line itself; the river is on the right hand
  const upper = [UPPER.west, [...UPPER.east].reverse()], south = [[...LOWER.west].reverse(), LOWER.east, ...upper].map((p) => { const out: number[][] = []; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / (upper.includes(p) && BRIDGES.some(([q]) => q.some(([x, y]) => Math.hypot(x - (a[0] + b[0]) / 2, y - (a[1] + b[1]) / 2) < l / 2 + 12)) ? 0.5 : 3))); for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n + OX, a[1] + ((b[1] - a[1]) * k) / n + OY]); } return out.filter(([, z]) => upper.includes(p) ? z <= N + 1.6 : z >= N + H - 1.6); });
  for (const p of [...lines.filter((l) => l.length > 5).map((l) => simple(l, 0.16).map(([x, y]) => [(x + 0.5) / 2, (y + 0.5) / 2 + N])), ...south]) {
    let run = 0;
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i], len = Math.hypot(bx - ax, bz - az), m = 3;
      if (len < 0.01 || (az < N + 0.8 && bz < N + 0.8 && !south.includes(p)) || (az > N + H - 0.8 && bz > N + H - 0.8 && !south.includes(p))) continue;
      const u: [number, number, number, number] = [run / m, -DEPTH / m, (run + len) / m, 0]; run += len;
      // The river is on the right hand, so the face looks that way
      const bridge = len > 2.5 && Math.abs(bx - ax) > Math.abs(bz - az) * 1.2, face = bridge ? under : walls;
      face.quad([ax, -DEPTH - 0.6, az], [bx, -DEPTH - 0.6, bz], [bx, 0.02, bz], [ax, 0.02, az], u);
      face.quad([bx, -DEPTH - 0.6, bz], [ax, -DEPTH - 0.6, az], [ax, 0.02, az], [bx, 0.02, bz], u);
      if (az < N + 1.6 && south.includes(p) && bridged((ax + bx) / 2 - OX, (az + bz) / 2 - OY)) continue; // one walks across here
      const nx = (bz - az) / len * 0.17, nz = -(bx - ax) / len * 0.17;
      const width = bridge ? 0.5 : 0.46;
      barriers.add(ax + nx, az + nz, bx + nx, bz + nz, width);
      if (bridge) { // a bridge: steel posts and bars like on the boulevard
        caps.beam(ax + nx, az + nz, bx + nx, bz + nz, 0.5, -0.78, 0.12, 3); for (const t of len > 9 ? [0.33, 0.67] : []) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t, d = 0.45 / len; caps.beam(x - (bx - ax) * d + nx, z - (bz - az) * d + nz, x + (bx - ax) * d + nx, z + (bz - az) * d + nz, 0.4, -DEPTH - 0.3, -0.7, 3); } rail.tint('#6f7f96');
        const n = Math.max(1, Math.round(len / 2.4)), at = (t: number, y: number): V3 => [ax + (bx - ax) * t + nx, y, az + (bz - az) * t + nz];
        for (let k = 0; k <= n; k++) for (const o of [-0.05, 0.05]) { const t = Math.max(0, Math.min(1, k / n + o / len)); rail.pipe(at(t, 0.1), at(t, 1.16), 0.034); }
        rail.tint('#a9d6d0');
        for (let y = 0; y < 5; y++) rail.pipe(at(0, 0.3 + y * 0.19), at(1, 0.3 + y * 0.19), y === 4 ? 0.036 : 0.021);
      } else { // along the river: a low concrete wall to lean on
        walls.beam(ax + nx, az + nz, bx + nx, bz + nz, 0.3, -0.3, 0.74, 3);
        caps.beam(ax + nx, az + nz, bx + nx, bz + nz, width, 0.72, 0.86, 3);
      }
    }
  }
  // Where the river leaves the map
  for (const y of [-OY, RIVER_END - 0.05]) { const [a, b] = across(RIVER, y + (y < 0 ? 0.05 : 0)), z = y + OY; walls.quad([a + OX - 2, -DEPTH - 0.6, z], [b + OX + 2, -DEPTH - 0.6, z], [b + OX + 2, 0.5, z], [a + OX - 2, 0.5, z], [0, 0, 8, 1.4]); walls.quad([b + OX + 2, -DEPTH - 0.6, z], [a + OX - 2, -DEPTH - 0.6, z], [a + OX - 2, 0.5, z], [b + OX + 2, 0.5, z], [0, 0, 8, 1.4]); }
  for (const q of [walls, caps, rail, under]) bend(q);
  group.add(walls.mesh(conc), caps.mesh(capping), rail.mesh(steel), under.mesh(new THREE.MeshBasicMaterial({ color: '#0d0e0c' }), false, false));

  await breath();
  /* ---- the bottom: grass, with the stream winding through it ---- */
  const floor = new Shape(), water = new Shape(), grid: V3[][] = [], n = 16, winds = (y: number, a: number, b: number) => (a + b) / 2 + Math.sin(y / 13) * 2.4,
    // How it really runs between the two bridges, seen from a drone: y, x
    RUN = [[-300, -96], [-290, -88], [-280, -84], [-270, -79], [-260, -76], [-250, -75], [-240, -74.5], [-230, -73], [-220, -70.5], [-210, -66.5], [-200, -62], [-190, -57.5], [-180, -53.5], [-170, -50.5], [-160, -49.5], [-150, -48.5], [-140, -47], [-130, -46.5], [-120, -46], [-110, -45], [-100, -43], [-90, -41.5]],
    mid = (y: number, a: number, b: number) => { const k = (y + 300) / 10, i = Math.floor(k); if (i < 0 || i >= RUN.length - 1) { const down = Math.max(0, Math.min(1, (y - 88) / 14)), w = winds(y, a, b) * (1 - down) + (b - STREAM) * down, [e, s] = i < 0 ? RUN[0] : RUN[RUN.length - 1], t = Math.min(1, Math.abs(y - e) / 14); return s + (w - s) * t; } const x = RUN[i][1] + (RUN[i + 1][1] - RUN[i][1]) * (k - i); return Math.max(a + 4, Math.min(b - 4, x)); }, half = (y: number) => (y > -300 && y < -90 ? 2.6 : 4.3 - 2 * Math.max(0, Math.min(1, (y - 88) / 14))) + 0.7 * Math.sin(y / 6);
  /** Below the boulevard the grass rises from the water to the pavement in the west, almost up to it. */
  const rises = (x: number, y: number, a: number, m: number, r: number) => { const t = Math.max(0, Math.min(1, (m - r - 1 - x) / Math.max(1, m - r - 1 - a))); return (DEPTH - 1) * Math.max(0, Math.min(1, (y - 92) / 14)) * t * t * (3 - 2 * t); };
  for (let y = -OY; y <= RIVER_END; y += 1) {
    const yy = Math.min(RIVER_END, Math.max(0.05 - OY, y)), [a, b] = across(RIVER, yy), m = mid(y, a, b), r = half(y), row: V3[] = [];
    for (let i = 0; i <= n; i++) {
      const x = a - 1.4 + ((b - a + 2.8) * i) / n, d = Math.abs(x - m) - r, bump = Math.sin(x * 1.7 + y * 0.6) * 0.07 + Math.sin(x * 0.7 - y * 0.35) * 0.1;
      row.push([x + OX, -DEPTH + 0.25 + bump + (d < 0 ? -0.75 : Math.min(0.5, d * 0.35) - 0.15) + rises(x, y, a, m, r), y + OY]);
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
  for (let y = -OY; y < RIVER_END - 1; y += 1) {
    const [a, b] = across(RIVER, Math.max(0.05 - OY, y)), [c, d] = across(RIVER, y + 1), l = -DEPTH - 0.02, m0 = mid(y, a, b), m1 = mid(y + 1, c, d), r0 = half(y) + 0.9, r1 = half(y + 1) + 0.9;
    water.quad([m0 - r0 + OX, l, y + OY], [m1 - r1 + OX, l, y + 1 + OY], [m1 + r1 + OX, l, y + 1 + OY], [m0 + r0 + OX, l, y + OY]); { const n = water.uv.length; water.uv.splice(n - 8, 8, 0, 0, 0, 1, 1, 1, 1, 0); }
  }
  /** How high the grass at the bottom is. */
  const bed_ = (x: number, z: number) => { const y = z - OY, [a, b] = across(RIVER, Math.min(RIVER_END, y)), X = x - OX, m = mid(y, a, b), d = Math.abs(X - m) - half(y); return X < a + 0.4 || X > b - 0.4 || d < 0.35 ? null : -DEPTH + 0.1 + Math.sin(X * 1.7 + y * 0.6) * 0.07 + Math.sin(X * 0.7 - y * 0.35) * 0.1 + Math.min(0.5, d * 0.35) + rises(X, y, a, m, half(y)); };
  const waves = new THREE.DataTexture(ripples, 256, 256); waves.minFilter = THREE.LinearMipmapLinearFilter; waves.magFilter = THREE.LinearFilter; waves.generateMipmaps = true; waves.anisotropy = 4; waves.needsUpdate = true; // bumps that tile
  waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
  const wet = new THREE.MeshStandardMaterial({ color: '#5a5a45', roughness: 0.1, metalness: 0.05, normalMap: waves, normalScale: new THREE.Vector2(0.3, 0.3), transparent: true });
  const flow = { value: 0 };
  wet.onBeforeCompile = (s) => { s.uniforms.flow = flow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float flow; varying vec2 vAt, vBank;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvAt = position.xz; vBank = uv; vNormalMapUv = vAt * vec2(.23, .11) - vec2(0., flow);');
    // Shallow and quick over brown stones: glints and white threads where it runs over them, foam below the steps
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float flow; varying vec2 vAt, vBank; ${NOISE}`).replace('#include <map_fragment>', `{
      float t = flow * 9., px = max(fwidth(vAt.x), fwidth(vAt.y)), fine = 1. - smoothstep(.03, .16, px), edge = min(vBank.x, 1. - vBank.x);
      vec2 g = vAt * vec2(3.1, 2.3) + vnoise(vAt * 1.7) * .8; float peb = vnoise(g) * .6 + vnoise(g * 2.3 + 5.) * .4, deep = smoothstep(.02, .3, edge) * (.55 + .45 * vnoise(vAt * vec2(.3, .16)));
      vec3 bed = mix(vec3(.075, .065, .045), vec3(.25, .215, .155), smoothstep(.3, .75, peb)); bed = mix(vec3(.135, .12, .085), bed, fine);
      float bent = vAt.x + vnoise(vAt * .5) * .9, run = vnoise(vec2(bent * 5.5, vAt.y * .9 - t)) * vnoise(vec2(bent * 13., vAt.y * 2.6 - t * 2.3)), thread = smoothstep(.42, .72, run + (1. - deep) * .07) * smoothstep(.35, .7, vnoise(vAt * vec2(.6, .35) + 3.)) * .7;
      float fall = 0.; for (int i = 0; i < 3; i++) { float d = vAt.y - float[3](${WEIRS.map((y) => (y + OY).toFixed(1)).join(', ')})[i]; fall = max(fall, step(0., d) * exp(-d * 1.1)); }
      thread = max(thread * mix(.55, 1., fine), fall * smoothstep(.2, .7, vnoise(vec2(vAt.x * 5., vAt.y * 3. - t * 4.)) + fall * .35));
      diffuseColor.rgb = mix(mix(bed, vec3(.045, .062, .052), deep * .8), vec3(.82, .88, .9), thread * .8); diffuseColor.a = smoothstep(0., .035, edge) * mix(.8, .97, max(deep, thread)); }`); };
  const stream = water.mesh(wet, false); group.add(bed, stream);
  // Low steps of concrete across the bed; the water falls over them
  const steps = new Shape().tint('#b7b1a4'); for (const y of WEIRS) { const [a, b] = across(RIVER, y), m = mid(y, a, b), r = half(y) + 1.6; steps.beam(m - r + OX, y + OY - 0.25, m + r + OX, y + OY - 0.25, 0.5, -DEPTH - 0.9, -DEPTH + 0.015, 2); }
  group.add(bend(steps).mesh(capping, false));
  // A few stones in the stream
  const rock = new THREE.MeshStandardMaterial({ ...stone, color: '#9a958a', roughness: 0.9 }), stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), rock, quick ? 200 : 640), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
  for (let i = 0; i < stones.count; i++) { const f = (k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, y = -140 + f(1) * 205, [a, b] = across(RIVER, y), side = f(2) > 0.5 ? 1 : -1, r = 0.06 + f(3) ** 3 * 0.34; stones.setMatrixAt(i, M.compose(new THREE.Vector3(OX + mid(y, a, b) + side * (half(y) + 0.5 - f(4) ** 0.5 * 3.4), -DEPTH - 0.05, OY + y), Q.setFromEuler(E.set(f(5) * 6, f(6) * 6, 0)), new THREE.Vector3(r, r * 0.6, r * 0.85))); }
  stones.receiveShadow = true; stones.computeBoundingSphere(); group.add(stones);

  await breath();
  /* ---- lines on the roads ---- */
  const paint = new Shape();
  // None in the middle of the street along the park and the river: it is one-way
  const oneWay = [ROADS[2], STREETS[1]];
  for (const road of [ROADS[0], ...ROADS.slice(2), ...STREETS]) if (road[0] > 4 && !oneWay.includes(road)) for (const p of [road[1]]) for (let i = 1, off = 0; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay);
    for (; off < l; off += 5) {
      const a = off / l, b = Math.min(1, (off + 2) / l), x = ax + (bx - ax) * a + OX, z = ay + (by - ay) * a + OY, X = ax + (bx - ax) * b + OX, Z = ay + (by - ay) * b + OY, nx = ((by - ay) / l) * 0.06, nz = (-(bx - ax) / l) * 0.06;
      if (id[Math.floor((z - N) * S) * w + Math.floor(x * S)] !== T.Road || id[Math.floor((Z - N) * S) * w + Math.floor(X * S)] !== T.Road) continue;
      if ((x < OX - 36 && x > OX - 60 && z > OY + 10 && z < OY + 62) || Math.hypot(x - OX - ROUND.x, z - OY - ROUND.y) < 16 || Math.hypot(x - OX - RING.x, z - OY - RING.y) < 19 || (x > OX + 28 && x < OX + 48 && z < OY - 108 && z > OY - 125)) continue; // corners.ts has these
      paint.quad([x + nx, 0.012, z + nz], [x - nx, 0.012, z - nz], [X - nx, 0.012, Z - nz], [X + nx, 0.012, Z + nz]);
    }
    off -= l;
  }
  group.add(bend(paint, 2.5).mesh(new THREE.MeshStandardMaterial({ color: '#d8d6cc', roughness: 0.8, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }), false));

  /* ---- beyond the map: meadows, then the hills around Kočani ---- */
  group.add(makeLand(), makeAround(quick), makeRoads(id, S));

  return { group, barriers, paint: paint_, bed: bed_, tick: (time: number) => { flow.value = (time / 9000) % 1000; } };
}
