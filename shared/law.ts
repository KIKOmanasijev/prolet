/** Fines with a date, the ladder of sentences, and what shortens one. Pure rules and their words; server/law.ts applies them. */
import { DAY, skopje } from './clock.js';
import type { Bill } from './streets.js';

// Proved by the simulation: do not tune by hand
/** Hours inside; days of cooldown after the full end; unpaid fines never go above this step. */
export const SENTENCE = { hours: [0.5, 2, 12, 24, 168], cool: [3, 5, 7, 10, 14], debts: 3 };
export const SHORTER = { job: 0.05, jobMinutes: 5, jobsDay: 4, jobs: 0.3, behaves: 0.1, lawyer: 0.2, wage: 40 };
/** By step: at least this, or this part of the net worth. */
export const BAIL = [[5000, 0.02], [10_000, 0.03], [25_000, 0.05], [50_000, 0.08], [150_000, 0.15]] as const;
export const GUARD = { takes: 0.5, off: 0.25, refuses: 0.35, price: 0.2 };
/** Days since a fine was seen, and how much of it is due from then on; `soft`: the same for a bill; `docked`: of a wage for what is left after a sentence. */
export const FINE = { early: 0.9, steps: [[1, 1], [3, 1.25], [5, 1.5], [7, 2]], soft: [7, 1.1], docked: 0.2, workOff: 1.5 } as const;
// Careful guesses, may be tuned
export const LAWYER = 0.3, /** part of the sentence that must be over */ BAIL_AFTER = 0.25;
/** From which step, minutes, hours. */
export const LEAVE = { from: 3, minutes: 45, every: 24 };
/** Below this level everything takes longer; below that one nobody comes for a fine. */
export const SLOWER = { below: 10, times: 2 }, NO_WARRANT = 5;
/** Hours: of an absence so many count, and so many are left at least after a longer one. Whoever stays away again and again gets the full time once for each step. */
export const AWAY_COUNTS = 24, AFTER_AWAY = 24, AGAIN = { below: 72, left: 1 };
/** Paying a part: at least so much; from `more` on there are so many days on top, so many times. */
export const PART = { least: 0.1, more: 0.25, days: 3, times: 3 };
/** The officer: hours until the same one is asked again, minutes of play before, metres, seconds to answer, how many times without an answer, and promises to work that were not kept. */
export const VISIT = { again: 2, first: 10, near: 25, answer: 60, silent: 3, promises: 2 };
/** Days without work for the police after a sentence. */
export const NO_POLICE = 7;
export const MOST_BILLS = 20;

const HOUR = 3_600_000;
/** 0: a fine, which can bring the police; 1: a bill, which never does; 2: what is left after a sentence. */
export type Kind = 0 | 1 | 2;
export const REST = 'Остаток по казна';
export const kindOf = (what: string): Kind => (/^(Казна|Бегство)/.test(what) ? 0 : 1);
/** How far a fine can go: seen today, normal, grown, last warning, warrant. */
export const WARRANT = 4;
const STARTS = [0, ...FINE.steps.map(([d]) => d)], TIMES = [FINE.early, ...FINE.steps.map(([, x]) => x)];
const cents = (v: number) => Math.round(v * 100) / 100;

