/**
 * What a body does with its weight. It leans into speeding up and into curves and back when it brakes, the head and the chest turn before
 * the hips do, and whoever stands keeps both feet where they are on the ground until one of them has to take a step.
 * All of it follows from where the body is from one picture to the next, so it is the same for everybody.
 */
import type { Actor } from '../render.js';
import type { Foot, Pose } from './pose.js';

const cap = (v: number, m: number) => Math.max(-m, Math.min(m, v)), ease = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const round = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Metres and radians a foot may be away from where it would like to stand, and how much a step takes: s, and s for every metre. */
const OFF = 0.07, TURNED = 0.42, STEP = 0.19, FAR = 0.16;
interface Stood { x: number; z: number; yaw: number; h: number; pitch: number; /** on its way since; -1: it stands */ t: number; long: number; from: [number, number, number, number] }

export class Carriage {
  private x = NaN; private z = 0; private vx = 0; private vz = 0; private lean = 0; private bank = 0; private look = 0; private on = 0; private feet: [Stood, Stood] | null = null; private yaw = [0, 0];

  move(p: Pose, a: Pick<Actor, 'x' | 'y' | 'anim' | 'seat' | 'leap' | 'raise' | 'asleep' | 'reaction' | 'stumble'>, angle: number, aim: number, dt: number): Pose {
    const s = Math.sin(angle), c = Math.cos(angle), far = Math.hypot(a.x - this.x, a.y - this.z), free = !a.seat && a.leap === undefined && !a.asleep && !p.seated;
    if (!(far < 1.5) || dt <= 0) { if (!(far < 1.5)) { this.vx = this.vz = this.lean = this.bank = this.look = this.on = 0; this.feet = null; } this.x = a.x; this.z = a.y; if (dt <= 0 || !(far < 1.5)) return p; }
    // The push of the ground: forwards, and to the right
    const k = 1 - Math.exp(-dt * 14), ux = (a.x - this.x) / dt, uz = (a.y - this.z) / dt, ox = this.vx, oz = this.vz; this.x = a.x; this.z = a.y; this.vx += (ux - ox) * k; this.vz += (uz - oz) * k;
    const ax = (this.vx - ox) / dt, az = (this.vz - oz) / dt, ahead = ax * s + az * c, right = -ax * c + az * s, soft = 1 - Math.exp(-dt * 9), quick = 1 - Math.exp(-dt * 12);
    this.lean += ((free ? cap(ahead * 0.021, ahead > 0 ? 0.24 : 0.2) : 0) - this.lean) * soft; this.bank += ((free ? cap(right * 0.017, 0.24) : 0) - this.bank) * soft; this.look += ((free ? cap(round(aim - angle), 1.2) : 0) - this.look) * quick;
    const { lean, bank, look } = this, brake = Math.max(0, -lean);
    let feet = p.feet.map((f, i) => [f[0] + (i ? 1 : -1) * bank * 0.2, f[1] - lean * (lean > 0 ? 0.35 : 0.75), ...f.slice(2)] as unknown as Foot) as Pose['feet'];
    const stands = free && a.anim === 'idle' && a.raise === undefined && !a.reaction && !a.stumble; feet = this.stand(feet, stands, s, c, angle, dt);
    return { ...p, hip: p.hip - brake * 0.3 - Math.abs(bank) * 0.1, lean: (p.lean ?? 0) + lean, back: (p.back ?? 0) + brake * 0.25, sway: (p.sway ?? 0) + bank * 0.4, roll: (p.roll ?? 0) - bank, list: (p.list ?? 0) - bank * 0.6, twist: (p.twist ?? 0) + look * 0.3, turn: (p.turn ?? 0) + look * 0.55, ...((this.yaw[0] || this.yaw[1]) && { yaw: this.yaw as [number, number] }), feet };
  }

  /** Both feet stay on their spots; the one that is further off goes first, the other one waits for it. */
  private stand(want: Pose['feet'], stands: boolean, s: number, c: number, angle: number, dt: number): Pose['feet'] {
    const at = (f: Foot, i: number): [number, number] => { const q = i ? -f[0] : f[0]; return [this.x - c * q + s * f[1], this.z + s * q + c * f[1]]; };
    if (!stands) { this.on = Math.max(0, this.on - dt / 0.14); if (!this.on || !this.feet) { this.last = want; this.feet = null; this.yaw = [0, 0]; return want; } }
    else { this.on = 1; this.feet ??= (this.last ?? want).map((f, i) => { const [x, z] = at(f, i); return { x, z, yaw: angle, h: f[2], pitch: f[3], t: -1, long: 0, from: [x, z, angle, f[2]] }; }) as [Stood, Stood]; }
    const all = this.feet!, off = all.map((f, i) => { const [x, z] = at(want[i], i), d = Math.hypot(x - f.x, z - f.z); return { x, z, d, need: Math.max(d / OFF, Math.abs(round(angle - f.yaw)) / TURNED, f.h > 0.012 ? 3 : 0) }; });
    if (stands && all.every((f) => f.t < 0)) { const i = off[1].need > off[0].need ? 1 : 0; if (off[i].need > 1) { const f = all[i]; f.t = 0; f.long = STEP + Math.min(0.6, off[i].d) * FAR; f.from = [f.x, f.z, f.yaw, f.h]; } }
    all.forEach((f, i) => {
      if (f.t < 0) { f.pitch += (0 - f.pitch) * (1 - Math.exp(-dt * 14)); return; } f.t += dt / f.long; const e = ease(f.t), up = Math.sin(Math.PI * Math.min(1, f.t)), d = Math.hypot(off[i].x - f.from[0], off[i].z - f.from[1]);
      f.x = mix(f.from[0], off[i].x, e); f.z = mix(f.from[1], off[i].z, e); f.yaw = f.from[2] + round(angle - f.from[2]) * e; f.h = mix(f.from[3], 0, e) + (0.035 + Math.min(0.05, d * 0.12)) * up; f.pitch = -0.32 * up * (1 - f.t); if (f.t >= 1) { f.t = -1; f.h = f.pitch = 0; }
    });
    const w = ease(this.on); this.yaw = all.map((f) => round(f.yaw - angle) * w);
    const out = all.map((f, i) => { const dx = f.x - this.x, dz = f.z - this.z, q = -dx * c + dz * s, b = want[i]; return [mix(b[0], i ? -q : q, w), mix(b[1], dx * s + dz * c, w), mix(b[2], f.h, w), mix(b[3], f.pitch, w), ...(b.length > 4 ? [mix(b[4], f.pitch, w)] : [])] as unknown as Foot; }) as Pose['feet'];
    return out;
  }
  private last: Pose['feet'] | null = null;
}
