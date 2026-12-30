/** What the higher ranks bring between two pieces of the usual work: small panels, contracts, shifts together, and judges at the last exams. The usual work asks here whether something is due. */
import { ACTS, actOf, CLOTHES, DAILY, DEALS, EVERY, JOINT, JUDGE, LINE, missed, MIX, MIXED, NEWEST, SLACK, special, stopped, TIME, together, type Act, type ActView, type Joint, type Twist } from '../shared/acts.js';
import { CAREERS, tradeOf, type CareerId, type Exam, type Grade } from '../shared/careers.js';
import { dayOf } from '../shared/clock.js';
import { NAMES } from '../shared/jobs.js';
import { DISHES, opened } from '../shared/kitchen.js';
import { levelOf } from '../shared/levels.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { sheet, type Sheet } from './act-tasks.js';
import type { Careers } from './career.js';
import type { Kept } from './purse.js';

export interface Floor {
  now(): number; dice(): number; /** whose browser is connected here */ mine(id: string): Player | undefined; here(): Player[]; purse(id: string): Kept | undefined; tell(id: string, m: ServerMsg): void; changed(id: string): void; touch(): void;
  pay(id: string, den: number, xp: number, what: string): void; careers: Careers;
  /** between two pieces of which work are they? */ rests(id: string): CareerId | undefined; /** on foot, or in a car that stands */ still(id: string): boolean; /** out of the work they do */ stop(id: string): void;
}
/** What comes next for somebody: an act, and which questions belong to it. */
interface Next { act: Act; rank: number; key: string; /** the other career it counts for */ mix?: CareerId }
interface Run extends Next {
  c: CareerId; n: number; until: number; of: number; mode?: Exam['mode']; touched: boolean; wrong: number; gone?: number; /** nothing can be pressed before; they know that it is over */ open: number; asked?: boolean;
  sheet?: Sheet; k: number; off: number[]; used: number[]; seq: number[]; got: number[]; cups: { line: number; s: number }[]; at?: number; marks: Grade[]; picks?: { text: string; note: string; run: () => void }[];
}
interface Memory { /** usual pieces since the last special one, by career */ n: Partial<Record<CareerId, number>>; next: Partial<Record<CareerId, Next>>; dish?: { day: number; dish: number }; deal?: { c: CareerId; left: number; bonus: number } }
interface Team { id: string; ids: string[]; at: number; mate: string }
interface Bench { c: CareerId; to: number; asked?: string; judge?: string; at: number; mate: string }

const GONE = 20_000, OVER = 0.6;

export class Shifts {
  private runs = new Map<string, Run>(); private mem = new WeakMap<Kept, Memory>(); private ids = 0; private tokens = new Map<string, { n: number; at: number }>();
  private teams = new Map<string, Team>(); private lately = new Map<string, number>(); private told = '';
  private benches = new Map<string, Bench>(); /** whom a judge may still say something to */ private says = new Map<string, { to: string; at: number }>(); private judged = new Map<string, number>(); private sat = new WeakMap<Kept, { d: number; n: number }>();
  constructor(private h: Floor) {}
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private pick<X>(l: readonly X[]) { return l[Math.floor(this.h.dice() * l.length) % l.length]; }
  private memory(u: Kept) { let m = this.mem.get(u); if (!m) this.mem.set(u, (m = { n: {}, next: {} })); return m; }

