/**
 * Nothing is drawn finer than one can see. Beside the page, every shape gets simpler versions; each picture takes the simplest one that is
 * less than a pixel off at that distance. The corners stay where they are on the graphics card: only the list of triangles grows.
 */
import * as THREE from 'three';
import { heightAt } from '../../shared/heights.js';
import { shed } from './slim.js';
import { ERRORS, type Job, type Lean } from './lean-shape.js';

interface Kept { parts: [number, number][] }
const done = new WeakMap<THREE.BufferGeometry, Kept>(), touched = new WeakSet<THREE.BufferGeometry>(), twins = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>(), asked = new WeakSet<THREE.BufferGeometry>();
/** Metres that one pixel covers at one metre from the eye; how rough shadows may be; set for every picture. */
export const SIGHT = { pixel: 0.0008, shadow: 0.03, eye: new THREE.Vector3() };
/** Pixels it may be off. */
const OFF = 0.85, LEAST = 240;

const queue: { g: THREE.BufferGeometry; at: number[] | null; weld: boolean; worth: number; unit: number }[] = []; let worker: Worker | null = null, busy = false, dead = false, waiting: THREE.BufferGeometry | null = null;
/** Drops the worker once all is done, and takes the next shape otherwise. */
function next() {
  if (busy || dead || !going) return; const q = queue.shift(); if (!q) { worker?.terminate(); worker = null; return; }
  const list = (name: string) => { const a = q.g.attributes[name] as THREE.BufferAttribute | undefined; if (!a) return null; if (a.array instanceof Float32Array && !(a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return a.array.slice(0, a.count * a.itemSize); const out = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k); return out; };
  const pos = list('position'); if (!pos?.length || !q.g.index || ['normal', 'uv', 'color'].some((n) => q.g.attributes[n] && !(q.g.attributes[n] as THREE.BufferAttribute).array)) { shed(q.g); return next(); }
  busy = true; waiting = q.g; const job: Job = { id: 0, index: Uint32Array.from(q.g.index.array), pos, nor: list('normal'), uv: list('uv'), col: list('color'), at: q.at, weld: q.weld, unit: q.unit };
  if (!worker) {
    worker = new Worker(new URL('./lean.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<Lean>) => { arrived = e.data; };
    worker.onerror = () => { dead = true; busy = false; }; // then everything is drawn in full
  }
  worker.postMessage(job, [job.index, job.pos, job.nor, job.uv, job.col].flatMap((a) => (a ? [a.buffer as ArrayBuffer] : [])));
}
let arrived: Lean | null = null, going = false;
/** Once per picture: takes over at most one finished shape. */
export function tend() {
  going = true; if (arrived && waiting) {
    const { index, parts } = arrived, g = waiting; arrived = null; waiting = null; busy = false;
    if (!touched.has(g) && parts.some((p) => p[1] < parts[0][1])) { const big = (g.attributes.position as THREE.BufferAttribute).count > 65535; g.setIndex(new THREE.BufferAttribute(big ? index : Uint16Array.from(index), 1)); g.setDrawRange(...parts[0]); done.set(g, { parts }); }
    shed(g);
  }
  if (!busy) next();
}
/** Before anybody changes the triangles of a shape: from now on it is always drawn in full. */
export function plain(g: THREE.BufferGeometry) { touched.add(g); const k = done.get(g); if (k) k.parts = k.parts.map(() => k.parts[0]); }
/** What is left to do, for measurements. */
export const undone = () => queue.length + Number(busy);

const level = (g: THREE.BufferGeometry, off: number) => { const k = done.get(g); if (!k) return; let n = 0; while (n < ERRORS.length && ERRORS[n] <= off) n++; const p = k.parts[n]; g.drawRange.start = p[0]; g.drawRange.count = p[1]; }, full = (g: THREE.BufferGeometry) => { const k = done.get(g); if (k) { g.drawRange.start = k.parts[0][0]; g.drawRange.count = k.parts[0][1]; } };
const c = new THREE.Vector3(), M = new THREE.Matrix4();
/** Copies may be bigger than their model, and so are its flaws. */
function largest(i: THREE.InstancedMesh) { let s = 0; for (let k = 0; k < i.count; k++) { i.getMatrixAt(k, M); s = Math.max(s, M.getMaxScaleOnAxis()); } return (s || 1) * i.matrixWorld.getMaxScaleOnAxis(); }
/** How far the nearest part of it is from the eye. */
function near(o: THREE.Mesh) {
  const u = o.userData as { lean?: [number, number, number, number] }; let s = u.lean;
  if (!s) { const i = o as THREE.InstancedMesh; if (i.isInstancedMesh && !i.boundingSphere) i.computeBoundingSphere(); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = (i.isInstancedMesh ? i.boundingSphere : o.geometry.boundingSphere)!; c.copy(b.center).applyMatrix4(o.matrixWorld); s = u.lean = [c.x, c.y + heightAt(c.x, c.z), c.z, b.radius * o.matrixWorld.getMaxScaleOnAxis()]; }
  return Math.max(0, Math.hypot(s[0] - SIGHT.eye.x, s[1] - SIGHT.eye.y, s[2] - SIGHT.eye.z) - s[3]);
}
/** Everything in root that stands still. */
export function lean(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || Array.isArray(m.material)) return; const g = m.geometry, mat = m.material, i = m as THREE.InstancedMesh, many = i.isInstancedMesh ? i.count : 1;
    if (!g.index || g.drawRange.count !== Infinity || g.groups.length || mat.alphaTest > 0 || mat.alphaToCoverage || g.index.count / 3 < (many > 8 ? 40 : LEAST)) { if (!asked.has(g)) { asked.add(g); shed(g); } return; }
    ask(g, i.isInstancedMesh ? null : [...m.matrixWorld.elements], true, (g.index.count / 3) * many, i.isInstancedMesh ? largest(i) : m.matrixWorld.getMaxScaleOnAxis()); hook(m, () => near(m));
  });
}
function ask(g: THREE.BufferGeometry, at: number[] | null, weld: boolean, worth: number, unit = 1) { if (asked.has(g)) { const q = queue.find((o) => o.g === g); if (q) q.unit = Math.max(q.unit, unit); return; } asked.add(g); let k = queue.length; while (k && queue[k - 1].worth < worth) k--; queue.splice(k, 0, { g, at, weld, worth, unit }); }
function hook(m: THREE.Mesh, dist: () => number) {
  const g = m.geometry; m.onBeforeRender = () => level(g, dist() * SIGHT.pixel * OFF); m.onAfterRender = () => full(g); m.onBeforeShadow = () => level(g, SIGHT.shadow); m.onAfterShadow = () => full(g);
}
/** Somebody or something that moves: `dist` says how far it is now. */
export function leanMoving(root: THREE.Object3D, dist: () => number, unit: (m: THREE.Mesh) => number = () => 1) {
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry.index || Array.isArray(m.material) || m.material.alphaTest > 0 || m.material.alphaToCoverage || m.geometry.index.count < 900) return;
    // Clothes are cut from the models, so those keep their own list of triangles
    let t = twins.get(m.geometry); if (!t) { t = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(m.geometry.attributes)) t.setAttribute(n, a); t.setIndex(m.geometry.index); t.boundingSphere = m.geometry.boundingSphere; twins.set(m.geometry, t); twins.set(t, t); } m.geometry = t;
    ask(m.geometry, null, false, m.geometry.index!.count * 4, unit(m)); hook(m, dist); });
}
