/** ул. Тодосија Паунов between and beyond the houses: the raised bed between the carriageways, and the street behind the edge of the map. */
import * as THREE from 'three';
import { BED, POSTS, spot } from '../../shared/paunov.js';
import { OX, OY, W } from '../../shared/world.js';
import { SHELTER } from '../../shared/busstop.js';
import { drawn } from './assets.js';
import { bend } from './land.js';
import { Shape, type V3 } from './shape.js';

const EDGE = W - OX, END = 150;
const P = (s: number, o: number, y = 0): V3 => { const [a, b] = spot(s, o); return [a + OX, y, b + OY]; };
/** Where the line at this offset leaves the map. */
const out = (o: number) => (EDGE - spot(0, o)[0]) / (spot(1, 0)[0] - spot(0, 0)[0]);


/** A shelter with a bench in front of the bus station, its name along the roof, and a blue sign with a bus for those who come up the street. */
function shelter(hard: Shape, steel: Shape) {
  const { from, to, front, back } = SHELTER, bar = (s0: number, o0: number, s1: number, o1: number, w: number, y0: number, y1: number, c: string, sh = steel) => { const a = P(s0, o0), b = P(s1, o1); sh.tint(c).beam(a[0], a[2], b[0], b[2], w, y0, y1, 1); };
  for (const s of [from, to]) for (const o of [front, back]) steel.tint('#39424c').pipe(P(s, o), P(s, o, 2.5), 0.04, 0.04, 8);
  bar(from - 0.25, (front + back) / 2, to + 0.25, (front + back) / 2, front - back + 0.5, 2.5, 2.58, '#39424c'); bar(from + 0.15, back + 0.32, to - 0.15, back + 0.32, 0.38, 0.42, 0.47, '#8a5a30', hard); for (const s of [from + 0.4, to - 0.4]) bar(s, back + 0.2, s, back + 0.44, 0.06, 0, 0.42, '#39424c');
  const pane = new Shape(), wall = (s0: number, o0: number, s1: number, o1: number) => pane.quad(P(s0, o0, 0.25), P(s1, o1, 0.25), P(s1, o1, 2.3), P(s0, o0, 2.3)); wall(from, back, to, back); wall(from, back, from, front - 0.3); wall(to, back, to, front - 0.3);
  // One picture: the long name above, the square sign and a timetable below
  const map = drawn(1024, 512, (c) => {
    const bus = (x: number, y: number, k: number) => { c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-46, -40, 92, 70, 10); c.fill(); c.fillStyle = '#1c4fa0'; for (const q of [-34, -11, 12]) c.fillRect(q, -28, 20, 24); c.fillStyle = '#fff'; for (const q of [-26, 26]) { c.beginPath(); c.arc(q, 32, 11, 0, 7); c.fill(); } c.restore(); };
    c.fillStyle = '#1c4fa0'; c.fillRect(0, 0, 1024, 128); bus(76, 62, 1); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = '700 60px Arial, sans-serif'; c.fillText('АВТОБУСКА СТАНИЦА КОЧАНИ', 146, 68, 850);
    c.fillStyle = '#1c4fa0'; c.fillRect(0, 128, 384, 384); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(14, 142, 356, 356); bus(192, 290, 2.3); c.textAlign = 'center'; c.font = '700 44px Arial, sans-serif'; c.fillText('АВТОБУСКА', 192, 420, 330); c.fillText('СТАНИЦА', 192, 466, 330);
    c.fillStyle = '#f4f3ee'; c.fillRect(400, 128, 380, 384); c.fillStyle = '#1c4fa0'; c.font = '700 44px Arial, sans-serif'; c.fillText('ВОЗЕН РЕД', 590, 170); c.fillStyle = '#25282d'; c.textAlign = 'left'; c.font = '600 36px Arial, sans-serif'; ['Скопје', 'Штип', 'Виница', 'Делчево', 'Берово', 'Струмица'].forEach((t, i) => { c.fillText(t, 430, 226 + i * 46); c.fillStyle = '#b9bcc0'; c.fillRect(640, 224 + i * 46, 110, 5); c.fillStyle = '#25282d'; });
  });
  const names = new Shape(), long: [number, number, number, number] = [0.002, 0.752, 0.998, 0.998], square: [number, number, number, number] = [0.002, 0.002, 0.373, 0.748], times: [number, number, number, number] = [0.393, 0.002, 0.76, 0.748], f = front + 0.28;
  names.quad(P(to + 0.2, f, 2.42), P(from - 0.2, f, 2.42), P(from - 0.2, f, 2.86), P(to + 0.2, f, 2.86), long); names.quad(P(to - 1.1, back + 0.02, 1.1), P(to - 1.8, back + 0.02, 1.1), P(to - 1.8, back + 0.02, 1.8), P(to - 1.1, back + 0.02, 1.8), times);
  const s = from - 0.12, o = front - 0.1, h = 0.36; steel.tint('#8f969c').pipe(P(s + 0.04, o), P(s + 0.04, o, 3.5), 0.035, 0.035, 8);
  names.quad(P(s, o + h, 2.72), P(s, o - h, 2.72), P(s, o - h, 3.44), P(s, o + h, 3.44), square); names.quad(P(s + 0.08, o - h, 2.72), P(s + 0.08, o + h, 2.72), P(s + 0.08, o + h, 3.44), P(s + 0.08, o - h, 3.44), square);
  bar(from - 0.2, f - 0.03, to + 0.2, f - 0.03, 0.05, 2.42, 2.86, '#2a3138');
  return [names.mesh(new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12 }), false), pane.mesh(new THREE.MeshStandardMaterial({ color: '#a9c3cc', transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }), false)];
}

