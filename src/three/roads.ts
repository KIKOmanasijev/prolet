/** What lies on the ground: the dark bands between the granite slabs, kerbs, crossings and parking bays. */
import * as THREE from 'three';
import { parkedCars } from '../../shared/cars.js';
import { CROSSINGS, inside } from '../../shared/looks.js';
import { ZEBRA_AT } from '../../shared/mends.js';
import { stripes } from '../../shared/stripes.js';
import { PARKINGS } from '../../shared/town.js';
import { BAYS, ISLANDS, RING, ROUND } from '../../shared/walk.js';
import { OX, OY, T, type Pt, TOWN } from '../../shared/world.js';
import { NOISE, simple } from './ground.js';
import { bend } from './land.js';
import { outline } from './lay.js';
import { WEST_ISLANDS, WEST_RING } from '../../shared/vlahov.js';
import { Shape, type V3 } from './shape.js';

/** Only the centre: ул. Тодосија Паунов behind it is made of sheets.ts and south.ts. */
const { w: W, h: H, x: X0, y: N } = TOWN, FROM = [X0, N];

// Unroll a cast kerbstone around both bevels. The buried underside is omitted.
// Each stretch contains a whole number of metre-long blocks, even on bends.
function kerbstone(q: Shape, x: number, z: number, endX: number, endZ: number) {
  const dx = endX - x, dz = endZ - z, length = Math.hypot(dx, dz);
  if (length < .001) return;
  const count = Math.max(1, Math.round(length));
  const profile = [[.075,-.02], [.075,.074], [.059,.09], [-.059,.09], [-.075,.074], [-.075,-.02]];
  const section = (a: number, b: number) => profile.map(([w,h]): V3 => [a - dz*w/length, h, b + dx*w/length]);
  // Cut across the entire profile at once. Recursive triangle subdivision would
  // also split the diagonals and create many unnecessary vertices on long roads.
  const pieces = Math.ceil(length / 3), first = section(x,z);
  let a = first;
  for (let k=1; k<=pieces; k++) {
    const b = section(x+dx*k/pieces,z+dz*k/pieces);
    let run = 0;
    for (let i=1; i<profile.length; i++) {
      const next = run + Math.hypot(profile[i][0]-profile[i-1][0], profile[i][1]-profile[i-1][1]);
      q.quad(a[i-1], b[i-1], b[i], a[i], [(k-1)*count/pieces,run,k*count/pieces,next]);
      run = next;
    }
    a = b;
  }
  for (const v of [first,a.reverse()]) {
    q.quad(v[0],v[1],v[4],v[5],[.5,0,.5,.15]);
    q.quad(v[1],v[2],v[3],v[4],[.5,.15,.5,.17]);
  }
}

