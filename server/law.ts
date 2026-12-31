/** Fines with a date, the officer who asks for them, and sentences. Everything is kept in the purse as times, so nothing has to run while somebody is away. */
import type { CareerId } from '../shared/careers.js';
import { DAY, dayOf, skopje } from '../shared/clock.js';
import { costOf } from '../shared/garage.js';
import { age, away, bailFrom, bailNow, bailOf, FINE, GUARD, helps, hunted, LAWYER, LEAVE, left, less, longer, NO_POLICE, nextStep, paper, parted, REST, saw, SENTENCE, sentenced, SHORTER, TASKS, tidy, untilOf, VISIT, WARRANT, when, written, type LawAsk, type LawTold } from '../shared/law.js';
import { LITTER } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { freeSpot, inPrison, PRISON, prisonSpot } from '../shared/station.js';
import type { Bill } from '../shared/streets.js';
import { buildWorld } from '../shared/world.js';
import type { Kept } from './purse.js';
import { cleanStreet, type StreetKept } from './streetrace.js';

/** All times in ms. `step`, `cool`: the record, the last step and until when the next one is higher. While inside: `s` the step, `most` the highest one for this reason, from, full and earlier end, why; jobs done, [day, jobs that counted]; lawyer, ms the guard took off, guard asked; outside until, last time outside; `here`: last time in town; `wd`: the last day they worked a fine off, `promise`: how often they only said so. */
export interface LawKept { step?: number; cool?: number; s?: number; most?: number; from?: number; full?: number; until?: number; why?: string; jobs?: number; jd?: [number, number]; fought?: 1; lawyer?: 1; guard?: number; asked?: 1; out?: number; leave?: number; here?: number; wd?: number; promise?: number; /** began while they were away, and nobody told them yet */ unread?: 1; /** night races, see streetrace.ts */ street?: StreetKept }
const TERM = ['s', 'most', 'from', 'full', 'until', 'why', 'jobs', 'jd', 'fought', 'lawyer', 'guard', 'asked', 'out', 'leave'] as const, KEPT = new Set<string>([...TERM, 'step', 'cool', 'here', 'wd', 'promise', 'unread', 'street', '__proto__']);
export function cleanLaw(v: unknown, now: number): LawKept | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined; const o = v as Record<string, unknown>, out: Record<string, unknown> = Object.fromEntries(Object.entries(o).filter(([k]) => !KEPT.has(k))); // what another version put there stays
  const n = (k: string, max = Number.MAX_SAFE_INTEGER) => { const x = o[k]; if (typeof x === 'number' && Number.isFinite(x) && x > 0) out[k] = Math.min(max, Math.round(x)); };
  n('step', SENTENCE.hours.length); n('cool', now + 60 * DAY); n('here'); n('wd'); n('promise', 99); if (o.unread) out.unread = 1; { const street = cleanStreet(o.street, now); if (street) out.street = street; } if (!out.step) delete out.cool;
  const { s, from, full, until } = o as Record<string, number>; if (![s, from, full, until].every((x) => Number.isFinite(x) && x > 0) || !SENTENCE.hours[s - 1] || full <= from) return out as LawKept;
  // Longer than any sentence there is: a mistake in the file
  const end = Math.min(full, now + 8 * DAY); Object.assign(out, { s, from: Math.min(from, end - 1), full: end, until: Math.min(until, end) }); n('most', SENTENCE.hours.length); n('jobs', 1000); n('guard', 8 * DAY); n('out', now + LEAVE.minutes * 60_000); n('leave');
  for (const k of ['fought', 'lawyer', 'asked']) if (o[k]) out[k] = 1; if (typeof o.why === 'string') out.why = o.why.slice(0, 80); if (Array.isArray(o.jd) && o.jd.length === 2 && o.jd.every((x) => Number.isInteger(x) && x >= 0)) out.jd = [o.jd[0], o.jd[1]];
  return out as LawKept;
}

