/**
 * Makes the pig of the map view from the one of the 3D view, no Blender needed: npx tsx art/pig.ts, then npm run pack
 * Like the people: one byte per pixel, part number * 32 + brightness. Parts: 1 skin, 2 where a jacket goes, 3 hooves, 4 snout, 5 eyes and nostrils.
 */
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { apply, melt, PIG_BONES, pigPose, shape, SIZE, type PigPose } from '../src/three/pig-shape.js';

const CW = 64, CH = 88, AX = 32, AY = 62, COLS = 16, PPM = 32, SS = 4, RISE = Math.tan((40 * Math.PI) / 180);
const SUN = new THREE.Vector3(-0.75, 0.95, 0.35).normalize(), EYE = new THREE.Vector3(0, Math.cos((40 * Math.PI) / 180), Math.sin((40 * Math.PI) / 180));
const pig = await shape(0.02, async () => {});
const still = { phase: 0, speed: 0 }, calm = (time: number, talking = false) => pigPose({ anim: 'idle', time, talking, ...still }), sit = (anim: 'sit' | 'sip', time: number, talking = false) => pigPose({ anim, time, talking, ...still });
const ALL: [string, PigPose[]][] = [
  ['idle', [calm(0.2), calm(0.75), calm(1.2), calm(3.5)]], ['talk', [calm(0.12, true), calm(0.12)]],
  ['walk', Array.from({ length: 8 }, (_, i) => pigPose({ anim: 'walk', phase: i / 24, speed: 2.2, time: 0.3 }))], ['run', Array.from({ length: 8 }, (_, i) => pigPose({ anim: 'run', phase: i / 32, speed: 5.5, time: 0.3 }))],
  ['sit', [sit('sit', 0.2), sit('sit', 1.3)]], ['sittalk', [sit('sit', 0.12, true), sit('sit', 0.2)]], ['sip', [sit('sip', 0.2)]], ['lower', [melt(calm(0.2), sit('sit', 0.2), 0.5)]],
];
const todo = ALL.flatMap(([, frames]) => Array.from({ length: 8 }, (_, h) => frames.map((p) => ({ p, h }))).flat()), rows = Math.ceil(todo.length / COLS), out = new Uint8Array(COLS * CW * rows * CH), spots: number[][] = [];

interface Piece { pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; idx: ArrayLike<number>; bone?: number; part: number }
const list = (g: THREE.BufferGeometry) => ({ pos: g.attributes.position as THREE.BufferAttribute, nor: g.attributes.normal as THREE.BufferAttribute, idx: g.index!.array });
const pieces: Piece[] = [{ ...list(pig.skin), part: 1 }, ...pig.parts.filter((p) => p.kind !== 'white').map((p) => ({ ...list(p.g), bone: p.bone, part: { skin: 1, snout: 4, dark: 5, white: 1 }[p.kind] }))];
const si = pig.skin.attributes.skinIndex, sw = pig.skin.attributes.skinWeight, col = pig.skin.attributes.color, P = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Vector3();

