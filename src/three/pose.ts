/** How bodies move: the poses of art/people.py, but smooth, and bent onto a real skeleton. */
import type { Act } from '../render.js';
import { together } from './together.js';
import * as THREE from 'three';
import { LEGS, walker, type Legs } from '../gait.js';
import { LANDS, UPWARD } from '../motion.js';
import { beats, HAND_OVER, HOP_OVER, vaultHeight } from '../vault.js';

type Foot = [side: number, forward: number, height: number, pitch: number, ...toes: number[]];
/** swing: hanging from the shoulder; how far shoulder, elbow and wrist bend. to: the hand goes to a spot. turn: 1 = palm down. */
type Arm = { swing: number[] } | { to: [number, number, number]; palm?: number };
export interface Pose { hip: number; sway?: number; back?: number; lean?: number; twist?: number; nod?: number; turn?: number; chest?: number; /** the hips: turned with the right leg, and the right side up */ pelvis?: number; list?: number; feet: [Foot, Foot]; arms: [Arm, Arm]; seated?: boolean; /** how far the fingers close */ grip?: number; /** how much further the arms hang from the body */ wide?: number }

const mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (t: number) => t * t * (3 - 2 * t), cap = (t: number) => Math.max(0, Math.min(1, t));

export function stand(time = 0): Pose {
  const b = Math.sin(time * 1.5) * 0.5 + 0.5, w = Math.sin(time * 0.45);
  return { hip: 0.815 - Math.abs(w) * 0.006, sway: w * 0.022, chest: b * 0.008, lean: 0.01, turn: Math.sin(time * 0.31) * 0.16, nod: Math.sin(time * 0.53) * 0.03, feet: [[0.1, -0.02, 0, 0], [0.11, 0.05, 0, 0]], arms: [{ swing: [0.03 + b * 0.015, 0.24] }, { swing: [0.01 + b * 0.015, 0.2] }] };
}
/** Walking or running at this speed, t in cycles. The numbers and the feet come from ../gait.ts. */
export function stride(t: number, speed: number, running: boolean, legs: Legs = LEGS, tall = 1): Pose {
  const w = walker(speed, running, legs), g = w.g, wave = (late: number) => Math.cos(2 * Math.PI * (t - late));
  const foot = (o: number): Foot => { const f = w.foot(t + o); return [g.width, f.z + 0.02, f.y - legs.ankle, f.pitch, f.toe]; };
  // Every joint of the arm follows the one above it a little later, like a rope
  const arm = (s: number): Arm => ({ swing: [g.shoulderAt - s * g.shoulder * wave(0.02), g.elbow - s * g.elbowBy * wave(0.09), -0.06 - s * (running ? 0.08 : 0.12) * wave(0.16)] });
  return { hip: w.hip(t) / tall, sway: g.sway * Math.sin(2 * Math.PI * (t - 0.05)), lean: g.lean + 0.012 * Math.cos(4 * Math.PI * (t - 0.1)), pelvis: w.yaw(t), list: w.list(t), twist: -g.chest * wave(0.03), nod: 0.012 * Math.cos(4 * Math.PI * (t - 0.045)), feet: [foot(0), foot(0.5)], arms: [arm(1), arm(-1)], grip: running ? 0.85 : 0.5 };
}
export function sit(time = 0, over: Partial<Pose> = {}): Pose {
  const b = Math.sin(time * 1.4) * 0.5 + 0.5;
  return { hip: 0.555, chest: b * 0.008, lean: 0.05, seated: true, turn: Math.sin(time * 0.27) * 0.22, nod: Math.sin(time * 0.47) * 0.04 + 0.03, feet: [[0.12, 0.42, 0, 0], [0.14, 0.36, 0, 0]], arms: [{ to: [0.15, 0.36, 0.80], palm: 1 }, { to: [0.12, 0.38, 0.80], palm: 1 }], grip: 0.5, ...over };
}
/** Asleep: on the arms at a table, with the chin on the chest on a bench, or sitting on the ground. */
export function sleep(time: number, on: 'table' | 'bench' | 'ground'): Pose {
  const b = Math.sin(time * 1.15), up = b * 0.5 + 0.5;
  if (on === 'table') return sit(time, { chest: up * 0.014, lean: 0.62 + b * 0.012, nod: 0.75, turn: 0.35, arms: [{ to: [0.02, 0.5, 0.84], palm: 1 }, { to: [0.04, 0.44, 0.84], palm: 1 }], grip: 0.3 });
  if (on === 'bench') return sit(time, { chest: up * 0.014, lean: 0.12 + b * 0.012, nod: 0.62, turn: 0.18, arms: [{ to: [0.08, 0.26, 0.66], palm: 1 }, { to: [0.06, 0.28, 0.66], palm: 1 }], grip: 0.3 });
  return { hip: 0.13, chest: up * 0.014, lean: 0.3 + b * 0.012, seated: true, nod: 0.7, turn: 0.15, feet: [[0.13, 0.46, 0, 0], [0.15, 0.5, 0, 0]], arms: [{ to: [0.12, 0.4, 0.4], palm: 0.6 }, { to: [0.1, 0.42, 0.4], palm: 0.6 }], grip: 0.3 };
}
export function lower(t: number): Pose {
  const a = stand(), b = sit(), e = ease(cap(t));
  return { hip: mix(a.hip, b.hip, e), back: -0.26 * (1 - e), lean: 0.05 + 0.5 * Math.sin(Math.PI * cap(t)), seated: true, feet: [0, 1].map((i) => a.feet[i].map((v, k) => mix(v + (k === 1 ? 0.18 : 0), b.feet[i][k], e))) as Pose['feet'], arms: [{ to: [0.24, mix(0.12, 0.34, e), mix(0.76, 0.8, e)], palm: 1 }, { to: [0.24, mix(0.12, 0.34, e), mix(0.76, 0.8, e)], palm: 1 }], grip: 0.4 };
}
export function sip(t: number, time: number): Pose { const e = ease(cap(t)); return sit(time, { arms: [{ to: [mix(0.13, 0.05, e), mix(0.38, 0.25, e), mix(0.85, 1.26, e)], palm: 0.25 }, { to: [0.12, 0.38, 0.8], palm: 1 }], nod: -0.2 * Math.max(0, t - 0.6) / 0.4, turn: 0, grip: 1 }); }
export function talk(time: number): Pose {
  const a = time * 2.6, s = Math.sin, x = 0.19 + 0.05 * s(a * 0.9), z = 0.93 + 0.09 * s(a * 1.3) * s(a * 0.31), l = Math.max(0, s(a * 0.23));
  return sit(time, { arms: [{ to: [x, 0.36 + 0.04 * s(a * 0.7), z], palm: 0.35 + 0.3 * s(a) }, { to: [0.13 + 0.07 * l, 0.38, 0.8 + 0.12 * l * (0.6 + 0.4 * s(a * 1.1))], palm: 1 - 0.6 * l }], nod: 0.05 * s(a * 1.1) + 0.03, turn: 0.16 * s(a * 0.35), grip: 0.35 });
}
export function typing(time: number, busy: boolean): Pose { const q = (k: number) => (busy ? Math.max(0, Math.sin(time * 17 + k)) * 0.018 : 0); return sit(time, { lean: 0.13, nod: 0.16, turn: 0, arms: [{ to: [0.09, 0.47, 0.835 + q(0)], palm: 1 }, { to: [0.09, 0.47, 0.835 + q(2.4)], palm: 1 }], grip: 0.55 }); }
/** A coffee to go in the right hand. */
export const carry = (p: Pose): Pose => ({ ...p, arms: [{ to: [0.17, 0.33, 1.06], palm: 0.25 }, p.arms[1]], grip: 0.85 });
/** How long one round of smoking takes, in seconds, and how far the hand is on its way to the mouth (0 to 1). */
export const DRAG = 9;
export const drag = (time: number) => { const c = time % DRAG; return ease(cap((c - 1) / 1.1)) * (1 - ease(cap((c - 3.4) / 1.1))); };
/** Standing with a cigarette in the right hand, now and then a drag, then the smoke goes up with the chin. */
export function smoke(time: number): Pose {
  const p = stand(time), k = drag(time), c = time % DRAG, puff = Math.sin(Math.PI * cap((c - 4.4) / 1.9));
  return { ...p, turn: (p.turn ?? 0) * (1 - k), nod: 0.04 * k - 0.16 * puff, chest: (p.chest ?? 0) + 0.012 * cap((c - 2.2) / 1.2) * (1 - cap((c - 4.6) / 1.3)), arms: [{ to: [mix(0.2, 0.045, k), mix(0.26, 0.2, k), mix(1.02, 1.53, k)], palm: mix(0.1, -0.4, k) }, p.arms[1]], grip: 0.55 };
}
/** Things from the bag: over the head, on the belly, or like a cup. */
export function hold(p: Pose, hand: number, time: number): Pose {
  const low = p.seated ? 0.26 : 0;
  if (hand === 1) return { ...p, arms: [{ to: [0.15, 0.27, 1.17 - low], palm: 0 }, p.arms[1]], grip: 1 };
  if (hand === 2) { const s = Math.sin(time * 15.3); return { ...p, nod: 0.1 + 0.05 * Math.sin(time * 7.6), turn: 0.18, arms: [{ to: [0.02, 0.3, 1.0 - low + 0.045 * s], palm: 0 }, { to: [0.44, 0.33, 1.19 - low], palm: 0 }], grip: 0.55 }; }
  if (hand === 10) return { ...p, arms: [{ to: [0.15, 0.33, 1.16], palm: 0.1 }, p.arms[1]], grip: 0.8 }; // a camera, ready
  return { ...p, arms: [{ to: [0.17, 0.33, 1.06 - (p.seated ? 0.12 : 0)], palm: 0.25 }, p.arms[1]], grip: 0.8 };
}
/** Both hands hold a camera up to the eye. */
export const aim = (p: Pose): Pose => ({ ...p, nod: 0.02, turn: 0, arms: [{ to: [0.075, 0.2, 1.615], palm: 0 }, { to: [0.07, 0.22, 1.565], palm: 0 }], grip: 0.8 });
/** A jump, k from 0 to 1: bend, up with the arms, knees drawn in, and soft on landing. On the run one leg stays in front. */
export function leap(p: Pose, k: number, speed: number): Pose {
  const u = cap((k - UPWARD) / (LANDS - UPWARD)), air = Math.sin(Math.PI * u), low = k < UPWARD ? ease(k / UPWARD) : k > LANDS ? 1 - ease((k - LANDS) / (1 - LANDS)) : Math.max(0, 1 - u * 6, (u - 0.9) * 7), run = Math.min(1, speed / 5), split = 0.24 * run * air, tuck = 0.17 * air;
  const f = p.feet, foot = (i: number, z: number): Foot => [0.11, mix(f[i][1], z, air), mix(k < UPWARD || k > LANDS ? f[i][2] : 0, tuck * (i ? 1.25 : 0.8), air), mix(0, i ? 0.7 : 0.25, air)];
  return { ...p, hip: 0.815 - 0.11 * low, lean: 0.03 + 0.16 * low + 0.1 * run * air, nod: -0.05 * air, twist: 0, feet: [foot(0, 0.06 + split), foot(1, -0.02 - split)], arms: [{ swing: [mix(-0.25, 0.75, air), 0.7] }, { swing: [mix(-0.25, 0.55, air), 0.8] }] };
}
/** A hand held up for a high five; k runs from 0, waiting, to 1, after the clap. Or whatever else two people do together. */
/** Over something this high: k from 0 to 1, in step with vaultHeight. */
export function climb(p: Pose, k: number, top: number): Pose {
  const [up, on, off, down] = beats(top), hand = top - vaultHeight(k, top) + 0.03, over = cap((k - on) / (off - on)), away = ease(cap((k - off) / (down - off))), low = k < up ? ease(k / up) : k > down ? 1 - ease((k - down) / (1 - down)) : Math.max(0, 1 - (k - up) * 9), swing = (a: number, b: number): Arm => ({ swing: [a, b] });
  const mid = Math.sin(Math.PI * cap((k - up) / (down - up))), land = (side: number, z: number, y: number, pitch: number, end: number): Foot => [mix(side, 0.11, away), mix(z, end, away), mix(y, 0, away), mix(pitch, 0, away)];
  if (top <= HOP_OVER) // like a hurdle: one leg goes first, the other follows bent
    return { ...p, hip: 0.815 - 0.1 * low, lean: 0.05 + 0.12 * low + 0.16 * mid, twist: 0.14 * mid, nod: -0.05 * mid, feet: [[0.11, mix(0.02, mix(0.5, 0.12, over), mid), 0.36 * mid * (1 - over * 0.6), 0.25 * mid], [mix(0.11, 0.2, mid), mix(-0.04, mix(-0.4, 0.1, over), mid), 0.42 * mid, 0.6 * mid * (1 - over)]], arms: [swing(mix(0, -0.7, mid), 0.9), swing(mix(0, 1, mid), 0.8)] };
  if (top <= HAND_OVER) { // the left hand on top, both legs through to the right of it
    const q = ease(cap((k - up) / (on - up))), s = q * (1 - away), grip = k > up * 0.6 && k < off + 0.08;
    return { ...p, hip: 0.815 - 0.12 * low, lean: 0.05 + 0.14 * low + 0.3 * s, sway: 0.14 * s, twist: -0.35 * s, list: 0.22 * s, nod: -0.12 * s, feet: [land(mix(0.11, 0.36, q), mix(0, mix(0.12, 0.34, over), q), 0.52 * q, 0.35 * q, 0.1), land(mix(0.11, -0.12, q), mix(0, mix(-0.16, 0.24, over), q), 0.44 * q, 0.55 * q, -0.06)], arms: [swing(mix(0, -0.55, s), 0.7), grip ? { to: [0.2, mix(0.42, -0.22, cap((k - up) / (off - up))), hand], palm: 1 } : swing(-0.5 * (1 - away), 0.5)], grip: 0.4 };
  }
  // Both hands on the edge, the feet walk up, a moment on top with bent knees, and down
  const pull = cap((k - up) / (on - up)), e = ease(pull), front = mix(0.4, 0.12, ease(cap((pull - 0.55) / 0.45))), leg = (o: number): Foot => { const t = pull * 2.5 + o, lift = Math.max(0, Math.sin(Math.PI * t)); return [0.13, mix(0.1, 0.27, Math.min(1, pull * 5)) - 0.12 * e, 0.12 * Math.min(1, pull * 4) + 0.3 * lift, 0.35 * (1 - e)]; };
  if (k < on) return { ...p, hip: mix(0.815 - 0.1 * low, 0.6, ease(cap((pull - 0.6) / 0.4))), lean: mix(0.08, 0.5, ease(cap((pull - 0.35) / 0.65))), nod: mix(-0.3, 0, e), twist: 0.1 * Math.sin(pull * 7), feet: [leg(0), leg(1)], arms: [0, 1].map((i) => ({ to: [0.2, front, Math.min(hand, 1.98 - 0.02 * i)], palm: 0.8 })) as Pose['arms'], grip: 0.75 };
  const crouch = 1 - away, wave = Math.sin(Math.PI * over);
  return { ...p, hip: mix(0.8 - 0.12 * low, 0.5, crouch), lean: mix(0.08, 0.5 - 0.1 * over, crouch), nod: 0.05, twist: 0, feet: [land(0.14, mix(0.02, 0.32, over), 0.02 + 0.14 * wave, 0.1, 0.08), land(0.14, mix(-0.06, 0.16, over), 0.02 + 0.2 * Math.sin(Math.PI * cap(over * 1.4 - 0.4)), 0.3, -0.06)], arms: [0, 1].map((i): Arm => (over < 0.75 ? { to: [0.24, mix(0.12, -0.2, over), hand + 0.02], palm: 1 } : swing(mix(-0.7, 0.1, away), 0.6 + 0.1 * i))) as Pose['arms'], grip: 0.4 };
}
export function raise(p: Pose, k: number | Act, time: number): Pose {
  if (typeof k === 'object') return together(p, k);
  const low = p.seated ? 0.3 : 0, hit = Math.sin(Math.PI * Math.min(1, k * 1.25)), w = k ? 0 : Math.sin(time * 5) * 0.025;
  return { ...p, lean: (p.lean ?? 0) + 0.1 * hit, nod: -0.12, turn: 0, arms: [{ to: [0.2 - 0.1 * hit + w, 0.2 + 0.26 * hit, 1.72 - low - 0.1 * hit], palm: 0 }, p.arms[1]], grip: 0 };
}
export const tray = (p: Pose): Pose => ({ ...p, lean: 0.02, arms: [p.arms[0], { to: [0.22, 0.34, 1.12], palm: -1 }], grip: 0.1 });
export function reach(t: number): Pose { const p = stand(), e = ease(cap(t)); return { ...p, lean: 0.05 + 0.24 * e, arms: [{ to: [mix(0.2, 0.08, e), mix(0.12, 0.5, e), mix(0.8, 0.95, e)], palm: 0.3 }, p.arms[1]], nod: 0.2 * e, grip: 1 }; }
export function work(time: number): Pose { const a = Math.sin(time * 5); return { ...stand(time), lean: 0.12, nod: 0.25, turn: 0, arms: [{ to: [0.14 + 0.05 * a, 0.38 + 0.03 * a, 1.12 + 0.04 * a], palm: 0.6 }, { to: [0.13, 0.36, 1.12 - 0.03 * a], palm: 0.6 }], grip: 0.8 }; }
export function wipe(time: number): Pose { const a = time * 4; return { ...stand(time), nod: 0.2, arms: [{ to: [0.03 + 0.04 * Math.cos(a), 0.3, 1.16 + 0.04 * Math.sin(a)], palm: 0.4 }, { to: [0.05, 0.28, 1.1], palm: 0 }], grip: 0.9 }; }