/* ---------- papers ---------- */
/** What a paper costs at this step. */
export const costs = (k: Kind, first: number, step: number) => Math.max(1, Math.round(first * (k === 0 ? TIMES[Math.min(WARRANT, step)] : k === 1 && step ? FINE.soft[1] : 1)));
export const written = (den: number, what: string, k: Kind = kindOf(what)): Bill => ({ den: costs(k, den, 0), what, k, first: den, step: 0 });
/** How long this step lasts, or undefined when nothing comes after it. */
function lasts(k: Kind, step: number, level: number) {
  const slow = level < SLOWER.below ? SLOWER.times : 1;
  if (k === 1) return step ? undefined : FINE.soft[0] * DAY * slow;
  if (k === 2 || step >= WARRANT || (step === WARRANT - 1 && level < NO_WARRANT)) return undefined;
  return (STARTS[step + 1] - STARTS[step]) * DAY * slow;
}
const after = (b: Bill, from: number, level: number): Bill => { const ms = lasts(b.k!, b.step!, level), { due: _, ...rest } = b; return ms === undefined ? rest : { ...rest, due: from + ms }; };
/** It was on their screen: only now the clock begins. */
export function saw(b: Bill, now: number, level: number): Bill {
  if (b.at !== undefined) return b; const n = after({ ...b, at: now }, now, level);
  return n.due !== undefined && b.k === 0 && b.step === 1 ? { ...n, due: now + STARTS[2] * DAY * (level < SLOWER.below ? SLOWER.times : 1) } : n; // from before there were dates: the whole time
}
/** Brings a paper to its present step; the same one when nothing changed. */
export function age(b: Bill, now: number, level: number): Bill {
  if (b.at === undefined) return b;
  if (b.k === 0 && b.step === WARRANT - 1 && b.due === undefined && level >= NO_WARRANT) return after(b, now, level); // no beginner any more
  while (b.due !== undefined && now >= b.due && !(b.k === 0 && b.step === WARRANT)) { const step = b.step! + 1, { g: _, ...rest } = b; b = after({ ...rest, step, den: costs(b.k!, b.first!, step) }, b.due, level); }
  return b;
}
/** They were away for so long. */
export function away(b: Bill, now: number, gap: number): Bill {
  const off = gap - AWAY_COUNTS * HOUR, warrant = b.k === 0 && b.step === WARRANT; if (off <= 0 || b.at === undefined || (b.due === undefined && !warrant)) return b;
  const due = (b.due ?? 0) + off, least = now + (b.g && gap < AGAIN.below * HOUR ? AGAIN.left : AFTER_AWAY) * HOUR;
  return { ...b, at: b.at + off, due: Math.max(due, least), ...(due < least && { g: 1 as const }) };
}
/** More time. With a warrant that means nobody comes until then. */
export const longer = (b: Bill, ms: number, now: number): Bill => (b.k !== 0 || b.at === undefined || (b.due === undefined && b.step !== WARRANT) ? b : { ...b, at: b.at + ms, due: Math.max(now, b.due ?? 0) + ms });
/** So much of it is gone. */
export const less = (b: Bill, den: number): Bill => ({ ...b, den: b.den - den, first: cents((b.first! * (b.den - den)) / b.den) });
export const leastOf = (den: number) => Math.max(1, Math.ceil(den * PART.least));
/** Does so much of it bring more time? */
export const helps = (b: Bill, den: number) => b.k === 0 && den >= b.den * PART.more && (b.more ?? 0) < PART.times;
/** A part is paid; null when it is too little, or not a part. */
export function parted(b: Bill, den: number, now: number): Bill | null {
  if (!Number.isInteger(den) || den < leastOf(b.den) || den >= b.den) return null;
  const more = helps(b, den), n = less(b, den); return more ? { ...longer(n, PART.days * DAY, now), more: (b.more ?? 0) + 1 } : n;
}
/** Will the police come for this one now? */
export const hunted = (b: Bill, now: number) => b.k === 0 && b.step === WARRANT && !((b.due ?? 0) > now);
/** What counts for the wheel: what is left after a sentence does not. */
export const owing = (bills?: Bill[]) => bills?.filter((b) => b.k !== 2).length ?? 0;
/** Never more than so many papers: the two oldest of one kind become one, at the kinder step of both. No denar is lost. */
export function tidy(bills: Bill[]): Bill[] {
  const l = [...bills];
  while (l.length > MOST_BILLS) {
    const k = ([0, 1, 2] as const).find((q) => l.filter((b) => b.k === q).length > 1)!, i = l.findIndex((b) => b.k === k), j = l.findIndex((b, n) => n > i && b.k === k), a = l[i], b = l[j], kind = a.at === undefined || (b.at !== undefined && (a.step! < b.step! || (a.step === b.step && (a.due ?? Infinity) >= (b.due ?? Infinity)))) ? a : b;
    l.splice(j, 1); l[i] = { ...kind, what: ['Казни од порано', 'Сметки од порано', REST][k], den: a.den + b.den, first: cents(a.first! + b.first!), more: Math.min(a.more ?? 0, b.more ?? 0) };
  }
  return l;
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
/** From the file. A paper from before there were dates begins fresh, at the old amount. */
export function cleanBills(v: unknown): Bill[] {
  if (!Array.isArray(v)) return [];
  return tidy(v.filter((b) => num(b?.den) && b.den >= 1).map((b): Bill => {
    const what = String(b.what).slice(0, 80), k: Kind = [0, 1, 2].includes(b.k) ? b.k : kindOf(what), den = Math.min(1e9, Math.round(b.den)); if (!num(b.first)) return { den, what, k, first: den, step: k === 0 ? 1 : 0 };
    const time = (n: 'at' | 'due') => (num(b[n]) ? { [n]: Math.min(Number.MAX_SAFE_INTEGER, Math.round(b[n])) } : {});
    return { den, what, k, first: Math.min(1e9, cents(b.first)), step: num(b.step) ? Math.min(k === 0 ? WARRANT : 1, Math.floor(b.step)) : 0, ...time('at'), ...time('due'), ...(num(b.more) && b.more && { more: Math.min(PART.times, Math.floor(b.more)) }), ...(b.w && { w: 1 as const }), ...(b.g && { g: 1 as const }) };
  }));
}

/* ---------- sentences ---------- */
/** One that runs: its step, from when, how long in full, and what made it shorter. ms */
export interface Term { s: number; from: number; full: number; jobs?: number; fought?: 1; lawyer?: 1; guard?: number }
export interface Record_ { step?: number; cool?: number }
/** What comes next, by the record. */
export const nextStep = (r: Record_, now: number, most = SENTENCE.hours.length) => Math.min(most, now < (r.cool ?? 0) ? Math.min(SENTENCE.hours.length, (r.step ?? 0) + 1) : 1);
/** A new sentence, and the record after it. The cooldown begins at the full end, also for whoever comes out early. */
export function sentenced(r: Record_, now: number, most?: number) {
  const s = nextStep(r, now, most), full = now + SENTENCE.hours[s - 1] * HOUR, dirty = now < (r.cool ?? 0);
  return { s, from: now, full, step: dirty ? Math.max(r.step ?? 0, s) : s, cool: Math.max(dirty ? r.cool! : 0, full + SENTENCE.cool[s - 1] * DAY) };
}
export const untilOf = (t: Term) => Math.round(t.full - (t.full - t.from) * Math.min(0.6, Math.min(SHORTER.jobs, (t.jobs ?? 0) * SHORTER.job) + (t.fought ? 0 : SHORTER.behaves) + (t.lawyer ? SHORTER.lawyer : 0)) - (t.guard ?? 0));
export const bailOf = (s: number, worth: number) => Math.round(Math.max(BAIL[s - 1][0], BAIL[s - 1][1] * worth));
export const bailFrom = (t: Term) => t.from + (t.full - t.from) * BAIL_AFTER;
/** What it costs to leave now. */
export const bailNow = (t: Term, worth: number, now: number) => Math.max(1, Math.ceil((bailOf(t.s, worth) * (untilOf(t) - now)) / (t.full - t.from)));

/* ---------- work inside ---------- */
/** One after the other: things on the floor, potatoes, vests in order of size. `of`: how many right taps it takes. */
export const TASKS = [{ name: 'Измети ја просторијата', how: 'Допри сѐ што лежи на подот', of: 7 }, { name: 'Излупи компири', how: 'Допирај го компирот што уште не е излупен', of: 12 }, { name: 'Преклопи елеци', how: 'Од најмал до најголем', of: 16 }] as const;
export const SIZES = ['S', 'M', 'L', 'XL'];

/* ---------- words ---------- */
/** „2 д 14 ч“, „3 ч 20 мин“, „45 с“. */
export function left(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000)); if (s < 60) return `${s} с`; const m = Math.floor(s / 60); if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60), d = Math.floor(h / 24); return h < 24 ? `${h} ч${h < 10 && m % 60 ? ` ${m % 60} мин` : ''}` : `${d} д${h % 24 ? ` ${h % 24} ч` : ''}`;
}
const DAYS = ['недела', 'понеделник', 'вторник', 'среда', 'четврток', 'петок', 'сабота'], MONTHS = ['јануари', 'февруари', 'март', 'април', 'мај', 'јуни', 'јули', 'август', 'септември', 'октомври', 'ноември', 'декември'];
/** „денес во 18:20“, „утре во 9:05“, „петок во 20:00“, „14 јануари“, by the clock in town. */
export function when(at: number, now: number) {
  const d = new Date(skopje(at)), days = Math.floor(skopje(at) / DAY) - Math.floor(skopje(now) / DAY), clock = `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return days <= 0 ? `денес во ${clock}` : days === 1 ? `утре во ${clock}` : days < 7 ? `${DAYS[d.getUTCDay()]} во ${clock}` : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
export const long = (hours: number) => (hours < 1 ? `${hours * 60} минути` : hours < 24 ? `${hours} часа` : hours === 24 ? 'еден ден' : hours === 168 ? 'една недела' : `${hours / 24} дена`);

/** A paper as its owner sees it. */
export interface Paper { den: number; what: string; k: Kind; step: number; /** not on the screen yet */ fresh?: true; due?: number; /** the amount after that */ next?: number; /** I work this one off */ work?: true }
export const paper = (b: Bill): Paper => ({ den: b.den, what: b.what, k: b.k!, step: b.step!, ...(b.at === undefined && { fresh: true as const }), ...(b.due !== undefined && { due: b.due, ...(!(b.k === 0 && b.step === WARRANT) && { next: costs(b.k!, b.first!, b.step! + 1) }) }), ...(b.w && { work: true as const }) });
/** How it looks: a colour, and a word for whoever does not see colours well. */
export const TONES = [['blue', ''], ['blue', ''], ['yellow', 'Порасна'], ['orange', 'Последна опомена'], ['red', 'Потерница']] as const;
export const toneOf = (p: Paper) => (p.k ? (['grey', ''] as const) : TONES[p.step]);
/** What comes next, in one sentence. `hours`: how long the next sentence for an unpaid fine would be. */
export function comes(p: Paper, now: number, hours: number): string {
  if (p.k === 2) return `Се отплаќа сам, по ${FINE.docked * 100} % од секоја плата. Не расте.`;
  if (p.k === 1) return p.due ? `Ако не платиш до ${when(p.due, now)}, ќе биде ${p.next} ден. Полиција не доаѓа за ова.` : 'Повеќе не расте. Полиција не доаѓа за ова.';
  if (p.step === WARRANT) return p.due && p.due > now ? `До ${when(p.due, now)} никој нема да дојде по тебе.` : `Полицијата ќе те побара. Тогаш избираш: плати, одработи или ${long(hours)} затвор.`;
  if (!p.due) return p.fresh ? 'Рокот почнува сега.' : 'Повеќе не расте. Плати кога ќе можеш.';
  if (!p.step) return `Поевтино е до ${when(p.due, now)}. Потоа е ${p.next} ден.`;
  return `Ако не платиш до ${when(p.due, now)}, станува ${p.next} ден${p.step === WARRANT - 1 ? ' и полицијата ќе те побара' : ''}.`;
}
/** The most urgent first: new ones, warrants, then whatever changes soonest. */
export const urgent = (l: Paper[], now: number) => { const rank = (p: Paper) => (p.fresh ? 0 : p.k === 0 && p.step === WARRANT && !((p.due ?? 0) > now) ? 1 : p.k === 0 ? 2 : p.k === 1 ? 3 : 4); return l.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || (a.p.due ?? Infinity) - (b.p.due ?? Infinity) || a.i - b.i); };

/* ---------- what goes over the wire ---------- */
/** `i` is the place of a paper and `v` the amount I saw on it, so that nobody pays something else than what the button said. */
export type LawAsk = { t: 'law'; /** `seen`: this paper is on my screen, without `i` the officer's page; pay it, or a part (`den`); work it off; tell what I choose (`v`: 0 pay, 1 work, 2 no); an officer looks at somebody's papers; inside: begin a job, tap in it, and the ways out; `vouch`: my answer to a friend */ do: 'see' | 'seen' | 'pay' | 'part' | 'work' | 'answer' | 'check' | 'job' | 'tap' | 'lawyer' | 'bail' | 'guard' | 'leave' | 'vouch'; i?: number; den?: number; id?: string; v?: number };
/** Times are by the clock of the server, which is `now`. */
export interface Inside { s: number; from: number; until: number; full: number; why: string; /** what it costs to leave now; until `bailAt` nobody can */ bail: number; bailAt: number; /** the price, while it is still possible */ lawyer?: number; guard?: number; /** hours, if the guard tells on me */ worse: number; /** jobs that made it shorter, and how many still can today */ jobs: number; more: number; /** the next job begins then */ jobAt: number; /** what I do now */ task?: { kind: number; n: number; show: number[] }; fought?: true; /** outside until then */ out?: number; /** a friend can get me out from then on; missing on the low steps */ leaveAt?: number }
export type LawTold = { t: 'law'; now: number; bills: Paper[]; /** hours, the next time for an unpaid fine */ hours: number; /** until then the next sentence is a longer one, of so many hours */ cool?: number; worse?: number; in?: Inside;
  /** I am put here */ at?: { x: number; y: number }; /** it just began, or is just over */ began?: true; over?: true; /** I was away for long */ back?: true;
  /** an officer stands here: what I owe for the warrants, how many ms I have, and whether they believe that I work it off */ ask?: { by: string; den: number; left: number; work: boolean };
  /** I am on duty: warrants in town, and somebody close by who has one */ duty?: { n: number; near?: { id: string; name: string } }; /** a friend inside asks me */ vouch?: { id: string; name: string } };
