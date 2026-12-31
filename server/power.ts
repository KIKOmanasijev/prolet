/**
 * Trust, inspections, the envelope, two sets of books, small jobs for the town and influence. Everything is about one person, whoever runs a place, and lies in their
 * purse; a place itself only knows how many days are left until somebody looks in. Partners who only hold a part are never asked, never pay and are never told.
 *
 * Days count only when somebody is in town, awake and free for ten minutes: nothing here ever happens to anybody who is away.
 * No message to others names a place with a case, an envelope or a report, and there is no way to ask for one.
 */
import { clamp, type Kind } from '../shared/economy.js';
import { nameOf, realOf, whereOf } from '../shared/firms.js';
import { levelOf } from '../shared/levels.js';
import { SQUARE } from '../shared/newyear.js';
import { BIDS, BOOKS, CASE, chanceOf, envelope, envelopeCost, fineOf, fixed, foundCost, foundNow, INFLUENCE, JOBS, MEET, NEWS, newsOf, OPENS_AT, POSTER_TOWN, RULES, sizeOf, sum, TENDER_DAYS, TOPICS, TRUST, type PowerTold } from '../shared/power.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
import type { Firm, Firms } from './firms.js';
import { RIGHT, WHO, WRONG, type Visit } from './inspectors.js';
import { dots } from './partners.js';
import type { Kept, Purses } from './purse.js';