export interface LawHost {
  now(): number; dice(): number; /** everybody whose browser is connected here */ here(): Player[]; purse(id: string): Kept | undefined; /** did they do anything lately? */ alive(id: string): boolean;
  tell(id: string, m: ServerMsg): void; /** something in a purse changed */ touch(): void; /** the amount of papers changed */ told(id: string): void;
  pay(id: string, den: number, xp: number, what: string): void; /** the town gets it */ earn(den: number, what: 'tickets' | 'fines'): void;
  /** out of wherever they are, onto this spot */ put(id: string, x: number, y: number): void; /** ends everything they are doing */ stop(id: string): void; changed(id: string): void;
  /** in the middle of something nobody should be called away from */ busy(id: string): boolean; /** players on duty as police */ duty(): string[]; /** how fast the car is they sit in */ speed(id: string): number;
  /** the career is closed until then */ close(id: string, c: CareerId, until: number): void; /** an officer looked at somebody's papers */ checked(officer: string): void;
  /** the town's own officer walks up, and says something */ officer(p: Player, say: string): void; /** this seat in that car would be the driver's */ wheel(id: string, car: unknown): boolean; count(what: string): void;
}
/** Only until the next start. `from`: when they came, or when the warrant began. */
interface Memory { from: number; seen: number; asked: number; silent: number; ask?: { by: string; officer?: string; until: number; shown?: true }; task?: { kind: number; n: number; show: number[] }; jobAt: number; warned?: true; noted: number }

/** What a prisoner may still do; everything else, also what later versions bring, is closed by itself. */
const INSIDE = new Set(['move', 'chat', 'say', 'sit', 'stand', 'order', 'tabla', 'phone', 'mic', 'reach', 'whisper', 'sig', 'laptop', 'wear', 'hand', 'deed', 'five', 'act', 'reply', 'pick', 'part', 'block', 'jump', 'yell', 'law', 'pay', 'career', 'quit', 'bye']);
/** The town's own officer. */
export const OFFICER = 'Полицаец Трајче';
const MINUTE = 60_000, HOUR = 60 * MINUTE, world = buildWorld();
const worthOf = (u: Kept) => u.coins + (u.car === undefined ? 0 : costOf(u.car) / 2) + (u.moped === undefined ? 0 : costOf(u.moped) / 2);

export class Law {
  private mem = new WeakMap<Kept, Memory>(); private vouches = new Map<string, { from: string; at: number }>(); /** who was told what about warrants */ private duty = new Map<string, string>(); /** once a day for each pair */ private pairs = new Set<string>();
  constructor(private h: LawHost) {}
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private memory(u: Kept): Memory { let m = this.mem.get(u); if (!m) this.mem.set(u, (m = { from: this.h.now(), seen: this.h.now(), asked: -Infinity, silent: 0, jobAt: 0, noted: -Infinity })); return m; }
  private ids(u: Kept) { return this.h.here().filter((p) => this.h.purse(p.id) === u).map((p) => p.id); }

  /* ---------- for the rest of the town ---------- */
  /** Nothing going on that they should not be called away from. */
  calm(id: string) { const p = this.h.here().find((q) => q.id === id), u = this.h.purse(id); return !!p && !!u && !this.holds(id) && !this.memory(u).ask && !p.asleep && this.h.alive(id) && !this.h.busy(id) && Math.abs(this.h.speed(id)) < 2; }
  /** Do they serve a sentence, and are they in the room or out with a friend? */
  holds(id: string): 'prison' | 'leave' | undefined { const l = this.h.purse(id)?.law, t = this.h.now(); return l?.until && l.until > t ? ((l.out ?? 0) > t ? 'leave' : 'prison') : undefined; }
  /** Something to pay later. */
  bill(id: string, den: number, what: string) {
    const u = this.h.purse(id); if (!u || den <= 0) return; const b = written(den, what); u.bills = tidy([...(u.bills ?? []), b]); this.h.touch(); this.h.told(id); this.send(u);
    this.note(id, `${what}: ${b.den} ден. Плати на лентата под парите.`);
  }
  /** What they keep of a pay. */
  earned(id: string, den: number, c: CareerId): number {
    const u = this.h.purse(id), t = this.h.now(); if (!u?.bills?.length || den <= 0) return den; let keep = den;
    const w = u.bills.findIndex((b) => b.w); if (w >= 0 && c === 'town') {
      const b = u.bills[w], off = Math.min(b.den, Math.round(keep * FINE.workOff)), l = (u.law ??= {}), today = dayOf(t); keep = Math.max(0, keep - Math.ceil(off / FINE.workOff)); delete l.promise;
      if (off >= b.den) u.bills.splice(w, 1); else u.bills[w] = less(b, off); this.h.earn(off, 'tickets'); this.note(id, off >= b.den ? `${b.what}: одработено до последен денар!` : `Одработи ${off} ден. Остануваат ${b.den - off} ден.`);
      // On a day with work for the town the clock stands still
      if (l.wd !== today) { l.wd = today; u.bills = u.bills.map((q) => longer(q, DAY, t)); }
    }
    const r = u.bills.findIndex((b) => b.k === 2); if (r >= 0) { const b = u.bills[r], off = Math.min(b.den, Math.floor(keep * FINE.docked)); if (off > 0) { keep -= off; if (off >= b.den) u.bills.splice(r, 1); else u.bills[r] = less(b, off); this.h.earn(off, 'tickets'); } }
    if (keep !== den) { this.h.touch(); this.h.told(id); this.send(u); } return keep;
  }
  /** They hit somebody while they were out. */
  fought(id: string) { const u = this.h.purse(id), l = u?.law; if (!u || !l?.until || l.fought || !this.holds(id)) return; l.fought = 1; this.count(u); this.note(id, 'Тепачка додека трае казната: доброто однесување веќе не се брои.'); this.send(u); }
  /** Everything they owe, the oldest first, as far as the money goes. */
  payAll(id: string) {
    const u = this.h.purse(id); if (!u) return; let paid = 0; while (u.bills?.length && u.bills[0].den <= u.coins - paid) paid += u.bills.shift()!.den;
    if (!paid) { if (u.bills?.length) this.note(id, 'Уште немаш доволно за најстарата сметка. Може и дел, во „Сметки“.'); return; }
    this.takes(u, id, paid, u.bills?.length ? 'Дел од сметките се платени' : 'Сите сметки се платени');
  }
  private takes(u: Kept, id: string, den: number, what: string) { this.h.pay(id, -den, 0, what); this.h.earn(den, 'tickets'); const m = this.memory(u); if (m.ask && !u.bills?.some((b) => hunted(b, this.h.now()))) this.answered(u, id, 'ја плати казната'); this.send(u); }

