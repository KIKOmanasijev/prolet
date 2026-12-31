/** Night races: who waits at the line, who drives where, whom the police noticed, and what everybody wins or loses. Nothing a browser says is believed but where its car is. */
import { townLevel } from '../shared/legacy.js';
import { colorOf, engineOf, PATROL, type Car } from '../shared/cars.js';
import { DAY } from '../shared/clock.js';
import { levelOf } from '../shared/levels.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { BET, BETS, CHASE, CLASSES, classFor, COUNT, ELASTIC, FAIR, FIELD, GATES, GEAR, GHOST, GHOSTS, HIDE_NEAR, HIDES, HOUSE_CUT, isEarly, isNight, NAME, NEAR_START, nightOf, noticed, ODDS, OFFICER, paceOf, prizeOf, ROUTES, SPREAD, spotOn, TRANSFER, venue, WAITS, type Offer, type Route } from '../shared/streetrace.js';
import { OX, OY } from '../shared/size.js';
import type { Kept } from './purse.js';

/** Kept in the purse, in the part of the law. ms. `ran`: races of the last week; `last`: the last twenty, 1 for a win; name on the street and its day; steps of the car; `night`, `bets`: [night, how many]; `void`: a race that was called off for a lost line; `stake`: money that is out right now; `called`: the night of the message. */
export interface StreetKept { ran?: number[]; last?: number[]; name?: number; day?: number; gear?: number; night?: [number, number]; bets?: [number, number]; void?: number; stake?: { den: number; at: number }; called?: number }
export function cleanStreet(v: unknown, now: number): StreetKept | undefined {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return undefined; const o = v as Record<string, unknown>, { ran: _a, last: _b, name: _c, day: _d, gear: _e, night: _f, bets: _g, void: _h, stake: _i, called: _j, __proto__: _k, ...more } = o, ok = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0, n = (k: string, max: number) => (ok(o[k]) && o[k] ? { [k]: Math.min(max, Math.round(o[k] as number)) } : {}), two = (k: string) => { const x = o[k]; return Array.isArray(x) && x.length === 2 && x.every(ok) ? { [k]: [Math.round(x[0]), Math.round(x[1])] } : {}; }, s = o.stake as { den?: unknown; at?: unknown } | undefined;
  return { ...more, ...(Array.isArray(o.ran) && { ran: o.ran.filter(ok).map((x) => Math.min(now, x)).slice(-200) }), ...(Array.isArray(o.last) && { last: o.last.slice(-20).map((x) => (x ? 1 : 0)) }), ...n('name', NAME.most), ...n('day', 1e6), ...n('gear', GEAR.length), ...two('night'), ...two('bets'), ...n('void', now), ...n('called', 1e6), ...(s && ok(s.den) && s.den > 0 && { stake: { den: Math.min(1_000_000, Math.round(s.den)), at: ok(s.at) ? s.at : 0 } }) };
}

export interface StreetHost {
  now(): number; dice(): number; /** everybody whose browser is connected here */ here(): Player[]; player(id: string): Player | undefined; purse(id: string): Kept | undefined;
  tell(id: string, m: ServerMsg): void; note(id: string, text: string): void; touch(): void; pay(id: string, den: number, xp: number, what: string): void; earn(den: number, what: 'fines' | 'repairs'): void;
  /** the car they drive, if they do */ wheel(id: string): Car | undefined; car(n: number): Car; /** is there room for a car? */ room(car: number, x: number, y: number, a: number): boolean; /** puts this car there */ place(car: number, x: number, y: number, a: number): void; mend(car: number): void; /** back to where it belongs */ home(car: number): void;
  /** nobody looks at how fast they drive for so long */ peace(id: string, ms: number): void; /** busy with something else, or not free */ busy(id: string): string | null;
  next(id: string): { hours: number; cool?: number }; sentence(id: string, why: string, fine: number): void; sentenceAway(u: Kept, why: string, fine: number): void;
  /** the town's own patrol car */ send(id: string): boolean; gap(id: string): number | undefined; waits(on: boolean): void; off(id: string, ms: number): void;
  /** players on duty who have time */ officers(): Player[]; hunt(officer: string, id: string, ms: number): boolean; /** the chase of this officer after this one, while it lasts */ hunter(officer: string, id: string): { hold?: number; until?: number } | undefined; free(officer: string): void;
  count(what: string, n?: number): void; /** may this one bet? Not in the app: the stores count it as gambling */ bets(id: string): boolean;
}
interface Chase { /** an officer who is a player */ by?: string; /** officers were asked, until then */ asked?: number; from: number; hold: number; gone: number; hide: number; /** nobody counts until then */ free: number; stood: number; told: number }
interface Driver { id: string; u: Kept; name: string; car: number; stake: number; gate: number; /** the next one not sooner */ soon: number; s: number; crashes: number; /** where on the way it is decided whether somebody noticed */ look: number; looked?: true; at?: number; /** why they are not in it any more */ out?: string; chase?: Chase; pushed: number; heard: number; v: number; /** the line is down since; they went by themselves */ lost?: number; bye?: true; /** what they get once the police is gone */ won?: { den: number; place: number; pot: number }; settled?: true }
interface Ghost { name: string; color: number; side: number; /** where it drives now: it leaves room for real ones */ now: number; k: number; m: number; v: number; at?: number }
interface Bet { u: Kept; id: string; on: string; den: number; odds: number }
interface Race { i: number; c: number; trial: boolean; phase: 'wait' | 'count' | 'go' | 'over'; /** begins, began */ at: number; most: number; drivers: Driver[]; ghosts: Ghost[]; bets: Bet[]; ready: Set<string>; pace: number[] }

