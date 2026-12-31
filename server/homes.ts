/**
 * Homes: who lives where, what stands in there, who may come in, and the money around it. Like the firms nothing runs live: the nights since the last look are
 * counted one by one, never twice, and homes and purses are saved in one write, see Extra in purse.ts. Rooms on the map are only lent to a home while somebody is inside.
 */
import { existsSync } from 'node:fs';
import { hash } from '../shared/economy.js';
import {
  AUCTION, BASE, costsOf, DEAL, doorSpot, atDoor, drift, dueOf, entry, firstTable, fits, furnish, GUESTS, HOME_REST, homeAt, HOUSE, isItem, isPlace, KIND_LEVEL, KIND_NAMES, lend, LET, LOAN, MISSED, MOST_THINGS, mostOf, newLoan,
  PENTHOUSE, PLACES, planFor, rentOf, ROOM, SELL, sizeOf, SLOTS, THINGS, thingOf, VALUE, WALLS, WALLS_FROM, WELCOME, worthOf, type HomeKind, type Item, type Loan, type Lot, type Mine, type Offer, type RoomTold,
} from '../shared/homes.js';
import { levelOf } from '../shared/levels.js';
import { townLevel } from '../shared/legacy.js';
import type { Needs } from '../shared/needs.js';
import { cleanText, MAX_NAME, type Player, type ServerMsg } from '../shared/protocol.js';
import { blocked, type World } from '../shared/world.js';
import { copy } from './career.js';
import { timeOf } from './firms.js';
import type { Extra, Kept, Purses } from './purse.js';

/** What this needs from the town. */
export interface HomeHost {
  now(): number; world: World; purses(): Purses; /** everybody whose browser is connected */ here(): Player[]; /** also somebody whose line just broke */ find(id: string): Player | undefined; purse(id: string): Kept | undefined;
  /** the one way money moves for somebody who is here */ pay(id: string, den: number, xp: number, what: string): void; tell(id: string, m: ServerMsg): void;
  /** up from the chair, and onto this spot */ put(id: string, x: number, y: number): void; /** the same chair has another number now */ reseat(id: string, seat: number): void;
  feels(id: string, by: Needs): void; /** in the middle of something that cannot be done in a room */ busy(id: string): boolean; /** somebody does not want to hear from this one */ blocked?(by: string, whom: string): boolean;
}
export interface Home {
  id: string; kind: HomeKind; place: number; unit: number; stage: number; /** a key of a purse. Never sent to a browser */ own: string; /** what its owner is called here */ who: string; /** days: since when, last visit of the owner */ since: number; visit: number;
  /** let since this day */ let?: number; /** rent that nobody took yet */ till: number; /** days of rent missed in a row */ late: number; /** asked price */ sale?: number; loan?: Loan; wall: number; things: Item[]; /** keys and names of who may come in */ guests: [string, string][];
}
interface Bid { place: number; until: number; key: string; name: string; den: number }

const HOUR = 3_600_000, RICH = 1_000_000_000, SETTLE = 60_000, MOST_NIGHTS = 400, BOX = 200, FRESH = 2500, RING = 30_000;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), num = (v: unknown, a: number, b: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : or), int = (v: unknown, a: number, b: number, or: number) => Math.round(num(v, a, b, or));
const den = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
/** Out of the file, or null when it makes no sense: then it is kept as it is. A thing that does not fit goes into the store room, not away. */
export function cleanHome(v: unknown): { home: Home; loose: number[] } | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.own !== 'string' || !v.own || ![0, 1, 2, 3].includes(v.kind as number) || !isPlace(v.place) || !Number.isInteger(v.unit)) return null;
  const kind = v.kind as HomeKind, plan = planFor(kind), things: Item[] = [], loose: number[] = [], l = v.loan; for (const i of Array.isArray(v.things) ? v.things : []) if (isItem(i)) { if (things.length < MOST_THINGS && fits(plan, [...BASE[plan], ...things], i)) things.push([...i]); else loose.push(i[0]); }
  // A loan one cannot read must not be forgiven, and not be made up either
  let loan: Loan | undefined; if (l !== undefined) { if (!isObj(l) || !(num(l.left, 0, RICH, 0) >= 1) || !(num(l.part, 0, RICH, 0) >= 1)) return null; loan = { left: int(l.left, 1, RICH, 1), part: int(l.part, 1, RICH, 1), missed: int(l.missed, 0, MISSED - 1, 0), from: int(l.from, 0, 1e6, 0) }; }
  const { let: _l, sale: _s, loan: _o, ...rest } = v, day = (x: unknown) => int(x, 0, 1e6, 0);
  return { loose, home: {
    ...rest, id: v.id, kind, place: v.place, unit: v.unit as number, stage: kind === 2 ? int(v.stage, 1, HOUSE.stages.length, 1) : 1, own: v.own, who: cleanText(v.who, MAX_NAME), since: day(v.since), visit: day(v.visit), ...(typeof v.let === 'number' && kind > 0 && { let: day(v.let) }), till: num(v.till, 0, RICH, 0), late: int(v.late, 0, MISSED, 0),
    ...(num(v.sale, 1, RICH, 0) && { sale: int(v.sale, 1, RICH, 1) }), ...(loan && { loan }), wall: int(v.wall, 0, WALLS.length - 1, 0), things, guests: Array.isArray(v.guests) ? v.guests.filter((g): g is [string, string] => Array.isArray(g) && g.length === 2 && g.every((x) => typeof x === 'string')).slice(0, GUESTS.most).map(([k, n]) => [k, cleanText(n, MAX_NAME)]) : [],
  } };
}

