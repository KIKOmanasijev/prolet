/** One quiz in Пролет: tables sign up, questions, points, and who buys the round. The right answer leaves the server only when the time is up. */
import type { Player } from '../shared/protocol.js';
import { usualOf } from '../shared/jobs.js';
import { bill, HOUSE, HOUSE_NAME, MIX, MOST, points, PRIZE, ROUNDS, TIME, verdict, type Mine, type Pick, type Show, type Team } from '../shared/quiz.js';
import { buildWorld } from '../shared/world.js';
import type { Kept } from './purse.js';
import { QUESTIONS, TOPICS } from './questions.js';

export interface Desk {
  now(): number; dice(): number; /** whose browser is connected here */ mine(id: string): Player | undefined; purse(id: string): Kept | undefined;
  pay(id: string, den: number, xp: number, what: string): void; /** from somebody who has left meanwhile */ owes(k: Kept, den: number): void; /** on the table in front of them, already paid */ drink(id: string, drink: number): void;
  /** experience from the small evenings, only a few times a day */ small(id: string): boolean;
}
interface Member { id: string; name: string; k?: Kept; t: number; out?: true; pick?: Pick; turns: number }
interface Side { t: number; p: number; /** what was left of the time, all together: decides when the points are the same */ quick: number; got?: number; a?: number; in?: 1 }
export interface Result { won: number[]; lost?: number; each?: number; /** the people who won */ ids: string[]; names: string[] }

const tables = buildWorld().tables, S = 1000, REGULARS = [0, 2, 7, 4], SURE = [0, 0.8, 0.55, 0.35];
/** One can play at every table in Пролет that is not a café in the centre, a bench, or somewhere else. */
export const quizTable = (t: unknown): t is number => typeof t === 'number' && !!tables[t] && !tables[t].cafe && !tables[t].bench && tables[t].seats.length > 1;
export const tableName = (t: number) => (t === HOUSE ? HOUSE_NAME : tables[t]?.name ?? 'Маса');

const SAYS = {
  hello: ['Чаши горе, телефони долу!', 'Се шепоти само со својата маса.', 'Кој гугла, пее прв на караоке!'],
  all: ['Сите точно! Прелесно, а?', 'Браво, сала! Вака не заработуваме ништо.', 'Сите знаат! Кој го издаде тестот?'],
  none: ['Никој! Ќе се правиме дека не прашав.', 'Тишина… Вардар подзастана од срам.', 'Ниту една маса! Кафе за будење?', 'Никој не погоди. Ни келнерот не знаеше.'],
  some: ['Некој седел во прва клупа!', 'Точно! Другите, глави горе.', 'Ова вреди колку две макијата.', 'Едни слават, други викаат „знаев“.', 'Убаво! Масата до нив ги гледа попреку.'],
  end: ['Поразените, фаќајте се за паричник!', 'Наздравје на победниците!', 'Знаењето е сила, а турата е тура!'],
  zero: ['Нула поени на сите маси. Историја!'],
};
const pickOne = <V>(l: V[], dice: number) => l[Math.min(l.length - 1, Math.floor(dice * l.length))];

/** Questions for one evening: easy to hard, never two of a kind in a row when it can be helped, and those asked longest ago first. `asked`: numbers, the latest at the end. */
export function choose(big: boolean, asked: number[], dice: () => number): number[] {
  const last = new Map<number, number>(); asked.forEach((q, i) => last.set(q, i)); const out: number[] = [];
  (big ? MIX.big : MIX.small).forEach((n, h) => {
    const all = QUESTIONS.flatMap((q, i) => (q[1] === h + 1 && !out.includes(i) ? [i] : [])).sort((a, b) => (last.get(a) ?? -1) - (last.get(b) ?? -1)), fresh = all.filter((i) => !last.has(i)), pool = fresh.length >= n * 2 ? fresh : all.slice(0, Math.max(n, Math.floor(all.length * 0.5)));
    for (let k = 0; k < n && pool.length; k++) { const before = out.length ? QUESTIONS[out[out.length - 1]][0] : '', other = pool.filter((i) => QUESTIONS[i][0] !== before), from = other.length ? other : pool, q = pickOne(from, dice()); out.push(q); pool.splice(pool.indexOf(q), 1); }
  });
  return out;
}

