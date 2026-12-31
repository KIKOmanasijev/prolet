/** In front of Prolet and beside it, from photos of December 2026: the upper floors of the row, La Cucina, the fence of the yard, the playground, leaves on the lawn. Sizes are judged by doors and people. */
import * as THREE from 'three';
import { FENCES, GATEPOST } from '../../shared/walk.js';
import { idx, OX, OY, T, type World } from '../../shared/world.js';
import { drawn, surface } from './assets.js';
import { soften } from './cars.js';
import { Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

const X = OX, Z = OY, IRON = '#1f2226', GREEN = '#1f4a38', LEAF = '#4fc22e', RED = '#c9252b';

export async function makePark(world: World, lit: Lit[]) {
  const g = new THREE.Group(), plaster = await surface('painted_plaster_wall');
  const mat = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
  const wall = new Shape(), plain = new Shape(), steel = new Shape(), dark = new Shape(), clear = new Shape(), glow = new Shape(), both = new Shape();
  const box = (s: Shape, c: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => s.tint(c).box(X + x0, y0, Z + z0, X + x1, y1, Z + z1, 2);
  /** A window in the line of a wall, whichever way that runs: dark glass, a frame, n wings. */
  const pane = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number, frame: string, n = 2) => {
    const at = (t: number): [number, number] => [X + ax + (bx - ax) * t, Z + az + (bz - az) * t], bar = (a: number, b: number, lo: number, hi: number) => plain.beam(...at(a), ...at(b), 0.14, lo, hi), e = 0.07 / Math.hypot(bx - ax, bz - az);
    // The glazed face stands proud of the slab. A deep sill and the shadow of the drip break the plaster.
    if (az === bz && az === -1.2) {
      box(plain, '#b3afa6', ax-.12,y0-.085,az-.225,bx+.12,y0-.045,az+.06);
      box(plain, '#787572', ax-.095,y0-.098,az-.21,bx+.095,y0-.085,az-.14);
      box(plain, '#b9b8b4', ax-.08,y1+.04,az-.12,bx+.08,y1+.15,az+.02);
      // Keep the cloth on the outside of the opaque backing, recessed from the frame.
      for (const sign of [-1,1]) {
        const edge = sign > 0 ? ax+.066 : bx-.066;
        const width = Math.min(.32, (bx-ax)*.2);
        for (let k=0;k<7;k++) {
          const l = edge + sign*width*k/7, r = edge + sign*width*(k+1)/7;
          box(plain, k%2 ? '#555457' : '#777475', Math.min(l,r),y0+.045,az-.038-.006*(k%2),Math.max(l,r),y1-.045,az-.031);
        }
      }
    }
    dark.tint('#26323b').beam(...at(0), ...at(1), 0.06, y0, y1); plain.tint(frame); bar(-e, 1 + e, y0 - 0.07, y0 + 0.05); bar(-e, 1 + e, y1 - 0.05, y1 + 0.07); for (let i = 0; i <= n; i++) bar(i / n - e, i / n + e, y0, y1);
  };
  /** An air conditioner on a wall that looks north. */
  const cooler = (x: number, y: number, z: number, h = 0.6) => { box(plain, '#e6e4de', x, y, z - 0.36, x + 0.85, y + h, z - 0.04); for (let q = 0.3; q < h; q += 0.6) for (const [r, c] of [[0.23, '#3a3d42'], [0.07, '#8b8e92']] as const) plain.tint(c).pipe([X + x + 0.33, y + q, Z + z - 0.36], [X + x + 0.33, y + q, Z + z - 0.375 - (r < 0.1 ? 0.01 : 0)], r, r, 14, true); };
  /** Letters on a wall that looks north. */
  const board = (w: number, h: number, bg: string, fg: string, t: string, spots: V3[], night = 0, font = '700 74px Georgia, serif') => {
    const map = drawn(512, Math.round((512 * h) / w), (c) => { c.fillStyle = bg; c.fillRect(0, 0, 512, 999); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font; c.fillText(t, 256, (256 * h) / w, 480); }), m = new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...(night ? { emissive: '#fff', emissiveMap: map, emissiveIntensity: 0 } : {}) });
    if (night) lit.push({ material: m, day: night * 0.3, night }); for (const [x, y, z] of spots) g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(X + x, y, Z + z), m));
  };

  /* ---- the floor above Prolet: white, a flat parapet that juts out, a balcony with thin rails ---- */
  const N = -1.2, W = '#ffffff';
  box(wall, W, 3.4, 3.4, N, 22.7, 6.2, 13.1); box(wall, W, 3.1, 6.2, N - 0.45, 22.7, 7.15, 13.4); box(plain, '#85888c', 3.05, 7.15, N - 0.5, 22.75, 7.2, 13.45);
  pane(18.6, N, 20.2, N, 4.4, 5.7, '#8e9297'); pane(11.4, N, 12.6, N, 4.6, 5.7, '#8e9297', 1); pane(6.6, N, 8.6, N, 3.55, 5.75, '#8e9297'); for (const z of [2, 6, 10]) pane(3.4, z, 3.4, z + 1.5, 4.4, 5.7, '#8e9297'); for (const x of [6, 11, 17]) pane(x, 13.1, x + 1.5, 13.1, 4.4, 5.7, '#8e9297');
  for (const [x,y] of [[4.4,5.1],[9.4,3.62]]) {
    for (let j=0;j<12;j++) {
      const dy = (j-5.5)*.036, span = Math.sqrt(.228**2-dy**2);
      box(plain,'#a6a6a2',x+.33-span,y+.3+dy,N-.385,x+.33+span,y+.3+dy+.009,N-.377);
    }
    for (const dx of [.1,.7]) box(steel,'#6e706d',x+dx,y-.04,N-.38,x+dx+.03,y,N);
    steel.tint('#99958f').pipe([X+x+.8,y+.16,Z+N-.13],[X+x+.99,y+.16,Z+N-.13],.025,.025,6);
    steel.pipe([X+x+.99,y+.16,Z+N-.13],[X+x+.99,3.44,Z+N-.13],.025,.025,6);
  }
  cooler(4.4, 5.1, N); cooler(9.4, 3.62, N); cooler(-1.2, 0.1, -2.55, 1.25);
  box(plain, '#cfcdc8', 4, 3.36, N - 1, 11, 3.48, N); steel.tint('#a9acb0'); for (const y of [3.6, 4.45]) { steel.pipe([X + 4, y, Z + N - 0.96], [X + 11, y, Z + N - 0.96], 0.018, 0.018, 5); for (const x of [4, 11]) steel.pipe([X + x, y, Z + N - 0.96], [X + x, y, Z + N], 0.018, 0.018, 5); } for (let x = 4; x <= 11.01; x += 0.14) steel.pipe([X + x, 3.48, Z + N - 0.96], [X + x, 4.45, Z + N - 0.96], 0.008, 0.008, 4);

  /* ---- the half above La Cucina: grey-brown plaster, a balcony cut into the corner, a shallow tin roof ---- */
  const F = N, B = '#d6c9b5';
  box(wall, B, 22.7, 3, F, 29.8, 6.3, 4.6); box(wall, B, 29.8, 3, F + 1.5, 33.9, 6.3, 4.6); box(wall, B, 29.8, 5.75, F, 33.9, 6.3, F + 1.5); box(wall, '#c6b8a3', 29.6, 2.95, F - 0.75, 34, 3.95, F - 0.6); box(wall, '#c6b8a3', 33.86, 2.95, F - 0.75, 34, 3.95, F + 1.5); box(wall, '#c6b8a3', 29.6, 2.95, F - 0.75, 29.75, 3.95, F); box(wall, '#c6b8a3', 29.6, 2.9, F - 0.75, 34, 3.05, F + 1.5);
  steel.tint('#8d9095').pipe([X + 29.7, 4.15, Z + F - 0.67], [X + 33.93, 4.15, Z + F - 0.67], 0.025, 0.025, 6);
  pane(24.6, F, 26.9, F, 4.1, 5.5, '#f2f1ee'); pane(30.4, F + 1.5, 31.5, F + 1.5, 4, 5.4, '#f2f1ee', 1); pane(32.1, F + 1.5, 33, F + 1.5, 3.1, 5.4, '#f2f1ee', 1); pane(33.9, 1.4, 33.9, 2.9, 4.1, 5.4, '#f2f1ee'); cooler(23.3, 4.1, F);
  { const e = (x: number, z: number, y: number): V3 => [X + x, y, Z + z], [a, b, c, d] = [22.5, 34.5, F - 0.6, 5]; both.tint('#b7bbbf').quad(e(a, d, 6.95), e(b, d, 6.95), e(b, c, 6.35), e(a, c, 6.35)); box(plain, '#74777b', a, 6.22, c, b, 6.36, c + 0.12); wall.tint(B).tri(e(33.9, 4.6, 6.3), e(33.9, F, 6.3), e(33.9, 4.6, 6.9)); }
  for (const x of [26.2, 27.6]) { box(wall, '#7d5a4c', x, 6.4, 1.2, x + 0.5, 7.5, 1.7); box(plain, '#8c8780', x - 0.06, 7.5, 1.14, x + 0.56, 7.58, 1.76); }
  both.tint('#1f2c44').quad([X + 25.4, 6.7, Z - 0.6], [X + 23.6, 6.7, Z - 0.6], [X + 23.6, 7.6, Z + 0.5], [X + 25.4, 7.6, Z + 0.5]); steel.tint('#d5d7da').pipe([X + 23.5, 7.75, Z + 0.6], [X + 25.5, 7.75, Z + 0.6], 0.22, 0.22, 12, true);

  /* ---- La Cucina: dark steel and glass, lights around every pane, tables behind it and on the deck ---- */
  const V = -4, posts = [23, 24.95, 26.5, 28.4, 29.65, 31, 32.5, 34], room = new Shape(); // the room shines a little by itself, or the glass would look into a black hole
  const inside = (c: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => room.tint(c).box(X + x0, y0, Z + z0, X + x1, y1, Z + z1, 2);
  inside('#6b5a48', 22.9, 0, -0.4, 34, 2.52, -0.2); inside('#4d4137', 22.9, 0, V, 34, 0.05, -0.4); inside('#3a332c', 22.9, 2.46, V, 34, 2.52, -0.4); inside('#7a5231', 24, 0.05, -1.5, 28, 1.1, -0.9); inside('#a8987b', 23.9, 1.1, -1.55, 28.1, 1.15, -0.85);
  for (const y of [1.45, 1.9]) { inside('#8a5f3a', 24, y, -0.65, 32, y + 0.04, -0.4); for (let x = 24.1, k = 0; x < 32; x += 0.19, k++) inside(['#5d6b3c', '#7a3a2a', '#a98f5a', '#39434a'][(k * 7 + (y > 1.6 ? 2 : 0)) % 4], x, y + 0.04, -0.6, x + 0.08, y + 0.22 + (k % 3) * 0.05, -0.52); }
  // White wooden chairs and tables behind the glass
  for (const x of [23.9, 25.7, 27.4, 31.7, 33.2]) { const z = -3.2; inside('#a29a8b', x - 0.4, 0.72, z - 0.35, x + 0.4, 0.76, z + 0.35); inside('#8f887a', x - 0.05, 0.05, z - 0.05, x + 0.05, 0.72, z + 0.05); for (const d of [-1, 1]) { const c = x + d * 0.62; inside('#b8b0a0', c - 0.2, 0.43, z - 0.2, c + 0.2, 0.47, z + 0.2); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) inside('#b8b0a0', c + a * 0.18 - 0.02, 0.05, z + b * 0.18 - 0.02, c + a * 0.18 + 0.02, a === d ? 1.05 : 0.43, z + b * 0.18 + 0.02); for (const y of [0.6, 0.78, 0.96]) inside('#b8b0a0', c + d * 0.18 - 0.012, y, z - 0.17, c + d * 0.18 + 0.012, y + 0.07, z + 0.17); } }
  // The roof of the glass room: dark, sloping to the park, a pale edge below it
  both.tint('#4a443d').quad([X + 34.4, 2.58, Z + V - 0.55], [X + 22.46, 2.58, Z + V - 0.55], [X + 22.46, 3.2, Z + F], [X + 34.4, 3.2, Z + F]); box(plain, '#b4b8ba', 22.46, 2.46, V - 0.58, 34.4, 2.58, V - 0.54); box(plain, IRON, 22.8, 2.46, V - 0.06, 34.1, 2.58, V + 0.06); box(wall, B, 33.8, 0, F, 34, 3, 4.6);
  for (const x of posts) box(steel, IRON, x - 0.04, 0, V - 0.04, x + 0.04, 2.5, V + 0.04); box(steel, IRON, 22.9, 0, V - 0.04, 34, 0.1, V + 0.04); for (const z of [-3.1, F]) box(steel, IRON, 33.95, 0, z - 0.05, 34.05, 2.54, z + 0.05);
  clear.quad([X + 34, 0.1, Z + V], [X + 22.9, 0.1, Z + V], [X + 22.9, 2.46, Z + V], [X + 34, 2.46, Z + V]); clear.quad([X + 34, 0.1, Z + F], [X + 34, 0.1, Z + V], [X + 34, 2.46, Z + V], [X + 34, 2.46, Z + F]);
  // Garlands of fir with warm lights at the ends, beside the door and along the top; strings of lights in the panes
  const bulb = (x: number, y: number, z: number, r = 0.014) => glow.tint('#ffd9a0').lathe(X + x, y, Z + z, [[0, -r], [r, 0], [0, r]], 5);
  const fir = (x: number, y: number, k: number, r: number) => { both.tint(['#24402a', '#2f5233', '#1d3524'][k % 3]); for (let n = 0; n < 7; n++) { const a = n * 0.9 + k * 1.7, c = Math.cos(a) * r, d = Math.sin(a) * r, w = r * 0.16, z = Z + V - 0.09 - (n % 3) * 0.05; both.quad([X + x - d * 0.16, y + c * 0.16, z], [X + x + d * 0.16, y - c * 0.16, z], [X + x + c + d * 0.1, y + d - c * 0.1, z - 0.03 + w], [X + x + c - d * 0.1, y + d + c * 0.1, z - 0.03 - w]); } if (k % 2) bulb(x + Math.sin(k * 2.1) * r * 0.6, y + Math.cos(k * 1.3) * 0.04, V - 0.24, 0.019); if (k % 9 === 4) glow.tint('#e8e2d2').lathe(X + x + Math.cos(k) * 0.07, y, Z + V - 0.23, [[0, -0.04], [0.035, -0.02], [0.04, 0], [0.035, 0.02], [0, 0.04]], 8); };
  for (const x of [23.05, 28.4, 30.45, 33.95]) for (let y = 0.15, k = 0; y < 2.5; y += 0.075, k++) fir(x + Math.sin(k * 2.3) * 0.05, y, k, 0.15); for (let x = 22.95, k = 0; x < 34.05; x += 0.085, k++) fir(x, 2.41 + Math.sin(k * 0.55) * 0.035, k, 0.13);
  for (const x of [24.2, 26.1, 27.2, 31.9, 33.1]) for (let y = 0.4, k = 0; y < 2.35; y += 0.13, k++) bulb(x + Math.sin(k * 1.9 + x) * 0.03, y, V + 0.05, 0.009); for (const x of [25, 27.5, 30, 32.5]) glow.tint('#fff0d6').lathe(X + x, 2.3, Z - 2.6, [[0, 0], [0.09, 0.05], [0.09, 0.14], [0, 0.2]], 12);
  board(0.95, 0.2, '#16181a', '#c9a44c', 'LA CUCINA', [[29.03, 1.72, V - 0.05]], 0.3, '700 80px Arial, sans-serif'); board(0.3, 0.42, '#f1f0ec', '#55585c', '≡', [[29.2, 1.28, V - 0.05]], 0, '700 380px Arial, sans-serif'); box(steel, '#8d9095', 28.58, 0.95, V - 0.1, 28.61, 1.35, V - 0.06);
  board(2.6, 0.4, '#140606', '#ff3a2a', 'LA CUCINA', [[36.2, 1.75, -6.42]], 1.6, '900 82px "Courier New", monospace'); board(0.5, 0.5, RED, '#ffffff', 'illy', [[25.7, 2.02, V - 0.06], [31.3, 1.95, V - 0.06]], 0.4, 'italic 700 270px "Brush Script MT", "Segoe Script", Georgia, serif');
  steel.tint('#23262a').pipe([X + 34.45, 2.1, Z + V - 0.05], [X + 34.45, 2.1, Z + V + 0.03], 0.32, 0.32, 24, true); steel.tint('#d9d3c2').pipe([X + 34.45, 2.1, Z + V - 0.06], [X + 34.45, 2.1, Z + V - 0.05], 0.27, 0.27, 24, true);
  // The big plush bear that hangs beside the door, arms and legs down
  { const x = X + 27.85, z = Z + V - 0.24, s = new Shape(), egg = (a: number, y: number, r: number, h: number, c = '#f0e8d8', o = 0) => s.tint(c).lathe(x + a, y - h, z - o, Array.from({ length: 11 }, (_, i): [number, number] => [Math.sin((i / 10) * Math.PI) * r, h - Math.cos((i / 10) * Math.PI) * h]), 18);
    egg(0, 2.36, 0.2, 0.19); egg(0, 1.86, 0.2, 0.36); for (const q of [-1, 1]) { egg(q * 0.15, 2.52, 0.065, 0.065); egg(q * 0.25, 1.84, 0.075, 0.29); egg(q * 0.11, 1.4, 0.1, 0.34); egg(q * 0.12, 1.12, 0.095, 0.085, '#e6dcc8', 0.05); egg(q * 0.07, 2.4, 0.014, 0.018, '#26211d', 0.185); } egg(0, 2.32, 0.075, 0.06, '#e6dcc8', 0.16); egg(0, 2.345, 0.022, 0.016, '#26211d', 0.23);
    const bear = new THREE.Mesh(soften(s.geometry(), 0.3), mat({ roughness: 0.95 })); bear.position.y = -0.22; bear.castShadow = true; g.add(bear); }
  // The deck: grey tiles, a brown board along the edge, a strip of white pebbles
  for (let i = 0; i < 19; i++) for (let j = 0; j < 4; j++) box(plain, ['#8b8e90', '#94979a', '#868a8c'][(i * 5 + j * 3) % 3], 22.9 + i * 0.6, 0, -6.4 + j * 0.5, 22.9 + (i + 1) * 0.6 - 0.008, 0.08, -6.4 + (j + 1) * 0.5 - 0.008); box(plain, '#5e4634', 22.9, 0, -6.47, 34.3, 0.11, -6.4);
  for (let x = 22.95, k = 0; x < 34.3; x += 0.05, k++) plain.tint(['#e4e1d8', '#c9c5ba', '#d8d3c6'][k % 3]).lathe(X + x, 0, Z - 6.52 - ((k * 7) % 5) * 0.065, [[0.036, 0], [0.03, 0.022], [0, 0.032]], 5);
  const seat = (x: number, z: number, a: number) => { const P = (u: number, y: number, w: number): V3 => [X + x + Math.cos(a) * u - Math.sin(a) * w, y, Z + z + Math.sin(a) * u + Math.cos(a) * w]; steel.tint(IRON); for (const w of [-0.18, 0.18]) { steel.pipe(P(-0.2, 0.08, w), P(0.18, 0.47, w), 0.011, 0.011, 5); steel.pipe(P(0.2, 0.08, w), P(-0.2, 0.9, w), 0.011, 0.011, 5); } for (let k = 0; k < 4; k++) steel.beam(P(-0.17 + k * 0.11, 0, 0.19)[0], P(-0.17 + k * 0.11, 0, 0.19)[2], P(-0.17 + k * 0.11, 0, -0.19)[0], P(-0.17 + k * 0.11, 0, -0.19)[2], 0.08, 0.46, 0.48); for (const y of [0.7, 0.84]) steel.beam(P(-0.18, 0, 0.19)[0], P(-0.18, 0, 0.19)[2], P(-0.18, 0, -0.19)[0], P(-0.18, 0, -0.19)[2], 0.02, y, y + 0.07); };
  const table = (x: number, z: number, c = IRON) => { steel.tint(c).pipe([X + x, 0.08, Z + z], [X + x, 0.72, Z + z], 0.025, 0.025, 6); steel.lathe(X + x, 0.08, Z + z, [[0.24, 0], [0.2, 0.03], [0.03, 0.05]], 14); steel.lathe(X + x, 0.72, Z + z, [[0, 0], [0.33, 0], [0.33, 0.025], [0, 0.025]], 20); };
  for (const [x, z] of [[24.8, -5.4], [27.5, -5.4], [33.4, -5.4]]) { table(x, z); seat(x - 0.65, z + 0.1, 0.2); seat(x + 0.65, z + 0.1, Math.PI - 0.2); if (x < 26) seat(x, z - 0.6, Math.PI / 2); }
  // Four beer crates on top of each other, a white badge on each
  { const crate = drawn(256, 192, (c) => { c.fillStyle = '#d8381f'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#b52a15'; c.fillRect(0, 0, 256, 12); c.fillRect(0, 180, 256, 12); c.fillStyle = '#f4f1ea'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 7; c.beginPath(); c.ellipse(128, 100, 92, 46, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1b1b1b'; c.font = '900 38px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('СКОПСКО', 128, 102, 150); });
    const o = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.31, 0.32), new THREE.MeshStandardMaterial({ map: crate, roughness: 0.6 }), 4); for (let k = 0; k < 4; k++) o.setMatrixAt(k, new THREE.Matrix4().makeRotationY(0.12 + (k % 2) * 0.03).setPosition(X + 32.2, 0.24 + k * 0.32, Z - 6.1)); o.castShadow = o.receiveShadow = true; g.add(o); }
  const frond = (x: number, y: number, z: number, n: number, r: number, c: string, w = 0.09) => { both.tint(c); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, P = (t: number, s: number): V3 => [X + x + Math.cos(a) * r * t - Math.sin(a) * w * s * (1.2 - t), y + Math.sin(t * 2.6) * r * 0.42, Z + z + Math.sin(a) * r * t + Math.cos(a) * w * s * (1.2 - t)]; for (let t = 0; t < 1; t += 0.25) both.quad(P(t, 1), P(t, -1), P(t + 0.25, -1), P(t + 0.25, 1)); } };
  plain.tint('#4a3f36').lathe(X + 34.8, 0.07, Z - 5.6, [[0.16, 0], [0.22, 0.36], [0.18, 0.36]], 12); plain.tint('#6b5138').pipe([X + 34.8, 0.4, Z - 5.6], [X + 34.8, 0.95, Z - 5.6], 0.05, 0.04, 7); frond(34.8, 0.95, -5.6, 13, 0.8, '#3f6d33'); frond(34.8, 1.05, -5.6, 8, 0.6, '#578a41');
  box(plain, '#4a3f36', 22.75, 0, -5.1, 23.15, 0.8, -4.7); for (let k = 0; k < 4; k++) frond(22.95 + Math.sin(k * 2) * 0.12, 0.85 + k * 0.1, -4.9 + Math.cos(k * 2) * 0.12, 12, 0.42, k % 2 ? '#2f4a30' : '#3d5b39', 0.06);

  /* ---- fences and rails; their places are in shared/walk.ts ---- */
  for (const [kind, [ax, az], [bx, bz]] of FENCES) {
    const l = Math.hypot(bx - ax, bz - az), P = (s: number): [number, number] => [X + ax + ((bx - ax) * s) / l, Z + az + ((bz - az) * s) / l], bar = (q: Shape, s0: number, s1: number, w: number, y0: number, y1: number) => q.beam(...P(s0), ...P(s1), w, y0, y1, 2), n = Math.max(1, Math.round(l / 1.9)), post = (q: Shape, s: number, h: number, r: number) => { const [x, z] = P(s); q.box(x - r, 0, z - r, x + r, h, z + r, 1, 'unsew'); };
    if (kind === 'bars') for (let i = 0; i < n; i++) { const s0 = (i / n) * l, s1 = ((i + 1) / n) * l; steel.tint(IRON); post(steel, s0, 1.08, 0.03); if (i === n - 1) post(steel, s1, 1.08, 0.03); for (const y of [0.12, 0.98]) bar(steel, s0, s1, 0.035, y, y + 0.04); for (let s = s0 + 0.13; s < s1 - 0.05; s += 0.13) bar(steel, s, s + 0.03, 0.012, 0.12, 1); }
    if (kind === 'pickets') for (let i = 0; i < n; i++) { const s0 = (i / n) * l, s1 = ((i + 1) / n) * l; wall.tint('#bdb09c'); post(wall, s0, 1.05, 0.08); for (const y of [0.3, 0.75]) bar(wall, s0, s1, 0.06, y, y + 0.09); for (let s = s0 + 0.16; s < s1 - 0.05; s += 0.17) bar(wall, s, s + 0.085, 0.04, 0.05, 0.72 + 0.27 * ((2 * (s - s0)) / (s1 - s0) - 1) ** 2);
      steel.tint(GREEN); if (i % 2 === 0) post(steel, s0 + 0.12, 2, 0.025); for (let y = 1.1; y < 2; y += 0.15) bar(steel, s0, s1, 0.006, y, y + 0.006); for (let s = s0; s < s1; s += 0.15) bar(steel, s, s + 0.006, 0.006, 1.05, 1.97); if (i < 3) { both.tint('#1f7a5c'); bar(both, s0 + 0.1, s1 - 0.02, 0.02, 0.95, 1.55); } }
    if (kind === 'iron') { wall.tint('#c9c2b4'); bar(wall, 0, l, 0.24, 0, 0.35); for (let i = 0; i <= n; i += 1) { wall.tint('#c9c2b4'); post(wall, (i / n) * l, 1.75, 0.14); } steel.tint(IRON); bar(steel, 0, l, 0.02, 0.45, 1.45); for (const y of [0.5, 1.45]) bar(steel, 0, l, 0.05, y, y + 0.04); for (let s = 0.1; s < l; s += 0.13) bar(steel, s, s + 0.025, 0.035, 0.45, 1.68); }
    if (kind === 'stones') for (let s = 0, k = 0; s < l; s += 0.42, k++) for (let r = 0; r < 3; r++) { const o = r % 2 ? 0.2 : 0; if (s + o + 0.4 > l) continue; wall.tint(['#b3aa9a', '#c9bfb0', '#9e9686', '#bcb1a1'][(k * 3 + r) % 4]); bar(wall, s + o, s + o + 0.4, 0.34 + ((k * 7 + r) % 3) * 0.03, r * 0.2, r * 0.2 + 0.19); }
  }

  /* ---- the entrance of the tax office: glass behind four steps, a panel of ochre, a ramp with rails ---- */
  { const Q = (z: number, o: number): [number, number] => [X + 50 - (27 - z) * 0.0622 + o, Z + z], along = (q: Shape, c: string, z0: number, z1: number, o: number, w: number, y0: number, y1: number) => q.tint(c).beam(...Q(z0, o), ...Q(z1, o), w, y0, y1, 2), F0 = 0.76;
    along(wall, '#c9c5ba', 21.4, 27, 0.15, 0.34, 0, F0); along(wall, '#f1eee6', 21.4, 27, 0.15, 0.34, 3, 3.72); for (const [a, b] of [[21.4, 21.6], [22.4, 22.6], [26.75, 27]]) along(wall, '#f1eee6', a, b, 0.15, 0.34, F0, 3);
    along(dark, '#5d6f73', 22.6, 26.75, 0.2, 0.05, F0, 3); for (const z of [22.63, 23.65, 24.45, 25.25, 26.72]) along(steel, '#c4c8c9', z - 0.035, z + 0.035, 0.22, 0.09, F0, 3); for (const y of [F0, 2.55, 2.94]) along(steel, '#c4c8c9', 22.6, 26.75, 0.22, 0.08, y, y + 0.06); along(steel, '#8d9193', 24.36, 24.39, 0.3, 0.05, 1.5, 2.1);
    along(plain, '#c08b3e', 21.6, 22.4, 0.2, 0.1, F0, 3); for (const y of [1.5, 2.25]) along(plain, '#7d5a2a', 21.6, 22.4, 0.21, 0.1, y, y + 0.03); along(plain, '#2f56a8', 26.8, 26.95, 0.34, 0.02, 2.2, 2.35);
    for (let i = 0; i < 4; i++) { const d = 0.9 + (3 - i) * 0.32; along(wall, i % 2 ? '#b3ada1' : '#bdb7ab', 22.6, 25.6, 0.3 + d / 2, d, i * 0.19, (i + 1) * 0.19); }
    const at3 = (z: number, o: number, y: number): V3 => [Q(z, o)[0], y, Q(z, o)[1]], R: [number, number][] = [[0.3, F0], [1.2, F0], [4.6, 0.02]]; both.tint('#bcb6a9'); for (let i = 0; i < 2; i++) { const [[a, y], [b, w]] = [R[i], R[i + 1]]; both.quad(at3(26.95, a, y), at3(26.95, b, w), at3(25.75, b, w), at3(25.75, a, y)); for (const z of [25.75, 26.95]) both.quad(at3(z, a, 0), at3(z, b, 0), at3(z, b, w), at3(z, a, y)); }
    steel.tint('#6f7478'); for (const z of [25.72, 26.95]) { for (const h of [0.5, 0.95]) for (let i = 0; i < 2; i++) steel.pipe(at3(z, R[i][0], R[i][1] + h), at3(z, R[i + 1][0], R[i + 1][1] + h), 0.022, 0.022, 6); for (const [o, y] of [[1.2, F0], [2.9, 0.39], [4.6, 0.02]]) steel.pipe(at3(z, o, y), at3(z, o, y + 0.95), 0.022, 0.022, 6); }
    for (const [o, z, r] of [[1, 27.6, 1.1], [2.2, 27.7, 0.95], [3.2, 27.6, 0.8]]) for (const h of [0.5, 1, 1.5]) frond(50 + o, h, z, 11, r * (1.2 - h * 0.25), h > 1 ? '#7fae45' : '#4f8033', 0.18); }

  /* ---- the way into the park between two brick posts, bushes at the wall of the yard ---- */
  for (const [x, y] of [[48.2, -7.55], GATEPOST]) { box(wall, '#d08262', x - 0.3, 0, y - 0.3, x + 0.3, 1.75, y + 0.3); box(plain, '#b9b2a6', x - 0.35, 1.75, y - 0.35, x + 0.35, 1.83, y + 0.35); }
  for (const [x, y, r] of [[44.9, -6.3, 1.1], [44.8, -5.2, 0.9], [46.4, -7, 1], [43.2, -6.7, 0.8]]) for (const h of [0.5, 0.95, 1.4]) frond(x, h, y, 11, r * (1.25 - h * 0.3), h > 1 ? '#6d9c3c' : '#4d7d30', 0.2);

  /* ---- the low offices along the bays: a slab for a roof, white fins that widen upwards, brick under the windows and at the corner ---- */
  { const [ax, az, bx, bz] = [48.6, 4.5, 50, 27], n = 7, P = (t: number, o: number): [number, number] => [X + ax + ((bx - ax) * t) / n + o, Z + az + ((bz - az) * t) / n], BRICK = '#d08262';
    const slab = (s: Shape, c: string, t0: number, t1: number, o: number, w: number, y0: number, y1: number) => s.tint(c).beam(...P(t0, o), ...P(t1, o), w, y0, y1, 2);
    slab(plain, '#f1eee6', -0.12, n + 0.05, 0.3, 0.9, 3.45, 3.75); slab(wall, BRICK, 0, 1, 0.04, 0.12, 0, 3.45); for (let k = 1; k < n - 1; k++) slab(wall, BRICK, k + 0.14, k + 0.86, 0.04, 0.12, 0.1, 0.9);
    both.tint('#f1eee6'); for (let k = 1; k <= n; k++) { if (k === n - 1) continue; const at = (t: number, o: number, y: number): V3 => { const [x, z] = P(k + t, o); return [x, y, z]; }, a0 = at(-0.07, 0.55, 0), b0 = at(0.03, 0.55, 0), a1 = at(-0.07, 0.55, 3.45), b1 = at(0.24, 0.55, 3.45); both.quad(a0, b0, b1, a1); both.quad(b0, at(0.03, 0, 0), at(0.24, 0, 3.45), b1); both.quad(at(-0.07, 0, 0), a0, a1, at(-0.07, 0, 3.45)); } }

  /* ---- the brick chimney of the house by the yard, and the brown pole at the path ---- */
  box(wall, '#8f4a3e', 32.6, 0, 4.7, 33.7, 8.9, 5.4); box(plain, '#75392f', 32.5, 8.9, 4.6, 33.8, 9.05, 5.5);
  { const x = X + 38, z = Z - 10.6; plain.tint('#5c4230').pipe([x, 0, z], [x + 0.25, 8.2, z], 0.15, 0.11, 9, true); plain.pipe([x + 1.7, 0, z - 0.5], [x + 0.2, 5.6, z], 0.1, 0.08, 8); plain.box(x - 0.3, 7.7, z - 0.05, x + 0.8, 7.8, z + 0.05); const wire = (a: V3, b: V3) => { let p = a; for (let k = 1; k <= 8; k++) { const t = k / 8, q: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.4, a[2] + (b[2] - a[2]) * t]; steel.pipe(p, q, 0.012, 0.012, 4); p = q; } }; steel.tint('#17181a'); wire([x - 0.25, 7.85, z], [X + 33.9, 6, Z - 1.6]); wire([x + 0.75, 7.85, z], [X + 33.7, 7.6, Z + 4.8]); }

  /* ---- the playground: dark rubber, green frames over the gates, two towers with slides ---- */
  { const a: V3 = [-11.5, 0.03, -41], b: V3 = [-8.1, 0.03, -41], c: V3 = [-2.3, 0.03, -14.2], d: V3 = [-9.8, 0.03, -13.3], at = (u: number, v: number): V3 => [X + (a[0] * (1 - u) + b[0] * u) * (1 - v) + (d[0] * (1 - u) + c[0] * u) * v, 0.03, Z + (a[2] * (1 - u) + b[2] * u) * (1 - v) + (d[2] * (1 - u) + c[2] * u) * v]; for (let j = 0; j < 18; j++) for (let i = 0; i < 6; i++) { plain.tint((i * 5 + j * 3) % 7 ? '#44464a' : '#494b4f').quad(at(i / 6, (j + 1) / 18), at((i + 1) / 6, (j + 1) / 18), at((i + 1) / 6, j / 18), at(i / 6, j / 18)); } }
  const gates = FENCES.filter(([k]) => k === 'bars'); steel.tint(GREEN); for (let i = 1; i < 3; i++) { const [ax, az] = gates[i - 1][2], [bx, bz] = gates[i][1]; for (const [x, z] of [[ax, az], [bx, bz]]) steel.box(X + x - 0.05, 0, Z + z - 0.05, X + x + 0.05, 2.7, Z + z + 0.05); steel.beam(X + ax, Z + az, X + bx, Z + bz, 0.1, 2.6, 2.72); }
  for (const p of world.props.filter((q) => q.kind === 'slide')) {
    const x = p.x - X, z = p.y - 0.6 - Z, WOOD = '#9c5b2a', posts4 = (cx: number, cz: number, h: number) => { for (const s of [-0.55, 0.55]) for (const t of [-0.55, 0.55]) box(plain, WOOD, cx + s - 0.05, 0, cz + t - 0.05, cx + s + 0.05, h, cz + t + 0.05); };
    posts4(x, z, 2.7); box(plain, '#7d4a24', x - 0.6, 1.1, z - 0.6, x + 0.6, 1.18, z + 0.6); for (const s of [-0.55, 0.55]) box(plain, LEAF, x - 0.5, 1.2, z + s - 0.02, x + 0.5, 1.9, z + s + 0.02);
    // A red gable, its ridge towards the slide
    both.tint(RED); for (const s of [-1, 1]) both.quad([X + x - 0.75, 2.55, Z + z + s * 0.8], [X + x + 0.75, 2.55, Z + z + s * 0.8], [X + x + 0.75, 3.25, Z + z], [X + x - 0.75, 3.25, Z + z]); for (const s of [-0.62, 0.62]) both.tri([X + x + s, 2.65, Z + z + 0.6], [X + x + s, 2.65, Z + z - 0.6], [X + x + s, 3.2, Z + z]);
    posts4(x, z - 1.9, 1.7); box(plain, '#7d4a24', x - 0.6, 0.8, z - 2.5, x + 0.6, 0.88, z - 1.3); for (const s of [-0.55, 0.55]) box(plain, LEAF, x + s - 0.02, 0.9, z - 2.4, x + s + 0.02, 1.55, z - 1.4); box(plain, WOOD, x - 0.4, 0.85, z - 1.32, x + 0.4, 0.92, z - 0.55);
    plain.tint(WOOD).pipe([X + x, 1.7, Z + z - 2.4], [X + x, 3.1, Z + z - 2.4], 0.06, 0.06, 8); frond(x, 3.1, z - 2.4, 8, 0.8, LEAF, 0.2);
    for (const s of [-0.35, 0.35]) steel.tint('#8b8e92').pipe([X + x - 1.35, 0, Z + z + s], [X + x - 0.55, 1.2, Z + z + s], 0.025, 0.025, 6); for (let k = 1; k < 5; k++) steel.pipe([X + x - 1.35 + k * 0.16, k * 0.24, Z + z - 0.35], [X + x - 1.35 + k * 0.16, k * 0.24, Z + z + 0.35], 0.018, 0.018, 5);
    if (!p.v) { const S = (t: number, s: number, up = 0): V3 => [X + x + 0.55 + t * 2.1, 1.16 * (1 - t) ** 1.25 + 0.14 + up, Z + z + s * 0.27]; both.tint(RED); for (let k = 0; k < 8; k++) { const t = k / 8, u = (k + 1) / 8; both.quad(S(t, 1), S(u, 1), S(u, -1), S(t, -1)); for (const s of [-1, 1]) both.quad(S(t, s), S(u, s), S(u, s, 0.2), S(t, s, 0.2)); } }
    else { const S = (t: number, r: number, up = 0): V3 => { const a = -Math.PI / 2 + t * Math.PI * 1.75; return [X + x + 1.15 + Math.cos(a) * r, 1.15 * (1 - t) + 0.12 + up, Z + z + 0.6 + Math.sin(a) * r]; }; both.tint('#f0c51e'); for (let k = 0; k < 20; k++) { const t = k / 20, u = (k + 1) / 20; both.quad(S(t, 0.95), S(u, 0.95), S(u, 0.4), S(t, 0.4)); for (const r of [0.4, 0.95]) both.quad(S(t, r), S(u, r), S(u, r, 0.22), S(t, r, 0.22)); } steel.tint('#8b8e92').pipe([X + x + 1.15, 0, Z + z + 0.6], [X + x + 1.15, 1.5, Z + z + 0.6], 0.05, 0.05, 8); }
  }

  /* ---- yellow leaves on the lawns, thickest under the trees ---- */
  const leaves = new Shape(), trees = world.props.filter((p) => p.kind === 'tree' && p.x - X > -14 && p.x - X < 50 && p.y - Z > -62 && p.y - Z < -6); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const t of trees) for (let k = 0; k < 110; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 4.8, x = t.x + Math.cos(a) * r, z = t.y + Math.sin(a) * r, q = world.tiles[idx(Math.floor(x), Math.floor(z))]; if (q !== T.Grass && (q !== T.Plaza || k % 6)) continue; const s = 0.035 + rnd() * 0.035, b = rnd() * 6.283, y = 0.03 + rnd() * 0.03, P = (i: number): V3 => [x + Math.cos(b + i * 1.571) * s, y + (i % 2) * 0.02, z + Math.sin(b + i * 1.571) * s]; leaves.tint(['#c99a35', '#b97f2a', '#d8b14a', '#8f5f28'][k % 4]).quad(P(3), P(2), P(1), P(0)); }

  const add = (s: Shape, m: THREE.Material, cast = true) => g.add(s.mesh(m, cast));
  const light = mat({ emissive: '#ffd79a', emissiveIntensity: 1 }); lit.push({ material: light, day: 0.8, night: 5 });
  add(room, new THREE.MeshBasicMaterial({ vertexColors: true }), false); add(wall, mat({ ...plaster, roughness: 0.95 })); add(plain, mat()); add(steel, mat({ roughness: 0.45, metalness: 0.5 })); add(dark, mat({ roughness: 0.08, metalness: 0.4, envMapIntensity: 1.6 }), false); add(both, mat({ side: THREE.DoubleSide, roughness: 0.55 })); add(glow, light, false); add(leaves, mat({ side: THREE.DoubleSide, roughness: 1 }), false);
  const glass = clear.mesh(new THREE.MeshPhysicalMaterial({ color: '#a8c0c4', roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }), false, false); glass.renderOrder = 5; g.add(glass);
  return g;
}
