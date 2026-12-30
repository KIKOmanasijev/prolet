/** The lights of a night race: two columns to drive through with arrows on the road between them, the next pair paler behind them, a banner at the finish, and blue ones where one can hide. */
import * as THREE from 'three';
import type { Lights } from '../streetrace.js';
import { drawn } from './assets.js';

const HALF = 6, TALL = 9; let all: THREE.Group | undefined, gates: { root: THREE.Group; posts: THREE.Mesh[]; road: THREE.Mesh; banner: THREE.Mesh; light: THREE.MeshBasicMaterial; paint: THREE.MeshBasicMaterial }[] = [], hides: THREE.Mesh[] = [], told = '';
/** Bright below, nothing at the top. */
const fade = () => drawn(4, 64, (c) => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#000'); g.addColorStop(0.6, '#777'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, 4, 64); });
const arrows = () => drawn(128, 128, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#fff'; c.lineWidth = 15; c.lineJoin = 'round'; for (const y of [40, 74, 108]) { c.globalAlpha = 1 - (y - 40) / 130; c.beginPath(); c.moveTo(22, y); c.lineTo(64, y - 26); c.lineTo(106, y); c.stroke(); } });
const flag = () => drawn(256, 32, (c) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 8, j * 8, 8, 8); } });
const glow = (map: THREE.Texture, color: string) => new THREE.MeshBasicMaterial({ map, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });

/** Puts all of it into this picture, where nobody sees it yet. */
export function stand(into: THREE.Object3D) {
  all = new THREE.Group(); all.userData.moves = true; const up = fade(), way = arrows(), post = new THREE.CylinderGeometry(0.4, 0.55, TALL, 14, 1, true).translate(0, TALL / 2, 0), road = new THREE.PlaneGeometry(6.5, 6.5).rotateX(-Math.PI / 2).translate(0, 0.09, 0), cloth = new THREE.PlaneGeometry(HALF * 2, 1.5).translate(0, 5.4, 0), check = new THREE.MeshBasicMaterial({ map: flag(), side: THREE.DoubleSide, fog: false });
  gates = [0, 1].map(() => { const root = new THREE.Group(), light = glow(up, '#ffc93a'), paint = glow(way, '#ffc93a'), posts = [-1, 1].map((s) => { const o = new THREE.Mesh(post, light); o.position.x = s * HALF; return o; }), r = new THREE.Mesh(road, paint), banner = new THREE.Mesh(cloth, check); root.add(...posts, r, banner); root.visible = false; all!.add(root); return { root, posts, road: r, banner, light, paint }; });
  const blue = glow(up, '#4a86ff'); hides = Array.from({ length: 4 }, () => { const o = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 6, 24, 1, true).translate(0, 3, 0), blue); o.visible = false; all!.add(o); return o; }); all.traverse((o) => { o.frustumCulled = true; o.renderOrder = 4; }); into.add(all);
}
/** l: what there is for me, or null. */
export function lights(l: Lights | null, now: number, night: number) {
  if (!all || (!l && !told)) return; const key = l ? JSON.stringify(l) : '';
  if (key !== told) {
    told = key; [l?.next, l?.then].forEach((g, i) => { const q = gates[i]; q.root.visible = !!g; if (!g) return; q.root.position.set(g.x, 0, g.y); /* the hills are added for all alike when it is drawn */ q.root.rotation.y = -g.a; q.banner.visible = g.last; const c = g.last ? '#7dff9a' : '#ffc93a'; q.light.color.set(c); q.paint.color.set(c); });
    hides.forEach((o, i) => { const h = l?.hides[i]; o.visible = !!h; if (h) o.position.set(h.x, 0, h.y); }); all.updateMatrixWorld(true); // what stands in town is not asked again
  }
  const beat = 0.8 + 0.2 * Math.sin(now / 160), strong = 0.6 + 0.4 * night; gates.forEach((q, i) => { q.light.opacity = (i ? 0.28 : beat) * strong; q.paint.opacity = i ? 0.15 : 0.7 * beat; });
}
