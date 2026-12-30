/** The football as on television: a camera on the long side that follows the ball, and the goal once more, slowly, from close by. */
import { AFTER_GOAL, CHEER, FIELD, MID, type Team } from '../shared/football.js';
import type { Actor } from './render.js';

/** Where the camera is and what it looks at: x, metres over the ground, y. */
export interface Shot { eye: [number, number, number]; look: [number, number, number]; fov: number }
type Was = Pick<Actor, 'x' | 'y' | 'anim' | 'frame' | 'heading' | 'angle' | 'phase' | 'speed' | 'raise' | 'air' | 'leap'>;
interface Frame { at: number; who: Map<string, Was>; ball: [number, number, number]; boards: [number | null, number | null] }
const cap = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), KEEP = 4500, FROM = 1900, PAST = 420, LONG = AFTER_GOAL - CHEER - 150;

export class Television {
  private frames: Frame[] = []; private goalAt = -Infinity; private at: { x: number; y: number; far: number } | null = null; private i = 0;
  /** Behind the southern wire, high enough to look over it. */
  live(me: { x: number; y: number }, ball: { x: number; y: number }, dt: number, team: Team): Shot {
    // Some way ahead, to where the attack goes; more so to the right, where the score and the map cover the edge
    const x = Math.min(me.x * 0.45 + ball.x * 0.55 + (team === 1 ? 5 : -2), FIELD.x1 + 0.5), y = me.y * 0.45 + ball.y * 0.55, far = Math.hypot((me.x - ball.x) * 0.6, me.y - ball.y), was = this.at, k = was ? 1 - Math.exp(-dt * 3.6) : 1, q = (this.at = { x: (was?.x ?? x) + (x - (was?.x ?? x)) * k, y: (was?.y ?? y) + (y - (was?.y ?? y)) * k, far: (was?.far ?? far) + (far - (was?.far ?? far)) * k * 0.6 });
    const eye: Shot['eye'] = [cap(MID.x + (q.x - MID.x) * 0.88, FIELD.x0 + 16, FIELD.x1 - 5), 10.5, FIELD.y1 + 4.4], look: Shot['look'] = [q.x, 0.7, cap(q.y, FIELD.y0 + 3, FIELD.y1 - 3.5)], d = Math.hypot(eye[0] - look[0], eye[1] - look[1], eye[2] - look[2]);
    return { eye, look, fov: cap((360 / Math.PI) * Math.atan(Math.max(6, 4.4 + q.far * 0.6) / d), 20, 64) };
  }
  cut() { this.at = null; }
  goal(now: number) { this.goalAt = now; this.i = 0; }
  /** Is the goal shown again at the moment? */
  again(now: number) { const t = now - this.goalAt; return t > CHEER && t < CHEER + LONG && this.frames.length > 20; }
  record(now: number, actors: Actor[], ball: [number, number, number], boards: Frame['boards'], near: (a: Actor) => boolean) {
    if (now > this.goalAt + PAST && now < this.goalAt + AFTER_GOAL) return; const who = new Map<string, Was>();
    for (const a of actors) if (near(a)) who.set(a.id, { x: a.x, y: a.y, anim: a.anim, frame: a.frame, heading: a.heading, angle: a.angle, phase: a.phase, speed: a.speed, raise: typeof a.raise === 'object' ? { ...a.raise } : a.raise, air: a.air, leap: a.leap });
    this.frames.push({ at: now, who, ball, boards }); while (this.frames.length && this.frames[0].at < now - KEEP) this.frames.shift();
  }
  /** Puts everybody where they were then. */
  play(now: number, actors: Actor[]): { shot: Shot; ball: [number, number, number]; boards: Frame['boards'] } | null {
    const f = this.frames, t = this.goalAt - FROM + ((now - this.goalAt - CHEER) / LONG) * (FROM + PAST); while (this.i < f.length - 2 && f[this.i + 1].at <= t) this.i++;
    const a = f[this.i], b = f[this.i + 1]; if (!a || !b) return null; const k = cap((t - a.at) / (b.at - a.at || 1), 0, 1), mix = (p: number, q: number) => p + (q - p) * k;
    for (const w of actors) { const p = a.who.get(w.id), q = b.who.get(w.id); if (p) Object.assign(w, p, q && Math.hypot(q.x - p.x, q.y - p.y) < 1.5 ? { x: mix(p.x, q.x), y: mix(p.y, q.y) } : {}); }
    const ball: [number, number, number] = [mix(a.ball[0], b.ball[0]), mix(a.ball[1], b.ball[1]), mix(a.ball[2], b.ball[2])], end = f.at(-1)!.ball, d = end[0] > MID.x ? 1 : -1, gx = d > 0 ? FIELD.x1 : FIELD.x0;
    this.at = null; return { ball, boards: a.boards, shot: { eye: [gx - d * 6.5, 2.3, MID.y + 8.2], look: [ball[0] * 0.62 + (gx - d * 2) * 0.38, 0.6 + ball[2] * 0.5, ball[1] * 0.75 + MID.y * 0.25], fov: 50 } };
  }
}
