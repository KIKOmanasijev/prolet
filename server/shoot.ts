/** The photographer: what to photograph next, who said yes, and how good a picture was. Only a place, a direction and a moment come in here, never a picture. */
import { eventAt, GROUP, openAt, roleOpen, ROLES, sceneAt, crowdAt } from '../shared/calendar.js';
import { CAREERS, RANKS, type Grade } from '../shared/careers.js';
import type { Job } from '../shared/jobs.js';
import { LAGMOST } from '../shared/kitchen.js';
import { levelOf } from '../shared/levels.js';
import { isPress } from '../shared/look.js';
import { onSquare, SQUARE } from '../shared/newyear.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { AGAIN, AIM, ASKS, FACES, framed, FROM, hidden, KINDS, lower, MODELS, NEAR, offOf, ORDERS, PEOPLE, PLACES, READY, REST, SMILES, timed, WORTHS, YES, type Kind, type Shot } from '../shared/shoot.js';
import { OUTLINES, within } from '../shared/solid.js';
import { OX, OY } from '../shared/world.js';
import type { Careers } from './career.js';
import type { Kept } from './purse.js';

export interface Studio {
  now(): number; dice(): number; mine(id: string): Player | undefined; here(): Player[]; purse(id: string): Kept | undefined; tell(id: string, m: ServerMsg): void; note(id: string, text: string): void; careers: Careers;
  /** has something else to do */ busy(id: string): string | null; /** begins or ends to be at work */ changed(id: string): void; /** one of the roles of an evening was done */ helped(id: string, role: number, n: number): void;
}
interface Task { kind: Kind | 'group'; /** which place or person of the town */ i: number; who?: string; until?: number; /** they smile then */ smile?: number; at: number; /** where the box points */ x?: number; y?: number; seen?: number }
const IDLE = 600_000, PRESS = 700;
const world = ([x, y]: [number, number]) => ({ x: x + OX, y: y + OY });

