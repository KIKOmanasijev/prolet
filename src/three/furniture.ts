/** What stands on the pavements of Kočani: the bent lamps of the park, benches, bins, road signs, the fountains, wires over the river. */
import * as THREE from 'three';
import { BALL, PLUM, YOUNG } from '../../shared/trees.js';
import { ALLEY, FOUNTAINS } from '../../shared/looks.js';
import { idx, inMap, OX, OY, T, towards, type Pt, type World } from '../../shared/world.js';
import { busts, karev } from './landmarks.js';
import { STONE, TAPS } from '../../shared/mends-data.js';
import { NOISE } from './ground.js';
import { surface } from './assets.js';
import { stature } from './nature.js';
import { many, Shape, type V3 } from './shape.js';
import type { Lit } from './town.js';

/** 0: bent steel, in the park and on the square. 1: silver with two heads, along the river. 2: tall, on the streets. */
export function lampKind(x: number, y: number) { const a = x - OX, b = y - OY; if (b < -150 && b > -212 && a > -52 && a < -5) return 0; return b > 58 || a > 51 || a < -61 ? 2 : a < -31 && a < -20 + b * 0.05 ? 1 : 0; }

export function makeFurniture(world: World, lit: Lit[]) {
  const g = new THREE.Group(), of = (k: string) => world.props.filter((p) => p.kind === k), lights: THREE.Vector3[] = [];
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }), stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  // Galvanised uprights, enamel signs and painted castings share the same batch.
  // Neutral midtones are exposed metal. Dirt dulls the reflective finish at the plinth.
  paint.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 poleAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npoleAt = position;');
    shader.fragmentShader = NOISE + '\nvarying vec3 poleAt;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 steelUV = vec2(poleAt.x + .62*poleAt.z, poleAt.y + .35*poleAt.z);
      float speckle = (vnoise(steelUV * 105.) - .5) * (1.-smoothstep(.004,.025,length(fwidth(steelUV))));
      float oxide = vnoise(steelUV * vec2(27.,5.));
      float soil = 1.-smoothstep(.015,.34,poleAt.y + .17*(oxide-.5));
      vec3 chroma = abs(vColor.rgb - vColor.ggg);
      float zinc = (1.-smoothstep(.07,.16,max(chroma.r,chroma.b))) * (1.-smoothstep(.45,.68,vColor.g));
      diffuseColor.rgb *= (1.+.19*speckle + .13*(oxide-.5)) * mix(vec3(1.),vec3(.64,.48,.34),soil);
      diffuseColor.rgb += vec3(.025,.027,.03) * zinc * (1.-soil);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .35 + .16*oxide + .24*soil + .1*speckle;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = zinc * (.49 - .37*soil);');
  };
  const glow = new THREE.MeshStandardMaterial({ color: '#fdf6e6', emissive: '#ffd9a0', emissiveIntensity: 0, roughness: 0.4 }); lit.push({ material: glow, day: 0, night: 14 });
  const one = (q: Shape, at: { x: number; z: number; turn?: number }[], m: THREE.Material = paint, cast = true) => g.add(many(q.mesh(m), at, cast));

  /* ---- lamps; every one is drawn with its arm towards +z ---- */
  const lamps = of('lamp').map((p) => ({ p, kind: lampKind(p.x, p.y) })), arc: V3[] = [[0, 0, 0], [0, 1, -0.02], [0, 2.1, -0.02], [0, 2.9, 0.06], [0, 3.45, 0.24], [0, 3.85, 0.55], [0, 4.05, 0.95], [0, 4.1, 1.4]];
  const bent = new Shape().tint('#565b62'), bulb0 = new Shape(); for (let i = 1; i < arc.length; i++) { const a = arc[i - 1], b = arc[i], w = 0.05, dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dy, dz), ny = -dz / l * (0.13 - i * 0.008), nz = dy / l * (0.13 - i * 0.008), P = (q: V3, x: number, s: number): V3 => [x, q[1] + ny * s, q[2] + nz * s]; bent.quad(P(a, -w, 1), P(a, w, 1), P(b, w, 1), P(b, -w, 1)); bent.quad(P(a, w, -1), P(a, -w, -1), P(b, -w, -1), P(b, w, -1)); bent.quad(P(a, w, 1), P(a, w, -1), P(b, w, -1), P(b, w, 1)); bent.quad(P(a, -w, -1), P(a, -w, 1), P(b, -w, 1), P(b, -w, -1)); }
  bent.box(-0.13, 4.05, 1.3, 0.13, 4.13, 1.85); bent.box(-0.16, 0, -0.2, 0.16, 0.02, 0.18); bulb0.box(-0.1, 4.035, 1.38, 0.1, 4.05, 1.8);
  const quay = new Shape().tint('#a9adb1'), bulb1 = new Shape(); quay.pipe([0, 0, 0], [0, 4.6, 0], 0.055, 0.045, 8); quay.lathe(0, 0, 0, [[0.16, 0], [0.13, 0.2], [0.08, 0.7], [0.07, 0.75]], 10); quay.lathe(0, 4.55, 0, [[0.05, 0], [0.09, 0.08], [0, 0.3]], 8);
  for (const s of [-1, 1]) { quay.pipe([0, 4.1, 0], [0, 4.5, s * 0.75], 0.03, 0.03, 6); for (let k = 0; k < 9; k++) { const a = k * 0.6, b = a + 0.6, r = 0.2 - k * 0.018, q = 0.2 - (k + 1) * 0.018; quay.pipe([0, 4.1 + Math.sin(a) * r, s * (0.28 + Math.cos(a) * r)], [0, 4.1 + Math.sin(b) * q, s * (0.28 + Math.cos(b) * q)], 0.014, 0.014, 4); } quay.box(-0.12, 4.47, s * 1 - 0.3, 0.12, 4.55, s * 1 + 0.3); bulb1.box(-0.09, 4.455, s * 1 - 0.24, 0.09, 4.47, s * 1 + 0.24); }
  const tall = new Shape().tint('#7f8c9c'), bulb2 = new Shape(); tall.pipe([0, 0, 0], [0, 7.8, 0], 0.09, 0.05, 8); tall.lathe(0, 0, 0, [[0.17, 0], [0.16, 0.9], [0.1, 1]], 10); for (const s of [-1, 1]) { tall.pipe([0, 7.6, 0], [0, 8.1, s * 1.1], 0.035, 0.035, 6); tall.box(-0.13, 8.05, s * 1.35 - 0.35, 0.13, 8.17, s * 1.35 + 0.35); bulb2.box(-0.1, 8.03, s * 1.35 - 0.28, 0.1, 8.05, s * 1.35 + 0.28); }
  // Collar lips catch low sun, with the fittings built into each lamp prototype.
  quay.tint('#808993').lathe(0,0,0, [[.085,.695],[.091,.704],[.091,.733],[.078,.746]],10);
  tall.tint('#58616c').lathe(0,0,0, [[.165,.027],[.184,.035],[.184,.075],[.167,.09]],10);
  for (const x of [-.118,.118]) for (const z of [-.153,.113])
    bent.tint('#96989b').pipe([x,.02,z],[x,.034,z],.017,.014,6,true);
  [[bent, bulb0], [quay, bulb1], [tall, bulb2]].forEach(([q, b], k) => {
    const at = lamps.filter((l) => l.kind === k).map(({ p }) => { const z = p.y - 0.45, t = towards(p.x - OX, z - OY), turn = k === 0 ? t.a : t.d < 12 ? t.a : 0, a = k ? 0 : 1.6, h = [3.9, 4.3, 5][k]; lights.push(new THREE.Vector3(p.x + Math.sin(turn) * a, h, z + Math.cos(turn) * a)); return { x: p.x, z, turn }; });
    one(q, at); one(b, at, glow, false);
  });

  /* ---- benches: warm slats on boxes of dark steel, with a back in two halves; bins with the same slats ---- */
  function plank(q: Shape, start: number, end: number, z: number) {
    // Four millimetre eased shoulders, leaving a true gap between adjacent boards.
    const edge = (x: number): V3[] => [[x,.41,z+.045],[x,.451,z+.045],[x,.455,z+.041],
      [x,.455,z-.041],[x,.451,z-.045],[x,.41,z-.045]];
    const a = edge(start), b = edge(end);
    for (let i=0; i<6; i++) {
      const j = (i+1)%6;
      q.quad(a[i],b[i],b[j],a[j]);
    }
    for (const v of [a,b.reverse()]) {
      q.quad(v[0],v[1],v[4],v[5]);
      q.quad(v[1],v[2],v[3],v[4]);
    }
  }
  const seats = world.tables.filter((t) => t.bench).map((t) => ({ x: t.x, z: t.y, turn: t.seats[0].a! })), bench = new Shape(); { const q = bench;
    for (const s of [-1, 1]) q.tint('#33363b').box(s * 0.92 - 0.16, 0, -0.24, s * 0.92 + 0.16, 0.4, 0.24); q.box(-1.05, 0.34, -0.2, 1.05, 0.4, 0.2); for (let k = 0; k < 5; k++) plank(q.tint(['#b8713c', '#c27c46', '#ad6834'][k % 3]), -1.12, 1.12, -.20 + k*.1); for (const s of [-0.7, 0.7]) q.tint('#33363b').box(s - 0.03, 0.4, -0.3, s + 0.03, 0.86, -0.25); for (const [a, b] of [[-1.05, -0.4], [0.4, 1.05]]) for (let k = 0; k < 3; k++) q.tint(['#b8713c', '#c27c46', '#ad6834'][k]).box(a, 0.53 + k * 0.12, -0.25, b, 0.62 + k * 0.12, -0.215); }
  // Keep steel fasteners and planks in a single draw.
  for (const x of [-.92,.92]) for (let k=0;k<5;k++) {
    const z = -.20 + k*.1;
    bench.tint('#96928a').pipe([x,.455,z],[x,.459,z],.009,.006,6,true);
  }
  // Lay grain along the long axis of each board. Stable UVs let Three derive the normal frame.
  function unwrap(q: Shape, vertical: boolean) {
    for (let i=0,j=0; i<q.pos.length; i+=3,j+=2) {
      const x = q.pos[i], y = q.pos[i+1], z = q.pos[i+2];
      const end = Math.abs(q.nor[j/2*3 + (vertical ? 1 : 0)]) > .99;
      q.uv[j] = end ? z : (vertical ? y*.53 : x*.53);
      q.uv[j+1] = vertical ? x+z : y+z;
    }
  }
  unwrap(bench,false);
  const timber = surface('wood_planks');
  const slats = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.63, normalMap:timber.normalMap, normalScale:new THREE.Vector2(.48,.48) });
  slats.onBeforeCompile = shader => {
    shader.uniforms.boards = {value:timber.map};
    shader.vertexShader = 'varying vec3 seatAt;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nseatAt = position;');
    shader.fragmentShader = 'varying vec3 seatAt; uniform sampler2D boards;\n'+shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 grain = texture2D(boards, vNormalMapUv).rgb;
      float board = smoothstep(.065,.19,vColor.r-vColor.b);
      float toe = smoothstep(.0,.27,seatAt.y);
      diffuseColor.rgb *= mix(vec3(.58 + .42*toe), (.36 + 2.1*grain)*(.8+.2*toe),board);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.37, .74 - .35*grain.g, board);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = (1.-board)*.48;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(nonPerturbedNormal,normal,board));');
  };
  one(bench, seats, slats);
  const bin = new Shape(); bin.tint('#33363b'); for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22]) bin.box(x - 0.025, 0, z - 0.025, x + 0.025, 0.95, z + 0.025); bin.box(-0.26, 0.93, -0.26, 0.26, 0.97, 0.26); bin.box(-0.2, 0.08, -0.2, 0.2, 0.7, 0.2); for (let k = 0; k < 4; k++) { const a = -0.19 + k * 0.127; bin.tint(k % 2 ? '#b8713c' : '#c27c46'); bin.box(a - 0.05, 0.1, 0.2, a + 0.05, 0.74, 0.225); bin.box(a - 0.05, 0.1, -0.225, a + 0.05, 0.74, -0.2); bin.box(0.2, 0.1, a - 0.05, 0.225, 0.74, a + 0.05); bin.box(-0.225, 0.1, a - 0.05, -0.2, 0.74, a + 0.05); }
  unwrap(bin,true);
  one(bin, of('bin').map((p) => ({ x: p.x, z: p.y - 0.45, turn: 0.17 })), slats);

  const s = new Shape(), rock = new Shape(), bronze = new Shape(), at = (x: number, y: number): [number, number] => [x + OX, y + OY];
  for (const p of of('monument')) g.add(karev(p.x, p.y - 0.9));
  { const [x, z] = at(23.5, -100.5); busts(x, z, rock, bronze); }

  /* ---- drinking taps, lights in the paving, umbrellas of the coffee station ---- */
  for (const [a, b, iron] of [[28, -73], [-15, -68], ...TAPS] as typeof TAPS) { const [x, z] = at(a, b); rock.tint(iron ?? '#a9a59b').box(x - 0.16, 0, z - 0.16, x + 0.16, 0.92, z + 0.16); rock.tint(iron ?? '#8d897f').box(x - 0.25, 0.92, z - 0.25, x + 0.25, 1, z + 0.25); s.tint('#c9ccd0').pipe([x, 0.98, z], [x, 1.18, z], 0.018, 0.018, 6); s.pipe([x, 1.18, z], [x, 1.12, z + 0.12], 0.018, 0.018, 6); }
  { const [x, z] = at(STONE[0], STONE[1]), a = STONE[2], u = Math.cos(a), v = Math.sin(a), slab = (w: number, d: number, y0: number, y1: number, taper = 1) => { const P = (i: number, j: number, y: number, k: number): V3 => [x + (u * i * w - v * j * d) * k, y, z + (v * i * w + u * j * d) * k], c = [[-1, -1], [-1, 1], [1, 1], [1, -1]]; c.forEach(([i, j], n) => { const [p, q] = c[(n + 1) % 4]; rock.quad(P(i, j, y0, 1), P(p, q, y0, 1), P(p, q, y1, taper), P(i, j, y1, taper)); }); rock.quad(...(c.map(([i, j]) => P(i, j, y1, taper)) as [V3, V3, V3, V3])); };
    rock.tint('#8b8880'); slab(0.95, 0.6, 0, 0.16); rock.tint('#34383a'); slab(0.66, 0.2, 0.16, 1.62, 0.96); } // the memorial stone
  const lens = new Shape(), way = ALLEY.map(([a, b]) => at(a, b)); for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], l = Math.hypot(bx - ax, bz - az); for (let t = 2; t < l; t += 5) for (const o of [-1.7, 1.7]) { const x = ax + ((bx - ax) * t - (bz - az) * o) / l, z = az + ((bz - az) * t + (bx - ax) * o) / l; lens.lathe(x, 0.004, z, [[0.1, 0], [0.09, 0.012], [0, 0.014]], 12); s.tint('#8f9296').lathe(x, 0.002, z, [[0.13, 0], [0.13, 0.01], [0.1, 0.01]], 12); } } g.add(lens.mesh(glow, false));
  const cloth = new Shape(); for (const [a, b] of [[-14.2, -36.2], [-13.9, -31]]) { const [x, z] = at(a, b); s.tint('#dcdcd8').pipe([x, 0, z], [x, 2.75, z], 0.03, 0.03, 6); rock.tint('#8d8a84').box(x - 0.25, 0, z - 0.25, x + 0.25, 0.08, z + 0.25); cloth.tint('#f1efe9'); const R = 1.5, P = (k: number, y: number, r: number): V3 => { const t = ((k + 0.5) / 4) * Math.PI * 2 + 0.17; return [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; }; for (let k = 0; k < 4; k++) { cloth.tri(P(k + 1, 2.2, R), P(k, 2.2, R), [x, 2.75, z]); cloth.quad(P(k + 1, 2.02, R), P(k, 2.02, R), P(k, 2.2, R), P(k + 1, 2.2, R)); } }

  /* ---- road signs at the two roundabouts, red and white posts, wires over the river ---- */
  const face = (x: number, y: number, z: number, a: number) => (u: number, v: number, o: number): V3 => [x + Math.cos(a) * u + Math.sin(a) * o, y + v, z - Math.sin(a) * u + Math.cos(a) * o];
  for (const [a, b, turn] of [[-41.7, 65.5, -Math.PI / 2], [-41.7, 73.5, -Math.PI / 2], [60, 60.4, 0], [54.3, 73.8, Math.PI / 2], [-56.6, 91.8, Math.PI], [84, 86.4, -Math.PI * 0.85]]) { // give way, and the blue roundabout below it
    const [x, z] = at(a, b); s.tint('#9b9fa4').pipe([x, 0, z], [x, 2.95, z], 0.032, 0.032, 6); const P = face(x, 2.55, z, turn + Math.PI), Q = face(x, 2.0, z, turn + Math.PI);
    for (const [c, r, o] of [['#c8281f', 0.45, 0.05], ['#f3f2ee', 0.29, 0.055]] as const) s.tint(c).tri(P(0, -r, o), P(r * 0.92, r * 0.56, o), P(-r * 0.92, r * 0.56, o)); s.tint('#8b8f94').tri(P(0.41, 0.25, 0.04), P(0, -0.45, 0.04), P(-0.41, 0.25, 0.04));
    for (const [c, r, o] of [['#f3f2ee', 0.3, 0.05], ['#1f56b0', 0.275, 0.055], ['#f3f2ee', 0.17, 0.06], ['#1f56b0', 0.11, 0.065]] as const) for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2, u = ((k + 1) / 16) * Math.PI * 2; s.tint(c).tri(Q(0, 0, o), Q(Math.cos(t) * r, Math.sin(t) * r, o), Q(Math.cos(u) * r, Math.sin(u) * r, o)); if (o === 0.05) s.tint('#8b8f94').tri(Q(0, 0, 0.04), Q(Math.cos(u) * r, Math.sin(u) * r, 0.04), Q(Math.cos(t) * r, Math.sin(t) * r, 0.04)); }
  }
  for (const [a, b] of [[43, 73.2], [44.5, 73.4], [46, 73.6], [47.5, 73.8], [-43.6, 48.6], [-44, 50.4], [-44.6, 52.2], [-45.4, 54], [-45.9, 55.9], [-46.2, 57.8], [-46.4, 59.8]]) { const [x, z] = at(a, b); for (let k = 0; k < 5; k++) s.tint(k % 2 ? '#f2f0ea' : '#d6381f').pipe([x, k * 0.16, z], [x, (k + 1) * 0.16, z], 0.04, 0.04, 8, k === 4); }
  const poles: Pt[] = [[-24.2, -68.8], [-45.4, -69.6], [-10.6, -1.2], [-37.4, -1.5]]; for (const [a, b] of poles) { const [x, z] = at(a, b); s.tint('#6b5a48').pipe([x, 0, z], [x, 8.2, z], 0.13, 0.09, 8); s.box(x - 0.6, 7.7, z - 0.05, x + 0.6, 7.8, z + 0.05); }
  for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3]]) for (const o of [-0.5, 0, 0.5]) { const [x0, z0] = at(...poles[i]), [x1, z1] = at(...poles[j]), N = 8; s.tint('#24262a'); for (let k = 0; k < N; k++) { const P = (t: number): V3 => [x0 + (x1 - x0) * t + o, 7.85 - Math.sin(Math.PI * t) * 0.9, z0 + (z1 - z0) * t]; s.pipe(P(k / N), P((k + 1) / N), 0.009, 0.009, 3); } }
  // The lindens along the streets have white trunks against insects
  for (const slim of [false, true]) { const lime = new Shape().tint('#e9e7df'); lime.pipe([0, 0, 0], [0.015, 1.05, 0.01], slim ? 0.29 : 0.4, slim ? 0.24 : 0.31, 10); one(lime, of('tree').filter((p) => { if ([YOUNG, BALL, PLUM].includes(p.v) !== slim) return false; const x = Math.floor(p.x), y = Math.floor(p.y); return inMap(x, y) && world.tiles[idx(x, y)] === T.Concrete && p.x < OX - 30; }).map((p) => { const [size, turn] = stature(p); return { x: p.x, z: p.y - 0.45, size, turn }; }), stone); }

  g.add(s.mesh(paint), rock.mesh(stone), bronze.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.8 })), cloth.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })));
  return { group: g, lights };
}

/** Rows of jets that come out of the paving. */
export function makeJets(material: THREE.Material) {
  const g = new THREE.Group(), from: number[] = [], seed: number[] = []; let i = 0;
  FOUNTAINS.forEach((p, f) => {
    const [a, b, c] = p, U = f ? 9 : 5, V = f ? 1 : 3;
    for (let u = 0; u < U; u++) for (let v = 0; v < V; v++) { const s = 0.14 + (0.72 * (u + 0.5)) / U, t = V === 1 ? 0.5 : 0.2 + (0.6 * v) / (V - 1), x = a[0] + (b[0] - a[0]) * (f ? t : s) + (c[0] - b[0]) * (f ? s : t), z = a[1] + (b[1] - a[1]) * (f ? t : s) + (c[1] - b[1]) * (f ? s : t); for (let k = 0; k < 26; k++, i++) { from.push(x + OX, 0.02, z + OY); seed.push((i * 0.618) % 1, (i * 0.7548) % 1); } }
  });
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(from, 3)); q.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 2)); g.add(new THREE.Points(q, material)); g.children[0].frustumCulled = false;
  return g;
}
