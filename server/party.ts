/** The party in Пролет: one at the desk picks the music, the others dance, and one meter for all of them that grows when more do. */
import type { Player } from '../shared/protocol.js';
import type { Mine, Show } from '../shared/quiz.js';
import { MOVES, PARTY, warmth } from '../shared/fun.js';

export interface Floor { now(): number; mine(id: string): Player | undefined; tell(id: string, text: string): void; around(text: string): void; /** still in Prolet */ inside(id: string): boolean; /** everybody close by sees this move */ moved(id: string, k: number): void; hype(k: 1 | 2): void; small(id: string): boolean; pay(id: string, den: number, xp: number, what: string): void; desk(id: string): boolean }
interface Dancer { name: string; k: number; at: number; told: number; hits: number }
const S = 1000, SONGS = 7;

export class Party {
  ph: 'dance' | 'end' = 'dance'; ver = 1; over = false; private long: number; private until: number; private dj: { id: string; name: string } | null = null; private beat = 2; private began: number; private mood = 20; private floor = new Map<string, Dancer>(); private away = 0; private ticked: number; private busy: number; private hyped = -Infinity; private peaks = 0; private top = '';
  constructor(private h: Floor, private closes: number, readonly hosted: boolean) { const t = h.now(); this.until = closes; this.long = closes - t; this.began = this.ticked = this.busy = t; }
  get ends() { return this.ph === 'end' ? this.until : this.closes + PARTY.end * S; }
  has(id: string) { return this.dj?.id === id || this.fresh.has(id); }
  private get fresh() { const t = this.h.now(); return new Map([...this.floor].filter(([id, d]) => t - d.at < PARTY.fresh * S && this.h.inside(id))); }

  /** To the desk, when nobody is there; whoever is there gives it up with the same button. */
  desk(id: string, name: string) {
    if (this.ph === 'end') return; if (this.dj?.id === id) { this.dj = null; this.ver++; return this.h.around(`${name} го предава пултот. Кој е следен диџеј?`); } if (this.dj) return this.h.tell(id, `Диџеј е ${this.dj.name}. Танцувај!`);
    if (!this.h.desk(id)) return; this.dj = { id, name }; this.away = 0; this.busy = this.h.now(); this.ver++;
  }
  tune(id: string, i: unknown) { if (this.dj?.id !== id || this.ph === 'end' || !Number.isInteger(i) || (i as number) < 1 || (i as number) >= SONGS || i === this.beat) return; this.beat = i as number; this.began = this.h.now(); this.ver++; }
  /** „Рацете горе!“ */
  hype(id: string) { const t = this.h.now(); if (this.dj?.id !== id || this.ph === 'end' || t - this.hyped < PARTY.hype * S) return; this.hyped = t; if (this.fresh.size) this.mood = Math.min(99, this.mood + 4); this.h.hype(1); this.ver++; }
  move(id: string, name: string, k: unknown, hit: boolean) {
    const t = this.h.now(), d = this.floor.get(id); if (this.ph === 'end' || !Number.isInteger(k) || (k as number) < 0 || (k as number) >= MOVES.length || !this.h.inside(id) || (d && t - d.at < PARTY.pace)) return;
    const now = d ?? { name, k: -1, at: 0, told: -Infinity, hits: 0 }; if (now.k !== k || t - now.told > 3500) { now.told = t; this.h.moved(id, k as number); } now.k = k as number; now.at = this.busy = t; if (hit) { now.hits++; this.mood = Math.min(100, this.mood + 0.7); } this.floor.set(id, now);
  }
  finish() { if (this.ph !== 'end') this.ending(); }

  step() {
    const t = this.h.now(); if (this.over) return; if (this.ph === 'end') { if (t >= this.until) this.over = true; return; }
    if (this.dj) { if (this.h.inside(this.dj.id)) this.away = 0; else { this.away ||= t; if (t - this.away > PARTY.gone * S) { this.h.around(`${this.dj.name} го остави пултот. Кој е следен диџеј?`); this.dj = null; this.ver++; } } }
    if (t - this.ticked >= PARTY.tick * S) { const n = this.fresh, was = Math.round(this.mood); this.mood = Math.max(0, Math.min(100, this.mood + warmth(n.size) * ((t - this.ticked) / S))); this.ticked = t; if (this.mood >= 100) this.peak(n); if (Math.round(this.mood) !== was) this.ver++; }
    if (t >= this.closes || (!this.hosted && t - this.busy > PARTY.idle * S)) this.ending();
  }
  /** The meter is full: a little for everybody who dances. */
  private peak(n: Map<string, Dancer>) { this.mood = PARTY.after; this.peaks++; this.h.hype(2); this.h.around('Пролет гори! Браво за сите што танцуваат.'); if (n.size > 1) for (const id of n.keys()) if (this.h.small(id)) this.h.pay(id, 0, PARTY.xp, 'Журка'); }
  private ending() { const best = [...this.floor.values()].sort((a, b) => b.hits - a.hits)[0]; this.top = best?.hits ? best.name : ''; this.ph = 'end'; this.long = PARTY.end * S; this.until = this.h.now() + this.long; this.ver++; }

  show(): Show { const t = this.h.now(); return { k: 'party', ph: this.ph, left: Math.max(0, this.until - t), long: this.long, ...(this.dj && { who: this.dj.id, name: this.dj.name }), beat: this.beat, at: t - this.began, mood: Math.round(this.mood), dancers: this.fresh.size, ...(this.top && { top: this.top }), n: this.peaks }; }
  mine(_id: string): Mine { return {}; }
}
