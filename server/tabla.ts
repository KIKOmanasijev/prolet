/** The games of табла in town: one at a table. Dice are thrown and every turn is checked here. */
import { GROWN, NEWCOMER } from '../shared/together.js';
import { levelOf } from '../shared/jobs.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { apply, copy, diceOf, HOUSE, offOf, played, SLEEPY, STAKES, start, steps, thinks, THINKS, worth, type Men, type Seen, type Side, type Turn } from '../shared/tabla.js';
import { dayOf } from '../shared/tasks.js';
import { buildWorld } from '../shared/world.js';
import type { Kept } from './purse.js';

export interface Salon {
  now(): number; dice(): number; /** whose browser is connected here */ mine(id: string): Player | undefined; here(): Player[]; purse(id: string): Kept | undefined; changed(id: string): void; tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void;
  pay(id: string, den: number, xp: number, what: string): void; /** from somebody who has left meanwhile */ owes(k: Kept, den: number): void;
}
interface Game { table: number; ids: [string, string | null]; names: [string, string | null]; stake: number; men: Men; turn: Side; dice: [number, number]; n: number; log: Turn[]; at: number; idle: [number, number]; ver: number; gone: [number, number]; /** the house takes its time */ think: number; /** whoever closes the page still pays */ purses: [Kept | undefined, Kept | undefined] }

