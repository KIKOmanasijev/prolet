/** Pide, pizza and chicken breast with rice, on their plates; `left` thirds of it are still there. */
import * as THREE from 'three';

const skin = (color: string, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
const china = skin('#f4f1ea', 0.2), wood = skin('#8a5a32', 0.7), crust = skin('#c98a3c'), rim = skin('#a8662a'), cheese = skin('#f0c55a', 0.5), sauce = skin('#b8391f', 0.5), salami = skin('#8f2a20', 0.45), leaf = skin('#4c8a3a'), rice = skin('#f7f3e4', 0.6), chicken = skin('#d9a55e', 0.55), grill = skin('#6b3d1a'), tomato = skin('#d2382f', 0.35), meat = skin('#7a4326');
const memo = new Map<string, THREE.Group>();

export function food(kind: number, left: number): THREE.Object3D {
  const k = `${kind}-${left}`; let g = memo.get(k); if (!g) { g = make(kind, left); memo.set(k, g); } return g.clone();
}
function make(kind: number, left: number) {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, turn = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = turn; g.add(o); return o; };
  const plate = (r: number) => add(new THREE.LatheGeometry([[0, 0.002], [r * 0.62, 0.002], [r, 0.016], [r, 0.02], [r * 0.64, 0.008], [0, 0.008]].map(([x, y]) => new THREE.Vector2(x, y)), 32), china, 0, 0, 0);
  if (kind === 90) return board(add);
  if (kind === 0) {
    // A long boat of dough on a board, minced meat and cheese inside, cut across
    add(new THREE.BoxGeometry(0.4, 0.014, 0.16), wood, 0, 0.007, 0);
    for (let i = 0; i < left; i++) {
      const x = -0.115 + i * 0.115, end = i === 0 ? -1 : i === 2 ? 1 : 0, w = 0.108, half = 0.055, tip = end ? 0.022 : 0;
      const s = new THREE.Shape(); s.moveTo(-w / 2, end < 0 ? -0.012 : -half); if (end < 0) { s.lineTo(-w / 2 + 0.05, -half); } s.lineTo(end > 0 ? w / 2 - 0.05 : w / 2, -half); s.lineTo(w / 2 + (end > 0 ? tip : 0), end > 0 ? -0.012 : -half); s.lineTo(w / 2 + (end > 0 ? tip : 0), end > 0 ? 0.012 : half); s.lineTo(end > 0 ? w / 2 - 0.05 : w / 2, half); if (end < 0) s.lineTo(-w / 2 + 0.05, half); s.lineTo(-w / 2, end < 0 ? 0.012 : half);
      add(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }).rotateX(-Math.PI / 2), crust, x, 0.018, 0);
      add(new THREE.BoxGeometry(end ? 0.07 : 0.108, 0.006, 0.066), cheese, x - end * 0.018, 0.036, 0); for (const z of [-0.046, 0.046]) add(new THREE.CapsuleGeometry(0.011, end ? 0.05 : 0.09, 4, 8).rotateZ(Math.PI / 2), rim, x - end * 0.018, 0.037, z);
      for (let j = 0; j < 7; j++) add(new THREE.SphereGeometry(0.008, 6, 5), j % 3 ? meat : leaf, x - end * 0.015 + Math.sin(j * 2.4 + i) * 0.032, 0.04, Math.cos(j * 3.7 + i) * 0.024);
    }
  } else if (kind === 1) {
    plate(0.175);
    if (left) {
      // Two of six slices go with every third
      const part = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 36, 1, false, 0, (left / 3) * Math.PI * 2), inside = (a: number) => a < (left / 3) * Math.PI * 2;
      add(part(0.15, 0.012), crust, 0, 0.016, 0); add(part(0.134, 0.004), sauce, 0, 0.0235, 0); add(part(0.128, 0.004), cheese, 0, 0.0255, 0);
      add(new THREE.TorusGeometry(0.142, 0.01, 8, 40, (left / 3) * Math.PI * 2).rotateX(Math.PI / 2), rim, 0, 0.023, 0, left === 3 ? 0 : -Math.PI / 2 + (1 - left / 3) * Math.PI * 2 + (left === 2 ? Math.PI / 2 - (Math.PI * 2) / 3 : Math.PI / 2 - (Math.PI * 4) / 3));
      for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.3, r = i % 2 ? 0.095 : 0.055; if (inside(a)) add(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 14), salami, Math.sin(a) * r, 0.029, Math.cos(a) * r); }
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.65; if (inside(a)) add(new THREE.SphereGeometry(0.011, 8, 5).scale(1, 0.3, 0.55), leaf, Math.sin(a) * 0.078, 0.03, Math.cos(a) * 0.078, a); }
    }
  } else {
    plate(0.155);
    if (left) {
      add(new THREE.SphereGeometry(0.058, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62 * (0.4 + left * 0.2), left === 1 ? 0.6 : 1), rice, -0.05, 0.009, 0.01);
      for (let i = 0; i < 14 * left; i++) { const a = i * 2.4, r = 0.05 + (i % 4) * 0.007; add(new THREE.CapsuleGeometry(0.0022, 0.005, 2, 5).rotateZ(Math.PI / 2), rice, -0.05 + Math.sin(a) * r, 0.012, 0.01 + Math.cos(a) * r * (left === 1 ? 0.6 : 1), a); }
      // The fillet lies there in slices, with stripes from the grill
      for (let i = 0; i < left * 2; i++) { const z = -0.062 + i * 0.024; add(new THREE.CapsuleGeometry(0.0135, 0.062 - Math.abs(i - 2.5) * 0.007, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.85, 0.85), chicken, 0.05, 0.021, z, 0.12); for (const x of [0.03, 0.05, 0.07]) add(new THREE.BoxGeometry(0.005, 0.002, 0.016), grill, x, 0.0325, z, 0.4); }
      if (left > 1) { for (const [x, z] of [[-0.012, -0.085], [0.012, -0.092]]) add(new THREE.SphereGeometry(0.014, 12, 8), tomato, x, 0.018, z); for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.01, 7, 5).scale(1, 0.35, 0.6), leaf, -0.05 + Math.sin(i * 1.3) * 0.02, 0.048, 0.01 + Math.cos(i * 1.3) * 0.018, i); }
    }
  }
  return g;
}

