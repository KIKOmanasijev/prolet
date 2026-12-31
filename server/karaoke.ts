/** Karaoke in Пролет: a list, one singer at a time with their own microphone, stars from those who listen. */
import type { Player } from '../shared/protocol.js';
import { AT_MIC, enough, ENOUGH_AFTER, LIST, MIC, PRIZE, score, SING, type Mine, type Show, type Song } from '../shared/quiz.js';

export interface Hall {
  now(): number; mine(id: string): Player | undefined; /** who listens now, without the singer */ ears(): string[]; pay(id: string, den: number, xp: number, what: string): void; small(id: string): boolean;
  /** to the microphone, and marked as the one everybody hears */ up(id: string): boolean; /** and back to where they sat */ down(id: string): void; tell(id: string, text: string): void;
}
const S = 1000;
export class Karaoke {
  ph: 'open' | 'ready' | 'sing' | 'stars' | 'end' = 'open'; until: number; private long: number; ver = 1; over = false; best: (Song & { id: string }) | null = null;
  private list: { id: string; name: string }[] = []; private who: { id: string; name: string } | null = null; private beat = 0; private began = 0; private busy: number; private next = 0; private gone = 0;
  private songs: (Song & { id: string; rank: number })[] = []; private stars = new Map<string, number>(); private stops = new Set<string>(); private loves: [number, number] = [0, 0]; private got: Song | undefined;
  /** `talk`: jokes, stories and poems, without music. `hosted`: planned, so it waits longer for a first name. */
  constructor(private h: Hall, readonly big: boolean, public closes: number, readonly talk = false, private hosted = false) { this.until = closes; this.long = closes - h.now(); this.busy = h.now(); }
  get ends() { return this.closes + (SING.song + SING.stars + SING.end) * S; }
  /** Who sings, or just did. */
  get star() { return this.ph === 'sing' || this.ph === 'stars' ? this.who?.id : undefined; }
  get singer() { return this.ph === 'sing' ? this.who?.id : undefined; }
  has(id: string) { return this.list.some((o) => o.id === id) || this.who?.id === id; }

  add(id: string, name: string) {
    if (this.ph === 'end' || this.has(id)) return; const { h } = this; if (this.list.length >= LIST) return h.tell(id, 'Листата е полна. Пробај за малку.'); if (h.now() > this.closes - 30 * S) return h.tell(id, 'За вечерва листата е затворена.');
    this.list.push({ id, name }); this.busy = h.now(); if (this.ph === 'open') this.next = h.now() + S; this.ver++;
  }
  drop(id: string) { if (this.who?.id === id && this.ph === 'ready') { this.who = null; return this.opens(); } const n = this.list.length; this.list = this.list.filter((o) => o.id !== id); if (n !== this.list.length) this.ver++; }
  sing(id: string, beat: unknown) {
    if (this.ph !== 'ready' || this.who?.id !== id) return; if (!this.h.up(id)) return;
    this.beat = !this.talk && Number.isInteger(beat) && (beat as number) >= 0 && (beat as number) < 12 ? (beat as number) : 0; this.stops.clear(); this.stars.clear(); this.loves = [0, 0]; this.got = undefined; this.gone = 0; this.began = this.h.now(); this.phase('sing', SING.song);
  }
  stop(id: string) { if (this.ph === 'sing' && this.who?.id === id) this.ended(); }
  /** A song nobody wants to hear any longer ends early, but not in its first seconds. */
  enough(id: string) {
    const ears = this.h.ears(); if (this.ph !== 'sing' || !ears.includes(id) || this.stops.has(id)) return; this.stops.add(id); this.ver++; this.count();
  }
  private count() { if (this.ph !== 'sing' || this.h.now() - this.began < ENOUGH_AFTER * S) return; const ears = this.h.ears(); if (ears.filter((e) => this.stops.has(e)).length >= enough(ears.length)) this.ended(this.talk ? 'Публиката бара следна точка. Не е лично!' : 'Публиката бара следна песна. Не е лично!'); }
  rate(id: string, n: unknown) { if (this.ph !== 'stars' || !this.h.ears().includes(id) || !Number.isInteger(n) || (n as number) < 1 || (n as number) > 5) return; this.stars.set(id, n as number); this.ver++; if (this.h.ears().every((e) => this.stars.has(e))) this.until = Math.min(this.until, this.h.now() + S); }
  love(k: number) { if (this.ph === 'sing' || this.ph === 'stars') { if (k === 0) this.loves[0]++; else if (k === 1) this.loves[1]++; else if (k === 3) this.loves[0]++; } }
  /** No more songs after this one. */
  finish() { this.closes = Math.min(this.closes, this.h.now()); }

