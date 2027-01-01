import { expect, it } from 'vitest';
import * as THREE from 'three';
import { heightAt } from '../shared/heights.js';
import { buildWorld, OX, OY } from '../shared/world.js';
import { box, Roofs, Skyline } from '../src/three/behind.js';
import { many, send, shareBones } from '../src/three/send.js';

const roofs = new Roofs(buildWorld().tiles), sky = new Skyline(roofs), eye = (x: number, y: number) => sky.from(x + OX, heightAt(x + OX, y + OY) + 2.2, y + OY);
const at = (x: number, y: number, r: number, high: number) => { const b = box(x + OX - r, y + OY - r, x + OX + r, y + OY + r, high); return sky.hides(b.x0, b.z0, b.x1, b.z1, b.top); };

it('the long block hides a low thing right behind it, but no tower, nothing before it and nothing beside it', () => {
  // From the car park in the south; the block stands between y 10 and 60
  eye(-120, 90); let hidden = 0; for (let y = -10; y > -60; y -= 10) hidden += Number(at(-128, y, 1, 1.5)); expect(hidden).toBeGreaterThan(0);
  for (let y = -10; y > -60; y -= 10) expect(at(-128, y, 1, 90)).toBe(false);
  expect(at(-122, 76, 1, 1)).toBe(false); expect(at(-120, 120, 1, 1)).toBe(false); expect(at(-120, 89, 30, 1)).toBe(false);
});
it('squares that are not ready yet hide nothing, and neither does a house one stands in', () => {
  const fresh = new Skyline(new Roofs(buildWorld().tiles)); expect(fresh.from(OX - 120, 400, OY + 90, 0)).toBe(true); expect(fresh.hides(OX - 129, OY - 31, OX - 127, OY - 29, 0)).toBe(false);
  let inside: [number, number] | null = null; for (let y = 8; y < 60 && !inside; y++) if (roofs.over(OX - 52, OY + y) > heightAt(OX - 52, OY + y)) inside = [-52, y]; expect(inside).not.toBeNull();
  eye(...inside!); expect(at(200, 200, 1, 0)).toBe(false);
});
it('only what changed is sent, and what has not gone yet is not forgotten', () => {
  const a = new THREE.BufferAttribute(new Float32Array(30), 3); expect(send(a, 10)).toBe(true); expect(send(a, 10)).toBe(false);
  a.setX(8, 5); expect(send(a, 10)).toBe(true); a.setX(1, 5); expect(send(a, 2)).toBe(true); const r = a.updateRanges[0]; expect(r.start).toBe(0); expect(r.start + r.count).toBe(30);
  a.clearUpdateRanges(); const v = a.version; a.setY(2, 1); send(a, 10); expect(a.version).toBe(v + 1); expect(a.updateRanges[0].start).toBe(7);
  const o = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.Material(), 4); many(o, 0); expect(o.visible).toBe(false); many(o, 2); expect(o.visible && o.count === 2).toBe(true);
});
it('clothes that were packed differently stay where they are on one skeleton', () => {
  const root = new THREE.Group(), a = new THREE.Bone(), b = new THREE.Bone(); a.position.set(0, 1, 0); b.position.set(0.3, 0.5, 0); a.add(b); root.add(a); root.updateMatrixWorld(true);
  const make = (pack: THREE.Matrix4) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0.2, 0.4, 0.1], 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 1, 0, 0], 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute([0.4, 0.6, 0, 0], 4)); const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()); root.add(m); m.bind(new THREE.Skeleton([a, b], [a, b].map((q) => q.matrixWorld.clone().invert().multiply(pack))), new THREE.Matrix4()); return m; };
  const one = make(new THREE.Matrix4()), two = make(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5).setPosition(0.1, 0.2, 0)); b.rotation.z = 0.7; a.rotation.y = 0.3; root.updateMatrixWorld(true);
  const where = (m: THREE.SkinnedMesh) => m.applyBoneTransform(0, new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position as THREE.BufferAttribute, 0)), before = [one, two].map(where);
  expect(shareBones(root)).toBe(1); expect(two.skeleton).toBe(one.skeleton); [one, two].map(where).forEach((p, i) => expect(p.distanceTo(before[i])).toBeLessThan(1e-5));
});
