/** The evenings of the town: who helps with what, how far everybody together is, and that nobody misses midnight for it. Photographs are in shoot.ts, which this looks after, too. */
import { ARRIVE, calmAt, crowdAt, endsAt, eventAt, liftAt, openAt, parOf, roleOpen, ROLES, roundGrade, STAY, togetherBonus, TOGETHER, wayOf, type On, type Role } from '../shared/calendar.js';
import type { CareerId, Grade } from '../shared/careers.js';
import type { Job, Litter } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
import type { Careers } from './career.js';
import type { Kept } from './purse.js';
import { Shoot } from './shoot.js';

export interface Square {
  now(): number; dice(): number; mine(id: string): Player | undefined; here(): Player[]; purse(id: string): Kept | undefined; tell(id: string, m: ServerMsg): void; all(m: ServerMsg): void; near(p: Player, m: ServerMsg): void; careers: Careers; touch(): void;
  /** at other work, or with something in the hands */ busy(id: string): boolean; /** may not go anywhere */ held(id: string): boolean; /** out of everything they do, and to this spot */ put(id: string, x: number, y: number): void; changed(id: string): void; /** a warm drink for whoever stands close by */ warm(id: string): void;
}
/** One round. `at`: when it began; `far`: metres in all. */
interface Task { r: number; got: boolean; left: number[]; n: number; at: number; far: number; seen: number; soon: number }
interface State { at: number; done: Record<number, number>; by: Record<number, string[]>; told: Record<number, 1> }
const REACH = 2, IDLE = 300_000, GONE = 60_000, num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const fresh = (at = 0): State => ({ at, done: {}, by: {}, told: {} });

export class Events {
  dirty = false; readonly shoot: Shoot; private doing = new Map<string, Task>(); private state = fresh(); private lately = new Map<number, Map<string, number>>(); private warmed = new Map<string, number>(); private toldAt = 0; private news = false; private k = -1; private stepped = 0;
  constructor(private h: Square) {
    h.careers.fair.calm = () => calmAt(h.now());
    this.shoot = new Shoot({ ...h, note: (id, text) => this.note(id, text), busy: (id) => this.taken(id), helped: (id, r, n) => this.helped(id, r, n) });
  }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private get on(): On | null { return eventAt(this.h.now()); }
  /* ---------- after a restart ---------- */
  save() { this.dirty = false; return { ...this.state, tasks: [...this.doing] }; }
  load(v: unknown) {
    const s = v as (State & { tasks?: unknown }) | undefined, e = this.on; if (!s || typeof s !== 'object' || !e || s.at !== e.at) return; const q = fresh(e.at);
    for (const r of ROLES) { const n = s.done?.[r.id], by = s.by?.[r.id]; if (num(n) && n > 0) q.done[r.id] = Math.round(n); if (Array.isArray(by)) q.by[r.id] = by.filter((x) => typeof x === 'string').slice(0, 20); if (s.told?.[r.id]) q.told[r.id] = 1; } this.state = q;
    if (Array.isArray(s.tasks)) for (const x of s.tasks) { const [id, t] = Array.isArray(x) ? x : [], role = ROLES[t?.r], most = role ? this.spots(role).length : 0; if (typeof id === 'string' && role?.how === 'round' && Array.isArray(t.left) && t.left.length && t.left.every((i: unknown) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < most) && [t.n, t.at, t.far].every(num)) this.doing.set(id, { r: role.id, got: t.got === true, left: t.left, n: t.n, at: t.at, far: t.far, seen: this.h.now(), soon: 0 }); }
  }