  /** May this message not pass, because of a sentence? Says why. */
  stops(id: string, m: Record<string, unknown>): boolean {
    const how = this.holds(id); if (!how) return false; const u = this.h.purse(id)!, t = m.t as string;
    const no = (text: string) => { const k = this.memory(u), now = this.h.now(); if (now - k.noted > 2500) { k.noted = now; this.note(id, text); } return true; };
    if (how === 'leave') return t === 'drive' || t === 'work' || t === 'race' || (t === 'race2' && /^(in|try|go)$/.test(String(m.do))) || (t === 'leash' && m.on === true) || (t === 'fish' && m.do === 'cast') || (t === 'board' && this.h.wheel(id, m.c)) ? no('Надвор си со пријател: без работа и без волан. Сѐ друго може.') : false;
    if (t === 'move') return !inPrison(Number(m.x), Number(m.y));
    if (t === 'tabla' && m.do === 'open' && m.stake) return no('Во затвор се игра без влог.');
    if (INSIDE.has(t) && !(t === 'sit' && world.tables[m.table as number]?.cafe !== PRISON) && !(t === 'deed' && m.what !== 'eat') && !(t === 'act' && (m.what === 'money' || m.what === 'thing'))) return false;
    return no(`Во затвор си. Слободно: ${when(u.law!.until!, this.h.now())}.`);
  }