todo.forEach(({ p, h }, cell) => {
  const W = CW * SS, H = CH * SS, depth = new Float32Array(W * H).fill(-1e9), part = new Uint8Array(W * H), light = new Float32Array(W * H), M = PIG_BONES.map(() => new THREE.Matrix4()), turn = new THREE.Matrix4().makeRotationY((h * Math.PI) / 4).scale(new THREE.Vector3(SIZE, SIZE, SIZE));
  apply(p, (b, at, q) => M[b].compose(at, q, new THREE.Vector3(1, 1, 1)).premultiply(turn));
  const spot = (v: THREE.Vector3): [number, number, number] => [(AX + v.x * PPM) * SS, (AY + (v.z - v.y * RISE) * PPM) * SS, v.dot(EYE)];
  for (const o of pieces) {
    const n = o.pos.count, at = new Float32Array(n * 3), lit = new Float32Array(n), what = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      P.set(0, 0, 0); N.set(0, 0, 0); const rest = Q.fromBufferAttribute(o.pos, i).clone(), nor = new THREE.Vector3().fromBufferAttribute(o.nor, i);
      if (o.bone !== undefined) { P.copy(rest).applyMatrix4(M[o.bone]); N.copy(nor).transformDirection(M[o.bone]); }
      else for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w) { const m = M[si.getComponent(i, k)]; P.addScaledVector(rest.clone().applyMatrix4(m), w); N.addScaledVector(nor.clone().transformDirection(m), w); } }
      N.normalize(); if (o.bone !== undefined && o.part !== 5 && N.dot(EYE) < 0) N.negate();
      at.set(spot(P), i * 3); lit[i] = 0.4 + 0.42 * Math.max(0, N.dot(SUN)) + 0.1 * N.y;
      what[i] = o.part !== 1 || o.bone !== undefined ? o.part : col.getX(i) < 0.45 ? 3 : rest.z > -0.28 && rest.z < 0.23 && rest.y > 0.33 && Math.abs(nor.y) <= 1 ? 2 : 1;
    }
    for (let t = 0; t < o.idx.length; t += 3) {
      const [a, b, c] = [o.idx[t], o.idx[t + 1], o.idx[t + 2]], X = (i: number) => at[i * 3], Y = (i: number) => at[i * 3 + 1], Z = (i: number) => at[i * 3 + 2], area = (X(b) - X(a)) * (Y(c) - Y(a)) - (X(c) - X(a)) * (Y(b) - Y(a)); if (Math.abs(area) < 1e-6) continue;
      for (let y = Math.max(0, Math.floor(Math.min(Y(a), Y(b), Y(c)))); y <= Math.min(H - 1, Math.max(Y(a), Y(b), Y(c))); y++) for (let x = Math.max(0, Math.floor(Math.min(X(a), X(b), X(c)))); x <= Math.min(W - 1, Math.max(X(a), X(b), X(c))); x++) {
        const px = x + 0.5, py = y + 0.5, u = ((X(b) - px) * (Y(c) - py) - (X(c) - px) * (Y(b) - py)) / area, v = ((X(c) - px) * (Y(a) - py) - (X(a) - px) * (Y(c) - py)) / area, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
        const z = u * Z(a) + v * Z(b) + w * Z(c), i = y * W + x; if (z <= depth[i]) continue;
        depth[i] = z; part[i] = what[u > v ? (u > w ? a : c) : v > w ? b : c]; light[i] = u * lit[a] + v * lit[b] + w * lit[c];
      }
    }
  }
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const count = new Array(8).fill(0); let sum = 0, all = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const k = (y * SS + j) * W + x * SS + i; if (part[k]) { count[part[k]]++; sum += light[k]; all++; } }
    if (all < (SS * SS) / 2) continue;
    const top = count[5] >= 5 ? 5 : count.indexOf(Math.max(...count));
    out[(Math.floor(cell / COLS) * CH + y) * COLS * CW + (cell % COLS) * CW + x] = top * 32 + Math.max(1, Math.min(31, Math.round((sum / all) * 31)));
  }
  // Where the crown, the eyes and the mouth are, and whether they can be seen
  const head = M[PIG_BONES.indexOf('head')], mark = (v: THREE.Vector3) => { const [x, y, z] = spot(v.clone().applyMatrix4(head)), i = Math.round(y) * W + Math.round(x); return [Math.round(x / SS - AX), Math.round(y / SS - AY), z > (depth[i] ?? -1e9) - 0.05 ? 1 : 0]; };
  spots.push([pig.crown, pig.eyes, pig.eyes.clone().setX(-pig.eyes.x), pig.mouth].flatMap(mark));
});
const cv = createCanvas(COLS * CW, rows * CH), c = cv.getContext('2d'), im = c.createImageData(cv.width, cv.height); out.forEach((v, i) => { if (v) im.data.set([v, v, v, 255], i * 4); }); c.putImageData(im, 0, 0);
writeFileSync('src/art/guest-pig.png', cv.toBuffer('image/png'));
let at = 0; const anims = Object.fromEntries(ALL.map(([n, f]) => { const a = { at, frames: f.length }; at += f.length * 8; return [n, a]; }));
writeFileSync('src/art/pig.json', JSON.stringify({ cw: CW, ch: CH, ax: AX, ay: AY, cols: COLS, anims, spots }));
// Seen in colour, to look at
if (process.argv[2]) { const { ramp } = await import('../src/tint.js'), { PIG_SKIN } = await import('../shared/look.js'), R = [PIG_SKIN, PIG_SKIN, '#6d4c48', '#dd8793', '#1d1418'].map(ramp), v = createCanvas(cv.width * 2, cv.height * 2), q = createCanvas(cv.width, cv.height), d = q.getContext('2d'), e = d.createImageData(q.width, q.height); out.forEach((b, i) => e.data.set(b ? [...R[(b >> 5) - 1][b & 31], 255] : [111, 149, 80, 255], i * 4)); d.putImageData(e, 0, 0); const g = v.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(q, 0, 0, v.width, v.height); writeFileSync(process.argv[2], v.toBuffer('image/png')); }
