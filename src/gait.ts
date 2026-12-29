/**
 * How people walk and run, from measurements of real ones:
 * - walking: step length / cadence stays the same at every speed, 0.0065 m per step/min (the "walk ratio"); a foot is down for about 60% of a cycle
 * - running: 75 + 3 v strides a minute (v in m/s); the foot is down for 40% of a cycle or less, the faster the less
 * - the knee bends about 20 degrees after the heel lands and 60 while the leg swings; when running 95 to 120
 * - the pelvis turns with the leg in front, the chest against it, and the head stays still
 * A cycle runs from 0, the right heel lands, to 1, when it lands again.
 */
const TAU = Math.PI * 2, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Gait { /** metres in one cycle, two steps */ stride: number; /** part of the cycle a foot is on the ground */ duty: number; /** strides per second */ rate: number; /** how far the knee bends in the air */ knee: number; /** how much higher the thigh is lifted on its way forwards */ lift: number; /** how far the body goes up and down, each way */ bob: number; lean: number; pelvis: number; list: number; chest: number; sway: number; /** half the width between the feet */ width: number; shoulder: number; shoulderAt: number; elbow: number; elbowBy: number; /** foot when it lands and when it leaves the ground */ land: number; leave: number }
export function gait(v: number, running: boolean): Gait {
  if (running) {
    v = clamp(v, 2, 10);
    const rate = (75 + 3 * v) / 60 * 1.04, stride = v / rate, ground = clamp(0.72 + 0.02 * (v - 3), 0.6, 0.82), u = clamp((v - 3) / 5, 0, 1);
    return { stride, duty: ground / stride, rate, knee: mix(1.65, 2.1, u), lift: mix(0.2, 0.42, u), bob: 0.04, lean: mix(0.11, 0.19, u), pelvis: 0.11, list: 0.05, chest: mix(0.17, 0.24, u), sway: 0.008, width: 0.035, shoulder: mix(0.52, 0.8, u), shoulderAt: -0.12, elbow: mix(1.5, 1.62, u), elbowBy: 0.24, land: 0.09, leave: -1.05 };
  }
  v = clamp(v, 0.3, 3);
  const stride = 2 * Math.sqrt(0.39 * v), fast = v - 1.2;
  return { stride, duty: clamp(0.62 - 0.06 * fast, 0.56, 0.66), rate: v / stride, knee: 1.08, lift: 0.04, bob: clamp(0.012 + 0.0145 * v, 0.01, 0.044), lean: clamp(0.03 + 0.025 * fast, 0.01, 0.08), pelvis: clamp(0.075 + 0.03 * fast, 0.03, 0.12), list: 0.05, chest: clamp(0.07 + 0.03 * fast, 0.03, 0.13), sway: 0.02, width: 0.058, shoulder: clamp(0.27 + 0.13 * fast, 0.1, 0.44), shoulderAt: -0.02, elbow: 0.32, elbowBy: 0.17, land: clamp(0.3 + 0.05 * fast, 0.2, 0.38), leave: -0.95 };
}
export const strideOf = (v: number, running: boolean) => gait(v, running).stride;

/** Lengths of a leg: thigh, shin, ankle over the ground; how far the ball of the foot is in front of the ankle and the heel behind it; half the width of the hips. */
export interface Legs { thigh: number; shin: number; ankle: number; ball: number; heel: number; hip: number }
export const LEGS: Legs = { thigh: 0.435, shin: 0.441, ankle: 0.073, ball: 0.13, heel: 0.05, hip: 0.11 };
/** forward and height of the ankle from the spot on the ground under the hips, turn of the foot (toes up is more), turn of the toes */
export interface Step { z: number; y: number; pitch: number; toe: number; down: boolean }

