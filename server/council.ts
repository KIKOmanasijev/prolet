/**
 * The mayor, the vote every six weeks and what the town builds together. All of it lies in town.json; what somebody gave lies in their own purse, so nobody is ever listed
 * by key here except the mayor, the second and the candidates.
 *
 * A vote is secret: there is one sum for each candidate, and a hash of the term and the account for whoever voted, sorted, so that not even their order says anything.
 * The mayor sets numbers inside fixed limits and chooses from fixed lists. There is no text to write and nobody to name anywhere in here.
 */
import { createHash } from 'node:crypto';
import type { CareerId } from '../shared/careers.js';
import { DAY, dayOf, weekOf } from '../shared/clock.js';
import { ACTIVE, AWAY, BONUS, byParts, byTrust, EVENTS, FROM, GIVES, IDEA, MOST, nextProject, PARK, PART, parkFits, PROJECTS, RESIDENTS, residentsOf, rhythm, RUNS, shared, signsNeeded, TAX, taxFits, THANKS, VOTES, type CouncilTold, type May, type ResultRow } from '../shared/council.js';
import { levelOf } from '../shared/levels.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import type { Kept, Purses } from './purse.js';

/** Somebody who stands, or is in office: a player by the key of an account, or one of the residents. */
interface Who { k?: string; r?: number; name: string; tax: number; park: number; want: number }
interface Cand extends Who { id: number; /** hashes, as for votes */ signs: string[]; votes: number }
interface Built { p: number; day: number; names: string[]; many: number }
/** What a purse keeps of this: given for what is being collected now, and for each thing that stands. */
export interface CivicKept { den?: number; did?: [number, number][] }

const RICH = 1_000_000_000, isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), whole = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && (v as number) >= a && (v as number) <= b;
const project = (v: unknown): v is number => whole(v, 0, PROJECTS.length - 1), hash = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{16}$/.test(v);
export function cleanCivic(v: unknown): CivicKept | undefined {
  if (!isObj(v)) return undefined; const { den, did, __proto__: _, ...more } = v, out: CivicKept = { ...more }; if (whole(den, 1, RICH)) out.den = den;
  if (Array.isArray(did)) { const l = did.filter((x): x is [number, number] => Array.isArray(x) && x.length === 2 && whole(x[0], 0, 999) && whole(x[1], 1, RICH)).slice(0, 100).map(([p, d]): [number, number] => [p, d]); if (l.length) out.did = l; } return Object.keys(out).length ? out : undefined;
}
function cleanWho(v: unknown): Who | undefined {
  if (!isObj(v)) return undefined; const r = whole(v.r, 0, RESIDENTS.length - 1) ? v.r : undefined, k = typeof v.k === 'string' && /^account:[\w-]{1,64}$/.test(v.k) ? v.k : undefined, name = r !== undefined ? RESIDENTS[r].name : cleanText(v.name, MAX_NAME);
  return (r === undefined && !k) || !name ? undefined : { ...(r !== undefined ? { r } : { k }), name, tax: taxFits(v.tax) ? v.tax : TAX.now, park: parkFits(v.park) ? v.park : PARK.now, want: project(v.want) ? v.want : 0 };
}
const resident = (r: number): Who => { const { name, tax, park, want } = RESIDENTS[r]; return { r, name, tax, park, want }; };
const KNOWN = new Set(['term', 'mayor', 'second', 'runs', 'since', 'tax', 'park', 'project', 'pot', 'built', 'asks', 'event', 'set', 'chose', 'held', 'cands', 'next', 'ready', 'voted', 'told', 'last', 'acting', '__proto__']);

export interface CouncilHost {
  now(): number; dice(): number; here(): Player[]; purse(id: string): Kept | undefined; purses(): Purses; tell(id: string, m: ServerMsg): void; all(text: string): void;
  pay(id: string, den: number, xp: number, what: string): void; /** it counts as a gift for the town */ gave(id: string, den: number): void; /** takes influence, or says no */ lends(u: Kept, n: number): boolean; /** more trust */ thanks(u: Kept, by: number): void;
  /** hours that went by are counted with the old tax first */ settle(): void; /** money moved between two files: write both */ save(): void; count(what: string): void;
}
const LOOK = 1000, MINUTE = 60_000;