const round = (v: number) => Math.round(v * 100) / 100, far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y), WHY = 'Нелегална трка';
const COLORS = [colorOf('golf2', 3), colorOf('e92', 2), colorOf('astra', 4), colorOf('yugo', 1), colorOf('bmw3', 0), colorOf('punto', 5), colorOf('giulia', 1), colorOf('octavia', 2)];

export class StreetRaces {
  private races: Race[] = []; private came = new Map<string, number>(); /** who read the page, and with which sentence */ private read = new Map<string, { hours: number; at: number }>(); private alarms = new Map<string, string>(); private moved = new WeakMap<Kept, WeakMap<Kept, [number, number]>>(); private stepped = 0; private beat = 0;
  constructor(private h: StreetHost) {}
  private of(u: Kept): StreetKept { return ((u.law ??= {}).street ??= {}); }
  private find(id: string) { for (const r of this.races) { const d = r.drivers.find((q) => q.id === id && !q.settled && !q.out); if (d) return { r, d }; } }
  /** In a race, waiting for one, or with the police behind them. */
  racing(id: string) { return !!this.find(id); }
  /** The car stands on the line until the count is over, whatever a browser says. */
  held(id: string) { return this.find(id)?.r.phase === 'count'; }
  private lately(k: StreetKept) { const from = this.h.now() - 7 * DAY; return (k.ran ??= []).filter((t) => t > from).length; }
  private tonight(k: StreetKept) { return k.night?.[0] === nightOf(this.h.now()) ? k.night[1] : 0; }
  /** Fades by one a day. */
  private name(k: StreetKept) { const d = nightOf(this.h.now()), gone = k.day === undefined ? 0 : Math.max(0, d - k.day); k.day = d; return (k.name = Math.max(0, (k.name ?? 0) + gone * NAME.day)); }
  private fame(k: StreetKept, by: number) { k.name = Math.max(0, Math.min(NAME.most, this.name(k) + by)); }

