/**
 * Pictures, surfaces and models of the 3D view. Nothing here is waited for: a surface starts as a small stamp of itself,
 * a model as an empty group, and both fill up by themselves once go() was called.
 */
import * as THREE from 'three';
import { thin } from './tune.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import stamps from '../packed/first.json' with { type: 'json' };

const urls = { ...import.meta.glob<string>(['../art3d/*.webp', '../art3d/t/*.webp'], { query: '?url', import: 'default', eager: true }), ...import.meta.glob<string>(['../packed/m/*.glb', '../packed/first.webp'], { query: '?url', import: 'default', eager: true }) };
const url = (f: string) => { const u = urls[`../packed/${f}`] ?? urls[`../art3d/${f}`]; if (!u) throw new Error(`no ${f}`); return u; };
const wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** Lets the browser draw and listen between two pieces of work. */
export const breath = () => new Promise<void>((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });

/** Three tries, because phones lose connections; a try that hangs is given up. */
async function tries<R>(get: (u: string, stop: AbortSignal) => Promise<R>, f: string): Promise<R> {
  for (let i = 0; ; i++) {
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 25_000);
    try { return await get(url(f) + (i ? `?again=${i}` : ''), stop.signal); } catch (e) { if (i >= 2) throw e; await wait(700 * (i + 1)); } finally { clearTimeout(late); }
  }
}

/* ---------- what is fetched when ---------- */

/** Lower comes first. */
export const FIRST = 0, NEAR = 1, SURFACE = 2, LAST = 3;
const queue: { rank: number; run: () => Promise<void> }[] = []; let busy = 0, open = false;
function next() {
  while (open && busy < 5 && queue.length) {
    let k = 0; for (let i = 1; i < queue.length; i++) if (queue[i].rank < queue[k].rank) k = i;
    const [job] = queue.splice(k, 1); busy++;
    void job.run().catch((e) => console.warn('3D', e)).then(() => { busy--; next(); });
  }
}
const later = (rank: number, run: () => Promise<void>) => { queue.push({ rank, run }); next(); };
/** The town stands: now fetch the rest. */
export function go() { open = true; next(); }

/** Uploading a big picture takes a moment, so they go in one per frame. */
const arrived: (() => void)[] = [];
export function arrive() { arrived.shift()?.(); }
/** Set by the view: gets materials ready before something shows, so that nothing stops for them. */
let prepare: (o: THREE.Object3D) => Promise<unknown> = async () => {};
export const setPrepare = (f: typeof prepare) => { prepare = f; };
export const prepared = (o: THREE.Object3D) => prepare(o).catch(() => {});

/* ---------- pictures ---------- */

let small = false, soft = 8, lean = false;
/** For weak graphics: pictures of half the size, and not as sharp at a slant. fine: good phones, sharp at a slant all the same. */
export function modest(on: boolean, fine = false, limit = 8) {
  small = on;
  soft = Math.min(on && !fine ? 2 : 8, Math.max(1,limit));
}
/** Phones: what is on the graphics card is not kept in the page a second time. Safari ends a page that takes too much, and starts it again, and so on. A card that is lost cannot be filled again then: the page has to start anew, see view.ts. */
export function sparing(on: boolean) { lean = on; }
const DOT = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; return cv; };
/** Lets go of the picture as soon as the graphics card has it. Not for one that is painted again later. */
function spent<X extends THREE.Texture>(t: X): X {
  if (!lean) return t;
  t.onUpdate = () => {
    t.onUpdate = null; const all = [t.image, ...(t.mipmaps ?? [])] as unknown[]; t.mipmaps = [];
    if (t.image) (t as THREE.Texture).image = t instanceof THREE.DataArrayTexture ? { data: null, width: 1, height: 1, depth: 1 } : DOT();
    for (const im of all) if (im instanceof HTMLCanvasElement) im.width = im.height = 1; else if (typeof ImageBitmap === 'function' && im instanceof ImageBitmap) im.close();
  };
  return t;
}

type Drawable = ImageBitmap | HTMLImageElement;
/** Safari turns and colours bitmaps in its own way; an image element is always right. */
const bitmaps = typeof createImageBitmap === 'function' && !/^((?!chrome|chromium|android).)*safari|firefox\/([1-9]?\d)\./i.test(navigator.userAgent);
async function fetched(f: string, flip: boolean): Promise<Drawable> {
  if (bitmaps) return tries(async (u, signal) => {
    const r = await fetch(u, { signal }); if (!r.ok) throw new Error(`${f}: ${r.status}`);
    const blob = await r.blob(), o: ImageBitmapOptions = { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    const im = await createImageBitmap(blob, o); if (!small || im.width <= 512) return im;
    const half = await createImageBitmap(blob, { ...o, resizeWidth: im.width / 2, resizeHeight: im.height / 2, resizeQuality: 'high' }); im.close(); return half;
  }, f);
  return image(f);
}
const image = (f: string) => tries((u) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im)); im.onerror = no; im.src = u; }), f);

