/**
 * What is on at the microphone in Пролет: the big evening on Friday, which starts by itself with the quiz and goes on with karaoke, the small ones people start, and what somebody
 * planned for a time (server/agenda.ts opens and closes those here). Quiz, karaoke, open microphone, томбола or party: only one thing at a time, see shared/evening.ts. Everybody close by, at a table that plays, or listening from town gets all of it; the rest of the town a short word.
 */
import { dayOf, momentOf } from '../shared/clock.js';
import type { Hosted } from '../shared/agenda.js';
import { FRIDAY, fridayIn, mayStart, nextFree, openUntil, refusal, type Booked, type Evening } from '../shared/evening.js';
import { PARTY, WINS } from '../shared/fun.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { AROUND, HOUSE, inBar, MIC, nextBig, PRIZE, REACTS, SING, TIME, type Mine, type Show, type StageAsk, type Week } from '../shared/quiz.js';
import { blocked, buildWorld, OX, OY } from '../shared/world.js';
import { Karaoke } from './karaoke.js';
import { Party, type Floor } from './party.js';
import { Quiz, quizTable, type Desk } from './quiz.js';
import { Tombola, type Drum } from './tombola.js';

export interface House extends Omit<Desk, 'small'> {
  here(): Player[]; tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void; changed(id: string): void; /** why they cannot come now, or null */ busy(id: string): string | null;
  /** on their feet, here */ put(id: string, x: number, y: number, d: 0 | 1 | 2 | 3): void; /** on a free chair at this table */ seat(id: string, table: number): boolean; /** what else wants the place between these two moments: a wedding, see wedding.ts */ other(from: number, until: number): Evening | null; /** everything that has a time already: weddings and what people planned */ booked(): Booked[]; /** something planned begins in a moment, so people may come */ soon(): boolean;
}
interface Kept { asked: number[]; /** the last big evening that is over, and the last one whose quiz is */ day: number; quizzed?: number; week?: Week & { day: number; quizIds?: string[]; voiceId?: string }; /** denars from small games on this day, so that nobody plays for a living */ won?: { day: number; by: Record<string, number> } }

