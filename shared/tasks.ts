/** Three small things to do every day, the same three for everybody. */
export type Did = 'drink' | 'meal' | 'sweet' | 'serve' | 'clean' | 'dog' | 'deliver' | 'race' | 'fish' | 'five' | 'give' | 'walk' | 'drive';
export interface Task { id: Did; text: string; n: number; den: number; xp: number; /** told in steps of so many metres */ step?: number }
export const TASKS: Task[] = [
  { id: 'drink', text: 'Нарачај два пијалаци', n: 2, den: 100, xp: 10 }, { id: 'meal', text: 'Јади нешто во Пролет', n: 1, den: 120, xp: 10 }, { id: 'sweet', text: 'Јади нешто од базарот', n: 1, den: 80, xp: 10 },
  { id: 'serve', text: 'Послужи тројца гости', n: 3, den: 80, xp: 15 }, { id: 'clean', text: 'Исчисти го паркот', n: 1, den: 60, xp: 15 }, { id: 'dog', text: 'Прошетај го Серџо', n: 1, den: 60, xp: 15 },
  { id: 'deliver', text: 'Однеси две нарачки', n: 2, den: 80, xp: 15 }, { id: 'race', text: 'Заврши една трка', n: 1, den: 80, xp: 15 }, { id: 'fish', text: 'Фати три риби', n: 3, den: 80, xp: 15 },
  { id: 'five', text: 'Дај некому пет', n: 1, den: 60, xp: 10 }, { id: 'give', text: 'Помогни на некој во нужда', n: 1, den: 60, xp: 10 },
  { id: 'walk', text: 'Пешачи еден километар', n: 1000, den: 60, xp: 15, step: 100 }, { id: 'drive', text: 'Вози три километри', n: 3000, den: 60, xp: 15, step: 100 },
];
/** On top, for all three. */
export const ALL = { den: 150, xp: 30 };
/** The day in town, which begins at midnight there. */
export const dayOf = (now: number) => Math.floor((now + 3_600_000) / 86_400_000);
let known = -1, list: Task[] = [];
export function todays(day: number): Task[] {
  if (day === known) return list;
  // Walks through all of them in steps, so that two days in a row have nothing in common
  const n = TASKS.length, at = (((day * 2) % n) + n) % n; known = day; return (list = [0, 5, 10].map((k) => TASKS[(at + k) % n]));
}
export interface Today { d: number; n: number[] }
export const cleanDay = (v: unknown): Today | undefined => { const o = v as Today | undefined; return o && Number.isInteger(o.d) && Array.isArray(o.n) && o.n.length === 3 && o.n.every((x) => typeof x === 'number' && x >= 0 && x < 1e6) ? { d: o.d, n: [...o.n] } : undefined; };
