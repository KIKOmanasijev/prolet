/** A real pig: how it is built and how it moves. Without a screen, so that art/pig.ts can make the pictures of the map view with it. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIG_SKIN } from '../../shared/look.js';
import { strideOf } from '../gait.js';
import type { AnimName } from '../sprites.js';
import { grow, surface, type Bit } from './flesh.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), ease = (t: number) => t * t * (3 - 2 * t);
/** x to its left, y up, z forward, in sizes of its own; this many metres each. */
export const SIZE = 1.12;
export const HOOF = '#6d4c48', SNOUT = '#dd8793', DARK = '#1d1418';
export const PIG_BONES = ['body', 'head', 'jaw', 'earl', 'earr', 'tail', 'fr1', 'fr2', 'fr3', 'fl1', 'fl2', 'fl3', 'br1', 'br2', 'br3', 'bl1', 'bl2', 'bl3'] as const;
type Name = (typeof PIG_BONES)[number];
const at = (n: Name) => PIG_BONES.indexOf(n), LEGS = ['fr', 'fl', 'br', 'bl'] as const;
const MID = V(0, 0.46, 0), NECK = V(0, 0.52, 0.28), JAW = V(0, 0.45, 0.56), TAIL = V(0, 0.57, -0.5), EAR = (s: number) => V(s * 0.085, 0.655, 0.45);
const UPPER = 0.205, LOWER = 0.195, root = (i: number) => V(i % 2 ? 0.115 : -0.115, 0.41, i < 2 ? 0.2 : -0.27), foot = (i: number) => V(i % 2 ? 0.115 : -0.115, 0.045, i < 2 ? 0.21 : -0.29);

/** Moves by dy and dz, turned nose up by `pitch` around the middle; feet are where the hooves are, from where they stand. */
export interface PigPose { dy: number; dz: number; pitch: number; feet: number[][]; head: number; look: number; jaw: number; ears: number; tail: number }
const stand = (o: Partial<PigPose> = {}): PigPose => ({ dy: 0, dz: 0, pitch: 0, feet: [[0, 0], [0, 0], [0, 0], [0, 0]], head: 0, look: 0, jaw: 0, ears: 0, tail: 0, ...o });
function step(t: number, duty: number, stride: number, lift: number) { t = ((t % 1) + 1) % 1; const r = (stride * duty) / 2; if (t < duty) return [r * (1 - (2 * t) / duty), 0]; const k = (t - duty) / (1 - duty); return [-r + 2 * r * ease(k), lift * Math.sin(Math.PI * k)]; }
/** Its legs are short: so many steps for one of ours. */
const STEPS = { walk: 3, run: 4 };
export interface Doing { anim: AnimName; /** 0..1 of a human stride */ phase: number; speed: number; /** seconds */ time: number; talking?: boolean; raise?: number }
export function pigPose({ anim, phase, speed, time: s, talking, raise }: Doing): PigPose {
  const jaw = talking ? 0.35 + 0.35 * Math.sin(s * 13) : 0, ears = 0.08 * Math.sin(s * 1.7) + (Math.sin(s * 0.9) > 0.96 ? 0.35 * Math.sin(s * 40) : 0), tail = 0.35 * Math.sin(s * 7) * (Math.sin(s * 0.6) > 0 ? 1 : 0.15);
  if (anim === 'walk' || anim === 'run') {
    const run = anim === 'run', n = STEPS[anim], t = phase * n, stride = strideOf(Math.max(0.8, speed), run) / n / SIZE, c = Math.PI * 2 * t;
    return run
      ? stand({ dy: 0.03 * Math.sin(c), pitch: 0.1 * Math.cos(c), head: -0.07 * Math.cos(c), feet: [0, 0.12, 0.5, 0.62].map((o) => step(t + o, 0.42, stride, 0.1)), ears: 0.3 * Math.sin(c), tail: 0.3 * Math.sin(c), jaw })
      : stand({ dy: 0.008 * Math.cos(2 * c) - 0.012, head: -0.12 + 0.03 * Math.cos(2 * c), look: 0.03 * Math.sin(c), feet: [0, 0.5, 0.75, 0.25].map((o) => step(t + o, 0.6, stride, 0.055)), ears: 0.12 * Math.sin(2 * c), tail: 0.4 * Math.sin(c), jaw });
  }
  if (/^(sit|sip|talk|type|lower)$/.test(anim)) {
    // On its behind on the chair, front hooves on the edge of the table
    const pitch = 0.98, breath = 0.01 * Math.sin(s * 2), rump = V(0, 0, -0.27).applyAxisAngle(X, -pitch);
    return stand({ pitch: pitch + breath, dy: 0.155 - rump.y, dz: -0.05 - rump.z, feet: [[0.1, 0.6], [0.1, 0.6], [0.47, 0.42], [0.47, 0.42]], head: -pitch * 0.92 + (anim === 'sip' ? -0.35 : anim === 'type' ? -0.18 + 0.05 * Math.sin(s * 9) : 0.05 * Math.sin(s * 0.8)), look: 0.12 * Math.sin(s * 0.55), jaw, ears, tail });
  }
  if (raise !== undefined) return stand({ pitch: 0.3, dy: 0.04, feet: [[0.17, 0.5 + 0.08 * raise], [0.02, 0.0], [0.03, 0], [0.03, 0]], head: 0.05, jaw: 0.4 * raise, ears, tail: 0.5 * Math.sin(s * 16) });
  // Now and then it sniffs at the ground
  const sniff = ease(Math.min(1, Math.max(0, Math.sin(s * 0.45) * 5 - 3.4)));
  return stand({ dy: 0.004 * Math.sin(s * 2.1) - 0.02 * sniff, pitch: -0.1 * sniff, head: 0.03 * Math.sin(s * 1.1) - sniff * (0.55 + 0.05 * Math.sin(s * 15)), look: 0.16 * Math.sin(s * 0.5) * (1 - sniff), jaw, ears, tail });
}
export function melt(a: PigPose, b: PigPose, k: number): PigPose { const n = (x: number, y: number) => x + (y - x) * k; return { dy: n(a.dy, b.dy), dz: n(a.dz, b.dz), pitch: n(a.pitch, b.pitch), feet: a.feet.map((f, i) => [n(f[0], b.feet[i][0]), n(f[1], b.feet[i][1])]), head: n(a.head, b.head), look: n(a.look, b.look), jaw: n(a.jaw, b.jaw), ears: n(a.ears, b.ears), tail: n(a.tail, b.tail) }; }

