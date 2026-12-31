/**
 * What is really drawn around the player, for the camera: awnings, canopies, balconies, eaves, furniture, whatever anybody builds next.
 * The triangles of everything that stands still are sorted into squares of the map, a little in every picture and the nearest first.
 * Heights are those of the world: every corner is lifted by the ground below it, like the graphics card does it (land.ts).
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';

/** Metres: a square, how far around the player shapes are read, and how high above the ground the camera can get. */
const CELL = 2, REACH = 45, HIGH = 11, LOW = 0.25;
/** Thinner than this, like wires and bars, nobody sees the camera pass through. Bigger than that both ways and it hides the player. */
const THIN = 0.06, WIDE = 0.4;
/** Room between the camera and any surface. */
const ROOM = 0.16;
/** Half as wide as the middle of a body, and between which heights it must not be in anything; lower things are for the feet. */
const BODY = 0.17, KNEE = 0.45, CHEST = 1.45;
/** Triangles it may remember before it starts anew, and how far one must have come for that. */
const MANY = 120_000, AWAY = 110;
const key = (i: number, j: number) => i + 65536 * j;

export class Drawn {
  /** nine numbers each */ private at = new Float32Array(9 * 4096); private wide: boolean[] = []; private n = 0;
  private grid = new Map<number, number[]>(); private known = new WeakSet<THREE.Object3D>(); private todo: { m: THREE.Mesh; d: number }[] = []; private work: Generator<void> | null = null; private count = 0;
  private stamp: number[] = []; private turn = 0; private now: { t: number; room: number }[] = [];
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private p = new THREE.Vector3(); private q = new THREE.Vector3(); private tri = new THREE.Triangle(); private ray = new THREE.Ray();

  /** roots: everything that stands still. */
  constructor(private roots: () => THREE.Object3D[]) {}
  get size() { return this.n; }
  /** Nothing left to read around here. */
  get ready() { return !this.work && !this.todo.length && this.count > 1; }

