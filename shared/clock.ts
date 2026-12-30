/** The time in Kočani, summer and winter, whatever the clock of the machine says. */
export const DAY = 86_400_000;
const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Skopje', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
let hour = NaN, off = 0;
/** How far the clocks there are ahead of UTC, in ms. They only ever change on a full hour. */
function ahead(ms: number) {
  const h = Math.floor(ms / 3_600_000); if (h === hour) return off;
  const p: Record<string, number> = {}; for (const { type, value } of parts.formatToParts(h * 3_600_000)) p[type] = Number(value);
  hour = h; return (off = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - h * 3_600_000);
}
/** What a clock on the square shows, as if it were UTC. */
export const skopje = (ms: number) => ms + ahead(ms);
/** The day in town, which begins at midnight there. */
export const dayOf = (ms: number) => Math.floor(skopje(ms) / DAY);
/** Weeks begin on Monday. */
export const weekOf = (day: number) => Math.floor((day + 3) / 7);
/** The moment when that day has got so far, in hours. */
export function momentOf(day: number, hours: number) { const there = day * DAY + hours * 3_600_000, guess = there - ahead(there); return there - ahead(guess); }
