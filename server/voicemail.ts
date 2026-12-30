/** What people said when nobody picked up. Only the one it is for can hear it; it goes away when they delete it, or after two weeks. */
import { randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { LINE, LONGEST, PIECE_TEXT, SHORTEST, type Voicemail } from '../shared/calls.js';

interface Kept extends Voicemail { to: string }
/** Somebody may leave a message, or is speaking right now. */
interface Tape { to: string; until: number; parts: Buffer[]; size: number }

const KEEP = 14 * 86_400_000, IN_ALL = 300, EACH = 10, FROM_ONE = 3, OFFER = 45_000, HOUR = 3_600_000, PER_HOUR = 12;
const NUMBER = /^[\w-]{16}$/;

export class Mailbox {
  private all = new Map<string, Kept>(); private sounds = new Map<string, Buffer>(); private tapes = new Map<string, Tape>(); private often = new Map<string, number[]>();
  private broken = false;

  constructor(private dir?: string, private now: () => number = Date.now) {
    if (!dir) return;
    try {
      mkdirSync(dir, { recursive: true, mode: 0o700 }); const files = readdirSync(dir);
      if (files.includes('list.json')) for (const m of JSON.parse(readFileSync(`${dir}/list.json`, 'utf8')) as Kept[]) if (NUMBER.test(m.n) && files.includes(m.n)) this.all.set(m.n, m);
      for (const f of files) if (NUMBER.test(f) && !this.all.has(f)) unlinkSync(`${dir}/${f}`); // nobody's any more
    } catch (e) { this.broken = true; console.warn('voicemail', (e as Error).message); }
  }

  /** Newest first. */
  of(to: string): Voicemail[] { const t = this.now(); return [...this.all.values()].filter((m) => m.to === to && t - m.at < KEEP).sort((a, b) => b.at - a.at).map(({ to: _, ...m }) => m); }

  /** Nobody picked up. False: no room for one more, or this one has said enough. */
  offer(from: string, to: string) {
    this.tapes.delete(from); const t = this.now(), fresh = this.of(to).filter((m) => !m.heard), often = (this.often.get(from) ?? []).filter((x) => t - x < HOUR); if (often.length) this.often.set(from, often); else this.often.delete(from);
    if (this.broken || fresh.length >= EACH || fresh.filter((m) => m.id === from).length >= FROM_ONE || often.length >= PER_HOUR) return false;
    this.tapes.set(from, { to, until: t + OFFER, parts: [], size: 0 }); return true;
  }
  never(from: string) { this.tapes.delete(from); }
  /** One more piece. What comes back after the last one: whom it is for, or null when it is not kept; otherwise nothing. */
  leave(from: string, name: string, b: unknown, last: boolean): string | null | undefined {
    const tape = this.tapes.get(from), t = this.now(); if (!tape) return last ? null : undefined;
    const ok = typeof b === 'string' && b.length <= PIECE_TEXT && /^[A-Za-z0-9+/]*={0,2}$/.test(b), part = ok ? Buffer.from(b, 'base64') : null;
    if (!part || t > tape.until || tape.size + part.length > LINE * (LONGEST + 1)) { this.tapes.delete(from); return null; }
    if (part.length) { tape.parts.push(part); tape.size += part.length; }
    if (!last) return undefined;
    this.tapes.delete(from); if (tape.size < LINE * SHORTEST) return null;
    const sound = Buffer.concat(tape.parts), n = randomBytes(12).toString('base64url');
    if (this.dir) { try { writeFileSync(`${this.dir}/${n}`, sound, { mode: 0o600 }); } catch (e) { console.warn('voicemail', (e as Error).message); return null; } } else this.sounds.set(n, sound);
    this.all.set(n, { n, to: tape.to, id: from, name, at: t, ms: Math.round((sound.length / LINE) * 1000), heard: false });
    this.often.set(from, [...(this.often.get(from) ?? []), t]);
    const mine = this.of(tape.to); if (mine.length > EACH) this.away([...mine].reverse().find((m) => m.heard)?.n ?? mine[mine.length - 1].n);
    if (this.all.size > IN_ALL) this.away([...this.all.values()].sort((a, b) => a.at - b.at)[0].n);
    this.save(); return tape.to;
  }
  /** The sound, only for the one it was left for. */
  hear(to: string, n: unknown): string | null {
    const m = this.mine(to, n); if (!m) return null;
    try { const b = (this.dir ? readFileSync(`${this.dir}/${m.n}`) : this.sounds.get(m.n)!).toString('base64'); if (!m.heard) { m.heard = true; this.save(); } return b; } catch (e) { console.warn('voicemail', (e as Error).message); this.away(m.n); this.save(); return null; }
  }
  drop(to: string, n: unknown) { const m = this.mine(to, n); if (!m) return false; this.away(m.n); this.save(); return true; }
  /** A guest has an account now, and takes their messages along. */
  moved(from: string, to: string) { let any = false; for (const m of this.all.values()) if (m.to === from) { m.to = to; any = true; } if (any) this.save(); }
  /** Everything for this one and from this one. */
  erase(id: string) { this.tapes.delete(id); this.often.delete(id); let any = false; for (const m of [...this.all.values()]) if (m.to === id || m.id === id) { this.away(m.n); any = true; } if (any) this.save(); }
  tick() {
    const t = this.now(); let any = false;
    for (const m of [...this.all.values()]) if (t - m.at >= KEEP) { this.away(m.n); any = true; }
    for (const [k, x] of this.tapes) if (t > x.until) this.tapes.delete(k);
    if (any) this.save();
  }

  private mine(to: string, n: unknown) { const m = typeof n === 'string' ? this.all.get(n) : undefined; return m?.to === to ? m : undefined; }
  private away(n: string) { this.all.delete(n); this.sounds.delete(n); if (this.dir) try { unlinkSync(`${this.dir}/${n}`); } catch { /* gone already */ } }
  private save() {
    if (!this.dir || this.broken) return;
    try { writeFileSync(`${this.dir}/list.new`, JSON.stringify([...this.all.values()]), { mode: 0o600 }); renameSync(`${this.dir}/list.new`, `${this.dir}/list.json`); } catch (e) { console.warn('voicemail', (e as Error).message); }
  }
}
