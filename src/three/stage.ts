/** The corner with the microphone in Пролет: a rug with a ring of light, the stand, two speakers and a lamp under the ceiling, and the screen that tells everybody what is on. One canvas for the screen, painted only when something changes. */
import * as THREE from 'three';
import { MIC } from '../../shared/quiz.js';
import { OX, OY } from '../../shared/size.js';
import type { Board } from '../quiz.js';
import { FLOWERS } from '../bursts.js';
import { drawn } from './assets.js';
import { Shape } from './shape.js';

const CEIL = 2.9, W = 1024, H = 512, FONT = "'Rubik Variable', Arial, sans-serif", MOST = 24;
/** The big one hangs behind whoever sings and looks down the room; the small one is on the wall beside. Metres in the café. */
const HANGS = { x: 18.42, z0: -0.25, z1: 1.95, y0: 1.72, y1: 2.82 }, WALL = { x0: 16.25, x1: 18.05, z: 1.975, y0: 1.3, y1: 2.2 };
/** On the floor in front of the stage, only at a party. */
const DISCS = [[7.2, 0.7], [10.2, 0.7], [13.2, 0.7]], HUES = [0.93, 0.55, 0.12, 0.76];
let discs: THREE.MeshBasicMaterial[] = [], floor: THREE.Group | undefined;
let all: THREE.Group | undefined, ring: THREE.MeshBasicMaterial | undefined, lamp: THREE.MeshBasicMaterial | undefined, beam: THREE.MeshBasicMaterial | undefined, pool: THREE.MeshBasicMaterial | undefined, tex: THREE.CanvasTexture | undefined, bars: THREE.Mesh[] = [], flowers: THREE.InstancedMesh | undefined, shown: Board | null = null;

