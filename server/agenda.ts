/**
 * What people plan in Пролет for a time: who organises it, who comes, and the deposit, which lies here and is saved in one write with the purses (see Extra in purse.ts). The evening itself is on the
 * stage (stage.ts); this opens and closes it there. All times are those of the server. Who has the place is asked in shared/evening.ts, together with weddings and the big Friday.
 */
import { existsSync } from 'node:fs';
import { comesBack, isHosted, longOf, MOTTOS, mayPlan, RULES, titleOf, type AgendaTold, type Hosted, type PlanTold, type State, type WedTold } from '../shared/agenda.js';
import { dayOf } from '../shared/clock.js';
import { hour, nextFree, refusal, whenOf, type Booked, type Evening } from '../shared/evening.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import { inBar } from '../shared/quiz.js';
import { copy } from './career.js';
import type { Extra, Kept, Purses } from './purse.js';

export interface AgendaHost {
  now(): number; purses(): Purses; here(): Player[]; mine(id: string): Player | undefined; purse(id: string): Kept | undefined; tell(id: string, m: ServerMsg): void; pay(id: string, den: number, xp: number, what: string): void;
  /** where the connection comes from, only to see that one person does not fill the calendar */ net(id: string): string | undefined;
  /** what has the place now */ evening(): Evening | null; /** and the weddings with a time */ weddings(): WedTold[]; /** on the stage: which planned one is on, open this one, close it */ on(): number | undefined; open(k: Hosted, id: number, until: number): boolean; close(id: number): void;
}
interface Guest { key: string; name: string }
/** `den`: the deposit that lies here, and whose it is. `was`: the organiser came. */
interface Plan { id: number; k: Hosted; at: number; key: string; name: string; m?: number; den: number; paid: string; going: Guest[]; st?: State; was?: true; soon?: true; now?: true }

const MIN = 60_000, isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), num = (v: unknown, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v))) : a), str = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 200;
/** Planned ones from one address. */
const NET = 3;

export class Agenda implements Extra {
  readonly name = 'town:agenda'; dirty = false; /** false: the file could not be read, and nobody plans today */ on = false; plans: Plan[] = []; private next = 1; private nets = new Map<number, string>(); private looked = 0; private boot = 0; private odd: unknown[] = []; private sent = ''; /** the others hear in the next second who comes: many may press at once */ private fresh = false;
  constructor(private h: AgendaHost) {}

  /* ---------- the file ---------- */
  start(file?: string) {
    const all = this.h.purses(), raw = all.aside[this.name]; this.boot = this.h.now(); if (all.broken) return console.warn('agenda: the purses could not be read, so nothing is planned today');
    if (file && raw === undefined && existsSync(file)) try { copy(file, `${file}.before-agenda`); } catch (e) { return console.warn('agenda: no copy, so nothing is planned today:', (e as Error).message); }
    if (isObj(raw)) this.load(raw); else if (raw !== undefined) { console.warn('agenda: not readable, kept beside'); all.aside[`${this.name}.broken-${this.h.now()}`] = raw; }
    delete all.aside[this.name]; this.on = true; all.extras.push(this);
  }
  private load(raw: Record<string, unknown>) {
    this.next = num(raw.next, 1, 1e9); const guest = (g: unknown): Guest[] => (isObj(g) && str(g.key) ? [{ key: g.key, name: cleanText(g.name, MAX_NAME) || 'Гостин' }] : []);
    for (const p of Array.isArray(raw.plans) ? raw.plans : []) {
      if (!isObj(p) || !isHosted(p.k) || !str(p.key) || typeof p.at !== 'number') { this.odd.push(p); continue; } const id = num(p.id, 1, 1e9); this.next = Math.max(this.next, id + 1);
      this.plans.push({ id, k: p.k, at: num(p.at, 0, 1e15), key: p.key, name: cleanText(p.name, MAX_NAME) || 'Гостин', den: num(p.den, 0, RULES.den), paid: str(p.paid) ? p.paid : p.key, going: (Array.isArray(p.going) ? p.going : []).flatMap(guest).slice(0, RULES.going), ...(MOTTOS[p.m as number] && { m: p.m as number }), ...(['on', 'over', 'fell', 'off'].includes(p.st as string) && { st: p.st as State }), ...(p.was === true && { was: true as const }), ...(p.soon === true && { soon: true as const }), ...(p.now === true && { now: true as const }) });
    }
  }
  save() { return { v: 1, next: this.next, plans: [...this.plans, ...this.odd] }; }
  owns(key: string) { return this.plans.some((p) => (p.key === key || p.paid === key) && (!p.st || p.st === 'on')); }
  moved(from: string, to: string) { for (const p of this.plans) { if (p.key === from) p.key = to; if (p.paid === from) p.paid = to; if (p.going.some((g) => g.key === to)) p.going = p.going.filter((g) => g.key !== from); else for (const g of p.going) if (g.key === from) g.key = to; } this.dirty = true; }
  /** An account is deleted: its events and its name go. */
  erased(key: string) { for (const p of this.plans) if (p.key === key && p.st === 'on') this.h.close(p.id); this.plans = this.plans.filter((p) => { if (p.key !== key) return true; if (p.paid !== key) this.back(p); return false; }); for (const p of this.plans) { p.going = p.going.filter((g) => g.key !== key); if (p.paid === key) p.den = 0; } this.dirty = true; this.pour(); }