  /* ---------- what the usual work asks ---------- */
  private coming(id: string, c: CareerId): Next | undefined {
    const u = this.h.purse(id), { careers } = this.h; if (!u || !ACTS[c]) return undefined; const m = this.memory(u), rank = careers.rank(id, c), of = (r: number): Next => ({ act: actOf(c, r)!, rank: r, key: `${c} ${r}` });
    if (careers.mode(id, c) === 'act' && special(actOf(c, rank + 1))) return of(rank + 1);
    if ((m.n[c] ?? 0) < EVERY - 1) return undefined; if (m.next[c]) return m.next[c];
    const day = dayOf(this.h.now()), free = (a: Act | undefined) => special(a) && !(a!.game === 'choose' && (c === 'kitchen' ? m.dish?.day === day : !!m.deal));
    const l: Next[] = Array.from({ length: rank }, (_, i) => i + 1).filter((r) => free(actOf(c, r))).map(of); for (const x of MIXED) if (x.a === c && x.act && this.mixed(id, x.a, x.b)) l.push({ act: x.act, rank, key: `${x.a} ${x.b}`, mix: x.b });
    return l.length ? (m.next[c] = this.h.dice() < NEWEST ? l.at(-1) : this.pick(l)) : undefined;
  }
  /** Both careers are far enough for a mixed job. */
  mixed(id: string, a: CareerId, b: CareerId) { const { careers } = this.h; return careers.rank(id, a) >= MIX.rank && careers.rank(id, b) >= MIX.rank && !careers.shuts(id, b); }
  /** The next usual piece begins: how is it different? */
  twist(id: string, c: CareerId): Twist | undefined {
    const u = this.h.purse(id); if (!u) return undefined; const q = this.coming(id, c), m = this.memory(u); if (q && !q.act.twist) return undefined;
    m.n[c] = q ? 0 : (m.n[c] ?? 0) + 1; delete m.next[c]; return q?.act.twist;
  }
  /** Is there a panel now? Begins the one that is due as soon as the clock can pay for it. */
  act(id: string, c: CareerId): boolean {
    const r = this.runs.get(id); if (r?.c === c) return true; const q = this.coming(id, c); if (!q || q.act.twist || !this.h.mine(id) || !this.h.still(id)) return false; // nobody reads at the wheel: it comes after the next ride
    if (q.act.game !== 'choose' && this.h.careers.wait(id, q.act.min! * (q.mix ? 2 : 1) - 0.25) > 0) return true;
    this.begin(id, c, q); return true;
  }
  /** Somebody is in the middle of one. */
  working(id: string) { return !!this.runs.get(id)?.touched; }
  /** The dish somebody chose for today. */
  dish(id: string) { const u = this.h.purse(id), d = u && this.memory(u).dish; return d?.day === dayOf(this.h.now()) ? d.dish : undefined; }
  /** What a good piece brings more: the dish of the day, and what one cooks for the phone when one delivers, too. */
  cooks(id: string, dish: number, phone: boolean) { return (this.dish(id) === dish ? DAILY : 0) + (phone && this.mixed(id, 'kitchen', 'courier') ? MIX.bonus : 0); }
  /** A piece of work is done: contracts, and shifts together. */
  extra(id: string, c: CareerId, grade: Grade, neutral: boolean): number {
    const u = this.h.purse(id); if (!u || neutral) return 0; const t = this.h.now(), m = this.memory(u), d = m.deal; let more = 0;
    if (d?.c === c) {
      if (grade > 1) { m.deal = undefined; this.note(id, 'Договорот падна. Следниот пат внимателно!'); }
      else { more += d.bonus; if (--d.left <= 0) { m.deal = undefined; this.note(id, 'Договорот е исполнет до крај. Името ти расте!'); } } this.share(id);
    }
    if (grade > 1) return more; this.lately.set(id, t); const team = this.teamOf(id); if (!team) return more;
    const l = team.ids.filter((o) => o !== id && this.h.mine(o) && this.h.purse(o) !== u && t - (this.lately.get(o) ?? -Infinity) < JOINT.lately).length;
    return more + (l > 1 ? JOINT.bonus[2] : l ? JOINT.bonus[1] : team.ids.length === 1 && t - team.at >= JOINT.waits ? JOINT.bonus[0] : 0);
  }