/** Words that fit: smaller until they do, in at most so many lines. */
function fit(c: CanvasRenderingContext2D, text: string, wide: number, lines: number, from: number, least: number): [string[], number] {
  for (let size = from; ; size -= 4) {
    c.font = `700 ${size}px ${FONT}`; const out: string[] = []; let line = ''; for (const w of text.split(' ')) { const next = line ? `${line} ${w}` : w; if (line && c.measureText(next).width > wide) { out.push(line); line = w; } else line = next; } out.push(line);
    if (size <= least || (out.length <= lines && out.every((l) => c.measureText(l).width <= wide))) return [out.slice(0, lines), size];
  }
}
function paint(c: CanvasRenderingContext2D, b: Board) {
  const g = c.createLinearGradient(0, 0, W, H); for (const [k, v] of (b.live ? [[0, '#5a1230'], [1, '#c2364e']] : b.quiz ? [[0, '#1b2460'], [1, '#4a3aa8']] : [[0, '#2a1f52'], [1, '#6a2a5e']]) as [number, string][]) g.addColorStop(k, v); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(W / 2, H * 1.5); c.lineTo(i * 150 - 200, -20); c.lineTo(i * 150 - 130, -20); c.fill(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe07a'; c.font = `700 40px ${FONT}`; c.fillText(b.top, W / 2, 46, W - 60); if (b.live) { const w = c.measureText(b.top).width; c.fillStyle = '#ff5a5a'; c.beginPath(); c.arc(W / 2 - w / 2 - 34, 45, 13, 0, 7); c.fill(); }
  const q = b.answers, [lines, size] = fit(c, b.big, W - 70, q ? 3 : 2, q ? 56 : 92, 34), mid = q ? 158 : b.lines.length ? 190 : 260; c.fillStyle = '#fff'; lines.forEach((l, i) => { c.font = `700 ${size}px ${FONT}`; c.fillText(l, W / 2, mid + (i - (lines.length - 1) / 2) * size * 1.14, W - 40); });
  if (q) q.forEach((a, i) => { const x = 26 + (i % 2) * 492, y = 262 + Math.floor(i / 2) * 104, w = 480, h = 92; c.globalAlpha = a.right === false ? 0.35 : 1; c.fillStyle = a.right ? '#2f8f4a' : 'rgba(10, 8, 30, .55)'; c.beginPath(); c.roundRect(x, y, w, h, 16); c.fill(); c.strokeStyle = a.right ? '#a5f0a0' : 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#ffe07a'; c.font = `700 40px ${FONT}`; c.fillText(String(i + 1), x + 36, y + h / 2 + 2); c.fillStyle = '#fff'; const [l, s] = fit(c, a.a, w - 90, 2, 38, 22); l.forEach((t, k) => { c.font = `600 ${s}px ${FONT}`; c.fillText(t, x + 36 + (w - 36) / 2, y + h / 2 + 2 + (k - (l.length - 1) / 2) * s * 1.05, w - 84); }); c.globalAlpha = 1; });
  else { const step = Math.min(66, 200 / Math.max(1, b.lines.length)); b.lines.forEach((l, i) => { c.fillStyle = l.includes('★') ? '#ffd45c' : '#e6e2ff'; c.font = `600 ${Math.min(46, step * 0.8)}px ${FONT}`; c.fillText(l, W / 2, 330 + i * step, W - 60); }); }
  if (q && b.lines.length) { c.fillStyle = '#ffe07a'; c.font = `600 27px ${FONT}`; c.fillText(b.lines.map((l) => l.replace(/\s+/g, ' ')).join('   ·   '), W / 2, 484, W - 40); }
}

/** Builds the corner into this group, which is in the picture already. */
export function stand(into: THREE.Group) {
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), s = new Shape(), scr = new Shape(), r = new Shape(), l = new Shape(), b = new Shape(), p = new Shape(), mx = MIC.x - OX, mz = MIC.y - OY; all = new THREE.Group(); all.position.set(OX, 0, OY);
  s.tint('#7a2436').lathe(mx, 0.004, mz, [[0.98, 0], [0.97, 0.012], [0, 0.014]], 36); s.tint('#a63a4c').lathe(mx, 0.016, mz, [[0.62, 0], [0.61, 0.003], [0, 0.003]], 36);
  { // the stand, just in front of whoever sings, who looks west down the room
    const x = mx - 0.42; s.tint('#1c1d20').lathe(x, 0.02, mz, [[0.15, 0], [0.15, 0.02], [0.03, 0.035], [0.012, 0.05]], 18); s.pipe([x, 0.05, mz], [x, 1.36, mz], 0.011, 0.011, 8, true); s.pipe([x, 1.36, mz], [x + 0.13, 1.42, mz], 0.009, 0.009, 8, true); s.tint('#2c2e33').pipe([x + 0.09, 1.405, mz], [x + 0.2, 1.45, mz], 0.016, 0.022, 10, true); s.tint('#c3c8ce').lathe(x + 0.215, 1.425, mz, [[0, -0.005], [0.028, 0.008], [0.034, 0.03], [0.026, 0.052], [0, 0.06]], 12);
  }
  for (const z of [HANGS.z0 - 0.24, HANGS.z1 - 2.36]) { s.tint('#17181b').box(HANGS.x - 0.16, 2.28, z - 0.17, HANGS.x + 0.14, 2.82, z + 0.13); s.tint('#33363c').lathe(HANGS.x - 0.16, 2.45, z - 0.02, [[0, 0]], 3); break; }
  s.tint('#17181b').box(HANGS.x - 0.02, HANGS.y0 - 0.04, HANGS.z0 - 0.04, HANGS.x + 0.05, HANGS.y1 + 0.04, HANGS.z1 + 0.02); for (const z of [HANGS.z0 + 0.4, HANGS.z1 - 0.4]) s.tint('#8d9298').pipe([HANGS.x + 0.02, HANGS.y1, z], [HANGS.x + 0.02, CEIL, z], 0.012);
  s.tint('#17181b').box(WALL.x0 - 0.04, WALL.y0 - 0.04, WALL.z, WALL.x1 + 0.04, WALL.y1 + 0.04, WALL.z + 0.03); for (const z of [-0.5, 2]) { const a = z < 0 ? z : 1.8; s.tint('#17181b').box(15.98, z < 0 ? 2.3 : 2.36, a - 0.14, 16.24, 2.84, a + 0.14); s.tint('#3b3f46').box(15.965, z < 0 ? 2.36 : 2.42, a - 0.1, 15.98, 2.58, a + 0.1); }
  scr.quad([HANGS.x - 0.025, HANGS.y0, HANGS.z0], [HANGS.x - 0.025, HANGS.y0, HANGS.z1], [HANGS.x - 0.025, HANGS.y1, HANGS.z1], [HANGS.x - 0.025, HANGS.y1, HANGS.z0]); scr.quad([WALL.x1, WALL.y0, WALL.z - 0.004], [WALL.x0, WALL.y0, WALL.z - 0.004], [WALL.x0, WALL.y1, WALL.z - 0.004], [WALL.x1, WALL.y1, WALL.z - 0.004]);
  tex = drawn(W, H, (c) => { if (shown) paint(c, shown); }, true, false, true); const face = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: '#e8e8e8' }); all.add(s.mesh(matte, false), scr.mesh(face, false, false));
  { const n = 44, o = 1.0, i = 0.955; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, e = ((k + 1) / n) * Math.PI * 2, q = (d: number, t: number): [number, number, number] => [mx + Math.cos(t) * d, 0.02, mz + Math.sin(t) * d]; r.quad(q(o, e), q(o, a), q(i, a), q(i, e)); } } ring = new THREE.MeshBasicMaterial({ color: '#ffcf7a', side: THREE.DoubleSide }); all.add(r.mesh(ring, false, false));
  { const x = 16.2, y = 2.74, z = 0.35, tx = mx - 0.05, tz = mz; s.tint('#1c1d20'); const can = new Shape(); can.tint('#1c1d20').pipe([x - 0.07, y + 0.05, z - 0.06], [x + 0.06, y - 0.12, z + 0.06], 0.07, 0.09, 14, false); can.pipe([x, CEIL, z], [x, y, z], 0.012); all.add(can.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }), false)); l.lathe(x + 0.055, y - 0.125, z + 0.055, [[0, 0], [0.075, 0.002], [0, 0.004]], 12); lamp = new THREE.MeshBasicMaterial({ color: '#fff0c8' }); all.add(l.mesh(lamp, false, false)); b.pipe([x + 0.06, y - 0.12, z + 0.06], [tx, 0.03, tz], 0.08, 0.85, 24); }
  beam = new THREE.MeshBasicMaterial({ color: '#ffdf9a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); const cone = b.mesh(beam, false, false); cone.renderOrder = 3; all.add(cone);
  p.quad([mx - 1.05, 0.034, mz + 1.05], [mx + 1.05, 0.034, mz + 1.05], [mx + 1.05, 0.034, mz - 1.05], [mx - 1.05, 0.034, mz - 1.05]); pool = new THREE.MeshBasicMaterial({ map: drawn(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#a89a78'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), color: '#ffcf8a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); all.add(p.mesh(pool, false, false));
  floor = new THREE.Group(); floor.visible = false; discs = DISCS.map(([x, z]) => { const d = new Shape(), o = pool!.clone(), r = 1.35; d.quad([x - r, 0.03, z + r * 0.72], [x + r, 0.03, z + r * 0.72], [x + r, 0.03, z - r * 0.72], [x - r, 0.03, z - r * 0.72]); floor!.add(d.mesh(o, false, false)); return o; }); all.add(floor);
  // How much time is left, along the lower edge of both screens
  const time = new THREE.MeshBasicMaterial({ color: '#ffe07a', toneMapped: false }); bars = [[HANGS.x - 0.032, HANGS.y0 + 0.012, (HANGS.z0 + HANGS.z1) / 2, HANGS.z1 - HANGS.z0, true], [(WALL.x0 + WALL.x1) / 2, WALL.y0 + 0.012, WALL.z - 0.01, WALL.x1 - WALL.x0, false]].map(([x, y, z, w, side]) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w as number, 0.03), time); o.position.set(x as number, y as number, z as number); o.rotation.y = side ? -Math.PI / 2 : Math.PI; o.visible = false; all!.add(o); return o; });
  { const f = new Shape(); f.tint('#3f8f4e').pipe([0, 0.012, 0], [0, 0.012, 0.2], 0.006); f.tint('#ffffff'); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.lathe(Math.cos(a) * 0.03, 0.004, Math.sin(a) * 0.03 - 0.02, [[0.026, 0], [0.026, 0.014], [0, 0.026]], 7); } flowers = new THREE.InstancedMesh(f.geometry(), matte, MOST); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1); for (let k = 0; k < MOST; k++) { const a = k * 2.4, d = 0.42 + ((k * 0.618) % 1) * 0.5; m.compose(new THREE.Vector3(mx - 0.1 + Math.cos(a) * d, 0.02, mz + Math.sin(a) * d * 0.7), q.setFromAxisAngle(up, k * 1.7), one); flowers.setMatrixAt(k, m); flowers.setColorAt(k, new THREE.Color(FLOWERS[k % 4])); } flowers.count = 0; flowers.castShadow = false; flowers.frustumCulled = false; all.add(flowers); }
  into.add(all); into.updateMatrixWorld(true); if (shown) show(shown);
}
/** What the screen says from now on. */
export function show(b: Board) {
  shown = b; if (!tex) return; const cv = tex.image as HTMLCanvasElement; paint(cv.getContext('2d')!, b); tex.needsUpdate = true; if (flowers) flowers.count = Math.min(MOST, b.flowers);
}
/** Every picture. */
export function glow(x: number, y: number, now: number, calm: boolean) {
  if (!all || !ring || !beam || !pool || !lamp) return; const near = Math.hypot(MIC.x - x, MIC.y - y) < 60; if (all.visible !== near) all.visible = near; if (!near) return; const live = shown?.live, on = !!shown && (live || shown.quiz || shown.until !== undefined);
  const beat = live && !calm ? 0.85 + 0.15 * Math.sin(now / 210) : 1; ring.color.set(live ? '#ff7a8a' : on ? '#ffcf7a' : '#8a6a3c').multiplyScalar(live ? 1.5 * beat : 1); lamp.color.set(live ? '#fff6dc' : '#c9b88a'); beam.opacity = live ? 0.075 * beat : 0; pool.opacity = live ? 0.6 * beat : on ? 0.2 : 0.08;
  const p = shown?.party; if (floor && floor.visible !== !!p) floor.visible = !!p;
  if (p) { // slow colours, softly brighter on the beat: never more than two and a half times a second, and still for whoever wants less movement
    const b = Math.max(0, now - p.from) / 1000 / (p.step < 0.5 ? p.step * 2 : p.step), k = calm ? 0.4 : (1 - (b % 1)) ** 2, bar = calm ? 0 : b / 8; discs.forEach((m, i) => { m.color.setHSL((HUES[i] + HUES[(Math.floor(bar) + i) % 4] * 0.5) % 1, 0.8, 0.6); m.opacity = 0.42 + 0.26 * k; }); ring.color.setHSL(HUES[Math.floor(bar) % 4], 0.8, 0.62); pool.opacity = 0.3 + 0.2 * k; beam.opacity = 0.03 + 0.03 * k;
  }
  const left = shown?.until && shown.long ? Math.max(0, Math.min(1, (shown.until - now) / shown.long)) : 0; for (const o of bars) { o.visible = left > 0; if (left) { o.scale.x = left; o.updateMatrixWorld(true); } }
}