/** From a to b, starting and ending with the given slopes. The old speed fades within a part w of the way, so a fast start does not throw a leg too far. */
const fade = (t: number, w: number) => (t < w ? t * (1 - t / w) ** 2 : 0);
const curve = (t: number, a: number, b: number, sa: number, sb: number, w = 0.4) => mix(a, b, t * t * (3 - 2 * t)) + sa * fade(t, w) - sb * fade(1 - t, w);
const soft = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** One speed, one pair of legs. Everything about a foot follows from the time in the cycle. */
export class Walker {
  readonly g: Gait; private high = 0; private off: { a: number; k: number; p: number; da: number; dk: number; dp: number }; private on: Walker['off'];
  constructor(readonly speed: number, readonly running: boolean, readonly legs: Legs = LEGS) {
    this.g = gait(speed, running);
    // As high as the legs reach at every moment a foot is on the ground
    const reach = (legs.thigh + legs.shin) * (running ? 0.972 : 0.987); let high = 9;
    for (let i = 0; i <= 40; i++) { const t = (i / 40) * this.g.duty, f = this.ground(i / 40), dz = f.z - this.hipZ(t); high = Math.min(high, f.y + Math.sqrt(Math.max(0.01, reach * reach - dz * dz)) - this.bob(t) - this.tilt(t)); }
    this.high = Math.min(high, (legs.thigh + legs.shin) * 0.985 + legs.ankle - this.g.bob);
    const e = 0.002, d = this.g.duty, at = (t: number) => { const f = this.ground(t / d), [a, k] = this.bend(t, f.z, f.y); return { a, k, p: f.pitch }; }, ends = (t: number, s: number) => { const p = at(t), q = at(t + e * s), w = (1 - d) / (e * s); return { ...p, da: (q.a - p.a) * w, dk: (q.k - p.k) * w, dp: (q.p - p.p) * w }; };
    this.off = ends(d, -1); this.on = ends(0, 1);
  }
  /** The body is lowest just after a heel lands when walking, and in the middle of the step when running. */
  private bob(t: number) { return -this.g.bob * Math.cos(2 * TAU * (t - (this.running ? this.g.duty / 2 : 0.025))); }
  /** Height of the middle of the hips. */
  hip(t: number) { return this.high + this.bob(t); }
  /** The hip on this side goes ahead with its leg, and up while it carries. */
  yaw(t: number) { return this.g.pelvis * Math.cos(TAU * t); }
  list(t: number) { return this.g.list * Math.sin(TAU * t + 0.63); }
  private hipZ(t: number) { return this.legs.hip * Math.sin(this.yaw(t)); }
  private tilt(t: number) { return this.legs.hip * Math.sin(this.list(t)); }

  /** A foot on the ground, k from 0, landing, to 1, leaving. The spot it stands on moves back exactly as fast as the body moves on: first the heel, then the whole foot, then the ball stays where it is. */
  private ground(k: number): Step {
    const { g, legs: l } = this, far = g.duty * g.stride, flat = far * (this.running ? 0.45 : 0.46) - far * k, down = this.running ? 0.18 : 0.27, up = this.running ? 0.42 : 0.55;
    const pitch = k < down ? g.land * (1 - k / down) ** 1.7 : k > up ? g.leave * ((k - up) / (1 - up)) ** 1.7 : 0, s = Math.sin(pitch), c = Math.cos(pitch), arm = pitch > 0 ? l.heel : -l.ball;
    return { z: flat - arm + arm * c - l.ankle * s, y: arm * s + l.ankle * c, pitch, toe: Math.max(0, pitch), down: true };
  }
  /** Angles of the thigh (forward is more) and the knee that put the ankle there. */
  private bend(t: number, z: number, y: number): [number, number] {
    const { thigh: a, shin: b } = this.legs, dz = z - this.hipZ(t), dy = y - this.hip(t) - this.tilt(t), d = clamp(Math.hypot(dz, dy), 0.1, (a + b) * 0.9995);
    return [Math.atan2(dz, -dy) + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))];
  }
  /** The foot at a time of its own cycle. In the air the hip swings the thigh, the shin follows, and only then we see where the foot is. */
  foot(t: number): Step {
    t = ((t % 1) + 1) % 1; const { g, legs: l, off, on } = this;
    if (t <= g.duty) return this.ground(t / g.duty);
    const s = (t - g.duty) / (1 - g.duty), top = this.running ? 0.38 : 0.36, thigh = curve(s, off.a, on.a, off.da, on.da, this.running ? 0.3 : 0.45) + g.lift * Math.sin(Math.PI * s ** 1.5) ** 2, knee = s < top ? curve(s / top, off.k, g.knee, off.dk * top, 0) : curve((s - top) / (1 - top), g.knee, on.k, 0, on.dk * (1 - top));
    const half = 0.5, level = this.running ? -0.25 : 0.02, tilt = (on.p - level) * 1.1, pitch = s < half ? curve(s / half, off.p, level, off.dp * half, tilt * half) : curve((s - half) / (1 - half), level, on.p, tilt * (1 - half), on.dp * (1 - half));
    let y = this.hip(t) + this.tilt(t) - l.thigh * Math.cos(thigh) - l.shin * Math.cos(thigh - knee); const z = this.hipZ(t) + l.thigh * Math.sin(thigh) + l.shin * Math.sin(thigh - knee);
    // Toes and heel never go through the ground
    const low = Math.min(-l.ball * -Math.sin(pitch), l.heel * -Math.sin(pitch)) - l.ankle * Math.cos(pitch) + y, up = Math.sin(Math.PI * s), room = 0.014 * up; y += (room - low + Math.hypot(room - low, 0.045 * up)) / 2;
    return { z, y, pitch, toe: pitch * soft(s / 0.4), down: false };
  }
}
const made = new Map<string, Walker>();
/** The same walker for everybody with these legs at about this speed. */
export function walker(v: number, running: boolean, legs: Legs = LEGS) {
  const q = Math.round(clamp(v, 0.3, 10) * 20) / 20, k = `${q}${running}${legs.thigh.toFixed(3)}`; let w = made.get(k); if (!w) { if (made.size > 600) made.clear(); made.set(k, (w = new Walker(q, running, legs))); } return w;
}