  /* ---------- what people ask for ---------- */
  message(id: string, m: { do?: unknown; c?: unknown; i?: unknown; v?: unknown; id?: unknown; den?: unknown }) {
    const { h } = this, u = h.purse(id), p = h.player(id); if (!u || !p) return;
    switch (m.do) {
      case 'see': return this.page(id, u, p, m.i);
      case 'in': case 'try': return this.enters(id, u, p, m.c as number, m.i as number, m.v, m.do === 'try');
      case 'out': { const f = this.find(id); if (!f) return; if (f.r.phase === 'wait') { f.r.drivers = f.r.drivers.filter((d) => d !== f.d); h.tell(id, { t: 'race2', is: 'off', why: 'Се откажа. Влогот не е земен.' }); return this.waiting(f.r); } if (f.r.phase === 'go' && !f.d.chase) this.drops(f.r, f.d, 'Се откажа од трката'); return; }
      case 'go': { const f = this.find(id); if (f?.r.phase === 'wait') { f.r.ready.add(id); if (f.r.drivers.every((d) => f.r.ready.has(d.id))) f.r.at = Math.min(f.r.at, h.now()); } return; }
      case 'bet': return this.bets(id, u, p, m.id, m.den);
      case 'gear': {
        const k = this.of(u), n = k.gear ?? 0, g = GEAR[n]; if (!g || m.v !== n + 1) return; if (townLevel(u) < g[0]) return h.note(id, `Ова се отвора на ниво ${g[0]}.`); if (u.coins < g[1]) return h.note(id, `Чини ${g[1]} ден, а имаш ${u.coins}.`);
        k.gear = n + 1; h.pay(id, -g[1], 0, 'Дотерана кола'); h.earn(g[1], 'repairs'); h.touch(); return this.page(id, u, p, undefined);
      }
      case 'accept': return this.accepts(id);
    }
  }
  /** Why they cannot take part right now, or null. */
  private no(id: string, u: Kept): string | null {
    const c = this.h.wheel(id); if (levelOf(u.xp) < CLASSES[0][0]) return `Ова е од ниво ${CLASSES[0][0]}.`; if (!isNight(this.h.now())) return 'Се вози само од 20 до 4 часот.';
    const busy = this.h.busy(id); if (busy) return busy; if (!c || c.id === PATROL.id) return 'Дојди со брза кола.'; return engineOf(c.color).class === 'fast' ? null : 'Со ова возило не. Треба брза, како БМВ или Алфа.';
  }
  private page(id: string, u: Kept, p: Player, want: unknown) {
    const { h } = this, t = h.now(), k = this.of(u), all = this.name(k) >= NAME.choose, close = ROUTES.findIndex((r) => Math.hypot(r.gates[0][0] - p.x, r.gates[0][1] - p.y) < NEAR_START), i = all ? (ROUTES[want as number] ? (want as number) : close >= 0 ? close : venue(t)) : venue(t), r = ROUTES[i], next = h.next(id);
    const no = this.no(id, u) ?? undefined, chance = noticed({ street: r.street, crashes: 0, lately: this.lately(k), early: isEarly(t), officer: h.officers().length > 0, gear: k.gear ?? 0 }); this.read.set(id, { hours: next.hours, at: t });
    h.tell(id, { t: 'race2', is: 'page', now: t, night: isNight(t), i, ...(all && { all: true as const }), best: classFor(levelOf(u.xp)), ...next, chance, paid: this.tonight(k), name: k.name ?? 0, gear: k.gear ?? 0, ...(no && { no }), ...(Math.hypot(r.gates[0][0] - p.x, r.gates[0][1] - p.y) > NEAR_START && { far: true as const }) });
  }
  private enters(id: string, u: Kept, p: Player, c: number, i: number, hours: unknown, trial: boolean) {
    const { h } = this, t = h.now(), k = this.of(u), cls = CLASSES[c], r = ROUTES[i]; if (this.find(id) || !cls || !r) return; const no = this.no(id, u); if (no) return h.note(id, no);
    if (levelOf(u.xp) < cls[0]) return h.note(id, `Оваа класа е од ниво ${cls[0]}.`); if (i !== venue(t) && this.name(k) < NAME.choose) return this.page(id, u, p, i); if (Math.hypot(r.gates[0][0] - p.x, r.gates[0][1] - p.y) > NEAR_START) return h.note(id, `Стартот е на друго место: ${r.place}.`);
    if (!trial) {
      // Nobody drives for money who has not seen what it can cost, as it is right now
      const seen = this.read.get(id); if (!seen || t - seen.at > 10 * 60_000 || seen.hours !== h.next(id).hours || hours !== seen.hours) return this.page(id, u, p, i);
      if (u.coins < cls[1] + cls[3]) return h.note(id, `Влогот е ${cls[1]} ден, а казната може да биде ${cls[3]}. Имај барем ${cls[1] + cls[3]} ден.`); if (k.stake) return h.note(id, 'Прво да заврши она на што веќе вложи.');
    }
    const car = h.wheel(id)!, d: Driver = { id, u, name: p.name, car: car.id, stake: trial ? 0 : cls[1], gate: 1, soon: 0, s: 0, crashes: 0, look: r.metres * (0.4 + h.dice() * 0.4), pushed: -Infinity, heard: t, v: 0 };
    // One purse drives once, and nobody races against their own other window
    let race = this.races.find((q) => q.phase === 'wait' && q.i === i && q.c === c && q.trial === trial && !trial && q.drivers.length < FIELD && !q.drivers.some((o) => o.u === u) && !q.bets.some((b) => b.u === u));
    if (this.races.some((q) => q.drivers.some((o) => o.u === u && !o.settled && !o.out))) return; const [top, lat] = GHOST[c];
    if (!race) this.races.push((race = { i, c, trial, phase: 'wait', at: t + (trial ? 1500 : WAITS.alone), most: 0, drivers: [], ghosts: [], bets: [], ready: new Set(), pace: paceOf(r.line, top, lat) })); else race.at = Math.max(race.at, t + WAITS.more);
    race.drivers.push(d); this.waiting(race);
  }
  private offers(r: Race): Offer[] { return r.drivers.map((d) => { const l = this.of(d.u).last ?? []; return { id: d.id, name: d.name, odds: round(ODDS(l.filter(Boolean).length, l.length)) }; }); }
  /** Everybody at the line sees who is there, and may bet when they only watch. */
  private waiting(r: Race) {
    if (r.phase !== 'wait') return; const [x, y] = ROUTES[r.i].gates[0], left = Math.max(0, r.at - this.h.now()), m = { t: 'race2' as const, is: 'wait' as const, i: r.i, c: r.c, left, names: r.drivers.map((d) => d.name) };
    for (const d of r.drivers) this.h.tell(d.id, { ...m, mine: true, ...(r.trial && { trial: true as const }) }); if (r.trial) return;
    for (const p of this.h.here()) { const u = this.h.purse(p.id); if (!u || levelOf(u.xp) < CLASSES[0][0] || Math.hypot(p.x - x, p.y - y) > BET.near || r.drivers.some((d) => d.id === p.id || d.u === u)) continue; const b = r.bets.find((q) => q.u === u); this.h.tell(p.id, { ...m, mine: false, ...(this.h.bets(p.id) && { offers: this.offers(r) }), ...(b && { bet: r.drivers.find((d) => d.id === b.on)?.name ?? '' }) }); }
  }
  private bets(id: string, u: Kept, p: Player, on: unknown, den: unknown) {
    const { h } = this, t = h.now(), r = this.races.find((q) => q.phase === 'wait' && !q.trial && q.drivers.some((d) => d.id === on)), k = this.of(u); if (!r || !h.bets(id) || !BETS.includes(den as number) || levelOf(u.xp) < CLASSES[0][0]) return; const [x, y] = ROUTES[r.i].gates[0], night = nightOf(t), n = k.bets?.[0] === night ? k.bets[1] : 0;
    if (h.wheel(id)) return h.note(id, 'Кој вози, не се обложува.'); if (Math.hypot(p.x - x, p.y - y) > BET.near || r.drivers.some((d) => d.u === u) || k.stake) return; if (n >= BET.night) return h.note(id, `Најмногу ${BET.night} облози вечерва.`); if (u.coins < (den as number)) return h.note(id, `Имаш ${u.coins} ден.`);
    const o = this.offers(r).find((q) => q.id === on)!; k.bets = [night, n + 1]; k.stake = { den: den as number, at: t }; h.pay(id, -(den as number), 0, `Облог: ${o.name}`); r.bets.push({ u, id, on: o.id, den: den as number, odds: o.odds }); h.touch(); this.waiting(r);
  }