export class Quiz {
  ph: 'join' | 'ask' | 'show' | 'end' = 'join'; until: number; private long: number; ver = 1; over = false; result: Result | null = null;
  private members = new Map<string, Member>(); private sides = new Map<number, Side>(); private n = 0; private list: number[]; private a: string[] = []; private right = 0; private says: string; private house: { ok: boolean; at: number } | null = null; private none = 0; private askedAt = 0;
  /** `waits`: until when the big one waits for a first table. `long`: a planned one asks as many questions as the big one, without its prizes. */
  constructor(private h: Desk, readonly big: boolean, asked: number[], until?: number, private waits = 0, private long_ = big) {
    this.list = choose(long_, asked, () => h.dice()); this.until = until ?? h.now() + TIME.join * S; this.long = Math.max(1, this.until - h.now()); this.says = pickOne(SAYS.hello, h.dice());
  }
  /** Which questions were used so far. */
  get asked() { return this.list.slice(0, this.n); }
  get rounds() { return this.long_ ? ROUNDS.big : ROUNDS.small; }
  /** How long it can take from now, for whoever wants the place next. */
  get ends() { const left = this.rounds - this.n; return this.until + (this.ph === 'end' ? 0 : left * (TIME.ask + TIME.show) * S + (this.ph === 'ask' ? TIME.show * S : 0) + TIME.end * S); }

  tableOf(id: string) { const m = this.members.get(id); return m && !m.out ? m.t : undefined; }
  has(id: string) { return this.tableOf(id) !== undefined; }
  /** Can somebody still sit down with this table, or with a new one? */
  open(t?: number) { return this.ph === 'join' || (this.ph !== 'end' && t !== undefined && this.sides.has(t) && this.n <= Math.ceil(this.rounds / 2)); }
  join(id: string, name: string, t: number) {
    if (this.has(id) || !this.open(t)) return false; const old = this.members.get(id);
    this.members.set(id, { id, name, k: this.h.purse(id), t, turns: 0, ...(old && old.t === t && old.pick && { pick: old.pick }) }); if (!this.sides.has(t)) this.sides.set(t, { t, p: 0, quick: 0 }); this.ver++; return true;
  }
  /** Out before the first question costs nothing; later the table still counts on them for the round. */
  quit(id: string) {
    const m = this.members.get(id); if (!m || m.out || this.ph === 'end') return; if (this.ph === 'join') { this.members.delete(id); if (![...this.members.values()].some((o) => o.t === m.t)) this.sides.delete(m.t); } else { m.out = true; m.pick = undefined; }
    this.ver++;
  }
  /** The organiser ends it: the points so far count. */
  finish() { if (this.ph === 'join') this.over = true; else if (this.ph !== 'end') { if (this.ph === 'ask') this.n--; this.end(); } }
  begin() { if (this.ph === 'join' && this.sides.size) { this.until = this.h.now(); this.ver++; } }
  pick(id: string, a: unknown) {
    const m = this.members.get(id); if (this.ph !== 'ask' || !m || !this.plays(m) || !Number.isInteger(a) || (a as number) < 0 || (a as number) > 3 || m.pick?.a === a || m.turns > 12 || this.h.now() > this.until + TIME.late * S) return;
    m.pick = { a: a as number, at: this.h.now() }; m.turns++; const s = this.sides.get(m.t); if (s) s.in = 1; this.ver++;
    if (this.players().every((o) => o.pick)) this.until = Math.min(this.until, this.h.now() + TIME.grace * S);
  }
  /** Sits at the table they play for, with the page open. */
  private plays(m: Member) { return !m.out && this.h.mine(m.id)?.table === m.t; }
  private players() { return [...this.members.values()].filter((m) => this.plays(m)); }
  private at(t: number) { return [...this.members.values()].filter((m) => m.t === t); }