export class Shoot {
  private doing = new Map<string, Task>(); private asked = new Map<string, { from: string; at: number }>(); private last = new Map<string, string>(); private pressed = new Map<string, number>();
  /** by purse, so that nobody gets more by coming back: who sat for whom and when, the shows and rows that were photographed */
  private sat = new WeakMap<Kept, WeakMap<Kept, number>>(); private took = new WeakMap<Kept, Set<string>>();
  constructor(private h: Studio) {}
  on(id: string) { return this.doing.has(id); }
  /** Only a real person or a smile that is counted down is a piece of work one is in the middle of. */
  working(id: string) { return !!this.doing.get(id)?.smile; }
  private once(id: string) { const u = this.h.purse(id); if (!u) return new Set<string>(); let s = this.took.get(u); if (!s) this.took.set(u, (s = new Set())); return s; }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; k?: unknown; id?: unknown; dx?: unknown; dy?: unknown; s?: unknown }) {
    if (m.do === 'take') return this.take(id, Number(m.dx), Number(m.dy), m.s);
    if (m.do === 'ask') return this.ask(id, m.id); if (m.do === 'yes' || m.do === 'no') return this.answer(id, m.do === 'yes');
    if (m.do === 'start' && (m.k === 'group' || KINDS.includes(m.k as Kind))) this.start(id, m.k as Kind | 'group');
  }
  /** Into the career; the one with the press shirt already knows the first part of it. */
  private enter(id: string): boolean {
    const { h } = this, p = h.mine(id), u = h.purse(id); if (!p || !u) return false; const press = isPress(p.look);
    if (!press && levelOf(u.xp) < FROM) { h.note(id, `Фотограф можеш да бидеш од ниво ${FROM}`); return false; }
    const no = h.careers.begin(id, 'photo'); if (no) { h.note(id, no); return false; }
    const w = h.careers.begun(u), k = CAREERS.indexOf('photo'); if (press && w.r[k] < 2) { w.r[k] = 2; w.s[k] = Math.max(w.s[k], RANKS[1] * 100); h.careers.tell(id); }
    return true;
  }
  /** What they may photograph for money: by rank, or because an exam asks for it. */
  private may(id: string, kind: Kind) { const r = this.h.careers.rank(id, 'photo'); return kind === 'place' || (kind === 'smile' && (r >= SMILES || this.h.careers.mode(id, 'photo') === 'smile')) || (kind === 'face' && r >= FACES) || (kind === 'order' && levelOf(this.h.purse(id)?.xp ?? 0) >= ORDERS); }
  private start(id: string, kind: Kind | 'group') {
    const { h } = this, p = h.mine(id), t = h.now(); if (!p || p.asleep) return; if (kind === 'face') return; // that begins with a question
    const busy = h.busy(id); if (busy) return h.note(id, busy); if (p.table !== null) return h.note(id, 'Прво стани');
    if (kind === 'group') {
      const e = eventAt(t), s = e && openAt(e, t).find((q) => q.role.c === 'photo' && q.role.id === 6); if (!e || !s) return h.note(id, 'Уште не е време за заедничка слика');
      if (this.once(id).has(`g${e.at}`)) return h.note(id, 'Твојата заедничка слика е веќе направена. Убава е!'); return this.set(id, { kind, i: 0, at: t });
    }
    if (!this.enter(id)) return; if (!this.may(id, kind)) return h.note(id, kind === 'smile' ? 'Насмевките доаѓаат со второто звање' : `Нарачките се отвораат на ниво ${ORDERS}`);
    this.set(id, this.next(id, kind));
  }
  /** One of the closest, and not the same again. */
  private next(id: string, kind: Kind): Task {
    const p = this.h.mine(id)!, all = kind === 'place' ? PLACES.map((q) => world(q.stand)) : MODELS, last = this.last.get(id), near = all.map((q, i) => ({ i, d: Math.hypot(q.x - p.x, q.y - p.y) })).filter((q) => `${kind === 'place' ? 'p' : 'm'}${q.i}` !== last).sort((a, b) => a.d - b.d).slice(0, 3);
    return { kind, i: near[Math.floor(this.h.dice() * near.length) % near.length].i, at: this.h.now() };
  }
  private set(id: string, k: Task) { this.doing.set(id, k); this.tell(id); this.h.changed(id); }
  /** Over. Quietly when other work took its place. */
  drop(id: string, quiet = false) { const k = this.doing.get(id); if (!k) return; this.doing.delete(id); this.h.tell(id, { t: 'shoot', shot: null }); if (!quiet) this.h.tell(id, { t: 'job', job: null }); if (k.who && !quiet) this.h.note(k.who, 'Од портретот нема ништо овој пат'); if (!quiet) this.h.changed(id); }

  /* ---------- a real person ---------- */
  private rested(a: string, b: string) { const u = this.h.purse(a), v = this.h.purse(b); return !!u && !!v && u !== v && this.h.now() - (this.sat.get(u)?.get(v) ?? -Infinity) >= REST; }
  private sits(a: string, b: string) { const u = this.h.purse(a), v = this.h.purse(b); if (!u || !v) return; let s = this.sat.get(u); if (!s) this.sat.set(u, (s = new WeakMap())); s.set(v, this.h.now()); }
  private ask(id: string, to: unknown) {
    const { h } = this, p = h.mine(id), q = typeof to === 'string' && to !== id ? h.mine(to) : undefined, t = h.now(); if (!p || !q || q.asleep) return;
    const busy = h.busy(id); if (busy) return h.note(id, busy); if (p.table !== null) return h.note(id, 'Прво стани'); if (!this.enter(id)) return;
    if (!this.may(id, 'face')) return h.note(id, 'Портретите доаѓаат со третото звање'); if (q.car != null || Math.hypot(p.x - q.x, p.y - q.y) > NEAR) return h.note(id, `Приближи се до ${q.name}`);
    if (!this.rested(id, q.id)) return h.note(id, `${q.name} неодамна имаше прашање или портрет. Пробај подоцна.`); const was = this.asked.get(q.id); if (was && t - was.at < ASKS) return h.note(id, 'Некој веќе прашува. Почекај малку.');
    this.asked.set(q.id, { from: id, at: t }); h.tell(q.id, { t: 'shoot', ask: { id, name: p.name } }); h.note(id, `Прашано. Почекај да одговори ${q.name}.`);
  }
  private answer(id: string, yes: boolean) {
    const { h } = this, a = this.asked.get(id), t = h.now(), q = h.mine(id);
    if (!a) { if (!yes) for (const [who, k] of [...this.doing]) if (k.who === id) { this.sits(who, id); this.drop(who, false); h.note(who, `${q?.name ?? 'Моделот'} се премисли`); } return; } // also in the middle of it
    this.asked.delete(id); if (t - a.at > ASKS) return h.note(id, 'Предоцна. Прашањето истече.'); if (!h.mine(a.from) || !q) return;
    if (!yes) { this.sits(a.from, id); return h.note(a.from, `${q.name} не сака портрет сега`); } if (h.busy(a.from)) return h.note(id, 'Фотографот во меѓувреме најде друга работа');
    this.set(a.from, { kind: 'face', i: 0, who: id, until: t + YES, at: t }); h.note(id, 'Застани убаво! Сликата останува само кај фотографот.');
  }

  /* ---------- a picture ---------- */
  private subject(k: Task): Shot | null {
    if (k.kind === 'group') return { kind: 'group', name: 'Сите пред фонтаната', ...world(GROUP), near: 4, far: 14 };
    if (k.kind === 'place') { const q = PLACES[k.i]; return { kind: 'place', name: q.name, ...world(q.at), near: q.near, far: q.far }; }
    if (k.kind === 'face') { const q = k.who ? this.h.mine(k.who) : undefined; return q ? { kind: 'face', name: q.name, x: q.x, y: q.y, ...PEOPLE, who: q.id } : null; }
    const q = MODELS[k.i], w = PLACES[q.wish]; return { kind: k.kind, name: q.name, x: q.x, y: q.y, ...PEOPLE, ...(k.kind === 'order' && { behind: { name: w.name, ...world(w.at) } }) };
  }
  /** Everybody who could stand in front of the camera. */
  private others(id: string, not?: string) { return [...this.h.here().filter((q) => q.id !== id && q.id !== not && q.car == null && !q.asleep), ...crowdAt(this.h.now()), ...MODELS].filter((q) => q.id !== not); }
  private walled(p: Player, to: { x: number; y: number }, size: number) { const d = Math.hypot(to.x - p.x, to.y - p.y); for (let s = 0.5; s < d - size; s += 0.75) { const x = p.x + ((to.x - p.x) * s) / d - OX, y = p.y + ((to.y - p.y) * s) / d - OY; if (OUTLINES.some((o) => within(x, y, o))) return true; } return false; }
  private take(id: string, dx: number, dy: number, s: unknown) {
    const { h } = this, p = h.mine(id), t = h.now(); if (!p || !(Math.hypot(dx, dy) > 0) || !Number.isFinite(dx) || !Number.isFinite(dy) || p.car != null || p.asleep || t - (this.pressed.get(id) ?? -Infinity) < PRESS) return; this.pressed.set(id, t);
    const k = this.doing.get(id); if (k && this.judge(id, p, k, dx, dy, s)) return; if (this.scene(id, p, dx, dy) || !k) return;
    const q = this.subject(k); if (q) h.note(id, this.why(p, q, dx, dy, k, s));
  }
  /** What was wrong, so that the next one is better. */
  private why(p: Player, q: Shot, dx: number, dy: number, k: Task, s: unknown) {
    const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > q.far) return 'Предалеку си. Приближи се малку.'; if (d < q.near) return 'Преблиску си. Тргни се чекор-два назад.'; if (framed(offOf(p, dx, dy, q)) === null) return `Не е на сликата: ${q.name}`;
    if (q.behind && offOf(p, dx, dy, q.behind) > AIM.wide) return `Нарачката бара позади да се гледа: ${q.behind.name}`; if (k.smile !== undefined && timed(this.late(k, s)) === null) return 'Уште не е тоа тоа. Чекај ја насмевката!'; return 'Нешто е пред објективот. Помести се малку.';
  }
  /** ms after the smile: what the browser saw, if that can be. A picture arrives late by the way there and back, never early. */
  private late(k: Task, s: unknown) { const own = this.h.now() - k.smile!; return typeof s === 'number' && Number.isFinite(s) && s <= own + 50 && own - s <= LAGMOST ? s : own; }
  /** True when that was the picture. Whoever only missed the frame may press again. */
  private judge(id: string, p: Player, k: Task, dx: number, dy: number, s: unknown): boolean {
    const q = this.subject(k), { h } = this; if (!q) return false; const d = Math.hypot(q.x - p.x, q.y - p.y), g = framed(offOf(p, dx, dy, q)); if (g === null || d < q.near || d > q.far) return false;
    if (q.behind && offOf(p, dx, dy, q.behind) > AIM.wide) return false; if (this.walled(p, q, k.kind === 'place' ? PLACES[k.i].size : 0.5)) return false;
    let second: Grade = 0; if (k.kind !== 'place' && k.kind !== 'face') { if (k.smile === undefined) return false; const w = timed(this.late(k, s)); if (w === null) return false; second = w; }
    const front = hidden(p, q, this.others(id, q.who ?? (k.kind === 'group' || k.kind === 'place' ? undefined : MODELS[k.i].id)), k.kind === 'place' ? PLACES[k.i].size : 1), base = Math.max(g, second) as Grade, grade = front ? lower(base) : base;
    const what = grade === 0 ? 'Право во центар' : front ? 'некој е пред објективот' : second > g ? 'не беше вистинскиот миг' : g ? 'не е баш во средина' : 'убаво', why = `${q.name}: ${what.replace(/^./, (c) => c.toLowerCase())}`;
    if (k.kind === 'group') { this.once(id).add(`g${eventAt(h.now())?.at}`); this.doing.delete(id); h.helped(id, 6, 1); h.careers.done(id, 'photo', ROLES[6].min, grade, why, { mode: 'moment' }); this.end(id); return true; }
    if (k.who) { this.sits(id, k.who); h.note(k.who, `${p.name} направи портрет од тебе. ${grade ? 'Добро излезе!' : 'Одлично излезе!'}`); }
    this.last.set(id, `${k.kind === 'place' ? 'p' : 'm'}${k.i}`); this.doing.delete(id);
    const on = h.careers.done(id, 'photo', WORTHS[k.kind], grade, why, { neutral: grade > 1 && h.careers.fair.excused(id), ...(k.kind === 'smile' && { mode: 'smile' as const }) });
    if (on && k.kind !== 'face' && this.may(id, k.kind)) { this.set(id, this.next(id, k.kind)); return true; } this.end(id); return true;
  }
  private end(id: string) { this.h.tell(id, { t: 'shoot', shot: null, done: true }); this.h.tell(id, { t: 'job', job: null }); this.h.changed(id); }
  /** A show or an evening on the square: one picture each, for everybody who has a camera then. */
  private scene(id: string, p: Player, dx: number, dy: number): boolean {
    const { h } = this, t = h.now(), s = sceneAt(t), at = world(SQUARE), mark = PLACES[0], q = world(mark.at); if (!s || !onSquare(p.x, p.y, 45)) return false; const once = this.once(id), key = `s${s.key}`; if (once.has(key)) return false;
    const d = Math.hypot(q.x - p.x, q.y - p.y), g = framed(offOf(p, dx, dy, q)); if (g === null || g > 1 || d < mark.near || d > 45 || Math.hypot(at.x - p.x, at.y - p.y) > 45) { if (this.doing.has(id)) return false; h.note(id, 'Насочи кон фонтаната, па сликај пак!'); return true; }
    once.add(key); if (levelOf(h.purse(id)?.xp ?? 0) >= FROM) h.careers.begin(id, 'photo'); // The people on the square belong into it; only somebody right before the lens does not
    const front = hidden(p, q, h.here().filter((o) => o.id !== id && o.car == null && !o.asleep && Math.hypot(o.x - p.x, o.y - p.y) < 4), 2), grade = front ? lower(g) : g; h.helped(id, s.role.id, 1);
    h.careers.done(id, 'photo', s.role.min, grade, front ? 'Некој помина пред објективот' : g ? 'Добар миг, малку настрана' : 'Вистинскиот миг!', { mode: 'moment' }); return true;
  }

  /* ---------- telling, and time ---------- */
  job(id: string): Job | null {
    const k = this.doing.get(id), q = k && this.subject(k); if (!k || !q) return null; const spot = k.kind === 'place' ? world(PLACES[k.i].stand) : k.kind === 'group' ? world([GROUP[0], GROUP[1] + 7.8]) : q, t = this.h.now();
    return { k: 'photo', text: k.kind === 'order' ? `Портрет: ${q.name}, со ${q.behind!.name}` : k.kind === 'face' ? `Портрет: ${q.name}` : k.kind === 'smile' ? `Улови насмевка: ${q.name}` : k.kind === 'group' ? 'Сликај ги сите пред фонтаната' : `Сликај: ${q.name}`, x: spot.x, y: spot.y, r: 1.2, ...(k.until && { left: Math.max(0, k.until - t), of: YES }) };
  }
  tell(id: string) { const k = this.doing.get(id), q = k && this.subject(k); if (!k || !q) return; const t = this.h.now(); this.h.tell(id, { t: 'job', job: this.job(id) }); this.h.tell(id, { t: 'shoot', shot: { ...q, ...(k.smile !== undefined && { smile: k.smile - t }) } }); }
  gone(id: string) { this.doing.delete(id); this.asked.delete(id); this.pressed.delete(id); this.last.delete(id); for (const [who, k] of [...this.doing]) if (k.who === id) this.drop(who); }
  step() {
    const { h } = this, t = h.now(); for (const [id, a] of this.asked) if (t - a.at > ASKS) { this.asked.delete(id); h.note(a.from, 'Нема одговор. Пробај со некој друг.'); }
    for (const [id, k] of [...this.doing]) {
      const p = h.mine(id); if (!p) { k.at = Math.min(k.at, t); if (t - k.at > IDLE) this.doing.delete(id); continue; } const q = this.subject(k);
      if (!q || (k.until && t > k.until)) { this.drop(id); h.note(id, 'Од портретот нема ништо овој пат'); continue; }
      if (k.kind === 'group' && !(eventAt(t) && roleOpen(eventAt(t)!, 6, t))) { this.drop(id); h.note(id, 'Луѓето веќе се разотидоа'); continue; }
      const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 40) k.at = t; else if (t - k.at > IDLE) { this.drop(id); continue; }
      if (k.kind === 'face' && t - (k.seen ?? 0) > 1000) { k.seen = t; if (Math.hypot(q.x - (k.x ?? 0), q.y - (k.y ?? 0)) > 0.4) { k.x = q.x; k.y = q.y; this.tell(id); } }
      if (k.kind === 'place' || k.kind === 'face') continue;
      // They get ready once the camera is there, and again when the moment has passed
      if (k.smile === undefined ? d <= q.far + 1 : t > k.smile + AGAIN) { if (d > q.far + 1) { k.smile = undefined; this.tell(id); continue; } k.smile = t + READY[0] + this.h.dice() * (READY[1] - READY[0]); h.careers.fair.begin(id); this.tell(id); }
    }
  }
}