export class Homes implements Extra {
  readonly name = 'town:homes'; dirty = false; /** false: something is wrong with the file, and every door stays shut today */ on = false;
  homes: Home[] = []; /** the day whose night comes next */ private day = 0; private next = 1; /** what the streets are worth */ street = PLACES.map(() => 1);
  /** offers for a penthouse: the money lies here */ bids: Bid[] = [];
  /** by key: furniture in store, the day they last slept at home, what to tell them */ private box: Record<string, number[]> = {}; private slept: Record<string, number> = {}; private mail: Record<string, string[]> = {};
  private odd: unknown[] = []; private more: Record<string, unknown> = {}; private minuteAt = -Infinity; private came_ = { day: 0, who: new Set<Kept>() };
  /** Which home has which room, and who is in there since when. */
  private rooms = new Map<number, string>(); private inn = new Map<string, { slot: number; at: number }>(); private rang = new Map<string, number>(); private first: number;
  constructor(private h: HomeHost) { this.first = firstTable(h.world); }

  /* ---------- the file ---------- */
  /** Reads what the purses brought along. Before anything new is written into their file there is a copy of it. */
  start(file?: string) {
    const all = this.h.purses(), raw = all.aside[this.name]; if (all.broken) return console.warn('homes: the purses could not be read, so every door stays shut');
    if (file && raw === undefined && existsSync(file)) try { copy(file, `${file}.before-homes`); } catch (e) { return console.warn('homes: no copy, so every door stays shut:', (e as Error).message); }
    this.day = this.today(); if (isObj(raw)) this.load(raw); else if (raw !== undefined) { console.warn('homes: not readable, kept beside'); all.aside[`${this.name}.broken-${this.h.now()}`] = raw; }
    delete all.aside[this.name]; this.on = true; all.extras.push(this);
  }
  private load(raw: Record<string, unknown>) {
    const { day, next, street, bids, box, slept, mail, homes, v: _, ...more } = raw, of = (x: unknown) => Object.entries(isObj(x) ? x : {}).filter(([k]) => k !== '__proto__'); this.more = more; this.day = Math.min(this.day, int(day, 0, 1e6, this.day)); this.street = PLACES.map((_, i) => num((street as unknown[] | undefined)?.[i], VALUE.least, VALUE.most, 1));
    for (const [k, l] of of(box)) if (Array.isArray(l)) this.box[k] = l.filter((n) => Number.isInteger(n) && n >= 0).slice(0, BOX); // also things this version does not know
    for (const [k, n] of of(slept)) if (Number.isInteger(n)) this.slept[k] = n as number; for (const [k, l] of of(mail)) if (Array.isArray(l)) this.mail[k] = l.filter((s) => typeof s === 'string').slice(-5);
    const lost: unknown[] = []; for (const b of Array.isArray(bids) ? bids : []) if (isObj(b) && isPlace(b.place) && typeof b.key === 'string' && num(b.den, 1, RICH, 0) && num(b.until, 1, 1e15, 0) && !this.bids.some((o) => o.place === b.place)) this.bids.push({ place: b.place, until: b.until as number, key: b.key, name: cleanText(b.name, MAX_NAME), den: Math.round(b.den as number) }); else lost.push(b); if (lost.length) this.more.lostBids = [...(Array.isArray(more.lostBids) ? more.lostBids : []), ...lost];
    for (const x of Array.isArray(homes) ? homes : []) { const c = cleanHome(x); if (!c || this.homes.some((o) => o.id === c.home.id || (c.home.kind > 0 && o.kind === c.home.kind && o.place === c.home.place && o.unit === c.home.unit))) { this.odd.push(x); continue; } this.homes.push(c.home); if (c.loose.length) this.stores(c.home.own, c.loose); }
    this.next = Math.max(int(next, 1, 1e9, 1), ...[...this.homes, ...this.odd].map((f) => (isObj(f) && Number(String(f.id).slice(1))) || 0).map((n) => n + 1));
  }
  save() { return { ...this.more, v: 1, day: this.day, next: this.next, street: this.street, bids: this.bids, box: this.box, slept: this.slept, mail: this.mail, homes: [...this.homes, ...this.odd] }; }
  owns(key: string) { return this.homes.some((f) => f.own === key) || this.bids.some((b) => b.key === key) || !!this.box[key]?.length; }
  moved(from: string, to: string) {
    for (const f of this.homes) { if (f.own === from) f.own = to; for (const g of f.guests) if (g[0] === from) g[0] = to; } for (const b of this.bids) if (b.key === from) b.key = to;
    for (const all of [this.box, this.slept, this.mail] as Record<string, unknown>[]) if (from in all) { all[to] = all[from]; delete all[from]; } this.dirty = true;
  }

  /** Its owner deleted their account: the homes are free again, an offer is off, and nobody keeps their name on the list of guests. */
  erased(key: string) {
    for (const f of this.of(key)) this.gone(f); for (const f of this.homes) f.guests = f.guests.filter(([k]) => k !== key); this.bids = this.bids.filter((b) => b.key !== key);
    for (const all of [this.box, this.slept, this.mail] as Record<string, unknown>[]) delete all[key]; this.dirty = true;
  }

