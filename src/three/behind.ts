/**
 * What the houses hide is not sent to the graphics card. In a street that is two thirds of the town, and the picture stays the same.
 * For every direction around the eye it is known how high the houses reach into the sky, up to each distance; whatever stands farther away
 * and no higher than that cannot be seen. In doubt a thing is drawn: walls count as thinner and lower than they are.
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { GSP_HOUSES, GSP_ROW } from '../../shared/gsp.js';
import { heightOf, lookOf } from '../../shared/looks.js';
import { southLook, tallOf } from '../../shared/south-looks.js';
import { within } from '../../shared/solid.js';
import { BEYOND } from '../../shared/paunov.js';
import { SOUTH_BUILDINGS } from '../../shared/south.js';
import { STATION_ID } from '../../shared/station.js';
import { BUILDINGS, H, OX, OY, T, W, type Pt } from '../../shared/world.js';
import { HOUSE_ID } from '../../shared/greenhub.js';

const SIDE = 64, NONE = -1e6, RAYS = 512, BIN = 4, BINS = 64;
/** Drawn by hand and not as one block from the ground to the roof. */
const OWN = new Set([STATION_ID, HOUSE_ID, 'w37879846', 'premium', 'admiral', 'w1044334662', 'w1044334663', 'peach-front']);
interface Block { p: Pt[]; x0: number; y0: number; x1: number; y1: number; top: number }
const block = (q: Pt[], high: number): Block => { const p = q.map(([x, y]): Pt => [x + OX, y + OY]), xs = p.map((a) => a[0]), ys = p.map((a) => a[1]); return { p, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), top: Math.min(...p.map(([x, y]) => heightAt(x, y))) + high - 0.3 }; };

/** How high the houses are, for every square metre: only where they fill all the eight around it, too. */
export class Roofs {
  private by: Map<number, Block[]> | null = null; private raw = new Map<number, Float32Array | null>(); private made = new Map<number, Float32Array | null>();
  constructor(private tiles: ArrayLike<number>) {}
  private blocks(k: number) {
    if (!this.by) {
      const by = this.by = new Map<number, Block[]>(), put = (b: Block) => { for (let i = b.x0 >> 6; i <= b.x1 >> 6; i++) for (let j = b.y0 >> 6; j <= b.y1 >> 6; j++) { const n = i + 65536 * j, l = by.get(n); if (l) l.push(b); else by.set(n, [b]); } };
      for (const [q, l] of GSP_HOUSES) put(block(q, heightOf(l)));
      for (const [style, , p, id] of BUILDINGS) if (id !== GSP_ROW && !OWN.has(id ?? '') && !id?.startsWith('gtc-front')) put(block(p, heightOf(lookOf(id, style, p))));
      for (const [id, p] of BEYOND) if (!OWN.has(id)) put(block(p, heightOf(lookOf(id, 'house', p))));
      for (const [id, p] of SOUTH_BUILDINGS) if (!OWN.has(id)) put(block(p, tallOf(id, southLook(id, p))));
    }
    return this.by.get(k);
  }
  /** Every house on its own, from wall to wall. */
  private plain(i: number, j: number) {
    const k = i + 65536 * j; let s = this.raw.get(k); if (s !== undefined) return s; s = null;
    for (const b of this.blocks(k) ?? []) for (let y = Math.max(j * SIDE, Math.floor(b.y0)); y < Math.min(H, (j + 1) * SIDE, b.y1); y++) for (let x = Math.max(i * SIDE, Math.floor(b.x0)); x < Math.min(W, (i + 1) * SIDE, b.x1); x++) {
      if (this.tiles[y * W + x] !== T.Building || !within(x + 0.5, y + 0.5, b.p)) continue; s ??= new Float32Array(SIDE * SIDE).fill(NONE); const n = ((y & 63) << 6) | (x & 63); s[n] = Math.max(s[n], b.top);
    }
    this.raw.set(k, s); return s;
  }
  /** Whether a square is ready; null when no house stands there. */
  ready(i: number, j: number) { return this.made.get(i + 65536 * j); }
  make(i: number, j: number) {
    const k = i + 65536 * j, has = this.made.get(k); if (has !== undefined) return has; const me = i < 0 || j < 0 ? null : this.plain(i, j); if (!me) { this.made.set(k, null); return null; }
    const out = new Float32Array(SIDE * SIDE).fill(NONE), at = (x: number, y: number) => { const s = x >= 0 && x < SIDE && y >= 0 && y < SIDE ? me : this.plain(i + (x >> 6), j + (y >> 6)); return s ? s[((y & 63) << 6) | (x & 63)] : NONE; };
    for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) { let h = me[(y << 6) | x]; for (let b = -1; b < 2 && h > NONE; b++) for (let a = -1; a < 2; a++) h = Math.min(h, at(x + a, y + b)); out[(y << 6) | x] = h; }
    this.made.set(k, out); return out;
  }
  /** The roof over this spot, or far below everything. */
  over(x: number, y: number) { const s = x < 0 || y < 0 || x >= W || y >= H ? null : this.plain(x >> 6, y >> 6); return s ? s[((Math.floor(y) & 63) << 6) | (Math.floor(x) & 63)] : NONE; }
}

