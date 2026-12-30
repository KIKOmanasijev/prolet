/** Trees, bushes and the grass around your feet. */
import { stature } from '../../shared/footprints.js';
export { stature };
import * as THREE from 'three';
import { idx, inMap, rng, T, type Prop, type World } from '../../shared/world.js';
import { GREEN } from '../../shared/paunov.js';
import { BALL, BIRCH, CHESTNUT, WILLOW } from '../../shared/trees.js';
import { breath, drawn, surface } from './assets.js';
import { Shape, type V3 } from './shape.js';
import { WIDE } from './farsun.js';

export const wind = { value: 0 };
/** Leaves move a little, more at the top of a crown. */
function sway(m: THREE.Material, much: number) {
  m.onBeforeCompile = (s) => {
    s.uniforms.wind = wind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
        vec4 at = instanceMatrix * vec4(transformed, 1.); float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .4;
        transformed.xz += ${much.toFixed(3)} * transformed.y * vec2(sin(wind * 1.3 + ph + at.y * .8), cos(wind * 1.1 + ph + at.x * .9));
      #endif
      #include <project_vertex>`);
  };
  return m;
}

/** A twig full of leaves, bright and dark ones over each other. */
const leaves = (needles: boolean, hue: number, fine: boolean) => drawn(fine ? 1024 : 512, fine ? 1024 : 512, (c) => {
  const r = rng(needles ? 5 : 9); if (fine) c.scale(2, 2);
  c.clearRect(0, 0, 512, 512);
  if (needles) {
    for (let k = 0; k < 7; k++) { const y = 60 + k * 62, w = 235 - k * 6; c.strokeStyle = '#4a3a28'; c.lineWidth = 6; c.beginPath(); c.moveTo(256 - w, y + 30); c.quadraticCurveTo(256, y - 30, 256 + w, y + 30); c.stroke();
      for (let i = 0; i < 1050; i++) { const t = r() * 2 - 1, x = 256 + t * w, Y = y + 30 - (1 - t * t) * 30; c.strokeStyle = `hsl(${hue + r() * 26},${28 + r() * 18}%,${14 + r() * 20}%)`; c.lineWidth = 2.6 + r() * 1.6; c.beginPath(); c.moveTo(x, Y); c.lineTo(x + (r() - 0.5) * 34 + t * 14, Y + (r() - 0.36) * (50 + r() * 46)); c.stroke(); } }
    return;
  }
  // Twigs first, then leaves from the dark inside to the bright outside; each has a rib, and one half turned to the light
  c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 120 + r() * 100; c.strokeStyle = '#3b2f22'; c.lineWidth = 1.5 + r() * 2; c.beginPath(); c.moveTo(256 + Math.cos(a) * 20, 256 + Math.sin(a) * 20); c.quadraticCurveTo(256 + Math.cos(a + 0.4) * d * 0.5, 256 + Math.sin(a + 0.4) * d * 0.5, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d); c.stroke(); }
  const all = 1500; for (let i = 0; i < all; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 232 * (0.66 + 0.2 * Math.sin(a * 5 + 1) + 0.14 * Math.sin(a * 11 + 2)), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, s = 6.5 + r() * 7, t = i / all, w = 0.6 + r() * 0.4, old = r() < 0.05;
    c.save(); c.translate(x, y); c.rotate(r() * 7); c.scale(w, 1);
    const l = 11 + t * t * 18 + r() * 8, h = old ? 58 + r() * 14 : hue + (r() - 0.5) * 26, q = 30 + r() * 16, g = c.createLinearGradient(-s, -s * 0.4, s, s * 0.4); g.addColorStop(0, `hsl(${h - 6},${q}%,${l + 7}%)`); g.addColorStop(0.46, `hsl(${h},${q}%,${l + 3}%)`); g.addColorStop(0.56, `hsl(${h + 6},${q}%,${l - 1}%)`); g.addColorStop(1, `hsl(${h + 8},${q}%,${Math.max(5, l - 4)}%)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(0, -s * 1.35); c.bezierCurveTo(s * 0.5, -s * 0.95, s * 1.05, -s * 0.1, s * 0.55, s * 0.6); c.quadraticCurveTo(s * 0.25, s * 0.95, 0, s); c.quadraticCurveTo(-s * 0.25, s * 0.95, -s * 0.55, s * 0.6); c.bezierCurveTo(-s * 1.05, -s * 0.1, -s * 0.5, -s * 0.95, 0, -s * 1.35); c.fill();
    c.strokeStyle = `hsla(${h - 8},${q}%,${l + 14}%,.55)`; c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, -s * 1.1); c.lineTo(0, s * 1.25); for (let k = -1; k < 2; k++) { c.moveTo(0, k * s * 0.4 + s * 0.2); c.lineTo(s * 0.5, k * s * 0.4 - s * 0.12); c.moveTo(0, k * s * 0.4 + s * 0.2); c.lineTo(-s * 0.5, k * s * 0.4 - s * 0.12); } c.stroke(); c.restore();
  }
});

/** Dry and fresh patches in the meadow, 0 to 1. */
const dryness = (x: number, z: number) => 0.5 + 0.25 * Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2) + 0.25 * Math.sin(z * 0.27 + Math.sin(x * 0.13) * 2);

interface Crown { wood: THREE.BufferGeometry; leaf: THREE.BufferGeometry }
/** Cards with leaves, lit as if the crown were one round thing. */
function card(s: Shape, x: number, y: number, z: number, size: number, r: () => number, out: V3, shade: number) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3)), P = (u: number, v: number): V3 => { const p = new THREE.Vector3(u * size, v * size, 0).applyQuaternion(q); return [x + p.x, y + p.y, z + p.z]; }, n = s.nor.length;
  s.color = [shade, shade, shade]; s.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1));
  for (let i = 0; i < 4; i++) { s.nor[n + i * 3] = out[0]; s.nor[n + i * 3 + 1] = out[1]; s.nor[n + i * 3 + 2] = out[2]; }
}
/** A willow: a thick brown trunk that forks low, and a wide crown whose twigs nearly reach the ground. */
function willow(cards: number, big = 1): Crown {
  const r = rng(29), wood = new Shape(), leaf = new Shape(), H = 7.4, ends: V3[] = [];
  wood.color = [0.8, 0.76, 0.7]; wood.pipe([0, -0.1, 0], [0.12, H * 0.3, 0.05], 0.34, 0.25, 10);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = H * (i < 6 ? 0.36 : 0.16), e: V3 = [Math.cos(a) * d, H * (i < 6 ? 0.76 : 0.93), Math.sin(a) * d], m: V3 = [e[0] * 0.42, H * 0.62, e[2] * 0.42]; wood.pipe([0.12, H * 0.28, 0.05], m, 0.13, 0.08, 6); wood.pipe(m, e, 0.08, 0.02, 5); ends.push(e, [e[0] * 0.55, e[1] + 0.2, e[2] * 0.55]); }
  for (let i = 0; i < cards * 1.25; i++) {
    const [x, y, z] = ends[i % ends.length], t = r(), a = r() * 6.3, k = 0.75 * Math.sqrt(r()), X = x + Math.cos(a) * k, Z = z + Math.sin(a) * k, Y = y + 0.35 - t * H * 0.55, w = (0.3 + r() * 0.14) * big, h = (0.72 + r() * 0.3) * big, c = Math.cos(a * 3), s = Math.sin(a * 3), n = leaf.nor.length, q = 0.75 + r() * 0.45, o = new THREE.Vector3(X, 1.1, Z).normalize();
    leaf.color = [q * 1.15, q * 1.18, q * 0.95]; leaf.quad([X - c * w, Y - h, Z - s * w], [X + c * w, Y - h, Z + s * w], [X + c * w, Y + h, Z + s * w], [X - c * w, Y + h, Z - s * w]); for (let v = 0; v < 4; v++) { leaf.nor[n + v * 3] = o.x; leaf.nor[n + v * 3 + 1] = o.y; leaf.nor[n + v * 3 + 2] = o.z; }
  }
  return { wood: wood.geometry(), leaf: leaf.geometry() };
}
/** Grafted on a straight stem: a dense, bright ball. */
function ball(cards: number, big = 1): Crown {
  const r = rng(83), wood = new Shape(), leaf = new Shape(), R = 1.35, mid = 2.75; wood.pipe([0, -0.1, 0], [0, mid, 0], 0.1, 0.07, 8);
  for (let i = 0; i < cards * 0.8; i++) { const a = r() * 6.283, u = r() * 1.75 - 0.75, q = Math.sqrt(Math.max(0, 1 - u * u)), k = R * (0.72 + r() * 0.28), o: V3 = [Math.cos(a) * q, u, Math.sin(a) * q]; card(leaf, o[0] * k, mid + u * k * 0.85, o[2] * k, (0.4 + r() * 0.18) * big, r, [o[0], Math.max(-0.2, u) + 0.3, o[2]], 0.85 + 0.25 * u); }
  return { wood: wood.geometry(), leaf: tinted(leaf, [1.25, 1.35, 0.7]) };
}
/** The green of one kind over the light and dark of its leaves. */
function tinted(s: Shape, [a, b, c]: V3) { for (let i = 0; i < s.col.length; i += 3) { s.col[i] *= a; s.col[i + 1] *= b; s.col[i + 2] *= c; } return s.geometry(); }
/** A birch: white bark, and thin twigs that hang down like curtains. */
function birch(cards: number, big = 1): Crown {
  const r = rng(41), wood = new Shape(), leaf = new Shape(), H = 9.4, hang: [number, number, number][] = [];
  wood.color = [0.92, 0.92, 0.88]; wood.pipe([0, -0.1, 0], [0.08, H * 0.55, 0.05], 0.17, 0.11, 9); wood.pipe([0.08, H * 0.55, 0.05], [0.02, H * 0.96, 0], 0.11, 0.02, 7); for (let k = 0; k < 9; k++) { const y = 0.5 + k * 0.55 + r() * 0.3; wood.color = [0.1, 0.09, 0.08]; wood.pipe([0.005 * y, y, 0], [0.005 * y, y + 0.07, 0], 0.172 - y * 0.009, 0.172 - y * 0.009, 9); }
  for (let i = 0; i < 13; i++) { const a = i * 2.4, y = H * (0.42 + (i / 13) * 0.5), d = H * (0.21 - (i / 13) * 0.13), e: [number, number, number] = [Math.cos(a) * d, y + 0.7, Math.sin(a) * d]; wood.color = [0.4, 0.33, 0.28]; wood.pipe([0.05, y - 0.3, 0.03], e, 0.045, 0.012, 5); hang.push(e, [e[0] * 0.6, e[1] + 0.1, e[2] * 0.6], [e[0] * 1.15, e[1] - 0.2, e[2] * 1.15]); }
  for (let i = 0; i < cards; i++) { const [x, y, z] = hang[i % hang.length], t = r(), a = r() * 6.3, k = 0.3 * (1 - t * 0.4), X = x + Math.cos(a) * k, Z = z + Math.sin(a) * k, Y = y + 0.3 - t * H * 0.36, w = (0.34 + r() * 0.16) * big, h = (0.62 + r() * 0.3) * big, c = Math.cos(a * 3), s = Math.sin(a * 3), n = leaf.nor.length, q = 0.72 + r() * 0.5; leaf.color = [q * 1.25, q * 1.12, q * 0.7]; leaf.quad([X - c * w, Y - h, Z - s * w], [X + c * w, Y - h, Z + s * w], [X + c * w, Y + h, Z + s * w], [X - c * w, Y + h, Z - s * w]); const o = new THREE.Vector3(X, 0.9, Z).normalize(); for (let q2 = 0; q2 < 4; q2++) { leaf.nor[n + q2 * 3] = o.x; leaf.nor[n + q2 * 3 + 1] = o.y; leaf.nor[n + q2 * 3 + 2] = o.z; } }
  return { wood: wood.geometry(), leaf: leaf.geometry() };
}
/** A deodar cedar: wide, flat layers that droop at the ends. */
function cedar(cards: number, big = 1): Crown {
  const r = rng(63), wood = new Shape(), leaf = new Shape(), H = 10.5, L = 11; wood.pipe([0, -0.1, 0], [0.05, H * 0.95, 0], 0.27, 0.03, 9);
  for (let i = 0; i < cards; i++) { const j = Math.floor((i / cards) ** 0.85 * L), t = j / L, R = (1 - t) ** 0.8 * H * 0.36 + 0.25, arm = Math.floor(r() * 7), a = (arm / 7) * 6.283 + j * 0.9 + (r() - 0.5) * 0.35, d = R * (0.25 + 0.75 * Math.sqrt(r())), c = Math.cos(a), s = Math.sin(a), y = 1.5 + t * (H - 1.9) - d * d * 0.045 + (r() - 0.5) * 0.16, w = (0.5 + R * 0.13) * big, k = 0.6 + r() * 0.5, n = leaf.nor.length; leaf.color = [k * 0.82, k * 1.02, k * 1.08]; leaf.quad([c * (d + w) - s * w, y - 0.22, s * (d + w) + c * w], [c * (d + w) + s * w, y - 0.22, s * (d + w) - c * w], [c * (d - w) + s * w * 0.7, y + 0.12, s * (d - w) - c * w * 0.7], [c * (d - w) - s * w * 0.7, y + 0.12, s * (d - w) + c * w * 0.7]); for (let q = 0; q < 4; q++) { leaf.nor[n + q * 3] = c * 0.35; leaf.nor[n + q * 3 + 1] = 0.93; leaf.nor[n + q * 3 + 2] = s * 0.35; } }
  for (let j = 0; j < L; j++) for (let q = 0; q < 4; q++) { const t = j / L, R = (1 - t) ** 0.8 * H * 0.3, a = (q / 4) * 6.283 + j * 0.9, y = 1.5 + t * (H - 1.9); wood.pipe([0, y - 0.1, 0], [Math.cos(a) * R, y - R * R * 0.045, Math.sin(a) * R], 0.05, 0.012, 4); }
  return { wood: wood.geometry(), leaf: leaf.geometry() };
}
const TINT: Record<number, V3> = { 0: [1.12, 1.1, 0.8], 2: [1.02, 1.08, 0.86], 3: [1.1, 1.18, 0.75], 4: [0.74, 0.9, 0.68], 7: [2.5, 0.5, 1.1] };
/** Kinds as in shared/trees.ts: lindens and chestnuts are dense and tall, planes wide and open. */
function tree(v: number, cards: number, big = 1): Crown {
  if (v === BIRCH) return birch(cards, big); if (v === WILLOW) return willow(cards, big); if (v === BALL) return ball(cards, big);
  const r = rng(77 + v * 13), wood = new Shape(), leaf = new Shape(), H = [7.2, 0, 9.6, 4.6, 8.4, 0, 0, 4.2][v], low = H * (v === CHESTNUT ? 0.27 : 0.32), blobs: [number, number, number, number][] = [];
  wood.pipe([0, -0.1, 0], [0.05, low, 0.03], 0.2 + H * 0.012, 0.13 + H * 0.008, 10); wood.pipe([0, -0.15, 0], [0, 0.35, 0], 0.36 + H * 0.01, 0.21 + H * 0.011, 10);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.6, up = low + r() * H * 0.14, d = i === n - 1 ? 0.2 : H * (0.13 + r() * 0.1), y = i === n - 1 ? H * 0.82 : H * (0.48 + r() * 0.25), e: V3 = [Math.cos(a) * d, y, Math.sin(a) * d];
    wood.pipe([0.04, up - 0.35, 0.02], [e[0] * 0.5, (up + y) / 2 - 0.1, e[2] * 0.5], 0.1, 0.07, 6); wood.pipe([e[0] * 0.5, (up + y) / 2 - 0.1, e[2] * 0.5], e, 0.07, 0.02, 5);
    blobs.push([...e, H * (0.17 + r() * 0.07)]);
  }
  const mid = H * 0.62;
  for (let i = 0; i < cards; i++) {
    const [bx, by, bz, br] = blobs[i % n], a = r() * Math.PI * 2, u = r() * 2 - 1, k = br * (0.62 + r() * 0.42), q = Math.sqrt(1 - u * u), x = bx + Math.cos(a) * q * k, y = by + u * k * 0.9, z = bz + Math.sin(a) * q * k;
    const o = new THREE.Vector3(x, Math.max((y - mid) * 1.1 + 0.6, 0.3 * Math.hypot(x, z)), z).normalize(), depth = Math.min(1, Math.hypot(x, y - mid, z) / (H * 0.34));
    card(leaf, x, y, z, (0.62 + r() * 0.35) * (v === CHESTNUT ? 1.22 : 1) * big, r, [o.x, o.y, o.z], (0.5 + 0.5 * depth) * (0.82 + 0.3 * ((y - H * 0.4) / (H * 0.6))));
  }
  return { wood: wood.geometry(), leaf: tinted(leaf, TINT[v]) };
}
function pine(v: number, cards: number, big = 1): Crown {
  if (v === 0) return cedar(cards, big);
  const r = rng(31 + v), wood = new Shape(), leaf = new Shape(), H = [7.6, 9.5, 5.6][v];
  wood.pipe([0, -0.1, 0], [0, H * 0.95, 0], 0.2, 0.03, 8);
  for (let i = 0; i < cards; i++) {
    const t = Math.pow(i / cards, 0.8), y = 1.1 + t * (H - 1.2), R = (1 - t) * H * 0.24 + 0.12, a = i * 2.4 + r() * 0.5, c = Math.cos(a), s = Math.sin(a), droop = -0.28 * R - 0.1, w = (0.4 + R * 0.5) * big, k = 0.62 + r() * 0.4, n = leaf.nor.length;
    leaf.color = [k, k, k]; leaf.quad([c * R * 1.1 - s * w * 0.8, y + droop, s * R * 1.1 + c * w * 0.8], [c * R * 1.1 + s * w * 0.8, y + droop, s * R * 1.1 - c * w * 0.8], [s * w * 0.35, y + 0.35, -c * w * 0.35], [-s * w * 0.35, y + 0.35, c * w * 0.35]);
    for (let q = 0; q < 4; q++) { leaf.nor[n + q * 3] = c * 0.75; leaf.nor[n + q * 3 + 1] = 0.66; leaf.nor[n + q * 3 + 2] = s * 0.75; }
  }
  return { wood: wood.geometry(), leaf: leaf.geometry() };
}
/** A black pine: a bare, dark trunk and a dark crown in clumps high above. */
function black(cards: number, big = 1): Crown {
  const r = rng(97), wood = new Shape(), leaf = new Shape(), H = 11.5, clumps: [number, number, number, number][] = [[0.1, H * 0.95, 0, 0.9]];
  wood.color = [0.62, 0.55, 0.5]; wood.pipe([0, -0.1, 0], [0.12, H * 0.5, 0.05], 0.27, 0.2, 9); wood.pipe([0.12, H * 0.5, 0.05], [0.1, H * 0.93, 0], 0.2, 0.05, 7);
  for (let i = 0; i < 15; i++) { const t = i / 15, a = i * 2.4 + r(), d = (1.15 - t * 0.75) * H * 0.19 * (0.8 + r() * 0.4), y = H * (0.42 + t * 0.47), e: V3 = [Math.cos(a) * d, y + 0.35, Math.sin(a) * d]; wood.pipe([0.1, y - 0.15, 0.03], e, 0.06, 0.02, 5); clumps.push([...e, 1.15 - t * 0.35]); }
  for (let i = 0; i < cards; i++) { const [x, y, z, R] = clumps[i % clumps.length], a = r() * 6.283, d = R * (0.35 + r() * 0.75), c = Math.cos(a), s = Math.sin(a), w = 0.55 * big, k = 0.55 + r() * 0.45, h = y + (r() - 0.35) * 0.7, n = leaf.nor.length; leaf.color = [k * 0.86, k * 0.98, k * 0.9];
    leaf.quad([x + c * (d + w) - s * w, h - 0.1, z + s * (d + w) + c * w], [x + c * (d + w) + s * w, h - 0.1, z + s * (d + w) - c * w], [x + c * (d - w) + s * w, h + 0.4, z + s * (d - w) - c * w], [x + c * (d - w) - s * w, h + 0.4, z + s * (d - w) + c * w]);
    for (let q = 0; q < 4; q++) { leaf.nor[n + q * 3] = c * 0.6; leaf.nor[n + q * 3 + 1] = 0.8; leaf.nor[n + q * 3 + 2] = s * 0.6; } }
  return { wood: wood.geometry(), leaf: leaf.geometry() };
}
function bush(v: number, cards: number, big = 1): THREE.BufferGeometry {
  const r = rng(55 + v), leaf = new Shape();
  for (let i = 0; i < cards; i++) { const a = r() * 6.3, u = r(), q = Math.sqrt(1 - u * u), k = 0.36 + r() * 0.22, x = Math.cos(a) * q * k * 1.15, z = Math.sin(a) * q * k, y = 0.14 + u * k * 1.1; card(leaf, x, y, z, (0.26 + r() * 0.12) * big, r, [Math.cos(a) * q * 0.7, 0.5 + u * 0.5, Math.sin(a) * q * 0.7], 0.55 + u * 0.5); }
  return leaf.geometry();
}

/** From how far away a simpler plant with fewer, bigger leaves does. Only the nearest ones cast shadows; the others would land outside the shadow map. */
const FAR = [40, 105];
/** All plants of one kind: one batch for every distance, filled with those in view. */
class Kind {
  private m: Float32Array; private c: Float32Array; private x: Float32Array; private z: Float32Array; private to: { o: THREE.InstancedMesh; from: number; to: number }[] = [];
  constructor(group: THREE.Group, at: Prop[], leaf: THREE.BufferGeometry[], leafy: THREE.Material, depth: THREE.Material, wood?: THREE.BufferGeometry, bark?: THREE.Material) {
    const n = at.length, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    this.m = new Float32Array(n * 16); this.c = new Float32Array(n * 3); this.x = new Float32Array(n); this.z = new Float32Array(n);
    at.forEach((p, i) => { const q = Math.abs(Math.sin(p.x * 12.9 + p.y * 78.2)) % 1, [s] = stature(p); this.x[i] = p.x; this.z[i] = p.y - 0.45; M.compose(new THREE.Vector3(p.x, 0, p.y - 0.45), Q.setFromAxisAngle(up, q * 40), new THREE.Vector3(s, s * (0.92 + ((q * 7) % 1) * 0.2), s)).toArray(this.m, i * 16); C.setHSL(0.17 + ((q * 13) % 1) * 0.16, 0.34, 0.64 + ((q * 5) % 1) * 0.28).toArray(this.c, i * 3); });
    const add = (g: THREE.BufferGeometry, mat: THREE.Material, from: number, to: number, d?: THREE.Material) => { const o = new THREE.InstancedMesh(g, mat, n); o.setColorAt(0, C); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor!.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.frustumCulled = false; o.castShadow = from === 0; o.receiveShadow = true; if (d) o.customDepthMaterial = d; group.add(o); this.to.push({ o, from, to }); };
    if (!n) return;
    leaf.forEach((g, i) => add(g, leafy, i ? FAR[i - 1] : 0, i === leaf.length - 1 ? 1e9 : FAR[i], depth));
    if (wood) { add(wood, bark!, 0, FAR[0]); add(wood, bark!, FAR[0], 1e9); }
  }
  /** All of them once more, simple and for the wide shadows only. */
  wide(group: THREE.Group) {
    const n = this.x.length, last = this.to.filter((t) => t.to > 1e8); if (!n) return;
    for (const { o } of last) { const w = new THREE.InstancedMesh(o.geometry, o.material, n); (w.instanceMatrix.array as Float32Array).set(this.m); w.castShadow = true; w.frustumCulled = false; w.layers.set(WIDE); if (o.customDepthMaterial) { const d = w.customDepthMaterial = o.customDepthMaterial.clone(); d.alphaTest *= 0.6; } group.add(w); }
  }
  /** Those in front of the eye (fx, fz: where it looks, cos: half of what it sees), and those close enough to throw a shadow into the picture. */
  fill(x: number, z: number, fx: number, fz: number, cos: number) {
    for (const { o, from, to } of this.to) {
      const m = o.instanceMatrix.array, c = o.instanceColor!.array; let n = 0;
      for (let i = 0; i < this.x.length; i++) {
        const dx = this.x[i] - x, dz = this.z[i] - z, d = Math.hypot(dx, dz); if (d < from || d >= to || (d > FAR[0] && dx * fx + dz * fz < cos * d - 6)) continue;
        for (let k = 0; k < 16; k++) m[n * 16 + k] = this.m[i * 16 + k]; for (let k = 0; k < 3; k++) c[n * 3 + k] = this.c[i * 3 + k]; n++;
      }
      o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = o.instanceColor!.needsUpdate = true;
    }
  }
}

export async function makeNature(world: World, quick: boolean, bed: (x: number, z: number) => number | null) {
  const all: Kind[] = [], group = new THREE.Group(), bark = surface('bark_brown_02'), green = leaves(false, 92, !quick), needle = leaves(true, 105, !quick);
  const wood = new THREE.MeshStandardMaterial({ ...bark, vertexColors: true, roughness: 1, color: '#cfc4b4' });
  const white = new THREE.MeshStandardMaterial({ normalMap: bark.normalMap, vertexColors: true, roughness: 0.85, color: '#e6e3da' });
  const leafy = (map: THREE.Texture, cut = 0.42) => { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, alphaTest: cut, alphaToCoverage: true }); return sway(m, 0.006); };
  // Both sides of a leaf card have the same light, or the crown looks like confetti
  const one = (m: THREE.Material, glow = 1) => { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.fragmentShader = s.fragmentShader
    // Leaves right in front of the eye would hide everything: they thin out
    .replace('#include <alphatest_fragment>', 'diffuseColor.a *= smoothstep(.8, 3.5, length(vViewPosition));\n#include <alphatest_fragment>').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
    // The sun shines through a leaf that hangs before it
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float through = max(0., dot(-normalize(vViewPosition), directionalLights[0].direction)); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.2, 1.25, .4) * (.035 + .3 * through * through * through) * ${glow.toFixed(2)}; }
#endif`); }; return m; };
  const A = one(leafy(green)), B = one(leafy(needle, 0.2)), dA = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: green, alphaTest: 0.42 }), dB = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: needle, alphaTest: 0.2 });
  const of = (k: string, v?: number, m = 4) => [...world.props, ...GREEN].filter((p) => p.kind === k && (v === undefined || p.v % m === v));
  const n = quick ? 0.48 : 1, plant = (t: Crown[], at: Prop[], leaf: THREE.Material, d: THREE.Material, stem = wood) => all.push(new Kind(group, at, t.map((q) => q.leaf), leaf, d, t[0].wood, stem));
  for (let v = 0; v < 8; v++) { plant([tree(v, 230 * n), tree(v, 90 * n, 1.38), tree(v, 40 * n, 1.9)], of('tree', v, 8), A, dA, v === BIRCH ? white : wood); if (v < 4) all.push(new Kind(group, of('bush', v), [bush(v, 30 * n), bush(v, 13 * n, 1.4), bush(v, 7 * n, 1.8)], A, dA)); await breath(); }
  for (let v = 0; v < 2; v++) plant([pine(v, 260 * n), pine(v, 120 * n, 1.4), pine(v, 60 * n, 1.9)], of('pine', v, 2).filter((p) => p.v !== 3), B, dB);
  plant([black(260 * n), black(120 * n, 1.4), black(60 * n, 1.9)], [...world.props, ...GREEN].filter((p) => p.kind === 'pine' && p.v === 3), B, dB);
  // The Christmas tree on the market
  plant([pine(2, 300 * (quick ? 0.5 : 1))], of('xmas'), B, dB);
  // Filled again after a few steps or a look to the side; the edge is wide enough for what happens in between
  let sx = 1e9, sz = 0, sa = 0, sw = 0;
  const look = (x: number, z: number, fx: number, fz: number, wide: number) => {
    const a = Math.atan2(fx, fz), turn = Math.abs(Math.atan2(Math.sin(a - sa), Math.cos(a - sa)));
    if (Math.hypot(x - sx, z - sz) < 2 && turn < 0.15 && wide === sw) return;
    sx = x; sz = z; sa = a; sw = wide; const cos = wide > 2.6 ? -2 : Math.cos(Math.min(Math.PI, wide + 0.2)); for (const k of all) k.fill(x, z, fx, fz, cos);
  };

  /* ---- grass around the player ---- */
  const blade = new Shape();
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.05, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.1 + ((i * 7) % 5) * 0.022, w = 0.009, c = Math.cos(a * 1.7), s = Math.sin(a * 1.7), b: V3 = [x + c * w, 0, z + s * w], d: V3 = [x - c * w, 0, z - s * w], t: V3 = [x + s * 0.05, h, z - c * 0.05]; blade.tint('#3d5a22'); blade.tri(b, d, t); const n = blade.col.length; blade.col[n - 3] = 0.42; blade.col[n - 2] = 0.55; blade.col[n - 1] = 0.2; for (let q = blade.nor.length - 9; q < blade.nor.length; q += 3) { blade.nor[q] = 0; blade.nor[q + 1] = 1; blade.nor[q + 2] = 0; } }
  const max = quick ? 2500 : 11000, R = quick ? 11 : 21, lawn = new THREE.InstancedMesh(blade.geometry(), one(sway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.12), 1.6), max);
  lawn.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); lawn.frustumCulled = false; lawn.receiveShadow = true; group.add(lawn);
  let lx = -99, lz = -99;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const grow = (x: number, z: number) => {
    if (Math.hypot(x - lx, z - lz) < 3) return;
    lx = x; lz = z;
    let n = 0; const step = quick ? 0.36 : 0.3;
    for (let j = Math.floor((z - R) / step); j < (z + R) / step && n < max; j++) for (let i = Math.floor((x - R) / step); i < (x + R) / step && n < max; i++) {
      const f = (k: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, X = (i + f(1)) * step, Z = (j + f(2)) * step, d = Math.hypot(X - x, Z - z);
      if (d > R || !inMap(Math.floor(X), Math.floor(Z)) ) continue;
      const t = world.tiles[idx(Math.floor(X), Math.floor(Z))], y = t === T.Grass ? 0 : t === T.Bank ? bed(X, Z) : null; if (y === null) continue;
      const s = (0.7 + f(3) * 0.9) * Math.min(1, (R - d) / 5), dry = f(5) < 0.13 + 0.2 * dryness(X, Z), l = 0.74 + 0.5 * f(6); lawn.instanceColor!.setXYZ(n, l * (dry ? 1.5 : 1), l * (dry ? 1.02 : 1), l * (dry ? 1.1 : 1));
      lawn.setMatrixAt(n++, M.compose(new THREE.Vector3(X, y, Z), Q.setFromAxisAngle(up, f(4) * 6.3), new THREE.Vector3(1.3, s, 1.3)));
    }
    lawn.count = n; lawn.instanceMatrix.needsUpdate = lawn.instanceColor!.needsUpdate = true;
  };
  return { group, grow, look, wide: () => { for (const k of all) k.wide(group); } };
}
