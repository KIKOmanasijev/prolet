/**
 * The shadows of what stands still are drawn once and kept; in the pictures after that only what moves is drawn on top of a copy.
 * Houses and trees are nine tenths of the work, and they look the same in every picture.
 */
import * as THREE from 'three';

/** Pictures the kept shadows may last: doors, barriers and simpler shapes of far things still get into them. */
export const LASTS = 30;
/** Metres the player may go before the square of the shadows follows. */
export const FOLLOW = 1.5;
/** Where the middle of the shadows goes: it stays until the player is far enough from it. */
export const middle = (was: number, wasZ: number, x: number, z: number): [number, number] => (Math.hypot(x - was, z - wasZ) < FOLLOW ? [was, wasZ] : [x, z]);

export class Still {
  private kept: THREE.WebGLRenderTarget | null = null; private at = new THREE.Vector3(1e9, 0, 0); private age = 0; private off = false;
  /** roots: children of the scene where nothing moves that anybody would miss in its shadow. */
  constructor(private renderer: THREE.WebGLRenderer, private sun: THREE.DirectionalLight, private roots: THREE.Object3D[]) { this.hook(); }
  private hook() {
    const { renderer, sun } = this, all = renderer.shadowMap, plain = all.render; type Args = [THREE.Light[], THREE.Scene, THREE.Camera];
    all.render = (...a: Args) => {
      const [lights, scene] = a, map = sun.shadow.map as THREE.WebGLRenderTarget | null; if (!all.enabled || !all.needsUpdate || this.off) { plain.apply(all, a); return; }
      if (lights.length !== 1 || lights[0] !== sun || !map?.depthTexture || !this.roots.some((o) => o.visible && o.parent === scene)) { plain.apply(all, a); this.again(); return; }
      if (sun.target.position.distanceToSquared(this.at) > 1e-6 || ++this.age >= LASTS) {
        this.only(scene, true, () => plain.apply(all, a)); this.copy(map, this.keep(map)); if (this.off) { all.needsUpdate = true; plain.apply(all, a); return; }
        this.at.copy(sun.target.position); this.age = 0; all.needsUpdate = true;
      }
      // Where three.js would wipe the map it gets the kept one instead
      const wipe = renderer.clear; renderer.clear = () => this.copy(this.kept!, map);
      try { this.only(scene, false, () => plain.apply(all, a)); } finally { renderer.clear = wipe; }
    };
  }
  /** Something more that stands still. */
  add(root: THREE.Object3D) { this.roots.push(root); this.again(); }
  /** Draw them all anew next time. */
  again() { this.at.set(1e9, 0, 0); }
  /** The graphics card forgot everything, and three.js has made its shadows anew. */
  lost() { this.kept?.dispose(); this.kept = null; this.off = false; this.again(); this.hook(); }
  /** Runs f with only the still things in the scene, or only the others. */
  private only(scene: THREE.Scene, still: boolean, f: () => void) {
    const hid: THREE.Object3D[] = []; for (const o of scene.children) if (o.visible && this.roots.includes(o) !== still) { o.visible = false; hid.push(o); }
    try { f(); } finally { for (const o of hid) o.visible = true; }
  }
  private keep(map: THREE.WebGLRenderTarget) {
    if (this.kept?.width === map.width && this.kept.height === map.height) return this.kept;
    this.kept?.dispose(); const k = this.kept = new THREE.WebGLRenderTarget(map.width, map.height); k.depthTexture = new THREE.DepthTexture(map.width, map.height, map.depthTexture!.type); k.depthTexture.format = THREE.DepthFormat;
    this.renderer.initRenderTarget(k); return k;
  }
  private copy(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) {
    const r = this.renderer, gl = r.getContext() as WebGL2RenderingContext, was = r.getRenderTarget(), frame = (t: THREE.WebGLRenderTarget) => (r.properties.get(t) as { __webglFramebuffer?: WebGLFramebuffer }).__webglFramebuffer;
    r.setRenderTarget(to); const a = frame(from); if (!a || !frame(to)) { this.off = true; r.setRenderTarget(was); return; }
    r.state.setScissorTest(false); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, a); gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); r.setRenderTarget(was);
  }
}