/** Outside of the function that uses it: a material keeps everything alive that is around it. */
function stones() {
  // Keep wear pinned to the stone, including on lifted streets.
  const blocks = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .91 });
  blocks.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 blockAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nblockAt = vec3(uv,position.y);');
    shader.fragmentShader = NOISE + '\nvarying vec3 blockAt;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float footprint = length(fwidth(blockAt.xy));
      float stoneMottle = vnoise(blockAt.xy * 7.);
      float grit = (vnoise(blockAt.xy * 169.) - .5) * (1. - smoothstep(.003,.017,footprint));
      float gap = abs(fract(blockAt.x + .5) - .5);
      float joint = 1. - smoothstep(.003,.012 + .45 * min(.04,footprint),gap + .004*grit);
      joint *= 1. - smoothstep(.015,.085,footprint);
      float castTone = h21(vec2(floor(blockAt.x),vColor.r));
      float foot = smoothstep(-.01,.075,blockAt.z + .022*(stoneMottle-.5));
      diffuseColor.rgb *= (.39 + .61*foot) * (.84 + .13*castTone + .19*stoneMottle + .46*grit - .65*joint);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .92 - .18*foot*stoneMottle + .09*grit;');
  };
  return blocks;
}
/** Kerbs, zebra crossings, parking bays. id: the ground with Z cells per metre. */
export function makeRoads(id: Uint8Array, Z: number, banks?: Uint8Array) {
  const g = new THREE.Group(), road = (x: number, z: number) => x >= X0 && z >= N && x < X0 + W && z < N + H && id[Math.floor((z - N) * Z) * W * Z + Math.floor((x - X0) * Z)] === T.Road;
  const w = W * 2, h = H * 2, field = new Float32Array(w * h);
  { const F = Z / 2, raw = new Float32Array(w * h), row = W * Z; for (let y = 0; y < H * Z; y++) for (let x = 0; x < row; x++) if (id[y * row + x] === T.Road) raw[Math.floor(y / F) * w + Math.floor(x / F)] += 1 / (F * F * 9);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += raw[(y + j) * w + x + i]; field[y * w + x] = n; } }
  // Distance into the carriageway, in half-metre steps. Share the filtered river sample.
  if (banks) {
    const original = field.slice();
    const cost = (i: number, x: number, y: number) => Math.min(field[i], field[i+x]+1, field[i+y]+1, field[i+x+y]+1.414, field[i-x+y]+1.414);
    for (let i=0; i<field.length; i++) field[i] = field[i] >= .5 ? 9 : 0;
    for (let j=1; j<h-1; j++) for (let i=j*w+1; i<(j+1)*w-1; i++) if (field[i]) field[i] = cost(i,-1,-w);
    for (let j=h-2; j>0; j--) for (let i=(j+1)*w-2; i>j*w; i--) if (field[i]) {
      field[i] = cost(i,1,w); banks[i*2+1] = Math.round(field[i]*28);
    }
    // Restore the half-height contour for kerbs.
    field.set(original);
  }
  // The islands of the roundabout, a little wider: their kerb is yellow and black
  const isle = [...ISLANDS, ...WEST_ISLANDS].map((p) => { const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length; return p.map(([x, y]): Pt => [mx + (x - mx) * 1.5, my + (y - my) * 1.5]); });
  const kerb = new Shape(), cross = [...CROSSINGS, ...ZEBRA_AT].map(([x, y]): Pt => [x + OX, y + OY]); let part = 0;
  for (const l of outline(field, w, h)) {
    if (l.length < 8) continue;
    const p = simple(l, 0.14);
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1].map((v, k) => (v + 0.5) / 2 + FROM[k]), b = p[i].map((v, k) => (v + 0.5) / 2 + FROM[k]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3));
      if (Math.min(a[0], b[0]) < X0 + 1.5 || Math.max(a[0], b[0]) > X0 + W - 1.5 || Math.min(a[1], b[1]) < N + 1.5 || Math.max(a[1], b[1]) > N + H - 1.5) continue;
      let from = 0; const at = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], put = (s: number, e: number) => { if (e <= s) return; const [x0, z0] = at(s), [x1, z1] = at(e); kerb.tint((isle.some((q) => inside((x0 + x1) / 2 - OX, (z0 + z1) / 2 - OY, q)) ? ['#c9a13a', '#3b3a38', '#c9a13a', '#3b3a38'] : ['#b9b5aa', '#aca89d', '#c2beb3', '#b2aea3'])[part++ % 4]); kerbstone(kerb,x0,z0,x1,z1); };
      for (let k = 0; k < n; k++) { const [x, z] = at((k + 0.5) / n); if (Math.hypot(x - OX - ROUND.x, z - OY - ROUND.y) < ROUND.r + 0.8 || Math.hypot(x - OX - RING.x, z - OY - RING.y) < RING.r + 0.8 || Math.hypot(x - OX - WEST_RING.x, z - OY - WEST_RING.y) < WEST_RING.r + 0.8 || cross.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 5.2)) { put(from, k / n); from = (k + 1) / n; } }
      put(from, 1);
    }
  }
  const paint = new Shape(), bar = (x0: number, z0: number, x1: number, z1: number, wide: number) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (-(z1 - z0) / l) * wide / 2, nz = ((x1 - x0) / l) * wide / 2; paint.quad([x0 + nx, 0.014, z0 + nz], [x1 + nx, 0.014, z1 + nz], [x1 - nx, 0.014, z1 - nz], [x0 - nx, 0.014, z0 - nz]); };
  for (const [a, b, c, d] of stripes((x, y) => road(x + OX, y + OY))) bar(a + OX, b + OY, c + OX, d + OY, 0.48);
  for (const p of PARKINGS) { // bays along the long sides
    const mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 14) return; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, s = (mx - a[0]) * -uy + (my - a[1]) * ux > 0 ? 1 : -1; for (let t = 2; t < l - 1; t += 2.6) { const x = a[0] + ux * t + OX, z = a[1] + uy * t + OY, X = x - uy * s * 4.8, Z = z + ux * s * 4.8; if (road(x, z) && road(X, Z)) bar(x, z, X, Z, 0.1); } });
  }
  for (const [a, b, c] of BAYS) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, w = Math.hypot(c[0] - b[0], c[1] - b[1]) - 0.2; for (let t = 0.18; t < l; t += 2.65) { const x = a[0] + ux * t + OX, z = a[1] + uy * t + OY; bar(x - uy * 0.5, z + ux * 0.5, x - uy * w, z + ux * w, 0.1); } }
  for (const c of parkedCars().slice(0, 8)) { const x0 = c.x - 1.15, x1 = c.x + 1.15; for (const z of [c.y - 2.95, c.y + 2.95]) if (road(x1, z)) bar(x0, z, x1, z, 0.1); if (road(x1, c.y)) bar(x1, c.y - 2.95, x1, c.y + 2.95, 0.1); }
  const blocks = stones();
  const lines = new THREE.MeshStandardMaterial({ color: '#e9e6d9', roughness: .76, transparent: true, opacity: .93, side: THREE.FrontSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  wearMarkings(lines);
  bend(paint, 2.5);
  g.add(kerb.mesh(blocks, false), paint.mesh(lines, false));
  return g;
}

/** Keep stripe edges and surface wear consistent across streamed sheets. */
export function wearMarkings(lines: THREE.MeshStandardMaterial) {
  lines.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 stripeAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstripeAt = vec3(position.xz,uv.y);');
    shader.fragmentShader = NOISE + '\nvarying vec3 stripeAt;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 asphalt = stripeAt.xy;
      float pavementPixel = length(fwidth(asphalt));
      float scuff = vnoise(asphalt * 3.6);
      float chips = mix(vnoise(asphalt * 54.),.5,smoothstep(.008,.045,pavementPixel));
      float margin = min(stripeAt.z,1.-stripeAt.z);
      float abraded = scuff*.41 + chips*.59 - .24*(1.-smoothstep(.0,.1,margin));
      diffuseColor.a *= mix(.12,1.,smoothstep(.14,.43,abraded));
      diffuseColor.rgb *= (.78 + .27*chips + .10*scuff) * (1.-.20*air.x);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.85 - .24*chips, .29, air.x);');
  };
  return lines;
}