export class Council {
  dirty = false; /** false until the file was read: then everything is as it always was */ on = false; private more: Record<string, unknown> = {}; /** built by another version, which knows more */ private odd: unknown[] = [];
  private term = 0; private mayor: Who = resident(0); private second: Who | null = null; private runs = 1; /** the day they came in */ private since = 0; private acting = true;
  tax: number = TAX.now; private park: number = PARK.now; private project: number | null = null; private pot = 0; private built: Built[] = []; private asks = PROJECTS.map(() => 0); private event: [number, number] | null = null;
  /** the week in which rates, project and event were chosen last */ private set = 0; private chose = 0; private held = 0;
  private cands: Cand[] = []; private next = 1; /** the list is fixed, for this term */ private ready = false; private voted: string[] = []; private told = false; private last: { rows: ResultRow[]; voters: number; day: number } | null = null;
  private at = -Infinity; private news = false; private phase = ''; private gave: Kept[] | null = null; private count = { at: -Infinity, n: 0 };
  constructor(private h: CouncilHost) {}

  /* ---------- the file ---------- */
  load(v: unknown) {
    const now = this.h.now(), s = isObj(v) ? v : {}, day = dayOf(now), week = weekOf(day), r = rhythm(now); this.more = Object.fromEntries(Object.entries(s).filter(([k]) => !KNOWN.has(k)));
    this.term = whole(s.term, -10_000, r.term) ? s.term : r.term; const m = cleanWho(s.mayor); this.mayor = m ?? resident(residentsOf(this.term - 1)[0]); this.acting = !m || s.acting === true; this.second = cleanWho(s.second) ?? null; this.runs = whole(s.runs, 1, 99) ? s.runs : 1; this.since = whole(s.since, 0, day) ? s.since : day;
    this.tax = taxFits(s.tax) ? s.tax : TAX.now; this.park = parkFits(s.park) ? s.park : PARK.now; this.pot = typeof s.pot === 'number' && s.pot >= 0 && s.pot <= RICH ? s.pot : 0;
    this.built = []; this.odd = []; for (const b of Array.isArray(s.built) ? s.built : []) if (isObj(b) && whole(b.p, PROJECTS.length, 999)) this.odd.push(b); else if (isObj(b) && project(b.p) && !this.has(b.p)) this.built.push({ p: b.p, day: whole(b.day, 0, 1e6) ? b.day : day, names: Array.isArray(b.names) ? b.names.map((n) => cleanText(n, MAX_NAME)).filter(Boolean).slice(0, NAMES) : [], many: whole(b.many, 0, 1e6) ? b.many : 0 });
    this.project = project(s.project) && !this.has(s.project) ? s.project : null; this.asks = PROJECTS.map((_, p) => { const n = Array.isArray(s.asks) ? s.asks[p] : 0; return whole(n, 0, 1e6) ? n : 0; });
    this.event = Array.isArray(s.event) && whole(s.event[0], 0, EVENTS.length - 1) && whole(s.event[1], 0, 1e6) ? [s.event[0], s.event[1]] : null; for (const k of ['set', 'chose', 'held'] as const) this[k] = whole(s[k], 0, week) ? (s[k] as number) : 0;
    this.cands = (Array.isArray(s.cands) ? s.cands : []).flatMap((c): Cand[] => { const w = cleanWho(c); return w && whole(c.id, 1, 1e6) ? [{ ...w, id: c.id, signs: Array.isArray(c.signs) ? c.signs.filter(hash).slice(0, 1000) : [], votes: whole(c.votes, 0, 1e6) ? c.votes : 0 }] : []; }).filter((c, i, l) => l.findIndex((o) => o.id === c.id) === i).slice(0, MOST);
    this.next = Math.max(whole(s.next, 1, 1e6) ? s.next : 1, ...this.cands.map((c) => c.id + 1)); this.ready = s.ready === true && this.cands.length > 1; this.voted = Array.isArray(s.voted) ? s.voted.filter(hash) : []; this.told = s.told === true;
    const l = s.last; this.last = isObj(l) && Array.isArray(l.rows) ? { rows: l.rows.filter((x): x is ResultRow => Array.isArray(x) && x.length === 4 && x.slice(1).every((n) => whole(n, 0, 1e6))).slice(0, MOST).map(([n, ...x]) => [cleanText(n, MAX_NAME), ...x] as ResultRow), voters: whole(l.voters, 0, 1e6) ? l.voters : 0, day: whole(l.day, 0, 1e6) ? l.day : 0 } : null;
    this.on = true; this.dirty = !m;
  }
  save() {
    this.dirty = false; const { term, mayor, second, runs, since, acting, tax, park, project, pot, built, asks, event, set, chose, held, cands, next, ready, voted, told, last } = this;
    return { ...this.more, term, mayor, second, runs, since, ...(acting && { acting }), tax, park, project, pot, built: [...built, ...this.odd], asks, event, set, chose, held, cands, next, ready, voted, told, last };
  }
  private touch() { this.dirty = this.news = true; this.gave = null; }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private has(p: number) { return this.built.some((b) => b.p === p); }
  private get day() { return dayOf(this.h.now()); }
  private get week() { return weekOf(this.day); }
  private mark(key: string, what: string) { return createHash('sha256').update(`${what}:${this.term}:${key}`).digest('base64url').slice(0, 16); }

