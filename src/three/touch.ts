/** Where things touch the ground hardly any light gets in: a soft dark spot under every car, person, tree and bench, and along the walls. All of them are drawn at once. */
import * as THREE from 'three';
import { isMoped, MOPED } from '../../shared/moped.js';
import { lookOf } from '../../shared/cars.js';
import { rise } from '../../shared/heights.js';
import { BEYOND } from '../../shared/paunov.js';
import { SOUTH_BUILDINGS } from '../../shared/south.js';
import { BUILDINGS, OX, OY, type Prop, type Pt, type World } from '../../shared/world.js';
import type { Scene } from '../render.js';
import { LAND, LANDED } from './land.js';
import { SPECS } from './models.js';
import { Chairs } from '../../shared/chairs.js';
import { FRONT } from '../../shared/walk.js';
import { stature } from './nature.js';

/** x, z, angle, half width, half length, softness across and along, darkness, height above the ground */
type Spot = [number, number, number, number, number, number, number, number, number];
/** What stands around: half width, half length, softness, darkness. */
const UNDER: Partial<Record<Prop['kind'], [number, number, number, number]>> = { bush: [0.55, 0.5, 0.5, 0.6], bench: [0.95, 0.42, 0.34, 0.6], bin: [0.36, 0.36, 0.2, 0.55], lamp: [0.26, 0.26, 0.2, 0.5], kiosk: [1.4, 1.1, 0.5, 0.6], stall: [1.3, 0.9, 0.5, 0.55], postbox: [0.36, 0.32, 0.2, 0.5], plant: [0.42, 0.42, 0.25, 0.5] };
const REACH = 42;