const DX = Float32Array.from({ length: RAYS }, (_, i) => Math.cos((i / RAYS) * 2 * Math.PI)), DZ = Float32Array.from({ length: RAYS }, (_, i) => Math.sin((i / RAYS) * 2 * Math.PI));
/** The line of the roofs against the sky, seen from one spot: for each direction and each distance, how steeply one has to look up to see past all houses before it. */
export class Skyline {
  private line = new Float32Array(RAYS * BINS); private x = 0; private y = 0; private z = 0; private ok = false; /** Counts how often it was looked at anew. */ turn = 0;
  constructor(readonly roofs: Roofs) {}
  /** fresh: how many squares may be worked out for the first time; those not ready yet hide nothing. Returns whether some are missing. */
  from(x: number, y: number, z: number, fresh = Infinity) {
    this.turn++; this.x = x; this.y = y; this.z = z; this.ok = this.roofs.over(x, z) < y; if (!this.ok) return false; // inside of a house
    const R = BIN * (BINS - 1), i0 = Math.max(0, Math.floor((x - R) / SIDE)), j0 = Math.max(0, Math.floor((z - R) / SIDE)), n = Math.floor((x + R) / SIDE) - i0 + 1, m = Math.floor((z + R) / SIDE) - j0 + 1, near: (Float32Array | null)[] = []; let missing = false;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let s = this.roofs.ready(i0 + i, j0 + j); if (s === undefined) { if (fresh > 0) { fresh--; s = this.roofs.make(i0 + i, j0 + j); } else missing = true; } near.push(s ?? null); }
    const line = this.line;
    for (let r = 0; r < RAYS; r++) {
      const dx = DX[r], dz = DZ[r]; let best = NONE, d = 1, at = r * BINS; line[at++] = NONE;
      for (let k = 1; k < BINS; k++) {
        const end = k * BIN, step = end > 96 ? 2 : 1;
        for (; d <= end - 1; d += step) {
          const px = x + dx * d, pz = z + dz * d; if (px < 0 || pz < 0) continue; const s = near[((pz >> 6) - j0) * n + (px >> 6) - i0]; if (!s) continue; const h = s[((pz & 63) << 6) | (px & 63)]; if (h === NONE) continue;
          const up = h - y, a = up > 0 ? up / (d + 1) : up / Math.max(1, d - 1); if (a > best) best = a;
        }
        line[at++] = best;
      }
    }
    return missing;
  }
  /** Is all of this box behind houses? top: its highest point above the sea. */
  hides(x0: number, z0: number, x1: number, z1: number, top: number) {
    if (!this.ok) return false; const { x, z } = this, nx = Math.max(x0 - x, 0, x - x1), nz = Math.max(z0 - z, 0, z - z1), near = Math.hypot(nx, nz); if (near < BIN) return false;
    const far = Math.hypot(Math.max(x - x0, x1 - x), Math.max(z - z0, z1 - z)), up = top - this.y, a = up / (up > 0 ? near : far) + 0.004, k = Math.min(BINS - 1, Math.floor(near / BIN));
    const s = RAYS / (2 * Math.PI), line = this.line, cx = (x0 + x1) / 2 - x, cz = (z0 + z1) / 2 - z, mid = Math.atan2(cz, cx), middle = Math.round(mid * s);
    if (line[(middle & (RAYS - 1)) * BINS + k] <= a) return false; // most things: seen right through the middle
    const round = Math.hypot(x1 - x0, z1 - z0) / 2, away = Math.hypot(cx, cz);
    if (round < away * 0.2) { const w = (round / away) * 1.01; for (let r = Math.floor((mid - w) * s), e = Math.ceil((mid + w) * s); r <= e; r++) if (line[(r & (RAYS - 1)) * BINS + k] <= a) return false; return true; }
    let lo = 0, hi = 0;
    for (let c = 0; c < 4; c++) { let t = Math.atan2((c & 1 ? z1 : z0) - z, (c & 2 ? x1 : x0) - x) - mid; if (t > Math.PI) t -= 2 * Math.PI; else if (t < -Math.PI) t += 2 * Math.PI; if (t < lo) lo = t; else if (t > hi) hi = t; }
    for (let r = Math.floor((mid + lo) * s), e = Math.ceil((mid + hi) * s); r <= e; r++) if (line[(r & (RAYS - 1)) * BINS + k] <= a) return false;
    return true;
  }
}

