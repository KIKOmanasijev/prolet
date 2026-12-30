/** Табла: the rules, the same for the server and every browser. Each side counts the points from its own home: 0 to 5 is home, 23 the furthest, 24 the bar. */
export type Side = 0 | 1;
/** How many men each side has on every point, by its own count. What is missing from fifteen is off the board. */
export type Men = [number[], number[]];
/** From which point, with which die. */
export type Move = [from: number, die: number];
export interface Turn { side: Side; dice: [number, number]; moves: Move[] }

export const BAR = 24, ALL = 15;
export const STAKES = [0, 20, 50, 100];
/** Time for one turn; whoever lets this many go by has given up. In ms. */
export const THINKS = 75_000, SLEEPY = 3;
/** Plays when nobody else is there; not a player, so no id. */
export const HOUSE = 'Томица';

export const start = (): Men => { const one = () => { const m = Array<number>(25).fill(0); m[23] = 2; m[12] = 5; m[7] = 3; m[5] = 5; return m; }; return [one(), one()]; };
export const copy = (m: Men): Men => [[...m[0]], [...m[1]]];
export const offOf = (m: Men, s: Side) => ALL - m[s].reduce((a, b) => a + b, 0);
/** How far all men still have to go. */
export const pips = (m: Men, s: Side) => m[s].reduce((a, n, i) => a + n * (i + 1), 0);
export const diceOf = ([a, b]: [number, number]) => (a === b ? [a, a, a, a] : [a, b]);

/** Can this man go, whatever the other dice are? */
function can(m: Men, s: Side, from: number, die: number): boolean {
  const mine = m[s]; if (!mine[from] || (mine[BAR] && from !== BAR)) return false;
  const to = from - die; if (to >= 0) return m[1 - s][23 - to] < 2;
  for (let i = 6; i <= BAR; i++) if (mine[i]) return false; // all have to be home first
  if (to < -1) for (let i = from + 1; i < 6; i++) if (mine[i]) return false; // a bigger die only takes the one furthest back
  return true;
}
/** Moves one man, in place; true when that hit somebody. */
export function apply(m: Men, s: Side, [from, die]: Move): boolean { const to = from - die; m[s][from]--; if (to < 0) return false; m[s][to]++; const o = m[1 - s]; if (!o[23 - to]) return false; o[23 - to] = 0; o[BAR]++; return true; }
const without = (left: number[], die: number) => { const i = left.indexOf(die); return [...left.slice(0, i), ...left.slice(i + 1)]; };
/** How many of these dice can be played at most. */
function most(m: Men, s: Side, left: number[], memo: Map<string, number>): number {
  if (!left.length) return 0; const key = `${m[0]}|${m[1]}|${left}`, had = memo.get(key); if (had !== undefined) return had;
  let best = 0; search: for (const die of new Set(left)) for (let f = BAR; f >= 0; f--) if (can(m, s, f, die)) { const n = copy(m); apply(n, s, [f, die]); best = Math.max(best, 1 + most(n, s, without(left, die), memo)); if (best === left.length) break search; }
  memo.set(key, best); return best;
}
/** What may be played next: as many dice as possible must be used, and with only one of two, the bigger one. Empty: the turn is over. */
export function steps(m: Men, s: Side, left: number[]): Move[] {
  const memo = new Map<string, number>(), n = most(m, s, left, memo); if (!n) return []; const out: Move[] = [];
  for (const die of new Set(left)) for (let f = BAR; f >= 0; f--) if (can(m, s, f, die)) { const a = copy(m); apply(a, s, [f, die]); if (1 + most(a, s, without(left, die), memo) === n) out.push([f, die]); }
  if (n === 1 && left.length === 2 && left[0] !== left[1]) { const big = out.filter(([, d]) => d === Math.max(...left)); if (big.length) return big; }
  return out;
}
/** The board after a whole turn, or null when it is against the rules. */
export function played(m: Men, s: Side, dice: [number, number], moves: unknown): Men | null {
  if (!Array.isArray(moves) || moves.length > 4) return null; const a = copy(m); let left = diceOf(dice);
  for (const v of moves) { const ok = Array.isArray(v) && steps(a, s, left).find(([f, d]) => f === v[0] && d === v[1]); if (!ok) return null; apply(a, s, ok); left = without(left, ok[1]); }
  return steps(a, s, left).length ? null : a;
}
/** 1 for a win, 2 when the other one has not taken off a single man. */
export const worth = (m: Men, winner: Side) => (offOf(m, (1 - winner) as Side) ? 1 : 2);

/* ---------- somebody to play against ---------- */
/** How good this looks for a side that has just moved. */
function likes(m: Men, s: Side): number {
  const me = m[s], o = m[1 - s]; let v = (pips(m, (1 - s) as Side) - pips(m, s)) * 0.45 + offOf(m, s) * 4 + o[BAR] * 9, back = -1; for (let i = BAR; i >= 0; i--) if (o[i]) { back = i; break; }
  let row = 0;
  for (let i = 0; i < 24; i++) {
    if (me[i] >= 2) { row++; v += (i < 6 ? 4.2 : i < 12 ? 2.4 : 1.2) + row * 0.9 - Math.max(0, me[i] - 3) * 1.1; } else row = 0;
    // One alone, with somebody of theirs still behind it: worse the more dice hit it, and the longer its way was
    if (me[i] === 1) { let danger = 0; for (let k = 1; k <= 24; k++) { const f = 23 - i + k; if (f <= BAR && o[f]) danger += k <= 6 ? 11 + k : k <= 12 ? 4 : 1; } v -= (danger / 36) * (6 + (23 - i) * 0.42); }
  }
  if (back < 0) return v + 1000; return v;
}
/** The whole turn a decent player would make. */
export function thinks(m: Men, s: Side, dice: [number, number]): Move[] {
  let best: Move[] = [], top = -Infinity; const seen = new Set<string>();
  const go = (a: Men, left: number[], path: Move[]) => {
    const key = `${a[0]}|${a[1]}|${left}`; if (seen.has(key)) return; seen.add(key); const next = steps(a, s, left);
    if (!next.length) { const v = likes(a, s); if (v > top) { top = v; best = path; } return; }
    for (const mv of next) { const b = copy(a); apply(b, s, mv); go(b, without(left, mv[1]), [...path, mv]); }
  };
  go(m, diceOf(dice), []); return best;
}

/** What everybody at the table sees. */
export interface Seen {
  names: [string, string | null]; /** whose browser each side is; '' for the house, null while a place is free */ ids: [string, string | null]; stake: number;
  men: Men; turn: Side; dice: [number, number]; /** how many turns there were */ n: number; /** the last of them, the newest at the end */ log: Turn[]; /** ms until time is up */ left: number;
  over?: { win: Side; mars: boolean; /** gave up, or left */ quit?: boolean; den: number };
}
