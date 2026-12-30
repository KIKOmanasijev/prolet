type Edge = { x: number; y: number; dx: number; dy: number; length2: number; radius: number };

/** The player is a disc. Index the actual wall beams once, in eight-metre squares. */
export class Walls {
  private cells = new Map<number, Edge[]>();

  add(x: number, y: number, bx: number, by: number, width: number) {
    const dx = bx - x, dy = by - y, radius = width / 2 + 0.32;
    const edge = { x, y, dx, dy, length2: dx * dx + dy * dy, radius };
    if (!edge.length2) return;
    for (let i = Math.floor((Math.min(x, bx) - radius) / 8); i <= Math.floor((Math.max(x, bx) + radius) / 8); i++) {
      for (let j = Math.floor((Math.min(y, by) - radius) / 8); j <= Math.floor((Math.max(y, by) + radius) / 8); j++) {
        const key = i + j * 65536, edges = this.cells.get(key) ?? [];
        edges.push(edge);
        this.cells.set(key, edges);
      }
    }
  }

  slide(ox: number, oy: number, x: number, y: number) {
    // A boosted run can move 70 cm in one frame, beyond the centre of a beam.
    if ((x - ox) ** 2 + (y - oy) ** 2 > 0.25) {
      const half = this.step(ox, oy, (x + ox) / 2, (y + oy) / 2);
      if (half.x === (x + ox) / 2 && half.y === (y + oy) / 2) return this.step(half.x, half.y, x, y);
      return this.step(half.x, half.y, half.x + (x - ox) / 2, half.y + (y - oy) / 2);
    }
    return this.step(ox, oy, x, y);
  }

  private step(ox: number, oy: number, x: number, y: number) {
    // Remove the inward part of a step, keeping movement along the wall.
    for (let pass = 0; pass < 3; pass++) {
      const edges = this.cells.get(Math.floor(x / 8) + Math.floor(y / 8) * 65536);
      if (!edges) break;
      let changed = false;
      for (const e of edges) {
        const t = Math.max(0, Math.min(1, ((x - e.x) * e.dx + (y - e.y) * e.dy) / e.length2));
        const ax = e.x + t * e.dx, ay = e.y + t * e.dy;
        let nx = x - ax, ny = y - ay;
        if (nx * nx + ny * ny >= e.radius * e.radius) continue;
        // If already overlapping, stay on the starting side.
        if (nx * (ox - ax) + ny * (oy - ay) <= 0) {
          nx = ox - ax; ny = oy - ay;
          if (!nx && !ny) { nx = e.dy; ny = -e.dx; }
        }
        const scale = (e.radius + 0.00001) / Math.hypot(nx, ny);
        x = ax + nx * scale; y = ay + ny * scale;
        changed = true;
      }
      if (!changed) break;
    }
    return { x, y };
  }
}

export class Impact {
  private last = -Infinity;
  private start = -Infinity;
  private strength = 0;
  hit(now: number, speed: number) {
    if (now - this.last > 150 && now - this.start > 350 && speed > 1) {
      this.start = now;
      this.strength = Math.min(1, speed / 6);
    }
    this.last = now;
  }
  recoil(now: number) {
    const t = (now - this.start) / 260;
    return t > 0 && t < 1 ? this.strength * Math.sin(Math.PI * t) * (1 - t) * 1.7 : 0;
  }
}