  /* ---------- what the rest of the town asks ---------- */
  private get today() { return this.on && this.event?.[1] === this.day ? this.event[0] : -1; }
  /** Ten minutes of parking now; 0: free today. */
  get parking() { return !this.on ? PARK.now : this.today === 0 ? 0 : this.park; }
  /** What a piece of this work brings more today. */
  extra(c: CareerId) { return this.today >= 0 && EVENTS[this.today].c === c ? BONUS : 0; }
  /** The tax on profit of a day goes to what the town builds. */
  taxed(den: number) { if (!this.on || !(den > 0) || !Number.isFinite(den)) return; this.pot = Math.min(RICH, Math.round((this.pot + den) * 100) / 100); this.touch(); }

  /* ---------- people ---------- */
  /** Votes and signatures: an account, a level, and here on some of the last days. */
  private days(u: Kept) { const day = this.day; return new Set((u.hist ?? []).filter(([d]) => d > day - ACTIVE.of && d <= day).map(([d]) => d)).size; }
  private may(u: Kept, key: string | undefined): May { return !key?.startsWith('account:') ? 'account' : levelOf(u.xp) < FROM.vote ? 'level' : this.days(u) < ACTIVE.days ? 'days' : 'ok'; }
  /** So many could sign, looked up once a minute. */
  private active() { const t = this.h.now(); if (t - this.count.at >= MINUTE) { let n = 0; for (const [key, u] of this.h.purses().entries()) if (this.may(u, key) === 'ok') n++; this.count = { at: t, n }; } return this.count.n; }
  private need(c: Cand) { const u = c.k && this.h.purses().get(c.k); return signsNeeded(Math.max(0, this.active() - (u && this.may(u, c.k) === 'ok' ? 1 : 0))); }
  /** Trust, and in how many things that stand they had a real part. */
  private record(w: Who) { if (w.r !== undefined) return { trust: RESIDENTS[w.r].trust, parts: Math.min(1, this.built.length) }; const u = this.h.purses().get(w.k!); return { trust: u?.power?.trust ?? 0, parts: u?.civic?.did?.filter(([p, den]) => den >= PART && this.has(p)).length ?? 0 }; }
  private gone(w: Who) { if (!w.k) return false; const u = this.h.purses().get(w.k), today = Math.floor(this.h.now() / DAY); return !u || (today - u.seen >= AWAY && !this.h.here().some((p) => this.h.purse(p.id) === u)); }
  private givers() { return (this.gave ??= [...this.h.purses().each()].filter((u) => u.civic?.den).sort((a, b) => b.civic!.den! - a.civic!.den!)); }
  private named(l: Kept[]) { return l.map((u) => u.called ?? '').filter(Boolean).slice(0, NAMES); }

