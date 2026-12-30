/** The barber's: people of the town, and players who said yes to exactly this hair. Nobody's look changes in any other way, and the old one can always come back. */
import { BACK, barbered, BEARDS, cleanHair, COLOURS, cutsFor, GROWN, hairOf, JOKES, mayCut, REAL, REMEMBER, sameHair, seenFor, SPEED, STYLES, withHair, WORTH, ZONES, type BarberTask, type Cut, type Hair } from '../shared/barber.js';
import type { Grade } from '../shared/careers.js';
import { HAIR_COLOR, isGirl, LOOK_SIZES, type Look } from '../shared/look.js';
import { girlName } from '../shared/names.js';
import { inShop, SHOPS } from '../shared/trade.js';
import { Bench, type Desk, type Guild } from './trades.js';

export interface HairKept { /** before the barber touched it */ old: Hair; until: number }
export function cleanHairKept(v: unknown): HairKept | undefined {
  const o = v as { old?: unknown; until?: unknown } | undefined, old = cleanHair(o?.old); return typeof o === 'object' && o && old && typeof o.until === 'number' && Number.isFinite(o.until) && o.until > 0 ? { old, until: Math.min(o.until, 1e15) } : undefined;
}
interface Guest { hair: Hair; by: string; gone?: number }
type Task = BarberTask & { /** the clipper runs since then */ t0?: number; hides?: number; wrong: number; hair?: Hair };
type D = Desk<BarberTask>;
const AWAY = 8000;

export class Barber extends Bench<'barber'> {
  /** Who sits or waits for whom. */
  private guests = new Map<string, Guest>();
  constructor(h: Guild) { super(h, 'barber'); }

  /* ---------- customers ---------- */
  protected next(id: string) {
    const rank = this.rank(id), g = [...this.guests].find(([, q]) => q.by === id), p = g && this.h.mine(g[0]);
    if (g && p) {
      const [who, { hair }] = g, now = hairOf(p.look), cuts = cutsFor(hair[0], !!now[2] && !hair[2]);
      return { who: p.name, real: who, min: WORTH.real, task: this.task(p.look, cuts, rank, { style: hair[0], hair, ...(hair[1] !== now[1] && { dye: hair[1] }) }) };
    }
    const who = this.someone(), look = LOOK_SIZES.map((n) => Math.floor(this.h.dice() * n) % n) as Look; look[7] = girlName(who) ? 1 + (look[7] % 3) : 0; look[1] = this.pick([1, 5, 7]); if (rank >= BEARDS && !isGirl(look)) look[5] = 1; if (isGirl(look)) look[5] = 0;
    const zones = look[5] && rank >= BEARDS ? [this.pick([0, 2]), 1, 3] : rank >= REMEMBER ? [0, 1, 2] : [0, 1], to = [[2, 5], [4, 8], [1, 4], [0, 3]], cuts: Cut[] = this.shuffled(zones).map((z) => ({ z, to: to[z][0] + Math.floor(this.h.dice() * (to[z][1] - to[z][0] + 1)) % (to[z][1] - to[z][0] + 1) }));
    const dye = rank >= COLOURS && this.h.dice() < 0.5 ? this.pick(HAIR_COLOR.map((_, i) => i).filter((i) => i !== look[2])) : undefined;
    return { who, min: rank >= REMEMBER ? WORTH.full : WORTH.easy, task: this.task(look, cuts, rank, dye === undefined ? {} : { dye }) };
  }
  private task(look: Look, cuts: Cut[], rank: number, more: Partial<Task>): Task { return { look: [...look] as Look, cuts, joke: Math.floor(this.h.dice() * JOKES.length) % JOKES.length, at: -1, len: ZONES.map(() => GROWN), slips: 0, wrong: 0, ...(seenFor(rank) && { hides: seenFor(rank) }), ...more }; }
  protected began(d: D) { const k = d.task as Task; if (k.hides !== undefined) k.hides += this.h.now(); }
  protected view(d: D): BarberTask {
    const { t0, hides, wrong: _w, hair: _h, ...k } = d.task as Task, t = this.h.now(), len = [...k.len]; if (t0 !== undefined) len[k.cuts[k.at].z] = this.left(k, (t - t0) / 1000);
    return { ...k, len, ...(hides !== undefined && { seen: Math.max(0, hides - t) }), ...(t0 !== undefined && { cutting: t - t0 }) };
  }

