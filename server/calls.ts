/** Who rings whom, and who talks with whom on the phone. One call per person. */
import { RINGS, type Over, type PhoneTold } from '../shared/calls.js';

export interface Exchange {
  now(): number;
  /** the name of somebody whose browser is connected right now */ name(id: string): string | undefined;
  /** one of them blocked the other: then nobody is there */ apart?(a: string, b: string): boolean;
  tell(id: string, m: PhoneTold): void;
  /** they talk with this one from now on, or with nobody */ talks(id: string, to: string | undefined): void;
  /** nobody picked up: may they leave a message? The name when they are not in town but asleep. */ mail(from: string, to: string): string | undefined;
}
interface Line { from: string; to: string; names: Record<string, string>; at: number; on: boolean }

export class Calls {
  private lines = new Map<string, Line>(); // both ends know the same line
  constructor(private x: Exchange) {}

  /** Whom they talk with right now. */
  with(id: string) { const l = this.lines.get(id); return l?.on ? this.other(l, id) : undefined; }
  private other(l: Line, id: string) { return l.from === id ? l.to : l.from; }
  private state(l: Line, id: string) { const o = this.other(l, id); this.x.tell(id, { t: 'phone', is: l.on ? 'on' : l.from === id ? 'calling' : 'ringing', id: o, name: l.names[o], ms: this.x.now() - l.at }); }
  private close(l: Line, why: (id: string) => Over) {
    for (const id of [l.from, l.to]) { this.lines.delete(id); if (l.on) this.x.talks(id, undefined); const o = this.other(l, id), w = why(id), mail = !l.on && id === l.from && w !== 'ended' && this.x.mail(id, o) !== undefined; this.x.tell(id, { t: 'phone', is: 'over', id: o, name: l.names[o], why: w, ...(mail && { mail }) }); }
  }
  call(from: string, to: unknown) {
    if (typeof to !== 'string' || to === from || this.lines.has(from)) return;
    const a = this.x.name(from), b = this.x.apart?.(from, to) ? undefined : this.x.name(to); if (!a) return;
    if (!b || this.lines.has(to)) { const mail = this.x.mail(from, to); return this.x.tell(from, { t: 'phone', is: 'over', id: to, name: b ?? mail ?? '', why: b ? 'busy' : 'gone', ...(mail !== undefined && { mail: true }) }); }
    const l: Line = { from, to, names: { [from]: a, [to]: b }, at: this.x.now(), on: false };
    this.lines.set(from, l); this.lines.set(to, l); this.state(l, from); this.state(l, to);
  }
  answer(id: string) {
    const l = this.lines.get(id); if (!l || l.on || l.to !== id) return;
    l.on = true; l.at = this.x.now();
    this.x.talks(l.from, l.to); this.x.talks(l.to, l.from); this.state(l, l.from); this.state(l, l.to);
  }
  /** Hangs up, does not take the call, or stops ringing. */
  end(id: string) {
    const l = this.lines.get(id); if (!l) return;
    this.close(l, (who) => (l.on || who === id ? 'ended' : l.to === id ? 'declined' : 'missed'));
  }
  left(id: string) { const l = this.lines.get(id); if (l) this.close(l, (who) => (who === l.to && !l.on ? 'missed' : 'gone')); }
  /** Their browser is back after a short break. */
  back(id: string) { const l = this.lines.get(id); if (l) this.state(l, id); }
  tick() { const t = this.x.now(); for (const l of new Set(this.lines.values())) if (!l.on && t - l.at >= RINGS) this.close(l, () => 'missed'); }
}