  /* ---------- time ---------- */
  tick() {
    const { h } = this, t = h.now(); if (!this.on || t - this.at < LOOK) return; this.at = t; const r = rhythm(t);
    if (r.term - this.term > 3) { this.closes(true); this.term = r.term - 2; } while (this.term < r.term) { this.closes(r.term - this.term > 1); this.term++; this.touch(); }
    { const now = `${r.phase} ${this.day}`; if (now !== this.phase) { this.phase = now; this.news = true; } } // another day or phase: what everybody may do is another thing now
    if (r.phase === 'vote') { this.fix(); if (!this.told) { this.told = true; this.touch(); h.all('Гласањето за градоначалник почна! Трае до недела во 20 часот. Гласај во телефонот, во „Општина“.'); } }
    if (this.gone(this.mayor) && this.day - this.since >= AWAY) this.replaced();
    this.steady(); this.builds(); if (this.news) { this.news = false; for (const p of h.here()) this.tell(p.id); }
  }
  /** The list is final: who has too few signatures or a level too low is not on it, and residents fill it up to two. */
  private fix() {
    if (this.ready) return; const l = this.cands.filter((c) => c.k && !this.twice(c.k) && levelOf(this.h.purses().get(c.k)?.xp ?? 0) >= FROM.stand && c.signs.length >= this.need(c)); this.voted = [];
    for (const r of residentsOf(this.term)) if (l.length < 2) l.push({ ...resident(r), id: this.next++, signs: [], votes: 0 }); this.cands = l.map((c) => ({ ...c, votes: 0 })); this.ready = true; this.touch();
  }
  /** The votes are counted. */
  private closes(quiet: boolean) {
    this.fix(); const l = this.cands, known = l.map((c) => this.record(c)), trust = byTrust(known), parts = byParts(known), luck = shared(VOTES.luck, l.map(() => 0.2 + this.h.dice())), all = l.map((c, i) => trust[i] + parts[i] + luck[i] + c.votes);
    const order = l.map((_, i) => i).sort((a, b) => all[b] - all[a] || trust[b] + parts[b] - trust[a] - parts[a] || a - b), [first, then] = order.map((i): Who => { const { k, r, name, tax, park, want } = l[i]; return { ...(r !== undefined ? { r } : { k }), name, tax, park, want }; }), again = !this.acting && first.k !== undefined && first.k === this.mayor.k;
    this.last = { rows: order.map((i) => [l[i].name, all[i], trust[i], parts[i]]), voters: this.voted.length, day: this.day }; const runs = again ? this.runs + 1 : 1; this.enters(first, then); this.runs = runs;
    this.cands = []; this.voted = []; this.ready = this.told = false; this.h.count('elected'); if (!quiet) this.h.all(`Изборите завршија! Градоначалник е ${first.name}, со ${all[order[0]]} гласа. Честитки!`);
  }
  /** What was promised holds from the first moment. */
  private enters(w: Who, second: Who | null) {
    this.h.settle(); this.mayor = w; this.second = second; this.runs = 1; this.acting = false; this.since = this.day; this.tax = w.tax; this.park = w.park; this.set = this.week; if (!this.has(w.want)) { this.project = w.want; this.chose = this.week; } this.touch();
  }
  /** Their account is deleted: out of office, off the list, and their name on nothing that stands. Votes that were given stay counted. */
  erased(key: string, name?: string) {
    if (this.second?.k === key) this.second = null; if (this.cands.some((c) => c.k === key)) { this.cands = this.cands.filter((c) => c.k !== key); if (this.ready) for (const r of residentsOf(this.term)) if (this.cands.length < 2 && !this.cands.some((c) => c.r === r)) this.cands.push({ ...resident(r), id: this.next++, signs: [], votes: 0 }); }
    const mine = [name, this.h.purses().get(key)?.called]; for (const b of this.built) b.names = b.names.filter((n) => !mine.includes(n)); if (this.last) this.last.rows = this.last.rows.map(([n, ...x]) => [mine.includes(n) ? '—' : n, ...x] as ResultRow);
    if (this.mayor.k === key) { const next = this.second && !this.gone(this.second) ? this.second : resident(residentsOf(this.term)[0]); this.enters(next, null); this.h.all(`Градот има нов градоначалник: ${next.name}.`); } this.touch();
  }
  private replaced() { const next = this.second && !this.gone(this.second) ? this.second : resident(residentsOf(this.term)[0]); this.enters(next, null); this.h.all(`Градоначалникот не е во градот веќе ${AWAY} дена. Го заменува ${next.name}.`); }
  /** The town never stands still: a resident chooses by what people asked for, and so do the residents when a mayor leaves it open. */
  private steady() {
    const week = this.week, on = (this.day + 3) % 7, r = this.mayor.r !== undefined; // on: 0 is Monday
    if (this.project === null && this.chose < week && (r || on >= 2)) { const p = nextProject(this.built.map((b) => b.p), this.asks); if (p !== null) this.begins(p); }
    if (r && this.held < week && on >= 4) this.holds(week % EVENTS.length);
  }
  private begins(p: number) { this.project = p; this.chose = this.week; this.asks[p] = 0; this.touch(); this.h.all(`Градот почна да собира за нешто ново: ${PROJECTS[p].name}, ${PROJECTS[p].where}.`); }
  private holds(e: number) { this.event = [e, this.day + 1]; this.held = this.week; this.touch(); this.h.all(`Утре: ${EVENTS[e].name}. ${EVENTS[e].about}.`); }
  private builds() {
    const p = this.project; if (p === null || this.pot < PROJECTS[p].cost - 0.005) return; const { h } = this, l = this.givers(), names = this.named(l), many = l.length; this.pot = Math.max(0, Math.round((this.pot - PROJECTS[p].cost) * 100) / 100); this.project = null; this.built.push({ p, day: this.day, names, many });
    for (const u of l) { const c = u.civic!, den = c.den!; (c.did ??= []).push([p, den]); delete c.den; if (den >= PART) h.thanks(u, THANKS); } h.purses().touch(); this.touch(); h.count('built');
    h.all(`Готово: ${PROJECTS[p].name}, ${PROJECTS[p].where}!${names.length ? ` Помогнаа: ${names.slice(0, 5).join(', ')}${many > 5 ? ` и уште ${many - 5}` : ''}.` : ' Платено од касата на градот.'}`);
    for (const q of h.here()) { const u = h.purse(q.id); if (u && l.includes(u)) this.note(q.id, `И ти си дел од ова: ${PROJECTS[p].name}. Фала од целиот град!`); } h.save();
  }

