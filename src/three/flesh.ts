/** One smooth skin over round pieces that hang on bones: Serdzho and the pig. */
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A round piece from a to b, in the pose the skin is made in: the number of its bone, two radii and a colour. */
export interface Bit { n: number; a: THREE.Vector3; b: THREE.Vector3; r0: number; r1: number; c: number }
const dist = (b: Bit, p: THREE.Vector3) => { const dx = b.b.x - b.a.x, dy = b.b.y - b.a.y, dz = b.b.z - b.a.z, l = dx * dx + dy * dy + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - b.a.x) * dx + (p.y - b.a.y) * dy + (p.z - b.a.z) * dz) / l)); return Math.hypot(p.x - b.a.x - dx * t, p.y - b.a.y - dy * t, p.z - b.a.z - dz * t) - b.r0 - (b.r1 - b.r0) * t; };
/** How far a point is from the skin, less than nothing inside. soft: over how many metres pieces melt into each other. */
export const surface = (bits: Bit[], soft = 0.034) => (p: THREE.Vector3) => { let d = 9; for (const b of bits) { const e = dist(b, p), h = Math.max(soft - Math.abs(d - e), 0) / soft; d = Math.min(d, e) - h * h * soft * 0.25; } return d; };

export async function grow(bits: Bit[], lo: THREE.Vector3, size: number[], step: number, tones: string[], pause: () => Promise<void>, soft = 0.034) {
    // Surface nets: a point in every cell the skin goes through
    const field = surface(bits, soft), nx = Math.ceil(size[0] / step), ny = Math.ceil(size[1] / step), nz = Math.ceil(size[2] / step), at = (i: number, j: number, k: number) => (k * (ny + 1) + j) * (nx + 1) + i, val = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)), P = V();
  // Only spots next to the skin matter. Within one step the distance changes by no more than `far`, so where the skin is many steps away, that many spots are on the same side and need no look
  const far = step * (1 + Math.max(...bits.map((b) => { const l = b.a.distanceTo(b.b); return l ? Math.abs(b.r1 - b.r0) / l : 0; })));
  for (let k = 0; k <= nz; k++) { await pause(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = field(P.set(lo.x + i * step, lo.y + j * step, lo.z + k * step)); let n = at(i, j, k); val[n] = v; for (let free = Math.floor(Math.abs(v) / far) - 2; free > 0 && i < nx; free--) { i++; val[++n] = v; } } }
  const cell = new Int32Array(val.length).fill(-1), pos: number[] = [], idx: number[] = [];
  const up = nx + 1, deep = up * (ny + 1);
  for (let k = 0; k < nz; k++) { await pause(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const o = at(i, j, k), out = val[o] > 0; if (val[o + 1] > 0 === out && val[o + up] > 0 === out && val[o + up + 1] > 0 === out && val[o + deep] > 0 === out && val[o + deep + 1] > 0 === out && val[o + deep + up] > 0 === out && val[o + deep + up + 1] > 0 === out) continue;
    let n = 0, sx = 0, sy = 0, sz = 0; const c = [val[o], val[o + 1], val[o + up], val[o + up + 1], val[o + deep], val[o + deep + 1], val[o + deep + up], val[o + deep + up + 1]];
    for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) if (!(a & s) && c[a] > 0 !== c[a | s] > 0) { const t = c[a] / (c[a] - c[a | s]); n++; sx += (a & 1) + (s === 1 ? t : 0); sy += ((a >> 1) & 1) + (s === 2 ? t : 0); sz += (a >> 2) + (s === 4 ? t : 0); }
    cell[at(i, j, k)] = pos.length / 3; pos.push(lo.x + (i + sx / n) * step, lo.y + (j + sy / n) * step, lo.z + (k + sz / n) * step);
  } }
  const face = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const v = val[at(i, j, k)] <= 0;
    if (v !== val[at(i + 1, j, k)] <= 0) face(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !v);
    if (v !== val[at(i, j + 1, k)] <= 0) face(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !v);
    if (v !== val[at(i, j, k + 1)] <= 0) face(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !v);
  }
  const g = new THREE.BufferGeometry(), n = pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), tone = tones.map((c) => new THREE.Color(c));
  for (let v = 0; v < n; v++) {
    if (v % 50 === 0) await pause();
    P.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); const e = 0.006, G = V(field(P.clone().add(V(e))) - field(P.clone().add(V(-e))), field(P.clone().add(V(0, e))) - field(P.clone().add(V(0, -e))), field(P.clone().add(V(0, 0, e))) - field(P.clone().add(V(0, 0, -e)))).normalize(); nor.set([G.x, G.y, G.z], v * 3);
    const w = new Map<number, number>(), c = new THREE.Color(0, 0, 0); let cs = 0;
    for (const b of bits) { const d = Math.max(0, dist(b, P)), q = Math.exp(-((d / (soft * 0.65)) ** 2)); w.set(b.n, Math.max(w.get(b.n) ?? 0, q)); const z = Math.exp(-(((d + (Math.sin(P.x * 90 + P.z * 60) + Math.sin(P.y * 110)) * 0.004) / 0.013) ** 2)) + 1e-9; c.r += tone[b.c].r * z; c.g += tone[b.c].g * z; c.b += tone[b.c].b * z; cs += z; }
    const best = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = best.reduce((s, b) => s + b[1], 0) || 1; best.forEach(([m, q], i) => { si[v * 4 + i] = m; sw[v * 4 + i] = q / sum; });
    col.set([c.r / cs, c.g / cs, c.b / cs], v * 3); uv.set([P.x * 1.7 + P.y * 2.1, P.z * 1.9 + P.y * 0.9], v * 2);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(idx);
  return g;
}