const CALLS = 300_000, GONE = 60_000, HOUSE_PAYS = 6, FRIENDS_PAY = 12, LONG = 10;
const tables = buildWorld().tables, one = (v: unknown, most: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= most;
export const playable = (table: unknown) => { const t = typeof table === 'number' ? tables[table] : undefined; return !!t && !t.bench && t.seats.length > 1; };

export class Tabla {
  private games = new Map<number, Game>(); /** which version of which game somebody has */ private sent = new Map<string, string>(); private called = new Map<number, number>(); private wins = new Map<string, { day: number; n: number }>(); private vers = 0;
  dirty = false;
  constructor(private h: Salon) {}

  /* ---------- kept while the server restarts ---------- */
  save(): unknown[] { this.dirty = false; return [...this.games.values()].filter((g) => g.ids[1] !== null).map(({ table, ids, names, stake, men, turn, dice, n, log }) => ({ table, ids, names, stake, men, turn, dice, n, log })); }
  load(list: unknown) {
    if (!Array.isArray(list)) return; const t = this.h.now();
    for (const v of list.slice(0, 200)) {
      const g = v as Game, side = (m: unknown) => Array.isArray(m) && m.length === 25 && m.every((k) => one(k, 15)) && m.reduce((a: number, b: number) => a + b, 0) <= 15;
      if (!g || !playable(g.table) || !Array.isArray(g.men) || !g.men.every(side) || g.men.length !== 2 || ![0, 1].includes(g.turn) || !Array.isArray(g.dice) || g.dice.length !== 2 || !g.dice.every((d) => one(d, 6) && d > 0) || !STAKES.includes(g.stake) || !Array.isArray(g.ids) || !g.ids.every((i) => typeof i === 'string') || !Array.isArray(g.names) || !g.names.every((i) => typeof i === 'string') || !one(g.n, 1e6)) continue;
      this.games.set(g.table, { table: g.table, ids: [g.ids[0], g.ids[1]], names: [g.names[0], g.names[1]], stake: g.stake, men: copy(g.men), turn: g.turn, dice: [g.dice[0], g.dice[1]], n: g.n, log: [], at: t, idle: [0, 0], ver: ++this.vers, gone: [t, t], think: 0, purses: [undefined, undefined] });
    }
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; stake?: unknown; moves?: unknown; n?: unknown }) {
    const { h } = this, p = h.mine(id); if (!p) return;
    const g = p.table === null ? undefined : this.games.get(p.table), side = g ? (g.ids.indexOf(id) as Side | -1) : -1;
    if (m.do === 'quit') { if (!g || side < 0) return; if (g.ids[1] === null) { this.games.delete(g.table); this.mark(id, false); return; } return this.end(g, (1 - side) as Side, true); }
    if (m.do === 'play') {
      if (!g || side < 0 || g.ids[1] === null || g.turn !== side || m.n !== g.n) return; const men = played(g.men, g.turn, g.dice, m.moves); if (!men) { this.sent.delete(id); return; } // shows them the board as it is
      g.idle[g.turn] = 0; return this.next(g, men, m.moves as Turn['moves']);
    }
    if (m.do !== 'open' && m.do !== 'house') return;
    if (p.table === null || !playable(p.table) || p.asleep) return;
    if (g) {
      if (g.ids[1] !== null) return void h.tell(id, { t: 'note', text: 'На оваа маса веќе се игра табла' });
      if (m.do === 'house') { if (side === 0) { g.stake = 0; this.begin(g, '', HOUSE); } return; }
      if (side === 0) { if (STAKES.includes(m.stake as number) && !this.poor(id, m.stake as number)) { g.stake = m.stake as number; g.ver = ++this.vers; } return; }
      if (m.stake !== g.stake) return void this.sent.delete(id); // it was changed a moment ago
      if (this.poor(id, g.stake) || (this.h.purse(id) && this.h.purse(id) === this.h.purse(g.ids[0]))) return; return this.begin(g, id, p.name);
    }
    const stake = m.do === 'house' ? 0 : (m.stake as number); if (!STAKES.includes(stake) || this.poor(id, stake)) return;
    const t = h.now(), made: Game = { table: p.table, ids: [id, null], names: [p.name, null], stake, men: start(), turn: 0, dice: [1, 1], n: 0, log: [], at: t, idle: [0, 0], ver: ++this.vers, gone: [0, 0], think: 0, purses: [undefined, undefined] };
    this.games.set(p.table, made); this.mark(id, true); if (m.do === 'house') return this.begin(made, '', HOUSE);
    if (h.here().every((q) => q.id === id || q.table !== p.table) && t - (this.called.get(p.table) ?? -Infinity) > CALLS) { this.called.set(p.table, t); const at = tables[p.table]; h.all({ t: 'note', text: `${p.name} бара соиграч за табла: ${at.cafe ?? (at.turn !== undefined ? 'Green Hub' : 'Пролет')}${stake ? `, влог ${stake} ден` : ''}` }); }
  }
  /** Says why, when somebody cannot play for this much. */
  private poor(id: string, stake: number): boolean {
    if (!stake) return false; const u = this.h.purse(id), no = (text: string) => { this.h.tell(id, { t: 'note', text }); return true; };
    if (!u || u.coins < stake) return no(`Влогот е ${stake} ден, а имаш ${u?.coins ?? 0}`);
    return levelOf(u.xp) < GROWN && (u.gave ?? 0) + stake > NEWCOMER ? no(`До ниво ${GROWN} играј без влог`) : false;
  }
  /** The board lies in front of whoever opened it, for everybody to see. */
  private mark(id: string, on: boolean) { const p = this.h.mine(id); if (!p || !!p.tabla === on) return; if (on) p.tabla = 1; else delete p.tabla; this.h.changed(id); }

  /* ---------- the game ---------- */
  private die() { return 1 + Math.floor(this.h.dice() * 6) % 6; }
  private begin(g: Game, id: string, name: string) {
    g.ids[1] = id; g.names[1] = name; let a = this.die(), b = this.die(); for (let i = 0; a === b && i < 50; i++) { a = this.die(); b = this.die(); } if (a === b) b = (a % 6) + 1;
    g.turn = a > b ? 0 : 1; g.dice = [a, b]; this.fresh(g);
  }
  private fresh(g: Game) { const t = this.h.now(); g.at = t; g.ver = ++this.vers; g.think = t + 1700 + this.h.dice() * 900 + (g.log.at(-1)?.moves.length ?? 0) * 420; this.dirty = true; }
  private next(g: Game, men: Men, moves: Turn['moves']): void {
    g.log = [...g.log.slice(-3), { side: g.turn, dice: g.dice, moves }]; g.men = men; g.n++;
    if (!men[g.turn].some(Boolean)) return this.end(g, g.turn);
    g.turn = (1 - g.turn) as Side; g.dice = [this.die(), this.die()];
    // Nothing to play with these: the other one again. Everybody sees the dice in what was played
    if (!steps(men, g.turn, diceOf(g.dice)).length && g.log.length < 200) return this.next(g, men, []);
    this.fresh(g);
  }
  private end(g: Game, win: Side, quit = false) {
    const { h } = this, lose = (1 - win) as Side, w = g.ids[win], l = g.ids[lose], mars = !quit && worth(g.men, win) === 2, long = g.n >= LONG; let den = 0; this.dirty = true;
    if (w && l) {
      const from = h.purse(l) ?? g.purses[lose], to = h.purse(w); if (g.stake && from && to && from !== to) { den = Math.min(g.stake, from.coins); from.gave = (from.gave ?? 0) + den; if (den) { if (h.purse(l)) h.pay(l, -den, 0, 'Влог за табла'); else h.owes(from, den); h.pay(w, den, 0, 'Добиена табла'); } }
      if (long && this.may(w, FRIENDS_PAY)) h.pay(w, g.stake ? 0 : (den = 10), mars ? 16 : 10, 'Победа на табла'); if (long && !quit && this.may(l, FRIENDS_PAY)) h.pay(l, 0, 4, 'Добра игра');
    } else if (w && long && !quit && this.may(w, HOUSE_PAYS)) h.pay(w, (den = mars ? 25 : 15), mars ? 12 : 8, `Победа над ${HOUSE}`);
    g.ver = ++this.vers; const seen = { ...this.view(g), over: { win, mars, ...(quit && { quit }), den } }; this.games.delete(g.table); this.mark(g.ids[0], false);
    const told = new Set(h.here().filter((p) => p.table === g.table).map((p) => p.id)); for (const id of [w, l]) if (id && h.mine(id)) told.add(id); for (const id of told) { this.sent.delete(id); h.tell(id, { t: 'tabla', g: seen }); }
  }
  /** So many games a day are worth something. */
  private may(id: string, most: number) { const day = dayOf(this.h.now()), had = this.wins.get(id), n = had?.day === day ? had.n : 0; if (n >= most) return false; this.wins.set(id, { day, n: n + 1 }); return true; }
  private view(g: Game): Seen { return { names: g.names, ids: g.ids, stake: g.stake, men: g.men, turn: g.turn, dice: g.dice, n: g.n, log: g.log, left: g.ids[1] === null ? 0 : Math.max(0, g.at + THINKS - this.h.now()) }; }

  /** Several times a second. */
  step() {
    if (!this.games.size && !this.sent.size) return; const { h } = this, t = h.now();
    for (const g of [...this.games.values()]) {
      let over = false;
      for (const s of [0, 1] as const) {
        const id = g.ids[s]; if (!id || over) continue; const p = h.mine(id);
        if (p && !p.asleep && p.table === g.table) { g.gone[s] = 0; g.purses[s] = h.purse(id); if (s === 0) this.mark(id, true); continue; }
        // Stood up: that is the end. Away for a moment, like while the page loads again: wait
        if (g.ids[1] === null) { this.games.delete(g.table); this.mark(id, false); over = true; } else if (!g.gone[s]) g.gone[s] = t; else if (t - g.gone[s] > (p && !p.asleep ? 1500 : GONE)) { this.end(g, (1 - s) as Side, true); over = true; }
      }
      if (over || g.ids[1] === null) continue;
      if (g.ids[g.turn] === '') { if (t >= g.think) { const mv = thinks(g.men, g.turn, g.dice), men = copy(g.men); for (const m of mv) apply(men, g.turn, m); this.next(g, men, mv); } }
      else if (t - g.at > THINKS + 1500) { if (++g.idle[g.turn] >= SLEEPY) this.end(g, (1 - g.turn) as Side, true); else { const mv = thinks(g.men, g.turn, g.dice), men = copy(g.men); for (const m of mv) apply(men, g.turn, m); this.next(g, men, mv); } }
    }
    const here = h.here(), now = new Set<string>();
    for (const p of here) { const g = p.table === null ? undefined : this.games.get(p.table); if (!g) continue; now.add(p.id); const k = `${g.table}:${g.ver}`; if (this.sent.get(p.id) === k) continue; this.sent.set(p.id, k); h.tell(p.id, { t: 'tabla', g: this.view(g) }); }
    for (const id of [...this.sent.keys()]) if (!now.has(id)) { this.sent.delete(id); if (h.mine(id)) h.tell(id, { t: 'tabla', g: null }); }
  }
  /** A new connection knows nothing yet. */
  back(id: string) { this.sent.delete(id); }
}
/** For tests: is somebody off the board completely? */
export const done = (m: Men, s: Side) => offOf(m, s) === 15;
