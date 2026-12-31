/** Trips to Пониква and back, who has a sledge there, and the best times on the slope. */
import type { Player } from '../shared/protocol.js';
import { SPAWN } from '../shared/world.js';
import { BAYS, crossed, FARE, FAST, FINISH, inHut, LIFT, PAID, PRIZE, PX, PY, RACK, ROAD_DOWN, ROAD_UP, SEASON_OFF, snowy, START, TOWN_END, tripAt, up, type By, type PonikvaTold } from '../shared/ponikva.js';

type Dir = 0 | 1 | 2 | 3;
export interface Best { ms: number; name: string }
export interface Slope { /** the day of the last paid runs, and how many */ day?: number; n?: number; /** best time, ms */ ms?: number }
export interface Host {
  now(): number; here(): Player[]; mine(id: string): Player | undefined; purse(id: string): { coins: number; sled?: Slope } | undefined; /** has work, dances, is chased: no time for a trip; says why */ busy(id: string): string | undefined;
  changed(id: string): void; note(id: string, text: string): void; tell(id: string, m: PonikvaTold): void; near(p: Player, m: PonikvaTold): void; pay(id: string, den: number, xp: number, what: string): void; touch(): void; warm(id: string): void;
  /** puts somebody on foot there */ put(id: string, x: number, y: number, d: Dir): void; cars(): { id: number; x: number; y: number; v: number }[]; /** a car with everybody in it */ drive(car: number, x: number, y: number, a: number): void; /** may this car leave the town? */ mayLeave(car: number): boolean;
}
interface Run { from: number; at: number; x: number; y: number }
export class Ponikva {
  dirty = false; top: Best | null = null; private runs = new Map<string, Run>(); private last = new Map<string, { x: number; y: number; t: number }>(); private warmed = 0; private seat = 0;
  constructor(private h: Host) {}
  load(v: unknown) { const q = v as Best | null; if (q && typeof q === 'object' && Number.isFinite(q.ms) && q.ms > 5000 && typeof q.name === 'string') this.top = { ms: Math.round(q.ms), name: q.name.slice(0, 24) }; }
  save() { this.dirty = false; return this.top; }
  /** Whoever deleted their account: the record stays, the name goes. */
  unname(name: string) { if (this.top?.name === name) { this.top.name = 'Некој'; this.dirty = true; } }

  /* ---------- there and back ---------- */
  trip(id: string, m: { by?: unknown; home?: unknown }) {
    const { h } = this, p = h.mine(id), by = m.by as By, home = m.home === true, k = h.purse(id); if (!p || !Object.hasOwn(FARE, String(by)) || p.asleep || p.table !== null || up(p.x) !== home) return;
    if (!home && !snowy(h.now())) return h.note(id, SEASON_OFF);
    const why = h.busy(id); if (why) return h.note(id, why);
    if (by === 'car') {
      if (p.car == null || p.carSeat !== 0 || !tripAt('car', p.x, p.y)) return; const c = h.cars()[p.car]; if (!c || Math.abs(c.v) > 2.5) return; if (!h.mayLeave(c.id)) return h.note(id, 'Со ова возило не може на Пониква');
      const free = (x: number, y: number) => !h.cars().some((o) => o.id !== c.id && Math.hypot(o.x - x, o.y - y) < 2.7), all = h.here().filter((q) => q.car === c.id);
      let to: [number, number, number] | undefined; if (home) for (let i = 0; i < 5 && !to; i++) { const y = TOWN_END.y + 2 + i * 6; if (free(TOWN_END.x, y)) to = [TOWN_END.x, y, Math.PI]; } else { const b = BAYS.find(([x, y]) => free(x + PX, y + PY)); if (b) to = [b[0] + PX, b[1] + PY, b[2]]; }
      if (!to) return h.note(id, home ? 'Патот во градот е зафатен. Почекај малку' : 'Паркингот на Пониква е полн. Дојди со автобус!');
      for (const q of all) this.off(q.id); h.drive(c.id, ...to); for (const q of all) h.tell(q.id, { t: 'trip', x: to[0], y: to[1], d: 0, by, home, car: [c.id, ...to] }); return;
    }
    if (p.car != null || !tripAt(by, p.x, p.y) || !k) return; const den = FARE[by]; if (k.coins < den) return h.note(id, `Чини ${den} ден, а имаш ${k.coins}`);
    this.off(id); const [x, y] = home ? (by === 'taxi' ? [SPAWN.x, SPAWN.y] : ROAD_DOWN) : ROAD_UP(this.seat++); h.pay(id, -den, 0, home ? 'Пат до Кочани' : 'Пат до Пониква'); h.put(id, x, y, 0); h.tell(id, { t: 'trip', x, y, d: 0, by, home });
  }

