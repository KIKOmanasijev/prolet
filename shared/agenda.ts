/**
 * Events in Пролет that people organise for a time, and the calendar that shows them beside everything else with a time: the big Friday, weddings, and what the town has by itself.
 * Rules both sides know; the server decides (server/agenda.ts), and who has the place is asked in evening.ts.
 */
import { HAPPENINGS } from './calendar.js';
import { dayOf, momentOf } from './clock.js';
import { isFriday, mayStart, QUARTER, type Booked, type Evening } from './evening.js';
import { nextBig } from './quiz.js';

const MIN = 60_000;
/** Goes over the line and into the file by name. `long`: minutes the place is kept. */
export type Hosted = 'karaoke' | 'quiz' | 'mic' | 'tombola' | 'party';
export const WHAT: Record<Hosted, { name: string; about: string; how: string; long: number }> = {
  karaoke: { name: 'Караоке', about: 'Пееш од глава, другите даваат ѕвезди', how: 'Дојди во Пролет и запиши се кај микрофонот. Или само слушај и дели ѕвезди.', long: 45 },
  quiz: { name: 'Квиз', about: 'Масите играат една против друга', how: 'Седни на маса и допри „Играј“. Последната маса ја плаќа турата.', long: 30 },
  mic: { name: 'Отворен микрофон', about: 'Вицеви, приказни и песни', how: 'Запиши се и кажи виц, приказна или песна. Или само слушај и дели ѕвезди.', long: 45 },
  tombola: { name: 'Томбола', about: 'Бесплатна картичка за секого', how: 'Земи картичка, допирај ги извиканите броеви и прв викни „Ред!“ или „Томбола!“.', long: 30 },
  party: { name: 'Журка', about: 'Еден е диџеј, другите танцуваат', how: 'Танцувај во ритам. Кога сите танцуваат, Пролет гори! Ако нема диџеј, стани ти.', long: 45 },
};
export const HOSTED = Object.keys(WHAT) as Hosted[];
export const isHosted = (v: unknown): v is Hosted => typeof v === 'string' && HOSTED.includes(v as Hosted);
/** By number: append only. */
export const MOTTOS = ['Дојди и ти!', 'За добра смеа', 'Без трема, сите сме свои', 'Кој прв, тој прав', 'Доведи и другар', 'За душа'];

/** Minutes, except where it says so. `open`, `shut`: of the day; the last one is over by then. */
export const RULES = { days: 7, ahead: 10, open: 10 * 60, shut: 24 * 60, aDay: 6, den: 100, back: 30, remind: 15, early: 10, waits: 10, /** people */ enough: 2, going: 60, names: 12 };
export const longOf = (k: Hosted) => WHAT[k].long * MIN;
/** „Томбола со Ана“ */
export const titleOf = (k: Hosted, who: string) => `${WHAT[k].name} со ${who}`;

/** Within the hours for it, and never through midnight. */
export function inHours(k: Hosted, at: number) { const m = (at - momentOf(dayOf(at), 0)) / MIN; return m >= RULES.open && at + longOf(k) <= momentOf(dayOf(at), RULES.shut / 60); }
/** Why this cannot be planned for then, or null. */
export function mayPlan(k: Hosted, at: number, now: number, on: Evening | null, booked: readonly Booked[]): string | null {
  if (at % QUARTER || at > momentOf(dayOf(now) + RULES.days + 1, 0) || !inHours(k, at)) return 'Тогаш Пролет не е отворен за настани'; if (at < now + RULES.ahead * MIN) return `Најави барем ${RULES.ahead} минути однапред`;
  return mayStart(k, at, at + longOf(k), on, booked);
}
/** The times that are still free on a day. */
export function freeTimes(k: Hosted, day: number, now: number, on: Evening | null, booked: readonly Booked[]): number[] { const l: number[] = []; for (let m = RULES.open; m < RULES.shut; m += 15) { const at = momentOf(day, m / 60); if (!mayPlan(k, at, now, on, booked)) l.push(at); } return l; }
/** Does the money come back when it is called off now? */
export const comesBack = (at: number, now: number) => at - now >= RULES.back * MIN;

/* ---------- what goes over the line ---------- */
/** `fell`: too few people came, `off`: called off, `over`: it happened. */
export type State = 'on' | 'over' | 'fell' | 'off';
export interface PlanTold { id: number; k: Hosted; at: number; until: number; who: string; m?: number; /** how many say they come, and the first of them */ n: number; names: string[]; /** I organise it */ mine?: 1; /** I said I come */ in?: 1; st?: State }
export interface WedTold { names: [string, string]; from: number; until: number }
export type AgendaAsk = { do: 'plan'; k: Hosted; at: number; m?: number } | { do: 'off' | 'going' | 'stay' | 'begin' | 'end'; id: number } | { do: 'hand'; id: number; to: string };
/** `say`: one line. `new`: announced, `soon`: a quarter of an hour for those who come, `now`: it begins, for the whole town. `took`: what I asked for is planned under this number. */
export interface AgendaTold { now: number; on?: Evening; plans: PlanTold[]; weds: WedTold[]; say?: { is: 'new' | 'soon' | 'now'; id: number }; took?: number }