  /* ---------- the race ---------- */
  private begin(r: Race) {
    const { h } = this, t = h.now(), route = ROUTES[r.i], [, stake, , fine] = CLASSES[r.c];
    r.drivers = r.drivers.filter((d) => { const c = h.wheel(d.id), why = !c || c.id !== d.car || Math.hypot(c.x - route.gates[0][0], c.y - route.gates[0][1]) > NEAR_START + 5 ? 'Не беше на стартот.' : !r.trial && (d.u.coins < stake + fine || this.of(d.u).stake) ? 'Немаш доволно за влог и казна.' : ''; if (why) h.tell(d.id, { t: 'race2', is: 'off', why: `${why} Влогот не е земен.` }); return !why; });
    if (!r.drivers.length) return this.calls(r);
    // One after the other in two rows, wherever nothing is parked
    const used: { x: number; y: number }[] = [], first = spotOn(route.line, 0);
    const spots = Array.from({ length: 12 }, (_, n) => { const back = Math.floor(n / 2) * 6.5, side = (n % 2 ? 1 : -1) * 1.5; return { x: first.x - Math.sin(first.a) * back + Math.cos(first.a) * side, y: first.y + Math.cos(first.a) * back + Math.sin(first.a) * side, a: first.a }; });
    for (const d of r.drivers) {
      const s = spots.find((q) => used.every((o) => far(o, q) > 3.2) && h.room(d.car, q.x, q.y, q.a)) ?? { x: h.car(d.car).x, y: h.car(d.car).y, a: h.car(d.car).a }; used.push(s); h.place(d.car, s.x, s.y, s.a); d.heard = t;
      if (d.stake) { this.of(d.u).stake = { den: d.stake, at: t }; h.pay(d.id, -d.stake, 0, 'Влог за трка'); } h.peace(d.id, (route.metres / 6) * 1000 + CHASE.hot + COUNT);
    }
    const names = [...GHOSTS].sort(() => h.dice() - 0.5); r.ghosts = Array.from({ length: FIELD - r.drivers.length }, (_, n) => ({ name: names[n], color: COLORS[GHOSTS.indexOf(names[n])], side: route.wide * [-1, 1, 0][n % 3], now: route.wide * [-1, 1, 0][n % 3], k: 1 + (h.dice() * 2 - 1) * SPREAD, m: 7 + n * 6, v: 0 }));
    r.phase = 'count'; r.at = t + COUNT; r.most = (route.metres / 6) * 1000; h.count(`${r.trial ? 'try' : 'race'}:${r.c}`, r.drivers.length); for (const d of r.drivers) this.grid(r, d); h.touch();
  }
  private grid(r: Race, d: Driver) { const c = this.h.car(d.car); this.h.tell(d.id, { t: 'race2', is: 'grid', i: r.i, c: r.c, car: d.car, x: c.x, y: c.y, a: c.a, left: Math.max(0, r.phase === 'count' ? r.at - this.h.now() : 0), gate: d.gate, ghosts: r.ghosts.map((g) => [g.name, g.color]), names: r.drivers.filter((q) => q !== d).map((q) => q.name), ...(r.trial && { trial: true as const }) }); }
  /** Their car is here now. */
  drove(id: string, c: Car) {
    const f = this.find(id), t = this.h.now(); if (!f || f.d.car !== c.id) return; const { r, d } = f; d.heard = t; d.v = c.v; if (r.phase !== 'go' || d.at) return; const { gates, marks } = ROUTES[r.i], g = gates[d.gate], m = Math.hypot(g[0] - c.x, g[1] - c.y); d.s = Math.max(marks[d.gate - 1], marks[d.gate] - m);
    if (m > GATES.near || t < d.soon) return; const next = gates[d.gate + 1];
    if (next) { d.gate++; d.soon = t + (Math.max(0, Math.hypot(next[0] - g[0], next[1] - g[1]) - 2 * GATES.near) / GATES.most) * 1000; this.h.tell(id, { t: 'race2', is: 'gate', n: d.gate }); return; }
    d.at = t; d.s = marks[d.gate]; if (!d.looked) this.look(r, d); this.over(r);
  }
  /** This one ran into something, or somebody ran into them. */
  crashed(id: string, by?: string) {
    const f = this.find(id); if (!f) return; if (!by) { f.d.crashes++; return; } f.d.pushed = this.h.now(); const k = f.d.chase; if (!k || k.asked) return;
    k.hold = 0; k.free = this.h.now() + FAIR.extra; this.h.note(id, 'Некој те турна: полицијата запре. Имаш десет секунди.');
  }
  private place(r: Race, d: Driver) { return 1 + r.ghosts.filter((g) => (d.at ? g.at !== undefined && g.at < d.at : g.at !== undefined || g.m > d.s)).length + r.drivers.filter((q) => q !== d && !q.out && (d.at ? q.at !== undefined && q.at < d.at : q.at !== undefined || q.s > d.s)).length; }
  /** Out of the race: the stake is gone. */
  private drops(r: Race, d: Driver, why: string) {
    if (d.out || d.settled) return; d.out = why; d.settled = true; if (d.won?.pot) this.h.earn(d.won.pot, 'fines'); this.ends(d); this.h.off(d.id, 4000); const k = this.of(d.u); if (d.stake) { this.keep(d.u); this.h.count('lost', d.stake); } this.ran(k, d.stake > 0, 0); this.h.tell(d.id, { t: 'race2', is: 'over', place: 0, of: r.drivers.length + r.ghosts.length, den: 0, stake: d.stake, repairs: 0, ms: 0, out: why, ...(r.trial && { trial: true as const }) }); this.over(r);
  }
  private keep(u: Kept) { delete this.of(u).stake; this.h.touch(); }
  private ran(k: StreetKept, real: boolean, won: 0 | 1) { if (!real) return; const t = this.h.now(), night = nightOf(t); k.ran = [...(k.ran ?? []).filter((x) => x > t - 7 * DAY), t].slice(-200); k.last = [...(k.last ?? []), won].slice(-20); k.night = [night, (k.night?.[0] === night ? k.night[1] : 0) + 1]; }
  /** Gives the stake back: nobody is to blame. */
  private refund(d: { u: Kept; id: string; stake?: number }, why: string) { const s = this.of(d.u).stake; this.keep(d.u); if (s) { if (this.h.purse(d.id) === d.u) this.h.pay(d.id, s.den, 0, 'Влогот е назад'); else d.u.coins += s.den; } if ('stake' in d) d.stake = 0; this.h.tell(d.id, { t: 'race2', is: 'off', why }); }
  /** A race that never was. */
  private calls(r: Race) { for (const b of r.bets) this.refund(b, 'Трката се откажа. Облогот е назад.'); this.races = this.races.filter((q) => q !== r); }
  /** How much may go from one to the other today, as part of a race. */
  private passes(from: Kept, to: Kept, den: number) { const night = nightOf(this.h.now()); let m = this.moved.get(from); if (!m) this.moved.set(from, (m = new WeakMap())); const had = m.get(to), n = had?.[0] === night ? had[1] : 0, ok = Math.max(0, Math.min(den, TRANSFER - n)); m.set(to, [night, n + ok]); return ok; }
  /** When the last real one is home, everybody gets what is theirs. */
  private over(r: Race) {
    if (r.phase !== 'go' || r.drivers.some((d) => !d.at && !d.out)) return; r.phase = 'over'; const { h } = this, t = h.now(), n = r.drivers.length + r.ghosts.length, home = r.drivers.filter((d) => d.at && !d.out).map((d) => ({ d, place: this.place(r, d) })), first = home.find((q) => q.place === 1), second = n > 2 ? home.find((q) => q.place === 2) : undefined;
    if (!first && !r.trial) for (const d of r.drivers) if (d !== second?.d) h.earn(d.stake, 'fines');
    let pot = 0; if (first && !r.trial) for (const d of r.drivers) if (d !== first.d && d !== second?.d) { const ok = this.passes(d.u, first.d.u, d.stake), rest = d.stake - ok; pot += ok; if (rest) { if (h.purse(d.id) === d.u) h.pay(d.id, rest, 0, 'Дел од влогот е назад'); else d.u.coins += rest; } } const cut = Math.round(pot * HOUSE_CUT); h.earn(cut, 'fines');
    for (const { d, place } of home) {
      const k = this.of(d.u), paid = this.tonight(k), den = r.trial ? 0 : place === 1 ? d.stake + prizeOf(r.c, r.drivers.length, r.ghosts.length, paid) + pot - cut : d === second?.d ? d.stake : 0, repairs = r.trial ? 0 : Math.min(CLASSES[r.c][4], d.u.coins); this.ran(k, !r.trial, place === 1 ? 1 : 0); if (!r.trial) this.fame(k, place === 1 ? NAME.win : NAME.finish);
      if (repairs) { h.pay(d.id, -repairs, 0, 'Поправки по трката'); h.earn(repairs, 'repairs'); } if (!r.trial) { h.mend(d.car); h.count(`place:${place}`); } d.won = { den, place, pot: place === 1 && !r.trial ? pot - cut : 0 }; h.tell(d.id, { t: 'race2', is: 'over', place, of: n, den, stake: d.stake, repairs, ms: d.at! - r.at, ...(d.chase && { chased: true as const }), ...(r.trial && { trial: true as const }) }); if (!d.chase) this.gets(d);
    }
    for (const b of r.bets) { const on = r.drivers.find((d) => d.id === b.on), won = !!on && on === first?.d, den = won ? Math.round(b.den * b.odds) : 0; this.keep(b.u); if (den) { if (h.purse(b.id) === b.u) h.pay(b.id, den, 0, `Погоди: ${on!.name}`); else b.u.coins += den; } else h.note(b.id, 'Облогот не помина. Друг пат!'); } r.bets = []; h.touch(); void t;
  }
  /** The police is gone, or never came: now it is theirs. */
  private gets(d: Driver) { if (d.settled || !d.won) return; d.settled = true; if (d.stake) this.keep(d.u); if (d.won.den) { if (this.h.purse(d.id) === d.u) this.h.pay(d.id, d.won.den, 0, d.won.place === 1 ? 'Прво место' : 'Влогот е назад'); else d.u.coins += d.won.den; this.h.touch(); } this.h.peace(d.id, 15_000); }