  /* ---------- small things ---------- */
  private key(id: string) { const u = this.h.purse(id); return u && this.h.purses().keyOf(u); }
  private idsOf(keys: Set<string>) { return this.h.here().filter((p) => { const k = this.key(p.id); return k !== undefined && keys.has(k); }).map((p) => p.id); }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private until(p: Plan) { return p.at + longOf(p.k); }
  private get live() { return this.plans.filter((p) => !p.st || p.st === 'on'); }
  /** What is planned, for whoever else wants the place. */
  booked(but?: Plan): Booked[] { return this.live.filter((p) => p !== but && this.h.on() !== p.id).map((p) => ({ kind: p.k, from: p.at, until: this.until(p) })); }
  private others(but?: Plan): Booked[] { return [...this.booked(but), ...this.h.weddings().map((w) => ({ kind: 'wedding' as const, from: w.from, until: w.until }))]; }
  /** Something begins in a moment, or waits for people: whoever wants may come over. */
  soon() { const t = this.h.now(); return this.plans.some((p) => !p.st && t >= p.at - RULES.remind * MIN); }
  private inside() { return this.h.here().filter((p) => inBar(p, 1)); }
  /** The deposit goes back to whoever paid it, also when they are not here. */
  private back(p: Plan) { const { den } = p; if (!den) return; p.den = 0; this.dirty = true; const u = this.h.purses().get(p.paid); if (!u) return; const id = this.h.here().find((q) => this.h.purse(q.id) === u)?.id; if (id) this.h.pay(id, den, 0, 'Депозит: вратен'); else { u.coins += den; this.h.purses().touch(); } }

  /* ---------- what everybody sees ---------- */
  private told(key: string | undefined): AgendaTold {
    const on = this.h.evening(); return { now: this.h.now(), ...(on && { on }), weds: this.h.weddings(), plans: this.plans.map((p): PlanTold => ({ id: p.id, k: p.k, at: p.at, until: this.until(p), who: p.name, ...(p.m !== undefined && { m: p.m }), n: p.going.length, names: p.going.slice(0, RULES.names).map((g) => g.name), ...(p.key === key && { mine: 1 as const }), ...(p.going.some((g) => g.key === key) && { in: 1 as const }), ...(p.st && { st: p.st }) })) };
  }
  private pour(to?: string, more: Partial<AgendaTold> = {}) { for (const p of this.h.here()) if (to === undefined || to === p.id) this.h.tell(p.id, { t: 'agenda', ...this.told(this.key(p.id)), ...more }); }
  back_(id: string) { const key = this.key(id), me = this.h.mine(id); if (me && key !== undefined) for (const p of this.plans) { if (p.key === key && p.name !== me.name) { p.name = me.name; this.dirty = true; } for (const g of p.going) if (g.key === key && g.name !== me.name) { g.name = me.name; this.dirty = true; } } this.pour(id); }

