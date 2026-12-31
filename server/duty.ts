/**
 * Who is on duty where, the line for a spot, and the residents who work where nobody real does. Only until the next start: a town that has just begun has no lines.
 * Who works is asked of the work itself, so nothing here can be wrong for long. A person is a purse: a second window is no second person.
 */
import { CAREERS, tradeOf, type CareerId } from '../shared/careers.js';
import { DUTY, FOLK, folkAt, folkName, HALL, isPlace, PLACE_IDS, placeOf, trainee, type CrewTold, type On, type PlaceId } from '../shared/crews.js';
import { levelOf } from '../shared/levels.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import type { World } from '../shared/world.js';
import { Courier, COURIER } from './courier.js';
import type { Kept } from './purse.js';

export interface DutyHost {
  now(): number; world: World; here(): Player[]; /** whose browser is connected */ mine(id: string): Player | undefined; /** still in town, maybe without a line for a moment */ known(id: string): boolean; purse(id: string): Kept | undefined; tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void;
  rank(id: string, c: CareerId): number; /** sent home from this work for now */ shut(id: string, c: CareerId): boolean; /** pressed anything in so many ms */ alive(id: string, ms: number): boolean;
  /** in the middle of a piece; or of an exam, too */ piece(id: string): boolean; busy(id: string): boolean; /** the work they do right now */ job(id: string): PlaceId | undefined; /** out of it, and nobody's fault */ stop(id: string, p: PlaceId): void; /** begins it, when they stand at the right place */ start(id: string, p: PlaceId): void;
  /** an evening of the town needs every hand */ open(p: PlaceId): boolean; cars(): { x: number; y: number; a: number; v: number }[]; /** the line or the people there changed */ count?(what: string): void;
}
interface Shift { id: string; u: Kept; p: PlaceId; since: number; /** last seen at it; last piece done */ seen: number; worked: number; /** takes no spot */ free: boolean; told?: true }
interface Wait { id: string; u: Kept; p: PlaceId; at: number; /** a spot is theirs until then */ until?: number; coming?: true }
const STEP = 500, LINE = 20;

export class Duty {
  readonly on = new Map<Kept, Shift>(); line: Wait[] = []; private turns = new WeakMap<Kept, { p: PlaceId; since: number; at: number }>();
  readonly folk = new Map<number, On>(); private last = new Map<PlaceId, number>(); readonly courier: Courier; private stepped = -Infinity; private news = false;
  constructor(private h: DutyHost) { this.courier = new Courier({ world: h.world, now: () => h.now(), cars: () => h.cars(), feet: () => h.here().filter((p) => p.car == null && p.table === null), told: () => { this.news = true; } }); }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private name(id: string) { return this.h.mine(id)?.name ?? 'Некој'; }

  /* ---------- what others ask ---------- */
  at(p: PlaceId) { return [...this.on.values()].filter((s) => s.p === p); }
  /** Those who take a spot. */
  spots(p: PlaceId) { return this.at(p).filter((s) => !s.free); }
  waiting(p: PlaceId) { return this.line.filter((q) => q.p === p); }
  /** Spots nobody has, and nobody was promised. */
  left(p: PlaceId) { return placeOf(p).most - this.spots(p).length - this.line.filter((q) => q.p === p && q.until !== undefined).length; }
  isNew(id: string, p: PlaceId) { const u = this.h.purse(id); return trainee(this.h.rank(id, p), levelOf(u?.xp ?? 0)); }
  residents(p: PlaceId) { return [...this.folk.values()].filter(([n, , to]) => FOLK[n].p === p && to === undefined).map(([n]) => FOLK[n].name); }