/** Between hip and hoof, in the plane the leg swings in; the hoof comes closer when the leg is too short. */
function knee(a: THREE.Vector3, b: THREE.Vector3, front: boolean) {
  const d = b.clone().sub(a); let n = d.length(); const most = (UPPER + LOWER) * 0.998; if (n > most) { b.copy(a).addScaledVector(d, most / n); n = most; }
  const u = b.clone().sub(a).divideScalar(n), k = (UPPER * UPPER - LOWER * LOWER + n * n) / (2 * n), h = Math.sqrt(Math.max(0, UPPER * UPPER - k * k)), side = front ? -1 : 1;
  return a.clone().addScaledVector(u, k).add(V(0, u.z, -u.y).multiplyScalar(h * side));
}
const angle = (d: THREE.Vector3) => Math.atan2(d.z, -d.y);
const REST = LEGS.map((_, i) => { const a = root(i), b = foot(i), k = knee(a, b, i < 2); return { a, k, b, upper: angle(k.clone().sub(a)), lower: angle(b.clone().sub(k)) }; });

/** Puts every bone where the pose wants it. A bone's zero is the resting pig, so the skin needs no more than this. */
export function apply(p: PigPose, put: (bone: number, position: THREE.Vector3, turn: THREE.Quaternion) => void) {
  const turn = (x: number, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), set = (n: Name, rest: THREE.Vector3, now: THREE.Vector3, q: THREE.Quaternion) => put(at(n), now.clone().sub(rest.clone().applyQuaternion(q)), q);
  const body = turn(-p.pitch), mid = MID.clone().add(V(0, p.dy, p.dz)), on = (v: THREE.Vector3) => v.clone().sub(MID).applyQuaternion(body).add(mid);
  set('body', MID, mid, body);
  const head = body.clone().multiply(turn(-p.head, p.look)), neck = on(NECK), with_ = (v: THREE.Vector3) => v.clone().sub(NECK).applyQuaternion(head).add(neck);
  set('head', NECK, neck, head); set('jaw', JAW, with_(JAW), head.clone().multiply(turn(p.jaw * 0.4)));
  for (const [n, s] of [['earl', 1], ['earr', -1]] as const) set(n, EAR(s), with_(EAR(s)), head.clone().multiply(turn(p.ears, 0, 0)));
  set('tail', TAIL, on(TAIL), body.clone().multiply(turn(0, p.tail)));
  REST.forEach((r, i) => {
    const a = on(r.a), b = r.b.clone().add(V(0, p.feet[i][1], p.feet[i][0])), k = knee(a, b, i < 2), n = LEGS[i], up = angle(k.clone().sub(a)) - r.upper, low = angle(b.clone().sub(k)) - r.lower;
    set(`${n}1`, r.a, a, turn(-up)); set(`${n}2`, r.k, k, turn(-low)); set(`${n}3`, r.b, b, turn(p.feet[i][1] > 0.02 ? -low * 0.6 : 0));
  });
}