  /* ---------- people and their money ---------- */
  private today() { return timeOf(Math.floor(this.h.now() / HOUR)).day; }
  private key(id: string) { const u = this.h.purse(id); return u && this.h.purses().keyOf(u); }
  private idOf(key: string) { const u = this.h.purses().get(key); return u && this.h.here().find((p) => this.h.purse(p.id) === u)?.id; }
  private of(key: string | undefined) { return key === undefined ? [] : this.homes.filter((f) => f.own === key); }
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private writes(key: string, text: string) { const id = this.idOf(key); if (id) this.note(id, text); else this.mail[key] = [...(this.mail[key] ?? []), text].slice(-5); this.dirty = true; }
  /** Money for or from somebody who may be asleep. */
  private moves(key: string, n: number, what: string) { const u = this.h.purses().get(key), id = this.idOf(key); if (!u || !n) return; if (id) this.h.pay(id, n, 0, what); else { u.coins = Math.max(0, Math.min(RICH, u.coins + n)); this.h.purses().touch(); } }
  private stores(key: string, things: number[]) { if (things.length) { this.box[key] = [...(this.box[key] ?? []), ...things].slice(-BOX); this.dirty = true; } }
  /** Homes at their value, less the loans; also what lies in an auction. */
  /** What the homes of this key are worth, rent and offers included, and what is left of the loans. */
  estate(key: string): [number, number] { const loan = this.of(key).reduce((s, f) => s + (f.loan?.left ?? 0), 0); return [this.assets(key) + loan, loan]; }
  assets(key: string) { return this.of(key).reduce((s, f) => s + this.value(f) + Math.floor(f.till) - (f.loan?.left ?? 0), 0) + this.bids.reduce((s, b) => s + (b.key === key ? b.den : 0), 0); }
  private value(f: Pick<Home, 'kind' | 'stage' | 'place'>) { return worthOf(f.kind, f.stage, this.street[f.place]); }
  /** What a good night at home adds to every piece of work today. */
  rested(id: string) { const k = this.key(id); return k !== undefined && this.slept[k] === this.today() ? HOME_REST : 0; }

  /* ---------- the nights that went by ---------- */
  /** Everything up to this morning, and auctions that are over. Twice does nothing. */
  settle() {
    if (!this.on) return; const today = this.today(); if (today - this.day > MOST_NIGHTS) this.day = today - MOST_NIGHTS;
    while (this.day < today) { this.night(this.day++); this.dirty = true; } for (const b of [...this.bids]) if (this.h.now() >= b.until) this.wins(b);
  }
  /** Five in the morning: that day is over. */
  private night(day: number) {
    const lively = this.came_.day === day ? this.came_.who.size : 0; this.street = this.street.map((v, i) => { const n = PLACES[i].n; return PLACES[i].kind ? drift(v, Math.min(1, this.homes.filter((f) => f.place === i).length / n), lively, hash(day >> 2, i, 41)) : 1; });
    for (const f of [...this.homes]) {
      if (f.let !== undefined && f.let < day && day - f.visit <= LET.away) { const v = this.value(f); f.till += rentOf(v) - costsOf(v); }
      if (f.loan && day >= f.loan.from) this.pays(f, f.loan, day);
    }
  }
  /** The part of the day: out of the rent first, then out of the purse. Whoever is away or in prison and cannot pay owes nothing more: the bank waits. */
  private pays(f: Home, l: Loan, day: number) {
    const u = this.h.purses().get(f.own), due = dueOf(l), rent = Math.min(Math.floor(f.till), due.all); if (!u) return;
    if (u.coins >= due.all - rent) { f.till -= rent; this.moves(f.own, rent - due.all, 'Рата за кредит'); l.left -= due.back; l.missed = 0; if (l.left <= 0) { delete f.loan; this.writes(f.own, `Последната рата е платена! ${this.called(f)} е без долг.`); } return; }
    if (f.visit < day || (u.law?.until ?? 0) > this.h.now()) return; l.missed++; l.left += due.interest;
    if (l.missed < MISSED) return this.writes(f.own, `Немаше ${den(due.all)} ден за ратата. ${l.missed === 1 ? 'Уште две вакви наутра по ред' : 'Уште едно вакво утро'}, и банката го продава станот.`);
    const left = l.left, whole = Math.floor(this.value(f) * SELL + f.till), rest = Math.max(0, whole - left); this.gone(f); this.moves(f.own, rest, 'Останато од станот'); this.writes(f.own, `Три рати по ред не беа платени. Банката го продаде твојот дом за ${den(whole)} ден, си зеде ${den(left)}, а ${den(rest)} ден се твои. Мебелот те чека во остава.`);
  }
  private called(f: Home) { return `${KIND_NAMES[f.kind]}, ${PLACES[f.place].name}`; }
  /** It belongs to nobody now. Everybody inside stands in the street, and the furniture is in store. */
  private gone(f: Home) { this.empties(f, 'Овој дом веќе има друг газда.'); this.stores(f.own, f.things.map((i) => i[0])); this.homes = this.homes.filter((o) => o !== f); this.dirty = true; }
  private wins(b: Bid) {
    this.bids = this.bids.filter((o) => o !== b); this.dirty = true; this.makes(3, b.place, 0, b.key, b.name); this.writes(b.key, `Аукцијата е твоја! Пентхаусот над Сетек е твој за ${den(b.den)} ден.`); const id = this.idOf(b.key); if (id) this.tell(id);
  }
  private makes(kind: HomeKind, place: number, unit: number, own: string, who: string) {
    const f: Home = { id: `h${this.next++}`, kind, place, unit, stage: 1, own, who: cleanText(who, MAX_NAME), since: this.today(), visit: this.today(), till: 0, late: 0, wall: (unit + place) % 6, things: [], guests: [] };
    if (kind > 0 && !this.of(own).some((o) => o.kind > 0) && !this.box[own]?.length) f.things = WELCOME.map((i): Item => [...i]).filter((i, n, l) => fits(planFor(kind), l.slice(0, n), i)); this.homes.push(f); this.dirty = true; return f;
  }