  /* ---------- a panel ---------- */
  private begin(id: string, c: CareerId, q: Next) {
    const { h } = this, t = h.now(), { act } = q, open = t + (act.shows ?? (act.len ?? 0) * (act.each ?? 0)), seq: number[] = [];
    while (seq.length < (act.len ?? 0)) { const v = Math.floor(h.dice() * act.signs!.length) % act.signs!.length; seq.push(v === seq.at(-1) ? (v + 1 + (seq.length % 2)) % act.signs!.length : v); }
    const r: Run = {
      ...q, c, n: ++this.ids, open, until: open + TIME, of: TIME, mode: h.careers.mode(id, c), touched: false, wrong: 0, k: 0, off: [], used: [], seq, got: [], marks: [],
      cups: Array.from({ length: act.rounds ?? 0 }, () => ({ line: 0.55 + h.dice() * 0.35, s: 1.6 + h.dice() * 1.8 })), ...(act.game === 'sort' && { sheet: sheet(q.key, h.dice) ?? undefined }), ...(act.game === 'choose' && { picks: this.choices(id, c) }),
    };
    this.runs.set(id, r); h.careers.fair.begin(id); this.tell(id);
  }
  /** Something to decide, and what follows from it. */
  private choices(id: string, c: CareerId) {
    const u = this.h.purse(id)!, m = this.memory(u), day = dayOf(this.h.now());
    if (c === 'kitchen') return opened(this.h.careers.rank(id, 'kitchen')).slice(-4).map((dish) => { const d = DISHES[dish]; return { text: d.name, note: `${d.s} секунди на оган, ${d.ease >= 0.9 ? 'лесно' : d.ease >= 0.8 ? 'бара внимание' : 'за мирна рака'}. Вреди ${String(d.min).replace('.', ',')} мин. работа`, run: () => { m.dish = { day, dish }; this.note(id, `Денес сите ќе бараат: ${d.name}!`); } }; });
    return [...DEALS.map((d) => ({ text: d.text, note: `${d.n} добри работи по ред, секоја носи ${Math.round(d.bonus * 100)} % повеќе`, run: () => { m.deal = { c, left: d.n, bonus: d.bonus }; this.share(id); } })), { text: 'Денес без договор', note: 'Работиш мирно, како и досега', run: () => {} }];
  }
  /** The panel is closed; the usual work goes on by itself. */
  private over(id: string, r: Run) { const u = this.h.purse(id), m = u && this.memory(u); this.runs.delete(id); if (m) { m.n[r.c] = 0; delete m.next[r.c]; } this.h.tell(id, { t: 'shift', on: null }); }
  private finish(id: string, r: Run, g: Grade, why: string) {
    const { careers } = this.h, { act } = r; this.over(id, r); const neutral = g > 1 && careers.fair.excused(id), bonus = r.mix ? MIX.bonus : 0;
    const on = careers.done(id, r.c, act.min!, g, `${act.name}: ${why}`, { mode: r.mode, neutral, bonus }); if (on && r.mix) careers.done(id, r.mix, act.min!, g, `${act.name}: ${why}`, { neutral, bonus });
    if (!on) this.h.stop(id);
  }
  /** Enough of it. What was begun, and every exam, is work left undone. */
  quit(id: string) { const r = this.runs.get(id); if (!r) return; this.over(id, r); if (r.act.game !== 'choose' && (r.touched || r.mode === 'act')) this.h.careers.done(id, r.c, r.act.min!, 2, `${r.act.name}: остана на половина`, { unpaid: true, mode: r.mode }); }
  private wrongs = (n: number) => (n ? (n === 1 ? 'една грешка' : `${n} грешки`) : 'без ниту една грешка');
  private tap(id: string, m: { n?: unknown; v?: unknown; s?: unknown }) {
    const r = this.runs.get(id), t = this.h.now(), v = m.v as number; if (!r || m.n !== r.n || !Number.isInteger(v) || v < 0) return this.tell(id); const b = this.tokens.get(id) ?? { n: 8, at: t }; b.n = Math.min(8, b.n + ((t - b.at) / 1000) * 5); b.at = t; this.tokens.set(id, b); if (b.n < 1) return; b.n--;
    if (r.picks) { const p = r.picks[v]; if (!p) return; this.over(id, r); return p.run(); }
    if (r.cups.length) {
      const cup = r.cups[r.marks.length]; if (r.at === undefined) { if (v === 0) { r.at = t; r.touched = true; } return this.tell(id); } if (v !== 1) return this.tell(id);
      const own = (t - r.at) / 1000, s = typeof m.s === 'number' && Number.isFinite(m.s) && m.s >= 0 && Math.abs(m.s - own) * 1000 <= SLACK ? m.s : own; return this.filled(id, r, stopped(s - cup.s));
    }
    if (t < r.open - 250) return; r.touched = true;
    if (r.seq.length) {
      if (v >= r.act.signs!.length) return; if (v === r.seq[r.got.length]) r.got.push(v); else r.wrong++; if (r.wrong > 2) return this.finish(id, r, 3, 'редот се измеша');
      return r.got.length === r.seq.length ? this.finish(id, r, missed(r.wrong), this.wrongs(r.wrong)) : this.tell(id);
    }
    const l = r.sheet?.asks, q = l?.[r.k]; if (!l || !q || v >= q.opts.length || r.off.includes(v)) return this.tell(id);
    if (v !== q.right) { r.wrong++; r.off.push(v); if (r.wrong > 2) return this.finish(id, r, 3, `${q.ask.replace(/[.?!]$/, '')}? Точно беше: ${q.opts[q.right]}`); return this.tell(id); }
    if (l[r.k + 1]?.opts === q.opts) r.used.push(v); r.k++; r.off = [...r.used]; if (r.k === l.length) return this.finish(id, r, missed(r.wrong), this.wrongs(r.wrong)); this.tell(id);
  }
  private filled(id: string, r: Run, g: Grade) { r.marks.push(g); r.at = undefined; if (r.marks.length < r.cups.length) return this.tell(id); const all = together(r.marks); this.finish(id, r, all, ['точно на линијата', 'скоро на линијата', 'малку покрај линијата', 'далеку од линијата'][all]); }
  private tell(id: string) {
    const r = this.runs.get(id), t = this.h.now(); if (!r) return this.h.tell(id, { t: 'shift', on: null }); const { act } = r, ms = r.open - t, shows = ms > 0, q = r.sheet?.asks[r.k];
    const base = { n: r.n, name: act.name!, about: act.about!, left: Math.max(0, r.until - t), of: r.of, ...(r.mode === 'act' && { exam: true as const }) }; let on: ActView;
    if (r.picks) on = { ...base, k: [0, 1], is: 'pick', opts: r.picks.map((p) => p.text), notes: r.picks.map((p) => p.note) };
    else if (r.cups.length) { const cup = r.cups[r.marks.length]; on = { ...base, k: [r.marks.length, r.cups.length], is: 'cup', line: cup.line, s: cup.s, ...(r.at !== undefined && { at: t - r.at }), marks: r.marks, go: act.go!, halt: act.halt!, tint: act.tint! }; }
    else if (r.seq.length) on = { ...base, k: [r.got.length, r.seq.length], is: 'signs', signs: act.signs!, got: r.got, wrong: r.wrong, ...(shows && { seq: r.seq, ms }) };
    else on = { ...base, k: [r.k, r.sheet!.asks.length], is: 'ask', ask: shows ? '' : q!.ask, opts: shows ? [] : q!.opts, off: r.off, wrong: r.wrong, ...(shows && { show: r.sheet!.list!, ms }) };
    this.h.tell(id, { t: 'shift', on });
  }