const sheet: { im: HTMLImageElement | null } = { im: null };
/** The stamps: fetched before anything is built. The town is built without them when they do not come. */
export const loadStamps = async () => { sheet.im = await Promise.race([image('first.webp').catch(() => null), wait(4000).then(() => null)]); };
const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const STAMP = 128;
function stamp(name: string, size = STAMP) {
  const cv = canvas(size, size), c = cv.getContext('2d', { willReadFrequently: true })!, i = stamps.indexOf(name);
  c.fillStyle = '#9a958c'; c.fillRect(0, 0, size, size);
  if (sheet.im && i >= 0) c.drawImage(sheet.im, (i % 4) * STAMP, Math.floor(i / 4) * STAMP, STAMP, STAMP, 0, 0, size, size);
  return cv;
}
const FLAT = () => { const cv = canvas(4, 4), c = cv.getContext('2d')!; c.fillStyle = '#8080ff'; c.fillRect(0, 0, 4, 4); return cv; };

interface Look { srgb?: boolean; flipY?: boolean; repeat?: boolean; rank?: number }
const have = new Map<string, { t: THREE.Texture; there: Promise<void> }>();
function entry(f: string, o: Look = {}) {
  const key = `${f}${o.srgb ?? true}${o.flipY ?? true}${o.repeat ?? true}`; let e = have.get(key); if (e) return e;
  const name = f.replace(/^t\/|\.webp$/g, ''), flip = o.flipY ?? true, t = new THREE.Texture<HTMLCanvasElement | Drawable>(name.endsWith('-n') || /-normal$/.test(name) ? FLAT() : stamp(name));
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = flip; t.anisotropy = soft; if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  const there = new Promise<void>((ok) => later(o.rank ?? SURFACE, async () => {
    const im = await fetched(f, flip);
    await new Promise<void>((done) => { arrived.push(() => { t.dispose(); t.image = im; if (!(im instanceof HTMLImageElement)) t.flipY = false; t.needsUpdate = true; spent(t); done(); }); });
    ok();
  }));
  have.set(key, (e = { t, there })); return e;
}
/** A picture that repeats, or one for a model from Blender when flipped is false. */
export const texture = (f: string, o?: Look) => entry(f, o).t;
/** Resolves once the real picture is in place. */
export const there = (f: string, o?: Look) => entry(f, o).there;
/** One picture that something cannot do without. */
export const picture = async (f: string) => { const t = new THREE.Texture(await image(f)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = soft; t.needsUpdate = true; return spent(t); };

export interface Surface {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  normalScale?: THREE.Vector2;
  onBeforeCompile?: THREE.MeshStandardMaterial['onBeforeCompile'];
}

// Mean linear luminance of the shipped diffuse maps, roughness slope, finish bias and relief.
// Slopes follow the Poly Haven roughness scans, widened for worn areas. Pale slate is
// rougher than dark slate, the opposite of the timber. Leave vertex tints out of the fit.
const finishes: Record<string, [number, number, number, number]> = {
  wood_planks: [0.116, -1.85, -0.08, 1.32],
  wood_floor: [0.134, -2.1, -0.06, 1.8],
  concrete_wall_008: [0.238, -2.25, -0.13, 1.85],
  stone_wall_04: [0.154, -0.65, -0.07, 1.18],
  painted_plaster_wall: [0.374, -1.55, -0.045, 1.6],
  large_floor_tiles_02: [0.186, -1.15, -0.055, 1.4],
  grey_roof_01: [0.106, 1.16, -0.13, 1.05],
  clay_roof_tiles_02: [0.129, -0.75, -0.045, 1.05],
};

export function surface(n: string): Surface {
  const maps = { map: texture(`t/${n}.webp`), normalMap: texture(`t/${n}-n.webp`, { srgb: false, rank: LAST }) };
  const profile = finishes[n];
  if (small || !profile) return maps;
  const [mean, slope, bias, relief] = profile;
  return {
    ...maps, normalScale: new THREE.Vector2(relief, relief),
    onBeforeCompile(shader) {
      shader.uniforms.finishProfile = { value: new THREE.Vector3(mean, slope, bias) };
      // Reuse Three's two samples. Converging normals indicate a joint or pore. Project
      // both screen derivatives onto the UV axes so rotating a board keeps the same
      // shading. The denominator damps unresolved relief across distant mip levels.
      shader.fragmentShader = 'uniform vec3 finishProfile;\n' + shader.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float cavity = 0.;
          #if defined(USE_MAP) && defined(USE_NORMALMAP_TANGENTSPACE)
            vec2 dxTile = dFdx(vNormalMapUv) * 512., dyTile = dFdy(vNormalMapUv) * 512.;
            float bend = dot(dFdx(mapN.xy), dxTile) + dot(dFdy(mapN.xy), dyTile);
            cavity = clamp(-1.65 * bend / (1. + dot(dxTile, dxTile) + dot(dyTile, dyTile)), 0., .38);
            float grain = dot(sampledDiffuseColor.rgb, vec3(.2126,.7152,.0722)) - finishProfile.x;
            roughnessFactor = clamp(roughnessFactor + finishProfile.z + clamp(grain * finishProfile.y, -.19, .19) + cavity * .32, .24, 1.);
          #endif`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          reflectedLight.indirectDiffuse *= 1. - cavity;
          reflectedLight.indirectSpecular *= 1. - .7 * cavity;`);
    },
  };
}

/** Many surfaces of the same size in one texture, so one shader can mix them. */
export function layers(names: string[], srgb: boolean) {
  const size = small ? 256 : 512, read = (ims: (CanvasImageSource | null)[], s: number) => {
    const cv = canvas(s, s), c = cv.getContext('2d', { willReadFrequently: true })!, data = new Uint8Array(s * s * 4 * names.length);
    ims.forEach((im, i) => { if (im) c.drawImage(im, 0, 0, s, s); else { c.fillStyle = '#8080ff'; c.fillRect(0, 0, s, s); } data.set(c.getImageData(0, 0, s, s).data, i * s * s * 4); });
    return { data, width: s, height: s, depth: names.length };
  }, first = read(names.map((n) => (srgb ? stamp(n) : null)), srgb ? STAMP : 4);
  const t = new THREE.DataArrayTexture(first.data, first.width, first.height, first.depth);
  t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = soft;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  later(NEAR, async () => {
    const all = await Promise.all(names.map((n) => image(`t/${n}.webp`))), data = new Uint8Array(size * size * 4 * names.length), cv = canvas(size, size), c = cv.getContext('2d', { willReadFrequently: true })!;
    for (const [i, im] of all.entries()) { c.drawImage(im, 0, 0, size, size); data.set(c.getImageData(0, 0, size, size).data, i * size * size * 4); await breath(); }
    arrived.push(() => { t.dispose(); t.image = { data, width: size, height: size, depth: names.length }; t.needsUpdate = true; spent(t); });
  });
  return t;
}

/** A texture drawn here. aside: painted in ordinary memory, for big pictures made during the game, because the graphics card would stop drawing the town meanwhile. again: it is painted again later, so its canvas stays. */
export function drawn(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true, aside = false, again = false) {
  const cv = canvas(w, h);
  draw(cv.getContext('2d', { willReadFrequently: aside })!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = soft;
  return again ? t : spent(t);
}

/* ---------- models ---------- */

/** The reader for model files is only needed after the town stands. */
let reader: Promise<{ parseAsync(b: ArrayBuffer, path: string): Promise<GLTF> }> | null = null;
const read = () => (reader ??= Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]).then(([g, m]) => new g.GLTFLoader().setMeshoptDecoder(m.MeshoptDecoder)).catch((e) => { reader = null; throw e; }));
const loaded = new Map<string, Promise<THREE.Object3D>>();
export function whole(f: string, rank = NEAR): Promise<THREE.Object3D> {
  let p = loaded.get(f);
  if (!p) {
    loaded.set(f, (p = new Promise((ok, no) => later(rank, async () => {
      try {
        const data = await tries(async (u, signal) => { const r = await fetch(u, { signal }); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.arrayBuffer(); }, f), { scene } = await (await read()).parseAsync(data, '');
        scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined; if (!m) return;
          for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = Math.min(4, soft);
        });
        thin(scene); ok(scene);
      } catch (e) { no(e); throw e; }
    }))));
    p.catch(() => {});
  }
  return p;
}
/** An empty group that becomes the model; many() knows how to wait for it. */
export function model(f: string): { scene: THREE.Group } {
  const scene = new THREE.Group(); scene.userData.later = whole(f).then((s) => { scene.add(...s.clone().children); });
  return { scene };
}