  /* ---------- on the slope ---------- */
  private set(p: Player, sled: Player['sled'], on?: string) { if (p.sled === sled && p.on === on) return; p.sled = sled; p.on = on; if (sled !== 2) this.runs.delete(p.id); this.h.changed(p.id); }
  /** Lets go of the sledge, and whoever sat behind gets up. */
  off(id: string) { const p = this.h.mine(id); this.runs.delete(id); this.last.delete(id); if (p?.sled) this.set(p, undefined); this.shed(id); }
  private shed(id: string) { for (const q of this.h.here()) if (q.sled === 4 && q.on === id) this.set(q, undefined); }
  sled(id: string, m: { do?: unknown; who?: unknown; ms?: unknown }) {
    const { h } = this, p = h.mine(id); if (!p || !up(p.x) || p.asleep || p.table !== null || p.car != null) return; const by = (x: number, y: number, r: number) => Math.hypot(p.x - PX - x, p.y - PY - y) < r;
    switch (m.do) {
      case 'take': if (p.sled || !by(...RACK, 3.6)) return; if (p.drink !== null || p.leash) return h.note(id, 'За санката ти требаат слободни раце'); p.hand = 0; return this.set(p, 1);
      case 'leave': return this.off(id);
      case 'ride': if (p.sled === 1) this.set(p, 2); return;
      case 'pull': if (p.sled === 2 || p.sled === 3) { this.shed(id); this.set(p, 1); } else if (p.sled === 4) this.set(p, undefined); return;
      case 'lift': if (p.sled === 1 && by(...LIFT[0], 5.5)) this.set(p, 3); return;
      case 'behind': { const q = typeof m.who === 'string' ? h.mine(m.who) : undefined; if (p.sled || !q || q.id === id || q.sled !== 2 || Math.hypot(q.x - p.x, q.y - p.y) > 4 || h.here().some((o) => o.sled === 4 && o.on === q.id) || p.drink !== null || p.leash) return; p.hand = 0; return this.set(p, 4, q.id); }
      case 'done': return this.done(p, m.ms);
    }
  }
  /** A step of somebody on a sledge. */
  moved(p: Player) {
    if (p.sled !== 2) return; const t = this.h.now(), w = this.last.get(p.id), r = this.runs.get(p.id); this.last.set(p.id, { x: p.x, y: p.y, t }); if (!w) return;
    if (r && (Math.hypot(p.x - w.x, p.y - w.y) > 9 + (FAST + 6) * Math.min(1, (t - w.t) / 1000) || t - r.from > 180_000)) this.runs.delete(p.id);
    if (crossed(START, p.x, w.y, p.y)) this.runs.set(p.id, { from: t, at: 0, x: p.x, y: p.y }); else if (r && !r.at && crossed(FINISH, p.x, w.y, p.y)) r.at = t;
  }
  private done(p: Player, ms: unknown) {
    const { h } = this, r = this.runs.get(p.id), t = h.now(); if (!r || !r.at || t - r.at > 5000 || typeof ms !== 'number' || !Number.isFinite(ms)) return; this.runs.delete(p.id);
    const own = r.at - r.from; if (Math.abs(own - ms) > 1200 || ms < 11_000) return; ms = Math.round(ms); const time = ms as number, record = !this.top || time < this.top.ms, k = h.purse(p.id), best = !!k && (!k.sled?.ms || time < k.sled.ms), other = h.here().find((q) => q.sled === 4 && q.on === p.id);
    if (record) { this.top = { ms: time, name: p.name }; this.dirty = true; } if (k && best) { k.sled = { ...k.sled, ms: time }; h.touch(); }
    h.near(p, { t: 'sledged', id: p.id, name: p.name, ms: time, ...(best && { best }), ...(record && { record }), ...(this.top && { top: this.top }) });
    const day = Math.floor(t / 86_400_000), [den, xp] = PRIZE(time); for (const q of [p, other]) { const u = q && h.purse(q.id); if (!q || !u) continue; const n = u.sled?.day === day ? u.sled.n ?? 0 : 0; if (n >= PAID) { h.pay(q.id, 0, 3, 'Санкање'); continue; } u.sled = { ...u.sled, day, n: n + 1 }; h.pay(q.id, den + (other ? 5 : 0), xp, other ? 'Санкање во двајца' : 'Санкање'); }
  }
  step() {
    const t = this.h.now(); let all: Player[] | undefined;
    for (const p of (all = this.h.here())) { if (!p.sled) continue; const q = p.sled === 4 ? all.find((o) => o.id === p.on) : undefined; if (!up(p.x) || p.asleep || p.table !== null || p.car != null || p.drink !== null || p.hand || p.leash || (p.sled === 4 && q?.sled !== 2)) this.off(p.id); }
    if (t - this.warmed > 10_000) { this.warmed = t; for (const p of all) if (!p.asleep && up(p.x) && inHut(p.x, p.y)) this.h.warm(p.id); }
  }
  gone(id: string) { this.runs.delete(id); this.last.delete(id); this.shed(id); }
}