  /* ---------- coming and going ---------- */
  /** Whoever is here looks after what is theirs, and pays for the day. */
  private visits(id: string) {
    const key = this.key(id), u = this.h.purse(id), day = this.today(); if (key === undefined || !u) return; if (this.came_.day !== day) this.came_ = { day, who: new Set() }; this.came_.who.add(u);
    for (const f of this.of(key)) {
      if (f.visit >= day) continue; f.visit = day; this.dirty = true; if (f.kind > 0) { if (f.let === undefined) this.moves(key, -Math.min(u.coins, costsOf(this.value(f))), 'Струја, вода и влез'); continue; }
      if (u.coins >= ROOM.rent) { f.late = 0; this.moves(key, -ROOM.rent, 'Кирија за собата'); continue; } f.late++;
      if (f.late < MISSED) this.writes(key, `Немаш ${ROOM.rent} ден за собата. Тетка Стојна ќе почека, ама не засекогаш.`); else { this.gone(f); this.writes(key, 'Тетка Стојна ја издаде собата на друг. Мебелот ти е во остава. Кога ќе имаш за кирија, врати се.'); }
    }
  }
  /** For a new connection, before anybody hears of it: nobody wakes up in a room. Says whether they were in one, and 'whose' when a restart forgot which. */
  wakes(id: string, m: Record<string, unknown>): boolean | 'whose' {
    const slot = this.slotOf(m.table), was = this.inn.get(id)?.slot, at = Number.isFinite(m.x) && Number.isFinite(m.y) ? homeAt(m.x as number, m.y as number, 1) : -1; if (at < 0 && slot < 0) return false;
    const f = this.homes.find((o) => o.id === this.rooms.get(was ?? -1)), s = doorSpot(f?.place ?? 0, this.spread(id)); this.leaves(id); Object.assign(m, { x: s.x, y: s.y, table: null, seat: null, laptop: false, food: null, whisper: false }); return f ? true : 'whose';
  }
  /** `out`: they were in a room a moment ago, and stand in the street now. */
  came(id: string, out: boolean | 'whose' = false) {
    if (out === 'whose') { const own = this.of(this.key(id))[0]; if (own?.place) { const s = doorSpot(own.place, this.spread(id)); this.h.put(id, s.x, s.y); } }
    const p = this.h.find(id); if (out && p) { this.h.tell(id, { t: 'room', room: null, at: { x: p.x, y: p.y } }); } if (!this.on) return; const key = this.key(id); this.settle(); if (key === undefined) return;
    if (this.of(key).some((f) => f.visit < this.today())) this.collects(id, key, 'Кирија додека те немаше'); this.visits(id); for (const text of this.mail[key] ?? []) this.note(id, text); if (this.mail[key]) { delete this.mail[key]; this.dirty = true; } this.tell(id);
  }
  /** Where somebody is kept while they are away: never in a room. */
  outside(p: Pick<Player, 'id' | 'x' | 'y'>): { x: number; y: number } | null { if (homeAt(p.x, p.y, 1) < 0) return null; return doorSpot(this.homes.find((o) => o.id === this.rooms.get(homeAt(p.x, p.y, 1)))?.place ?? 0, this.spread(p.id)); }
  /** They leave town. */
  left(p: Player) { const s = this.outside(p); if (s) Object.assign(p, { ...s, table: null, seat: null, moving: false }); this.leaves(p.id); this.rang.delete(p.id); }
  private spread(id: string) { return id.charCodeAt(0) + id.charCodeAt(id.length - 1); }
  /** Which room this table is in, or -1. */
  private slotOf(table: unknown) { const i = Number.isInteger(table) ? (table as number) - this.first : -1; return i >= 0 && i < SLOTS.length ? i : -1; }
  private list(f: Home) { return [...BASE[planFor(f.kind)], ...f.things]; }
  private inside(slot: number) { return [...this.inn].filter(([, r]) => r.slot === slot).map(([id]) => id); }
  private may(f: Home, key: string) { return f.let === undefined && (f.own === key || f.guests.some(([k]) => k === key)); }

  /** May this message not pass, because of a wall? */
  stops(id: string, m: Record<string, unknown>): boolean {
    let r = this.inn.get(id); const p = this.h.find(id); if (!p) return false; if (r && homeAt(p.x, p.y, 0.5) !== r.slot) { this.leaves(id); r = undefined; }
    switch (m.t) {
      case 'move': {
        if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return true; const to = homeAt(Number(m.x), Number(m.y), 0.5); if (!r) return to >= 0; if (to === r.slot || p.table !== null) return false; if (to >= 0 || this.h.now() - r.at < FRESH) return true; // steps from before the door still arrive
        this.leaves(id); return false;
      }
      case 'drive': return homeAt(Number(m.x), Number(m.y), 1) >= 0;
      case 'sit': { const s = this.slotOf(m.table); return s >= 0 ? s !== r?.slot : !!r; }
    }
    if (!r) return false;
    if (m.t === 'laptop' && m.on === true && p.table !== null) { const f = this.homes.find((o) => o.id === this.rooms.get(r.slot)), l = f ? this.list(f) : [], n = l[thingOf(l, p.seat ?? -1)]; if (n && THINGS[n[0]].desk) return false; this.note(id, 'Лаптопот сака маса. Седни на биро или кај масата.'); return true; }
    if (m.t === 'deed' && m.what === 'firework') { this.note(id, 'Не дома! Комшиите ќе се качат.'); return true; }
    if (m.t === 'taxi' || m.t === 'chair' || m.t === 'board') { this.note(id, 'Прво излези на улица'); return true; } return false;
  }