export function paunov() {
  const g = new THREE.Group(), ground = new Shape(), hard = new Shape(), steel = new Shape();
  const strip = (o0: number, o1: number, y: number, c: string, end = END) => ground.tint(c).sheet(P(out(o0), o0, y), P(end, o0, y), P(end, o1, y), P(out(o1), o1, y), 3);
  strip(-19, 11, -0.02, '#a39f94'); // pavements, down to the walls
  strip(-11.4, -3.9, 0, '#56544f'); strip(-2.5, 4.3, 0, '#56544f'); // two lanes and a row of parked cars on either side
  for (const o of [-11.4, 4.3]) { const a = P(out(o), o), b = P(END, o); hard.tint('#b9b5aa').beam(a[0], a[2], b[0], b[2], 0.15, -0.02, 0.09, 2); }
  for (let s = 13; s < 118; s += 6) ground.tint('#cfcdc4').quad(P(s, 1.95, 0.012), P(s + 2.6, 1.95, 0.012), P(s + 2.6, 2.07, 0.012), P(s, 2.07, 0.012));
  for (let o = -1.9; o < 4; o += 0.95) ground.quad(P(123, o, 0.012), P(126, o, 0.012), P(126, o + 0.48, 0.012), P(123, o + 0.48, 0.012));

  /* ---- the bed: stacked concrete with open joints, white pebbles, young conifers ---- */
  const { from, to, mid, half } = BED, wall = (s0: number, o0: number, s1: number, o1: number) => { const a = P(s0, o0), b = P(s1, o1); for (let k = 0; k < 4; k++) hard.tint(['#a8a499', '#b2aea3', '#a29e94', '#bab6ab'][k]).beam(a[0], a[2], b[0], b[2], 0.2 + (k % 2) * 0.03, k * 0.17, k * 0.17 + 0.155, 2); };
  for (const o of [mid - half, mid + half]) wall(from, o, to, o);
  wall(from, mid - half, from, mid + half); wall(to, mid - half, to, mid + half);
  for (let s = from, i = 0; s < to; s += 6, i++) ground.tint(i % 3 ? '#d9d6cc' : '#8b8272').sheet(P(s, mid - half, 0.56), P(Math.min(to, s + 6), mid - half, 0.56), P(Math.min(to, s + 6), mid + half, 0.56), P(s, mid + half, 0.56), 2);
  const conifer = new Shape();
  [6, 8, 9.6, 15, 18, 29, 33, 37, 52, 55, 64, 68, 78, 82, 91, 101, 110, 118].forEach((s, i) => { const [x, , z] = P(s, mid), h = 1.1 + ((i * 7) % 5) * 0.28, r = h * 0.27; conifer.tint(i % 6 === 4 ? '#a08a2c' : ['#2f4a22', '#3a5a2a', '#35522c'][i % 3]).lathe(x, 0.54, z, [[r * 0.5, 0], [r * 0.95, h * 0.12], [r, h * 0.28], [r * 0.8, h * 0.52], [r * 0.45, h * 0.8], [0, h]], 10); });

  /* ---- lamps with two heads in the bed, wooden poles with wires along the shops ---- */
  for (const s of [5, 31, 57, 83, 109]) { const b = P(s, mid), h = 8; steel.tint('#7f92a6').pipe([b[0], 0.5, b[2]], [b[0], h, b[2]], 0.09, 0.05, 8); for (const d of [-1, 1]) { const e = P(s, mid + d * 1.6, h + 0.25), f = P(s, mid + d * 0.9, h + 0.12); steel.pipe([b[0], h - 0.15, b[2]], f, 0.035, 0.035, 5); steel.tint('#8f969c').pipe(f, e, 0.1, 0.13, 6, true); steel.tint('#7f92a6'); } }
  const poles = POSTS.map((s) => P(s, 6.6)); poles.forEach(([x, , z], i) => { steel.tint(i % 2 ? '#5f4f40' : '#b8b4aa').pipe([x, 0, z], [x, 7.6, z], 0.14, 0.09, 7); if (!i) return; const [u, , w] = poles[i - 1]; steel.tint('#24262a'); for (const d of [0, 0.35]) for (let k = 0; k < 6; k++) { const Q = (t: number): V3 => [u + (x - u) * t, 7.3 - d - Math.sin(Math.PI * t) * 0.8, w + (z - w) * t]; steel.pipe(Q(k / 6), Q((k + 1) / 6), 0.012, 0.012, 3); } });


  g.add(...shelter(hard, steel));
  const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  bend(ground, 4); bend(hard);
  g.add(ground.mesh(flat, false), hard.mesh(flat), conifer.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })), steel.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 })));
  return g;
}
