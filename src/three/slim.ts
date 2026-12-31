/**
 * Shapes in less room, for phones. Which way a surface looks and its colour need a fraction of the bytes they are made with, and once the
 * graphics card has them the page needs only where the corners are: for the camera, which must not end up in anything (drawn.ts).
 */
import * as THREE from 'three';

let on = false;
/** For phones: they never get their graphics card back without starting anew, so nothing has to be kept for that. */
export const slimming = (yes: boolean) => { on = yes; };
interface Held { array: unknown; onUpload(f: () => void): unknown }
const sent = new WeakSet<object>(), let_ = new WeakSet<object>(), small = new WeakSet<THREE.BufferGeometry>();
const plain = (a: unknown): a is THREE.BufferAttribute => { const b = a as THREE.BufferAttribute & { isInterleavedBufferAttribute?: boolean; isInstancedBufferAttribute?: boolean } | undefined; return !!b && !b.isInterleavedBufferAttribute && !b.isInstancedBufferAttribute && b.usage === THREE.StaticDrawUsage && b.array instanceof Float32Array; };
/** Waits until the graphics card has it. */
function watch(o: Held) { o.onUpload(() => { sent.add(o); if (let_.has(o)) o.array = null; }); }
/** Three numbers of 0 to 1, or -1 to 1, in four places: the graphics card wants whole words. */
function pack(a: THREE.BufferAttribute, to: Int8Array | Uint16Array, most: number) {
  const f = a.array as Float32Array, n = a.count; for (let i = 0, j = 0; j < n * 4; i += 3, j += 4) { to[j] = Math.round(f[i] * most); to[j + 1] = Math.round(f[i + 1] * most); to[j + 2] = Math.round(f[i + 2] * most); }
  const b = new THREE.InterleavedBuffer(to, 4); watch(b); return new THREE.InterleavedBufferAttribute(b, 3, 0, true);
}
const packed = new WeakMap<THREE.BufferAttribute, THREE.InterleavedBufferAttribute>();
/** Everything that stands still in here, before it is shown for the first time. */
export function slim<O extends THREE.Object3D>(root: O): O {
  if (!on) return root;
  root.traverse((o) => {
    const m = o as THREE.Mesh, g = m.geometry; if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || small.has(g) || !g.attributes.position || Object.keys(g.morphAttributes).length) return; small.add(g);
    const { normal, color, uv } = g.attributes as Record<string, THREE.BufferAttribute | undefined>;
    if (plain(normal) && normal.itemSize === 3) g.setAttribute('normal', packed.get(normal) ?? keep(normal, pack(normal, new Int8Array(normal.count * 4), 127)));
    // Some lamps are brighter than white
    if (plain(color) && color.itemSize === 3) { const f = color.array as Float32Array; let ok = true; for (let i = 0; ok && i < f.length; i++) ok = f[i] >= 0 && f[i] <= 1; if (ok) g.setAttribute('color', packed.get(color) ?? keep(color, pack(color, new Uint16Array(color.count * 4), 65535))); }
    if (plain(uv)) watch(uv);
  });
  return root;
}
const keep = (from: THREE.BufferAttribute, to: THREE.InterleavedBufferAttribute) => { packed.set(from, to); return to; };
/** Nobody in the page reads these any more: they go as soon as the graphics card has them. */
export function shed(g: THREE.BufferGeometry) {
  if (!on || !small.has(g)) return;
  for (const n of ['normal', 'color', 'uv']) { const a = g.attributes[n] as (THREE.BufferAttribute & { data?: Held }) | undefined; if (!a || (!a.data && !plain(a))) continue; const h = (a.data ?? a) as Held; if (sent.has(h)) h.array = null; else let_.add(h); }
}
/** Everything in here, for what is never made simpler. */
export const shedAll = (root: THREE.Object3D) => { if (on) root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) shed(m.geometry); }); };