  private enters(id: string, f: Home) {
    let slot = [...this.rooms].find(([, h]) => h === f.id)?.[0]; if (slot === undefined) { slot = SLOTS.findIndex((s, i) => s.plan === planFor(f.kind) && !this.rooms.has(i)); if (slot < 0) return this.note(id, 'Влезот се чисти. Пробај пак за малку.'); this.rooms.set(slot, f.id); furnish(this.h.world, slot, this.list(f), this.first); }
    const s = entry(slot, this.inside(slot).length); this.inn.set(id, { slot, at: this.h.now() }); this.h.put(id, s.x, s.y); this.shows(slot, new Map([[id, s]]));
  }
  /** They are not in there any more. The last one switches off the light. */
  private leaves(id: string) { const r = this.inn.get(id); if (!r) return; this.inn.delete(id); this.h.tell(id, { t: 'room', room: null }); if (this.inside(r.slot).length) return; this.rooms.delete(r.slot); furnish(this.h.world, r.slot, [], this.first); }
  /** Out onto the street. */
  private outs(id: string, why?: string) { const r = this.inn.get(id), f = r && this.homes.find((o) => o.id === this.rooms.get(r.slot)); if (!r) return; const s = doorSpot(f?.place ?? 0, this.spread(id)); this.h.put(id, s.x, s.y); this.leaves(id); this.h.tell(id, { t: 'room', room: null, at: s }); if (why) this.note(id, why); }
  private empties(f: Home, why: string) { const slot = [...this.rooms].find(([, h]) => h === f.id)?.[0]; if (slot !== undefined) for (const id of this.inside(slot)) this.outs(id, why); }
  private shows(slot: number, at = new Map<string, { x: number; y: number }>()) {
    const f = this.homes.find((o) => o.id === this.rooms.get(slot)); if (!f) return;
    for (const id of this.inside(slot)) { const key = this.key(id), me = key === f.own, room: RoomTold = { id: f.id, slot, kind: f.kind, place: f.place, unit: f.unit, wall: f.wall, who: f.who, me, things: f.things, rested: me && this.slept[key] === this.today() }; this.h.tell(id, { t: 'room', room, ...(at.has(id) && { at: at.get(id) }) }); }
  }
  /** Something was moved: nobody stands in the wardrobe afterwards. */
  private changed(f: Home) {
    this.dirty = true; const slot = [...this.rooms].find(([, h]) => h === f.id)?.[0]; if (slot === undefined) return; furnish(this.h.world, slot, this.list(f), this.first); const at = new Map<string, { x: number; y: number }>();
    for (const id of this.inside(slot)) { const p = this.h.find(id); if (!p || p.table !== null || !blocked(this.h.world, p.x, p.y)) continue; const s = entry(slot, at.size); this.h.put(id, s.x, s.y); this.inn.get(id)!.at = this.h.now(); at.set(id, s); } this.shows(slot, at);
  }

  tick() {
    if (!this.on) return; const t = this.h.now();
    for (const [id, r] of [...this.inn]) { const p = this.h.find(id); if (!p || homeAt(p.x, p.y, 0.5) !== r.slot) this.leaves(id); }
    if (this.bids.some((b) => t >= b.until)) this.settle();
    if (t - this.minuteAt >= SETTLE) { this.minuteAt = t; const day = this.day; this.settle(); for (const p of this.h.here()) { this.visits(p.id); if (day !== this.day) this.tell(p.id); } }
  }

