/** The cars of the town. Anyone can drive them, so they are placed anew in every picture. */
import * as THREE from 'three';
import { many, send } from './send.js';
import { shedAll, slim } from './slim.js';
import { rng } from '../../shared/world.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Scene } from '../render.js';
import { COUPE, GT, lookOf, POLICE, STICKERS, TAXI, type ModelId } from '../../shared/cars.js';
import { BEAM } from './beam.js';
import { bmw, paint as paintBmw, SHEET as BMW, WHEELS } from './bmw.js';
import { build as shape, paint as paintModel, SPECS } from './models.js';
import { drawn, prepared } from './assets.js';
import { AXLES, paint as picture, peugeot, SHEET, WY, type Model } from './peugeot.js';
import { isMoped } from '../../shared/moped.js';
import { Mopeds3D } from './moped.js';
import { bruises, dented, NONE } from './dents.js';
import { Exhaust } from './exhaust.js';
import { Shape, type V3 } from './shape.js';
import { NOISE } from './ground.js';
import { Skids } from './skids.js';
import { Smoke } from './smoke.js';
import { goes, hubs, LOCK, turning } from './wheels.js';

/** A car, front towards -z. 4.3 m long. */
export function car(kind: number) {
  const body = new Shape(), glass = new Shape(), black = new Shape(), chrome = new Shape(), front = new Shape(), back = new Shape();
  const suv = kind === 1, up = suv ? 0.16 : 0, L = 2.15;
  // Lines across the car, from front to back: z, half width, bottom, belt height, and how far the side curves in at the top
  const belt: [number, number, number, number][] = [[-L, 0.62, 0.36, 0.60], [-L + 0.1, 0.76, 0.26, 0.70], [-L + 0.4, 0.86, 0.22, 0.80], [-1.0, 0.89, 0.2, 0.92 + up * 0.5], [-0.55, 0.9, 0.2, 0.96 + up * 0.6], [0.4, 0.9, 0.2, 0.98 + up * 0.7], [1.2, 0.89, 0.2, 1.0 + up * 0.8], [1.75, 0.86, 0.23, 1.0 + up * 0.8], [L - 0.08, 0.78, 0.3, 0.94 + up * 0.7], [L, 0.68, 0.4, 0.8 + up * 0.5]];
  const ring = ([z, w, lo, hi]: number[]): V3[] => { const h = hi - lo; return [[-w * 0.9, lo, z], [-w, lo + h * 0.22, z], [-w * 1.005, lo + h * 0.5, z], [-w * 0.985, lo + h * 0.8, z], [-w * 0.9, hi - 0.015, z], [-w * 0.72, hi + 0.025, z], [0, hi + 0.045, z], [w * 0.72, hi + 0.025, z], [w * 0.9, hi - 0.015, z], [w * 0.985, lo + h * 0.8, z], [w * 1.005, lo + h * 0.5, z], [w, lo + h * 0.22, z], [w * 0.9, lo, z]]; };
  const skin = (s: Shape, rows: V3[][]) => { for (let j = 1; j < rows.length; j++) for (let i = 1; i < rows[j].length; i++) s.quad(rows[j - 1][i - 1], rows[j][i - 1], rows[j][i], rows[j - 1][i]); };
  const rows = belt.map(ring); skin(body, rows);
  for (const [r, f] of [[rows[0], 0], [rows.at(-1)!, 1]] as const) for (let i = 1; i < r.length - 1; i++) { if (f) body.tri(r[0], r[i + 1], r[i]); else body.tri(r[0], r[i], r[i + 1]); }
  // The cabin: dark glass, with a painted roof and pillars
  const roofY = 1.44 + up * 1.6, back0 = kind === 2 ? 1.25 : 1.75, cab: [number, number, number][] = [[-0.95, 0.76, 0.94 + up * 0.5], [-0.2, 0.62, roofY - 0.05], [0.1, 0.62, roofY], [0.9, 0.61, roofY - 0.02], [back0 - 0.25, 0.6, roofY - 0.12], [back0 + 0.18, 0.72, 0.99 + up * 0.8]];
  const low = (z: number) => 0.955 + up * 0.7 + (z + 1) * 0.015;
  for (let i = 1; i < cab.length; i++) { const [z0, w0, y0] = cab[i - 1], [z1, w1, y1] = cab[i], b = 0.8;
    for (const s of [-1, 1]) { const p: V3[] = [[s * b, low(z0), z0], [s * b, low(z1), z1], [s * w1, y1, z1], [s * w0, y0, z0]]; if (s < 0) glass.quad(p[0], p[1], p[2], p[3]); else glass.quad(p[1], p[0], p[3], p[2]); }
    const top = i > 1 && i < cab.length - 1 ? body : glass; top.quad([-w0, y0, z0], [-w1, y1, z1], [w1, y1, z1], [w0, y0, z0]);
    if (i > 1 && i < cab.length - 1) for (const s of [-1, 1]) { const o = s * 0.02, a: V3 = [s * w0 + o, y0 - 0.06, z0], c: V3 = [s * w1 + o, y1 - 0.06, z1]; if (s < 0) body.quad(a, c, [s * w1, y1 + 0.005, z1], [s * w0, y0 + 0.005, z0]); else body.quad(c, a, [s * w0, y0 + 0.005, z0], [s * w1, y1 + 0.005, z1]); }
  }
  black.tint('#141416');
  for (const s of [-1, 1]) for (const z of [0.28, 1.2]) { const w = 0.05; black.quad([s * 0.805 + (s < 0 ? -0.004 : 0.004), low(z), z - (s < 0 ? w : -w)], [s * 0.805 + (s < 0 ? -0.004 : 0.004), low(z), z + (s < 0 ? w : -w)], [s * 0.625 + s * 0.006, roofY - 0.03, z + (s < 0 ? w : -w)], [s * 0.625 + s * 0.006, roofY - 0.03, z - (s < 0 ? w : -w)]); }
  // Wheels, arches, lights, plates, mirrors, handles
  for (const s of [-1, 1]) for (const z of [-1.32, 1.3]) {
    black.tint('#141416'); black.pipe([s * 0.68, 0.32 + up * 0.3, z], [s * 0.905, 0.32 + up * 0.3, z], 0.4, 0.4, 24, true); black.tint('#1d1d20'); black.pipe([s * 0.7, 0.32, z], [s * 0.93, 0.32, z], 0.325, 0.31, 24, true);
    chrome.tint('#a8abb0'); chrome.pipe([s * 0.92, 0.32, z], [s * 0.936, 0.32, z], 0.215, 0.2, 20, true); black.tint('#26262a'); for (let k = 0; k < 5; k++) { const a = k * 1.257 + 0.6; black.pipe([s * 0.93, 0.32 + Math.sin(a) * 0.13, z + Math.cos(a) * 0.13], [s * 0.94, 0.32 + Math.sin(a) * 0.13, z + Math.cos(a) * 0.13], 0.045, 0.04, 8, true); }
    if (z > 0) front.box(s * 0.62 - 0.17, 0.60, -L + 0.0, s * 0.62 + 0.17, 0.72, -L + 0.16); if (z > 0) back.box(s * 0.62 - 0.14, 0.72, L - 0.14, s * 0.62 + 0.15, 0.9, L + 0.0);
    if (z < 0) { body.box(s * 0.98 - 0.08, 0.98 + up * 0.7, -0.62, s * 0.98 + 0.08, 1.1 + up * 0.7, -0.5); }
    chrome.box(s * 0.905 - 0.012, 0.82, z > 0 ? 0.7 : -0.12, s * 0.905 + 0.012, 0.85, z > 0 ? 0.88 : 0.06);
  }
  black.tint('#17181a'); black.box(-0.5, 0.36, -L - 0.03, 0.5, 0.56, -L + 0.1); black.box(-0.84, 0.17, -L + 0.12, 0.84, 0.3, L - 0.12); black.box(-0.62, 0.32, L - 0.08, 0.62, 0.44, L + 0.03);
  chrome.tint('#e8e8e4'); chrome.box(-0.26, 0.42, -L - 0.045, 0.26, 0.53, -L - 0.03); chrome.box(-0.26, 0.56, L + 0.0, 0.26, 0.67, L + 0.025); chrome.tint('#a8abb0');
  return { body, glass, black, chrome, front, back, rows };
}
/** Shares the light between faces that meet at a soft edge. */
export function soften(g: THREE.BufferGeometry, angle = 0.6) {
  const list = (a: THREE.BufferAttribute) => (a.array instanceof Float32Array && !(a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? a.array : Float32Array.from({ length: a.count * 3 }, (_, i) => a.getComponent(Math.floor(i / 3), i % 3)));
  const p = list(g.attributes.position as THREE.BufferAttribute), n = list(g.attributes.normal as THREE.BufferAttribute), count = g.attributes.position.count, out = new Float32Array(count * 3), step = (v: number) => Math.round(v * 500) + 65536; // up to 130 m from the middle
  // The corners at one place hang together: first of them, then from each to the next
  const first = new Map<number, number>(), last = new Int32Array(count), next = new Int32Array(count).fill(-1), head = new Int32Array(count);
  for (let i = 0; i < count; i++) { const k = (step(p[i * 3]) * 131072 + step(p[i * 3 + 1])) * 131072 + step(p[i * 3 + 2]), f = first.get(k); if (f === undefined) { first.set(k, i); head[i] = last[i] = i; } else { head[i] = f; next[last[f]] = i; last[f] = i; } }
  for (let i = 0; i < count; i++) {
    const a = n[i * 3], b = n[i * 3 + 1], c = n[i * 3 + 2]; let x = 0, y = 0, z = 0;
    for (let j = head[i]; j >= 0; j = next[j]) { const u = n[j * 3], v = n[j * 3 + 1], w = n[j * 3 + 2]; if (a * u + b * v + c * w > angle) { x += u; y += v; z += w; } }
    const d = Math.hypot(x, y, z) || 1; out[i * 3] = x / d; out[i * 3 + 1] = y / d; out[i * 3 + 2] = z / d;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}
const OWN: Model[] = ['police', 'gt'], OWNED = [POLICE, GT, COUPE], WHITE = '#eceef0';
/** One mesh out of the parts of a model; each corner knows how rough and how metallic it is. */
function* whole(id: ModelId, fine: number): Generator<void, THREE.BufferGeometry> {
  const s = shape(id, fine), parts: { g: THREE.BufferGeometry; r: number; m: number }[] = []; yield;
  for (const [k, r, m] of ([['skin', 0.3, 0.12], ['glass', 0.05, 0.25], ['matte', 0.7, 0], ['metal', 0.3, 0.75]] as const).filter(([k]) => !s[k].empty)) { parts.push({ g: soften(s[k].geometry(), 0.7), r, m }); yield; }
  const n = parts.reduce((a, p) => a + p.g.attributes.position.count, 0), out = new THREE.BufferGeometry(), feel = new Float32Array(n * 2), index: number[] = []; let at = 0;
  for (const name of ['position', 'normal', 'uv', 'color']) { const size = parts[0].g.attributes[name].itemSize, a = new Float32Array(n * size); let o = 0; for (const p of parts) { a.set(p.g.attributes[name].array as Float32Array, o); o += p.g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, size)); }
  for (const p of parts) { const c = p.g.attributes.position.count; for (let i = 0; i < c; i++) { feel[(at + i) * 2] = p.r; feel[(at + i) * 2 + 1] = p.m; } for (const i of p.g.index!.array) index.push(i + at); at += c; p.g.dispose(); }
  out.setAttribute('feel', new THREE.BufferAttribute(feel, 2)); out.setIndex(index); yield; const c = SPECS[id], front = c.front - c.len / 2; return hubs(out, [front, front + c.base], c.tyre, c.wid / 2 - 0.21);
}
/** Magenta in the picture is paint: it takes the colour of each car, `coat`, with all the light and shade painted over it. */
/** Clear varnish over the colour, on the paint only, and flakes in it that catch the light one by one from so close that each is bigger than a pixel, or the paint of a car that drives would flicker; `plain`: without that layer, for cars further off and small graphics cards. */
let damage: THREE.Texture | undefined;
/** Microscopic clear-coat wear and occasional deeper parking scrapes in separate channels.
 * Use a single filtered tile on the near model. There is no network fetch. */
function wearMap() {
  if (damage) return damage;
  damage = drawn(1024,512,c=>{
    const random=rng(764);
    c.fillStyle='#000'; c.fillRect(0,0,1024,512);
    c.lineCap='round';
    for(let i=0;i<350;i++) {
      const x=random()*1024,y=random()*512, long=i<14;
      const dx=(long?24:3)+random()*(long?85:19),dy=(random()-.5)*(long?32:21);
      for(let k=0;k<(long?3:1);k++) {
        const start=x+random()*7, t=y+k*(2+random()*2), end=start+dx*(1-.18*k);
        const shade=c.createLinearGradient(start,t,end,t+dy);
        const opacity=long ? .42+random()*.4 : .14+random()*.4;
        shade.addColorStop(0,'rgba(255,0,0,0)');
        shade.addColorStop(.48,'rgba(255,'+(long && k===0?185:20)+',0,'+opacity+')');
        shade.addColorStop(1,'rgba(255,0,0,0)');
        c.strokeStyle=shade; c.lineWidth=long ? 1.3 : .85;
        c.beginPath();c.moveTo(start,t);c.quadraticCurveTo(start+dx*.48,t+dy*.5+random()*4-2,end,t+dy);c.stroke();
      }
    }
    for(let i=0;i<1200;i++) {
      c.fillStyle='rgba(245,185,0,.26)';
      c.fillRect(random()*1024,random()*512,.4+random(),.5+random());
    }
  },false);
  damage.wrapS=damage.wrapT=THREE.RepeatWrapping;
  return damage;
}
function lacquer(map: THREE.Texture, plain: boolean) {
  const o = { map, vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 1 }, m = plain ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: 0.04 });
  m.onBeforeCompile = (q) => {
    if (!plain) q.uniforms.wearMap = {value:wearMap()};
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 feel; attribute vec3 coat; varying vec2 vFeel; varying vec3 vCoat, vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFeel = feel; vCoat = coat; vBody = position;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vFeel; varying vec3 vCoat, vBody; ${plain ? '' : 'uniform sampler2D wearMap;'} ${NOISE}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat laid = max(0.0, min(diffuseColor.r, diffuseColor.b) - diffuseColor.g); diffuseColor.rgb = max(vec3(0.0), diffuseColor.rgb - laid * vec3(1.0, 0.0, 1.0)) + laid * vCoat; float dust = laid * (1. - smoothstep(.12, .58, vBody.y + .18 * vnoise(vBody.xz * 3.1 + vBody.y * 5.))) * .23; vec3 span = fwidth(vBody) * 420.; float flake = h21(floor(vBody.xz * 420.) + floor(vBody.y * 420.) * 17.); diffuseColor.rgb *= 1. + laid * ((flake * flake * flake - .25) * .9 * (1. - smoothstep(.3, .7, max(span.x, max(span.y, span.z)))) - .12); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .24, .2), dust);')
      .replace('#include <roughnessmap_fragment>', `${plain ? '' : `// Stable in object space. The projection wraps from the side up over the wing.
        vec2 pos = vec2(vBody.z + vBody.x*.18, vBody.y + vBody.x*.63);
        vec2 wearUV = pos * vec2(.48,.96) + vCoat.rg*3.71;
        vec2 scuff = texture2D(wearMap,wearUV).rg * laid * (1. - smoothstep(2.8,7.,length(vViewPosition)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.39,.373,.34), scuff.g*.66);
        `}
        float glazing = 1. - smoothstep(.055,.10,vFeel.x);
        float angle = 1. - abs(dot(normalize(vViewPosition),normalize(vNormal)));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.72,.86,.89) * (.54 + .6 * smoothstep(.81,1.32,vBody.y)), glazing);
        float roughnessFactor = mix(vFeel.x${plain ? ' - laid * .1' : ' + laid * .06'}, .75, dust * 1.6);`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFeel.y + laid * .34 + glazing * angle * angle * .24;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>${plain ? '' : '\nmaterial.clearcoat *= laid * (1. - 1.8 * dust); material.clearcoatRoughness += .36 * dust + .62 * scuff.r; material.clearcoat *= 1. - scuff.g;'}`);
  };
  m.customProgramCacheKey = () => `lacquer${plain}`; return dented(turning(m));
}
/** Once the picture is on the graphics card, the canvas it was painted on only takes up memory. If the card is lost, reset() paints again. */
function once(t: THREE.CanvasTexture) { t.onUpdate = () => { t.onUpdate = null; t.image.width = t.image.height = 1; }; return t; }
/** Up to here a model is drawn finely, up to there simply; beyond, a plain car stands for it. Metres. */
const NEAR = 22, MIDDLE = 95;
interface Made { near: THREE.InstancedMesh; middle: THREE.InstancedMesh; n: [number, number] }

type Car = NonNullable<Scene['cars']>[number];
const FAR = 200; // metres
interface Ride { a: number; x: number; z: number; v: number; pitch: number; roll: number; /** the wheels: rolled, steered */ spin: number; steer: number }
/** Many of one thing, each in its own colour. Has its colours from the start: getting them later would need another program, and the picture would stop for it. */
export function coloured(o: THREE.InstancedMesh) { o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count * 3).fill(1), 3); return o; }
/** One model per kind, each part drawn once for all cars. */
export class Cars3D {
  readonly root = new THREE.Group(); private mopeds = new Mopeds3D(); private exhaust = new Exhaust(); private smoke = new Smoke(); private skids = new Skids(this.smoke);
  private kinds: THREE.InstancedMesh[][] = []; private beams: THREE.InstancedMesh; private glare: THREE.InstancedMesh; private rides = new Map<number, Ride>(); private signs: THREE.InstancedMesh;
  private static MAX = 120; private own: (THREE.InstancedMesh[] | null)[] = OWNED.map(() => null); private wait = 0; private made = new Map<ModelId, Made>(); /** a model is on its way: one after the other */ private busy = false; /** a small graphics card */ quick = false;
  constructor() {
    this.root.add(this.mopeds.root, this.exhaust.cloud, this.smoke.cloud, this.skids.mesh);
    const chrome = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.9 }), dark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), pane = new THREE.MeshStandardMaterial({ color: '#0d1114', roughness: 0.06, metalness: 0.2 }), white = new THREE.MeshStandardMaterial({ color: '#dfe6ea', roughness: 0.1, metalness: 0.3 }), red = new THREE.MeshStandardMaterial({ color: '#7a0c0c', roughness: 0.2 }), paint = new THREE.MeshPhysicalMaterial({ roughness: 0.42, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.06 });
    const all = (g: THREE.BufferGeometry, m: THREE.Material, solid = true) => { const o = new THREE.InstancedMesh(g, m, Cars3D.MAX); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = solid; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(o); return o; };
    for (let k = 0; k < 3; k++) { const s = car(k); this.kinds.push([coloured(all(soften(s.body.geometry(), 0.75), paint)), all(s.glass.geometry(), pane), all(s.black.geometry(), dark), all(s.chrome.geometry(), chrome), all(s.front.geometry(), white), all(s.back.geometry(), red)]); }
    const plate = new Shape(); for (const f of [1, -1]) plate.quad([-0.3 * f, 1.5, 0.09 * f], [0.3 * f, 1.5, 0.09 * f], [0.27 * f, 1.68, 0.06 * f], [-0.27 * f, 1.68, 0.06 * f], [0, 0, 1, 1]); plate.quad([-0.27, 1.68, 0.06], [0.27, 1.68, 0.06], [0.27, 1.68, -0.06], [-0.27, 1.68, -0.06], [0, 0, 0.05, 0.05]);
    const word = drawn(128, 40, (c) => { c.fillStyle = '#ffe9a0'; c.fillRect(0, 0, 128, 40); c.fillStyle = '#17181a'; c.font = '900 32px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TAXI', 64, 22); });
    this.signs = all(plate.geometry(), new THREE.MeshStandardMaterial({ map: word, emissive: '#ffffff', emissiveMap: word, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
    // Headlights: light on the road in front, and a glare around the lamps
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    const cone = drawn(128, 256, (c) => { const p = c.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const t = 1 - y / 255, w = 0.24 + t * 0.7, u = Math.abs((x - 63.5) / 63.5) / w, a = Math.max(0, 1 - u * u) * Math.min(1, t * 9) * (1 - t) ** 1.5; p.data.set([255, 240, 208, 255 * a], (y * 128 + x) * 4); } c.putImageData(p, 0, 0); });
    this.beams = all(BEAM(), new THREE.MeshBasicMaterial({ ...add, map: cone, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -4 }), false);
    const spot = drawn(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,250,235,1)'); r.addColorStop(0.25, 'rgba(255,238,205,.45)'); r.addColorStop(1, 'rgba(255,230,190,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
    const two = new Shape(); for (const s of [-0.62, 0.62]) two.quad([s + 0.42, 0.24, -2.19], [s - 0.42, 0.24, -2.19], [s - 0.42, 1.08, -2.19], [s + 0.42, 1.08, -2.19]);
    this.glare = all(two.geometry(), new THREE.MeshBasicMaterial({ ...add, map: spot }), false);
  }

  /** A Peugeot or the BMW, made once the town stands; until then a plain car of its colour is there. */
  private *build(k: number): Generator<void> {
    const small = matchMedia('(pointer: coarse)').matches ? 0.5 : 1, go = goes(4), dent = bruises(4), own = new THREE.Group();
    const std = (o: THREE.MeshStandardMaterialParameters) => dented(turning(new THREE.MeshStandardMaterial(o))), add = (g: THREE.BufferGeometry, m: THREE.Material) => { g.setAttribute('go', go); g.setAttribute('dent', dent); const o = new THREE.InstancedMesh(g, m, 4); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); own.add(o); return o; };
    if (OWNED[k] === COUPE) {
      const tex = drawn(BMW.w * small, BMW.h * small, (c) => { c.scale(small, small); paintBmw(c); }, true, true), s = bmw(), side = THREE.DoubleSide, body = (o: Shape, m: THREE.Material) => add(hubs(soften(o.geometry(), 0.7), [], 0, 0), m); once(tex).anisotropy = 8; yield;
      const four = (o: Shape, m: THREE.Material) => add(hubs(mergeGeometries([-1, 1].flatMap((e) => WHEELS.z.map((z) => soften(o.geometry(), 0.7).rotateY(e < 0 ? Math.PI : 0).translate(e * WHEELS.x, WHEELS.y, z)))), WHEELS.z, WHEELS.r, WHEELS.x - 0.13), m);
      const black = std({ vertexColors: true, side, roughness: 0.6 }), shine = std({ vertexColors: true, side, roughness: 0.25, metalness: 0.8 });
      const all: THREE.InstancedMesh[] = []; for (const part of [() => body(s.paint, std({ map: tex, alphaTest: 0.5, side, roughness: 0.26, metalness: 0.1 })), () => body(s.glass, std({ color: '#0c1215', transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0.2 })), () => body(s.black, black), () => body(s.shine, shine), () => body(s.lamps, std({ vertexColors: true, roughness: 0.08, metalness: 0.2 })), () => four(s.wheel.black, black), () => four(s.wheel.shine, shine), () => four(s.wheel.rim, std({ map: tex, alphaTest: 0.5, roughness: 0.35, metalness: 0.55 }))]) { all.push(part()); yield; } this.ready(own, () => { this.own[k] = all; }); return;
    }
    const tex = drawn(SHEET.w * small, SHEET.h * small, (c) => { c.scale(small, small); picture(c, OWN[k]); }, true, true); once(tex).anisotropy = 8; yield;
    const s = peugeot(OWN[k]), all = (g: THREE.BufferGeometry, m: THREE.Material) => add(hubs(g, AXLES, WY, 0.65), m);
    const list: THREE.InstancedMesh[] = []; yield; for (const part of [() => all(soften(s.paint.geometry(), 0.7), std({ map: tex, roughness: 0.26, metalness: 0.12 })), () => all(soften(s.glass.geometry(), 0.7), std({ map: tex, roughness: 0.05, metalness: 0.25 })), () => all(soften(s.black.geometry(), 0.7), std({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide })), () => all(soften(s.shine.geometry(), 0.5), std({ map: tex, vertexColors: true, roughness: 0.34, metalness: 0.35 }))]) { list.push(part()); yield; }
    list.push(all(soften(s.matte.geometry(), 0.7), std({ map: tex, roughness: 0.8 })));
    if (!s.lamps.empty) list.push(all(s.lamps.geometry(), std({ vertexColors: true, roughness: 0.12, emissive: '#ffffff', emissiveIntensity: 0.0 })));
    this.ready(own, () => { this.own[k] = list; });
  }
  /** The graphics card came back empty: all models anew. */
  reset() { for (const l of this.own) for (const o of l ?? []) o.removeFromParent(); this.own = OWNED.map(() => null); for (const m of this.made.values()) { m.near.removeFromParent(); m.middle.removeFromParent(); } this.made.clear(); this.age++; if (this.job) { this.job = null; this.busy = false; } }
  private age = 0;
  /** A model in the making. All at once it would hold up the picture, so it goes on a little in each. */
  private job: Generator<void> | null = null;
  private start(job: Generator<void>) { this.busy = true; this.job = job; }
  private work() { const until = performance.now() + 3; while (this.job && performance.now() < until) if (this.job.next().done) this.job = null; }
  /** Shown only once the graphics card can draw it: until then the picture would stop, for up to a second. */
  private ready(own: THREE.Group, then: () => void) { this.busy = true; const age = this.age; slim(own); shedAll(own); void prepared(own).then(() => { if (age === this.age) { this.root.add(own); then(); } this.busy = false; }); }

  /** A model of the town, made when one of them comes near. */
  private *make(id: ModelId): Generator<void> {
    const small = matchMedia('(pointer: coarse)').matches ? 0.35 : 0.6, tex = drawn(Math.round(SHEET.w * small), Math.round(SHEET.h * small), (c) => { c.scale(small, small); paintModel(c, id); }, true, true); once(tex).anisotropy = 8; yield;
    const own = new THREE.Group(), mesh = (g: THREE.BufferGeometry, most: number, mat: THREE.Material) => { const o = new THREE.InstancedMesh(g, mat, most), coat = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3); coat.setUsage(THREE.DynamicDrawUsage); g.setAttribute('coat', coat); g.setAttribute('go', goes(most)); g.setAttribute('dent', bruises(most)); o.count = 0; o.visible = false; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); own.add(o); return o; };
    const near = yield* whole(id, 0.85); yield; const middle = yield* whole(id, 0.4); yield;
    const m: Made = { near: mesh(near, 12, lacquer(tex, this.quick)), middle: mesh(middle, 40, lacquer(tex, true)), n: [0, 0] }; this.ready(own, () => { this.made.set(id, m); });
  }

  /** Seen from x, z: what stands far off in the haze is left out. */
  update(cars: Car[], dt: number, night: number, x: number, z: number, seen: (x: number, z: number, r: number) => boolean = () => true) {
    this.mopeds.update(cars.filter((c) => isMoped(c.color)), night, x, z, seen); cars = cars.filter((c) => !isMoped(c.color));
    this.exhaust.update(cars, dt, night, x, z); this.skids.update(cars, dt, x, z); this.smoke.update(cars, dt, night, x, z);
    const n = [0, 0, 0], M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), C = new THREE.Color(); let on = 0, taxis = 0; const own = OWNED.map(() => 0);
    if (++this.wait > 30 && this.wait % 15 === 0 && !this.busy) { const k = this.own.findIndex((o) => !o); if (k >= 0) this.start(this.build(k)); }
    this.work();
    let next: ModelId | null = null, close = MIDDLE; for (const m of this.made.values()) m.n = [0, 0];
    for (const c of cars) {
      if (Math.hypot(c.x - x, c.y - z) > FAR) { this.rides.delete(c.id); continue; }
      // The body dips when braking and leans in a bend
      let r = this.rides.get(c.id); if (!r) this.rides.set(c.id, (r = { a: c.a, x: c.x, z: c.y, v: 0, pitch: 0, roll: 0, spin: 0, steer: 0 }));
      const v = dt > 0 ? ((c.x - r.x) * Math.sin(c.a) - (c.y - r.z) * Math.cos(c.a)) / dt : 0, turn = dt > 0 ? Math.atan2(Math.sin(c.a - r.a), Math.cos(c.a - r.a)) / dt : 0, calm = Math.abs(v) < 45, k = 1 - Math.exp(-dt * 6), lim = (x: number, m: number) => Math.max(-m, Math.min(m, x));
      const speed = calm ? r.v + (v - r.v) * k : 0, push = dt > 0 ? (speed - r.v) / dt : 0;
      if (calm) r.spin = (r.spin - (v * dt) / 0.33) % (Math.PI * 2); r.steer += ((c.steer !== undefined ? c.steer * LOCK : Math.abs(speed) > 0.5 ? lim(Math.atan((2.6 * turn) / speed), LOCK) : r.steer) - r.steer) * k;
      r.pitch += (lim(push * 0.004, 0.03) - r.pitch) * k; r.roll += (lim(turn * speed * 0.005, 0.045) - r.roll) * k; if (Math.abs(r.pitch) + Math.abs(r.roll) < 1e-5) r.pitch = r.roll = 0; Object.assign(r, { a: c.a, x: c.x, z: c.y, v: Math.abs(speed) < 1e-4 ? 0 : speed }); // or it leans ever less for minutes
      if (Math.hypot(c.x - x, c.y - z) > 32 && !seen(c.x, c.y, 3)) continue; // closer ones may throw a shadow into the picture
      const k8 = OWNED.indexOf(c.color), mine = this.own[k8];
      if (mine) {
        const i = own[k8]; if (i >= 4) continue; own[k8]++; M.compose(P.set(c.x, 0, c.y), Q.setFromEuler(E.set(r.pitch, -c.a, r.roll)), one); for (const o of mine) o.setMatrixAt(i, M); mine[0].geometry.attributes.go.setXY(i, r.spin, -r.steer); (mine[0].geometry.attributes.dent as THREE.BufferAttribute).setXYZW(i, ...(c.dents ?? NONE));
        if (c.lights && night > 0.05) { M.compose(P.set(c.x + Math.sin(c.a) * 0.2, 0, c.y - Math.cos(c.a) * 0.2), Q.setFromEuler(E.set(0, -c.a, 0)), one); this.beams.setMatrixAt(on, M); this.glare.setMatrixAt(on++, M); }
        continue;
      }
      const l = lookOf(c.color), away = Math.hypot(c.x - x, c.y - z);
      if (l && away < MIDDLE) {
        const m = this.made.get(l.model); if (!m) { if (away < close) { close = away; next = l.model; } }
        else {
          const near = away < NEAR && m.n[0] < 12, o = near ? m.near : m.middle, i = near ? m.n[0] : m.n[1];
          if (i < (near ? 12 : 40)) {
            m.n[near ? 0 : 1]++; M.compose(P.set(c.x, 0, c.y), Q.setFromEuler(E.set(r.pitch, -c.a, r.roll)), one); o.setMatrixAt(i, M); C.set(l.paint); o.geometry.attributes.coat.setXYZ(i, C.r, C.g, C.b); o.geometry.attributes.go.setXY(i, r.spin, -r.steer); (o.geometry.attributes.dent as THREE.BufferAttribute).setXYZW(i, ...(c.dents ?? NONE));
            if (c.color === TAXI || c.color === STICKERS) this.signs.setMatrixAt(taxis++, M);
            if (c.lights && night > 0.05) { const f = SPECS[l.model].len / 2 - 2.15; M.compose(P.set(c.x + Math.sin(c.a) * f, 0, c.y - Math.cos(c.a) * f), Q.setFromEuler(E.set(0, -c.a, 0)), one); this.beams.setMatrixAt(on, M); this.glare.setMatrixAt(on++, M); }
            continue;
          }
        }
      }
      const kind = !l ? 0 : l.model === 'duster' ? 1 : ['a4', 'bmw3', 'cclass', 'eclass', 'e92', 'p407', 'giulia'].includes(l.model) ? 0 : 2, i = n[kind]; if (i >= Cars3D.MAX) continue; n[kind]++;
      M.compose(P.set(c.x, 0, c.y), Q.setFromEuler(E.set(r.pitch, -c.a, r.roll)), one);
      for (const o of this.kinds[kind]) o.setMatrixAt(i, M);
      this.kinds[kind][0].setColorAt(i, C.set(l?.paint ?? WHITE));
      if (c.color === TAXI || c.color === STICKERS) this.signs.setMatrixAt(taxis++, M);
      if (c.lights && night > 0.05) { M.compose(P, Q.setFromEuler(E.set(0, -c.a, 0)), one); this.beams.setMatrixAt(on, M); this.glare.setMatrixAt(on++, M); }
    }
    this.kinds.forEach((l, k) => l.forEach((o) => many(o, n[k])));
    this.own.forEach((l, k) => l?.forEach((o) => { many(o, own[k]); if (own[k]) for (const a of ['go', 'dent']) send(o.geometry.attributes[a] as THREE.BufferAttribute, own[k]); }));
    if (next && this.wait % 8 === 0 && !this.busy) this.start(this.make(next));
    for (const m of this.made.values()) for (const [k, o] of [m.near, m.middle].entries()) { many(o, m.n[k]); if (o.count) for (const a of ['dent', 'coat', 'go']) send(o.geometry.attributes[a] as THREE.BufferAttribute, o.count); }
    many(this.signs, taxis); for (const o of [this.beams, this.glare]) many(o, on);
    (this.beams.material as THREE.MeshBasicMaterial).opacity = 0.6 * night;
  }
}