  /* ---------- a shift together ---------- */
  private teamOf(id: string) { for (const t of this.teams.values()) if (t.ids.includes(id)) return t; return undefined; }
  private leave(id: string) { const t = this.teamOf(id); if (!t) return; t.ids = t.ids.filter((o) => o !== id); if (!t.ids.length) this.teams.delete(t.id); }
  private list(id: string): Joint[] { return [...this.teams.values()].map((t) => ({ id: t.id, names: t.ids.map((o) => this.h.mine(o)?.name ?? '…'), ...(t.ids.includes(id) && { mine: true as const }) })); }
  private share(id: string) { const t = this.teamOf(id), u = this.h.purse(id), d = u && this.memory(u).deal; this.h.tell(id, { t: 'joint', l: this.list(id), ...(t?.ids.length === 1 && this.h.now() - t.at >= JOINT.waits && { alone: t.mate }), ...(d && { deal: { c: CAREERS.indexOf(d.c), left: d.left, bonus: d.bonus } }) }); }
  private team(id: string, p: Player, u: Kept, what: 'open' | 'join' | 'leave', to: unknown) {
    if (what === 'leave') this.leave(id);
    else if (what === 'open') { if (levelOf(u.xp) < JOINT.from) return this.note(id, `Заедничка смена отвораш од ниво ${JOINT.from}`); if (this.teamOf(id)) return this.share(id); this.teams.set(id, { id, ids: [id], at: this.h.now(), mate: this.pick(NAMES) }); this.note(id, 'Смената е отворена. Кој сака, влегува од „Кариера“. Ако нема никој, доаѓа некој од соседите.'); }
    else {
      const t = typeof to === 'string' ? this.teams.get(to) : undefined; if (!t || t.ids.includes(id)) return this.share(id); if (t.ids.length >= JOINT.most || t.ids.some((o) => this.h.purse(o) === u)) return this.note(id, 'Смената е полна');
      this.leave(id); t.ids.push(id); for (const o of t.ids) if (o !== id) this.note(o, `${p.name} е во твојата смена. Работете и двајцата, па секоја добра работа носи повеќе.`);
    }
    for (const q of this.h.here()) this.share(q.id);
  }

