/**
 * ул. Тодосија Паунов behind the police station, two kilometres of it. It is cut into squares of SHEET metres. Far away a
 * square is a few flat strips and plain blocks; when one comes near, its ground, houses, signs and fences are made, and
 * they go again when one is gone. What stands where is in shared/south.ts, what it looks like in shared/south-looks.ts.
 */
import * as THREE from 'three';
import { OX, OY, TOWN, W, H, type Pt } from '../../shared/world.js';
import { MAK } from '../../shared/paunov-east.js';
import { wearMarkings } from './roads.js';
import { fanFence, peachHouse } from './peach.js';
import { surfaceDetails, retaining } from './paunov-detail.js';
import { BEDS, farmGate, PEACH_FENCE, laySouth, part, RAILS, RINGS, SOUTH_BUILDINGS, SOUTH_FENCES, SOUTH_LAMPS, southLines, southStripes, type FenceKind } from '../../shared/south.js';
import { southLook, SOUTH_SIGNS, tallOf, type Sign } from '../../shared/south-looks.js';
import { heightAt } from '../../shared/heights.js';
import { breath, drawn, prepared } from './assets.js';
import { Builder, sides, Side } from './facade.js';
import { simple } from './ground.js';
import { laySheet, RIM, SHEET, type Sheet } from './lay.js';
import { bend, floorOf, levelled } from './land.js';
import { paintPics, PICS } from '../south-pics.js';
import type { Gym } from './gym.js';
import { into } from '../../shared/gym.js';
import { landmarks } from './landmarks-south.js';
import { RAIL_BRIDGE, RAIL_CROSSINGS } from '../../shared/karev-south.js';
import { WEST_CROSSINGS } from '../../shared/west.js';
import type { Behind } from './behind.js';
import { crate } from './crate.js';
import { Distant, join } from './distant.js';
import { cutGround, pitWall } from './pit.js';
import { riverMask } from './rivermask.js';
import { Shape, type V3 } from './shape.js';
import { shedAll, slim } from './slim.js';
import { HOUSES, type Lit } from './town.js';
import { cells, still } from './tune.js';

type UV = [number, number, number, number];
/** Shapes for everything that is not a house, one per material. */
export class Kit {
  hard = new Shape(); shine = new Shape(); mirror = new Shape(); glow = new Shape(); names = new Shape(); leaf = new Shape(); clear = new Shape();
  get all() { return [this.hard, this.shine, this.mirror, this.glow, this.names, this.leaf, this.clear]; }
}
export const M = (p: Pt): Pt => [p[0] + OX, p[1] + OY];
const mid = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

/* ---------- the picture with all names ---------- */
const WIDTH = 2048, places = new Map<string, [number, number, number, number]>(); let tall = 0;
{ // shelves: the tall pictures first, then names of 64 pixels
  let x = 0, y = 0, row = 0; const put = (key: string, w: number, h: number) => { if (x + w > WIDTH) { x = 0; y += row; row = 0; } places.set(key, [x, y, w, h]); x += w + 2; row = Math.max(row, h + 2); tall = Math.max(tall, y + h + 2); };
  for (const [key, w, h] of PICS) put(key, w, h); x = 0; y += row; row = 0;
  for (const s of [...SOUTH_SIGNS].sort((a, b) => b.w / b.h - a.w / a.h)) put(name(s), Math.min(720, Math.round((60 * s.w) / s.h)), 60);
}
function name(s: Sign) { return `${s.on}${s.text}${s.at}`; }
export const picture = (key: string): UV => { const [x, y, w, h] = places.get(key)!; return [(x + 1) / WIDTH, 1 - (y + h - 1) / tall, (x + w - 1) / WIDTH, 1 - (y + 1) / tall]; };
function paintNames(c: CanvasRenderingContext2D) {
  for (const [key, w, h] of PICS) { const [x, y] = places.get(key)!; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paintPics(key, c, w, h); c.restore(); }
  for (const s of SOUTH_SIGNS) {
    const [x, y, w, h] = places.get(name(s))!; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = s.bg; c.fillRect(0, 0, w, h);
    c.fillStyle = s.fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = s.script ? "italic 600 44px 'Snell Roundhand', 'Segoe Script', 'Brush Script MT', cursive" : '700 42px Arial, sans-serif'; c.fillText(s.text, w / 2, h / 2 + 3, w * 0.93); c.restore();
  }
}

