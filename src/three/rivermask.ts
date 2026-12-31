/** Where the ground has to be cut out for the river, worked out from its outline: for the sheets behind the old town and the meadow below them. */
import * as THREE from 'three';
import { across, OX, OY, RIVER, RIVER_END } from '../../shared/world.js';

/** A picture of a piece of the map, in tiles, two dots a metre: white where the river is. */
export function riverMask(x: number, y: number, w: number, h: number) {
  const n = w * 2, m = h * 2, d = new Uint8Array(n * m);
  for (let j = 0; j < m; j++) {
    const Y = y + (j + 0.5) / 2 - OY; if (Y <= -OY - 1 || Y >= RIVER_END) continue; const [a, b] = across(RIVER, Y); if (!Number.isFinite(a)) continue;
    const from = (a + OX - x) * 2, to = (b + OX - x) * 2; for (let i = Math.max(0, Math.floor(from)); i < Math.min(n, to); i++) d[j * n + i] = Math.round(255 * Math.max(0, Math.min(1, i + 1 - from, to - i)));
  }
  const t = new THREE.DataTexture(d, n, m, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