  /* ---------- what people ask for ---------- */
  message(id: string, m: Record<string, unknown>) {
    const me = this.h.mine(id), key = this.key(id), t = this.h.now(); if (!me || key === undefined) return; if (!this.on) return this.note(id, 'Денес нема најавување настани. Пробај подоцна.');
    if (m.do === 'plan') return this.plan(id, key, me.name, m); const p = this.plans.find((q) => q.id === m.id); if (!p) return this.pour(id); const mine = p.key === key;
    switch (m.do) {
      case 'going': if (p.st && p.st !== 'on') return this.pour(id); if (p.going.some((g) => g.key === key)) return; if (p.going.length >= RULES.going) return this.note(id, 'Полно е, ама дојди и така!'); p.going.push({ key, name: me.name }); break;
      case 'stay': { const n = p.going.length; p.going = p.going.filter((g) => g.key !== key); if (n === p.going.length) return; break; }
      case 'off': {
        if (!mine || p.st) return; const free = comesBack(p.at, t); p.st = 'off'; if (free) this.back(p); else p.den = 0; for (const q of this.idsOf(new Set(p.going.map((g) => g.key)))) if (q !== id) this.note(q, `Откажано: ${titleOf(p.k, p.name)}, ${whenOf(p.at, t)}.`);
        this.note(id, free ? 'Настанот е откажан. Депозитот е вратен.' : `Настанот е откажан. Депозитот се враќа само ${RULES.back} минути однапред.`); break;
      }
      case 'begin': { if (!mine || p.st) return; if (t < p.at - RULES.early * MIN) return this.note(id, `Може да почне најрано во ${hour(p.at - RULES.early * MIN)}.`); if (this.inside().length < RULES.enough) return this.note(id, 'Почекај барем уште еден човек во Пролет.'); if (!this.begins(p, t)) { const on = this.h.evening(); return this.note(id, on ? `Уште малку, сега во Пролет има друго до ${hour(on.until)}.` : 'Уште малку, Пролет не е слободен.'); } break; }
      case 'end': if (!mine || p.st !== 'on') return; this.h.close(p.id); this.note(id, 'Уште ова што тече, и крај. Убаво беше!'); return;
      case 'hand': {
        if (!mine || (p.st && p.st !== 'on') || typeof m.to !== 'string' || m.to === id) return; const to = this.h.mine(m.to), k = this.key(m.to); if (!to || k === undefined || k === key || !inBar(to, 1)) return this.note(id, 'Организацијата ја презема некој што е во Пролет.');
        if (this.live.some((q) => q !== p && q.key === k)) return this.note(id, `${to.name} веќе има свој настан.`); this.back(p); p.key = k; p.name = to.name; delete p.was; this.note(id, `Сега организатор е ${to.name}. Депозитот е вратен.`); this.note(to.id, `${me.name} ти го предаде настанот: ${titleOf(p.k, to.name)}. Ти го почнуваш и завршуваш.`); break;
      }
      default: return;
    }
    this.dirty = true; if (m.do === 'going' || m.do === 'stay') { this.fresh = true; this.pour(id); } else this.pour();
  }
  private plan(id: string, key: string, name: string, m: Record<string, unknown>) {
    const t = this.h.now(), { k } = m, at = m.at as number; if (!isHosted(k) || !Number.isSafeInteger(at)) return; const no = (text: string) => { this.note(id, text); this.pour(id); };
    const mine = this.live.find((p) => p.key === key); if (mine) return no(`Веќе имаш најавено: ${WHERE(mine, t)}. Прво тоа, па следно.`);
    const all = this.others(), on = this.h.evening(), why = mayPlan(k, at, t, on, all); if (why) return no(refusal(why, nextFree(k, Math.max(at, t), longOf(k), on, all, (q) => !mayPlan(k, q, t, on, all)), t));
    if (this.live.filter((p) => dayOf(p.at) === dayOf(at)).length >= RULES.aDay) return no('Тој ден е веќе полн со настани. Избери друг.');
    const net = this.h.net(id); if (net && this.live.filter((p) => this.nets.get(p.id) === net).length >= NET) return no('Од оваа врска веќе има доволно најавени настани.');
    const u = this.h.purse(id)!; if (u.coins < RULES.den) return no(`За депозит требаат ${RULES.den} ден. Се враќаат кога настанот ќе се одржи.`);
    const p: Plan = { id: this.next++, k, at, key, name, den: RULES.den, paid: key, going: [{ key, name }], ...(MOTTOS[m.m as number] && { m: m.m as number }), ...(at - t <= RULES.remind * MIN && { soon: true as const }) }; this.plans.push(p); this.plans.sort((a, b) => a.at - b.at); if (net) this.nets.set(p.id, net); this.dirty = true;
    this.h.pay(id, -RULES.den, 0, 'Депозит за настан'); for (const q of this.h.here()) this.pour(q.id, q.id === id ? { took: p.id } : { say: { is: 'new', id: p.id } });
  }