  step() {
    const t = this.h.now(); if (this.over) return;
    if (this.ph === 'join') {
      if (t < this.until) return; const here = this.players();
      if (!here.length) { if (t < this.waits) { this.until = t + TIME.join * S; this.long = TIME.join * S; this.ver++; return; } this.over = true; return; }
      for (const s of [...this.sides.keys()]) if (!here.some((m) => m.t === s)) { this.sides.delete(s); for (const m of this.at(s)) this.members.delete(m.id); } // signed up and went away
      if (this.sides.size < 2) this.sides.set(HOUSE, { t: HOUSE, p: 0, quick: 0 }); return this.ask();
    }
    if (this.ph === 'ask' && t >= this.until + TIME.late * S) return this.show();
    if (this.ph === 'show' && t >= this.until) { if (this.n >= this.rounds) return this.end(); this.none = this.players().length ? 0 : this.none + 1; if (this.none > 1) { this.over = true; return; } return this.ask(); }
    if (this.ph === 'end' && t >= this.until) this.over = true;
  }
  private phase(ph: Quiz['ph'], s: number) { this.ph = ph; this.long = s * S; this.until = this.h.now() + this.long; this.ver++; }
  private ask() {
    const q = QUESTIONS[this.list[this.n++]], l = [q[3], q[4], q[5], q[6]], d = () => this.h.dice(); for (let i = 3; i > 0; i--) { const j = Math.min(i, Math.floor(d() * (i + 1))); [l[i], l[j]] = [l[j], l[i]]; }
    this.a = l; this.right = l.indexOf(q[3]); for (const m of this.members.values()) { m.pick = undefined; m.turns = 0; } for (const s of this.sides.values()) { s.in = s.a = s.got = undefined; }
    this.house = this.sides.has(HOUSE) ? { ok: d() < SURE[q[1]], at: 0.15 + d() * 0.6 } : null; this.askedAt = this.h.now(); this.phase('ask', TIME.ask);
  }
  private show() {
    let good = 0;
    for (const s of this.sides.values()) {
      const v = s.t === HOUSE ? { a: this.house!.ok ? this.right : (this.right + 1 + Math.floor(this.h.dice() * 3)) % 4, at: 0 } : verdict(this.at(s.t).flatMap((m) => (m.pick && !m.out ? [m.pick] : []))); s.a = v?.a; s.got = 0; if (!v || v.a !== this.right) continue;
      const left = s.t === HOUSE ? this.house!.at : 1 - (v.at - this.askedAt) / (TIME.ask * S); s.got = points(left); s.p += s.got; s.quick += left; good++;
    }
    const adds = QUESTIONS[this.list[this.n - 1]][7]; this.says = adds ?? pickOne(good === 0 ? SAYS.none : good === this.sides.size ? SAYS.all : SAYS.some, this.h.dice()); this.phase('show', TIME.show);
  }
  private ranked() { return [...this.sides.values()].sort((a, b) => b.p - a.p || b.quick - a.quick); }
  private end() {
    const { h } = this, l = this.ranked(), top = l[0]; if (!top || !top.p) { this.result = { won: [], ids: [], names: [] }; this.says = pickOne(SAYS.zero, h.dice()); return this.phase('end', TIME.end); }
    const won = l.filter((s) => s.p === top.p && s.quick === top.quick), last = l[l.length - 1], lost = won.includes(last) ? undefined : last;
    const guests = this.players().filter((m) => won.some((s) => s.t === m.t)), glasses = new Map(guests.map((m) => { const p = h.mine(m.id)!; return [m.id, p.drink !== null && p.drink >= 0 ? p.drink : usualOf(m.k?.drinks ?? [0]) ?? 5] as const; })), payers = lost && lost.t !== HOUSE ? this.at(lost.t) : [];
    const each = bill([...glasses.values(), ...(won.some((s) => s.t === HOUSE) ? REGULARS : [])], payers.length, this.big ? MOST.big : MOST.small);
    if (each) for (const m of payers) { if (h.mine(m.id)) h.pay(m.id, -each, 0, 'Тура за победниците'); else if (m.k) h.owes(m.k, each); }
    for (const m of guests) { h.drink(m.id, glasses.get(m.id)!); if (this.big) h.pay(m.id, PRIZE.den, PRIZE.xp, 'Победа на квизот'); else if (h.small(m.id)) h.pay(m.id, 0, PRIZE.small, 'Победа на квизот'); }
    this.result = { won: won.map((s) => s.t), ...(lost && { lost: lost.t }), ...(each && { each }), ids: guests.map((m) => m.id), names: guests.map((m) => m.name) }; this.says = pickOne(SAYS.end, h.dice()); this.phase('end', TIME.end);
  }

  show_(): Show {
    const { ph } = this, q = this.n ? QUESTIONS[this.list[this.n - 1]] : undefined, told = ph === 'show' || ph === 'end';
    const teams: Team[] = (ph === 'join' ? [...this.sides.values()] : this.ranked()).map((s) => { const m = s.t === HOUSE ? [] : this.at(s.t).filter((o) => !o.out); return { t: s.t, who: m.map((o) => o.name), ids: m.map((o) => o.id), p: s.p, ...(told && { got: s.got ?? 0 }), ...(ph === 'show' && s.a !== undefined && { a: s.a }), ...(ph === 'ask' && (s.in || s.t === HOUSE) && { in: 1 as const }) }; });
    return { k: 'quiz', ...(this.big && { big: 1 as const }), ph, left: Math.max(0, this.until - this.h.now()), long: this.long, of: this.rounds, ...(this.n && { n: this.n }), teams, ...((ph === 'join' || told) && { says: this.says }),
      ...((ph === 'ask' || ph === 'show') && q && { topic: TOPICS[q[0]], q: q[2], a: this.a }), ...(ph === 'show' && { right: this.right }), ...(ph === 'end' && this.result && { won: this.result.won, lost: this.result.lost, each: this.result.each }) };
  }
  mine(id: string): Mine { const t = this.tableOf(id); return t === undefined ? {} : { t, ...((this.ph === 'ask' || this.ph === 'show') && { picks: this.at(t).flatMap((m) => (m.pick && !m.out ? [[m.id, m.pick.a] as [string, number]] : [])) }) }; }
}