interface Thing { o: THREE.Object3D & { behind?: boolean; /** where it is in the hilly town and how big, worked out once; then where it stood at that time */ ball?: number[] }; x0: number; z0: number; x1: number; z1: number; top: number }
/** A box on the ground with the height of its highest point, wherever the land is highest under it. */
export function box(x0: number, z0: number, x1: number, z1: number, high: number) {
  let up = -Infinity; const n = Math.min(24, Math.ceil((x1 - x0) / 6) + 1), m = Math.min(24, Math.ceil((z1 - z0) / 6) + 1); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) up = Math.max(up, heightAt(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * j) / m));
  return { x0: x0 - 0.4, z0: z0 - 0.4, x1: x1 + 0.4, z1: z1 + 0.4, top: up + high + 0.6 };
}
/** The eye of the game: shadows, reflections and the wide map see other things than the player. */
const EYE = { on: false }, LIGHTS = new WeakSet<THREE.Frustum>();
{ const F = THREE.Frustum.prototype, old = F.intersectsObject; F.intersectsObject = function (o) {
    const t = o as Thing['o']; if (EYE.on && t.behind && !LIGHTS.has(this)) return false; const b = t.ball; if (!b) return old.call(this, o);
    const e = o.matrixWorld.elements; if (e[12] !== b[4] || e[13] !== b[5] || e[14] !== b[6] || e[0] !== b[7] || e[5] !== b[8]) return old.call(this, o); // it does move
    for (let i = 0; i < 6; i++) { const { normal: n, constant } = this.planes[i]; if (n.x * b[0] + n.y * b[1] + n.z * b[2] + constant < -b[3]) return false; } return true;
  }; }
/** Called before the scene is drawn. mine: it is the eye of the player. */
export const through = (mine: boolean) => { EYE.on = mine; };
export const light = (l: THREE.DirectionalLight) => { LIGHTS.add(l.shadow.getFrustum()); };

export class Behind {
  readonly sky: Skyline; private all: Thing[] = []; private at = new THREE.Vector3(1e9, 0, 0); private more = false; private others: (() => void)[] = [];
  constructor(tiles: ArrayLike<number>) { this.sky = new Skyline(new Roofs(tiles)); }
  /** Everything in root stands still. */
  add(root: THREE.Object3D) {
    const b = new THREE.Box3(), ball = new THREE.Sphere();
    root.traverse((o) => {
      const m = o as THREE.InstancedMesh; if (!m.isMesh || !m.frustumCulled || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || !m.geometry.attributes.position) return;
      if (m.isInstancedMesh) { if (!m.boundingBox) m.computeBoundingBox(); b.copy(m.boundingBox!); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.copy(m.geometry.boundingBox!); }
      if (m.isInstancedMesh && !m.boundingSphere) m.computeBoundingSphere(); if (!m.isInstancedMesh && !m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      const q = ball.copy((m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere)!).applyMatrix4(m.matrixWorld), e = m.matrixWorld.elements; if (q.radius < 1e4 && !(m as unknown as THREE.BatchedMesh).isBatchedMesh) (o as Thing['o']).ball = [q.center.x, q.center.y + heightAt(q.center.x, q.center.z), q.center.z, q.radius + Math.min(30, q.radius * 0.2), e[12], e[13], e[14], e[0], e[5]];
      b.applyMatrix4(m.matrixWorld); if (b.isEmpty() || b.max.x - b.min.x > 300 || b.max.z - b.min.z > 300) return; this.all.push({ o, ...box(b.min.x, b.min.z, b.max.x, b.max.z, b.max.y) });
    });
    this.at.x = 1e9;
  }
  drop(root: THREE.Object3D) { const own = new Set<THREE.Object3D>(); root.traverse((o) => own.add(o)); this.all = this.all.filter((t) => !own.has(t.o)); }
  /** Somebody else who wants to know when the eye has moved on. */
  also(f: () => void) { this.others.push(f); }
  /** Once per picture, before it is drawn. */
  look(eye: THREE.Vector3) {
    if (!this.more && eye.distanceToSquared(this.at) < 0.2) return; /* walls count as a metre thinner than they are, so this much does not matter */ this.at.copy(eye); this.more = this.sky.from(eye.x, eye.y, eye.z, 3);
    for (const t of this.all) t.o.behind = this.sky.hides(t.x0, t.z0, t.x1, t.z1, t.top); for (const f of this.others) f();
  }
  /** How many things are hidden now. */
  get out() { return this.all.reduce((n, t) => n + Number(!!t.o.behind), 0); }
}