/* ---------- the way everything is made of ---------- */
const STONE = ['#b9b5aa', '#aca89d', '#c2beb3', '#b2aea3'];
/** The wall of a house that looks this way. */
export function wall(p: Pt[], face: number): Side { let best = sides(p)[0], most = -99; for (const s of sides(p)) { const off = Math.abs(((s.heading - face + 540) % 360) - 180); if (off > 50) continue; const v = s.l - off * 0.7; if (v > most) { most = v; best = s; } } return best; }
/** Walks along a line in steps of about d metres. */
function steps(p: Pt[], d: number, fn: (a: Pt, b: Pt, i: number) => void) { let i = 0; for (let k = 1; k < p.length; k++) { const [ax, ay] = p[k - 1], [bx, by] = p[k], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / d)); for (let q = 0; q < n; q++) fn([ax + ((bx - ax) * q) / n, ay + ((by - ay) * q) / n], [ax + ((bx - ax) * (q + 1)) / n, ay + ((by - ay) * (q + 1)) / n], i++); } }

const FENCES: Record<FenceKind, [number, (k: Kit, a: V3, b: V3, i: number) => void]> = {
  // White blocks of concrete, then a stretch of grey-green railing; some blocks are painted blue
  parapet: [2.4, (k, a, b, i) => { if (i % 3 !== 2) { k.hard.tint(i % 24 > 18 ? ['#5f93bd', '#7fb0cf', '#d9dfe0'][i % 3] : '#dedcd5').beam(a[0], a[2], b[0], b[2], 0.32, -0.1, 0.98, 2); return; } k.shine.tint('#7f9488'); for (const y of [0.25, 0.6, 0.98]) k.shine.pipe([a[0], y, a[2]], [b[0], y, b[2]], 0.03, 0.03, 4); for (let t = 0; t <= 1; t += 0.25) k.shine.pipe([a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t], [a[0] + (b[0] - a[0]) * t, 0.98, a[2] + (b[2] - a[2]) * t], 0.025, 0.025, 4); }],
  mesh: [2.6, (k,a,b,i) => {
    const top=1.68+.055*Math.sin(i*16);
    k.hard.tint('#9a9280').beam(a[0],a[2],b[0],b[2],.15,-.18,.14,2);
    k.hard.tint(i%3?'#aaa18f':'#908574').pipe([a[0],-.08,a[2]],[a[0]+.05*Math.cos(i),top+.12,a[2]],.067,.055,5);
    for (const y of [.18,1.61]) k.shine.tint('#675542').pipe([a[0],y,a[2]],[b[0],y,b[2]],.012,.012,4);
    k.names.quad([a[0],.13,a[2]],[b[0],.13,b[2]],[b[0],1.63,b[2]],[a[0],1.63,a[2]],picture('mesh'));
  }],
  pipe: [2.2, (k, a, b) => { k.shine.tint('#8b9095'); for (const y of [0.45, 0.95]) k.shine.pipe([a[0], y, a[2]], [b[0], y, b[2]], 0.028, 0.028, 4); posts(k, a, b, 0.95, '#8b9095'); }],
  rail: [2.2, (k, a, b, i) => { k.hard.tint(i % 2 ? '#ecebe6' : '#c8322f').beam(a[0], a[2], b[0], b[2], 0.25, -0.6, 0.3, 2); k.shine.tint('#c04038'); k.shine.pipe([a[0], 0.95, a[2]], [b[0], 0.95, b[2]], 0.03, 0.03, 4); posts(k, a, b, 0.95, '#c04038'); }],
  iron: [2.4, (k, a, b) => { k.hard.tint('#dcd9d0').beam(a[0], a[2], b[0], b[2], 0.24, -0.3, 0.5, 2); posts(k, a, b, 1.75, '#26282a'); k.names.quad([a[0], 0.5, a[2]], [b[0], 0.5, b[2]], [b[0], 1.75, b[2]], [a[0], 1.75, a[2]], picture('bars')); }],
  white: [3, (k, a, b) => { k.hard.tint('#e4e2da').beam(a[0], a[2], b[0], b[2], 0.25, -0.4, 0.72, 2); posts(k, a, b, 1.3, '#d8d6ce'); k.shine.tint('#dfddd6').pipe([a[0], 1.25, a[2]], [b[0], 1.25, b[2]], 0.025, 0.025, 4); }],
  wall: [3, (k, a, b) => { k.hard.tint('#bdb9ae').beam(a[0], a[2], b[0], b[2], 0.3, -0.3, 1.05, 3); }],
  glass: [2, (k, a, b) => { k.hard.tint('#c4c6c6').beam(a[0], a[2], b[0], b[2], 0.25, -0.3, 0.45, 2); posts(k, a, b, 1.5, '#9a9da0'); k.clear.tint('#a9c3cc').quad([a[0], 0.5, a[2]], [b[0], 0.5, b[2]], [b[0], 1.45, b[2]], [a[0], 1.45, a[2]]); }],
  // Лукоил and the gym: red frames on a kerb; a wall with posters below a railing, seen from the lane to the east; a low wall with posts
  frames: [2.6, (k, a, b) => { const at = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]; k.hard.tint('#c9c6bd').beam(a[0], a[2], b[0], b[2], 0.25, -0.3, 0.16, 2); k.shine.tint('#c8322f'); for (const y of [0.5, 1.05]) k.shine.pipe(at(0.06, y), at(0.94, y), 0.03, 0.03, 5); for (const t of [0.06, 0.94]) k.shine.pipe(at(t, 0.5), at(t, 1.05), 0.03, 0.03, 5); for (const t of [0.25, 0.75]) k.shine.pipe(at(t, 0.1), at(t, 0.5), 0.03, 0.03, 5); }],
  posters: [3, (k, a, b, i) => { k.hard.tint('#b3b1aa').beam(a[0], a[2], b[0], b[2], 0.3, -1.6, 0.9, 3); k.shine.tint('#a8483c'); for (const y of [1.35, 1.8]) k.shine.pipe([a[0], y, a[2]], [b[0], y, b[2]], 0.03, 0.03, 4); posts(k, a, b, 1.8, '#a8483c');
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = ((b[2] - a[2]) / l) * 0.17, nz = (-(b[0] - a[0]) / l) * 0.17, at = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t + nx, y, a[2] + (b[2] - a[2]) * t + nz]; k.names.quad(at(0.92, -0.55), at(0.08, -0.55), at(0.08, 0.75), at(0.92, 0.75), picture(['poster1', 'poster2', 'poster3'][i % 3])); }],
  low: [2.4, (k, a, b) => { k.hard.tint('#b3b1aa').beam(a[0], a[2], b[0], b[2], 0.25, -0.4, 0.4, 2); posts(k, a, b, 0.75, '#8b9095'); }],
  wood: [2.2, (k, a, b) => { k.hard.tint('#7a5638'); for (let y = 0.15; y < 1.7; y += 0.22) k.hard.beam(a[0], a[2], b[0], b[2], 0.05, y, y + 0.17, 1); posts(k, a, b, 1.75, '#4a3626'); }],
  tools: [5, (k,a,b,i) => {
    k.hard.tint('#a69a86').beam(a[0],a[2],b[0],b[2],.22,-.3,.6);
    k.shine.tint('#843f36').beam(a[0],a[2],b[0],b[2],.21,.6,3.25);
    k.shine.tint('#657582').beam(a[0],a[2],b[0],b[2],.25,2.98,3.29);
    const l=Math.hypot(b[0]-a[0],b[2]-a[2]), at=(t:number,y:number):V3=>
      [a[0]+(b[0]-a[0])*t-(b[2]-a[2])*.13/l,y,a[2]+(b[2]-a[2])*t+(b[0]-a[0])*.13/l];
    const [u,v,U,V]=picture('tools'), start=u+(U-u)*(i%2)/2;
    k.names.quad(at(0,1.34),at(1,1.34),at(1,2.98),at(0,2.98),[start,v,start+(U-u)/2,V]);
    for(let j=0;j<5;j++) k.shine.tint('#a15b4a').pipe(at(0,.65+j*.14),at(1,.65+j*.14),.022,.022,4);
  }],
  mural: [4, (k,a,b,i) => {
    retaining(k,a,b,i,picture);
    posts(k,a,b,MAK.height+.9,'#754e39');
  }],
};
function posts(k: Kit, a: V3, b: V3, h: number, c: string) { void b;
  const [x,,z] = a;
  k.shine.tint(c).pipe([x, -.1, z], [x, h, z], .035, .035, 6);
  k.shine.tint('#4f5050').pipe([x, 0, z], [x, .078, z], .066, .044, 6);
  k.shine.tint('#aaa8a2').pipe([x, h-.018, z], [x, h+.014, z], .043, .032, 6); }

