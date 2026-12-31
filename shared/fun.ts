/** The rules of the томбола and the party in Пролет that both sides know; see server/tombola.ts and server/party.ts. */
/* ---------- томбола ---------- */
/** Numbers 1 to 60, a card of three rows with five, one from every dozen in a column. Seconds. */
export const TOMBOLA = { most: 60, rows: 3, cols: 5, join: 50, again: 40, call: 7, last: 12, end: 18, /** a wrong shout */ hush: 5 };
/** Denars only when at least so many cards play, and never more than so much a day for one person. */
export const WINS = { row: { den: 10, xp: 10 }, full: { den: 40, xp: 30 }, cards: 3, aDay: 100 };
/** Row after row, sorted down each column. */
export function cardOf(dice: () => number): number[] {
  const { cols, rows, most } = TOMBOLA, wide = most / cols, out: number[] = Array(cols * rows); for (let c = 0; c < cols; c++) { const l = Array.from({ length: wide }, (_, i) => c * wide + i + 1); for (let i = l.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(dice() * (i + 1))); [l[i], l[j]] = [l[j], l[i]]; } l.slice(0, rows).sort((a, b) => a - b).forEach((n, r) => { out[r * cols + c] = n; }); } return out;
}
export const hasRow = (marks: ReadonlySet<number>) => Array.from({ length: TOMBOLA.rows }, (_, r) => r).some((r) => Array.from({ length: TOMBOLA.cols }, (_, c) => r * TOMBOLA.cols + c).every((i) => marks.has(i)));
export const isFull = (marks: ReadonlySet<number>) => marks.size === TOMBOLA.cols * TOMBOLA.rows;

/* ---------- журка ---------- */
/** Seconds. `gone`: how long the desk stays with a DJ who is away, `fresh`: how long a move counts as dancing. */
export const PARTY = { small: 15 * 60, idle: 240, gone: 10, fresh: 7, hype: 20, end: 16, tick: 2, /** ms between two moves of one person */ pace: 260, /** what is left in the meter after it was full */ after: 35, xp: 5, /** how close to the beat, of its length */ near: 0.27 };
/** By number: append only. */
export const MOVES = ['Чекор', 'Раце горе', 'Скок', 'Сврти се'];
/** What the meter gains in one second with so many dancing. */
export const warmth = (dancers: number) => (dancers ? dancers ** 0.7 * 1.3 : 0) - 1.4;