  /* ---------- what people ask for ---------- */
  /** Somebody came. */
  back(id: string, again: boolean) { if (!this.on) return; const u = this.h.purse(id), key = u && this.h.purses().keyOf(u); this.tell(id); if (u && key && !again && this.ready && this.may(u, key) === 'ok' && !this.voted.includes(this.mark(key, 'vote'))) this.note(id, 'Се гласа за градоначалник! Твојот глас се дава во телефонот, во „Општина“.'); }
  /** Two terms in a row were enough. */
  private twice(key: string) { return !this.acting && this.mayor.k === key && this.runs >= RUNS; }
  message(id: string, m: { do?: unknown; v?: unknown }) {
    const { h } = this, u = h.purse(id), key = u && h.purses().keyOf(u), p = h.here().find((q) => q.id === id), v = m.v, say = (text: string) => this.note(id, text); if (!this.on || !u || !p || key === undefined) return;
    const level = levelOf(u.xp), phase = rhythm(h.now()).phase, may = this.may(u, key), cand = this.cands.find((c) => c.id === v), refuse = () => may === 'ok' ? false : (say(may === 'account' ? 'За ова треба сметка со е-пошта' : may === 'level' ? `За ова треба ниво ${FROM.vote}` : `За ова треба да си во градот ${ACTIVE.days} од последните ${ACTIVE.of} дена`), true);
    const mayor = this.mayor.k === key && !this.acting, week = this.week;
    switch (m.do) {
      case 'see': break;
      case 'stand': {
        if (phase !== 'stand' || this.cands.some((c) => c.k === key) || !Array.isArray(v) || v.length !== 3) break; const [tax, park, want] = v as unknown[]; if (refuse()) return; if (level < FROM.collect) return say(`Потписи се собираат од ниво ${FROM.collect}`); if (this.twice(key)) return say('Два мандати по ред се доста. Одмори се шест недели.');
        if (!taxFits(tax) || !parkFits(park) || !project(want) || this.has(want)) break; if (this.cands.length >= MOST) return say('Листата е полна'); const name = cleanText(p.name, MAX_NAME); if (!name) break; this.cands.push({ k: key, name, tax, park, want, id: this.next++, signs: [], votes: 0 }); this.touch(); h.count('stands'); h.all(`${name} собира потписи за градоначалник. Програмата е во телефонот, во „Општина“.`); break;
      }
      case 'back': if (phase === 'stand' && this.cands.some((c) => c.k === key)) { this.cands = this.cands.filter((c) => c.k !== key); this.touch(); } break;
      case 'sign': { if (phase !== 'stand' || !cand?.k || cand.k === key) break; if (refuse()) return; const mark = this.mark(key, 'sign'); if (cand.signs.includes(mark)) break; cand.signs = [...cand.signs, mark].sort(); this.touch(); break; }
      case 'vote': { if (phase !== 'vote' || !this.ready || !cand) break; if (refuse()) return; const mark = this.mark(key, 'vote'); if (this.voted.includes(mark)) { say('Веќе гласаше. Секој има по еден глас.'); break; } cand.votes++; this.voted = [...this.voted, mark].sort(); this.dirty = true; h.count('vote'); say('Гласот е во кутијата. Никој не гледа за кого е.'); break; }
      case 'set': { if (!mayor || !Array.isArray(v) || v.length !== 2 || !taxFits(v[0]) || !parkFits(v[1]) || (v[0] === this.tax && v[1] === this.park)) break; if (this.set >= week) return say('Оваа недела веќе одреди. Пак можеш од понеделник.'); h.settle(); [this.tax, this.park] = v as [number, number]; this.set = week; this.touch(); h.all(`Ново од општината: данокот на добивка е ${this.tax} %, а паркингот ${this.park} ден за десет минути.`); break; }
      case 'project': { if (!mayor || !project(v) || this.has(v) || v === this.project) break; if (this.chose >= week) return say('Оваа недела веќе избра. Пак можеш од понеделник.'); this.begins(v); break; }
      case 'event': { if (!mayor || !whole(v, 0, EVENTS.length - 1)) break; if (this.held >= week) return say('Оваа недела веќе избра. Пак можеш од понеделник.'); this.holds(v); break; }
      case 'idea': { if (!project(v) || this.has(v) || v === this.project) break; if (level < FROM.ask) return say(`Предлог за градот има од ниво ${FROM.ask}`); if (!h.lends(u, IDEA)) return say(`Треба влијание ${IDEA}`); this.asks[v]++; this.touch(); h.count('idea'); break; }
      case 'give': {
        const q = this.project; if (q === null || !GIVES.includes(v as number)) break; const den = Math.min(v as number, Math.ceil(PROJECTS[q].cost - this.pot - 0.005)); if (den < 1) break; if (u.coins < den) return say('Немаш толку во паричникот');
        h.pay(id, -den, 0, `За градот: ${PROJECTS[q].name}`); (u.civic ??= {}).den = Math.min(RICH, (u.civic.den ?? 0) + den); this.pot = Math.round((this.pot + den) * 100) / 100; h.gave(id, den); h.purses().touch(); this.touch(); h.save(); break;
      }
      default: return;
    }
    this.builds(); this.tell(id);
  }

