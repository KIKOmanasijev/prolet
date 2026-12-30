/** Training in Premium Gym: stepping onto a machine, and where whoever trains is drawn. How they move is in three/gym-moves.ts, who may is in server/gym.ts. */
import { KINDS, machineAt, MACHINES, spotOf, upAt } from '../shared/gym.js';
import type { ClientMsg, Player } from '../shared/protocol.js';
import { isPig } from '../shared/look.js';
import type { Actor } from './render.js';
import './gym.css';

/** What this needs from the page; see Page in friends.ts. */
export interface Hall { me: Pick<Player, 'x' | 'y' | 'dir' | 'table'> & { car: number | null }; id(): string; others: Map<string, Player>; touch: boolean; send(m: ClientMsg): void; here(): void; still(): void }
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export class Gym {
  /** since when I see them there, by this clock */ private seen = new Map<string, { n: number; at: number }>();
  private box = document.createElement('button'); private shown = ''; private since = 0; private does: (() => void) | null = null;
  constructor(hud: HTMLElement, private f: Hall) {
    this.box.id = 'gym'; this.box.type = 'button'; this.box.hidden = true; this.box.innerHTML = '<strong></strong><small></small>'; hud.append(this.box);
    this.box.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.does?.(); });
  }
  private get mine() { return this.f.others.get(this.f.id())?.train; }
  /** The free machine I stand at, or -1. */
  private free() { const { me } = this.f, p = this.f.others.get(this.f.id()); if (!p || p.job || p.leash || me.table !== null || me.car !== null) return -1; const taken = new Set([...this.f.others.values()].map((q) => q.train?.[0])); return machineAt(me.x, me.y, (n) => !taken.has(n)); }
  /** What E does. With somebody in front of me it is about them. */
  use(met: boolean): { label: string; x: number; y: number; run: () => void } | null {
    const { me } = this.f, at = { x: me.x, y: me.y - 1.4 }; if (this.mine) return { label: 'Заврши', ...at, run: () => this.leave() };
    const n = met ? -1 : this.free(); return n < 0 ? null : { label: KINDS[MACHINES[n].k], ...at, run: () => { this.f.still(); this.f.here(); this.f.send({ t: 'train', n }); } };
  }
  private leave() { if (!this.mine) return; this.f.send({ t: 'train', n: -1 }); delete this.f.others.get(this.f.id())!.train; }
  reset() { this.seen.clear(); this.box.hidden = true; }
  /** I stay where I am while I train; false when I do not. Walking off ends it. */
  step(dx: number, dy: number, now: number): boolean {
    if (!this.mine) { this.since = 0; return false; } this.since ||= now;
    if (Math.hypot(dx, dy) > 0.3 && now - this.since > 500) { this.leave(); return false; } return true;
  }
  /** Every picture: puts them onto their machines. `flat`: the map has no joints. */
  dress(actors: Actor[], now: number, flat: boolean, met: boolean) {
    const u = this.use(met), text = u ? u.label + (this.f.touch ? 'Допри тука' : this.mine ? 'Притисни E или тргни' : 'Притисни E') : ''; this.does = u?.run ?? null;
    if (text !== this.shown) { this.shown = text; this.box.hidden = !u; if (u) { this.box.querySelector('strong')!.textContent = u.label; this.box.querySelector('small')!.textContent = text.slice(u.label.length); } }
    for (const a of actors) {
      const n = this.f.others.get(a.id)?.train?.[0]; if (n === undefined || !MACHINES[n] || a.seat) { this.seen.delete(a.id); continue; }
      let s = this.seen.get(a.id); if (s?.n !== n) this.seen.set(a.id, (s = { n, at: now }));
      const t = (now - s.at) / 1000, q = spotOf(n), k = smooth(t / 0.5), go = Math.max(0, t - 0.5); a.x += (q.x - a.x) * k; a.y += (q.y - a.y) * k; a.angle = q.angle; a.heading = ((Math.round(q.angle / (Math.PI / 4)) + 16) % 8) as Actor['heading'];
      a.speed = 0; a.leap = undefined; a.anim = 'idle'; a.cup = null; a.holds = null; if (k < 0.7) continue;
      if (flat || isPig(a.outfit.look)) { if (MACHINES[n].k === 'run') { a.anim = 'run'; a.frame = Math.floor(go * 10) % 8; } a.air = upAt(n, 0); continue; }
      a.air = upAt(n, go); a.act = { k: 'train', t: go, side: 0, v: [n, 0] }; a.raise = a.act;
    }
  }
}