  /* ---------- judges ---------- */
  /** Somebody begins an exam: for the last two ranks a player who knows the work may watch, otherwise a resident does. */
  exam(id: string, k: number, to: number) {
    const { h } = this, c = CAREERS[k], u = h.purse(id); if (to < JUDGE.from || !u || !ACTS[c]) return; const d = dayOf(h.now()), b: Bench = { c, to, at: h.now(), mate: this.pick(NAMES) }; this.benches.set(id, b);
    const l = h.here().filter((q) => { const v = h.purse(q.id), s = v && this.sat.get(v); return q.id !== id && v && v !== u && !q.asleep && h.careers.rank(q.id, c) >= to && this.judged.get(this.pair(q.id, id)) !== d && !(s && s.d === d && s.n >= JUDGE.aDay) && ![...this.benches.values()].some((o) => o.asked === q.id); });
    if (!l.length) return this.resident(id, b); const q = this.pick(l); b.asked = q.id; h.tell(q.id, { t: 'judge', name: h.mine(id)?.name ?? '', what: tradeOf(k)!.ranks[to - 1] }); this.note(id, `Прашуваме судија: ${q.name}. Ти почни слободно.`);
  }
  private pair(a: string, b: string) { return [a, b].sort().join(); }
  private resident(id: string, b: Bench) { b.asked = undefined; this.note(id, `Судија ти е ${b.mate} од соседството. Почни слободно!`); }
  /** How it ended. That was decided already, by the grades; the judge only has a word to say. */
  examined(id: string, k: number, passed: boolean) {
    const b = this.benches.get(id), { h } = this; if (!b || b.c !== CAREERS[k]) return; this.benches.delete(id); if (!passed) return;
    const p = h.mine(id), q = b.judge ? h.mine(b.judge) : undefined, v = q && h.purse(q.id); if (!q || !v || !p) return this.note(id, `${b.mate}, судија: „${JUDGE.says[0]}“`);
    const d = dayOf(h.now()), s = this.sat.get(v); this.sat.set(v, { d, n: (s?.d === d ? s.n : 0) + 1 }); this.judged.set(this.pair(q.id, id), d); this.says.set(q.id, { to: id, at: h.now() });
    h.pay(q.id, JUDGE.den, 0, 'Судија на испит'); h.tell(q.id, { t: 'judge', name: p.name, what: tradeOf(k)!.ranks[b.to - 1], over: true });
  }
  private judge(id: string, yes: boolean) {
    const e = [...this.benches].find(([, b]) => b.asked === id && !b.judge), p = this.h.mine(id); if (!e || !p) return; const [who, b] = e; if (!yes) return this.resident(who, b);
    b.judge = id; this.note(who, `Судија ти е ${p.name}!`); this.note(id, `Судија си на ${this.h.mine(who)?.name ?? 'испитот'}. Кога ќе заврши, кажи збор-два.`);
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; n?: unknown; v?: unknown; s?: unknown; id?: unknown }) {
    const p = this.h.mine(id), u = this.h.purse(id); if (!p || !u) return;
    switch (m.do) {
      case 'tap': return this.tap(id, m);
      case 'quit': return this.quit(id);
      case 'see': return this.share(id);
      case 'open': case 'join': case 'leave': return this.team(id, p, u, m.do, m.id);
      case 'judge': return this.judge(id, m.v === 1);
      case 'say': { const s = this.says.get(id), text = JUDGE.says[m.v as number]; if (!s || !text || !Number.isInteger(m.v)) return; this.says.delete(id); return this.note(s.to, `${p.name}, судија: „${text}“`); }
      case 'wear': {
        if (levelOf(u.xp) < CLOTHES.from) return this.note(id, `Работна облека во своја боја имаш од ниво ${CLOTHES.from}`); const v = m.v as number; if (!Number.isInteger(v) || v < -1 || v >= CLOTHES.colours.length) return;
        if (v < 0) { delete u.apron; delete p.apron; } else u.apron = p.apron = v; this.h.touch(); return this.h.changed(id);
      }
    }
  }
  /** A new connection knows nothing yet. */
  back(id: string) { const p = this.h.mine(id), u = this.h.purse(id); if (p && u?.apron !== undefined) p.apron = u.apron; if (this.runs.has(id)) this.tell(id); else this.h.tell(id, { t: 'shift', on: null }); this.share(id); }
  left(id: string) { this.runs.delete(id); this.tokens.delete(id); this.lately.delete(id); this.leave(id); this.benches.delete(id); this.says.delete(id); for (const [who, b] of this.benches) if (b.asked === id && !b.judge) this.resident(who, b); }
  /** Several times a second. */
  step() {
    const { h } = this, t = h.now();
    for (const [id, r] of [...this.runs]) {
      if (!h.mine(id)) { r.gone ??= t; h.careers.fair.lost(id); if (t - r.gone > GONE) this.runs.delete(id); continue; }
      if (r.gone !== undefined) { const ms = t - r.gone; r.until += ms; r.open += r.open > r.gone ? ms : 0; if (r.at !== undefined) { r.at = undefined; } r.gone = undefined; this.tell(id); }
      if (h.rests(id) !== r.c) { this.over(id, r); continue; } // locked up, somebody real to drive, or simply away
      if (!r.asked && t >= r.open) { r.asked = true; this.tell(id); }
      const cup = r.cups[r.marks.length]; if (cup && r.at !== undefined && (t - r.at) / 1000 > cup.s + LINE[2] + OVER) { this.filled(id, r, 3); continue; }
      if (t > r.until + SLACK) { if (r.touched) this.finish(id, r, 3, 'времето истече'); else this.quit(id); }
    }
    for (const [id, b] of this.benches) if (b.asked && !b.judge && t - b.at > JUDGE.waits) this.resident(id, b);
    for (const [id, s] of this.says) if (t - s.at > 120_000) this.says.delete(id);
    const now = [...this.teams.values()].map((q) => `${q.ids.join()}${q.ids.length === 1 && t - q.at >= JOINT.waits}`).join('|'); if (now !== this.told) { this.told = now; for (const p of h.here()) this.share(p.id); }
  }
}