  step() {
    const t = this.h.now(); if (this.over) return;
    if (this.ph === 'open') {
      this.list = this.list.filter((o) => { if (this.h.mine(o.id)) return true; this.ver++; return false; });
      if (t >= this.closes || (!this.big && !this.hosted && t - this.busy > SING.idle * S)) return this.end(); if (this.list.length && t >= this.next) { this.who = this.list.shift()!; this.phase('ready', SING.ready); } return;
    }
    if (this.ph === 'ready') { if (!this.who || !this.h.mine(this.who.id)) { this.who = null; return this.opens(); } if (t >= this.until) { this.h.tell(this.who.id, 'Редот ти помина. Запиши се пак кога ќе сакаш.'); this.who = null; this.opens(); } return; }
    if (this.ph === 'sing') {
      const p = this.who && this.h.mine(this.who.id); if (!p) { this.gone ||= t; if (t - this.gone > 6 * S) this.ended(); return; } this.gone = 0;
      if (t >= this.until || p.table !== null || p.car != null || Math.hypot(p.x - MIC.x, p.y - MIC.y) > AT_MIC) return this.ended(); this.count(); return;
    }
    if (this.ph === 'stars' && t >= this.until) return this.counted();
    if (this.ph === 'end' && t >= this.until) this.over = true;
  }
  private phase(ph: Karaoke['ph'], s: number) { this.ph = ph; this.long = s * S; this.until = this.h.now() + this.long; this.ver++; }
  private opens() { this.ph = 'open'; this.busy = this.h.now(); this.next = this.busy + SING.pause * S; this.until = this.closes; this.long = Math.max(1, this.closes - this.busy); this.ver++; }
  private ended(why?: string) {
    const { who, h } = this; if (!who) return this.opens(); const sang = (h.now() - this.began) / S; if (why) h.tell(who.id, why); h.down(who.id);
    if (sang < SING.least || !h.ears().length) { this.who = null; return this.opens(); } this.phase('stars', SING.stars);
  }
  private counted() {
    const { who } = this, l = [...this.stars.values()]; if (who && l.length) {
      const sum = l.reduce((a, b) => a + b, 0), song = { id: who.id, name: who.name, s: Math.round((sum / l.length) * 10) / 10, n: l.length, rank: score(sum, l.length) + Math.min(0.3, (this.loves[0] + this.loves[1] * 2) / 200) };
      this.songs.push(song); this.got = { name: song.name, s: song.s, n: song.n }; if (this.h.small(who.id)) this.h.pay(who.id, 0, PRIZE.song, this.talk ? 'Отворен микрофон' : 'Песна на караоке');
    }
    this.who = null; this.opens();
  }
  private end() {
    const best = [...this.songs].sort((a, b) => b.rank - a.rank)[0]; if (best) { this.best = { id: best.id, name: best.name, s: best.s, n: best.n }; if (this.h.mine(best.id)) { if (this.big) this.h.pay(best.id, PRIZE.den, PRIZE.xp, this.talk ? 'Најдобар на микрофонот' : 'Најдобар глас на вечерта'); else if (this.songs.length > 1 && this.h.small(best.id)) this.h.pay(best.id, 0, PRIZE.small, this.talk ? 'Најдобар на микрофонот' : 'Најдобар глас на вечерта'); } }
    this.got = undefined; this.phase('end', best ? SING.end : 6);
  }

  show(): Show {
    const { ph, who } = this, t = this.h.now(), song = (s: Song): Song => ({ name: s.name, s: s.s, n: s.n });
    return { k: 'karaoke', ...(this.big && { big: 1 as const }), ...(this.talk && { talk: 1 as const }), ph, left: Math.max(0, this.until - t), long: this.long, list: this.list.map((o) => [o.id, o.name]), ...(who && { who: who.id, name: who.name }), ...(ph === 'sing' && { beat: this.beat, at: t - this.began, stop: [this.stops.size, enough(this.h.ears().length)] }),
      ...((ph === 'sing' || ph === 'stars') && { loves: this.loves }), songs: [...this.songs].sort((a, b) => b.rank - a.rank).slice(0, 5).map(song), ...(this.got && ph === 'open' && { got: this.got }), ...(ph === 'end' && this.best && { best: song(this.best) }) };
  }
  mine(id: string): Mine { return { ...(this.stars.has(id) && this.ph === 'stars' && { stars: this.stars.get(id) }), ...(this.stops.has(id) && this.ph === 'sing' && { stop: 1 as const }) }; }
}
