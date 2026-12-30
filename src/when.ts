/** Dates in Macedonian, written out here because not every browser knows the language. */
const MONTHS = ['јануари', 'февруари', 'март', 'април', 'мај', 'јуни', 'јули', 'август', 'септември', 'октомври', 'ноември', 'декември'];
const DAYS = ['Недела', 'Понеделник', 'Вторник', 'Среда', 'Четврток', 'Петок', 'Сабота'];
export const dayOf = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const dateOf = (d: Date) => `${dayOf(d)} ${d.getFullYear()}`;
export const weekday = (d: Date) => `${DAYS[d.getDay()]}, ${dayOf(d)}`;