  /* ---------- in and out ---------- */
  /** They want to begin: null, or why not. `loose`: only this one piece, like whoever cooked it and brings it, too. */
  enter(id: string, c: CareerId, loose = false): string | null {
    const { h } = this, u = h.purse(id), t = h.now(); if (!isPlace(c) || !u) return null; const had = this.on.get(u);
    if (had && had.id !== id && h.mine(had.id) && h.job(had.id)) return 'Веќе работиш, во друг прозорец.'; if (loose) return null;
    if (had?.p === c) { had.id = id; had.seen = t; return null; }
    this.serve(c); const mine = this.line.find((q) => q.u === u && q.p === c && q.until !== undefined), free = this.isNew(id, c) || h.open(c); if (this.at(c).length >= HALL) return 'Тука е полно. Обиди се подоцна!';
    if (!free && !mine && this.left(c) <= 0) { const lazy = this.lazy(c); if (!lazy || this.waiting(c).some((q) => this.ready(q))) return this.full(id, c); this.relieve(lazy, 'Те немаше малку, па местото го зеде друг. Ништо не губиш.'); }
    if (had) this.off(had); this.line = this.line.filter((q) => q.u !== u || q.p !== c); if (mine) h.tell(id, { t: 'crew', spot: null } satisfies CrewTold);
    const was = this.turns.get(u); this.on.set(u, { id, u, p: c, since: was?.p === c && t - was.at < DUTY.pause ? was.since : t, seen: t, worked: t, free }); return null;
  }
  private full(id: string, p: PlaceId) {
    const { h } = this, on = this.spots(p).map((s) => this.name(s.id)); h.count?.('full'); h.tell(id, { t: 'crew', full: { p, on, line: this.waiting(p).length, other: this.other(id, p) } } satisfies CrewTold);
    return `Сега е полно: ${on.length ? `на смена ${on.length === 1 ? 'е' : 'се'} ${on.join(', ')}` : 'местото е ветено на друг'}. Влези во ред, или земи друга работа.`;
  }
  /** Other work that is open now: first what they learn, then what pays best. */
  other(id: string, not?: PlaceId): PlaceId[] {
    const u = this.h.purse(id), level = levelOf(u?.xp ?? 0), on = u?.work?.on ?? [], k = (p: PlaceId) => CAREERS.indexOf(p);
    return PLACE_IDS.filter((p) => p !== not && level >= (tradeOf(k(p))?.from ?? 1) && !this.h.shut(id, p) && (this.isNew(id, p) || this.left(p) > 0)).sort((a, b) => Number(on.includes(k(b))) - Number(on.includes(k(a))) || this.h.rank(id, b) - this.h.rank(id, a)).slice(0, 3);
  }
  private off(s: Shift) { this.on.delete(s.u); this.turns.set(s.u, { p: s.p, since: s.since, at: this.h.now() }); }
  private relieve(s: Shift, text: string) { this.on.delete(s.u); this.turns.delete(s.u); this.h.stop(s.id, s.p); this.note(s.id, text); }
  /** Nothing pressed for a while, or no work done for longer: whoever wants to work may have it. A line that is down for a moment is nobody's fault. */
  private lazy(p: PlaceId) { const t = this.h.now(); return this.spots(p).filter((s) => this.h.mine(s.id)).find((s) => !this.h.alive(s.id, DUTY.idle) || t - s.worked > DUTY.slack * (this.h.piece(s.id) ? 2 : 1)); }
  /** A piece of work is done. */
  worked(id: string, c: CareerId) { const u = this.h.purse(id), s = u && this.on.get(u); if (s?.p === c) s.worked = this.h.now(); }

  /* ---------- the line ---------- */
  private ready(q: Wait) { return q.until === undefined && !!this.h.mine(q.id) && this.h.alive(q.id, DUTY.idle); }
  join(id: string, p: PlaceId) {
    const { h } = this, u = h.purse(id); if (!u || !h.mine(id)) return; if (this.on.get(u)?.p === p) return this.note(id, 'Веќе си на смена тука'); if (this.isNew(id, p)) return this.note(id, 'За тебе секогаш има место. Дојди и почни!'); if (h.shut(id, p)) return this.note(id, 'Уште си на одмор од оваа работа.');
    if (levelOf(u.xp) < (tradeOf(CAREERS.indexOf(p))?.from ?? 1)) return; const had = this.line.find((q) => q.u === u); if (had?.p === p) return; if (this.waiting(p).length >= LINE) return this.note(id, 'Редот е предолг. Обиди се подоцна!');
    if (had) this.out(id); this.line.push({ id, u, p, at: h.now() }); this.serve(p); const n = this.waiting(p).findIndex((q) => q.u === u); if (this.line.find((q) => q.u === u)?.until === undefined) this.note(id, n ? `Во ред си. Пред тебе: ${n}. Ќе ти јавиме, а дотогаш работи што сакаш.` : 'Во ред си, пред тебе нема никој. Ќе ти јавиме, а дотогаш работи што сакаш.');
  }
  out(id: string) { const u = this.h.purse(id), q = this.line.find((x) => x.u === u); if (!q) return; this.line = this.line.filter((x) => x !== q); if (q.until !== undefined) this.h.tell(id, { t: 'crew', spot: null } satisfies CrewTold); }
  /** On my way: a little more time, once; and at once when they are there already. */
  come(id: string) {
    const { h } = this, u = h.purse(id), q = this.line.find((x) => x.u === u && x.until !== undefined); if (!q) return h.tell(id, { t: 'crew', spot: null } satisfies CrewTold); if (!q.coming) { q.coming = true; q.until = Math.max(q.until!, h.now() + DUTY.coming); }
    if (!h.busy(id)) h.start(id, q.p); if (this.line.includes(q)) this.spot(q);
  }
  private spot(q: Wait) { this.h.tell(q.id, { t: 'crew', spot: { p: q.p, ms: Math.max(0, q.until! - this.h.now()) } } satisfies CrewTold); }
  /** To the front, by the chief. */
  first(u: Kept) { const q = this.line.find((x) => x.u === u); if (!q || q.until !== undefined) return false; this.line = [q, ...this.line.filter((x) => x !== q)]; return true; }
  /** Free spots go to whoever waits, in their order; whoever is away for a moment keeps their place in it. */
  private serve(p: PlaceId) {
    const { h } = this, t = h.now();
    for (const q of this.waiting(p)) {
      if (!this.ready(q)) continue; if (this.left(p) <= 0) {
        const lazy = this.lazy(p), old = lazy ? undefined : this.spots(p).filter((s) => t - s.since >= DUTY.turn).sort((a, b) => a.since - b.since), done = old?.find((s) => h.mine(s.id) && !h.busy(s.id));
        if (lazy) this.relieve(lazy, 'Те немаше малку, па местото го зеде друг. Ништо не губиш.'); else if (done) this.relieve(done, `Одработи цела смена, свака чест! Сега е ред на ${this.name(q.id)}. Ништо не губиш.`);
        else { for (const s of old?.slice(0, 1) ?? []) if (!s.told) { s.told = true; this.note(s.id, `${this.name(q.id)} чека на ред. Заврши го ова, па подели го местото.`); } return; }
      }
      q.until = t + DUTY.take; this.note(q.id, `Има место: ${placeOf(p).name}! Дојди во следните две минути.`); this.spot(q);
    }
  }

