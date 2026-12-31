/** Prolet's terrace: the green frames with mesh and planters, the grey tiles, the strip with its name. The places are in shared/walk.ts. */
import * as THREE from 'three';
import { FRONT } from '../../shared/walk.js';
import { OX, OY } from '../../shared/world.js';
import { drawn, surface } from './assets.js';
import { Shape, type V3 } from './shape.js';

const GREEN = '#6b7d70', DARK = '#5c6d61', TOP = 1.12;
export function front() {
  const g = new THREE.Group(), steel = new Shape(), wood = new Shape(), net = new Shape(), soil = new Shape(), floor = new Shape(), strip = new Shape(), cover = new Shape(), Z = OY + FRONT.z;
  const at = (x: number, z: number): [number, number] => [x + OX, z + OY];

  /* ---- a frame: posts, a bar below and above, mesh between them ---- */
  const frame = (ax: number, az: number, bx: number, bz: number) => {
    const l = Math.hypot(bx - ax, bz - az), P = (t: number, y: number): V3 => [ax + (bx - ax) * t, y, az + (bz - az) * t];
    steel.tint(GREEN); for (const t of [0, 1]) steel.box(P(t, 0)[0] - 0.03, 0.05, P(t, 0)[2] - 0.03, P(t, 0)[0] + 0.03, TOP, P(t, 0)[2] + 0.03);
    for (const [x,,z] of [P(0,0),P(1,0)]) {
      steel.tint(DARK).box(x-.065,.013,z-.065,x+.065,.051,z+.065);
      steel.tint('#9d9c93');
      for (const s of [-1,1]) steel.pipe([x+s*.047,.051,z+.043],[x+s*.047,.06,z+.043],.01,.009,6,true);
    }
    steel.tint(GREEN).beam(ax, az, bx, bz, 0.05, 0.1, 0.16); steel.beam(ax, az, bx, bz, 0.05, TOP - 0.06, TOP);
    wood.tint('#6a5647').beam(ax, az, bx, bz, 0.2, TOP, TOP + 0.045, 1.5);
    net.quad(P(0, 0.16), P(1, 0.16), P(1, TOP - 0.06), P(0, TOP - 0.06), [0, 0, l / 0.6, 0.9 / 0.6]);
  };
  for (const [a, b, planter] of FRONT.panels) {
    frame(a + OX + 0.04, Z, b + OX - 0.04, Z);
    if (!planter) continue;
    // Towards the park, on four wheels, with what the winter left of the plants
    const x0 = a + OX + 0.12, x1 = b + OX - 0.12, z0 = Z - 0.55, z1 = Z - 0.06, e = 0.04;
    steel.tint(DARK).box(x0, 0.12, z0, x1, 0.62, z0 + e); steel.box(x0, 0.12, z1 - e, x1, 0.62, z1); steel.box(x0, 0.12, z0, x0 + e, 0.62, z1); steel.box(x1 - e, 0.12, z0, x1, 0.62, z1); steel.box(x0, 0.1, z0, x1, 0.13, z1);
    steel.tint('#23262a'); for (const x of [x0 + 0.12, x1 - 0.12]) for (const z of [z0 + 0.08, z1 - 0.08]) steel.pipe([x - 0.02, 0.055, z], [x + 0.02, 0.055, z], 0.055, 0.055, 8, true);
    steel.tint(GREEN);
    for (const z of [z0,z1]) steel.beam(x0-.012,z,x1+.012,z,.055,.603,.632);
    soil.tint('#3a2c22').box(x0 + e, 0.5, z0 + e, x1 - e, 0.56, z1 - e);
    for (let x = x0 + 0.14, k = 0; x < x1 - 0.1; x += 0.13, k++) { const z = (z0 + z1) / 2 + Math.sin(k * 2.7) * 0.12, h = 0.2 + ((k * 7) % 5) * 0.06; soil.tint(['#6d6a45', '#7d5a3c', '#4f6a3c', '#8a7a55'][k % 4]); for (let i = 0; i < 4; i++) { const t = i * 1.6 + k; soil.pipe([x, 0.55, z], [x + Math.cos(t) * 0.1, 0.55 + h, z + Math.sin(t) * 0.1], 0.012, 0.004, 4); } }
  }
  frame(FRONT.x1 + OX, FRONT.side[0] + OY, FRONT.x1 + OX, (FRONT.side[0] + FRONT.side[1]) / 2 + OY); frame(FRONT.x1 + OX, (FRONT.side[0] + FRONT.side[1]) / 2 + OY, FRONT.x1 + OX, FRONT.side[1] + OY);

  /* ---- the floor: large grey tiles up to a strip with the name, read from the door ---- */
  const S = 0.9, x0 = OX - 4, x1 = OX + FRONT.x1, z0 = Z + 0.42, z1 = OY - 2.5;
  floor.quad([x0, 0.012, z1], [x1, 0.012, z1], [x1, 0.012, z0], [x0, 0.012, z0], [0, 0, (x1 - x0) / S / 4, (z1 - z0) / S / 4]);
  strip.quad([x0, 0.014, z0], [x1, 0.014, z0], [x1, 0.014, z0 - 0.32], [x0, 0.014, z0 - 0.32], [0, 0, (x1 - x0) / 2.6, 1]);
  // Outside, long slabs of pale granite
  const out = new Shape(), ox1 = OX + 30.9, oz0 = OY - 11, oz1 = Z + 0.12;
  out.quad([OX - 6, 0.01, oz1], [ox1, 0.01, oz1], [ox1, 0.01, oz0], [OX - 6, 0.01, oz0], [0, 0, (ox1 - OX + 6) / 3.6, (oz1 - oz0) / 1.8]);
  const granite = drawn(512, 256, (c) => { for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const v = 158 + (((i + 4) * 7 + j * 5) % 9) * 4, x = i * 128 + (j % 2) * 64; c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; c.fillRect(x, j * 64, 128, 64); c.strokeStyle = '#77756f'; c.lineWidth = 2; c.strokeRect(x, j * 64, 128, 64); } for (let k = 0; k < 2600; k++) { c.fillStyle = k % 2 ? 'rgba(255,255,255,.12)' : 'rgba(50,50,50,.12)'; c.fillRect((k * 197) % 512, (k * 89 + (k >> 4)) % 256, 2, 2); } });
  const tiles = drawn(512, 512, (c) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 128 + ((i * 5 + j * 3) % 7) * 3; c.fillStyle = `rgb(${v},${v + 5},${v + 10})`; c.fillRect(i * 128, j * 128, 128, 128); for (let k = 0; k < 70; k++) { c.fillStyle = `rgba(${k % 2 ? '255,255,255' : '40,45,55'},.035)`; const r = 4 + ((k * 13) % 22); c.beginPath(); c.arc(i * 128 + ((k * 47 + j * 31) % 128), j * 128 + ((k * 71 + i * 17) % 128), r, 0, 7); c.fill(); } } c.strokeStyle = '#5d6269'; c.lineWidth = 2; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, 512); c.moveTo(0, i * 128); c.lineTo(512, i * 128); c.stroke(); } });
  const words = drawn(512, 64, (c) => { c.fillStyle = '#c3c6c8'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#1b1d20'; c.font = 'italic 900 40px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PROLET BAR', 256, 34, 330); });
  const wire = drawn(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = '#4f5f55'; c.lineWidth = 2.6; for (let i = 0; i < 8; i++) { const p = (i + 0.5) * 32; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, 256); c.moveTo(0, p); c.lineTo(256, p); c.stroke(); } });
  for (const t of [tiles, words, wire, granite]) t.wrapS = t.wrapT = THREE.RepeatWrapping;

  /* ---- the tall post of dark steel, the hole in the paving around the linden, the ashtray, a table under its cover ---- */
  { const [x, z] = at(FRONT.post[0] + 0.5, FRONT.post[1] + 0.5); steel.tint('#4a4540').box(x - 0.14, 0, z - 0.09, x + 0.14, 4.9, z + 0.09); steel.tint('#8b8d8e').box(x - 0.32, 0, z - 0.26, x + 0.32, 0.03, z + 0.26); }
  { const [x, z] = at(FRONT.tree[0] + 0.5, FRONT.tree[1] + 0.5); soil.tint('#4b3d30').box(x - 0.7, 0, z - 0.7, x + 0.7, 0.016, z + 0.7); }
  { const [x, z] = at(...FRONT.ash); steel.tint('#8e9296').pipe([x, 0, z], [x, 0.72, z], 0.13, 0.13, 14, true); steel.tint('#24272a').box(x - 0.09, 0.5, z - 0.135, x + 0.09, 0.6, z + 0.1); }
  { const [x, z] = at(...FRONT.covered); cover.tint('#9a9ea6'); cover.lathe(x, 0.02, z, [[0.85, 0], [0.78, 0.35], [0.62, 0.66], [0.55, 0.74], [0, 0.77]], 9); steel.tint('#2a2c30').pipe([x - 1.35, 0, z + 0.5], [x - 1.35, 0.72, z + 0.5], 0.035, 0.035, 8); steel.pipe([x - 1.35, 0.72, z + 0.5], [x - 1.35, 0.75, z + 0.5], 0.36, 0.36, 20, true); steel.pipe([x - 1.35, 0, z + 0.5], [x - 1.35, 0.03, z + 0.5], 0.24, 0.24, 16, true); }

  /* ---- the name of the beer on the edge of the awning, to both sides ---- */
  { const beer = drawn(512, 96, (c) => { c.fillStyle = '#2f2925'; c.fillRect(0, 0, 512, 96); c.strokeStyle = c.fillStyle = '#b9ad9c'; c.lineWidth = 5; c.strokeRect(96, 10, 320, 76); c.font = '900 56px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('СКОПСКО', 256, 51, 290); }), edge = new Shape(), y0 = 2.4, y1 = 2.58, z = OY - 4.55;
    for (const m of [3, 7.3, 11.5, 15, 19.4]) for (const s of [1, -1]) edge.quad([OX + m - 0.48 * s, y0, z + 0.1 * s], [OX + m + 0.48 * s, y0, z + 0.1 * s], [OX + m + 0.48 * s, y1, z + 0.1 * s], [OX + m - 0.48 * s, y1, z + 0.1 * s], [0, 0, 1, 1]);
    g.add(edge.mesh(new THREE.MeshStandardMaterial({ map: beer, roughness: 0.8 }), false)); }

  const flat = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });
  g.add(steel.mesh(flat({ vertexColors: true, metalness: 0.2 })), wood.mesh(flat({ ...surface('wood_planks'), color: new THREE.Color(2.2,2.2,2.2), vertexColors: true, roughness: .56 })), soil.mesh(flat({ vertexColors: true, roughness: 0.95 })), cover.mesh(flat({ vertexColors: true, roughness: 0.35, side: THREE.DoubleSide })));
  g.add(net.mesh(flat({ map: wire, alphaTest: 0.35, side: THREE.DoubleSide })), floor.mesh(flat({ map: tiles, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }), false), strip.mesh(flat({ map: words, polygonOffset: true, polygonOffsetFactor: -3 }), false));
  g.add(out.mesh(flat({ map: granite, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1 }), false));
  return g;
}
