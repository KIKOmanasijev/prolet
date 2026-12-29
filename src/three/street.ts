/** Lamps, benches, the Christmas market, the monument, the fountain and the playground. */
import * as THREE from 'three';
import { OX, OY, type Prop, type World } from '../../shared/world.js';
import { breath, drawn, prepared, surface, whole } from './assets.js';
import { Shape, type V3 } from './shape.js';
import { partsOf, Scatter, spots } from './scatter.js';
import { soften } from './cars.js';
import type { Lit } from './town.js';

export async function makeStreet(world: World, lit: Lit[], quick: boolean) {
  const g = new THREE.Group(), of = (k: string) => world.props.filter((p) => p.kind === k), spot = (p: Prop, turn = 0) => ({ x: p.x, z: p.y - 0.45, turn });
  const stone = surface('concrete_wall_008'), planks = surface('wood_planks');
  const stands = (f: string, at: Parameters<typeof spots>[0], end: number) => void whole(f).then(async (m) => { const p = partsOf(m), show = new Scatter(p, [], spots(at), end, end).group; await prepared(show); g.add(show); }).catch(() => {});
  const bulbs = of('lamp');
  stands('m/street_lamp_01.glb', bulbs.map((p) => ({ ...spot(p, p.x * 1.3), size: 1.06 })), quick ? 110 : 220);
  // A bright glass at night
  const glow = new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffb45e', emissiveIntensity: 0 }); lit.push({ material: glow, day: 0, night: 5 });
  const ball = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.28, 10).translate(0, 3.52, 0), glow); g.add(new Scatter(partsOf(ball, false), [], spots(bulbs.map((p) => spot(p))), 400).group);
  // Benches look at the nearest path: towards the middle of the park is good enough
  stands('m/painted_wooden_bench.glb', of('bench').map((p) => ({ ...spot(p, Math.round(Math.atan2(OX + 10 - p.x, OY - 42 - p.y) / (Math.PI / 2)) * (Math.PI / 2)), size: 1.05 })), quick ? 60 : 110);

  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.7 }), matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), wood = new THREE.MeshStandardMaterial({ ...planks, vertexColors: true, roughness: 0.8 }), block = new THREE.MeshStandardMaterial({ ...stone, vertexColors: true, roughness: 0.9 });
  const steel = new Shape(), plain = new Shape(), boards = new Shape(), blocks = new Shape();

  /* ---- the Christmas market: wooden huts open to the south, and the tree ---- */
  const bulbsDay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), warm = new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffc061', emissiveIntensity: 0.6 }); lit.push({ material: warm, day: 0.5, night: 3.2 });
  const bright = ['#d8262b', '#f0b93a', '#2f6fd0', '#2f9e52', '#f4efe2'].map((c) => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15, roughness: 0.25 }); lit.push({ material: m, day: 0.12, night: 2.2 }); return { m, s: new Shape() }; });
  const string = new Shape(), goods = new Shape(), cloth = new Shape(), market: THREE.Vector3[] = [], SELL = [['#a8282a', 'ВАРЕНО ВИНО'], ['#2c6a45', 'КОЛАЧИ'], ['#d9d4c8', 'ПОДАРОЦИ'], ['#2f5488', 'КОСТЕНИ']];
  const boardsOf = new Shape(), names = drawn(512, 256, (q) => SELL.forEach(([c, t], i) => { q.fillStyle = '#f3e8cf'; q.fillRect(0, i * 64, 512, 64); q.strokeStyle = '#6b4a2c'; q.lineWidth = 5; q.strokeRect(3, i * 64 + 3, 506, 58); q.fillStyle = c === '#d9d4c8' ? '#a8282a' : c; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 40px Georgia, serif'; q.fillText(t, 256, i * 64 + 34); }));
  for (const p of of('stall')) {
    const x = p.x, z = p.y, v = p.v, dot = (a: number, y: number, b: number, r: number, s: Shape) => s.lathe(x + a, y - r, z + b, [[0, 0], [r * 0.75, r * 0.35], [r, r], [r * 0.75, r * 1.65], [0, r * 2]], 8);
    boards.tint('#8a6644'); boards.box(x - 1.5, 0, z - 2, x + 1.5, 0.12, z, 1.6); boards.tint('#b98a5c'); boards.box(x - 1.5, 0.12, z - 2, x + 1.5, 2.3, z - 1.9, 1.2); boards.box(x - 1.5, 0.12, z - 2, x - 1.4, 2.3, z - 0.1, 1.2); boards.box(x + 1.4, 0.12, z - 2, x + 1.5, 2.3, z - 0.1, 1.2); boards.box(x - 1.42, 0.12, z - 0.5, x + 1.42, 0.98, z - 0.1, 1.2); boards.tint('#e0c196').box(x - 1.58, 0.98, z - 0.58, x + 1.58, 1.04, z + 0.06, 1.6);
    boards.tint('#7a5636'); for (const s of [-1.45, 1.45]) boards.box(x + s - 0.06, 0, z + 0.2, x + s + 0.06, 2.42, z + 0.32, 1.2);
    // A pitched roof in the colour of the stall, snow along the ridge
    const R = (y: number, h: number, q: number): [V3, V3] => [[x - 1.75, h + q, z + y], [x + 1.75, h + q, z + y]], [fl, fr] = R(0.55, 2.3, 0), [ml, mr] = R(-0.95, 3.05, 0), [bl, br] = R(-2.25, 2.3, 0); cloth.tint(SELL[v][0]);
    cloth.sheet(fl, fr, mr, ml, 1); cloth.sheet(br, bl, ml, mr, 1); boards.tint('#b98a5c'); for (const s of [-1.46, 1.46]) { boards.tri([x + s, 2.3, z + 0.3], [x + s, 2.3, z - 2], [x + s, 2.98, z - 0.95], 1.2); boards.tri([x + s, 2.3, z - 2], [x + s, 2.3, z + 0.3], [x + s, 2.98, z - 0.95], 1.2); }
    plain.tint('#f2f5f8'); plain.quad([x - 1.77, 2.86, z - 0.52], [x + 1.77, 2.86, z - 0.52], [x + 1.77, 3.1, z - 0.95], [x - 1.77, 3.1, z - 0.95]); plain.quad([x + 1.77, 2.8, z - 1.45], [x - 1.77, 2.8, z - 1.45], [x - 1.77, 3.1, z - 0.95], [x + 1.77, 3.1, z - 0.95]);
    boardsOf.quad([x - 1.2, 1.78, z + 0.4], [x + 1.2, 1.78, z + 0.4], [x + 1.2, 2.2, z + 0.4], [x - 1.2, 2.2, z + 0.4], [0, 1 - (v + 0.98) / 4, 1, 1 - (v + 0.02) / 4]); boards.tint('#7a5636').box(x - 1.23, 1.75, z + 0.34, x + 1.23, 2.23, z + 0.39, 1.2);
    for (let i = 0; i < 15; i++) dot(-1.68 + i * 0.24, 2.28 - 0.06 * Math.sin(i * 1.3) ** 2, 0.57, 0.035, string);
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3, b = -0.2 - (i % 2) * 0.17;
      if (v === 0) { goods.tint(i % 3 ? '#a8282a' : '#efe7d6'); goods.lathe(x + a, 1.04, z + b, [[0, 0], [0.035, 0], [0.042, 0.1], [0.036, 0.1], [0, 0.08]], 12); }
      else if (v === 1) { goods.tint(['#c98d4b', '#8a5228', '#e8d3a8'][i % 3]); goods.lathe(x + a, 1.04, z + b, [[0, 0], [0.09, 0], [0.095, 0.03], [0.05, 0.06], [0, 0.065]], 14); }
      else if (v === 2) { goods.tint(['#b3262b', '#2c6a45', '#e0b33d', '#2f5488'][i % 4]); const w = 0.07 + (i % 3) * 0.02, h = 0.11 + (i % 2) * 0.06; goods.box(x + a - w, 1.04, z + b - 0.06, x + a + w, 1.04 + h, z + b + 0.06); goods.tint('#f4efe2').box(x + a - 0.012, 1.04, z + b - 0.063, x + a + 0.012, 1.043 + h, z + b + 0.063); }
      else for (let q = 0; q < 5; q++) { goods.tint(q % 2 ? '#4a2414' : '#6b3a1e'); goods.lathe(x + a + Math.cos(q * 1.3) * 0.045, 1.04 + (q === 4 ? 0.035 : 0), z + b + Math.sin(q * 1.3) * 0.045, [[0, 0], [0.024, 0.008], [0.026, 0.02], [0, 0.036]], 8); } }
    if (v === 0) { steel.tint('#b9bcc0'); steel.lathe(x + 0.85, 0.98, z - 1.25, [[0, 0], [0.27, 0], [0.27, 0.46], [0.29, 0.47], [0.1, 0.56], [0, 0.57]], 22); }
    if (v === 3) { goods.tint('#1d1d1f'); goods.lathe(x - 0.8, 0.98, z - 1.2, [[0, 0], [0.28, 0], [0.31, 0.32], [0.27, 0.32], [0, 0.29]], 20); }
    if (v === 2) for (let i = 0; i < 6; i++) dot(-1.1 + i * 0.44, 1.62 - (i % 2) * 0.1, -0.35, 0.07, bright[i % 5].s);
    market.push(new THREE.Vector3(x, 2.05, z - 0.75));
  }
  for (const p of of('xmas')) {
    const x = p.x, z = p.y - 0.45, H = 5.2; cloth.tint('#a8282a').box(x - 0.5, 0, z - 0.5, x + 0.5, 0.42, z + 0.5, 1);
    // Balls and lights wound around the tree
    for (let i = 0; i < 150; i++) { const t = (i + 0.5) / 150, y = 0.85 + t * (H - 0.7), r = (1 - t) * H * 0.29 + 0.1, a = i * 2.4, big = i % 3 === 0, s = big ? bright[(i / 3) % 5].s : string, q = big ? 0.075 : 0.03; s.lathe(x + Math.cos(a) * r, y - q, z + Math.sin(a) * r, [[0, 0], [q * 0.75, q * 0.35], [q, q], [q * 0.75, q * 1.65], [0, q * 2]], big ? 10 : 6); }
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 + Math.PI / 2, b = a + 0.628, c = a - 0.628, P = (t: number, r: number): V3 => [x + Math.cos(t) * r, H + 0.5 + Math.sin(t) * r, z]; for (const d of [-0.06, 0.06]) { const m: V3 = [x, H + 0.5, z + d]; string.tri(m, P(c, 0.13), P(a, 0.32)); string.tri(m, P(a, 0.32), P(b, 0.13)); string.tri(P(a, 0.32), P(c, 0.13), m); string.tri(P(b, 0.13), P(a, 0.32), m); } }
    market.push(new THREE.Vector3(x, 2.6, z + 1.9));
  }
  const nameBoard = new THREE.MeshStandardMaterial({ map: names, emissiveMap: names, emissive: '#fff', emissiveIntensity: 0, roughness: 0.7 }); lit.push({ material: nameBoard, day: 0, night: 0.55 });
  g.add(string.mesh(warm, false), goods.mesh(bulbsDay), cloth.mesh(new THREE.MeshStandardMaterial({ ...planks, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), boardsOf.mesh(nameBoard), ...bright.filter((b) => !b.s.empty).map((b) => b.s.mesh(b.m)));

  await breath();
  /* ---- a waste container by the bridge, bins and a post box ---- */
  for (const [x, z] of [[-9.6, 58], [44, 60], [-47.6, -6], [21, 101.6]]) {
    const X = OX + x, Z = OY + z; steel.tint('#a9adb0');
    steel.quad([X - 0.6, 0.2, Z + 0.42], [X + 0.6, 0.2, Z + 0.42], [X + 0.68, 1.1, Z + 0.52], [X - 0.68, 1.1, Z + 0.52]); steel.quad([X + 0.6, 0.2, Z - 0.42], [X - 0.6, 0.2, Z - 0.42], [X - 0.68, 1.1, Z - 0.52], [X + 0.68, 1.1, Z - 0.52]); steel.quad([X + 0.6, 0.2, Z + 0.42], [X + 0.6, 0.2, Z - 0.42], [X + 0.68, 1.1, Z - 0.52], [X + 0.68, 1.1, Z + 0.52]); steel.quad([X - 0.6, 0.2, Z - 0.42], [X - 0.6, 0.2, Z + 0.42], [X - 0.68, 1.1, Z + 0.52], [X - 0.68, 1.1, Z - 0.52]);
    for (let k = -2; k <= 2; k++) steel.box(X + k * 0.25 - 0.03, 0.25, Z + 0.44, X + k * 0.25 + 0.03, 1.05, Z + 0.53);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI, b = ((k + 1) / 8) * Math.PI, P = (t: number, q: number): V3 => [X + q * 0.7, 1.1 + Math.sin(t) * 0.36, Z + Math.cos(t) * 0.55]; steel.quad(P(a, -1), P(a, 1), P(b, 1), P(b, -1)); }
    for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI, b = ((k + 1) / 8) * Math.PI; steel.tri([X + s * 0.7, 1.1, Z], [X + s * 0.7, 1.1 + Math.sin(s > 0 ? b : a) * 0.36, Z + Math.cos(s > 0 ? b : a) * 0.55], [X + s * 0.7, 1.1 + Math.sin(s > 0 ? a : b) * 0.36, Z + Math.cos(s > 0 ? a : b) * 0.55]); } for (const q of [-0.3, 0.3]) plain.tint('#1c1c1e').pipe([X + s * 0.5 - 0.03, 0.1, Z + q], [X + s * 0.5 + 0.03, 0.1, Z + q], 0.1, 0.1, 12, true); }
  }
  for (const p of of('bin')) { steel.tint('#3f5146'); steel.lathe(p.x, 0, p.y - 0.45, [[0, 0.05], [0.2, 0.05], [0.24, 0.75], [0.26, 0.78], [0.26, 0.82], [0.2, 0.82], [0.17, 0.4], [0, 0.4]], 18); }
  for (const p of of('postbox')) { const x = p.x, z = p.y - 0.45; plain.tint('#e0a90f').box(x - 0.24, 0.75, z - 0.17, x + 0.24, 1.42, z + 0.17); plain.tint('#1d2f5c').box(x - 0.25, 1.42, z - 0.18, x + 0.25, 1.5, z + 0.18); plain.tint('#1b1b1d').box(x - 0.17, 1.24, z + 0.165, x + 0.17, 1.28, z + 0.18); steel.tint('#55595e').pipe([x, 0, z], [x, 0.75, z], 0.045); }

  /* ---- Nikola Karev on his plinth ---- */
  for (const p of of('monument')) {
    const x = p.x, z = p.y - 0.9; blocks.tint('#cfcabd'); blocks.box(x - 2, 0, z - 1.4, x + 2, 0.18, z + 1.4, 2); blocks.box(x - 1.7, 0.18, z - 1.1, x + 1.7, 0.36, z + 1.1, 2); blocks.box(x - 0.85, 0.36, z - 0.7, x + 0.85, 2.3, z + 0.7, 2); blocks.box(x - 0.98, 2.3, z - 0.82, x + 0.98, 2.46, z + 0.82, 2);
    const bronze = new Shape().tint('#5a4a2e'), y = 2.46;
    for (const s of [-1, 1]) { bronze.pipe([x + s * 0.15, y, z + (s > 0 ? 0.1 : -0.06)], [x + s * 0.13, y + 1.05, z], 0.115, 0.15, 12); bronze.lathe(x + s * 0.15, y, z + (s > 0 ? 0.16 : 0), [[0, 0], [0.15, 0], [0.13, 0.12], [0, 0.16]], 12); }
    bronze.lathe(x, y + 0.7, z, [[0.36, 0], [0.3, 0.35], [0.26, 0.5], [0.33, 0.95], [0.3, 1.12], [0.12, 1.24], [0.09, 1.34]], 18); bronze.lathe(x, y + 2.0, z + 0.02, [[0, 0], [0.1, 0.03], [0.15, 0.14], [0.155, 0.24], [0.1, 0.35], [0, 0.38]], 16); bronze.lathe(x, y + 1.99, z + 0.12, [[0, 0], [0.07, 0.03], [0.08, 0.09], [0, 0.12]], 10);
    bronze.pipe([x + 0.34, y + 1.72, z], [x + 0.46, y + 1.32, z + 0.1], 0.095, 0.08, 10); bronze.pipe([x + 0.46, y + 1.32, z + 0.1], [x + 0.2, y + 1.22, z + 0.36], 0.08, 0.06, 10); bronze.pipe([x - 0.34, y + 1.72, z], [x - 0.46, y + 1.3, z - 0.02], 0.095, 0.08, 10); bronze.pipe([x - 0.46, y + 1.3, z - 0.02], [x - 0.44, y + 0.95, z + 0.12], 0.08, 0.06, 10);
    g.add(new THREE.Mesh(soften(bronze.geometry(), 0.3), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.85 })));
    const sign = drawn(512, 256, (c) => { c.fillStyle = '#6b5a36'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#c9b88a'; c.lineWidth = 8; c.strokeRect(14, 14, 484, 228); c.fillStyle = '#e3d6ae'; c.textAlign = 'center'; c.font = '700 56px Georgia, serif'; c.fillText('НИКОЛА КАРЕВ', 256, 118); c.font = '44px Georgia, serif'; c.fillText('1877 – 1905', 256, 190); });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55).translate(x, 1.5, z + 0.71), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.4, metalness: 0.5 })); g.add(q);
  }

  /* ---- the fountain ---- */
  const wet = new THREE.MeshStandardMaterial({ color: '#7fb0b8', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.78 }), jets = new THREE.Group();
  for (const p of of('fountain')) {
    const x0 = OX - 2, z0 = OY - 80, x1 = OX + 5, z1 = OY - 75; blocks.tint('#d9d4c8');
    for (const [a, b, c, d] of [[x0, z0, x1, z0 + 0.35], [x0, z1 - 0.35, x1, z1], [x0, z0, x0 + 0.35, z1], [x1 - 0.35, z0, x1, z1]]) blocks.box(a, 0, b, c, 0.5, d, 2);
    blocks.tint('#7fa3a6').box(x0, 0.02, z0, x1, 0.06, z1, 2); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; blocks.tint('#d9d4c8'); blocks.lathe(cx, 0, cz, [[0.7, 0], [0.5, 0.35], [0.22, 0.6], [0.2, 1.1], [0.9, 1.35], [0.95, 1.45], [0.8, 1.45], [0.1, 1.3]], 24); void p;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.6, z1 - z0 - 0.6).rotateX(-Math.PI / 2).translate(cx, 0.4, cz), wet); g.add(water);
    const spray = new THREE.BufferGeometry(), n = 420, from = new Float32Array(n * 3), seed = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { from.set([cx, 1.4, cz], i * 3); seed.set([(i * 0.618) % 1, (i * 0.7548) % 1], i * 2); }
    spray.setAttribute('position', new THREE.BufferAttribute(from, 3)); spray.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
    jets.add(new THREE.Points(spray, drops)); jets.frustumCulled = false;
  }
  g.add(jets);

  /* ---- kiosks, swings and the slide ---- */
  for (const p of of('kiosk')) {
    const x = p.x, z = p.y - 1.45, c = p.v ? '#8a3a2b' : '#2f5a48'; boards.tint('#c9a77c').box(x - 2, 0, z - 1.5, x + 2, 2.5, z + 1.5, 1.6); boards.tint('#8b6a48').box(x - 2.1, 0, z - 1.6, x + 2.1, 0.14, z + 1.6, 1.6); plain.tint(c).box(x - 2.35, 2.5, z - 1.85, x + 2.35, 2.72, z + 2.15);
    plain.tint('#1a1c1f').box(x - 1.5, 1.05, z + 1.49, x + 1.5, 2.15, z + 1.52); boards.tint('#e0c49a').box(x - 1.7, 0.96, z + 1.5, x + 1.7, 1.04, z + 1.92, 1.6);
    for (let k = 0; k < 8; k++) { plain.tint(k % 2 ? '#f0e9da' : c); const a = x - 2 + k * 0.5; plain.quad([a, 2.18, z + 2.5], [a + 0.5, 2.18, z + 2.5], [a + 0.5, 2.55, z + 1.52], [a, 2.55, z + 1.52]); plain.quad([a + 0.5, 2.17, z + 2.5], [a, 2.17, z + 2.5], [a, 2.54, z + 1.52], [a + 0.5, 2.54, z + 1.52]); }
    const name = p.v ? 'LA CUCINA' : 'КАФЕ СТАНИЦА', m = drawn(512, 96, (q) => { q.fillStyle = c; q.fillRect(0, 0, 512, 96); q.fillStyle = '#f5ecd8'; q.textAlign = 'center'; q.font = '700 58px Georgia, serif'; q.fillText(name, 256, 68); }), mat = new THREE.MeshStandardMaterial({ map: m, emissiveMap: m, emissive: '#fff', emissiveIntensity: 0 }); lit.push({ material: mat, day: 0, night: 0.8 });
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(3, 0.56).translate(x, 2.98, z + 2.0), mat)); plain.tint(c).box(x - 1.55, 2.68, z + 1.9, x + 1.55, 3.28, z + 1.99);
  }
  for (const p of of('swing')) { const x = p.x, z = p.y - 0.45; steel.tint(p.v ? '#b5402f' : '#2f6fa8'); for (const s of [-1.6, 1.6]) for (const d of [-0.7, 0.7]) steel.pipe([x + s, 0, z + d], [x + s, 2.2, z], 0.045, 0.045, 8); steel.pipe([x - 1.7, 2.2, z], [x + 1.7, 2.2, z], 0.05); steel.tint('#77797d'); for (const s of [-0.75, 0.75]) { for (const d of [-0.2, 0.2]) steel.pipe([x + s + d, 2.2, z], [x + s + d, 0.5, z], 0.01, 0.01, 4); boards.tint('#7a5230').box(x + s - 0.25, 0.46, z - 0.1, x + s + 0.25, 0.5, z + 0.1); } }
  for (const p of of('slide')) { const x = p.x, z = p.y - 0.6; steel.tint('#d0a32c'); for (const s of [-0.3, 0.3]) { steel.pipe([x + s, 0, z - 1.3], [x + s, 2.2, z - 0.9], 0.035); for (let k = 1; k < 6; k++) steel.pipe([x - 0.3, k * 0.27, z - 1.3 + k * 0.066], [x + 0.3, k * 0.27, z - 1.3 + k * 0.066], 0.02); } steel.tint('#c8ccd0'); steel.quad([x - 0.3, 0.22, z + 1.3], [x + 0.3, 0.22, z + 1.3], [x + 0.3, 1.6, z - 0.9], [x - 0.3, 1.6, z - 0.9]); steel.tint('#b5402f'); for (const s of [-0.32, 0.32]) steel.beam(x + s, z - 0.9, x + s, z - 0.88, 0.02, 1.6, 1.8); for (const s of [-0.32, 0.32]) steel.pipe([x + s, 1.72, z - 0.9], [x + s, 0.34, z + 1.3], 0.05); }
  g.add(steel.mesh(metal), plain.mesh(matte), boards.mesh(wood), blocks.mesh(block));
  return { group: g, lamps: [...bulbs.map((p) => new THREE.Vector3(p.x, 3.3, p.y - 0.45)), ...market] };
}

/** Water thrown up from the middle, falling back in a ring. */
export const drops = new THREE.ShaderMaterial({
  uniforms: { time: { value: 0 }, light: { value: 1 } }, transparent: true, depthWrite: false,
  vertexShader: `attribute vec2 seed; uniform float time; varying float a; void main(){ float t = fract(time * .62 + seed.x); float s = seed.y * 6.283 , r = .5 + .55 * fract(seed.y * 17.); vec3 p = position + vec3(cos(s) * r * t * 1.5, 3.6 * t - 4.9 * t * t, sin(s) * r * t * 1.5); a = (1. - t) * .8; vec4 v = modelViewMatrix * vec4(p, 1.); gl_PointSize = clamp(70. / -v.z, 1., 16.); gl_Position = projectionMatrix * v; }`,
  fragmentShader: `uniform float light; varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vec3(.86,.94,1.) * light, a * (1. - d) * .8); }`,
});