  private close = false;
  /** Once per picture: goes on reading for so many ms; longer while something right beside the player is still unknown. */
  tend(x: number, z: number, ms = this.close ? 3 : 1) {
    if (this.count++ % 40 === 0) this.find(x, z);
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (!this.work) { const next = this.todo.shift(); if (!next) { this.close = false; return; } this.close = next.d < 6; this.work = this.read(next.m); }
      if (this.work.next().done) this.work = null;
    }
  }
  private from: { x: number; z: number } | null = null;
  private find(x: number, z: number) {
    // Whoever crosses the town leaves what was read behind, or it would grow with every street
    this.from ??= { x, z }; if (this.n > MANY && Math.hypot(x - this.from.x, z - this.from.z) > AWAY && !this.work) { this.from = { x, z }; this.at = new Float32Array(9 * 4096); this.wide = []; this.stamp = []; this.n = 0; this.now.length = 0; this.grid.clear(); this.known = new WeakSet(); this.todo = []; this.close = true; }
    const s = new THREE.Sphere(), look = (o: THREE.Object3D) => {
      if (!o.visible || o.userData.moves) return; for (const c of o.children) look(c);
      const m = o as THREE.Mesh, i = o as THREE.InstancedMesh; if (!m.isMesh || this.known.has(m) || (o as THREE.SkinnedMesh).isSkinnedMesh || Array.isArray(m.material)) return;
      const q = m.material; if (q.transparent || q.alphaTest > 0 || q.alphaToCoverage || !m.geometry.attributes.position) { this.known.add(m); return; } // glass, leaves, bars on a picture
      if (i.isInstancedMesh) { if (!i.boundingSphere) i.computeBoundingSphere(); s.copy(i.boundingSphere!); } else { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); s.copy(m.geometry.boundingSphere!); }
      s.applyMatrix4(m.matrixWorld); const d = Math.hypot(s.center.x - x, s.center.z - z) - s.radius; if (d > REACH) return;
      this.known.add(m); this.todo.push({ m, d });
    };
    for (const r of this.roots()) look(r); this.todo.sort((a, b) => a.d - b.d);
  }
  private *read(m: THREE.Mesh): Generator<void> {
    const g = m.geometry, p = g.attributes.position, ix = g.index?.array, from = g.index && Number.isFinite(g.drawRange.count) ? g.drawRange.start : 0, to = g.index ? Math.min(g.index.count, from + g.drawRange.count) : p.count, i = m as THREE.InstancedMesh, times = i.isInstancedMesh ? i.count : 1, M = new THREE.Matrix4(), corner = [this.a, this.b, this.c]; let n = 0;
    for (let k = 0; k < times; k++) {
      if (i.isInstancedMesh) { i.getMatrixAt(k, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld);
      for (let t = from; t + 2 < to; t += 3) {
        corner.forEach((v, e) => v.fromBufferAttribute(p, ix ? ix[t + e] : t + e).applyMatrix4(M)); this.add(); if (++n % 200 === 0) yield;
      }
    }
  }
  private add() {
    const { a, b, c } = this; if (Math.min(a.y, b.y, c.y) > HIGH || Math.max(a.y, b.y, c.y) < LOW) return;
    const long = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), area = this.p.subVectors(b, a).cross(this.q.subVectors(c, a)).length() / 2, slim = (2 * area) / (long || 1); if (slim < THIN) return;
    for (const v of [a, b, c]) v.y += heightAt(v.x, v.z);
    const t = this.n++; if (t * 9 + 9 > this.at.length) { const more = new Float32Array(this.at.length * 2); more.set(this.at); this.at = more; }
    a.toArray(this.at, t * 9); b.toArray(this.at, t * 9 + 3); c.toArray(this.at, t * 9 + 6); this.wide.push(slim >= WIDE); this.stamp.push(0);
    // Into every square it crosses
    for (let i = Math.floor(Math.min(a.x, b.x, c.x) / CELL); i <= Math.floor(Math.max(a.x, b.x, c.x) / CELL); i++) for (let j = Math.floor(Math.min(a.z, b.z, c.z) / CELL); j <= Math.floor(Math.max(a.z, b.z, c.z) / CELL); j++) {
      if (!this.crosses(i * CELL, j * CELL)) continue; const k = key(i, j), l = this.grid.get(k); if (l) l.push(t); else this.grid.set(k, [t]);
    }
  }
  /** Seen from above: is no edge of the triangle between it and this square? */
  private crosses(x: number, z: number) {
    const v = [this.a, this.b, this.c];
    for (let e = 0; e < 3; e++) {
      const p = v[e], q = v[(e + 1) % 3], r = v[(e + 2) % 3], ex = p.z - q.z, ez = q.x - p.x, s = (r.x - p.x) * ex + (r.z - p.z) * ez; let less = 0, more = 0;
      for (const [cx, cz] of [[x, z], [x + CELL, z], [x, z + CELL], [x + CELL, z + CELL]]) { const w = (cx - p.x) * ex + (cz - p.z) * ez; if (w < 0) less++; else if (w > 0) more++; }
      if (s > 1e-6 ? less === 4 : s < -1e-6 ? more === 4 : less === 4 || more === 4) return false;
    }
    return true;
  }
  private load(t: number) { const { a, b, c } = this.tri; a.fromArray(this.at, t * 9); b.fromArray(this.at, t * 9 + 3); c.fromArray(this.at, t * 9 + 6); return this.tri; }

  /** Looks up what is near the line from the head to where the camera wants to be. What the head touches gets less room. */
  around(head: THREE.Vector3, to: THREE.Vector3) {
    const pad = 0.6, turn = ++this.turn, at = this.at, lo = this.p.copy(head).min(to).subScalar(pad), hi = this.q.copy(head).max(to).addScalar(pad), x0 = lo.x, x1 = hi.x, y0 = lo.y, y1 = hi.y, z0 = lo.z, z1 = hi.z, dx = to.x - head.x, dz = to.z - head.z, l2 = dx * dx + dz * dz || 1; this.now.length = 0;
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const mx = (i + 0.5) * CELL - head.x, mz = (j + 0.5) * CELL - head.z, k = Math.max(0, Math.min(1, (mx * dx + mz * dz) / l2)); if (Math.hypot(mx - dx * k, mz - dz * k) > CELL * 0.71 + pad) continue;
      for (const t of this.grid.get(key(i, j)) ?? []) {
        if (this.stamp[t] === turn) continue; this.stamp[t] = turn; const o = t * 9;
        if (Math.min(at[o], at[o + 3], at[o + 6]) > x1 || Math.max(at[o], at[o + 3], at[o + 6]) < x0 || Math.min(at[o + 1], at[o + 4], at[o + 7]) > y1 || Math.max(at[o + 1], at[o + 4], at[o + 7]) < y0 || Math.min(at[o + 2], at[o + 5], at[o + 8]) > z1 || Math.max(at[o + 2], at[o + 5], at[o + 8]) < z0) continue;
        this.now.push({ t, room: Math.min(ROOM, this.load(t).closestPointToPoint(head, this.a).distanceTo(head) - 0.02) });
      }
    }
  }
  /** How far one gets from a spot that way before something hides it; most: no farther than that. */
  free(from: THREE.Vector3, dir: THREE.Vector3, most: number) {
    this.ray.set(from, dir); for (const { t } of this.now) { if (!this.wide[t]) continue; const { a, b, c } = this.load(t), hit = this.ray.intersectTriangle(a, b, c, false, this.a); if (hit) most = Math.min(most, hit.distanceTo(from)); } return most;
  }
  /** Is a surface too close to the camera here? */
  touches(p: THREE.Vector3) {
    const at = this.at;
    for (const { t, room } of this.now) {
      if (room <= 0) continue; const o = t * 9; if (Math.min(at[o + 1], at[o + 4], at[o + 7]) > p.y + room || Math.max(at[o + 1], at[o + 4], at[o + 7]) < p.y - room || Math.min(at[o], at[o + 3], at[o + 6]) > p.x + room || Math.max(at[o], at[o + 3], at[o + 6]) < p.x - room || Math.min(at[o + 2], at[o + 5], at[o + 8]) > p.z + room || Math.max(at[o + 2], at[o + 5], at[o + 8]) < p.z - room) continue;
      if (this.load(t).closestPointToPoint(p, this.a).distanceToSquared(p) < room * room) return true;
    }
    return false;
  }

  /** How a body at this spot gets out of what it is in: which way and how far, or null when it is in nothing. up: the height of its floor. */
  sunk(x: number, z: number, up: number): { x: number; z: number; deep: number } | null {
    const at = this.at, r = BODY, lo = up + KNEE, hi = up + CHEST; let best: { x: number; z: number; deep: number } | null = null; const turn = ++this.turn;
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const t of this.grid.get(key(i, j)) ?? []) {
      if (this.stamp[t] === turn) continue; this.stamp[t] = turn; const o = t * 9;
      if (Math.min(at[o], at[o + 3], at[o + 6]) > x + r || Math.max(at[o], at[o + 3], at[o + 6]) < x - r || Math.min(at[o + 2], at[o + 5], at[o + 8]) > z + r || Math.max(at[o + 2], at[o + 5], at[o + 8]) < z - r || Math.min(at[o + 1], at[o + 4], at[o + 7]) > hi || Math.max(at[o + 1], at[o + 4], at[o + 7]) < lo) continue;
      this.load(t); for (let y = lo; y <= hi + 1e-6; y += (hi - lo) / 4) {
        const q = this.tri.closestPointToPoint(this.p.set(x, y, z), this.q), dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (Math.abs(q.y - y) > 0.13 || d >= r || (best && r - d <= best.deep)) continue;
        if (d > 1e-5) best = { x: dx / d, z: dz / d, deep: r - d }; else { const n = this.tri.getNormal(this.a), l = Math.hypot(n.x, n.z); if (l > 1e-3) best = { x: n.x / l, z: n.z / l, deep: r }; }
      }
    }
    return best;
  }
  /** A step from one spot to another, along whatever is drawn there. Whoever is in something already may walk on, or nobody would get out. */
  step(ox: number, oz: number, x: number, z: number, floor: (x: number, z: number) => number, free: (x: number, z: number) => boolean) {
    // A sprint frame may cross both sides of a thin railing. Sample at most one body radius apart.
    const count = Math.ceil(Math.hypot(x - ox, z - oz) / BODY);
    if (count <= 1) return this.advance(ox, oz, x, z, floor, free);
    const dx = (x - ox) / count, dz = (z - oz) / count;
    let p = { x: ox, y: oz };
    for (let i = 0; i < count; i++) {
      const next = this.advance(p.x, p.y, p.x + dx, p.y + dz, floor, free);
      if ((next.x === p.x && next.y === p.y) || !free(next.x, next.y)) break;
      p = next;
    }
    return p;
  }
  private advance(ox: number, oz: number, x: number, z: number, floor: (x: number, z: number) => number, free: (x: number, z: number) => boolean): { x: number; y: number } {
    if (!this.sunk(x, z, floor(x, z)) || this.sunk(ox, oz, floor(ox, oz))) return { x, y: z };
    let nx = x, nz = z; for (let i = 0; i < 5; i++) { const s = this.sunk(nx, nz, floor(nx, nz)); if (!s) return Math.hypot(nx - ox, nz - oz) <= Math.hypot(x - ox, z - oz) + 0.05 && free(nx, nz) ? { x: nx, y: nz } : { x: ox, y: oz }; nx += s.x * (s.deep + 1e-3); nz += s.z * (s.deep + 1e-3); }
    return { x: ox, y: oz };
  }
}
