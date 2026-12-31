/** Where the camera wants to be for whoever drives, without anything of the picture itself; src/three/view.ts does that. */
const near = (now: number, to: number, rate: number, dt: number) => now + (to - now) * (1 - Math.exp(-dt * rate));
/** In reverse: metres from the car, how steep it looks down, and how far behind the middle of the car it looks. Upright phones see little to the sides and get more room. */
export const REAR = { far: 11, pitch: 0.68, behind: 2.3, upright: 2 };
/** Phones are small and thumbs and buttons cover the corners: the camera stands farther away and sees more, in metres and degrees. */
export const PHONE = { far: 1.4, wide: 7 };
/** The height the look comes back to by itself: over the car, and from the own eyes. */
export const LEVEL = { behind: 0.21, first: 0.05 };
export class DriveCam {
  /** Reversing on purpose, and how far the camera has gone there: 0 to 1. */
  on = false; back = 0; /** how far it looks into the bend, in radians */ lead = 0; /** 0 to 1: how fast */ fast = 0;
  private since = 0; private still = 0;
  /** v: metres per second, less than 0 in reverse; gas and steer: -1 to 1. A car thrown back by a crash is not reversing. */
  step(v: number, gas: number, steer: number, dt: number) {
    if (v < -0.4 && gas < -0.1) { this.since += dt; this.still = 0; if (this.since > 0.15) this.on = true; }
    else if (v > 0.4) this.stop();
    else if (v > -0.4 && (this.still += dt) > 2.5) this.stop();
    this.back = near(this.back, this.on ? 1 : 0, 4.5, dt); if (!this.on && this.back < 0.002) this.back = 0;
    this.lead = near(this.lead, v > 0 ? steer * 0.2 * Math.min(1, v / 7) : 0, 3, dt);
    this.fast = near(this.fast, Math.max(0, Math.min(1, (v - 7) / 16)), 2, dt);
  }
  private stop() { this.on = false; this.since = this.still = 0; }
  /** Out of the car. */
  reset() { this.stop(); this.back = this.lead = this.fast = 0; }
}
/** Where the two back corners of a car will be after this many metres in reverse, with the wheel held like this. The same turning as drive() in cars.ts. */
export function backwards(x: number, y: number, a: number, steer: number, metres: number): { left: [number, number]; right: [number, number] } {
  const bend = Math.tan(steer * 0.62) / 2.6, n = Math.max(1, Math.ceil(metres / 0.25)), d = metres / n;
  for (let i = 0; i < n; i++) { a -= bend * d; x -= Math.sin(a) * d; y += Math.cos(a) * d; }
  const s = Math.sin(a), c = Math.cos(a), at = (w: number): [number, number] => [x - s * 2.1 + c * w, y + c * 2.1 + s * w]; return { left: at(-0.95), right: at(0.95) };
}
