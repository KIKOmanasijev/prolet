/** The pitch: who plays, where the ball is, and the score. Pages say how they touched the ball; here it is checked, and the goals are counted. */
import { AFTER_GOAL, ALONE, alonePays, ALONES, cleanBall, COUNTDOWN, FIELD, Flight, MATCH, matchPays, MATCHES, MID, onPitch, pack, REACH, SHOWN_END, SIDE, SPOT, still, TEAMS, WATCH, type Phase, type Seen, type Team } from '../shared/football.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { dayOf } from '../shared/tasks.js';
import type { Kept } from './purse.js';

export interface Ground { now(): number; dice(): number; /** whose browsers are connected here */ here(): Player[]; mine(id: string): Player | undefined; busy(id: string): boolean; purse(id: string): Kept | undefined; changed(id: string): void; tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void; pay(id: string, den: number, xp: number, what: string): void }
const CALLS = 300_000, GONE = 5000, LATE = 1.6;

export class Football {
  private teams = new Map<string, { team: Team; since: number; outAt: number }>(); private flight: Flight; private phase: Phase = 'free'; private alone: string | null = null; private score: [number, number] = [0, 0]; private until = 0; /** the match goes on until */ private end = 0;
  private began = 0; private say = ''; private n = 0; private last: { id: string; at: number } | null = null; /** how many touches somebody still has: a few at once, a dozen a second */ private hits = new Map<string, { n: number; at: number }>(); private watching = new Set<string>(); private called = -Infinity; private paid = new Map<string, { day: number; alone: number; match: number }>(); private best: { day: number; name: string; n: number } | null = null; private news = false;
  constructor(private h: Ground) { this.flight = new Flight(still(MID.x, MID.y), 0); }
  private ids(t: Team) { return [...this.teams].filter(([, v]) => v.team === t).map(([id]) => id); }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; b?: unknown }) {
    const p = this.h.mine(id); if (!p) return;
    if (m.do === 'touch') return this.touch(p, m.b);
    if (m.do === 'off') return this.off(id);
    if (m.do === 'start') return this.start(id);
    if (m.do === 1 || m.do === 2) return this.join(p, m.do);
  }
  private join(p: Player, team: Team) {
    const { h } = this, no = (text: string) => h.tell(p.id, { t: 'note', text }), mine = this.teams.get(p.id); if (mine?.team === team) return;
    if (!onPitch(p.x, p.y, 4) || p.table !== null || p.car != null || p.asleep) return; if (p.leash || p.job || h.busy(p.id)) return no('За фудбал ти треба слободна нога: прво заврши го тоа што го правиш');
    if (this.alone === p.id && this.phase !== 'free') return no('Прво заврши ја рундата'); if (this.ids(team).length >= SIDE) return no(`${TEAMS[team]} се веќе тројца`);
    if (mine && this.phase !== 'free' && this.phase !== 'over') return no('Дресот се менува по натпреварот');
    this.teams.set(p.id, { team, since: h.now(), outAt: 0 }); p.team = team; h.changed(p.id); this.news = true;
    if (this.teams.size === 1 && h.now() - this.called > CALLS) { this.called = h.now(); h.all({ t: 'note', text: `${p.name} бара екипа за мал фудбал кај „Кирил и Методиј“` }); }
  }
  off(id: string) {
    if (!this.teams.delete(id)) return; const p = this.h.mine(id); if (p?.team) { delete p.team; this.h.changed(id); } this.news = true;
    if (this.phase === 'free' || this.phase === 'over') return;
    if (this.alone !== null) { if (this.alone === id) this.stop('Рундата е прекината'); return; }
    for (const t of [1, 2] as Team[]) if (!this.ids(t).length) { const other = (3 - t) as Team; if (!this.ids(other).length) return this.stop(''); return this.whistle(other, `${TEAMS[t]} се откажаа. Победа за ${other === 1 ? 'црвените' : 'сините'}!`); }
  }
  private start(id: string) {
    if (!this.teams.has(id) || (this.phase !== 'free' && this.phase !== 'over')) return;
    this.alone = this.ids(1).length && this.ids(2).length ? null : id; if (this.alone && this.teams.size > 1) return this.h.tell(id, { t: 'note', text: 'Некој нека премине во другата екипа' });
    const t = this.h.now(); for (const v of this.teams.values()) v.since = t; this.score = [0, 0]; this.last = null; this.say = ''; this.phase = 'count'; this.until = t + COUNTDOWN; this.end = 0; this.place();
  }
  /** The ball lies still somewhere. */
  private place(x = this.alone ? FIELD.x1 - SPOT : MID.x, y = MID.y) { this.flight = new Flight(still(x, y), this.h.now(), this.phase === 'free' || !this.alone ? undefined : this.phase === 'count' ? undefined : this.began); this.tellBall(); this.news = true; }
  private touch(p: Player, v: unknown) {
    const b = cleanBall(v), t = this.h.now(), mine = this.teams.get(p.id); if (!b) return;
    const sorry = () => this.h.tell(p.id, { t: 'ball', b: pack(this.flight.b), n: this.n });
    const had = this.hits.get(p.id), left = Math.min(5, (had?.n ?? 5) + ((t - (had?.at ?? t)) / 1000) * 12);
    if (this.phase === 'count' || this.phase === 'goal' || (this.phase === 'play' && (!mine || (this.alone && this.alone !== p.id))) || left < 1) return sorry();
    this.roll(t); if ((this.phase as Phase) === 'goal' || this.flight.b.in) return sorry();
    const was = this.flight.b, far = Math.hypot(was.x - b.x, was.y - b.y), body = Math.hypot(p.x - b.x, p.y - b.y);
    // Their page saw the ball a moment earlier than it is here now, so a fast one may be further on
    if (p.table !== null || p.car != null || p.asleep || body > REACH + 1.2 || far > LATE + Math.hypot(was.vx, was.vy) * 0.16) return sorry();
    if (this.hits.size > 2000) this.hits.clear(); this.hits.set(p.id, { n: left - 1, at: t }); this.last = { id: p.id, at: t }; this.flight = new Flight(b, t, this.flight.since); this.tellBall(p.id);
  }

  /* ---------- the game ---------- */
  private roll(t: number) { this.flight.to(t, (what, b) => { if (what === 'goal') this.goal(b.in as Team); }); }
  private goal(into: Team) {
    if (this.phase !== 'play') { this.phase = this.phase === 'free' ? 'goal' : this.phase; this.until = this.h.now() + 1200; this.end = 0; this.news = true; return; }
    const team = (3 - into) as Team, by = this.last && this.h.mine(this.last.id), own = by && this.teams.get(by.id)?.team === into; const t = this.h.now();
    if (this.alone) { if (into === 2) { this.score[0]++; this.say = this.score[0] % 5 === 0 ? `${this.score[0]} гола!` : 'Гол!'; } else this.say = 'Таму е твојот гол…'; }
    else { this.score[team - 1]++; this.say = by ? (own ? `Автогол: ${by.name}` : `Гол на ${by.name}!`) : `Гол за ${team === 1 ? 'црвените' : 'сините'}!`; }
    this.phase = 'goal'; this.until = t + (this.alone ? 900 : AFTER_GOAL); this.news = true;
  }
  /** It is over: `won` or nobody. */
  private whistle(won: Team | 0, say: string) {
    const t = this.h.now(), day = dayOf(t), had = (id: string) => { const q = this.paid.get(id); if (q?.day === day) return q; const n = { day, alone: 0, match: 0 }; this.paid.set(id, n); return n; };
    if (this.alone) {
      const id = this.alone, n = this.score[0], p = this.h.mine(id), q = had(id); if (p && n && (!this.best || this.best.day !== day || n > this.best.n)) { say = `${n} ${n === 1 ? 'гол' : 'гола'}: најмногу денес!`; this.best = { day, name: p.name, n }; }
      if (p && n && q.alone < ALONES) { q.alone++; const { den, xp } = alonePays(n); this.h.pay(id, den, xp, 'Шутирање на гол'); }
    } else for (const [id, v] of this.teams) {
      // At least half of it, and not against another window of one's own
      const own = this.h.purse(id), q = had(id); if (t - this.began < 45_000 || t - v.since < (t - this.began) / 2 || q.match >= MATCHES || (own && this.ids((3 - v.team) as Team).some((o) => this.h.purse(o) === own))) continue;
      q.match++; const { den, xp } = matchPays(!won ? 'drew' : won === v.team ? 'won' : 'lost'); this.h.pay(id, den, xp, 'Мал фудбал');
    }
    if (this.paid.size > 2000) this.paid.clear(); this.stop(say, true);
  }
  private stop(say: string, shown = false) { this.phase = shown ? 'over' : 'free'; this.until = this.h.now() + SHOWN_END; this.say = say; if (!shown) { this.alone = null; this.score = [0, 0]; } this.flight.since = undefined; this.place(MID.x, MID.y); }

  /** Several times a second. */
  step() {
    const { h } = this, t = h.now(); this.roll(t);
    for (const [id, v] of [...this.teams]) {
      const p = h.mine(id); if (!p) { this.off(id); continue; }
      if (p.table !== null || p.car != null || p.asleep || p.leash || p.job || h.busy(id)) { this.off(id); continue; }
      if (onPitch(p.x, p.y, 3)) v.outAt = 0; else if (!v.outAt) v.outAt = t; else if (t - v.outAt > GONE) { this.off(id); h.tell(id, { t: 'note', text: 'Излезе од теренот' }); }
    }
    if (this.phase === 'play' && t >= this.end) { const [a, b] = this.score, won = a === b ? 0 : a > b ? 1 : 2; this.whistle(won, this.alone ? `${a} ${a === 1 ? 'гол' : 'гола'} за една минута` : won ? `Победа за ${won === 1 ? 'црвените' : 'сините'}: ${a} : ${b}` : `Нерешено: ${a} : ${b}`); }
    else if (this.phase === 'count' && t >= this.until) { this.phase = 'play'; this.began = t; this.end = t + (this.alone ? ALONE : MATCH); this.place(); }
    else if (this.phase === 'goal' && t >= this.until) {
      const x = this.flight.b.x; if (!this.end) { this.phase = 'free'; this.place(MID.x, MID.y); }
      else { this.phase = 'play'; this.say = ''; if (this.alone) this.place(FIELD.x1 - SPOT + h.dice() * 3, MID.y + (h.dice() - 0.5) * 9); else this.place(MID.x + (x < MID.x ? -2 : 2)); }
    } else if (this.phase === 'over' && t >= this.until) { this.phase = 'free'; this.alone = null; this.score = [0, 0]; this.say = ''; this.news = true; if (this.flight.b.in) this.place(MID.x, MID.y); }
    const near = h.here().filter((p) => onPitch(p.x, p.y, WATCH)); if (!near.length) { this.watching.clear(); this.news = false; return; }
    const seen = this.news || near.some((p) => !this.watching.has(p.id)) ? this.seen() : null;
    for (const p of near) if (seen && (this.news || !this.watching.has(p.id))) { h.tell(p.id, { t: 'football', g: seen }); if (!this.watching.has(p.id)) h.tell(p.id, { t: 'ball', b: pack(this.flight.b), n: this.n }); }
    this.watching = new Set(near.map((p) => p.id)); this.news = false;
  }
  private tellBall(by?: string) { const m: ServerMsg = { t: 'ball', b: pack(this.flight.b), n: ++this.n, ...(by && { by }) }; for (const id of this.watching) this.h.tell(id, m); }
  /** Came back after a short break: tell them everything again. */
  back(id: string) { this.watching.delete(id); }
  seen(): Seen {
    const t = this.h.now(), names = (k: Team) => this.ids(k).map((id) => this.h.mine(id)?.name ?? ''), best = this.best?.day === dayOf(t) ? this.best : null;
    return { phase: this.phase, ...(this.alone && this.phase !== 'free' && { alone: true as const }), score: [...this.score], left: Math.max(0, (this.phase === 'play' || (this.phase === 'goal' && this.end) ? this.end : this.until) - t), teams: [names(1), names(2)], ...(this.say && { say: this.say }), ...(this.flight.since !== undefined && { since: t - this.flight.since }), ...(best && { best: { name: best.name, n: best.n } }) };
  }
}