  /* ---------- the clipper ---------- */
  private left(k: BarberTask, s: number) { return Math.max(0, Math.round((k.len[k.cuts[k.at].z] - s * SPEED) * 100) / 100); }
  private stop(d: D, s?: unknown) { const k = d.task as Task; if (k.t0 === undefined) return; k.len[k.cuts[k.at].z] = this.left(k, s === undefined ? (this.h.now() - k.t0) / 1000 : this.seconds(d, k.t0, s)); k.t0 = undefined; }
  /** Every place was cut. */
  private through(k: Task) { return k.at === k.cuts.length - 1 && k.len[k.cuts[k.at].z] < GROWN; }
  protected press(id: string, d: D, m: { do?: unknown; i?: unknown; s?: unknown }) {
    const k = d.task as Task, t = this.h.now();
    if (m.do === 'down' && Number.isInteger(m.i) && k.t0 === undefined) {
      const z = m.i as number, now = k.cuts[k.at], after = k.cuts[k.at + 1]; if (!ZONES[z] || (z === 3 && !k.look[5])) return; d.begun = true;
      if (now?.z !== z) { if (after?.z === z && (!now || k.len[now.z] < GROWN)) k.at++; else { k.slips++; return this.tell(id); } } k.t0 = t; return this.tell(id, true);
    }
    if (m.do === 'up') { this.stop(d, m.s); return this.tell(id); }
    if (m.do === 'peek' && k.hides !== undefined && t > k.hides) { k.hides = t + 3000; k.peeked = true; return this.tell(id); }
    if (m.do === 'dye' && k.dye !== undefined && this.through(k) && Number.isInteger(m.i) && HAIR_COLOR[m.i as number]) { this.stop(d); if (m.i !== k.dye) { k.wrong++; if (k.wrong < 2) return this.tell(id); } return this.ready(id, d); }
    if (m.do === 'done' && k.dye === undefined && this.through(k)) { this.stop(d); return this.ready(id, d); }
    this.tell(id);
  }
  private ready(id: string, d: D) { const k = d.task as Task, { g, why } = barbered(k, k.wrong); this.finish(id, d, g, why); }
  /** A clipper that nobody lets go cuts until there is nothing left. */
  protected runs(_id: string, d: D) { const k = d.task as Task; if (k.t0 !== undefined && this.left(k, (this.h.now() - k.t0) / 1000) <= 0 && this.h.now() - k.t0 > (GROWN / SPEED) * 1000 + 700) this.stop(d); }