  /* ---------- what a browser is told: never a key ---------- */
  private free(i: number) { const n = PLACES[i].n; return n ? n - this.homes.filter((f) => f.place === i && f.kind === PLACES[i].kind).length : 99; }
  private lots(key?: string): Lot[] { return PLACES.flatMap((q, place) => { if (!q.penthouse || this.homes.some((f) => f.kind === 3 && f.place === place)) return []; const b = this.bids.find((o) => o.place === place); return [{ place, next: this.nextBid(place), left: b ? Math.max(0, b.until - this.h.now()) : 0, ...(b && { top: { name: b.name, den: b.den, ...(b.key === key && { me: true as const }) } }) }]; }); }
  private nextBid(place: number) { const b = this.bids.find((o) => o.place === place); return b ? Math.ceil((b.den * (1 + AUCTION.more)) / 100) * 100 : worthOf(3, 1, this.street[place]); }
  tell(id: string) {
    const key = this.key(id), u = this.h.purse(id), day = this.today(); if (key === undefined || !u || !this.on) return;
    const mine = this.of(key).map((f): Mine => ({ id: f.id, kind: f.kind, place: f.place, unit: f.unit, stage: f.stage, value: this.value(f), wall: f.wall, let: f.let !== undefined, ...(f.let !== undefined && f.let >= day && { soon: true as const }), till: Math.floor(f.till), guests: f.guests.map((g) => g[1]), ...(f.sale && { sale: f.sale }), ...(f.loan && { loan: { left: f.loan.left, part: f.loan.part, due: dueOf(f.loan).all, missed: f.loan.missed, days: Math.ceil(f.loan.left / f.loan.part) } }), ...(f.late && { late: f.late }) }));
    const offers = this.homes.filter((f) => f.sale && f.own !== key).map((f): Offer => ({ id: f.id, kind: f.kind, place: f.place, unit: f.unit, price: f.sale!, who: f.who, stage: f.stage }));
    this.h.tell(id, { t: 'homes', places: PLACES.map((_, i) => ({ v: this.street[i], free: Math.max(0, this.free(i)) })), offers, mine, asked: this.homes.filter((f) => f.own !== key && this.may(f, key)).map((f) => ({ id: f.id, place: f.place, name: f.who })), box: this.box[key] ?? [], lots: this.lots(key) });
  }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; id?: unknown; v?: unknown; to?: unknown }) {
    const u = this.h.purse(id), p = this.h.here().find((q) => q.id === id), key = this.key(id); if (!u || !p || key === undefined) return; if (!this.on) return this.note(id, 'Денес сите влезови се заклучени. Врати се подоцна.');
    this.settle(); this.visits(id); const say = (text: string) => this.note(id, text), v = m.v, level = levelOf(u.xp); if (m.do === 'see') return this.tell(id); if (m.do === 'out') return this.outs(id);
    if (m.do === 'rent') return this.rents(id, u, key, p, m.id); if (m.do === 'buy') return this.buys(id, u, key, p, m.id, v); if (m.do === 'bid') return this.bidding(id, u, key, p, m.id, v);
    const f = this.homes.find((o) => o.id === m.id); if (!f) return this.tell(id);
    if (m.do === 'in') {
      if (!this.may(f, key)) { this.tell(id); return say(f.own === key ? 'Станот е издаден. Прво раскини со станарот.' : 'Вратата е заклучена. Газдата треба да те стави на списокот.'); }
      if (this.inn.has(id)) return; if (p.table !== null || p.car != null || !atDoor(f.place, p.x, p.y, 1)) return say(`Дојди до вратата: ${PLACES[f.place].name}`); if (this.h.busy(id)) return say('Прво заврши го тоа што го работиш'); return this.enters(id, f);
    }
    if (f.own !== key) return this.tell(id); const slot = [...this.rooms].find(([, h]) => h === f.id)?.[0], home = slot !== undefined && this.inn.get(id)?.slot === slot;
    switch (m.do) {
      case 'quit': if (f.kind !== 0) return; this.gone(f); say('Собата е слободна. Тетка Стојна ти мавта од прозорецот.'); break;
      case 'till': this.collects(id, key, 'Кирија', f); break;
      case 'let': {
        if (f.kind === 0) return; if (v) { if (level < LET.level) return say(`Издаваш од ниво ${LET.level}`); if (f.let !== undefined) break; this.empties(f, 'Станот е издаден.'); f.let = this.today(); delete f.sale; const w = this.value(f); say(`Издаден! ${den(rentOf(w) - costsOf(w))} ден на ден. Првата кирија стигнува по првиот цел ден.`); } else delete f.let; this.dirty = true; break;
      }
      case 'sell': { if (f.kind === 0) return; const whole = this.takesFor(f); this.gone(f); this.moves(key, whole, 'Продаден дом'); this.h.purses().save(); say(`Продадено. Доби ${den(whole)} ден, а мебелот ти е во остава.`); break; }
      case 'offer': { if (f.kind === 0) return; if (v === 0) delete f.sale; else { if (typeof v !== 'number' || !(v >= DEAL[0] && v <= DEAL[1])) return; f.sale = Math.round((this.value(f) * v) / 100) * 100; say(`На продажба за ${den(f.sale)} ден. Кој сака, нека дојде до вратата.`); } this.dirty = true; break; }
      case 'repay': {
        const l = f.loan; if (!l) break; const n = v === 1 ? l.left : Math.min(l.left, l.part); if (u.coins < n) return say(`Ти требаат ${den(n)} ден, а имаш ${den(u.coins)}`);
        this.moves(key, -n, 'Враќање кредит'); l.left -= n; l.missed = 0; if (l.left <= 0) { delete f.loan; say('Кредитот е вратен. Домот е сосема твој!'); } this.dirty = true; break;
      }
      case 'grow': { if (f.kind !== 2 || f.stage >= HOUSE.stages.length) break; const price = HOUSE.stages[f.stage]; if (u.coins < price) return say(`Чини ${den(price)} ден, а имаш ${den(u.coins)}`); f.stage++; this.dirty = true; this.moves(key, -price, 'Уште еден кат'); this.h.purses().save(); say(f.stage === 2 ? 'Нов кат! Куќата веќе се гледа од далеку.' : 'Готово, и со поткровје! Куќата е завршена.'); break; }
      case 'guest': {
        if (level < GUESTS.level) return say(`Гости викаш од ниво ${GUESTS.level}`); const to = typeof m.to === 'string' ? this.key(m.to) : undefined, q = typeof m.to === 'string' ? this.h.find(m.to) : undefined; if (to === undefined || !q || to === key) return say('Може само некој што е во градот и има паричник');
        if (f.guests.some(([k]) => k === to)) break; if (f.guests.length >= GUESTS.most) return say(`Списокот е полн: ${GUESTS.most} гости`); f.guests.push([to, cleanText(q.name, MAX_NAME)]); this.dirty = true; if (this.h.blocked?.(m.to as string, id)) break; if (f.let === undefined) { this.note(m.to as string, `${p.name} ти ја отвори вратата: ${PLACES[f.place].name}`); this.h.tell(m.to as string, { t: 'ring', id: f.id, place: f.place, name: p.name }); } this.tell(m.to as string); break;
      }
      case 'unguest': { const g = f.guests[v as number]; if (!Number.isInteger(v) || !g) break; f.guests.splice(v as number, 1); this.dirty = true; const who = this.idOf(g[0]); if (who) { if (slot !== undefined && this.inn.get(who)?.slot === slot) this.outs(who, 'Дружбата заврши за денес.'); this.tell(who); } break; }
      case 'ring': {
        if (f.let !== undefined) return; if (this.h.now() - (this.rang.get(id) ?? -Infinity) < RING) return say('Штотуку им заѕвоне. Почекај малку.'); let n = 0; for (const [k] of f.guests) { const who = this.idOf(k); if (!who || this.h.blocked?.(who, id) || (slot !== undefined && this.inn.get(who)?.slot === slot)) continue; n++; this.h.tell(who, { t: 'ring', id: f.id, place: f.place, name: p.name }); }
        if (n) this.rang.set(id, this.h.now()); return say(n ? `Поканата стигна: ${n === 1 ? 'еден гостин' : `${n} гости`}` : f.guests.length ? 'Никој од списокот не е во градот сега' : 'Прво стави некого на списокот');
      }
      case 'sleep': {
        if (!home || p.table !== null || !this.list(f).some((i) => THINGS[i[0]].bed && this.beside(slot, i, p))) return; const first = this.slept[key] !== this.today(); this.h.feels(id, [0, 0, 0, 100]); this.slept[key] = this.today(); this.dirty = true; say(first ? 'Се наспа како бебе! Денес секоја работа ти носи 5 % повеќе.' : 'Кратка дремка. Одморот е полн.'); if (first) this.shows(slot); return;
      }
      case 'wall': if (level < WALLS_FROM) return say(`Бои за ѕидови од ниво ${WALLS_FROM}`); if (!Number.isInteger(v) || !WALLS[v as number]) return; f.wall = v as number; this.changed(f); break;
      case 'put': case 'take': if (!home) return say('Мебелот се реди дома'); return this.furniture(id, u, key, f, slot, level, m.do === 'take' ? v : undefined, v);
      default: return;
    }
    this.tell(id);
  }
  /** What the town gives for it now, the rent that waits too, less the loan. */
  private takesFor(f: Home) { return Math.max(0, Math.floor(this.value(f) * SELL + f.till - (f.loan?.left ?? 0))); }
  private collects(id: string, key: string, what: string, only?: Home) { let sum = 0; for (const f of this.of(key)) { if (only && f !== only) continue; const d = Math.floor(f.till); f.till -= d; sum += d; } if (sum > 0) { this.dirty = true; this.h.pay(id, sum, 0, what); } }
  private beside(slot: number, i: Item, p: Player) { const s = SLOTS[slot], [w, d] = sizeOf(i), x = s.x + i[1] / 2, y = s.y + i[2] / 2; return Math.hypot(Math.max(x - p.x, 0, p.x - x - w / 2), Math.max(y - p.y, 0, p.y - y - d / 2)) < 1.4; }

  private rents(id: string, u: Kept, key: string, p: Player, place: unknown) {
    const say = (text: string) => this.note(id, text); if (!isPlace(place) || PLACES[place].kind !== 0) return; if (this.of(key).some((f) => f.kind === 0)) return say('Веќе имаш соба кај тетка Стојна'); if (townLevel(u) < ROOM.level) return say(`Соба се изнајмува од ниво ${ROOM.level}`);
    if (p.table !== null || p.car != null || !atDoor(place, p.x, p.y, 1)) return say(`Дојди до вратата: ${PLACES[place].name}`); if (u.coins < ROOM.rent) return say(`Чини ${ROOM.rent} ден на ден, а имаш ${den(u.coins)}`);
    this.makes(0, place, this.next, key, p.name); this.h.pay(id, -ROOM.rent, 0, 'Кирија за собата'); this.h.purses().save(); say('Добре дојде! Тетка Стојна ти го даде клучот. Кревет, биро и едно упорно цвеќе се веќе внатре.'); this.tell(id);
  }
  private buys(id: string, u: Kept, key: string, p: Player, what: unknown, v: unknown) {
    const say = (text: string) => this.note(id, text), old = typeof what === 'string' ? this.homes.find((f) => f.id === what) : undefined, place = old?.place ?? what; if (!isPlace(place)) return this.tell(id); const kind = old?.kind ?? PLACES[place].kind, level = townLevel(u), [asked, credit] = Array.isArray(v) ? v : [v, 0]; if (kind === 0) return;
    if (old?.own === key) return say('Веќе е твое'); if (old && !old.sale) { this.tell(id); return say('Веќе не е на продажба'); } if (!old && this.free(place) < 1) { this.tell(id); return say('Тука сè е продадено'); }
    const price = old?.sale ?? worthOf(kind, 1, this.street[place]), loan = credit ? lend(price) : 0; if (asked !== price) { this.tell(id); return say(`Цената сега е ${den(price)} ден`); }
    if (level < KIND_LEVEL[kind]) return say(`${KIND_NAMES[kind]} се купува од ниво ${KIND_LEVEL[kind]}`); if (p.table !== null || p.car != null || !atDoor(place, p.x, p.y, 1)) return say(`Дојди до вратата: ${PLACES[place].name}`);
    const had = this.of(key).filter((f) => f.kind > 0).length + this.bids.filter((b) => b.key === key).length, most = mostOf(level); if (had >= most) return say(`Сега можеш да имаш ${most === 1 ? 'еден дом' : `${most} дома`}`);
    if (loan) { if (level < LOAN.level) return say(`Кредит се дава од ниво ${LOAN.level}`); if (this.of(key).some((f) => f.loan)) return say('Прво врати го кредитот што го имаш'); } if (u.coins < price - loan) return say(`Ти требаат ${den(price - loan)} ден, а имаш ${den(u.coins)}`);
    // From here on nothing can go wrong, and one write holds all of it
    this.h.pay(id, -(price - loan), 0, KIND_NAMES[kind]); let f: Home;
    if (old) {
      const from = old.own, rest = Math.max(0, Math.floor(price + old.till - (old.loan?.left ?? 0))); this.gone(old); this.moves(from, rest, 'Продаден дом'); this.writes(from, `${p.name} го купи твојот дом: ${PLACES[place].name}. Доби ${den(rest)} ден, а мебелот ти е во остава.`);
      f = this.makes(kind, place, old.unit, key, p.name); f.stage = old.stage; const seller = this.idOf(from); if (seller) this.tell(seller);
    } else { const used = new Set(this.homes.filter((o) => o.place === place && o.kind === kind).map((o) => o.unit)); let unit = 0; while (used.has(unit)) unit++; f = this.makes(kind, place, unit, key, p.name); }
    if (loan) f.loan = newLoan(loan, this.today()); this.dirty = true; this.h.purses().save(); say(`Честито! ${kind === 2 ? 'Имаш своја куќа' : 'Имаш свој стан'}: ${PLACES[place].name}. Влези и разгледај!${loan ? ` Првата рата, ${den(dueOf(f.loan!).all)} ден, е утре наутро во пет.` : ''}`); this.tell(id);
  }
  /** The money is set aside with the offer, and comes back the moment somebody offers more. */
  private bidding(id: string, u: Kept, key: string, p: Player, place: unknown, v: unknown) {
    const say = (text: string) => this.note(id, text), t = this.h.now(); if (!isPlace(place) || !this.lots().some((l) => l.place === place)) return this.tell(id); const level = townLevel(u), b = this.bids.find((o) => o.place === place), next = this.nextBid(place); if (level < PENTHOUSE.level) return say(`Пентхаус од ниво ${PENTHOUSE.level}`);
    if (b?.key === key) return say('Твојата понуда е највисока'); if (v !== next) { this.tell(id); return say(`Следната понуда е ${den(next)} ден`); } if (this.of(key).filter((f) => f.kind > 0).length + this.bids.filter((o) => o.key === key).length >= mostOf(level)) return say('Немаш место за уште еден дом'); if (!atDoor(place, p.x, p.y, 1)) return say(`Дојди до вратата: ${PLACES[place].name}`); if (u.coins < next) return say(`Ти требаат ${den(next)} ден, а имаш ${den(u.coins)}`);
    this.h.pay(id, -next, 0, 'Понуда за пентхаус'); if (b) { this.moves(b.key, b.den, 'Вратена понуда'); this.writes(b.key, `${p.name} понуди повеќе за пентхаусот. Твоите ${den(b.den)} ден се вратени.`); const was = this.idOf(b.key); Object.assign(b, { key, name: cleanText(p.name, MAX_NAME), den: next, until: Math.max(b.until, t + AUCTION.last * 60_000) }); if (was) this.tell(was); }
    else this.bids.push({ place, key, name: cleanText(p.name, MAX_NAME), den: next, until: t + AUCTION.hours * HOUR }); this.dirty = true; this.h.purses().save(); say('Понудата е примена. Ако никој не даде повеќе, пентхаусот е твој.'); this.tell(id);
  }

  /** v: [which one that stands there, or -1 for another, what it is, x, y, how it is turned]; or `take`: which one goes into store. */
  private furniture(id: string, u: Kept, key: string, f: Home, slot: number, level: number, take: unknown, v: unknown) {
    const say = (text: string) => this.note(id, text), base = BASE[planFor(f.kind)], sat = () => this.inside(slot).flatMap((o) => { const p = this.h.find(o); return p && p.table !== null && p.seat !== null ? [{ id: o, seat: p.seat, thing: thingOf(this.list(f), p.seat) }] : []; });
    if (take !== undefined) {
      const n = take as number, it = Number.isInteger(n) ? f.things[n] : undefined; if (!it) return this.shows(slot); const people = sat(); if (people.some((s) => s.thing === n + base.length)) return say('Некој седи тука'); const seats = THINGS[it[0]].seats?.length ?? 0;
      f.things.splice(n, 1); this.stores(key, [it[0]]); this.changed(f); for (const s of people) if (s.thing > n + base.length && seats) this.h.reseat(s.id, s.seat - seats); return this.tell(id);
    }
    if (!Array.isArray(v) || v.length !== 5 || !v.every(Number.isInteger)) return; const [n, ...rest] = v as number[], it = rest as Item, old = f.things[n]; if (!isItem(it) || (n >= 0 && (!old || old[0] !== it[0])) || n < -1) return this.shows(slot);
    if (!fits(planFor(f.kind), [...base, ...f.things.filter((_, i) => i !== n)], it)) { this.shows(slot); return say('Тука не собира'); }
    if (old) { if (sat().some((s) => s.thing === n + base.length)) { this.shows(slot); return say('Некој седи тука'); } f.things[n] = it; return this.changed(f); }
    if (f.things.length >= MOST_THINGS) return say(`Полно е! Најмногу ${MOST_THINGS} работи.`); const t = THINGS[it[0]], had = this.box[key]?.indexOf(it[0]) ?? -1;
    if (had >= 0) { this.box[key].splice(had, 1); if (!this.box[key].length) delete this.box[key]; } else { if (level < t.level) return say(`„${t.name}“ се купува од ниво ${t.level}`); if (u.coins < t.price) return say(`Чини ${den(t.price)} ден, а имаш ${den(u.coins)}`); this.h.pay(id, -t.price, 0, t.name); }
    f.things.push(it); this.changed(f); if (had < 0) this.h.purses().save(); this.tell(id);
  }
}