  /* ---------- time ---------- */
  back(id: string) { this.h.tell(id, this.shown()); const u = this.h.purse(id), q = u && this.line.find((x) => x.u === u), s = u && this.on.get(u); if (q) { if (!this.h.mine(q.id) || q.id === id) q.id = id; if (q.until !== undefined) this.spot(q); } if (s && s.id !== id && !this.h.mine(s.id)) this.on.delete(s.u); }
  private shown(): ServerMsg { return { t: 'crew', folk: [...this.folk.values()], run: this.courier.run, now: this.h.now() } satisfies CrewTold; }
  step() {
    this.courier.step(); const { h } = this, t = h.now();
    if (t - this.stepped >= STEP) {
      this.stepped = t;
      for (const s of [...this.on.values()]) { if (h.job(s.id) === s.p || (!h.mine(s.id) && h.known(s.id))) s.seen = t; else if (!h.known(s.id) || t - s.seen > (s.p === 'town' ? DUTY.keep : 1500)) this.off(s); }
      for (const q of [...this.line]) {
        if (!h.known(q.id)) { this.line = this.line.filter((x) => x !== q); continue; }
        if (q.until !== undefined && t > q.until) { this.line = this.line.filter((x) => x !== q); h.tell(q.id, { t: 'crew', spot: null } satisfies CrewTold); this.note(q.id, `Местото го зеде следниот: ${placeOf(q.p).name}. Може пак во ред, кога сакаш.`); }
      }
      for (const p of PLACE_IDS) if (this.line.some((q) => q.p === p)) this.serve(p);
      this.residents_(t);
    }
    if (this.news) { this.news = false; h.all(this.shown()); }
  }
  /** Where nobody real works they come one after the other; whoever begins takes over at once. */
  private residents_(t: number) {
    const { h } = this, real = new Set<PlaceId>([...this.on.values()].map((s) => s.p)); for (const p of h.here()) { const j = h.job(p.id); if (j) real.add(j); } for (const p of real) this.last.set(p, t);
    const nth = new Map<PlaceId, number>(); FOLK.forEach((f, n) => {
      const i = nth.get(f.p) ?? 0; nth.set(f.p, i + 1); if (i >= placeOf(f.p).fill) return; const has = this.folk.get(n), last = this.last.get(f.p), want = !real.has(f.p) && (last === undefined || t - last >= DUTY.back + i * DUTY.apart), walks = n === COURIER && !!this.courier.run;
      if (!has) { if (want) { this.folk.set(n, [n, last === undefined ? t - 600_000 : t]); this.news = true; } return; }
      if (has[2] === undefined) { if (real.has(f.p) && !walks) { this.folk.set(n, [n, has[1], t]); this.news = true; } } else if (!folkAt(has, t)) { this.folk.delete(n); this.news = true; }
    });
  }
  /** Food by phone that nobody took: the resident brings it, when he is there. */
  brings(to: { x: number; y: number }, food: number, there: () => void) { const o = this.folk.get(COURIER); if (!o || o[2] !== undefined) return undefined; const ms = this.courier.takes(to, food, there); return ms === undefined ? undefined : { name: folkName(COURIER), ms }; }
}