const S = 1000, MIN = 60_000, WEEK = 7, REMEMBERS = 110, world = buildWorld(), num = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
/** Tables the nearest to the stage first. */
const TABLES = world.tables.flatMap((t, i) => (quizTable(i) ? [[i, Math.hypot(t.seats[0].x - MIC.x, t.seats[0].y - MIC.y)] as const] : [])).sort((a, b) => a[1] - b[1]).map(([i]) => i);
/** Where whoever comes from town stands: free floor with a view of the stage. */
const SPOTS = (() => { const l: { x: number; y: number }[] = []; for (const y of [0.35, 0.95]) for (let x = 13.4; x >= 5; x -= 0.8) { const p = { x: OX + x, y: OY + y }; if ([[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].every(([a, b]) => !blocked(world, p.x + a, p.y + b))) l.push(p); } return l; })();
const TAIL = (SING.song + SING.stars + SING.end) * S, OPEN = 8 * MIN;
/** How long the small ones take, and for those without a fixed end how little is still worth it. */
const LONG: Record<Hosted, number> = { quiz: (TIME.join + 8 * (TIME.ask + TIME.show) + TIME.end) * S, karaoke: SING.small * S + TAIL, mic: SING.small * S + TAIL, tombola: Tombola.ROUND, party: (PARTY.small + PARTY.end) * S };
const LEAST: Record<Hosted, number> = { ...LONG, karaoke: OPEN + TAIL, mic: OPEN + TAIL, party: OPEN };
const CALLS: Record<Hosted, string> = { quiz: 'почнува квиз во Пролет! Седни на маса и играј.', karaoke: 'почнува караоке во Пролет! Запиши се и ти.', mic: 'го отвора микрофонот во Пролет! Кажи виц, приказна или песна.', tombola: 'почнува томбола во Пролет! Земи картичка.', party: 'почнува журка во Пролет! Танцувај и ти.' };

export class Stage {
  private quiz: Quiz | null = null; private kara: Karaoke | null = null; private tomb: Tombola | null = null; private party: Party | null = null; /** the planned one that is on */ plan: { id: number; until: number } | null = null; private k: Kept = { asked: [], day: 0 }; private big: number | null = null; /** which picture of it somebody has */ private sent = new Map<string, string>(); private n = 0;
  private wins = new Map<string, { day: number; n: number }>(); private back_ = new Map<string, number>(); private reacts = new Map<string, number[]>(); private called = 0; private looked = 0; dirty = false;
  constructor(private h: House) {}

  /* ---------- kept while the server restarts ---------- */
  save(): Kept { this.dirty = false; return this.k; }
  load(v: unknown) {
    const k = v as Kept | null; if (!k || typeof k !== 'object') return; const names = (l: unknown) => (Array.isArray(l) ? l.filter((n): n is string => typeof n === 'string').map((n) => n.slice(0, 24)).slice(0, 12) : []);
    if (Array.isArray(k.asked)) this.k.asked = k.asked.filter(num).slice(-REMEMBERS); if (num(k.day)) this.k.day = k.day; if (num(k.quizzed)) this.k.quizzed = k.quizzed;
    if (k.won && num(k.won.day) && typeof k.won.by === 'object') this.k.won = { day: k.won.day, by: Object.fromEntries(Object.entries(k.won.by ?? {}).filter(([i, n]) => i !== '__proto__' && num(n))) };
    const w = k.week; if (w && num(w.day)) this.k.week = { day: w.day, ...(w.quiz && { quiz: { names: names(w.quiz.names) }, quizIds: names(w.quizIds) }), ...(w.voice && typeof w.voice.name === 'string' && Number.isFinite(w.voice.s) && { voice: { name: w.voice.name.slice(0, 24), s: w.voice.s }, voiceId: String(w.voiceId ?? '') }) };
  }
  /** Somebody deleted their account. */
  unname(id: string, name: string) { if (this.k.won?.by[id]) { delete this.k.won.by[id]; this.dirty = true; } const w = this.k.week; if (!w) return; if (w.quiz) w.quiz.names = w.quiz.names.map((n) => (n === name ? 'Некој' : n)); w.quizIds = w.quizIds?.filter((i) => i !== id); if (w.voice && (w.voiceId === id || w.voice.name === name)) { w.voice.name = 'Некој'; w.voiceId = ''; } this.dirty = true; this.n++; }

  /** What has the place now, for whoever else wants it. */
  get evening(): Evening | null { const g = this.game; if (!g) return null; if (this.plan) return { kind: this.kind, until: Math.max(this.plan.until, g.over ? 0 : g.ends) }; return this.tomb || this.party ? { kind: this.kind, until: g.ends } : this.quiz ? { kind: 'quiz', until: this.big !== null ? nextBig(this.big).last + SING.end * S : this.quiz.ends } : { kind: this.kind, until: g.ends }; }
  private get game() { return this.quiz ?? this.kara ?? this.tomb ?? this.party; }
  private get kind(): Hosted { return this.quiz ? 'quiz' : this.tomb ? 'tombola' : this.party ? 'party' : this.kara?.talk ? 'mic' : 'karaoke'; }
  private get week(): Week | undefined { const w = this.k.week; return w && dayOf(this.h.now()) - w.day < WEEK ? { ...(w.quiz && { quiz: w.quiz }), ...(w.voice && { voice: w.voice }) } : undefined; }
  /** 1 won the quiz last Friday, 2 has the voice of the week. */
  cup(id: string): 1 | 2 | undefined { const w = this.k.week; if (!w || dayOf(this.h.now()) - w.day >= WEEK) return undefined; return w.voiceId === id ? 2 : w.quizIds?.includes(id) ? 1 : undefined; }

  /* ---------- who gets what ---------- */
  /** In or around Пролет, at a table that plays, or listening from somewhere. */
  private close(p: Player) { return !!p.tunes || !!p.sings || inBar(p, AROUND) || !!this.game?.has(p.id); }
  private ears() { const s = this.kara?.star; return this.h.here().filter((p) => p.id !== s && !p.sings && (inBar(p, 2) || p.tunes)).map((p) => p.id); }
  private pour() {
    const now = this.game, full: Show | null = this.quiz?.show_() ?? this.kara?.show() ?? this.tomb?.show() ?? this.party?.show() ?? null, ver = `${this.n}.${now?.ver ?? 0}`, word = `${this.n}.${full?.ph}.${full?.who ?? ''}`;
    for (const p of this.h.here()) {
      const near = this.close(p), key = near ? `+${ver}` : `-${word}`; if (this.sent.get(p.id) === key) continue; this.sent.set(p.id, key);
      const s: Show | null = !full ? null : near ? full : { k: full.k, ...(full.big && { big: full.big }), ...(full.talk && { talk: full.talk }), ph: full.ph, left: full.left, long: full.long, ...(full.who && { who: full.who, name: full.name }) };
      const me: Mine = { ...(this.quiz?.mine(p.id) ?? this.kara?.mine(p.id) ?? this.tomb?.mine(p.id)), ...(p.tunes && { tune: 1 as const }) }; this.h.tell(p.id, { t: 'stage', s, me, week: this.week });
    }
  }
  back(id: string) { this.sent.delete(id); const p = this.h.mine(id); if (p) { const c = this.cup(id); if (c) p.cup = c; else delete p.cup; } }
  left(id: string) { this.sent.delete(id); this.reacts.delete(id); this.back_.delete(id); }

  /* ---------- what people ask for ---------- */
  message(id: string, m: Partial<StageAsk>) {
    const { h } = this, p = h.mine(id); if (!p) return; const no = (text: string) => h.tell(id, { t: 'note', text });
    switch (m.do) {
      case 'quiz': case 'karaoke': case 'mic': case 'tombola': case 'party': {
        const k = m.do; if (this.game) { if (this.kind === k && (this.quiz || this.tomb)) return void this.joins(p, m.i); return no(this.why(k) ?? ''); }
        if (!inBar(p, 1)) return no('Тоа се почнува во Пролет, кај микрофонот.'); const why = this.why(k); if (why) return no(why); const t = h.now(), free = openUntil(this.k.day === dayOf(t) ? momentOf(dayOf(t), FRIDAY.to) : t, h.booked());
        if (k === 'quiz') { this.quiz = new Quiz(this.desk, false, this.k.asked); this.n++; if (!this.joins(p, m.i)) { this.quiz = null; this.n++; return; } }
        else if (k === 'tombola') { this.tomb = new Tombola(this.drum, t + LONG.tombola, false); this.tomb.join(id, p.name); }
        else if (k === 'party') { this.party = new Party(this.floor, Math.min(t + PARTY.small * S, free - PARTY.end * S), false); this.party.desk(id, p.name); }
        else { this.kara = new Karaoke(this.hall, false, Math.min(t + SING.small * S, free - TAIL), k === 'mic'); this.kara.add(id, p.name); }
        this.n++; return this.call(p, `${p.name} ${CALLS[k]}`);
      }
      case 'join': this.joins(p, m.i); return;
      case 'begin': if (this.quiz?.has(id) && !this.quiz.big) this.quiz.begin(); else if (this.tomb?.has(id)) this.tomb.begin(); return;
      case 'mark': this.tomb?.mark(id, m.i); this.sent.delete(id); return;
      case 'row': case 'full': this.tomb?.shout(id, m.do); return;
      case 'dj': this.party?.desk(id, p.name); return;
      case 'beat': this.party?.tune(id, m.i); return;
      case 'hype': this.party?.hype(id); return;
      case 'move': if (p.car == null) this.party?.move(id, p.name, m.i, m.hit === 1); return;
      case 'pick': this.quiz?.pick(id, m.i); return;
      case 'quit': this.quiz?.quit(id); this.tomb?.quit(id); this.sent.delete(id); return;
      case 'go': { const t = h.now(), b = nextBig(t); if (inBar(p) || (!this.game && t < b.call && !h.soon())) return; if (this.moves(p)) this.comes(p); return; } // only while something is on or about to be
      case 'list': if (!this.kara) return; if (p.gag) return no('Во моментов немаш глас, па не можеш да пееш.'); this.kara.add(id, p.name); return;
      case 'unlist': this.kara?.drop(id); return;
      case 'sing': if (!this.kara) return; if (p.gag) return no('Во моментов немаш глас.'); if (!inBar(p) && !this.moves(p)) return; this.kara.sing(id, m.i); return;
      case 'stop': this.kara?.stop(id); return;
      case 'enough': this.kara?.enough(id); return;
      case 'stars': this.kara?.rate(id, m.i); return;
      case 'tune': { const on = m.i === 1 && !!this.kara; if (on === !!p.tunes) return; if (on) p.tunes = true; else delete p.tunes; this.sent.delete(id); h.changed(id); return; }
      case 'react': {
        const k = m.i as number, t = h.now(), l = (this.reacts.get(id) ?? []).filter((a) => t - a < 2000); if (!this.kara?.singer || this.kara.singer === id || !num(k) || k >= REACTS.length || l.length >= 6 || !this.ears().includes(id)) return;
        if ((k === 3) !== this.kara.talk && k !== 0 && k !== 1) return; l.push(t); this.reacts.set(id, l); this.kara.love(k); for (const q of h.here()) if (this.close(q)) h.tell(q.id, { t: 'stage', re: [id, k] }); return;
      }
    }
  }
  /** Why the small one cannot begin now. */
  private why(k: Hosted): string | null {
    const t = this.h.now(), now = this.evening ?? this.h.other(t, t + 1), all = this.h.booked(), b = nextBig(t), over = this.k.day === dayOf(t); if (!now && !over && fridayIn(t, t + 1) && t < b.at && b.at - t < 60 * MIN) return 'Во 21:00 почнува големата вечер. Уште малку!';
    const no = mayStart(k, t, t + LEAST[k], now, all, !over); return no && refusal(no, nextFree(k, t, LEAST[k], now, all), t);
  }
  /** Something planned begins: the agenda has looked whether the place is free. */
  host(k: Hosted, id: number, until: number) {
    if (this.game) return false; const t = this.h.now(); this.plan = { id, until }; this.noted = false; this.n++;
    if (k === 'quiz') this.quiz = new Quiz(this.desk, false, this.k.asked, t + TIME.join * S, Math.max(t, until - 12 * MIN), until - t > 12 * MIN); else if (k === 'tombola') this.tomb = new Tombola(this.drum, until, true); else if (k === 'party') this.party = new Party(this.floor, until - PARTY.end * S, true); else this.kara = new Karaoke(this.hall, false, until - TAIL, k === 'mic', true);
    return true;
  }
  /** The organiser says that was it. A singer may finish. */
  stops(id: number) { if (this.plan?.id === id) this.game?.finish(); }
  /** Those who are there hear of a small one; the town does not. */
  private call(by: Player, text: string) { for (const p of this.h.here()) if (p.id !== by.id && inBar(p, AROUND)) this.h.tell(p.id, { t: 'note', text }); }
  private moves(p: Player) { const why = this.h.busy(p.id); if (why) this.h.tell(p.id, { t: 'note', text: why }); return !why; }
  private comes(p: Player) { const all = this.h.here(), s = SPOTS.find((s) => !all.some((q) => q.id !== p.id && q.table === null && Math.hypot(q.x - s.x, q.y - s.y) < 0.7)) ?? SPOTS[0]; this.h.put(p.id, s.x, s.y, 0); }
  /** With the table one sits at, with the one asked for, or at the nearest one where nobody sits. */
  private joins(p: Player, want?: number) {
    if (this.tomb) { if (!inBar(p, 1)) { if (!this.moves(p)) return false; this.comes(p); } this.tomb.join(p.id, p.name); return true; }
    const { quiz, h } = this, no = (text: string) => { h.tell(p.id, { t: 'note', text }); return false; }; if (!quiz) return false; if (quiz.has(p.id)) return true; if (quiz.ph === 'end') return no('Квизот тукушто заврши.');
    let t = want === undefined && quizTable(p.table) ? p.table : undefined;
    if (t === undefined) {
      if (want !== undefined && !quizTable(want)) return false; if (want !== undefined && want === p.table) t = want; else {
        const sat = (i: number) => h.here().some((q) => q.table === i), order = want !== undefined ? [want] : [...TABLES.filter((i) => !sat(i)), ...TABLES.filter(sat)].filter((i) => quiz.open(i)); if (!order.length) return no('Ова прашање веќе тече. Седни на маса што игра, па влези со неа.'); if (!this.moves(p)) return false;
        if (!inBar(p)) this.comes(p); t = order.find((i) => h.seat(p.id, i)); if (t === undefined) return no('Нема слободно место на таа маса.');
      }
    }
    if (!quiz.join(p.id, p.name, t)) return no('Квизот веќе почна. Седни на маса што игра, па влези со неа.'); return true;
  }

  /* ---------- the two of them ---------- */
  /** Experience from small evenings: a few times a day. */
  private small(id: string) { const d = dayOf(this.h.now()), w = this.wins.get(id); if (!w || w.day !== d) { this.wins.set(id, { day: d, n: 1 }); return true; } return w.n < PRIZE.aDay ? !!++w.n : false; }
  /** What a small game brings: experience a few times a day, denars up to a limit. */
  private prize(id: string, den: number, xp: number, what: string) {
    const day = dayOf(this.h.now()); if (this.k.won?.day !== day) this.k.won = { day, by: {} }; const by = this.k.won.by, got = Math.max(0, Math.min(den, WINS.aDay - (by[id] ?? 0))), more = this.small(id) ? xp : 0; if (got) { by[id] = (by[id] ?? 0) + got; this.dirty = true; } if (got || more) this.h.pay(id, got, more, what); return got;
  }
  private inside(id: string) { const p = this.h.mine(id); return !!p && p.car == null && inBar(p, 1); }
  private around(text: string) { for (const p of this.h.here()) if (inBar(p, AROUND)) this.h.tell(p.id, { t: 'note', text }); }
  private get drum(): Drum { const { h } = this; return { now: () => h.now(), dice: () => h.dice(), mine: (id) => h.mine(id), tell: (id, text) => h.tell(id, { t: 'note', text }), around: (text) => this.around(text), prize: (id, den, xp, what) => this.prize(id, den, xp, what), inside: (id) => this.inside(id) }; }
  private get floor(): Floor {
    const { h } = this, shout = (m: Extract<ServerMsg, { t: 'stage' }>) => { for (const q of h.here()) if (this.close(q)) h.tell(q.id, m); };
    return { now: () => h.now(), mine: (id) => h.mine(id), tell: (id, text) => h.tell(id, { t: 'note', text }), around: (text) => this.around(text), inside: (id) => this.inside(id), moved: (id, k) => shout({ t: 'stage', mv: [id, k] }), hype: (k) => shout({ t: 'stage', hype: k }), small: (id) => this.small(id), pay: (id, den, xp, what) => h.pay(id, den, xp, what), desk: (id) => { const p = h.mine(id); if (!p || !this.moves(p)) return false; h.put(id, MIC.x, MIC.y, 1); return true; } };
  }
  private get desk(): Desk { const { h } = this; return { now: () => h.now(), dice: () => h.dice(), mine: (id) => h.mine(id), purse: (id) => h.purse(id), pay: (id, den, xp, what) => h.pay(id, den, xp, what), owes: (k, den) => h.owes(k, den), drink: (id, d) => h.drink(id, d), small: (id) => this.small(id) }; }
  private get hall() {
    const { h } = this; return {
      now: () => h.now(), mine: (id: string) => h.mine(id), ears: () => this.ears(), pay: (id: string, den: number, xp: number, what: string) => h.pay(id, den, xp, what), small: (id: string) => this.small(id), tell: (id: string, text: string) => h.tell(id, { t: 'note', text }),
      up: (id: string) => { const p = h.mine(id); if (!p) return false; if (quizTable(p.table)) this.back_.set(id, p.table); h.put(id, MIC.x, MIC.y, 1); p.sings = true; delete p.tunes; h.changed(id); return true; },
      down: (id: string) => { const p = h.mine(id), t = this.back_.get(id); this.back_.delete(id); if (!p) return; delete p.sings; h.changed(id); if (t !== undefined && p.table === null && p.car == null && inBar(p)) h.seat(id, t); },
    };
  }

  step() {
    const t = this.h.now(); this.friday(t);
    if (this.quiz) {
      this.quiz.step(); if (this.quiz.over || (this.quiz.ph === 'end' && this.quiz.result && !this.noted)) this.settle();
      if (this.quiz?.over) { this.remember(this.quiz.asked); const big = this.quiz.big; this.quiz = null; this.plan = null; this.noted = false; this.n++; if (big) { this.k.quizzed = dayOf(t); this.dirty = true; this.sings(); } }
    } else if (this.kara) {
      this.kara.step(); if (this.kara.ph === 'end' && this.kara.big && !this.noted) { this.noted = true; if (this.kara.best) { const b = this.kara.best; this.k.week = { ...this.fresh(), voice: { name: b.name, s: b.s }, voiceId: b.id }; this.cups(); } this.k.day = dayOf(t); this.dirty = true; }
      if (this.kara.over) { this.kara = null; this.big = null; this.plan = null; this.noted = false; this.n++; }
    } else { const g = this.tomb ?? this.party; g?.step(); if (g?.over) { this.tomb = this.party = this.plan = null; this.n++; } }
    if (t - this.looked > S) { this.looked = t; if (!this.kara) for (const p of this.h.here()) if (p.tunes || p.sings) { delete p.tunes; delete p.sings; this.h.changed(p.id); } }
    this.pour();
  }
  private noted = false;
  /** The questions of this evening are not asked again soon. */
  private remember(l: number[]) { this.k.asked = [...this.k.asked.filter((q) => !l.includes(q)), ...l].slice(-REMEMBERS); this.dirty = true; }
  private settle() { const q = this.quiz!; if (this.noted || !q.result) return; this.noted = true; if (!q.big || !q.result.ids.length || q.result.won.every((t) => t === HOUSE)) return; this.k.week = { ...this.fresh(), quiz: { names: q.result.names }, quizIds: q.result.ids }; this.dirty = true; this.cups(); }
  /** The names of this Friday; those of the last one go. */
  private fresh() { const day = dayOf(this.h.now()); return this.k.week?.day === day ? this.k.week : { day }; }
  private cups() { this.n++; for (const p of this.h.here()) { const c = this.cup(p.id); if (c === p.cup) continue; if (c) p.cup = c; else delete p.cup; this.h.changed(p.id); } }
  /** The big evening, by the clock: also when the server was away for a moment. */
  private friday(t: number) {
    const b = nextBig(t); if (t < b.call) return; const day = dayOf(b.at); const call = t < b.doors ? 1 : t < b.at ? 2 : 3; if (this.called !== day * 4 + call) { const first = Math.floor(this.called / 4) === day || t - [b.call, b.doors, b.at][call - 1] < MIN; this.called = day * 4 + call; if (first) this.h.all({ t: 'stage', call }); }
    if (t < b.doors || this.big !== null || this.k.day === day || this.h.other(t, t + 1)) return; this.big = b.at;
    // Whatever small thing is still on makes room
    if (this.quiz) { this.remember(this.quiz.asked); this.quiz = null; } if (this.kara) { const s = this.kara.singer; if (s) this.hall.down(s); this.kara = null; } this.tomb = this.party = this.plan = null; this.noted = false; this.n++;
    if (this.k.quizzed !== day && t < b.waits) this.quiz = new Quiz(this.desk, true, this.k.asked, Math.max(b.first, t + TIME.join * S), b.waits); else this.sings();
  }
  private sings() { const b = nextBig(this.big ?? this.h.now()); this.kara = new Karaoke(this.hall, true, Math.max(b.last, this.h.now() + S)); this.n++; }
}