/** Skin, and the other parts with the bone each of them hangs on. region: which part of the pig a corner of the skin belongs to. */
export interface PigShape { skin: THREE.BufferGeometry; parts: { bone: number; kind: 'skin' | 'snout' | 'dark' | 'white'; g: THREE.BufferGeometry }[]; /** for a hat and glasses */ crown: THREE.Vector3; eyes: THREE.Vector3; mouth: THREE.Vector3 }
export async function shape(step: number, pause: () => Promise<void>): Promise<PigShape> {
  const bits: Bit[] = [], add = (n: Name, a: number[], b: number[], r0: number, r1: number, c = 0) => bits.push({ n: at(n), a: V(...a), b: V(...b), r0, r1, c });
  add('body', [0, 0.47, -0.27], [0, 0.475, 0.23], 0.225, 0.212); add('body', [0, 0.425, -0.13], [0, 0.43, 0.1], 0.205, 0.2);
  for (const s of [1, -1]) add('body', [s * 0.07, 0.46, -0.31], [s * 0.07, 0.42, -0.25], 0.165, 0.16);
  add('head', [0, 0.51, 0.27], [0, 0.545, 0.44], 0.19, 0.155); add('head', [0, 0.56, 0.46], [0, 0.535, 0.56], 0.145, 0.115); add('head', [0, 0.52, 0.57], [0, 0.49, 0.735], 0.088, 0.066);
  for (const s of [1, -1]) add('head', [s * 0.06, 0.49, 0.44], [s * 0.05, 0.48, 0.53], 0.1, 0.075);
  add('jaw', [0, 0.45, 0.54], [0, 0.435, 0.69], 0.056, 0.036);
  LEGS.forEach((n, i) => {
    const { a, k, b } = REST[i], front = i < 2;
    add(`${n}1`, a.toArray(), k.toArray(), front ? 0.088 : 0.115, 0.056); add(`${n}2`, k.toArray(), [b.x, b.y + 0.03, b.z], 0.053, 0.037); add(`${n}3`, [b.x, 0.05, b.z], [b.x, 0.03, b.z + 0.018], 0.037, 0.038, 1);
  });
  const soft = 0.075, skin = await grow(bits, V(-0.29, -0.03, -0.58), [0.58, 0.8, 1.44], step, [PIG_SKIN, HOOF], pause, soft), field = surface(bits, soft);
  /** From outside straight in, until there is skin. */
  const touch = (p: THREE.Vector3, way: THREE.Vector3) => { const q = p.clone(), w = way.clone().normalize(); for (let i = 0; i < 400 && field(q) > 0; i++) q.addScaledVector(w, 0.001); return q; };
  const put = (g: THREE.BufferGeometry, p: THREE.Vector3, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)));
  const parts: PigShape['parts'] = [], part = (n: Name, kind: PigShape['parts'][number]['kind'], ...l: THREE.BufferGeometry[]) => parts.push({ bone: at(n), kind, g: mergeGeometries(l) }), ball = (x: number, y: number, z: number) => new THREE.SphereGeometry(1, 16, 12).scale(x, y, z);
  const tilt = 0.18, nose = V(0, 0.487, 0.8), away = V(0, -Math.sin(tilt), Math.cos(tilt)), eye = (s: number) => touch(V(s * 0.24, 0.63, 0.74), V(-s * 0.6, -0.16, -0.75));
  part('head', 'snout', put(new THREE.CylinderGeometry(0.069, 0.074, 0.045, 28).scale(1, 1, 0.84).rotateX(Math.PI / 2), nose.clone().addScaledVector(away, -0.014), tilt));
  part('head', 'dark', ...[1, -1].map((s) => put(ball(0.012, 0.018, 0.006), nose.clone().add(V(s * 0.026, 0.002, 0)).addScaledVector(away, 0.008), tilt)), ...[1, -1].map((s) => put(ball(0.017, 0.019, 0.017), eye(s))));
  part('head', 'white', ...[1, -1].map((s) => put(ball(0.005, 0.005, 0.005), eye(s).add(V(s * 0.007, 0.01, 0.013)))));
  // Ears: broad leaves that lean forward over the eyes
  for (const [n, s] of [['earl', 1], ['earr', -1]] as const) {
    const leaf = (k: number) => { const pos: number[] = [], idx: number[] = [], N = 10, M = 8; for (let j = 0; j <= N; j++) for (let i = 0; i <= M; i++) { const t = j / N, u = (i / M) * 2 - 1, wide = 0.074 * k * Math.sin(Math.PI * Math.min(1, 0.32 + t * 0.68)) ** 0.8, y = t * 0.17 * k + (1 - k) * 0.05; pos.push(u * wide, y - 0.75 * t * t * 0.055, 0.022 * (1 - u * u) * -1 + t * t * 0.1); if (j < N && i < M) { const q = j * (M + 1) + i; idx.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const hang = (g: THREE.BufferGeometry, out: number) => put(g.translate(0, 0, out), EAR(s), 0.35, s * 0.35, -s * 0.5);
    part(n, 'skin', hang(leaf(1), 0)); part(n, 'snout', hang(leaf(0.72), 0.014));
  }
  const curl = new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = t * Math.PI * 3.7, r = 0.034 * Math.min(1, t * 4); return TAIL.clone().add(V(Math.sin(a) * r, r * (1 - Math.cos(a)) + t * 0.015, 0.05 - t * 0.15)); }));
  part('tail', 'skin', new THREE.TubeGeometry(curl, 60, 0.0115, 8));
  return { skin, parts, crown: touch(V(0, 0.9, 0.44), V(0, -1, 0)), eyes: eye(1), mouth: V(0, 0.44, 0.74) };
}