interface Cell { x: number; y: number; /** where its ground begins: one column reaches in under the west */ x0: number; far: { visible: boolean }; near: THREE.Group | null; state: 'far' | 'coming' | 'near'; houses: [string, Pt[]][]; trash: { dispose(): void }[] }
const NEAR = 230, GONE = 330, FAR = 2600;
/** The edges of the drawn centre: east and south of it the squares are counted from its south-eastern corner, north of it from the north-eastern one, and west of it from the north-western one. */
const EAST = TOWN.x + TOWN.w, END = TOWN.y + TOWN.h, band = (x: number, y: number) => (x < TOWN.x ? 'w' : x < EAST && y < TOWN.y ? 'n' : ''), ORIGIN: Record<string, [number, number]> = { w: [TOWN.x, TOWN.y], n: [EAST, TOWN.y], '': [EAST, END] };

export class South {
  readonly group = new THREE.Group(); private cells: Cell[] = []; private busy = false; private next = 0; private worker: Worker | null = null; private mats: Record<string, THREE.Material> | null = null; private gym: Gym | null = null;
  constructor(private quick: boolean, private lit: Lit[], private paint: (tiles: THREE.Texture, area: [number, number, number, number], hole: THREE.Texture) => THREE.Material) {
    // Which squares have anything of the street in them
    const flat = new Map<string, Shape>(), key = (x: number, y: number) => { const b = band(x, y), [u, v] = ORIGIN[b]; return `${Math.floor((x - u) / SHEET)},${Math.floor((y - v) / SHEET)},${b}`; }, get = (k: string) => { let s = flat.get(k); if (!s) flat.set(k, (s = new Shape())); return s; };
    const out = (x: number, y: number) => x > EAST - 1 || x < TOWN.x || y > END - 1 || y < TOWN.y + 1, COL: Record<number, string> = { 1: '#6f685a', 3: '#908d86', 4: '#4e4c48', 16: '#6d3a2a' };
    const strip = (p: Pt[], w: number, t: number, y: number) => { if (COL[t]) steps(p, 12, (a, b) => { const [ax, ay] = M(a), [bx, by] = M(b), x = (ax + bx) / 2, z = (ay + by) / 2; if (!out(x, z) || x > W || z > H || z < 0 || x < 0) return; const l = Math.hypot(bx - ax, by - ay) || 1, nx = (-(by - ay) / l) * (w / 2), nz = ((bx - ax) / l) * (w / 2), e = 0.6 / l, X = (bx - ax) * e, Z = (by - ay) * e; get(key(x, z)).tint(COL[t]).quad([ax + nx - X, y, ay + nz - Z], [bx + nx + X, y, by + nz + Z], [bx - nx + X, y, by - nz + Z], [ax - nx - X, y, ay - nz - Z]); }); };
    let n = 0; laySouth({ line: (p, w, t) => strip(p, w, t, -0.26 + (n += 0.0004)), disc: (x, y, r, t) => strip([[x - r * 0.8, y], [x + r * 0.8, y]], r * 1.6, t, -0.26 + (n += 0.0004)), poly: (p, t) => { if (p.length !== 4 || Math.abs(p[2][0]) > 5000) { for (const [x, y] of p) if (COL[t] && Math.abs(x) < 5000 && out(...M([x, y])) && x + OX < W && x + OX > 0 && y + OY > 0 && y + OY < H) get(key(...M([x, y]))); return; } const a: Pt = [(p[0][0] + p[3][0]) / 2, (p[0][1] + p[3][1]) / 2], b: Pt = [(p[1][0] + p[2][0]) / 2, (p[1][1] + p[2][1]) / 2]; strip([a, b], Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), t, -0.26 + (n += 0.0004)); } });
    const homes = new Map<string, [string, Pt[]][]>(); for (const h of SOUTH_BUILDINGS) { const [x, y] = M(mid(h[1])); if (!out(x, y)) { const k = key(h[1][0][0] < 0 ? x : EAST + 1, y); (homes.get(k) ?? homes.set(k, []).get(k)!).push(h); get(k); continue; } const k = key(x, y); get(k); (homes.get(k) ?? homes.set(k, []).get(k)!).push(h); }
    const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    const squares: Shape[] = []; let all: Distant | null = null;
    for (const [k, s] of flat) {
      const [i, j, b] = k.split(','), [u, v] = ORIGIN[b], x = u + +i * SHEET, y = v + +j * SHEET, which = squares.length, far = { set visible(on: boolean) { all?.show(which, on); } } as { visible: boolean }, blocks = new Shape(), houses = homes.get(k) ?? [];
      for (const [id, p] of houses) { const l = southLook(id, p); crate(blocks, p, tallOf(id, l) + (l.roof === 'flat' ? 0.3 : 1.4), new THREE.Color(l.wall).multiplyScalar(0.72).getStyle(), new THREE.Color(l.tiles).multiplyScalar(0.7).getStyle()); }
      if (!s.empty) bend(s, 8); squares.push(blocks.empty ? s : join(s, blocks));
      this.cells.push({ x, y, x0: b === 'w' ? x : Math.max(x, TOWN.x), far, near: null, state: 'far', houses, trash: [] });
    }
    all = this.dist = new Distant(squares, plain); this.group.add(still(all.mesh));
  }

  /** What the houses hide is left out, here too. */
  join(b: Behind) { this.behind = b; for (const c of this.cells) if (c.near) b.add(c.near); b.also(() => { this.dist?.hide(b.sky); }); }
  private behind: Behind | null = null; private dist: Distant | null = null;
  /** A square is being made. */ get working() { return this.busy; }
  /** The squares made in full, for whoever needs their shapes. */
  get close() { return this.cells.flatMap((c) => c.near ?? []); }
  /** Called for every picture: makes what comes near, one square after the other, and lets go of what is far. */
  update(x: number, z: number, now: number) {
    if (this.gym) { const [u, v] = into(x - OX, z - OY), close = Math.hypot(u - 10, v - 12) < 55; this.gym.room.visible = close; if (close) this.gym.tick(); }
    if (now < this.next) return; this.next = now + 250;
    let best: Cell | null = null, close = this.quick ? NEAR * 0.75 : NEAR;
    for (const c of this.cells) {
      const d = Math.hypot(Math.max(c.x0 - x, 0, x - c.x - SHEET), Math.max(c.y - z, 0, z - c.y - SHEET)); c.far.visible = c.state !== 'near' && d < FAR;
      if (c.state === 'near' && d > GONE) this.drop(c); else if (c.state === 'far' && d < close) { close = d; best = c; }
    }
    if (best && !this.busy) { const c = best; this.busy = true; c.state = 'coming'; this.make(c).then((g) => { c.near = g; c.state = 'near'; c.far.visible = false; this.group.add(g); this.behind?.add(g); }, (e) => { console.error('south', e); }).finally(() => { this.busy = false; this.next = 0; }); }
  }
  private drop(c: Cell) { if (c.near) this.behind?.drop(c.near); if (this.gym?.shell.parent === c.near) this.gym = null; c.near?.removeFromParent(); c.near?.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); for (const t of c.trash) t.dispose(); c.trash = []; c.near = null; c.state = 'far'; c.far.visible = true; }

  private sheet(x: number, y: number) {
    const S = this.quick ? 4 : 8;
    return new Promise<Sheet>((ok) => {
      const self = () => ok(laySheet(S, x, y));
      try { this.worker ??= new Worker(new URL('./lay.worker.ts', import.meta.url), { type: 'module' }); this.worker.onmessage = (e: MessageEvent<Sheet>) => ok(e.data); this.worker.onerror = () => { this.worker = null; self(); }; this.worker.postMessage({ S, x, y }); } catch { self(); }
    });
  }
  private material() {
    if (this.mats) return this.mats;
    const small = this.quick ? 0.5 : 1, map = drawn(WIDTH * small, Math.ceil(tall * small), (c) => { c.scale(small, small); paintNames(c); }), std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o); map.anisotropy = this.quick ? 4 : 12;
    const names = std({ map, alphaTest: 0.35, roughness: 0.55, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0, side: THREE.DoubleSide }), glow = std({ vertexColors: true, roughness: 0.4, emissive: '#ffe4b8', emissiveIntensity: 0 });
    this.lit.push({ material: names, day: 0.015, night: 0.075 }, { material: glow, day: 0.05, night: 14 });
    return (this.mats = { names, glow, hard: std({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), shine: std({ vertexColors: true, roughness: 0.34, metalness: 0.54, side: THREE.DoubleSide }), mirror: std({ vertexColors: true, roughness: 0.07, metalness: 0.65, side: THREE.DoubleSide, envMapIntensity: 1.5 }), leaf: std({ vertexColors: true, roughness: 1, flatShading: true }), clear: std({ vertexColors: true, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }),
      kerb: std({ vertexColors: true, roughness: 0.95 }), line: wearMarkings(std({ vertexColors: true, color: '#dcdad0', roughness: 0.8, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })) });
  }

  private async make(c: Cell) {
    const g = new THREE.Group(), m = this.material(), here = (x: number, y: number) => x >= c.x0 && x < c.x + SHEET && y >= c.y && y < c.y + SHEET, mine = (p: Pt) => here(...M(p));
    /* ---- the ground ---- */
    if (c.x >= EAST || c.x + SHEET <= TOWN.x || c.y >= END || c.y + SHEET <= TOWN.y) {
      const S = this.quick ? 4 : 8, n = SHEET + 2 * RIM, { id, kerbs } = await this.sheet(c.x, c.y), tiles = new THREE.DataTexture(id, n * S, n * S, THREE.RedFormat), none = riverMask(c.x - RIM, c.y - RIM, n, n); tiles.unpackAlignment = 1; tiles.needsUpdate = true;
      const mat = this.paint(tiles, [c.x - RIM, c.y - RIM, n, n], none); c.trash.push(tiles, none, mat);
      const wide = c.x + SHEET - c.x0, top = new THREE.Mesh(cutGround(new THREE.PlaneGeometry(wide, SHEET, wide / 4, SHEET / 4).rotateX(-Math.PI / 2).translate(c.x0 + wide / 2, 0, c.y + SHEET / 2)), mat); top.receiveShadow = true; g.add(top);
      const kerb = new Shape(), ring = (x: number, y: number) => RINGS.some(([a, b, r]) => Math.abs(Math.hypot(x - a - OX, y - b - OY) - r) < 1); let k = 0;
      const zebra = southStripes.map(([a, b, x, y]) => M([(a + x) / 2, (b + y) / 2])).filter(([x, y]) => x > c.x - 5 && x < c.x + SHEET + 5 && y > c.y - 5 && y < c.y + SHEET + 5);
      for (const l of kerbs) steps(simple(l, 0.14), 3, (a, b) => { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; k++; if (!here(x, y) || zebra.some(([u, v]) => Math.hypot(u - x, v - y) < 1.9)) return; const r = ring(x, y); kerb.tint(r ? ['#c9a13a', '#3b3a38'][k % 2] : STONE[k % 4]).beam(a[0], a[1], b[0], b[1], r ? 0.2 : 0.15, -0.02, r ? 0.16 : 0.09, 1); });
      if (!kerb.empty) g.add(bend(kerb, 3).mesh(m.kerb, false)); await breath();
    }
    {
      const paint = new Shape(), bar = ([ax, ay, bx, by]: number[], w: number) => { const [x0, z0] = M([ax, ay]), [x1, z1] = M([bx, by]); if (!here((x0 + x1) / 2, (z0 + z1) / 2)) return; const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (-(z1 - z0) / l) * w / 2, nz = ((x1 - x0) / l) * w / 2; if (ax >= 1206 && ay < 240) {
          const fade = .58+.23*Math.sin(ax*.51+ay*.38);
          paint.color = [fade,fade,fade*.96];
        } else paint.color = [1,1,1];
        paint.quad([x0 + nx, 0.014, z0 + nz], [x1 + nx, 0.014, z1 + nz], [x1 - nx, 0.014, z1 - nz], [x0 - nx, 0.014, z0 - nz]); };
      for (const s of southStripes) bar(s, 0.48); for (const s of southLines) bar(s, s[4]);
      if (!paint.empty) g.add(bend(paint, 2.5).mesh(m.line, false));
    }

    /* ---- what stands along the street ---- */
    const kit = new Kit(), at = (p: Pt, y = 0): V3 => [p[0] + OX, y, p[1] + OY];
    for (const [kind, p] of SOUTH_FENCES) {
      if (p === farmGate) {
        if (mine(mid(p))) {
          const panel = new Side(M(p[0]),M(p[1])), iron=kit.shine.tint('#2e3132');
          panel.box(iron,0,.03,panel.l,.52,-.035,.035);
          for(let i=0;i<=32;i++) {
            const t=i/32, x=t*panel.l, h=1.62+.42*Math.sin(t*Math.PI);
            iron.pipe(panel.p(x,.1),panel.p(x,h+.07),i%16?.019:.055,.018,5);
            if(i) iron.pipe(panel.p(x-panel.l/32,1.62+.42*Math.sin((i-1)*Math.PI/32)),panel.p(x,h),.037,.037,5);
          }
        }
        continue;
      }
      if (p === PEACH_FENCE) { if (mine(mid(p))) fanFence(kit,this.quick); continue; }
      const [d, one] = FENCES[kind]; steps(p, d, (a, b, i) => { if (mine([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) one(kit, at(a), at(b), i); }); }
    for (const [p, a, b] of BEDS) steps(part(p, a, b), 1.5, (q, r, i) => { if (!mine(q)) return; const [x, , z] = at(q), [u, , w] = at(r), v = (i * 7919) % 11; kit.leaf.tint(v < 2 ? '#5a2430' : v < 5 ? '#34521f' : '#3f6126'); if (v === 9) return; if (v === 3 || v === 8) { const h = 1 + v * 0.07; kit.leaf.tint('#2f4a22').lathe(x, 0, z, [[0.14, 0], [0.34, 0.2], [0.36, h * 0.4], [0.2, h * 0.8], [0, h]], 7); return; } const h = 0.52 + (v % 4) * 0.05; kit.leaf.beam(x, z, u, w, 0.72, 0, h, 1); });
    for (const [x, y, r] of RINGS) if (mine([x, y])) for (let i = 0; i < r * 5; i++) { const t = i * 2.399, q = Math.sqrt((i + 0.5) / (r * 5)) * (r - 1.4) + 0.7, h = i % 4 ? 0.5 + (i % 3) * 0.14 : 1.7 + (i % 5) * 0.4, X = x + OX + Math.cos(t) * q, Z = y + OY + Math.sin(t) * q; kit.leaf.tint(['#3a5a2a', '#46692c', '#6a2a34', '#2f4a22', '#7d8a34'][i % 5]); if (i % 4) kit.leaf.lathe(X, 0, Z, [[0.3, 0], [0.55, h * 0.4], [0.42, h * 0.85], [0, h]], 8); else kit.leaf.lathe(X, 0, Z, [[0.2, 0], [0.5, 0.3], [0.42, h * 0.5], [0, h]], 8); }
    for (const [x, y, turn, arms] of SOUTH_LAMPS) if (mine([x, y])) { const [X, , Z] = at([x, y]), h = arms > 2 ? 11.5 : 8.6; kit.shine.tint('#8d979d').pipe([X, 0, Z], [X, h, Z], 0.1, 0.055, 7); for (let i = 0; i < arms; i++) { const t = turn + (i * Math.PI * 2) / arms, dx = Math.cos(t), dz = Math.sin(t), r = arms > 2 ? 1.3 : 1.9; kit.shine.tint('#8d979d').pipe([X, h - 0.1, Z], [X + dx * r, h + 0.35, Z + dz * r], 0.04, 0.04, 5); kit.glow.tint('#e9e6dc').beam(X + dx * (r - 0.1), Z + dz * (r - 0.1), X + dx * (r + 0.65), Z + dz * (r + 0.65), 0.26, h + 0.28, h + 0.38, 1); } }
    for (const line of RAILS) steps(line, 6, (a, b) => { if (!mine(a)) return; const p = at(a), q = at(b), l = Math.hypot(q[0] - p[0], q[2] - p[2]), nx = -(q[2] - p[2]) / l, nz = (q[0] - p[0]) / l; if (p[0] < EAST && p[0] > TOWN.x && p[2] < END) return; const cross = Math.hypot(a[0] - 731, a[1] - 406) < 7 || [...RAIL_CROSSINGS, ...WEST_CROSSINGS].some(([x, y, r]) => Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y) < r); if (!cross) { kit.hard.tint('#7d766a').beam(p[0], p[2], q[0], q[2], 3.1, -0.3, 0.13, 2); kit.hard.tint('#5a4a3c'); for (let t = 0.05; t < 1; t += 0.62 / l) { const x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t; kit.hard.beam(x - nx * 1.2, z - nz * 1.2, x + nx * 1.2, z + nz * 1.2, 0.24, 0.13, 0.2, 1); } } kit.shine.tint('#8a6f5e'); for (const s of [-0.72, 0.72]) kit.shine.beam(p[0] + nx * s, p[2] + nz * s, q[0] + nx * s, q[2] + nz * s, 0.07, 0, cross ? 0.03 : 0.32, 1); });
    // The iron bridge of the railway: two girders and the plate between them
    if (mine(RAIL_BRIDGE[0])) { const p = at(RAIL_BRIDGE[0]), q = at(RAIL_BRIDGE[1]), l = Math.hypot(q[0] - p[0], q[2] - p[2]), nx = -(q[2] - p[2]) / l, nz = (q[0] - p[0]) / l; for (const s of [-1.9, 1.9]) kit.shine.tint('#6d5a4c').beam(p[0] + nx * s, p[2] + nz * s, q[0] + nx * s, q[2] + nz * s, 0.3, -1.1, 0.5, 6); kit.hard.tint('#5f564c').beam(p[0], p[2], q[0], q[2], 3.7, -0.7, -0.25, 6); }
    surfaceDetails(kit, mine, this.quick);
    for (const s of [kit.hard, kit.shine, kit.names]) bend(s, 4);
    await breath();
    const more = landmarks(kit, mine), wall_ = pitWall(mine); if (wall_) g.add(wall_); await breath();

    /* ---- the houses, with their names ---- */
    const b = new Builder(), parts = [b.walls, b.trim, b.roof, b.flat, b.metal, b.glass, b.shops.rooms, b.shops.panes, b.shops.frames, b.shops.decals]; let n = 0;
    for (const [id, outline] of c.houses) {
      if (more.has(id)) continue; const p = outline.map(M), look = southLook(id, outline), signs = SOUTH_SIGNS.filter((s) => s.on === id), all = sides(p);
      // Shops can be walked into from the street, so their floor is where the signs hang
      const front = signs[0] ? wall(p, signs[0].face) : null, floor = front ? Math.max(heightAt(front.p(0.5, 0, 0.4)[0], front.p(0.5, 0, 0.4)[2]), heightAt(front.p(front.l - 0.5, 0, 0.4)[0], front.p(front.l - 0.5, 0, 0.4)[2])) + 0.04 : floorOf(p);
      if (id === 'peach-front') {
        levelled([...kit.all,...parts],floor,()=>peachHouse(kit,b,this.quick));
        n++;
        continue;
      }
      levelled(parts, floor, () => {
        b.house(p, look);
        if(id==='vine-white' || id==='vine-cream') {
          const face=wall(p,look.front![0]), x=face.l*.56, h=6.05+(look.rise??2);
          // Solar water heater angled down the street-facing roof slope.
          const a=face.p(x,h+.49,-4.6), d=face.p(x+2.15,h+.49,-4.6);
          b.metal.tint('#ced2c9').pipe(a,d,.24,.24,10);
          b.metal.tint('#304659').quad(face.p(x,h-.44,-3.14),face.p(x+2.12,h-.44,-3.14),d,a);
          for(const u of [x,x+2.12]) b.metal.tint('#747776').pipe(face.p(u,h-.65,-4.6),face.p(u,h+.49,-4.6),.044,.044,4);
        }
      });
      levelled([kit.names, kit.shine], floor, () => { for (const s of signs) { const w = wall(p, s.face), half = Math.min(s.w / 2, w.l / 2 - 0.05), k = Math.max(half + 0.05, Math.min(w.l - half - 0.05, w.l * s.at)), o = (s.o ?? 0) + 0.2; w.rect(kit.names, k - half, s.z, k + half, s.z + s.h, o, picture(name(s))); w.box(kit.shine.tint('#5a5d61'), k - half - 0.04, s.z - 0.04, k + half + 0.04, s.z + s.h + 0.04, (s.o ?? 0) - (s.o ? 0.1 : 0), o - 0.01); } });
      for (const s of all) for (let k = 0, q = Math.max(1, Math.round(s.l / 5)); k < q; k++) { const a = s.p(k ? (s.l * k) / q : -0.05, 0, 0.03), e = s.p(k < q - 1 ? (s.l * (k + 1)) / q : s.l + 0.05, 0, 0.03), up = floor - heightAt(a[0], a[2]), to = floor - heightAt(e[0], e[2]); if (Math.max(up, to) < 0.06) continue; b.walls.tint('#a9a498').quad([a[0], -0.4, a[2]], [e[0], -0.4, e[2]], [e[0], Math.max(-0.4, to), e[2]], [a[0], Math.max(-0.4, up), a[2]], [0, 0, s.l / q / 3, 0.5]); }
      if (++n % 4 === 0) await breath();
    }
    if (n) {
      const pan = b.glass.geometry(); pan.setAttribute('on', new THREE.Float32BufferAttribute((b as unknown as { on: number[] }).on, 1));
      const list: [THREE.BufferGeometry | Shape, boolean][] = [[pan, false], [b.shops.rooms, false], [b.shops.decals, false], [b.shops.frames, false], [b.shops.panes, false], [b.walls, true], [b.trim, true], [b.roof, true], [b.flat, true], [b.metal, true]];
      list.forEach(([s, cast], i) => { const geo = s instanceof Shape ? s.geometry() : s; if (!geo.index?.count) return; const o = new THREE.Mesh(geo, HOUSES[i]); o.castShadow = cast; o.receiveShadow = i !== 4; if (i === 4) o.renderOrder = 2; g.add(o); });
      await breath();
    }
    for (const [k, s] of Object.entries({ hard: kit.hard, shine: kit.shine, mirror: kit.mirror, glow: kit.glow, names: kit.names, leaf: kit.leaf, clear: kit.clear })) if (!s.empty) { const o = s.mesh(m[k], k !== 'clear' && k !== 'names'); if (k === 'clear') o.renderOrder = 2; g.add(o); }
    if (more.has('premium')) { const gym = (await import('./gym.js')).makeGym(m); g.add(gym.shell, gym.room); this.gym = gym; }
    cells(g); slim(g); shedAll(g); await prepared(g); return still(g);
  }
}