/* ---------- the calendar ---------- */
export interface Entry { at: number; until: number; name: string; about: string; /** the town has it by itself, every day: small */ quiet?: true; daily?: true; plan?: PlanTold; big?: true; wed?: true; on: boolean }
export interface Day { day: number; list: Entry[] }
export const bookedOf = (t: Pick<AgendaTold, 'plans' | 'weds'>): Booked[] => [...t.plans.filter((p) => !p.st || p.st === 'on').map((p) => ({ kind: p.k, from: p.at, until: p.until })), ...t.weds.map((w) => ({ kind: 'wedding' as const, from: w.from, until: w.until }))];
/** Today and the next seven days. `special`: what the mayor chose for a day. */
export function calendar(t: Pick<AgendaTold, 'plans' | 'weds'>, now: number, special?: { day: number; name: string; about: string } | null): Day[] {
  const today = dayOf(now), out: Day[] = [];
  for (let day = today; day <= today + RULES.days; day++) {
    const list: Entry[] = [], add = (e: Omit<Entry, 'on'>) => { if (e.until > now || e.plan) list.push({ ...e, on: e.plan ? e.plan.st === 'on' : now >= e.at && now < e.until }); };
    for (const p of t.plans) if (dayOf(p.at) === day) add({ at: p.at, until: p.until, name: titleOf(p.k, p.who), about: p.m === undefined ? WHAT[p.k].about : `„${MOTTOS[p.m]}“`, plan: p });
    for (const w of t.weds) if (dayOf(w.from) === day) add({ at: w.from, until: w.until, name: `Свадба: ${w.names.join(' и ')}`, about: 'Целиот град е на гости', wed: true });
    if (isFriday(day)) { const b = nextBig(momentOf(day, 12)); add({ at: b.at, until: b.last, name: 'Големата вечер: квиз и караоке', about: 'Прво квиз, па караоке. Пехари и пијалаци за победниците', big: true }); }
    for (const h of HAPPENINGS) { const from = h.begins(day); if (from === null) continue; const at = momentOf(day, from); if (h.long < 30 && list.some((e) => e.at === at)) continue; add({ at, until: at + h.long * MIN, name: h.name, about: h.about, ...(h.long < 30 && { quiet: true as const, daily: true as const }) }); }
    if (special?.day === day) add({ at: momentOf(day, 0), until: momentOf(day + 1, 0), name: special.name, about: special.about, quiet: true });
    list.sort((a, b) => Number(b.on) - Number(a.on) || a.at - b.at); out.push({ day, list });
  }
  return out;
}
/** What is worth one line for whoever comes into town: what is on in Prolet now, or what comes next today. */
export function headline(t: Pick<AgendaTold, 'plans' | 'weds'>, now: number): Entry | null {
  const l = calendar(t, now)[0].list.filter((e) => (e.plan ? !e.plan.st || e.plan.st === 'on' : e.big || e.wed) && e.until > now); return l.find((e) => e.on) ?? l.filter((e) => e.at > now - RULES.waits * MIN).sort((a, b) => a.at - b.at)[0] ?? null;
}

/* ---------- into somebody's own calendar ---------- */
const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, ''), clean = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\s+/g, ' ');
/** No line longer than 75 bytes, as calendars want it. */
function fold(line: string) { const e = new TextEncoder(), out: string[] = []; let now = '', size = 0; for (const c of line) { const n = e.encode(c).length; if (size + n > 73) { out.push(now); now = ' '; size = 1; } now += c; size += n; } return [...out, now].join('\r\n'); }
export function icsOf(e: { id: string; at: number; until: number; name: string; about: string; url: string }, now: number) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Prolet//Nastani//MK', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${e.id}@prolet`, `DTSTAMP:${utc(now)}`, `DTSTART:${utc(e.at)}`, `DTEND:${utc(e.until)}`, `SUMMARY:${clean(`${e.name}, Пролет`)}`, `DESCRIPTION:${clean(`${e.about} ${e.url}`)}`, `URL:${e.url}`, `LOCATION:${clean('Пролет, во играта')}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean(e.name)}`, `TRIGGER:-PT${RULES.remind}M`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
