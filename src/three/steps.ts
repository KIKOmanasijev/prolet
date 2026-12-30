/** The concrete stairs beside the exchange office, with the wall and the red fence of the garden on the left. Where they are: shared/steps.ts. */
import * as THREE from 'three';
import { climb, FLIGHTS, HALF, HIGH, LENGTH, RISER, spot, TREAD, WALL } from '../../shared/steps.js';
import { heightAt } from '../../shared/heights.js';
import { OX, OY } from '../../shared/world.js';
import { surface } from './assets.js';
import { levelled } from './land.js';
import { Shape, type V3 } from './shape.js';

export function steps() {
  const g = new THREE.Group(), stone = new Shape(), red = new Shape(), weeds = new Shape();
  const P = (s: number, o: number, y: number): V3 => { const [x, z] = spot(s, o); return [x + OX, y, z + OY]; };
  const slab = (s0: number, s1: number, o: number, w: number, y0: number, y1: number) => { const a = P(s0, o, 0), b = P(s1, o, 0); stone.beam(a[0], a[2], b[0], b[2], w, y0, y1, 2); };
  const GREY = ['#b9ac94', '#aea38d', '#c1b59d', '#b3a78f'], SIDES = [[-HALF - 0.3, 0.6], [HALF + 0.1, 0.2]];
  // Heights here are metres above the floor of Prolet, not above the ground
  levelled([stone, red, weeds], 0, () => {
    FLIGHTS.forEach((f, i) => {
      const end = FLIGHTS[i + 1]?.from ?? LENGTH + 0.5;
      for (let k = 0; k < f.n; k++) {
        const s = f.from + k * TREAD, to = k === f.n - 1 ? end : s + TREAD, y = f.low + (k + 1) * RISER;
        stone.tint('#8d8370'); slab(s, to, 0, HALF * 2, y - 1.3, y - 0.05);
        stone.tint(GREY[(k * 7 + i) % 4]); slab(s - 0.03, to, 0, HALF * 2, y - 0.05, y); // the worn edge sticks out a little
      }
    });
    // Sloping concrete along both edges
    stone.tint('#a59c89');
    for (const [o, w] of SIDES) for (let s = 0; s < LENGTH + 0.5; s += 0.5) {
      const a = o - w / 2, b = o + w / 2, e = Math.min(LENGTH + 0.5, s + 0.5), edge = (t: number) => { const [x, , z] = P(t, b, 0); return Math.max(climb(t) + 0.08, o > 0 ? heightAt(x, z) + 0.05 : -9); }, y = edge(s), q = edge(e);
      stone.sheet(P(s, b, y), P(e, b, q), P(e, a, q), P(s, a, y), 2);
      stone.sheet(P(s, b, y - 1.6), P(e, b, q - 1.6), P(e, b, q), P(s, b, y), 2); stone.sheet(P(e, a, q - 1.6), P(s, a, y - 1.6), P(s, a, y), P(e, a, q), 2);
      if (!s) stone.sheet(P(0, a, y - 1.6), P(0, b, y - 1.6), P(0, b, y), P(0, a, y), 2);
    }
    // The garden wall goes on level from the roof of the shop, then climbs with the stairs; red bars on it further up
    const top = (s: number) => Math.max(2.6, climb(s) + 0.9);
    for (let s = WALL.from; s < WALL.to; s += 1.29) {
      const e = Math.min(WALL.to, s + 1.29), y = top(e); stone.tint('#a8a294'); slab(s, e, WALL.o, 0.24, climb(s) - 2, y);
      if (s < 9) continue;
      red.tint('#9c4335'); red.pipe(P(s, WALL.o, y + 0.85), P(e, WALL.o, y + 0.85), 0.02, 0.02, 5);
      for (let t = s; t < e - 0.01; t += 0.16) red.pipe(P(t, WALL.o, y), P(t, WALL.o, y + 0.85), 0.009, 0.009, 4);
    }
    // Weeds in the joints, thickest at the landings and along the edges
    for (let i = 0; i < 90; i++) {
      const f = FLIGHTS[1 + (i % 2)], s = i % 3 ? (i * 0.618 * LENGTH) % LENGTH : f.from - ((i * 0.37) % 1.3), o = (i % 4 < 2 ? -1 : 1) * (HALF - ((i * 0.29) % 0.35)), y = s > LENGTH - 0.5 ? HIGH : climb(s) - 0.06, h = 0.12 + ((i * 0.17) % 0.2);
      weeds.tint(['#6f7d3a', '#8a8446', '#55702f'][i % 3]);
      for (let k = 0; k < 4; k++) { const a = i + k * 1.6, c = Math.cos(a) * 0.05, d = Math.sin(a) * 0.05; weeds.tri(P(s - c, o - d, y), P(s + c, o + d, y), P(s + d * 2, o + c * 2, y + h)); }
    }
  });
  const flat = (more: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, ...more });
  g.add(stone.mesh(flat({ ...surface('concrete_wall_008'), color: new THREE.Color(2.3, 2.4, 2.7) })), red.mesh(flat({ roughness: 0.6 })), weeds.mesh(flat({ side: THREE.DoubleSide }), false));
  return g;
}