  /* ---------- the police ---------- */
  /** Did somebody call them? Thrown once. */
  private look(r: Race, d: Driver) {
    d.looked = true; if (r.trial) return; const { h } = this, k = this.of(d.u), t = h.now(), on = h.officers().filter((p) => p.id !== d.id && h.purse(p.id) !== d.u), p = noticed({ street: ROUTES[r.i].street, crashes: d.crashes, lately: this.lately(k), early: isEarly(t), officer: on.length > 0, gear: k.gear ?? 0 });
    if (h.dice() >= p || r.drivers.filter((q) => q.chase).length >= 2) return; const c = h.wheel(d.id); if (!c) return; const close = on.filter((q) => far(q, c) < CHASE.sight); h.count('noticed');
    d.chase = { from: t, hold: 0, gone: 0, hide: 0, free: 0, stood: 0, told: 0, ...(close.length && { asked: t + CHASE.accept }) };
    if (!close.length) return this.town(d); const x = Math.round(c.x + (h.dice() - 0.5) * 120), y = Math.round(c.y + (h.dice() - 0.5) * 120); for (const q of close) { this.alarms.set(q.id, d.id); h.tell(q.id, { t: 'race2', is: 'alarm', x, y, left: CHASE.accept }); }
  }
  private town(d: Driver) { const k = d.chase!; delete k.asked; k.from = this.h.now(); if (!this.h.send(d.id)) { this.ends(d); return; } this.told(d, true); }
  private accepts(id: string) {
    const who = this.alarms.get(id), f = who ? this.find(who) : undefined, k = f?.d.chase; this.alarms.delete(id); if (!f || !k?.asked) return this.h.note(id, 'Предоцна, друг го зеде повикот.'); if (!this.h.hunt(id, f.d.id, CHASE.most)) return;
    delete k.asked; k.by = id; k.from = this.h.now(); this.told(f.d, true);
  }
  /** Stops counting; whatever drove after them goes home. */
  private ends(d: Driver) { const k = d.chase; if (!k) return; d.chase = undefined; if (k.by) this.h.free(k.by); for (const [o, who] of this.alarms) if (who === d.id) this.alarms.delete(o); }
  private away(r: Race, d: Driver, hid: boolean) { this.h.off(d.id, 9000); this.ends(d); this.h.count(hid ? 'hid' : 'away'); this.h.tell(d.id, { t: 'race2', is: 'away', den: d.won?.den ?? 0, ...(hid && { hid: true as const }) }); if (r.phase === 'over') this.gets(d); }
  /** They have them. Only ever the one at the wheel. */
  private caught(r: Race, d: Driver, away = false) {
    const { h } = this, k = this.of(d.u), fine = CLASSES[r.c][3]; this.h.off(d.id, 9000); this.ends(d); this.keep(d.u); if (!d.won) this.ran(k, true, 0); this.fame(k, NAME.caught); h.earn(d.stake + (d.won?.pot ?? 0), 'fines'); h.count('caught'); d.out = 'Те фатија'; d.settled = true; const car = d.car;
    if (away) h.sentenceAway(d.u, WHY, fine); else { h.tell(d.id, { t: 'race2', is: 'over', place: 0, of: r.drivers.length + r.ghosts.length, den: 0, stake: d.stake, repairs: 0, ms: 0, out: 'Те фатија' }); h.sentence(d.id, WHY, fine); } d.stake = 0; h.home(car); this.over(r);
  }
  /** A player on patrol caught this one: how many minutes that is worth, once a day for the same two. */
  serious(id: string, officer: string): number | undefined {
    const f = this.find(id); if (f?.d.chase?.by !== officer) return undefined; const { h } = this, u = h.purse(officer), day = nightOf(h.now()), key = `${day} ${officer} ${id}`, again = this.paid.has(key); for (const k of this.paid) if (!k.startsWith(`${day} `)) this.paid.delete(k); this.paid.add(key);
    delete f.d.chase.by; this.caught(f.r, f.d); if (u && !again) h.pay(officer, Math.round(CLASSES[f.r.c][3] * OFFICER.part), 0, 'Награда за фаќање'); return again ? 0 : OFFICER.min;
  }
  private paid = new Set<string>();
  private told(d: Driver, began = false) {
    const k = d.chase!, t = this.h.now(), o = k.by ? this.h.player(k.by) : undefined, c = this.h.car(d.car), gap = o ? far(o, c) : this.h.gap(d.id) ?? 0; k.told = t;
    this.h.tell(d.id, { t: 'race2', is: 'chase', gap: Math.round(gap), hold: round(Math.min(1, k.hold / CHASE.hold)), gone: round(Math.min(1, k.gone / CHASE.awayFor)), left: Math.max(0, k.from + CHASE.most - t), ...(k.hide && { hide: round(Math.min(1, k.hide / CHASE.hide)) }), ...(o && { by: o.name }), ...(k.free > t && { free: true as const }), ...(began && { began: true as const }) });
  }
  private chases(r: Race, d: Driver, ms: number) {
    const { h } = this, k = d.chase!, t = h.now(), c = h.wheel(d.id), at = h.car(d.car); if (k.asked) { if (t >= k.asked) this.town(d); return; }
    const hunt = k.by ? h.hunter(k.by, d.id) : undefined, o = k.by ? h.player(k.by) : undefined; if (k.by && (!hunt || !o)) { k.by = undefined; return this.away(r, d, false); }
    // The line hangs: nobody counts, and nobody comes closer
    const still = d.lost !== undefined || !h.player(d.id) || (t - d.heard > 1500 && Math.abs(d.v) > 1) || k.free > t; if (still) { k.from += ms; if (hunt) { hunt.hold = 0; hunt.until = (hunt.until ?? t) + ms; } else h.waits(true); if (k.free > t && t - k.told > 400) this.told(d); return; }
    const gap = o ? far(o, at) : h.gap(d.id); if (gap === undefined) return this.away(r, d, false);
    if (!c || c.id !== d.car) return gap < CHASE.foot ? this.caught(r, d) : this.away(r, d, false); // out of the car
    const slow = Math.abs(c.v) < 0.4, hide = slow && HIDES.some(([x, y]) => Math.hypot(x + OX - c.x, y + OY - c.y) < HIDE_NEAR); if (hide && (k.hide > 0 || gap > CHASE.hideFar)) { k.hide += ms; if (!hunt) h.waits(true); else if (gap < CHASE.hideFar / 2) k.hide = 0; if (k.hide >= CHASE.hide) return this.away(r, d, true); if (!hunt || k.hide) { if (t - k.told > 400) this.told(d); return; } } else { k.hide = 0; if (!hunt) h.waits(false); }
    k.hold = hunt ? hunt.hold ?? 0 : Math.max(0, k.hold + (gap < CHASE.near ? ms : -ms / 3)); k.stood = slow && gap < CHASE.foot ? k.stood + ms : 0; if (gap > CHASE.away * (hunt ? 1.8 : 1) && t - k.from > CHASE.least) k.gone += ms;
    if (!hunt && (k.hold >= CHASE.hold || k.stood >= CHASE.stands)) return this.caught(r, d); if (k.gone >= CHASE.awayFor || (!hunt && t - k.from > CHASE.most)) return this.away(r, d, false); if (t - k.told > 250) this.told(d);
  }