  /* ---------- sentences ---------- */
  /** The one way into prison. `most`: the highest step for this reason; `fine`: taken from the money, the rest stays to be paid from wages. */
  sentence(id: string, why: string, { most = SENTENCE.hours.length, fine = 0, keep = 0 }: { most?: number; fine?: number; /** so much stays in the pocket */ keep?: number } = {}) {
    const { h } = this, u = h.purse(id), t = h.now(); if (!u) return; const l = (u.law ??= {}), cash = Math.max(0, Math.min(u.coins - keep, fine));
    if (cash) { h.pay(id, -cash, 0, why); h.earn(cash, 'fines'); }
    // One sentence settles every fine; what is still owed never brings the police again
    const all = u.bills ?? [], rest = fine - cash + all.reduce((s, b) => s + (b.k === 1 ? 0 : b.den), 0); u.bills = [...all.filter((b) => b.k === 1), ...(rest > 0 ? [{ den: rest, what: REST, k: 2 as const, first: rest, step: 0, at: t }] : [])]; h.told(id);
    if (l.until && l.until > t) { if (!l.why?.includes(why)) l.why = `${l.why}, ${why.toLowerCase()}`.slice(0, 80); h.touch(); return this.send(u); }
    this.begins(u, why, most); h.count('sentence'); h.close(id, 'police', t + NO_POLICE * DAY);
  }
  /** Hours of the next sentence, and until when the record makes it longer. */
  ahead(id: string) { const l = this.h.purse(id)?.law ?? {}, t = this.h.now(); return { hours: SENTENCE.hours[nextStep(l, t) - 1], ...((l.cool ?? 0) > t && { cool: l.cool }) }; }
  /** The same for somebody who left the town in the middle of it. They find the page when they come back. */
  sentenceAway(u: Kept, why: string, fine: number) {
    const t = this.h.now(), l = (u.law ??= {}), cash = Math.min(u.coins, fine), all = u.bills ?? [], rest = fine - cash + all.reduce((s, b) => s + (b.k === 1 ? 0 : b.den), 0); if (l.until && l.until > t) return;
    u.coins -= cash; this.h.earn(cash, 'fines'); u.bills = [...all.filter((b) => b.k === 1), ...(rest > 0 ? [{ den: rest, what: REST, k: 2 as const, first: rest, step: 0, at: t }] : [])]; this.begins(u, why, SENTENCE.hours.length); l.unread = 1; this.h.touch(); this.h.count('sentence');
  }
  private begins(u: Kept, why: string, most: number) {
    const l = u.law!, t = this.h.now(), m = this.memory(u); for (const k of TERM) delete l[k];
    Object.assign(l, sentenced(l, t, most), { why, most }); l.until = untilOf(l as Required<LawKept>); delete l.promise; m.ask = m.task = undefined; m.warned = undefined; m.jobAt = 0; this.h.touch(); for (const id of this.ids(u)) { this.h.stop(id); this.lead(id, { began: true }); }
  }
  /** Into the room, unless they are there. */
  private lead(id: string, more: Partial<LawTold> = {}) {
    const p = this.h.here().find((q) => q.id === id); if (!p) return; const own = p.car == null && inPrison(p.x, p.y) && (p.table === null || world.tables[p.table].cafe === PRISON), n = this.h.here().filter((q) => q !== p && this.holds(q.id) === 'prison').length;
    if (!own) { const s = prisonSpot(n); this.h.put(id, s.x, s.y); more = { ...more, at: s }; } this.dress(p); this.tell(id, more);
  }
  private dress(p: Player) { const on = this.holds(p.id) === 'prison'; if (!!p.vest === on) return; if (on) p.vest = true; else delete p.vest; this.h.changed(p.id); }
  private count(u: Kept) { u.law!.until = untilOf(u.law as Required<LawKept>); this.h.touch(); }
  /** Their time is over. */
  private ends(u: Kept) { const l = u.law!, m = this.memory(u); for (const k of TERM) delete l[k]; m.task = undefined; this.h.touch(); }

  /* ---------- coming and going ---------- */
  /** Somebody is here, or here again. */
  back(p: Player) {
    const { h } = this, u = h.purse(p.id), t = h.now(); if (!u) return; const l = (u.law ??= {}), gap = l.here ? Math.max(0, t - l.here) : 0, m = this.memory(u), long_ = gap > DAY, others = this.ids(u).some((id) => id !== p.id);
    if (gap > 5 * MINUTE) m.from = t; if (u.bills?.length && !others) u.bills = u.bills.map((b) => away(b, t, gap)); l.here = t; h.touch();
    const over = !!l.until && l.until <= t; if (over) this.ends(u); const news = (long_ && !!u.bills?.length) || over;
    const unread = !!l.unread; delete l.unread; if (this.holds(p.id) === 'prison') this.lead(p.id, unread ? { began: true } : long_ ? { back: true } : {});
    else { const out = over && inPrison(p.x, p.y) ? freeSpot() : undefined; if (out) h.put(p.id, out.x, out.y); this.dress(p); this.tell(p.id, { ...(out && { at: out }), ...(news && { back: true as const }), ...(over && { over: true as const }) }); }
  }
  left(id: string) { this.duty.delete(id); this.vouches.delete(id); for (const [k, v] of this.vouches) if (v.from === id) this.vouches.delete(k); }

