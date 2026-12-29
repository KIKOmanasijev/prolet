/** Pictures, surfaces and models of the 3D view, fetched when it is first shown. */
import * as THREE from 'three';
import { thin } from './tune.js';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const urls = import.meta.glob<string>('../art3d/**/*.{webp,glb}', { query: '?url', import: 'default', eager: true });
const url = (f: string) => { const u = urls[`../art3d/${f}`]; if (!u) throw new Error(`no ${f}`); return u; };
/** Three tries, because phones lose connections. */
async function tries<R>(get: (u: string) => Promise<R>, f: string): Promise<R> {
  for (let i = 0; ; i++) try { return await get(url(f) + (i ? `?again=${i}` : '')); } catch (e) { if (i >= 2) throw e; await new Promise((ok) => setTimeout(ok, 700 * (i + 1))); }
}
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), pictures = new THREE.TextureLoader();
export const model = (f: string): Promise<GLTF> => tries((u) => gltf.loadAsync(u), f).then((g) => { thin(g.scene); return g; });

const have = new Map<string, Promise<THREE.Texture>>();
/** A picture that repeats, or one for a model from Blender when flipped is false. */
export function texture(f: string, o: { srgb?: boolean; flipY?: boolean; repeat?: boolean } = {}): Promise<THREE.Texture> {
  const key = f + JSON.stringify(o);
  let t = have.get(key);
  if (!t) have.set(key, (t = tries((u) => pictures.loadAsync(u), f).then((x) => {
    if (o.srgb !== false) x.colorSpace = THREE.SRGBColorSpace;
    x.flipY = o.flipY ?? true; x.anisotropy = 8;
    if (o.repeat !== false) x.wrapS = x.wrapT = THREE.RepeatWrapping;
    return x;
  })));
  return t;
}

export interface Surface { map: THREE.Texture; normalMap: THREE.Texture }
export const surface = async (n: string): Promise<Surface> => { const [map, normalMap] = await Promise.all([texture(`t/${n}.webp`), texture(`t/${n}-n.webp`, { srgb: false })]); return { map, normalMap }; };

/** Many surfaces of the same size in one texture, so one shader can mix them. */
export async function layers(names: string[], srgb: boolean, size = 512) {
  const all = await Promise.all(names.map((n) => tries((u) => new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = u; }), `t/${n}.webp`)));
  const cv = Object.assign(document.createElement('canvas'), { width: size, height: size }), c = cv.getContext('2d', { willReadFrequently: true })!, data = new Uint8Array(size * size * 4 * names.length);
  all.forEach((im, i) => { c.drawImage(im, 0, 0, size, size); data.set(c.getImageData(0, 0, size, size).data, i * size * size * 4); });
  const t = new THREE.DataArrayTexture(data, size, size, names.length);
  t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** A texture drawn here. */
export function drawn(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