/* ---------- the skeleton ---------- */

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), F0 = V(0, 0, 1), R0 = V(-1, 0, 0); // everybody looks towards +z, so their right hand is at -x
/** What joints can do, in radians: elbow 145 degrees, wrist 35 while the arm swings and 65 at most, forearm 85 to either side. */
export const ELBOW = 2.53, WRIST = 0.61, BACK = 1.13, FOREARM = 1.48;
const FINGERS = ['index', 'middle', 'ring', 'pinky'];

export class Rig {
  private bones: THREE.Bone[] = [];
  private at = new Map<string, number>();
  private parent: number[] = [];
  private rest: { q: THREE.Quaternion; p: THREE.Vector3; local: THREE.Vector3; lq: THREE.Quaternion }[] = [];
  private q: THREE.Quaternion[] = []; private p: THREE.Vector3[] = [];
  private leg: [number, number]; private arm: [number, number]; private hips: THREE.Vector3; private ankle: number;
  /** hip height of this body compared to the one the poses were made for */ readonly tall: number;
  /** where the hands ended up, in the body's own space: right, left */ hands = [V(), V()]; head = V(); /** how the head is turned */ readonly facing = new THREE.Quaternion();
  private curl = -1;
  private palms: THREE.Vector3[];

  constructor(root: THREE.Object3D) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert();
    root.traverse((o) => { if ((o as THREE.Bone).isBone) this.bones.push(o as THREE.Bone); });
    this.bones.forEach((b, i) => {
      this.at.set(b.name, i); this.parent.push(this.bones.indexOf(b.parent as THREE.Bone));
      const m = inv.clone().multiply(b.matrixWorld), q = new THREE.Quaternion(), p = V(), s = V(); m.decompose(p, q, s);
      this.rest.push({ q, p, local: b.position.clone(), lq: b.quaternion.clone() }); this.q.push(q.clone()); this.p.push(p.clone());
    });
    const P = (n: string) => this.rest[this.at.get(n)!].p;
    this.leg = [P('thigh_r').distanceTo(P('calf_r')), P('calf_r').distanceTo(P('foot_r'))]; this.arm = [P('upperarm_r').distanceTo(P('lowerarm_r')), P('lowerarm_r').distanceTo(P('hand_r'))];
    this.hips = P('thigh_r').clone().add(P('thigh_l')).multiplyScalar(0.5); this.ankle = P('foot_r').y;
    this.palms = ['r', 'l'].map((n) => { const a = P(`index_01_${n}`), b = P(`pinky_01_${n}`), across = b.clone().sub(a), along = a.clone().add(b).multiplyScalar(0.5).sub(P(`hand_${n}`)); return (n === 'r' ? V().crossVectors(along, across) : V().crossVectors(across, along)).normalize(); });
    { const f = P('foot_r'), b = this.at.has('ball_r') ? P('ball_r').z - f.z : 0.13; this.legs = { thigh: this.leg[0], shin: this.leg[1], ankle: this.ankle, ball: b, heel: 0.05, hip: Math.abs(P('thigh_r').x) }; }
    this.tall = (this.leg[0] + this.leg[1] + this.ankle) / 0.835;
  }
  /** Shoulder, elbow and wrist of both arms before anything moved. */
  get arms() { return ['r', 'l'].flatMap((n) => ['upperarm', 'lowerarm', 'hand'].map((b) => this.r(`${b}_${n}`).p)); }
  /** Lengths for ../gait.ts. */
  readonly legs: Legs;
  /** The head before anything moved. */
  get skull() { return this.r('head').p; }
  private i(n: string) { return this.at.get(n)!; }
  private r(n: string) { return this.rest[this.at.get(n)!]; }
  /** Puts a bone where its parent now carries it. */
  private carry(i: number) { const p = this.parent[i]; if (p < 0) return; const r = this.rest[i]; this.p[i].copy(r.p).sub(this.rest[p].p).applyQuaternion(this.turned(p)).add(this.p[p]); }
  /** What has been done to a bone since the rest pose. */
  private turned(i: number) { return this.q[i].clone().multiply(this.rest[i].q.clone().invert()); }
  private set(n: string, by: THREE.Quaternion) { const i = this.i(n); this.carry(i); this.q[i].copy(by).multiply(this.rest[i].q); return i; }

  apply(k: Pose) {
    const lean = k.lean ?? 0, tw = k.twist ?? 0, rot = (v: THREE.Vector3, a: THREE.Vector3, t: number) => v.clone().applyAxisAngle(a, t);
    const hip = V(0, k.seated ? k.hip : k.hip * this.tall, -(k.back ?? 0)).addScaledVector(R0, k.sway ?? 0);
    const up = rot(UP, R0, -lean), cr = rot(R0, up, tw), cf = rot(rot(F0, R0, -lean), up, tw), pr = rot(rot(R0, F0, -(k.list ?? 0)), UP, k.pelvis ?? -tw * 0.7);
    const basis = (r: THREE.Vector3, u: THREE.Vector3) => { const f = V().crossVectors(u, r).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r.clone().negate(), u, f)); };
    const pel = basis(pr, k.seated ? rot(UP, R0, 0.12 - lean * 0.4) : rot(rot(UP, F0, -(k.list ?? 0)), UP, k.pelvis ?? 0)), chest = basis(cr, up);
    // hips
    const pi = this.i('pelvis'), root = this.parent[pi]; if (root >= 0) { this.q[root].copy(this.rest[root].q); this.p[root].copy(this.rest[root].p); }
    this.q[pi].copy(pel).multiply(this.rest[pi].q); this.p[pi].copy(this.rest[pi].p).sub(this.hips).applyQuaternion(pel).add(hip);
    this.set('spine_01', pel.clone().slerp(chest, 0.35)); this.set('spine_02', pel.clone().slerp(chest, 0.7));
    const s3 = this.set('spine_03', chest); this.p[s3].addScaledVector(up, k.chest ?? 0);
    const nod = (k.nod ?? 0) - lean * 0.85, hr = rot(R0, UP, k.turn ?? 0), hu = rot(UP, hr, -nod - lean * 0.85 + lean * 0.2), face = basis(hr, hu);
    this.set('neck_01', chest.clone().slerp(face, 0.5)); this.head.copy(this.p[this.set('head', face)]); this.facing.copy(face);
    // legs
    (['r', 'l'] as const).forEach((n, j) => {
      const s = j ? -1 : 1, [x, y, z, pitch, toe = pitch] = k.feet[j], ankle = V().addScaledVector(R0, s * x); ankle.y = this.ankle + z; ankle.z = y - 0.02;
      const ti = this.i(`thigh_${n}`); this.carry(ti); const a = this.p[ti], pole = F0.clone().addScaledVector(R0, s * 0.12), knee = bend(a, ankle, this.leg[0], this.leg[1], pole);
      this.aim(`thigh_${n}`, `calf_${n}`, knee.clone().sub(a), R0, R0); this.aim(`calf_${n}`, `foot_${n}`, ankle.clone().sub(knee), R0, R0);
      this.set(`foot_${n}`, new THREE.Quaternion().setFromAxisAngle(R0, pitch)); if (this.at.has(`ball_${n}`)) this.set(`ball_${n}`, new THREE.Quaternion().setFromAxisAngle(R0, toe));
    });
    // arms
    (['r', 'l'] as const).forEach((n, j) => {
      const s = j ? -1 : 1, m = k.arms[j]; this.set(`clavicle_${n}`, chest); const ui = this.i(`upperarm_${n}`); this.carry(ui); const a = this.p[ui];
      let elbow: THREE.Vector3, hand: THREE.Vector3, palm = 0, wrist = 0;
      if ('swing' in m) {
        const flex = Math.max(0, Math.min(ELBOW, m.swing[1])); wrist = Math.max(-WRIST, Math.min(WRIST, m.swing[2] ?? 0));
        const d = rot(up.clone().negate(), cr, m.swing[0]).addScaledVector(cr, s * (0.13 + (k.wide ?? 0))).normalize(); elbow = a.clone().addScaledVector(d, this.arm[0]);
        hand = elbow.clone().addScaledVector(rot(d, cr, flex).addScaledVector(cr, -s * (0.1 + 0.2 * Math.min(1, flex / 1.5))).normalize(), this.arm[1]);
      } else {
        hand = V(0, m.to[2], m.to[1]).addScaledVector(R0, s * m.to[0]); palm = m.palm ?? 0;
        // the wrist stays behind what the fingers reach
        hand.sub(hand.clone().sub(a).normalize().multiplyScalar(0.06)); elbow = bend(a, hand, this.arm[0], this.arm[1], UP.clone().negate().addScaledVector(R0, s * 0.7).addScaledVector(F0, -0.4));
      }
      const d1 = elbow.clone().sub(a).normalize(), d2 = hand.clone().sub(elbow).normalize(), bent = cap((1 - d1.dot(d2)) * 3), front = cf.clone().lerp(d2, bent), inner = cf.clone().lerp(d1.clone().negate(), bent);
      this.aim(`upperarm_${n}`, `lowerarm_${n}`, d1, F0, front); this.aim(`lowerarm_${n}`, `hand_${n}`, d2, F0, inner);
      const li = this.i(`lowerarm_${n}`), hd = palm ? d2.clone().lerp(V(d2.x * 0.6, Math.max(-0.12, d2.y * 0.25), 1).normalize(), Math.abs(palm) * 0.8).normalize() : wrist ? rot(d2, cr, wrist) : d2.clone();
      { const a1 = d2.angleTo(hd); if (a1 > BACK) hd.copy(d2.clone().lerp(hd, BACK / a1).normalize()); } // no wrist bends further
      // Where the palm looks by itself, and where it should: down on a table, up under a tray
      const p0 = this.palms[j], own = p0.clone().applyQuaternion(this.turned(li)), side = own.clone().multiplyScalar(1 - Math.abs(palm)).addScaledVector(UP, -palm);
      if (palm) { const a1 = own.clone().addScaledVector(d2, -own.dot(d2)).normalize(), b1 = side.clone().addScaledVector(d2, -side.dot(d2)).normalize(), turn = Math.atan2(V().crossVectors(a1, b1).dot(d2), a1.dot(b1)); this.aim(`lowerarm_${n}`, `hand_${n}`, d2, F0, inner, Math.max(-FOREARM, Math.min(FOREARM, turn * 0.55))); }
      this.aim(`hand_${n}`, `middle_01_${n}`, hd, p0, side);
      this.hands[j].copy(this.p[this.i(`hand_${n}`)]).addScaledVector(hd, 0.085);
    });
    this.fingers(k.grip ?? 0.25);
    this.bones.forEach((b, i) => {
      const p = this.parent[i]; if (p < 0) { return; }
      if (b.name === 'pelvis' || b.name === 'spine_03') b.position.copy(this.p[i]).sub(this.p[p]).applyQuaternion(this.q[p].clone().invert()).divideScalar(this.scale(p));
      if (/^(pelvis|spine|neck|head|clavicle|upperarm|lowerarm|hand|thigh|calf|foot|ball)/.test(b.name)) b.quaternion.copy(this.q[p]).invert().multiply(this.q[i]);
    });
  }
  private size = 0;
  private scale(p: number) { if (!this.size) { const c = this.i('spine_01'), q = this.i('pelvis'); this.size = this.rest[c].p.distanceTo(this.rest[q].p) / (this.rest[c].local.length() || 1); } void p; return this.size; }
  /** Points a bone at something, keeping one of its sides towards `side`. */
  private aim(n: string, child: string, dir: THREE.Vector3, side0: THREE.Vector3, side: THREE.Vector3, twist = 0) {
    const i = this.i(n), a = this.rest[i].p, d0 = this.rest[this.i(child)].p.clone().sub(a).normalize(), d1 = dir.clone().normalize();
    const frame = (d: THREE.Vector3, s: THREE.Vector3) => { const x = s.clone().addScaledVector(d, -s.dot(d)); if (x.lengthSq() < 1e-5) x.set(d.y, -d.x, 0.01); x.normalize(); return new THREE.Matrix4().makeBasis(x, d, V().crossVectors(x, d)); };
    const by = new THREE.Quaternion().setFromRotationMatrix(frame(d1, side).multiply(frame(d0, side0).transpose())); if (twist) by.premultiply(new THREE.Quaternion().setFromAxisAngle(d1, twist));
    this.set(n, by);
  }
  private fingers(grip: number) {
    if (Math.abs(grip - this.curl) < 0.02) return;
    this.curl = grip;
    for (const n of ['r', 'l']) {
      const palm = this.r(`hand_${n}`).p, i1 = this.r(`index_01_${n}`).p, p1 = this.r(`pinky_01_${n}`).p, across = p1.clone().sub(i1).normalize(), along = i1.clone().add(p1).multiplyScalar(0.5).sub(palm).normalize();
      const axis = across.multiplyScalar(n === 'r' ? 1 : 1); void along;
      for (const f of [...FINGERS, 'thumb']) for (const k of [1, 2, 3]) {
        const i = this.at.get(`${f}_0${k}_${n}`); if (i === undefined) continue;
        const r = this.rest[i], p = this.rest[this.parent[i]], a = f === 'thumb' ? grip * 0.25 : 0.12 + grip * (k === 1 ? 0.75 : 0.95), by = new THREE.Quaternion().setFromAxisAngle(axis, a * (n === 'r' ? 1 : -1) * CURL);
        // turned in the space of the rest pose, then brought back to the parent's
        this.bones[i].quaternion.copy(p.q).invert().multiply(by).multiply(r.q);
      }
    }
  }
}
const CURL = -1;
function bend(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
  const d = b.clone().sub(a); let n = d.length(); const m = (l1 + l2) * 0.999;
  if (n > m) { b.copy(a).addScaledVector(d, m / n); d.copy(b).sub(a); n = m; }
  const k = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), u = d.divideScalar(n), p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  return a.clone().addScaledVector(u, k).addScaledVector(p, h);
}