  /* ---------- telling ---------- */
  private send(u: Kept, more: Partial<LawTold> = {}) { for (const id of this.ids(u)) this.tell(id, more); }
  tell(id: string, more: Partial<LawTold> = {}) {
    const u = this.h.purse(id); if (!u) return; const t = this.h.now(), l = u.law ?? {}, m = this.memory(u), w = worthOf(u), cool = (l.cool ?? 0) > t, asks = this.vouches.get(id), duty = this.warrants(id);
    const today = l.jd?.[0] === dayOf(t) ? l.jd[1] : 0, bills = u.bills ?? [];
    this.h.tell(id, {
      t: 'law', now: t, bills: bills.map(paper), hours: SENTENCE.hours[nextStep(l, t, SENTENCE.debts) - 1], ...(cool && { cool: l.cool, worse: SENTENCE.hours[nextStep(l, t) - 1] }),
      ...(l.until && l.until > t && { in: {
        s: l.s!, from: l.from!, until: l.until, full: l.full!, why: l.why ?? '', bail: bailNow(l as Required<LawKept>, w, Math.max(t, bailFrom(l as Required<LawKept>))), bailAt: bailFrom(l as Required<LawKept>), worse: SENTENCE.hours[nextStep(l, t, l.most) - 1], jobs: l.jobs ?? 0, more: this.mayWork(l, today), jobAt: m.jobAt,
        ...(!l.lawyer && { lawyer: Math.round(bailOf(l.s!, w) * LAWYER) }), ...(!l.asked && l.s! < SENTENCE.hours.length && { guard: Math.round(bailOf(l.s!, w) * GUARD.price) }), ...(m.task && { task: m.task }), ...(l.fought && { fought: true as const }), ...((l.out ?? 0) > t && { out: l.out }), ...(l.s! >= LEAVE.from && { leaveAt: (l.leave ?? -Infinity) > 0 ? l.leave! + LEAVE.every * HOUR : 0 }),
      } }),
      ...(m.ask && { ask: { by: m.ask.by, den: bills.reduce((s, b) => s + (hunted(b, t) ? b.den : 0), 0), left: Math.max(0, m.ask.until - t), work: (l.promise ?? 0) < VISIT.promises } }), ...(duty && { duty }), ...(asks && { vouch: { id: asks.from, name: this.h.here().find((p) => p.id === asks.from)?.name ?? '' } }), ...more,
    });
  }
  private mayWork(l: LawKept, today: number) { return Math.max(0, Math.min(SHORTER.jobsDay - today, Math.round(SHORTER.jobs / SHORTER.job) - (l.jobs ?? 0))); }

  /* ---------- the officer ---------- */
  private wanted(u?: Kept) { return !!u?.bills?.some((b) => hunted(b, this.h.now())); }
  /** Can anybody ask them for their papers right now? Never at the door, never in the middle of something. */
  private free(p: Player, u: Kept) {
    const m = this.memory(u), t = this.h.now(); return !m.ask && !u.law?.until && t - m.from >= VISIT.first * MINUTE && t - m.asked >= VISIT.again * HOUR && !p.asleep && this.h.alive(p.id) && !this.h.busy(p.id) && Math.abs(this.h.speed(p.id)) < 2;
  }
  /** For an officer on duty: how many there are, never where; only who stands right here. */
  private warrants(id: string): LawTold['duty'] {
    if (!this.h.duty().includes(id)) return undefined; const all = this.h.here(), me = all.find((p) => p.id === id), mine = this.h.purse(id), l = all.filter((p) => this.h.purse(p.id) !== mine && this.wanted(this.h.purse(p.id)) && !this.holds(p.id));
    const near = me && l.filter((p) => Math.hypot(p.x - me.x, p.y - me.y) <= VISIT.near && this.free(p, this.h.purse(p.id)!)).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
    return l.length ? { n: new Set(l.map((p) => this.h.purse(p.id))).size, ...(near && { near: { id: near.id, name: near.name } }) } : undefined;
  }
  private asks(p: Player, u: Kept, by: string, officer?: string) { this.memory(u).ask = { by, officer, until: this.h.now() + VISIT.answer * 1000 }; this.h.count('asked'); this.tell(p.id); }
  /** The page is closed, one way or the other. */
  private answered(u: Kept, id: string, how: string) {
    const m = this.memory(u), t = this.h.now(), a = m.ask; if (!a) return; m.ask = undefined; m.asked = t; m.silent = 0; if (!a.officer) return;
    const name = this.h.here().find((p) => p.id === id)?.name ?? ''; this.note(a.officer, `${name} ${how}.`); const day = dayOf(t), k = `${day} ${a.officer} ${id}`; for (const q of this.pairs) if (!q.startsWith(`${day} `)) this.pairs.delete(q);
    if (!this.pairs.has(k)) { this.pairs.add(k); this.h.checked(a.officer); }
  }
  private refuses(u: Kept, id: string) { this.answered(u, id, 'одби да плати и оди во затвор'); this.sentence(id, 'Неплатена казна', { most: SENTENCE.debts }); }

