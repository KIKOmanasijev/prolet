/** Collects quads and boxes into one mesh per material. */
import * as THREE from 'three';
import { prepared } from './assets.js';
export type V3 = [number, number, number];

export class Shape {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; index: number[] = [];
  color: V3 = [1, 1, 1];
  tint(c: string | number) { const q = new THREE.Color(c); this.color = [q.r, q.g, q.b]; return this; }

  /** Corners against the clock, seen from the front; uv from the lower left corner. */
  quad(a: V3, b: V3, c: V3, d: V3, u: [number, number, number, number] = [0, 0, 1, 1]) {
    const n = normal(a, b, c, d), i = this.pos.length / 3;
    this.pos.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k++) { this.nor.push(...n); this.col.push(...this.color); }
    this.uv.push(u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]);
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** A quad with the texture laid on at m metres per repeat. */
  sheet(a: V3, b: V3, c: V3, d: V3, m = 2) {
    const l = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const s = (a[0] + a[2]) * 0.37 / m, t = a[1] / m;
    this.quad(a, b, c, d, [s, t, s + l(a, b) / m, t + l(a, d) / m]);
  }
  tri(a: V3, b: V3, c: V3, m = 2) {
    const n = normal(a, b, c, c), i = this.pos.length / 3, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
    const s = (c[0] - a[0]) * e[0] + (c[1] - a[1]) * e[1] + (c[2] - a[2]) * e[2], h = Math.sqrt(Math.max(0, (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 + (c[2] - a[2]) ** 2 - s * s));
    this.pos.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { this.nor.push(...n); this.col.push(...this.color); }
    this.uv.push(0, 0, l / m, 0, s / m, h / m); this.index.push(i, i + 1, i + 2);
  }
  /** Axis aligned, from corner to corner. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m = 1, faces = 'udnsew') {
    if (faces.includes('s')) this.sheet([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], m);
    if (faces.includes('n')) this.sheet([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], m);
    if (faces.includes('e')) this.sheet([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], m);
    if (faces.includes('w')) this.sheet([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], m);
    if (faces.includes('u')) this.sheet([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], m);
    if (faces.includes('d')) this.sheet([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], m);
  }
  /** A box between two spots on the plan, w thick, from y0 to y1. */
  beam(ax: number, az: number, bx: number, bz: number, w: number, y0: number, y1: number, m = 1) {
    const l = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / l) * w / 2, nz = ((bx - ax) / l) * w / 2;
    const p = (x: number, z: number, s: number, y: number): V3 => [x + nx * s, y, z + nz * s];
    this.sheet(p(ax, az, 1, y0), p(bx, bz, 1, y0), p(bx, bz, 1, y1), p(ax, az, 1, y1), m);
    this.sheet(p(bx, bz, -1, y0), p(ax, az, -1, y0), p(ax, az, -1, y1), p(bx, bz, -1, y1), m);
    this.sheet(p(ax, az, 1, y1), p(bx, bz, 1, y1), p(bx, bz, -1, y1), p(ax, az, -1, y1), m);
    this.sheet(p(ax, az, -1, y0), p(bx, bz, -1, y0), p(bx, bz, 1, y0), p(ax, az, 1, y0), m);
    this.sheet(p(bx, bz, 1, y0), p(bx, bz, -1, y0), p(bx, bz, -1, y1), p(bx, bz, 1, y1), m);
    this.sheet(p(ax, az, -1, y0), p(ax, az, 1, y0), p(ax, az, 1, y1), p(ax, az, -1, y1), m);
  }
  /** Round and smooth, along any line; r1 may differ from r0. */
  pipe(a: V3, b: V3, r0: number, r1 = r0, n = 8, caps = false) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(); d.normalize();
    const u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u), i = this.pos.length / 3;
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI * 2, x = u.x * Math.cos(t) + v.x * Math.sin(t), y = u.y * Math.cos(t) + v.y * Math.sin(t), z = u.z * Math.cos(t) + v.z * Math.sin(t);
      this.pos.push(a[0] + x * r0, a[1] + y * r0, a[2] + z * r0, b[0] + x * r1, b[1] + y * r1, b[2] + z * r1);
      this.nor.push(x, y, z, x, y, z); this.col.push(...this.color, ...this.color); this.uv.push(k / n, 0, k / n, len);
      if (k < n) this.index.push(i + k * 2, i + k * 2 + 2, i + k * 2 + 3, i + k * 2, i + k * 2 + 3, i + k * 2 + 1);
    }
    if (caps) for (const [p, r, s] of [[b, r1, 1], [a, r0, -1]] as const) {
      const j = this.pos.length / 3;
      this.pos.push(...p); this.nor.push(d.x * s, d.y * s, d.z * s); this.uv.push(0.5, 0.5); this.col.push(...this.color);
      for (let k = 0; k <= n; k++) { const t = (k / n) * Math.PI * 2 * s; this.pos.push(p[0] + (u.x * Math.cos(t) + v.x * Math.sin(t)) * r, p[1] + (u.y * Math.cos(t) + v.y * Math.sin(t)) * r, p[2] + (u.z * Math.cos(t) + v.z * Math.sin(t)) * r); this.nor.push(d.x * s, d.y * s, d.z * s); this.uv.push(0.5 + Math.cos(t) / 2, 0.5 + Math.sin(t) / 2); this.col.push(...this.color); if (k) this.index.push(j, j + k, j + k + 1); }
    }
  }
  /** Turned on a lathe: [radius, height] from bottom to top. */
  lathe(x: number, y: number, z: number, prof: [number, number][], n = 16) {
    for (let k = 1; k < prof.length; k++) if (prof[k][0] !== prof[k - 1][0] || prof[k][1] !== prof[k - 1][1]) {
      const [r0, h0] = prof[k - 1], [r1, h1] = prof[k], i = this.pos.length / 3, l = Math.hypot(h1 - h0, r0 - r1), ny = (r0 - r1) / l, nr = (h1 - h0) / l;
      for (let q = 0; q <= n; q++) {
        const t = (q / n) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
        this.pos.push(x + s * r0, y + h0, z + c * r0, x + s * r1, y + h1, z + c * r1); this.nor.push(s * nr, ny, c * nr, s * nr, ny, c * nr); this.uv.push(q / n, h0, q / n, h1); this.col.push(...this.color, ...this.color);
        if (q < n) this.index.push(i + q * 2, i + q * 2 + 2, i + q * 2 + 3, i + q * 2, i + q * 2 + 3, i + q * 2 + 1);
      }
    }
  }
  /** A round tray with a rim. */
  lathe2(r: number) { this.lathe(0, 0, 0, [[0, 0], [r, 0], [r + 0.012, 0.018]], 28); return this; }
  get empty() { return !this.index.length; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.index);
    return g;
  }
  mesh(m: THREE.Material, cast = true, receive = true) { const o = new THREE.Mesh(this.geometry(), m); o.castShadow = cast; o.receiveShadow = receive; return o; }
}
function normal(a: V3, b: V3, c: V3, d: V3): V3 {
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
  let n: V3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  if (!n[0] && !n[1] && !n[2]) { const wx = b[0] - a[0], wy = b[1] - a[1], wz = b[2] - a[2]; n = [wy * uz - wz * uy, wz * ux - wx * uz, wx * uy - wy * ux]; }
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

/** The same model at many spots; appears when the model is here. */
export function many(root: THREE.Object3D, at: { x: number; y?: number; z: number; turn?: number; size?: number }[], cast = true) {
  const g = new THREE.Group(), fill = () => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), all = new THREE.Group();
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !at.length) return;
      const copy = new THREE.InstancedMesh(mesh.geometry, mesh.material, at.length);
      at.forEach((p, i) => { m.compose(P.set(p.x, p.y ?? 0, p.z), q.setFromAxisAngle(up, p.turn ?? 0), S.setScalar(p.size ?? 1)); copy.setMatrixAt(i, m.multiply(mesh.matrixWorld)); });
      copy.castShadow = cast; copy.receiveShadow = true; copy.computeBoundingSphere();
      all.add(copy);
    });
    return all;
  }, later = root.userData.later as Promise<void> | undefined;
  if (later) void later.then(async () => { const all = fill(); await prepared(all); g.add(all); }).catch(() => {}); else g.add(fill());
  return g;
}