  /* ---------- telling ---------- */
  tell(id: string) {
    const { h } = this, u = h.purse(id), key = u && h.purses().keyOf(u); if (!this.on || !u || key === undefined) return; const known = this.cands.map((c) => this.record(c)), trust = byTrust(known), parts = byParts(known), may = this.may(u, key), mayor = !this.acting && this.mayor.k === key, { week } = this, l = this.givers(), sign = this.mark(key, 'sign');
    const m: CouncilTold = {
      t: 'council', now: h.now(), mayor: { name: this.mayor.name, runs: this.runs, ...(this.mayor.r !== undefined && { res: this.mayor.r }), ...(mayor && { me: true as const }), ...(!this.acting && { vow: { tax: this.mayor.tax, park: this.mayor.park, want: this.mayor.want } }) }, ...(this.second && { second: this.second.name }), tax: this.tax, park: this.park,
      project: this.project, pot: Math.floor(this.pot), gave: u.civic?.den ?? 0, givers: this.named(l), many: l.length, built: this.built.map(({ p, day, names, many }) => ({ p, day, names, many, ...(u.civic?.did?.some(([q]) => q === p) && { mine: true as const }) })), asks: this.asks, ...(this.event && this.event[1] >= this.day && { event: this.event }),
      cands: this.cands.map((c, i) => ({ id: c.id, name: c.name, ...(c.r !== undefined && { res: c.r }), ...(c.k === key && { me: true as const }), tax: c.tax, park: c.park, want: c.want, signs: c.signs.length, need: c.k ? this.need(c) : 0, ...(c.signs.includes(sign) && { signed: true as const }), trust: trust[i], parts: parts[i] })),
      may, days: Math.min(ACTIVE.days, this.days(u)), voted: this.voted.includes(this.mark(key, 'vote')), ...(this.twice(key) && { twice: true as const }), ...(mayor && { can: { set: this.set < week, project: this.chose < week, event: this.held < week } }), ...(this.last && { last: this.last }),
    };
    h.tell(id, m);
  }
}
/** Names on the board of something that was built. */
const NAMES = 12;