  /* ---------- what people ask for ---------- */
  message(id: string, m: Partial<Record<keyof LawAsk, unknown>>) {
    const { h } = this, u = h.purse(id), t = h.now(); if (!u) return; const l = (u.law ??= {}), k = this.memory(u), level = levelOf(u.xp), i = m.i as number, b = Number.isInteger(i) ? u.bills?.[i] : undefined, same = !!b && b.den === m.v;
    const set = (n: Bill) => { u.bills![i] = n; h.touch(); h.told(id); this.send(u); }, inside = this.holds(id) === 'prison';
    switch (m.do) {
      case 'see': return this.tell(id);
      case 'seen': if (m.i === undefined) { if (k.ask) k.ask.shown = true; return; } if (!b || !same) return this.tell(id); if (b.at === undefined) { u.bills![i] = saw(b, t, level); h.touch(); this.send(u); } return;
      case 'pay': if (!b || !same) return this.tell(id); if (u.coins < b.den) return this.note(id, `Ти требаат ${b.den} ден, а имаш ${u.coins}. Може и дел.`); u.bills!.splice(i, 1); return this.takes(u, id, b.den, b.what);
      case 'part': {
        if (!b || !same) return this.tell(id); const den = m.den as number, seen = saw(b, t, level), n = parted(seen, den, t); if (!n) return this.note(id, 'Дел е барем една десетина.'); if (u.coins < den) return this.note(id, `Имаш ${u.coins} ден.`);
        u.bills![i] = n; if (helps(seen, den)) this.note(id, 'Доби уште 3 дена.'); return this.takes(u, id, den, `Дел: ${b.what}`);
      }
      case 'work': if (!b || !same || b.k === 2) return this.tell(id); { const on = !b.w; u.bills = u.bills!.map(({ w: _, ...q }) => q); if (on) this.note(id, 'Договорено! Среди го паркот или прошетај го Серџо: заработката оди за казната, и тоа за половина повеќе.'); return set({ ...u.bills[i], ...(on && { w: 1 as const }) }); }
      case 'answer': {
        if (!k.ask) return this.tell(id); const due = u.bills!.filter((q) => hunted(q, t)), sum = due.reduce((s, q) => s + q.den, 0);
        if (m.v === 0) { if (u.coins < sum) return this.note(id, `Ти требаат ${sum} ден, а имаш ${u.coins}.`); u.bills = u.bills!.filter((q) => !due.includes(q)); return this.takes(u, id, sum, 'Неплатена казна'); }
        if (m.v === 1 && (l.promise ?? 0) < VISIT.promises) { l.promise = (l.promise ?? 0) + 1; let first = true; u.bills = u.bills!.map(({ w: _, ...q }) => { if (!hunted(q, t)) return q; const w = first; first = false; return { ...longer(q, DAY, t), ...(w && { w: 1 as const }) }; }); h.touch(); this.answered(u, id, 'ќе ја одработи казната'); return this.send(u); }
        if (m.v === 2) return this.refuses(u, id); return;
      }
      case 'check': { const p = h.here().find((q) => q.id === m.id), v = p && h.purse(p.id), near = this.warrants(id)?.near; if (!p || !v || near?.id !== p.id) return this.tell(id); this.asks(p, v, h.here().find((q) => q.id === id)!.name, id); return this.note(id, `Ги бараш документите: ${p.name}. Почекај одговор.`); }
      case 'job': {
        const kind = m.v as number, task = TASKS[kind]; if (!inside || !task || k.task) return this.tell(id); if (t < k.jobAt) return this.note(id, `Одмори малку. Следната работа е за ${left(k.jobAt - t)}.`);
        k.jobAt = t + SHORTER.jobMinutes * MINUTE; k.task = { kind, n: 0, show: this.deal(kind) }; return this.send(u);
      }
      case 'tap': { const w = k.task; if (!inside || !w) return; const v = m.v as number; if (!Number.isInteger(v) || !this.right(w, v)) return this.tell(id); w.n++; w.show = this.next(w, v); if (w.n >= TASKS[w.kind].of) this.worked(u, id); return this.send(u); }
      case 'lawyer': case 'guard': case 'bail': return this.out(u, id, m.do, m.v);
      case 'leave': {
        const p = h.here().find((q) => q.id === m.id), me = h.here().find((q) => q.id === id); if (!inside || !me || l.s! < LEAVE.from) return; if (t < (l.leave ?? -Infinity) + LEAVE.every * HOUR) return this.note(id, `Пак можеш да излезеш ${when(l.leave! + LEAVE.every * HOUR, t)}.`);
        if (!p || h.purse(p.id) === u || this.holds(p.id)) return this.note(id, 'Некој што е слободен во градот треба да гарантира за тебе.'); const was = this.vouches.get(p.id); if (was && t - was.at < MINUTE) return this.note(id, `${p.name} веќе има прашање. Почекај малку.`);
        this.vouches.set(p.id, { from: id, at: t }); this.note(id, `Прашањето е пратено: ${p.name}.`); return this.tell(p.id);
      }
      case 'vouch': {
        const q = this.vouches.get(id), who = q && h.purse(q.from), o = who?.law; if (!q || q.from !== m.id) return this.tell(id); this.vouches.delete(id); this.tell(id); if (!who || !o || this.holds(q.from) !== 'prison' || t < (o.leave ?? -Infinity) + LEAVE.every * HOUR) return;
        const name = h.here().find((p) => p.id === id)?.name ?? ''; if (m.v !== 1) return this.note(q.from, `${name} сега не може.`); o.leave = t; o.out = t + LEAVE.minutes * MINUTE; const mem = this.memory(who); mem.task = undefined; mem.warned = undefined; h.touch();
        for (const x of this.ids(who)) { const p = h.here().find((y) => y.id === x)!; this.dress(p); this.note(x, `${name} гарантира за тебе! Имаш ${LEAVE.minutes} минути надвор: сѐ освен работа и волан.`); this.tell(x); } return;
      }
    }
  }
  /** Three ways that cost money. Never more than the button said. */
  private out(u: Kept, id: string, how: 'lawyer' | 'guard' | 'bail', seen: unknown) {
    const { h } = this, l = u.law!, t = h.now(), term = l as Required<LawKept>; if (!this.holds(id)) return this.tell(id); const w = worthOf(u);
    if (how === 'bail' && t < bailFrom(term)) return this.note(id, `Кауција може од ${when(bailFrom(term), t)}.`); if ((how === 'lawyer' && l.lawyer) || (how === 'guard' && (l.asked || l.s! >= SENTENCE.hours.length))) return this.tell(id);
    const den = how === 'bail' ? bailNow(term, w, t) : Math.round(bailOf(l.s!, w) * (how === 'lawyer' ? LAWYER : GUARD.price)); if (typeof seen !== 'number' || den > seen) return this.tell(id); if (u.coins < den) return this.note(id, `Ти требаат ${den} ден, а имаш ${u.coins}.`);
    h.count(how); if (how === 'bail') { h.pay(id, -den, 0, 'Кауција'); h.earn(den, 'fines'); return this.release(u); }
    if (how === 'lawyer') { h.pay(id, -den, 0, 'Адвокат'); l.lawyer = 1; this.count(u); this.note(id, 'Адвокатот среди нешто: казната е пократка.'); return this.step(u); }
    l.asked = 1; h.touch(); const d = h.dice();
    if (d < GUARD.takes) { h.pay(id, -den, 0, 'Плик за стражарот'); l.guard = Math.round((l.full! - l.from!) * GUARD.off); this.count(u); this.note(id, 'Стражарот Миле не виде ништо. Казната е пократка.'); return this.step(u); }
    if (d < GUARD.takes + GUARD.refuses) { this.note(id, 'Стражарот Миле ти го враќа пликот и долго те гледа.'); return this.send(u); }
    h.pay(id, -den, 0, 'Плик за стражарот'); h.earn(den, 'fines'); this.note(id, 'Стражарот Миле те пријави. Почнува нова казна.'); this.begins(u, 'Плик за стражарот', l.most ?? SENTENCE.hours.length);
  }
  private step(u: Kept) { if (u.law!.until! <= this.h.now()) this.release(u); else this.send(u); }
  private release(u: Kept) { this.ends(u); for (const p of this.h.here()) if (this.h.purse(p.id) === u) { this.dress(p); this.note(p.id, `Слобода! Чисто досие: ${when(u.law!.cool!, this.h.now())}.`); this.tell(p.id, { over: true }); } }