/** `x`: how big the sums are; `w`: what is wrong, below WRONG.length the inspector is mistaken; `who`: in WHO. */
export interface CaseKept { id: string; kind: Kind; name: number; x: number; w: number; who: number; until: number }
/** What a purse keeps of this. All of it may be missing. */
export interface PowerKept {
  trust?: number; inf?: number; /** the last day in town that counted */ day?: number; case?: CaseKept; /** envelopes that were taken: days left, den, the day */ plik?: [number, number, number][];
  /** places with two sets of books; what they hid: days left, den */ two?: string[]; saved?: [number, number][]; /** days until the next job of the town; which one; an offer: den, its chance */ tend?: number; tn?: number; bid?: [number, number];
  /** the day of the last meeting, contract, work as police */ meet?: number; pact?: number; cop?: number; /** the sentence that was already counted, by the end of its record */ jail?: number; /** a number of NEWS, den, the day */ last?: [number, number, number];
}
const KEYS = new Set(['trust', 'inf', 'day', 'case', 'plik', 'two', 'saved', 'tend', 'tn', 'bid', 'meet', 'pact', 'cop', 'jail', 'last', '__proto__']), RICH = 1_000_000_000, TIMES = Number.MAX_SAFE_INTEGER;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), real = (v: unknown, a: number, b: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, whole = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && real(v, a, b);
const row = (v: unknown, ...most: number[]): number[] | undefined => (Array.isArray(v) && v.length === most.length && v.every((x, i) => whole(x, 0, most[i])) ? [...v] : undefined), str = (v: unknown): v is string => typeof v === 'string' && v !== '' && v.length < 40;
/** Out of the file: everything has a limit, and what another version put there stays. */
export function cleanPower(v: unknown): PowerKept | undefined {
  if (!isObj(v)) return undefined; const out: Record<string, unknown> = Object.fromEntries(Object.entries(v).filter(([k]) => !KEYS.has(k))), c = v.case, many = (l: unknown, n: number, ...most: number[]) => (Array.isArray(l) ? l.map((x) => row(x, ...most)).filter((x) => x && x[0] > 0).slice(-n) : []);
  if (real(v.trust, 0, TRUST.most)) out.trust = v.trust; if (real(v.inf, 0, INFLUENCE.most)) out.inf = v.inf; for (const k of ['day', 'meet', 'pact', 'cop'] as const) if (whole(v[k], 0, 1e6)) out[k] = v[k]; if (whole(v.jail, 1, TIMES)) out.jail = v.jail; if (whole(v.tend, 0, TENDER_DAYS)) out.tend = v.tend; if (whole(v.tn, 0, 1e6)) out.tn = v.tn;
  if (isObj(c) && str(c.id) && whole(c.kind, RULES.kind, 5) && whole(c.name, 0, 20_000) && real(c.x, 0.01, 100) && whole(c.w, 0, WRONG.length + RIGHT.length - 1) && whole(c.who, 0, WHO.length - 1) && whole(c.until, 1, TIMES)) out.case = { id: c.id, kind: c.kind, name: c.name, x: c.x, w: c.w, who: c.who, until: c.until };
  const plik = many(v.plik, 20, CASE.trace, RICH, 1e6), saved = many(v.saved, 20, BOOKS.days, RICH), two = Array.isArray(v.two) ? v.two.filter(str).slice(0, 10) : []; if (plik.length) out.plik = plik; if (saved.length) out.saved = saved; if (two.length) out.two = two;
  if (Array.isArray(v.bid) && whole(v.bid[0], 1, BIDS.at(-1)!.den) && real(v.bid[1], 0, 1)) out.bid = [v.bid[0], v.bid[1]]; const last = row(v.last, 99, RICH, 1e6); if (last) out.last = last; return out as PowerKept;
}
/** What a place keeps: days until the next inspection and the day that was counted last; the last day of its poster. */
export interface FirmPower { insp?: [number, number]; flyer?: number }
export const cleanFirmPower = (v: Record<string, unknown>): FirmPower => { const insp = row(v.insp, 30, 1e6) as [number, number] | undefined; return { ...('insp' in v && { insp }), ...('flyer' in v && { flyer: whole(v.flyer, 1, 1e6) ? v.flyer : undefined }) }; };

export interface PowerHost {
  now(): number; dice(): number; firms(): Firms; purses(): Purses; here(): Player[]; purse(id: string): Kept | undefined; tell(id: string, m: ServerMsg): void; /** to everybody. Never about a case */ all(text: string): void;
  pay(id: string, den: number, xp: number, what: string): void; /** what is left to pay, later */ bill(id: string, den: number, what: string): void; /** awake, not at work, not at the wheel, not in prison */ free(id: string): boolean; /** players at work as police */ duty(): string[];
  sentence(id: string, why: string, fine: number): void; ahead(id: string): { hours: number; cool?: number }; /** standing, 0 to 1000 */ standing(u: Kept): number; count(what: string): void;
}
const MINUTE = 60_000, LOOK = 5000, GAP = 5 * MINUTE;

export class Power {
  private mem = new WeakMap<Kept, { from: number; seen: number }>(); private at = -Infinity; private meet: { id: string; u: Kept; topic: number; until: number } | null = null; private met = -Infinity;
  constructor(private h: PowerHost) {}
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  /** What they have of this, from the first level that knows it. A record from before does not count against them. */
  private of(u: Kept): PowerKept | undefined { return u.power?.trust !== undefined ? u.power : levelOf(u.xp) >= OPENS_AT.trust ? (u.power = { ...u.power, trust: 0, ...(u.law?.cool && { jail: u.law.cool }) }) : undefined; }
  private trust(k: PowerKept, by: number) { k.trust = clamp((k.trust ?? 0) + by, 0, TRUST.most); }
  private touch() { this.h.purses().touch(); }
  /** Shops and bigger, never the two real ones, never a new one. */
  private fit(f: Firm, day: number) { return f.kind >= RULES.kind && realOf(f.kind, f.spot) === undefined && day - f.open >= RULES.fresh && f.care === undefined; }
  private hides(f: Firm, key: string) { return Math.max(0, Math.floor((f.was?.r ?? 0) * BOOKS.saves * ((f.own.find(([k]) => k === key)?.[1] ?? 0) / 10))); }

  /* ---------- time ---------- */
  tick() {
    const { h } = this, t = h.now(), f = h.firms(); if (t - this.at < LOOK || !f.on) return; this.at = t; const day = f.today(), done = new Set<Kept>();
    for (const id of h.duty()) { const u = h.purse(id); if (u && u.power?.cop !== day) { (u.power ??= {}).cop = day; this.touch(); } }
    for (const { id } of h.here()) {
      const u = h.purse(id); if (!u || done.has(u)) continue; const m = this.mem.get(u) ?? { from: t, seen: t }; if (t - m.seen > GAP) m.from = t; m.seen = t; this.mem.set(u, m); const k = this.of(u), key = f.key(id); if (!k || key === undefined) continue;
      const cool = u.law?.cool; if (cool && cool !== k.jail) { k.jail = cool; this.trust(k, TRUST.prison); this.touch(); }
      if (t - m.from < RULES.minutes * MINUTE || !h.free(id)) continue; done.add(u);
      if (k.day !== day) { f.settle(); this.day(id, u, k, key, day); this.touch(); this.tell(id); }
      // Whoever did not choose cleans up, with the same chances
      if (k.case && t >= k.case.until) { this.fixes(id, u, k); this.tell(id); }
    }
    if (this.meet && t >= this.meet.until) this.counts();
  }
  /** One day in town. */
  private day(id: string, u: Kept, k: PowerKept, key: string, day: number) {
    const { h } = this, f = h.firms(), yesterday = k.day === day - 1, level = levelOf(u.xp), police = [...h.purses().each()].some((o) => o !== u && (o.power?.cop ?? 0) >= day - 1); k.day = day;
    // Old envelopes
    const old = (k.plik ?? []).filter((x) => x[2] < day); if (old.length && h.dice() < foundNow(old.length, police)) return this.caught(id, k, NEWS.found, foundCost(k.plik!.map((x) => x[1])), 'Плик', day);
    for (const x of old) x[0]--; if (old.length) k.plik = k.plik!.filter((x) => x[0] > 0); if (!k.plik?.length) delete k.plik;
    // Two sets of books: what yesterday hid, then a look at the last days
    const led = f.led(key), two = led.filter((o) => k.two?.includes(o.id) && this.fit(o, day)), den = yesterday ? two.reduce((s, o) => s + this.hides(o, key), 0) : 0; if (two.length) k.two = two.map((o) => o.id); else delete k.two;
    if (den) { h.pay(id, den, 0, 'Од втората тетратка'); (k.saved ??= []).push([BOOKS.days, den]); } const hid = (k.saved ?? []).reduce((s, x) => s + x[1], 0); if (hid && h.dice() < BOOKS.found) return this.caught(id, k, NEWS.books, BOOKS.back * hid, 'Двојни книги', day);
    for (const x of k.saved ?? []) x[0]--; if (k.saved) k.saved = k.saved.filter((x) => x[0] > 0); if (!k.saved?.length) delete k.saved;
    // A job for the town
    if (k.bid) { const [ask, p] = k.bid, won = h.dice() < p; delete k.bid; k.tn = (k.tn ?? 0) + 1; if (won) h.pay(id, ask, 0, 'Работа за градот'); this.says(id, k, won ? NEWS.tender : NEWS.untender, won ? ask : 0, day); } if (k.tend) k.tend--;
    if (level >= OPENS_AT.influence) k.inf = Math.round(Math.min(INFLUENCE.most, (k.inf ?? 0) * INFLUENCE.fades + h.standing(u) / INFLUENCE.standing) * 100) / 100;
    // Inspections: one at a time
    for (const o of led) if (this.fit(o, day)) { if (!o.insp) o.insp = [this.gap(), day]; else if (o.insp[1] < day) o.insp = [Math.max(0, o.insp[0] - 1), day]; f.dirty = true; }
    const o = !k.case && led.find((x) => this.fit(x, day) && x.insp?.[0] === 0); if (o) this.opens(id, k, key, o, day);
  }
  private any(n: number) { return Math.floor(this.h.dice() * n) % n; }
  /** Five, six or seven days in town. */
  private gap() { return CASE.every - 1 + this.any(3); }
  private opens(id: string, k: PowerKept, key: string, f: Firm, day: number) {
    const { h } = this, w = h.dice() < RULES.wrong ? this.any(WRONG.length) : WRONG.length + this.any(RIGHT.length), parts = f.own.find(([o]) => o === key)![1]; f.insp = [this.gap(), day]; k.case = { id: `${day}-${f.id}`, kind: f.kind, name: f.name, x: sizeOf(f.kind, parts), w, who: this.any(WHO.length), until: h.now() + RULES.hours * 60 * MINUTE };
    h.count('case'); this.note(id, `${WHO[k.case.who]} е на контрола во ${nameOf(f.name)}. Имаш еден ден да избереш што понатаму: „Мои места“, па „Доверба“.`);
  }

  /* ---------- how it ends ---------- */
  private says(id: string, k: PowerKept, code: number, den: number, day: number, aloud = true) { k.last = [code, den, day]; if (aloud) { const n = newsOf(code, den, day); this.note(id, `${n.title}${/[.!?“]$/.test(n.title) ? '' : '.'} ${n.text}`); } }
  /** As far as the money goes, but something stays in the pocket; the rest is a bill, which never brings the police. */
  private pays(id: string, u: Kept, den: number, what: string) { const cash = Math.max(0, Math.min(den, u.coins - RULES.keep)); if (cash) this.h.pay(id, -cash, 0, what); if (den > cash) this.h.bill(id, den - cash, `Контрола: ${what.toLowerCase()}`); }
  private ends(id: string, k: PowerKept, code: number, den: number, aloud = false) { delete k.case; this.says(id, k, code, den, this.h.firms().today(), aloud); this.touch(); this.h.purses().save(); }
  private fixes(id: string, u: Kept, k: PowerKept, aloud = true) {
    const { x } = k.case!, trust = k.trust ?? 0, ok = fixed(trust, this.h.dice()), den = sum(ok ? CASE.fix : fineOf(trust), x); this.pays(id, u, den, ok ? 'Средување' : 'Глоба'); this.trust(k, CASE.trust); this.h.count(ok ? 'fixed' : 'failed'); this.ends(id, k, ok ? NEWS.fixed : NEWS.failed, den, aloud);
  }
  private caught(id: string, k: PowerKept, code: number, den: number, why: string, day: number) {
    if (code === NEWS.found) { delete k.plik; k.trust = 0; } else { delete k.saved; delete k.two; } this.says(id, k, code, den, day); this.h.count(code === NEWS.found ? 'found' : 'books'); this.h.sentence(id, why, den); this.touch(); this.h.purses().save();
  }

  /* ---------- the rest of the town ---------- */
  /** Somebody came, or came back. */
  back(id: string, again: boolean) { const u = this.h.purse(id), k = u && this.of(u); if (!k) return; this.tell(id); if (k.case && !again) this.note(id, 'Контролата сè уште чека што ќе избереш: „Мои места“, па „Доверба“.'); }
  /** Something for the town. */
  gave(id: string, den: number) { const u = this.h.purse(id), k = u && this.of(u); if (!k || levelOf(u.xp) < OPENS_AT.influence || !(den > 0)) return; k.inf = Math.min(INFLUENCE.most, Math.round(((k.inf ?? 0) + den / INFLUENCE.gift) * 100) / 100); this.touch(); }
  /** For an idea to the council: false when there is not enough. */
  lends(u: Kept, n: number) { const k = this.of(u); if (!k || levelOf(u.xp) < OPENS_AT.influence || (k.inf ?? 0) < n) return false; k.inf = Math.round((k.inf! - n) * 100) / 100; this.touch(); return true; }
  /** They were part of something the town built. */
  thanks(u: Kept, by: number) { const k = this.of(u); if (k) { this.trust(k, by); this.touch(); } }
  /** A contract was kept by both. Once a day, so that nobody signs all day long. */
  kept(...keys: string[]) { const day = this.h.firms().today(); for (const key of keys) { const u = this.h.purses().get(key), k = u && this.of(u); if (!k || k.pact === day) continue; k.pact = day; this.trust(k, TRUST.pact); this.touch(); } }

  /* ---------- a meeting on the square ---------- */
  private from(p: Player) { return Math.hypot(p.x - SQUARE[0] - OX, p.y - SQUARE[1] - OY); }
  private counts() {
    const { id, u, topic } = this.meet!, { h } = this, k = u.power, far = new Map<Kept, number>(); this.meet = null; this.met = h.now(); if (!k) return;
    for (const p of h.here()) { const o = h.purse(p.id); if (o && o !== u && !p.asleep && p.car == null && levelOf(o.xp) >= MEET.level && this.from(p) <= MEET.far) far.set(o, this.from(p)); }
    const n = far.size, a = [...far.values()].filter((d) => d <= MEET.near).length, on = h.purse(id) === u; if (n < MEET.least) { if (on) this.note(id, `На собирот дојдоа премалку луѓе. Треба барем ${MEET.least}, од ниво ${MEET.level}.`); return; }
    const by = Math.min(MEET.most, MEET.base + MEET.each * n); k.inf = Math.min(INFLUENCE.most, (k.inf ?? 0) + by); this.touch(); h.all(`Собирот заврши! За ${TOPICS[topic][0]}: ${a}, за ${TOPICS[topic][1]}: ${n - a}.`); if (on) { this.note(id, `Влијанието ти порасна за ${by}.`); this.tell(id); }
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; id?: unknown; v?: unknown }) {
    const { h } = this, u = h.purse(id), f = h.firms(), key = f.key(id), p = h.here().find((q) => q.id === id), say = (text: string) => this.note(id, text); if (!u || !p || key === undefined) return; if (!f.on) return say('Денес сите дуќани се затворени. Врати се подоцна.');
    const k = this.of(u); if (!k) return m.do === 'see' ? undefined : say(`Доверба и контроли има од ниво ${OPENS_AT.trust}`);
    const level = levelOf(u.xp), day = f.today(), v = m.v, c = k.case, from = (l: number, what: string) => level < l && (say(`${what} од ниво ${l}`), true), next = h.ahead(id).hours, place = () => f.led(key).find((o) => o.id === m.id && this.fit(o, day));
    switch (m.do) {
      case 'see': break;
      case 'fix': case 'talk': case 'plik': {
        if (!c || c.id !== m.id) break; // somebody else's, or long over
        if (m.do === 'fix') { this.fixes(id, u, k, false); break; }
        if (m.do === 'talk') {
          const x: Visit = c.w < WRONG.length ? WRONG[c.w] : RIGHT[c.w - WRONG.length]; if (from(OPENS_AT.talk, 'Жалба пишуваш') || !whole(v, 0, x.facts.length - 1)) return; const won = x.right === v, den = won ? 0 : sum(fineOf(k.trust ?? 0), c.x);
          if (den) this.pays(id, u, den, 'Глоба'); else this.trust(k, CASE.trust); h.count(won ? 'won' : 'lost'); this.ends(id, k, won ? NEWS.won : NEWS.lost, den); break;
        }
        const ask = sum(CASE.ask, c.x); if (from(OPENS_AT.plik, 'Вакво нешто се нуди')) return; if (v !== next) break; if (u.coins < ask + RULES.keep) return say(`Треба ${dots(ask)} ден во рака, и ${RULES.keep} да ти останат`);
        const how = envelope(h.dice()), den = envelopeCost(how, c.x); if (how === 'taken') { h.pay(id, -den, 0, 'Плик'); (k.plik ??= []).push([CASE.trace, den, day]); } else this.pays(id, u, den, 'Глоба'); h.count(how); this.ends(id, k, NEWS[how], den); break;
      }
      case 'books': {
        const o = place(); if (!o) break; if (v === 0) { k.two = k.two?.filter((x) => x !== o.id); if (!k.two?.length) delete k.two; this.touch(); break; }
        if (from(OPENS_AT.books, 'Двојни книги се водат')) return; if (v !== next || k.two?.includes(o.id)) break; (k.two ??= []).push(o.id); h.count('two'); this.touch(); break;
      }
      case 'tender': { const bid = whole(v, 0, BIDS.length - 1) && BIDS[v]; if (from(OPENS_AT.tender, 'Работа за градот има') || !bid || k.bid || k.tend) break; const chance = chanceOf(k.trust ?? 0, bid.den); if (!chance) return say('Градот прво бара малку доверба'); k.bid = [bid.den, chance]; k.tend = TENDER_DAYS; h.count('tender'); this.touch(); break; }
      case 'poster': {
        const o = place(); if (!o || from(OPENS_AT.influence, 'Влијание има')) break; if ((o.flyer ?? 0) >= day) return say('Плакатот уште виси'); if ((k.inf ?? 0) < INFLUENCE.poster) return say(`Треба влијание ${INFLUENCE.poster}`);
        k.inf = Math.round((k.inf! - INFLUENCE.poster) * 100) / 100; o.flyer = day + POSTER_TOWN.days - 1; f.dirty = true; this.touch(); h.count('poster'); h.all(`Нов градски плакат: ${nameOf(o.name)}, ${whereOf(o.kind, o.spot)}. Повелете!`); break;
      }
      case 'meet': {
        if (from(OPENS_AT.meet, 'Собир повикуваш') || !whole(v, 0, TOPICS.length - 1)) return; const wait = k.meet === undefined ? 0 : k.meet + MEET.rest - day; if (wait > 0) return say(`Пак можеш за ${wait === 1 ? '1 ден' : `${wait} дена`}`); if (this.meet || h.now() - this.met < MEET.pause * MINUTE) return say('Штотуку има собир. Пробај малку подоцна.');
        if (p.car != null || this.from(p) > MEET.far) return say('Собир се вика од средината на плоштадот'); const [a, b] = TOPICS[v]; k.meet = day; this.meet = { id, u, topic: v, until: h.now() + MEET.minutes * MINUTE }; this.touch(); h.count('meet');
        h.all(`${p.name} вика на собир на плоштадот: ${a} или ${b}? За ${a} застани до средината, за ${b} малку подалеку. Се брои за ${MEET.minutes} минути.`); break;
      }
      default: return;
    }
    this.tell(id);
  }
  tell(id: string) {
    const { h } = this, u = h.purse(id), f = h.firms(), key = f.key(id), k = u && this.of(u); if (!u || !k || key === undefined || !f.on) return; const t = h.now(), day = f.today(), level = levelOf(u.xp), c = k.case, x = c && (c.w < WRONG.length ? WRONG[c.w] : RIGHT[c.w - WRONG.length]), next = h.ahead(id);
    const told: PowerTold = {
      t: 'power', now: t, trust: k.trust ?? 0, hours: next.hours, ...(next.cool && { cool: next.cool }), traces: (k.plik ?? []).map(([n, den]) => [n, den]), hidden: (k.saved ?? []).reduce((s, q) => s + q[1], 0),
      places: f.led(key).filter((o) => o.kind >= RULES.kind && realOf(o.kind, o.spot) === undefined).map((o) => ({ id: o.id, kind: o.kind, name: o.name, ...(this.fit(o, day) && { next: Math.max(1, o.insp?.[0] ?? CASE.every) }), two: !!k.two?.includes(o.id), hides: this.hides(o, key), ...((o.flyer ?? 0) >= day && { poster: o.flyer! - day + 1 }) })),
      ...(c && x && { case: { id: c.id, kind: c.kind, name: c.name, who: WHO[c.who], say: x.say, facts: x.facts, until: c.until, x: c.x, talk: level >= OPENS_AT.talk, plik: level >= OPENS_AT.plik } }),
      ...(level >= OPENS_AT.tender && { tender: { n: (k.tn ?? 0) % JOBS.length, ...(k.bid ? { bid: k.bid[0], p: k.bid[1] } : k.tend ? { days: k.tend } : {}) } }), ...(level >= OPENS_AT.influence && { influence: k.inf ?? 0 }), ...(level >= OPENS_AT.meet && { meet: k.meet === undefined ? 0 : Math.max(0, k.meet + MEET.rest - day) }), ...(k.last && { last: [k.last[0], k.last[1], Math.max(0, day - k.last[2]), k.last[2]] }),
    };
    h.tell(id, told);
  }
}