export class Touch {
  readonly mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute;
  private cells = new Map<string, Spot[]>(); private still = 0; private n = 0; private at = [1e9, 1e9];
  private stools: {x:number; z:number; id?:number}[]=[];
  constructor(world: World, private max: number) {
    const add = (s: Spot) => { const k = `${Math.floor(s[0] / 20)},${Math.floor(s[1] / 20)}`; (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(s); };
    const chairs = new Chairs(world);
    for (const table of world.tables) if (table.look==='round' && !table.cafe) {
      const x=table.x+table.w/2,z=table.y+table.h/2;
      add([x,z,0,.69,.69,.66,.66,.35,.01]);
      for(let k=0;k<3;k++) {
        const a=k*2*Math.PI/3-.4;
        add([x+.34*Math.cos(a),z+.34*Math.sin(a),0,.145,.145,.134,.134,.76,.01]);
      }
      table.seats.forEach((seat,i)=>this.stools.push({x:seat.x,z:seat.y,id:chairs.idOf(table.id,i)}));
    }
    for (const [a,b,planter] of FRONT.panels) {
      add([OX + (a+b)/2, OY + FRONT.z - (planter ? .28 : 0), 0, (b-a)/2+.16, planter ? .62 : .21, .32, planter ? .5 : .2, planter ? .72 : .42, 0]);
    }
    for (const t of world.tables) if (t.bench) {
      const angle = t.seats[0].a!;
      for (const side of [-.92,.92]) add([t.x+side*Math.cos(angle), t.y-side*Math.sin(angle), angle, .43,.53,.31,.33,.69,0]);
    }
    for (const p of world.props) {
      if (p.kind === 'tree' || p.kind === 'pine') { const s = stature(p)[0]; add([p.x, p.y - 0.45, 0, 0.95 * s, 0.95 * s, 0.75 * s, 0.75 * s, 0.7, 0]); continue; }
      const u = UNDER[p.kind]; if (u) add([p.x, p.y - (p.kind === 'bush' ? 0.45 : 0.3), 0, u[0], u[1], u[2], u[2], u[3], rise(p.x, p.y)]);
    }
    const wall = (p: Pt[]) => p.forEach(([ax, ay], i) => {
      const [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.ceil(l / 5)), a = Math.atan2(bx - ax, by - ay); if (l < 0.3) return;
      for (let k = 0; k < m; k++) { const t = (k + 0.5) / m; add([OX + ax + (bx - ax) * t, OY + ay + (by - ay) * t, a, 0.85, l / m / 2, 0.8, 0.001, 0.62, 0]); }
    });
    for (const [, , p] of BUILDINGS) wall(p); for (const [, p] of [...BEYOND, ...SOUTH_BUILDINGS]) wall(p);
    const q = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.g.index = q.index; this.g.setAttribute('position', q.attributes.position);
    const make = (n: string, k: number) => { const t = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); t.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, t); return t; };
    this.a = make('spot', 4); this.b = make('size', 4); this.c = make('dark', 1); this.g.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { land: LAND, much: { value: 1 } },
      vertexShader: `${LANDED}attribute vec4 spot, size; attribute float dark; varying vec2 vP; varying vec3 vD; varying vec2 vS; void main(){ vP = position.xz * size.xy; vS = size.zw; vD = vec3(size.xy - size.zw, dark); float s = sin(spot.w), c = cos(spot.w); vec2 p = spot.xy + vec2(vP.x * c + vP.y * s, vP.y * c - vP.x * s); gl_Position = projectionMatrix * viewMatrix * vec4(p.x, landHeight(p) + spot.z + .022, p.y, 1.); }`,
      fragmentShader: 'uniform float much; varying vec2 vP, vS; varying vec3 vD; void main(){ float d = 1. - min(1., length(max(abs(vP) - vD.xy, 0.) / vS)); gl_FragColor = vec4(.012, .013, .02, vD.z * much * d * d * (1.6 - .6 * d)); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -5;
  }
  private put(s: Spot) { if (this.n >= this.max) return; const i = this.n++; this.a.setXYZW(i, s[0], s[1], s[8], s[2]); this.b.setXYZW(i, s[3], s[4], s[5], s[6]); this.c.setX(i, s[7]); }
  update(s: Scene, x: number, z: number) {
    // What never moves is chosen again after a few steps
    if (Math.hypot(x - this.at[0], z - this.at[1]) > 4) {
      this.at = [x, z]; this.n = 0; const list: [number, Spot][] = [];
      for (let i = Math.floor((x - REACH) / 20); i <= (x + REACH) / 20; i++) for (let j = Math.floor((z - REACH) / 20); j <= (z + REACH) / 20; j++) for (const q of this.cells.get(`${i},${j}`) ?? []) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < REACH) list.push([d, q]); }
      list.sort((a, b) => a[0] - b[0]); for (const [, q] of list.slice(0, Math.round(this.max * 0.7))) this.put(q); this.still = this.n; for (const t of [this.a, this.b, this.c]) { t.clearUpdateRanges(); t.needsUpdate = true; }
    } else for (const t of [this.a, this.b, this.c]) { t.clearUpdateRanges(); t.addUpdateRange(this.still * t.itemSize, (this.max - this.still) * t.itemSize); t.needsUpdate = true; }
    this.n = this.still;
    for (const c of s.cars ?? []) { if (Math.hypot(c.x - x, c.y - z) > REACH * 1.4) continue; if (isMoped(c.color)) { this.put([c.x, c.y, -c.a, 0.3, MOPED.long / 2, 0.26, 0.3, 0.72, 0]); continue; } const l = lookOf(c.color), m = l && SPECS[l.model]; this.put([c.x, c.y, -c.a, (m?.wid ?? 1.8) / 2 + 0.16, (m?.len ?? 4.3) / 2 + 0.12, 0.42, 0.5, 0.88, 0]); }
    for (const a of s.actors) { if (a.seat || a.ride || Math.hypot(a.x - x, a.y - z) > 26) continue; const up = Math.max(0, a.air ?? 0); this.put([a.x, a.y, a.angle ?? 0, 0.3, 0.27, 0.27, 0.24, 0.62 * Math.max(0, 1 - up * 1.6), rise(a.x, a.y)]); }
    if (s.dog) this.put([s.dog.x, s.dog.y, s.dog.heading, 0.2, 0.42, 0.18, 0.3, 0.55, rise(s.dog.x, s.dog.y)]);
    for (const stool of this.stools) {
      const moved=stool.id===undefined ? undefined : s.chairs?.find(c=>c.id===stool.id);
      const X=moved?.x??stool.x,Z=moved?.y??stool.z,a=moved?.a??0;
      if (moved?.up || Math.hypot(X-x,Z-z)>12) continue;
      this.put([X,Z,a,.37,.37,.31,.31,.36,.01]);
      if (this.max > 200) for (const dx of [-.17,.17]) for (const dz of [-.17,.17]) {
        this.put([X+dx*Math.cos(a)+dz*Math.sin(a),Z+dz*Math.cos(a)-dx*Math.sin(a),0,.092,.092,.088,.088,.69,.01]);
      }
    }
    this.g.instanceCount = this.n;
  }
}