  /* ---------- work inside ---------- */
  private any(n: number) { return Math.floor(this.h.dice() * n) % n; }
  private mix<X>(l: X[]) { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = this.any(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  private deal(kind: number) { return kind === 0 ? this.mix([...Array.from({ length: TASKS[0].of }, () => this.any(LITTER.length)), ...Array<number>(5).fill(-1)]) : kind === 1 ? this.mix([1, 0, 0, 0]) : this.mix([0, 1, 2, 3]); }
  private right({ kind, show }: { kind: number; show: number[] }, v: number) { const x = show[v]; return x !== undefined && (kind === 0 ? x >= 0 : kind === 1 ? x === 1 : x >= 0 && x === Math.min(...show.filter((q) => q >= 0))); }
  private next({ kind, show, n }: { kind: number; show: number[]; n: number }, v: number) { if (kind === 1) { let to = this.any(4); if (to === v) to = (v + 1) % 4; return [0, 1, 2, 3].map((i) => (i === to ? 1 : 0)); } if (kind === 2 && n % 4 === 0) return this.deal(2); return show.map((x, i) => (i === v ? -1 : x)); }
  private worked(u: Kept, id: string) {
    const l = u.law!, t = this.h.now(), today = dayOf(t), had = l.jd?.[0] === today ? l.jd[1] : 0, counts = this.mayWork(l, had) > 0; this.memory(u).task = undefined; let den = SHORTER.wage * SHORTER.jobMinutes;
    const r = (u.bills ?? []).findIndex((b) => b.k === 2); if (r >= 0) { const b = u.bills![r], off = Math.min(b.den, den / 2); den -= off; if (off >= b.den) u.bills!.splice(r, 1); else u.bills![r] = less(b, off); this.h.earn(off, 'tickets'); }
    this.h.pay(id, den, 0, 'Работа во затворот'); if (!counts) return void this.note(id, `Готово: ${den} ден. За денес веќе не ја скратува казната.`);
    l.jobs = (l.jobs ?? 0) + 1; l.jd = [today, had + 1]; this.count(u); this.note(id, `Готово: ${den} ден, а казната е пократка за ${left((l.full! - l.from!) * SHORTER.job)}.`); if (l.until! <= t) this.release(u);
  }

  /** Every second. */
  tick() {
    const { h } = this, t = h.now(), done = new Set<Kept>(), here = h.here(), duty = h.duty(), d = new Date(skopje(t)), feast = (d.getUTCMonth() === 11 && d.getUTCDate() === 31) || (d.getUTCMonth() === 0 && d.getUTCDate() === 1);
    for (const [k, v] of this.vouches) if (t - v.at > MINUTE) { this.vouches.delete(k); this.tell(k); this.note(v.from, 'Нема одговор. Прашај некој друг.'); }
    for (const p of here) {
      const u = h.purse(p.id); if (!u || done.has(u)) continue; done.add(u); const l = (u.law ??= {}), m = this.memory(u); l.here = t; h.touch();
      if (l.until && l.until <= t) { this.release(u); continue; }
      if (l.until) {
        if (l.out && t >= l.out) { delete l.out; this.note(p.id, 'Времето надвор заврши. Назад во затвор.'); for (const id of this.ids(u)) { h.stop(id); this.lead(id); } }
        else if (l.out && !m.warned && l.out - t <= 5 * MINUTE) { m.warned = true; this.note(p.id, 'Уште пет минути надвор.'); }
        continue;
      }
      const level = levelOf(u.xp); if (u.bills?.length) { let grew = false; const next = u.bills.map((b) => { const n = age(b, t, level); if (n.step !== b.step) { grew = true; if (n.k === 0 && n.step === WARRANT) m.from = t; } return n; }); if (next.some((n, i) => n !== u.bills![i])) { u.bills = next; if (grew) h.told(p.id); this.send(u); } }
      if (m.ask && t >= m.ask.until) { const a = m.ask, times = m.silent + (a.shown ? 1 : 0); this.answered(u, p.id, 'не одговори'); m.silent = times; if (times >= VISIT.silent) { m.silent = 0; this.sentence(p.id, 'Неплатена казна', { most: SENTENCE.debts }); } else this.send(u); continue; } // whoever never saw the page did not keep silent
      if (!feast && this.wanted(u) && this.free(p, u) && (!duty.length || t - m.from >= 3 * VISIT.first * MINUTE)) { h.officer(p, 'Добар ден. Документи, ве молам!'); this.asks(p, u, OFFICER); }
    }
    for (const id of new Set([...duty, ...this.duty.keys()])) { const now = JSON.stringify(this.warrants(id) ?? 0); if (now === (this.duty.get(id) ?? '0')) continue; if (now === '0') this.duty.delete(id); else this.duty.set(id, now); this.tell(id); }
  }
  /** The line is down: whatever they were asked is asked again another time. */
  gone(id: string) { const u = this.h.purse(id), m = u && this.mem.get(u); if (m?.ask && !this.ids(u!).length) { m.ask = undefined; m.from = this.h.now(); } }
}
