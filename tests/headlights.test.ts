import { expect, test } from 'vitest';
import { heightAt } from '../shared/heights.js';
import { ways } from '../shared/traffic.js';
import { BEAM } from '../src/three/beam.js';

test('the light of the headlights lies on the road all along the ways of the traffic, not under it', () => {
  const at = BEAM().attributes.position, index = BEAM().index!; let under = 0, n = 0;
  for (const w of ways) for (let i = 0; i < w.n; i += 3) {
    const s = Math.sin(w.a[i]), c = Math.cos(w.a[i]), spot = (x: number, z: number) => heightAt(w.x[i] + c * x - s * z, w.y[i] + s * x + c * z);
    for (let t = 0; t < index.count; t += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => { const j = index.getX(t + k), x = at.getX(j), z = at.getZ(j); return [x, at.getY(j) + spot(x, z), z]; });
      for (const [a, b] of [[1 / 3, 1 / 3], [0.5, 0.5], [0.5, 0], [0, 0.5], [0.25, 0.25]]) { const [x, y, z] = [0, 1, 2].map((k) => p[k] * (1 - a - b) + q[k] * a + r[k] * b); n++; if (y < spot(x, z)) under++; }
    }
  }
  expect(n).toBeGreaterThan(5000); expect(under / n).toBeLessThan(0.002);
});
