/** The pitch: who plays, where the ball is, and the score. Pages say how they touched the ball; here it is checked, and the goals are counted. */
import { AFTER_GOAL, AGAIN, ALONE, alonePays, ALONES, cleanBall, COUNTDOWN, FIELD, Flight, GOAL, GUARD, KEEPER, keeperAlone, keeps, MATCH, matchPays, MATCHES, MID, onPitch, OWNS, owns, pack, REACH, SHOWN_END, SIDE, SPOT, spot, still, STUN, TEAMS, WATCH, wins, type Ball, type Keeps, type Phase, type Seen, type Skill, type Stats, type Team } from '../shared/football.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { dayOf } from '../shared/tasks.js';
import type { Kept } from './purse.js';

export interface Ground { now(): number; dice(): number; /** whose browsers are connected here */ here(): Player[]; mine(id: string): Player | undefined; busy(id: string): boolean; purse(id: string): Kept | undefined; changed(id: string): void; tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void; pay(id: string, den: number, xp: number, what: string): void }
const CALLS = 300_000, GONE = 5000, LATE = 1.6;

export class Football {
  private teams = new Map<string, { team: Team; since: number; outAt: number }>(); private flight: Flight; private phase: Phase = 'free'; private alone: string | null = null; private score: [number, number] = [0, 0]; private until = 0; /** the match goes on until */ private end = 0;
  /** who has the ball at their feet; who cannot be robbed right now; who just lost it, until when; when somebody may do a trick again */
  private owner: { id: string; at: number } | null = null; private guard = { id: '', until: 0 }; private stun = new Map<string, number>(); private skills = new Map<string, number>(); private sliding = new Map<string, number>();
  /** for the end of the match */ private had = [0, 0]; private shots: [number, number] = [0, 0]; private did = new Map<string, number>(); private before: { id: string; at: number } | null = null; private stats: Stats | null = null;
  private began = 0; private say = ''; private n = 0; private last: { id: string; at: number } | null = null; /** how many touches somebody still has: a few at once, a dozen a second */ private hits = new Map<string, { n: number; at: number }>(); private watching = new Set<string>(); private called = -Infinity; private paid = new Map<string, { day: number; alone: number; match: number }>(); private best: { day: number; name: string; n: number } | null = null; private news = false;
  constructor(private h: Ground) { this.flight = new Flight(still(MID.x, MID.y), 0); }
  private ids(t: Team) { return [...this.teams].filter(([, v]) => v.team === t).map(([id]) => id); }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; b?: unknown; how?: unknown }) {
    const p = this.h.mine(id); if (!p) return;
    if (m.do === 'touch') return this.touch(p, m.b, m.how);
    if (m.do === 'spin' || m.do === 'cut' || m.do === 'slide') return this.skill(p, m.do);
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
    const t = this.h.now(); for (const v of this.teams.values()) v.since = t; this.score = [0, 0]; this.last = this.before = null; this.had = [0, 0]; this.shots = [0, 0]; this.did.clear(); this.stats = null; this.stun.clear(); this.say = ''; this.phase = 'count'; this.until = t + COUNTDOWN; this.end = 0; this.place(); this.lineUp(1);
  }
  /** Everybody to their half; `first` has the ball. */
  private lineUp(first: Team) {
    const go = (id: string, x: number, y: number, d: 1 | 2) => this.h.tell(id, { t: 'kickoff', at: [x, y], d });
    if (this.alone) return go(this.alone, FIELD.x1 - SPOT - 1.6, MID.y, 2);
    for (const t of [1, 2] as Team[]) this.ids(t).forEach((id, i) => { const s = spot(t, i, t === first); go(id, s.x, s.y, t === 1 ? 2 : 1); });
  }
  /** The ball lies still somewhere. */
  private place(x = this.alone ? FIELD.x1 - SPOT : MID.x, y = MID.y) { this.owner = null; this.guard.until = 0; this.flight = new Flight(still(x, y), this.h.now(), this.keepers()); this.tellBall(); this.news = true; }
  private keepers(): Keeps | undefined { return this.phase === 'free' || this.phase === 'over' ? undefined : this.alone ? keeps(0, keeperAlone(this.score[0])) : keeps(KEEPER, KEEPER); }
  private playing(p: Player) { return this.phase === 'free' || this.phase === 'over' || (this.phase === 'play' && this.teams.has(p.id) && (!this.alone || this.alone === p.id)); }
  private rivals(a: string, b: string) { const x = this.teams.get(a)?.team, y = this.teams.get(b)?.team; return a !== b && (this.phase !== 'play' || x !== y); }
  /** Everybody near sees it. */
  private show(id: string, k: Skill) { for (const o of this.watching) this.h.tell(o, { t: 'feet', id, k }); }
  private skill(p: Player, k: 'spin' | 'cut' | 'slide') {
    const t = this.h.now(); if (!this.playing(p) || !onPitch(p.x, p.y, 1) || p.table !== null || p.car != null || p.asleep || (this.skills.get(p.id) ?? 0) > t || (this.stun.get(p.id) ?? 0) > t) return;
    if (this.skills.size > 2000) this.skills.clear(); this.skills.set(p.id, t + (k === 'slide' ? AGAIN.slide : AGAIN.skill) - 150);
    if (k === 'slide') { if (this.sliding.size > 2000) this.sliding.clear(); this.sliding.set(p.id, t + 900); } else if (this.owner?.id === p.id && owns(t - this.owner.at - 250, Math.hypot(p.x - this.flight.b.x, p.y - this.flight.b.y), Math.hypot(this.flight.b.vx, this.flight.b.vy))) this.guard = { id: p.id, until: t + GUARD };
    this.show(p.id, k);
  }
  /** Red shoots east. Would it go in, or nearly? */
  private counts(b: Ball, team: Team) { const gx = team === 1 ? FIELD.x1 : FIELD.x0, dx = gx - b.x; if (Math.hypot(b.vx, b.vy) < 12 || b.vx * dx <= 0) return; if (Math.abs(b.y + (b.vy / b.vx) * dx - MID.y) < GOAL.half + 1.6) this.shots[team - 1]++; }
  private point(id: string, n: number) { this.did.set(id, (this.did.get(id) ?? 0) + n); }
  private touch(p: Player, v: unknown, how: unknown) {
    const b = cleanBall(v), t = this.h.now(), mine = this.teams.get(p.id); if (!b) return;
    const sorry = () => this.h.tell(p.id, { t: 'ball', b: pack(this.flight.b), n: this.n, ...this.wood() });
    const had = this.hits.get(p.id), left = Math.min(5, (had?.n ?? 5) + ((t - (had?.at ?? t)) / 1000) * 12);
    if (this.phase === 'count' || this.phase === 'goal' || (this.phase === 'play' && (!mine || (this.alone && this.alone !== p.id))) || left < 1) return sorry();
    this.roll(t); if ((this.phase as Phase) === 'goal' || this.flight.b.in) return sorry();
    const was = this.flight.b, far = Math.hypot(was.x - b.x, was.y - b.y), body = Math.hypot(p.x - b.x, p.y - b.y);
    // Their page saw the ball a moment earlier than it is here now, so a fast one may be further on
    if (p.table !== null || p.car != null || p.asleep || body > REACH + 1.2 || far > LATE + Math.hypot(was.vx, was.vy) * 0.16) return sorry();
    if ((this.stun.get(p.id) ?? 0) > t) return sorry();
    // Somebody else has it: between the two of them it is decided here
    const o = this.owner, w = o && this.rivals(o.id, p.id) ? this.h.mine(o.id) : undefined, q = w && owns(t - o!.at, Math.hypot(w.x - was.x, w.y - was.y), Math.hypot(was.vx, was.vy)) ? w : undefined, slides = how === 'tackle' && (this.sliding.get(p.id) ?? 0) > t;
    if (q) {
      if (this.guard.id === q.id && this.guard.until > t) return sorry(); if (!slides && !wins(Math.hypot(p.x - was.x, p.y - was.y), Math.hypot(q.x - was.x, q.y - was.y))) return sorry();
      const k = slides ? 'fall' : 'trip'; this.stun.set(q.id, t + STUN[k]); this.show(q.id, k); this.point(p.id, 1);
    }
    const team = mine?.team; if (how === 'kick') { this.owner = null; if (this.phase === 'play' && !this.alone && team) this.counts(b, team); } else this.owner = { id: p.id, at: t };
    if (this.last?.id !== p.id) this.before = this.last;
    if (this.hits.size > 2000) this.hits.clear(); this.hits.set(p.id, { n: left - 1, at: t }); this.last = { id: p.id, at: t }; this.flight = new Flight(b, t, this.flight.k); this.tellBall(p.id, how === 'kick');
  }

  /* ---------- the game ---------- */
  private roll(t: number) { this.flight.to(t, (what, b) => { if (what === 'goal') this.goal(b.in as Team); }); }
  private goal(into: Team) {
    if (this.phase !== 'play') { this.phase = this.phase === 'free' ? 'goal' : this.phase; this.until = this.h.now() + 1200; this.end = 0; this.news = true; return; }
    const team = (3 - into) as Team, by = this.last && this.h.mine(this.last.id), own = by && this.teams.get(by.id)?.team === into; const t = this.h.now();
    if (this.alone) { if (into === 2) { this.score[0]++; this.say = this.score[0] % 5 === 0 ? `${this.score[0]} гола!` : 'Гол!'; } else this.say = 'Таму е твојот гол…'; }
    else { this.score[team - 1]++; const help = by && !own && this.before && this.before.id !== by.id && t - this.before.at < 9000 && this.teams.get(this.before.id)?.team === team ? this.h.mine(this.before.id) : undefined; if (by && !own) this.point(by.id, 5); if (help) this.point(help.id, 3);
      this.say = by ? (own ? `Автогол: ${by.name}` : `Гол на ${by.name}!${help ? ` Додаде ${help.name}` : ''}`) : `Гол за ${team === 1 ? 'црвените' : 'сините'}!`; }
    this.phase = 'goal'; const rest = this.alone ? 900 : AFTER_GOAL; this.until = t + rest; if (!this.alone) this.end += rest; this.owner = null; this.news = true;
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
    if (!this.alone && t - this.began > 20_000) { const all = this.had[0] + this.had[1], star = [...this.did].filter(([id]) => this.teams.has(id)).sort((a, b) => b[1] - a[1])[0], name = star && this.h.mine(star[0])?.name; this.stats = { shots: [...this.shots], ball: all ? Math.round((100 * this.had[0]) / all) : 50, ...(name && { star: name }) }; }
    if (this.paid.size > 2000) this.paid.clear(); this.stop(say, true);
  }
  private stop(say: string, shown = false) { this.phase = shown ? 'over' : 'free'; this.until = this.h.now() + SHOWN_END; this.say = say; if (!shown) { this.alone = null; this.score = [0, 0]; } this.place(MID.x, MID.y); }

  /** Several times a second. */
  step() {
    const { h } = this, t = h.now(); this.roll(t); if (this.phase === 'play' && this.owner && t - this.owner.at < OWNS + 500) { const own = this.teams.get(this.owner.id)?.team; if (own) this.had[own - 1]++; }
    for (const [id, v] of [...this.teams]) {
      const p = h.mine(id); if (!p) { this.off(id); continue; }
      if (p.table !== null || p.car != null || p.asleep || p.leash || p.job || h.busy(id)) { this.off(id); continue; }
      if (onPitch(p.x, p.y, 3)) v.outAt = 0; else if (!v.outAt) v.outAt = t; else if (t - v.outAt > GONE) { this.off(id); h.tell(id, { t: 'note', text: 'Излезе од теренот' }); }
    }
    if (this.phase === 'play' && t >= this.end) { const [a, b] = this.score, won = a === b ? 0 : a > b ? 1 : 2; this.whistle(won, this.alone ? `${a} ${a === 1 ? 'гол' : 'гола'} за една минута` : won ? `Победа за ${won === 1 ? 'црвените' : 'сините'}: ${a} : ${b}` : `Нерешено: ${a} : ${b}`); }
    else if (this.phase === 'count' && t >= this.until) { this.phase = 'play'; this.began = t; this.end = t + (this.alone ? ALONE : MATCH); this.place(); }
    else if (this.phase === 'goal' && t >= this.until) {
      const x = this.flight.b.x; if (!this.end) { this.phase = 'free'; this.place(MID.x, MID.y); }
      else { this.phase = 'play'; this.say = ''; if (this.alone) this.place(FIELD.x1 - SPOT + h.dice() * 3, MID.y + (h.dice() - 0.5) * 9); else { this.place(); this.lineUp(x < MID.x ? 1 : 2); } }
    } else if (this.phase === 'over' && t >= this.until) { this.phase = 'free'; this.alone = null; this.score = [0, 0]; this.stats = null; this.say = ''; this.news = true; if (this.flight.b.in) this.place(MID.x, MID.y); }
    const near = h.here().filter((p) => onPitch(p.x, p.y, WATCH)); if (!near.length) { this.watching.clear(); this.news = false; return; }
    const seen = this.news || near.some((p) => !this.watching.has(p.id)) ? this.seen() : null;
    for (const p of near) if (seen && (this.news || !this.watching.has(p.id))) { h.tell(p.id, { t: 'football', g: seen }); if (!this.watching.has(p.id)) h.tell(p.id, { t: 'ball', b: pack(this.flight.b), n: this.n, ...this.wood() }); }
    this.watching = new Set(near.map((p) => p.id)); this.news = false;
  }
  private wood(): { k?: [number, number, number, number] } { const k = this.flight.k; return k ? { k: [Math.round(k.y[0] * 1000) / 1000, Math.round(k.y[1] * 1000) / 1000, k.v[0], k.v[1]] } : {}; }
  private tellBall(by?: string, free = false) { const m: ServerMsg = { t: 'ball', b: pack(this.flight.b), n: ++this.n, ...(by && { by }), ...(free && { free: 1 as const }), ...this.wood() }; for (const id of this.watching) this.h.tell(id, m); }
  /** Came back after a short break: tell them everything again. */
  back(id: string) { this.watching.delete(id); }
  seen(): Seen {
    const t = this.h.now(), names = (k: Team) => this.ids(k).map((id) => this.h.mine(id)?.name ?? ''), best = this.best?.day === dayOf(t) ? this.best : null;
    return { phase: this.phase, ...(this.alone && this.phase !== 'free' && { alone: true as const }), score: [...this.score], left: Math.max(0, (this.phase === 'play' ? this.end - t : this.phase === 'goal' && this.end ? this.end - this.until : this.until - t)), teams: [names(1), names(2)], ...(this.say && { say: this.say }), ...(this.stats && this.phase === 'over' && { stats: this.stats }), ...(best && { best: { name: best.name, n: best.n } }) };
  }
}
