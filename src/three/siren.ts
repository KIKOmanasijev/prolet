/** Red and blue light from the bar on the patrol car's roof: the lamps themselves, a glare around them, and the shine on the road. */
import * as THREE from 'three';
import type { Scene } from '../render.js';
import { flash } from '../siren.js';
import { drawn } from './assets.js';

export class SirenLight {
  readonly root = new THREE.Group();
  private sides: Record<'red' | 'blue', THREE.Group>;
  constructor() {
    const glow = drawn(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
    const side = (color: string, x: number) => {
      const g = new THREE.Group(), add = { map: glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide };
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.085, 0.285), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35), fog: false })); lamp.position.set(x, 1.571, 0.26);
      // Three sheets across each other look like a ball of light from everywhere
      const ball = new THREE.MeshBasicMaterial({ ...add, opacity: 0.85 }); for (const [a, b] of [[0, 0], [0, Math.PI / 2], [-Math.PI / 2, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), ball); m.position.set(x, 1.62, 0.26); m.rotation.set(a, b, 0); g.add(m); }
      const road = new THREE.Mesh(new THREE.PlaneGeometry(11, 11, 6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...add, opacity: 0.42, polygonOffset: true, polygonOffsetFactor: -4 })); road.position.set(x * 3, 0.04, 0.26);
      g.add(lamp, road); g.traverse((o) => { o.frustumCulled = false; }); g.visible = false; this.root.add(g); return g;
    };
    this.sides = { red: side('#ff2018', -0.37), blue: side('#2a50ff', 0.37) }; this.root.visible = false;
  }
  update(cars: NonNullable<Scene['cars']>, time: number) {
    const c = cars.find((q) => q.siren); this.root.visible = !!c; if (!c) return;
    this.root.position.set(c.x, 0, c.y); this.root.rotation.y = -c.a; const on = flash(time); this.sides.red.visible = on === 'red'; this.sides.blue.visible = on === 'blue';
  }
}
