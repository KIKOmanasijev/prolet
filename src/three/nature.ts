/** Trees, bushes and the grass around your feet. */
import * as THREE from 'three';
import { idx, inMap, OX, OY, rng, T, type Prop, type World } from '../../shared/world.js';
import { breath, drawn, surface } from './assets.js';
import { Scatter, type Part, type Spots } from './scatter.js';
import { Shape, type V3 } from './shape.js';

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
const leaves = (needles: boolean, hue: number) => drawn(512, 512, (c) => {
  const r = rng(needles ? 5 : 9);
  c.clearRect(0, 0, 512, 512);
  if (needles) {
    for (let k = 0; k < 7; k++) { const y = 60 + k * 62, w = 235 - k * 6; c.strokeStyle = '#4a3a28'; c.lineWidth = 6; c.beginPath(); c.moveTo(256 - w, y + 30); c.quadraticCurveTo(256, y - 30, 256 + w, y + 30); c.stroke();
      for (let i = 0; i < 620; i++) { const t = r() * 2 - 1, x = 256 + t * w, Y = y + 30 - (1 - t * t) * 30; c.strokeStyle = `hsl(${hue + r() * 26},${28 + r() * 18}%,${14 + r() * 20}%)`; c.lineWidth = 4.2; c.beginPath(); c.moveTo(x, Y); c.lineTo(x + (r() - 0.5) * 30 + t * 12, Y + (r() - 0.35) * 46); c.stroke(); } }
    return;
  }
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 228 * (0.72 + 0.28 * Math.sin(a * 5 + 1)), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, s = 9 + r() * 9, t = i / 900;
    c.save(); c.translate(x, y); c.rotate(r() * 7);
    const g = c.createLinearGradient(-s, 0, s, 0), l = 13 + t * 13 + r() * 9, h = hue + (r() - 0.5) * 22; g.addColorStop(0, `hsl(${h},36%,${l}%)`); g.addColorStop(0.5, `hsl(${h + 4},38%,${l + 6}%)`); g.addColorStop(0.52, `hsl(${h},36%,${l - 3}%)`); g.addColorStop(1, `hsl(${h},36%,${l + 2}%)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(0, -s * 1.15); c.bezierCurveTo(s * 1.05, -s * 0.6, s * 0.75, s * 0.6, 0, s * 0.95); c.bezierCurveTo(-s * 0.75, s * 0.6, -s * 1.05, -s * 0.6, 0, -s * 1.15); c.fill(); c.restore();
  }
});

interface Crown { wood: THREE.BufferGeometry; leaf: THREE.BufferGeometry }
/** Cards with leaves, lit as if the crown were one round thing. */
function card(s: Shape, x: number, y: number, z: number, size: number, r: () => number, out: V3, shade: number) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.3, r() * 6.3, r() * 6.3)), P = (u: number, v: number): V3 => { const p = new THREE.Vector3(u * size, v * size, 0).applyQuaternion(q); return [x + p.x, y + p.y, z + p.z]; }, n = s.nor.length;
  s.color = [shade, shade, shade]; s.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1));
  for (let i = 0; i < 4; i++) { s.nor[n + i * 3] = out[0]; s.nor[n + i * 3 + 1] = out[1]; s.nor[n + i * 3 + 2] = out[2]; }
}
/** A birch: white bark, and thin twigs that hang down like curtains. */
function birch(cards: number, big = 1): Crown {
  const r = rng(41), wood = new Shape(), leaf = new Shape(), H = 9.4, hang: [number, number, number][] = [];
  wood.color = [2.3, 2.35, 2.4]; wood.pipe([0, -0.1, 0], [0.08, H * 0.55, 0.05], 0.17, 0.11, 9); wood.pipe([0.08, H * 0.55, 0.05], [0.02, H * 0.96, 0], 0.11, 0.02, 7); for (let k = 0; k < 9; k++) { const y = 0.5 + k * 0.55 + r() * 0.3; wood.color = [0.25, 0.22, 0.2]; wood.pipe([0.005 * y, y, 0], [0.005 * y, y + 0.07, 0], 0.172 - y * 0.009, 0.172 - y * 0.009, 9); }
  for (let i = 0; i < 13; i++) { const a = i * 2.4, y = H * (0.42 + (i / 13) * 0.5), d = H * (0.21 - (i / 13) * 0.13), e: [number, number, number] = [Math.cos(a) * d, y + 0.7, Math.sin(a) * d]; wood.color = [1.5, 1.45, 1.4]; wood.pipe([0.05, y - 0.3, 0.03], e, 0.045, 0.012, 5); hang.push(e, [e[0] * 0.6, e[1] + 0.1, e[2] * 0.6], [e[0] * 1.15, e[1] - 0.2, e[2] * 1.15]); }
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
/** `big`: fewer and bigger cards, for far away. 0 a linden, 1 a birch, 2 a big maple, 3 a young round tree. */
function tree(v: number, cards: number, big = 1): Crown {
  if (v === 1) return birch(cards, big);
  const r = rng(77 + v * 13), wood = new Shape(), leaf = new Shape(), H = [7.2, 0, 9.6, 4.6][v], low = H * 0.32, blobs: [number, number, number, number][] = [];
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
    const o = new THREE.Vector3(x, (y - mid) * 1.1 + 0.6, z).normalize(), depth = Math.min(1, Math.hypot(x, y - mid, z) / (H * 0.34));
    card(leaf, x, y, z, (0.62 + r() * 0.35) * big, r, [o.x, o.y, o.z], (0.5 + 0.5 * depth) * (0.82 + 0.3 * ((y - H * 0.4) / (H * 0.6))));
  }
  return { wood: wood.geometry(), leaf: leaf.geometry() };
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
function bush(v: number, cards: number, big = 1): THREE.BufferGeometry {
  const r = rng(55 + v), leaf = new Shape();
  for (let i = 0; i < cards; i++) { const a = r() * 6.3, u = r(), q = Math.sqrt(1 - u * u), k = 0.36 + r() * 0.22, x = Math.cos(a) * q * k * 1.15, z = Math.sin(a) * q * k, y = 0.14 + u * k * 1.1; card(leaf, x, y, z, (0.26 + r() * 0.12) * big, r, [Math.cos(a) * q * 0.7, 0.5 + u * 0.5, Math.sin(a) * q * 0.7], 0.55 + u * 0.5); }
  return leaf.geometry();
}

/** The trees of the park and the rows along the streets are old and tall; returns size and turn. */
export function stature(p: Prop): [number, number] {
  const q = Math.abs(Math.sin(p.x * 12.9 + p.y * 78.2)) % 1, x = p.x - OX, y = p.y - OY, old = (p.kind === 'tree' || p.kind === 'pine') && ((y < -8 && y > -118 && x > -34 && x < 46) || (x > -62 && x < -30 && y < 60) || (x > -24 && x < 0 && y > 0 && y < 66));
  return [(0.84 + q * 0.34) * (old && !(p.kind === 'tree' && p.v % 4 === 3) ? 1.38 : 1), q * 40];
}
/** Where they stand, each a little different in size, turn and colour. */
function standing(at: Prop[]): Spots {
  const m = new Float32Array(at.length * 16), color = new Float32Array(at.length * 3), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  at.forEach((p, i) => { const q = Math.abs(Math.sin(p.x * 12.9 + p.y * 78.2)) % 1, [s] = stature(p); M.compose(P.set(p.x, 0, p.y - 0.45), Q.setFromAxisAngle(up, q * 40), S.set(s, s * (0.92 + ((q * 7) % 1) * 0.2), s)).toArray(m, i * 16); C.setHSL(0.2 + ((q * 13) % 1) * 0.12, 0.25, 0.68 + ((q * 5) % 1) * 0.24).toArray(color, i * 3); });
  return { m, color, n: at.length };
}

export async function makeNature(world: World, quick: boolean, bed: (x: number, z: number) => number | null) {
  const group = new THREE.Group(), bark = surface('bark_brown_02'), green = leaves(false, 92), needle = leaves(true, 105);
  const wood = new THREE.MeshStandardMaterial({ ...bark, vertexColors: true, roughness: 1, color: '#cfc4b4' });
  const leafy = (map: THREE.Texture, cut = 0.42) => { const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, alphaTest: cut, alphaToCoverage: true }); return sway(m, 0.006); };
  // Both sides of a leaf card have the same light, or the crown looks like confetti
  const one = (m: THREE.Material) => { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; return m; };
  const A = one(leafy(green)), B = one(leafy(needle, 0.2)), dA = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: green, alphaTest: 0.42 }), dB = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: needle, alphaTest: 0.2 });
  const of = (k: string, v?: number, m = 4) => world.props.filter((p) => p.kind === k && (v === undefined || p.v % m === v));
  // Close by with every twig; further away a third of the cards, each as much bigger
  const crown = (t: Crown, leaf: THREE.Material, depth: THREE.Material): Part[] => [{ geo: t.wood, mat: wood }, { geo: t.leaf, mat: leaf, depth }], full = quick ? 22 : 38;
  const put = (near: Part[], far: Part[], at: Prop[], end?: number) => { if (at.length) group.add(new Scatter(near, far, standing(at), full, end).group); };
  for (let v = 0; v < 4; v++) {
    put(crown(tree(v, quick ? 110 : 230), A, dA), crown(tree(v, quick ? 48 : 90, quick ? 1.4 : 1.5), A, dA), of('tree', v));
    put([{ geo: bush(v, quick ? 14 : 30), mat: A, depth: dA }], [{ geo: bush(v, quick ? 8 : 12, 1.45), mat: A }], of('bush', v), quick ? 70 : 130);
    await breath();
  }
  for (let v = 0; v < 2; v++) put(crown(pine(v, quick ? 110 : 260), B, dB), crown(pine(v, quick ? 60 : 110, 1.35), B, dB), of('pine', v, 2));
  // The Christmas tree on the market
  put(crown(pine(2, quick ? 150 : 300), B, dB), crown(pine(2, 120, 1.35), B, dB), of('xmas'));
  await breath();

  /* ---- grass around the player ---- */
  const blade = new Shape();
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.05, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.1 + ((i * 7) % 5) * 0.022, w = 0.009, c = Math.cos(a * 1.7), s = Math.sin(a * 1.7), b: V3 = [x + c * w, 0, z + s * w], d: V3 = [x - c * w, 0, z - s * w], t: V3 = [x + s * 0.05, h, z - c * 0.05]; blade.tint('#3d5a22'); blade.tri(b, d, t); const n = blade.col.length; blade.col[n - 3] = 0.42; blade.col[n - 2] = 0.55; blade.col[n - 1] = 0.2; for (let q = blade.nor.length - 9; q < blade.nor.length; q += 3) { blade.nor[q] = 0; blade.nor[q + 1] = 1; blade.nor[q + 2] = 0; } }
  // In squares that are made once and kept for a while; the edge of the lawn fades in the shader
  const R = quick ? 11 : 21, step = quick ? 0.36 : 0.3, SIZE = 24, L = SIZE * step, most = quick ? 40 : 90, me = { value: new THREE.Vector2(-99, -99) };
  const green2 = one(sway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.12)), old = green2.onBeforeCompile, geo = blade.geometry();
  green2.onBeforeCompile = (s, r) => { old.call(green2, s, r); s.uniforms.me = me; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 me;').replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.y *= clamp((${R}. - distance(instanceMatrix[3].xz, me)) / 5., 0., 1.);`); };
  const squares = new Map<string, { m: THREE.InstancedMesh | null; used: number }>(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), buffer = new Float32Array(SIZE * SIZE * 16);
  const sow = (I: number, J: number) => {
    let n = 0;
    for (let j = J * SIZE; j < (J + 1) * SIZE; j++) for (let i = I * SIZE; i < (I + 1) * SIZE; i++) {
      const f = (k: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, X = (i + f(1)) * step, Z = (j + f(2)) * step, x = Math.floor(X), z = Math.floor(Z);
      if (!inMap(x, z)) continue;
      const t = world.tiles[idx(x, z)], y = t === T.Grass ? 0 : t === T.Bank ? bed(X, Z) : null; if (y === null) continue;
      M.compose(P.set(X, y, Z), Q.setFromAxisAngle(up, f(4) * 6.3), S.set(1.3, 0.7 + f(3) * 0.9, 1.3)).toArray(buffer, n++ * 16);
    }
    if (!n) return null;
    const m = new THREE.InstancedMesh(geo, green2, n); (m.instanceMatrix.array as Float32Array).set(buffer.subarray(0, n * 16)); m.receiveShadow = true; m.matrixAutoUpdate = false; m.computeBoundingSphere(); group.add(m);
    return m;
  };
  let turn = 0;
  const grow = (x: number, z: number) => {
    me.value.set(x, z); turn++; let made = 0;
    for (let J = Math.floor((z - R) / L); J <= (z + R) / L; J++) for (let I = Math.floor((x - R) / L); I <= (x + R) / L; I++) {
      const k = `${I},${J}`; let q = squares.get(k);
      const near = Math.hypot(Math.max(I * L - x, 0, x - (I + 1) * L), Math.max(J * L - z, 0, z - (J + 1) * L)) < R;
      if (!q) { if (!near || made > (turn < 3 ? 99 : 1)) continue; made++; squares.set(k, (q = { m: sow(I, J), used: turn })); }
      q.used = turn; if (q.m) q.m.visible = near;
    }
    for (const [k, q] of squares) if (q.used !== turn) { if (q.m) q.m.visible = false; if (squares.size > most) { squares.delete(k); if (q.m) { group.remove(q.m); q.m.dispose(); } } }
  };
  return { group, grow };
}
