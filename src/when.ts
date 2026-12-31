/** Dates in Macedonian, written out here because not every browser knows the language. */
const MONTHS = ['јануари', 'февруари', 'март', 'април', 'мај', 'јуни', 'јули', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const DAYS = ['Недела', 'Понеделник', 'Вторник', 'Среда', 'Четврток', 'Петок', 'Сабота'];
export const dayOf = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const dateOf = (d: Date) => `${dayOf(d)} ${d.getFullYear()}`;
/** Short, with the hour, by the clock in Kočani: „чет 18:05“. `there`: that clock as if it were UTC, see skopje(). */
export const shortly = (there: number) => { const d = new Date(there); return `${DAYS[d.getUTCDay()].slice(0, 3).toLowerCase()} ${d.toISOString().slice(11, 16)}`; };
export const weekday = (d: Date) => `${DAYS[d.getDay()]}, ${dayOf(d)}`;