  /* ---------- what the rest of the town asks ---------- */
  /** At one of these: then no other work begins, and what begins elsewhere ends it. */
  busy(id: string) { return this.doing.has(id) || this.shoot.on(id); }
  working(id: string) { return !!this.doing.get(id)?.got || this.shoot.working(id); }
  seen(id: string): Player['job'] { const k = this.doing.get(id), r = k && ROLES[k.r]; return r ? { k: 'event', ...(k.got && r.drink !== undefined && { drink: r.drink }) } : this.shoot.on(id) ? { k: 'photo' } : undefined; }
  /** They began something else. */
  drop(id: string) { if (this.doing.delete(id)) this.dirty = true; this.shoot.drop(id, true); }
  left(id: string) { this.doing.delete(id); this.shoot.gone(id); }
  /** „Доста за денес“: what is done is paid. */
  quit(id: string) { if (this.shoot.on(id)) this.shoot.drop(id); const k = this.doing.get(id); if (k) this.settle(id, k, 'Сработеното се плаќа'); }
  /** What is on, for a page that knows nothing yet. */
  back(id: string) { const u = this.h.purse(id), k = this.doing.get(id); this.h.tell(id, { ...this.told(), ...(u?.now?.e && { mine: this.h.careers.day(u).e ?? 0 }) }); if (k) this.tell(id); else this.shoot.tell(id); }
  /** A piece of usual work is done: during some evenings it counts for everybody, and brings more. */
  piece(id: string, c: CareerId, grade: Grade): number {
    const e = this.on, s = e && openAt(e, this.h.now()).find((q) => q.role.how === 'work' && q.role.c === c); if (!s) return 0; if (grade < 2) this.helped(id, s.role.id, 1); return s.role.bonus ?? 0;
  }

  /** Tonight everybody may do this work, however many there are. */
  needs(c: CareerId) { const e = this.on; return !!e && openAt(e, this.h.now()).some((s) => s.role.how === 'work' && s.role.c === c); }