/** Not to eat: an open board of табла with men and dice, see ../../shared/tabla.ts. */
function board(add: (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, turn?: number) => THREE.Mesh) {
  const dark = skin('#4a2a17', 0.5), field = skin('#c99a5e', 0.55), red = skin('#7b2f22', 0.6), pale = skin('#f0dcae', 0.6), light = skin('#f4e9cf', 0.35), brown = skin('#5a2420', 0.35), W = 0.42, D = 0.3; let g!: THREE.Object3D;
  g = add(new THREE.BoxGeometry(W, 0.012, D), dark, 0, 0.006, 0).parent!; for (const q of [-1, 1]) { add(new THREE.BoxGeometry(W / 2 - 0.02, 0.003, D - 0.024), field, q * W / 4, 0.0132, 0); add(new THREE.BoxGeometry(W, 0.016, 0.01), dark, 0, 0.016, q * (D / 2 - 0.005)); add(new THREE.BoxGeometry(0.01, 0.016, D), dark, q * (W / 2 - 0.005), 0.016, 0); }
  const X = (i: number) => (i - 5.5) * 0.031 + (i > 5 ? 0.01 : -0.01);
  for (let i = 0; i < 12; i++) for (const q of [-1, 1]) { const s = new THREE.Shape(); s.moveTo(-0.013, 0); s.lineTo(0.013, 0); s.lineTo(0, 0.115); s.closePath(); add(new THREE.ShapeGeometry(s).rotateX(q > 0 ? -Math.PI / 2 : Math.PI / 2).scale(1, 1, 1), i % 2 === (q > 0 ? 0 : 1) ? red : pale, X(i), 0.0152, q * (D / 2 - 0.013)); }
  red.side = pale.side = THREE.DoubleSide;
  for (const [i, q, n, m] of [[0, 1, 4, light], [4, 1, 3, brown], [6, 1, 5, brown], [11, 1, 2, light], [0, -1, 5, brown], [4, -1, 3, light], [6, -1, 4, light], [11, -1, 2, brown]] as const) for (let k = 0; k < n; k++) add(new THREE.CylinderGeometry(0.0125, 0.0125, 0.007, 18), m, X(i), 0.0185, q * (D / 2 - 0.026 - k * 0.0255));
  add(new THREE.BoxGeometry(0.014, 0.014, 0.014), light, 0.08, 0.022, 0.004, 0.5); add(new THREE.BoxGeometry(0.014, 0.014, 0.014), light, 0.105, 0.022, -0.008, 1.2); return g as THREE.Group;
}