  /* ---------- coming and going ---------- */
  /** The connection is gone, or they closed the page themselves. */
  left(id: string, bye: boolean) {
    this.came.delete(id); this.read.delete(id); this.alarms.delete(id); const f = this.find(id); if (!f) return; const { r, d } = f; if (r.phase === 'wait') { r.drivers = r.drivers.filter((q) => q !== d); return this.waiting(r); }
    d.lost ??= this.h.now(); if (bye) d.bye = true;
  }
  back(id: string): void {
    const { h } = this, u = h.purse(id), t = h.now(); if (!this.came.has(id)) this.came.set(id, t); if (!u) return; const f = this.find(id); if (f && f.d.u === u && f.d.lost !== undefined && t - f.d.lost > FAIR.wait) { this.gone(f.r, f.d); return this.back(id); } if (f && f.d.u === u) { f.d.lost = f.d.bye = undefined; f.d.heard = t + 3000; f.d.v = 0; if (f.r.phase !== 'wait') this.grid(f.r, f.d); return; }
    // Money that was out when the town had to start again
    const s = u.law?.street?.stake; if (s && !this.races.some((r) => r.bets.some((b) => b.u === u) || r.drivers.some((d) => d.u === u && !d.settled && !d.out))) { this.keep(u); h.pay(id, s.den, 0, 'Влогот е назад'); h.note(id, `Трката не заврши. Влогот од ${s.den} ден е назад.`); }
  }
  /** Not back in time. Once a week nobody loses anything; never prison for a line that broke. */
  private gone(r: Race, d: Driver) {
    const k = this.of(d.u), t = this.h.now(); if (d.chase && d.bye) return this.caught(r, d, true); d.chase = undefined; this.h.off(d.id, 0);
    if (!d.bye && t - (k.void ?? -Infinity) > FAIR.voids * DAY) { k.void = t; if (d.won) return this.gets(d); d.out = 'Врската се прекина'; d.settled = true; this.refund(d, 'Врската се прекина. Влогот е назад.'); return this.over(r); } this.drops(r, d, 'Не се врати навреме');
  }

