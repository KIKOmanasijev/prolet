/** When the shadows have to be drawn again. A thing that moved since then stands in its own old shadow, and flickers. */
type Mover = { id: string | number; x: number; y: number; /** off the ground */ air?: number };
/** Metres somebody may move before it shows; less than a texel of the shadow map. */
export const STEP = 0.01;

export class Shade {
  private was = new Map<string, [number, number, number]>(); private rest = 0;
  /** Call once per picture. movers: whatever throws a shadow near x, z, up to `far` metres; every: how many pictures it may last while they all stand. */
  due(movers: Iterable<Mover>[], x: number, z: number, far: number, every: number) {
    const now = new Map<string, [number, number, number]>(); let moved = false;
    movers.forEach((list, k) => { for (const m of list) {
      if (Math.hypot(m.x - x, m.y - z) > far) continue;
      const key = `${k}:${m.id}`, a = this.was.get(key); now.set(key, [m.x, m.y, m.air ?? 0]);
      if (!a || Math.hypot(m.x - a[0], m.y - a[1], (m.air ?? 0) - a[2]) > STEP) moved = true;
    } });
    if (!moved && ++this.rest < every) return false; // places stay those of the last drawing, so slow walks add up
    this.rest = 0; this.was = now; return true;
  }
}