  /* ---------- helping ---------- */
  message(id: string, m: { do?: unknown; r?: unknown }) { if (m.do === 'lift') return this.lift(id); if (m.do === 'take' && Number.isInteger(m.r)) this.take(id, m.r as number); }
  private taken(id: string): string | null { const p = this.h.mine(id); return !p ? '' : this.h.busy(id) || p.oro || p.train || p.team || p.tabla ? 'Прво заврши го тоа што го правиш' : this.busy(id) ? 'Прво заврши ја работата, или откажи ја' : null; }
  private take(id: string, r: number) {
    const { h } = this, p = h.mine(id), e = this.on, t = h.now(), role = ROLES[r], u = h.purse(id); if (!p || !u || p.asleep || !role) return; if (!e || !roleOpen(e, r, t)) return this.note(id, 'Тоа веќе заврши. Види што има сега.');
    if (r === 6) return this.shoot.message(id, { do: 'start', k: 'group' }); if (role.how !== 'round') return;
    if (levelOf(u.xp) < role.need) return this.note(id, `Ова се отвора на ниво ${role.need}`); const busy = this.taken(id); if (busy !== null) return busy ? this.note(id, busy) : undefined;
    if (p.table !== null || p.car != null) return this.note(id, p.car != null ? 'Прво излези од колата' : 'Прво стани'); if (p.leash) return this.note(id, 'Прво пушти го Серџо');
    const no = h.careers.begin(id, role.c, true); if (no) return this.note(id, no); this.round(id, role);
  }
  private spots(role: Role): [number, number][] { return role.at ?? crowdAt(this.h.now()).slice(0, STAY).map((q) => [q.x - OX, q.y - OY]); }
  private round(id: string, role: Role) {
    const { h } = this, p = h.mine(id)!, all = this.spots(role), pool = all.map((_, i) => i), left: number[] = [], n = Math.min(role.n!, all.length); while (left.length < n) left.push(pool.splice(Math.floor(h.dice() * pool.length) % pool.length, 1)[0]);
    const from: [number, number] = role.take?.at ?? [p.x - OX, p.y - OY], t = h.now(); h.careers.fair.begin(id);
    this.doing.set(id, { r: role.id, got: !role.take, left, n, at: t, far: wayOf(from, left.map((i) => all[i])), seen: t, soon: t + 400 }); this.dirty = true; this.here(role.id, id); this.tell(id); h.changed(id);
  }
  /** E, or the button. True when it was for this. */
  work(p: Player): boolean {
    const k = this.doing.get(p.id), { h } = this, t = h.now(); if (!k) return this.shoot.on(p.id); const role = ROLES[k.r]; if (p.table !== null || p.car != null || t < k.soon) return true; k.seen = t;
    if (!k.got) { const [x, y] = role.take!.at; if (Math.hypot(x + OX - p.x, y + OY - p.y) > REACH + 0.5) return true; k.got = true; k.at = t; k.soon = t + 300; this.dirty = true; this.tell(p.id); h.changed(p.id); return true; }
    const all = this.spots(role), far = (i: number) => Math.hypot(all[i][0] + OX - p.x, all[i][1] + OY - p.y), i = [...k.left].sort((a, b) => far(a) - far(b))[0]; if (i === undefined || !(far(i) <= REACH + 0.5)) return true;
    k.left = k.left.filter((q) => q !== i); k.soon = t + 300; this.dirty = true; this.helped(p.id, role.id, 1); h.near(p, { t: 'event', did: [p.id, role.id, i, all[i][0] + OX, all[i][1] + OY] });
    if (role.drink !== undefined) for (const q of h.here()) if (q.id !== p.id && !q.asleep && q.car == null && Math.hypot(q.x - p.x, q.y - p.y) < 4 && t - (this.warmed.get(q.id) ?? -Infinity) > 600_000) { this.warmed.set(q.id, t); h.warm(q.id); this.note(q.id, `${p.name} ти подаде топол чај. На здравје!`); }
    if (k.left.length) { this.tell(p.id); return true; }
    const ms = t - k.at, grade = roundGrade(ms, parOf(k.far, k.n)), others = this.others(role.id, p.id), { careers } = h; this.doing.delete(p.id);
    const on = careers.done(p.id, role.c, role.min, grade, `${role.name}${others ? `, заедно со уште ${others}` : ''}`, { bonus: togetherBonus(others), neutral: grade > 1 && careers.fair.excused(p.id) }), e = this.on;
    if (on && e && roleOpen(e, role.id, t)) this.round(p.id, role); else { h.tell(p.id, { t: 'job', job: null }); h.changed(p.id); } return true;
  }
  /** The end of it in the middle of a round: nobody has worked for nothing. */
  private settle(id: string, k: Task, why: string) {
    const { h } = this, role = ROLES[k.r], made = k.n - k.left.length; this.doing.delete(id); this.dirty = true; h.tell(id, { t: 'job', job: null }); h.changed(id); if (made > 0) h.careers.done(id, role.c, (role.min * made) / k.n, 1, why);
  }
  private helped(id: string, r: number, n: number) {
    const { h } = this, e = this.on, u = h.purse(id), p = h.mine(id); if (!u || !p) return; const day = h.careers.day(u), bit = 1 << r; this.here(r, id);
    if (!((day.e ?? 0) & bit)) { day.e = (day.e ?? 0) | bit; h.touch(); h.tell(id, { ...this.told(), mine: day.e }); }
    if (!e) return; const s = this.at(e), role = ROLES[r]; s.done[r] = (s.done[r] ?? 0) + n; const by = (s.by[r] ??= []); if (!by.includes(p.name) && by.length < 20) by.push(p.name); this.dirty = this.news = true;
    const open = roleOpen(e, r, h.now()); if (!role.goal || !open || s.told[r] || this.shown(e, role) < role.goal) return; s.told[r] = 1; const names = by.slice(0, 5).join(', '); h.all({ t: 'note', text: `${role.name}: готово, ${role.goal} ${role.unit}! Помогнаа: ${names}${by.length > 5 ? ' и други' : ''}` });
  }
  private shown(e: On, role: Role) { const s = e.h.slots.find((q) => q.role === role && this.h.now() < endsAt(e, q))!, t = this.h.now(), from = e.at + s.from * 60_000; return Math.min(role.goal, (this.at(e).done[role.id] ?? 0) + Math.floor((role.goal * (t - from)) / (endsAt(e, s) - from))); }
  private at(e: On) { if (this.state.at !== e.at) { this.state = fresh(e.at); this.lately.clear(); this.warmed.clear(); this.dirty = true; } return this.state; }
  private here(r: number, id: string) { let l = this.lately.get(r); if (!l) this.lately.set(r, (l = new Map())); l.set(id, this.h.now()); this.news = true; }
  private others(r: number, id = '') { const t = this.h.now(); return [...(this.lately.get(r) ?? [])].filter(([who, at]) => who !== id && t - at < TOGETHER.lately && this.h.mine(who)).length; }