  /** Several times a second. */
  step() {
    const { h } = this, t = h.now(), ms = Math.min(400, t - this.stepped), dt = ms / 1000; this.stepped = t; if (t - this.beat > 5000) { this.beat = t; this.invites(); } if (!this.races.length || ms <= 0) return;
    for (const r of [...this.races]) {
      if (r.phase === 'wait') { const n = r.drivers.length, [x, y] = ROUTES[r.i].gates[0]; r.drivers = r.drivers.filter((d) => { const c = h.wheel(d.id), ok = c?.id === d.car && Math.hypot(c.x - x, c.y - y) <= NEAR_START + 5; if (!ok) h.tell(d.id, { t: 'race2', is: 'off', why: 'Замина од стартот. Влогот не е земен.' }); return ok; }); if (!r.drivers.length) this.calls(r); else if (t >= r.at) this.begin(r); else if (n !== r.drivers.length || t % 2000 < ms) this.waiting(r); continue; }
      if (r.phase === 'count') { if (t < r.at) { this.ghosts(r, ROUTES[r.i], 0, t); continue; } r.phase = 'go'; r.at = t; for (const d of r.drivers) d.heard = t; }
      const route = ROUTES[r.i];
      for (const d of r.drivers) {
        if (d.out || d.settled) continue; if (d.lost !== undefined) { if (t - d.lost > FAIR.wait) { this.gone(r, d); continue; } } else if (t > d.heard && !d.chase && !d.at && h.wheel(d.id)?.id !== d.car) { this.drops(r, d, 'Излезе од колата'); continue; }
        if (!d.looked && d.s >= d.look && d.lost === undefined) this.look(r, d); if (d.chase) this.chases(r, d, ms);
      }
      if (r.phase === 'go') { this.ghosts(r, route, dt, t); if (t - r.at > r.most) for (const d of r.drivers) if (!d.at && !d.out && !d.chase) this.drops(r, d, 'Времето истече'); }
      if (r.phase === 'over' && !r.drivers.some((d) => d.chase)) { for (const d of r.drivers) this.gets(d); this.races = this.races.filter((q) => q !== r); }
    }
  }
  private ghosts(r: Race, route: Route, dt: number, t: number) {
    const best = Math.max(0, ...r.drivers.filter((d) => !d.out).map((d) => d.s)), n = r.drivers.length + r.ghosts.length;
    for (const g of r.ghosts) {
      if (g.at !== undefined) continue; const want = r.pace[Math.max(1, Math.min(r.pace.length - 1, Math.floor(Math.max(0, g.m)) + 1))] * g.k * (1 + ELASTIC.by * Math.max(-1, Math.min(1, (best - g.m) / ELASTIC.over)));
      { const c = r.drivers.map((d) => ({ d, c: this.h.car(d.car) })).filter(({ d }) => !d.out && !d.at && Math.abs(d.s - g.m) < 22).map(({ c }) => { const s = spotOn(route.line, g.m), dx = c.x - s.x, dy = c.y - s.y; return { along: dx * Math.sin(s.a) - dy * Math.cos(s.a), side: dx * Math.cos(s.a) + dy * Math.sin(s.a) }; }).filter((q) => Math.abs(q.along) < 16).sort((p, q) => Math.abs(p.along) - Math.abs(q.along))[0], to = !c || Math.abs(c.side - g.side) > 2.3 ? g.side : c.side + (c.side > 0 ? -2.4 : 2.4); g.now += Math.max(-4 * dt, Math.min(4 * dt, to - g.now)); }
      g.v = want > g.v ? Math.min(want, g.v + 5 * dt) : Math.max(want, g.v - 9 * dt); g.m += Math.max(g.v, 0.5) * dt; if (g.m >= route.metres) { g.m = route.metres; g.v = 0; g.at = t; }
    }
    const at = r.ghosts.map((g): [number, number, number, number] => { const s = spotOn(route.line, g.m, g.now); return [round(s.x), round(s.y), Math.round(s.a * 1000) / 1000, round(g.v)]; });
    for (const d of r.drivers) if (d.lost === undefined && !d.out) this.h.tell(d.id, { t: 'race2', is: 'cars', at: t, g: at, place: this.place(r, d), of: n });
    const seen = new Set(r.drivers.map((d) => d.id)); for (const p of this.h.here()) if (!seen.has(p.id) && at.some(([x, y]) => Math.hypot(x - p.x, y - p.y) < 160)) this.h.tell(p.id, { t: 'race2', is: 'cars', at: t, g: at, ghosts: r.ghosts.map((g) => [g.name, g.color]) });
  }
  /** Once an evening, to whoever is here for a while and may drive. */
  private invites() {
    const { h } = this, t = h.now(); if (!isNight(t)) return; for (const p of h.here()) { const u = h.purse(p.id), from = this.came.get(p.id); if (!from) { this.came.set(p.id, t); continue; } if (!u || t - from < 5 * 60_000 || levelOf(u.xp) < CLASSES[0][0] || h.busy(p.id)) continue; const k = this.of(u), night = nightOf(t); if (k.called === night) continue; k.called = night; h.touch(); h.tell(p.id, { t: 'race2', is: 'call', i: venue(t) }); }
  }
}