  /* ---------- real people ---------- */
  protected waiting(id: string) { return [...this.guests.values()].some((q) => q.by === id); }
  protected stays(d: D) { return this.guests.has(d.real!); }
  protected settled(id: string, d: D, g: Grade) {
    const who = d.real, k = d.task as Task, by = this.h.mine(id)?.name ?? ''; if (!who || !this.guests.delete(who)) return; this.h.tell(who, { t: 'trade', served: null });
    if (g > 2) return this.note(who, `${by} не успеа овој пат. Косата ти остана иста, а капата е на сметка на куќата.`);
    this.wears(who, k.hair!); this.note(who, `${g === 2 ? 'Малку накриво, ама ќе порасне.' : g ? 'Нова фризура! Ти стои.' : 'Одлична фризура! Вреди и за слика.'} Старата можеш да ја вратиш 7 дена, бесплатно.`);
  }
  protected dropped(d: D) { if (d.real && this.guests.delete(d.real)) { this.h.tell(d.real, { t: 'trade', served: null }); if (this.h.mine(d.real)) this.note(d.real, 'Шишањето прекина. Косата ти остана иста.'); } }
  /** The only place where a look changes: they said yes to this. The parts nobody touches stay as they are. */
  private wears(id: string, hair: Hair) {
    const p = this.h.mine(id), u = this.h.purse(id), t = this.h.now(); if (!p || !u || !mayCut(p.look)) return; const was = hairOf(p.look), now = hairOf(withHair(p.look, hair)); if (sameHair(was, now)) return;
    if (!u.hair || u.hair.until <= t) u.hair = { old: was, until: 0 }; u.hair.until = t + BACK; if (sameHair(u.hair.old, now)) delete u.hair; this.h.touch(); this.h.hair(id, now); this.told(id, now);
  }
  told(id: string, hair?: Hair) { const u = this.h.purse(id), left = (u?.hair?.until ?? 0) - this.h.now(); this.h.tell(id, { t: 'trade', ...(hair && { hair }), old: Math.max(0, left) }); }
  /** This hair, please: that is the yes, for this and nothing else. */
  want(id: string, o: unknown) {
    const { h } = this, p = h.mine(id), hair = cleanHair(o), t = h.now(); if (!p || !hair || !h.purse(id) || p.table !== null || p.car != null || p.asleep || !inShop('barber', p, SHOPS.barber.leaves)) return;
    if (this.on(id) || h.busy(id)) return this.note(id, 'Прво заврши го тоа што го правиш'); if (this.guests.has(id)) return this.note(id, 'Веќе си на ред. Уште малку!'); if (!mayCut(p.look)) return this.note(id, 'Ваква фризура не се допира. Вака си легенда!');
    const was = hairOf(p.look), now = hairOf(withHair(p.look, hair)); if (!STYLES.includes(now[0]) && now[0] !== was[0]) return; if (now[2] > was[2]) return this.note(id, 'Брада не се лепи. Таа мора сама да порасне.'); if (sameHair(was, now)) return this.note(id, 'Токму таква фризура веќе имаш.');
    const dyed = now[1] !== was[1], by = this.free(id, dyed ? COLOURS : REAL).find((q) => ![...this.guests.values()].some((g) => g.by === q));
    if (by) {
      this.guests.set(id, { hair: now, by }); h.tell(id, { t: 'trade', served: { c: 'barber', by: h.mine(by)!.name } }); this.note(by, `${p.name} седнува на столот. Те чека вистинска муштерија!`); const d = this.desks.get(by)!; if (d.until !== undefined) d.until = Math.min(d.until, t + 1500); return;
    }
    if (dyed) return this.note(id, `Боја прави само играч со звање ${COLOURS} или повисоко. Моментално нема таков тука.`);
    this.wears(id, now); this.note(id, `${SHOPS.barber.boss.name}: „Готово! Куќата части.“ Старата фризура можеш да ја вратиш 7 дена.`);
  }
  no(id: string) { const g = this.guests.get(id); if (!g) return; this.guests.delete(id); this.h.tell(id, { t: 'trade', served: null }); const d = this.desks.get(g.by); if (d?.real === id) this.cancel(g.by, `${d.who} се премисли. Не е до тебе!`); }
  /** The old hair, exactly as it was, from anywhere. */
  old(id: string) {
    const p = this.h.mine(id), u = this.h.purse(id), k = u?.hair; if (!p || !u || !k || this.guests.has(id) || !mayCut(p.look)) return; if (k.until <= this.h.now()) { delete u.hair; this.h.touch(); this.told(id); return this.note(id, 'Поминаа 7 дена. Сега старата можеш да ја добиеш само со шишање.'); }
    delete u.hair; this.h.touch(); this.h.hair(id, k.old); this.told(id, k.old); this.note(id, 'Старата фризура се врати. Како ништо да не било!');
  }
  back(id: string) { super.back(id); const g = this.guests.get(id), u = this.h.purse(id); if (g) this.h.tell(id, { t: 'trade', served: { c: 'barber', by: this.h.mine(g.by)?.name ?? '' } }); if (u?.hair) this.told(id); }
  step() {
    const t = this.h.now(); for (const [id, g] of [...this.guests]) {
      const p = this.h.mine(id); if (!p) { g.gone ??= t; if (t - g.gone > AWAY) this.no(id); continue; } g.gone = undefined;
      if (!this.desks.has(g.by) || p.car != null || p.asleep || this.h.busy(id) || !inShop('barber', p, SHOPS.barber.leaves + 1)) this.no(id);
    }
    super.step();
  }
}
