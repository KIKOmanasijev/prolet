/** High fives, and talking to the bartender at the bar. */
/** How close two people must stand, in metres, and how long a raised hand waits. */
export const FIVE_REACH = 2.4, FIVE_WAIT = 8000;
/** What can be said to the bartender. */
export const SAY = { hi: 'Здраво!', table: 'Маса за трујчка има ли?' } as const;
export type Say = keyof typeof SAY;
export const cleanSay = (v: unknown): Say | null => (v === 'hi' || v === 'table' ? v : null);
export const HELLOS = ['Здраво! Како си?', 'Еј, добредојде!', 'Здраво, здраво! Кафенце?', 'О, кој дошол!', 'Добар ден! Има свежо кафе.'];
export const HAVE = ['Има, за вас секогаш! Ајде кај', 'Како да нема! Слободно е кај', 'Имате среќа, слободно е кај'];
export const NONE = ['Леле, сè е полно. Почекајте малку!', 'Нема, ама ќе се стиснеме некако.'];