  /* ---------- midnight ---------- */
  private lift(id: string) {
    const { h } = this, t = h.now(), p = h.mine(id); if (!p || p.asleep || !liftAt(t)) return; if (h.held(id)) return this.note(id, 'Не може да излезеш одовде'); const all = h.here(), free = ARRIVE.map((q) => ({ x: q[0] + OX, y: q[1] + OY })), n = (q: { x: number; y: number }) => all.filter((o) => Math.hypot(o.x - q.x, o.y - q.y) < 1.2).length, to = free.sort((a, b) => n(a) - n(b))[0];
    const k = this.doing.get(id); if (k) this.settle(id, k, 'Сработеното се плаќа'); this.shoot.drop(id); h.put(id, to.x, to.y); h.tell(id, { t: 'event', put: [to.x, to.y] });
  }

  /* ---------- telling, and time ---------- */
  private told(): Extract<ServerMsg, { t: 'event'; k: number }> { const e = this.on, s = e && this.at(e), t = this.h.now(); return { t: 'event', k: e?.k ?? -1, at: t, roles: e ? openAt(e, t).map(({ role: { id } }) => [id, s!.done[id] ?? 0, this.others(id)]) : [] }; }
  job(id: string): Job | null {
    const k = this.doing.get(id), p = this.h.mine(id); if (!k || !p) return null; const role = ROLES[k.r], base = { k: 'event' as const, r: REACH };
    if (!k.got) { const [x, y] = role.take!.at; return { ...base, text: role.take!.text, act: role.take!.act, x: x + OX, y: y + OY }; }
    const all = this.spots(role), folk = role.at ? undefined : crowdAt(this.h.now()), far = (i: number) => Math.hypot(all[i][0] + OX - p.x, all[i][1] + OY - p.y), i = [...k.left].sort((a, b) => far(a) - far(b))[0], name = folk?.[i]?.name, litter = role.litter && k.left.map((q): Litter => ({ x: all[q][0] + OX, y: all[q][1] + OY, what: q % 4 }));
    return { ...base, text: name ? `${role.text} ${name}` : role.text!, act: name ? `${role.act} ${name}` : role.act, x: all[i][0] + OX, y: all[i][1] + OY, n: [k.n - k.left.length, k.n], ...(litter && { litter }) };
  }
  private tell(id: string) { this.h.tell(id, { t: 'job', job: this.job(id) }); }
  step() {
    this.shoot.step(); const { h } = this, t = h.now(); if (t - this.stepped < 500) return; this.stepped = t; const e = this.on, k = e?.k ?? -1;
    for (const [id, q] of [...this.doing]) {
      const p = h.mine(id); if (!p) { if (t - q.seen > IDLE + GONE) { this.doing.delete(id); this.dirty = true; } continue; }
      if (!e || !roleOpen(e, q.r, t) || calmAt(t) && t < (e.midnight ?? 0)) { this.settle(id, q, 'Времето истече, сработеното се плаќа'); continue; }
      if (t - q.seen > IDLE) { this.settle(id, q, 'Сработеното се плаќа'); this.note(id, 'Помошта заврши. Земи пак кога ќе сакаш!'); }
    }
    if (k !== this.k || (this.news && t - this.toldAt > 1500) || t - this.toldAt > 60_000) { this.k = k; this.news = false; this.toldAt = t; h.all(this.told()); }
  }
}