  /* ---------- the day ---------- */
  /** Onto the stage, when nothing else is there and nothing else would be in the way. */
  private begins(p: Plan, t: number) {
    const until = this.until(p); if (this.h.evening() || this.others(p).some((b) => b.from < until && b.until > t) || !this.h.open(p.k, p.id, until)) return false;
    this.resumed.add(p.id); p.st = 'on'; this.dirty = true; this.back(p); if (!p.now) { p.now = true; this.pour(undefined, { say: { is: 'now', id: p.id } }); } return true;
  }
  step() {
    const t = this.h.now(); if (!this.on || t - this.looked < 1000) return; this.looked = t; const inside = this.inside(), day = dayOf(t); let news = this.fresh; this.fresh = false;
    for (const p of this.plans) {
      const last = Math.max(p.at, this.boot) + RULES.waits * MIN;
      if (p.st === 'on') {
        if (this.h.on() === p.id) continue;
        // Not on the stage any more: it is over, or the server was away and it goes on from here
        if (this.boot > p.at - RULES.early * MIN && t < last && this.until(p) - t > 6 * MIN && !this.resumed.has(p.id)) { if (inside.length && !this.h.evening() && this.h.open(p.k, p.id, this.until(p))) { this.resumed.add(p.id); for (const q of inside) this.note(q.id, `Продолжуваме: ${titleOf(p.k, p.name)}.`); news = true; } continue; }
        p.st = 'over'; this.dirty = news = true; continue;
      }
      if (p.st) continue;
      if (!p.soon && t >= p.at - RULES.remind * MIN) { p.soon = true; this.dirty = true; if (t < p.at) for (const id of this.idsOf(new Set([p.key, ...p.going.map((g) => g.key)]))) this.pour(id, { say: { is: 'soon', id: p.id } }); }
      if (t < p.at - RULES.early * MIN) continue; if (!p.was && inside.some((q) => this.key(q.id) === p.key)) { p.was = true; this.dirty = true; } if (t < p.at) continue;
      if (!p.now) { p.now = true; this.dirty = true; this.pour(undefined, { say: { is: 'now', id: p.id } }); }
      if (inside.length >= RULES.enough && this.begins(p, t)) { news = true; continue; }
      if (t < Math.min(last, this.until(p) - 5 * MIN)) continue;
      // Nobody loses the deposit who was there, or when the place was taken or the town away
      p.st = 'fell'; this.dirty = news = true; if (p.was || this.h.evening() || this.boot > p.at) this.back(p); p.den = 0; const text = `${titleOf(p.k, p.name)}: овој пат не се собраа доволно луѓе. Ќе има пак!`; for (const id of new Set([...this.idsOf(new Set([p.key, ...p.going.map((g) => g.key)])), ...inside.map((q) => q.id)])) this.note(id, text);
    }
    const n = this.plans.length; this.plans = this.plans.filter((p) => !p.st || p.st === 'on' || dayOf(p.at) >= day); if (n !== this.plans.length) { this.dirty = news = true; for (const id of [...this.nets.keys()]) if (!this.plans.some((p) => p.id === id)) this.nets.delete(id); }
    const other = JSON.stringify([this.h.evening()?.kind, this.h.weddings()]); if (other !== this.sent) { this.sent = other; news = true; } if (news) this.pour();
  }
  /** Those that were on the stage since the server began. */ private resumed = new Set<number>();
}
const WHERE = (p: Plan, now: number) => `${titleOf(p.k, p.name)}, ${whenOf(p.at, now)}`;
