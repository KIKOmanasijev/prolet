/** The workshop: cars of the town, and real ones with the dents of server/wreck.ts. A driver never pays more than at the pump without a mechanic. */
import type { Grade } from '../shared/careers.js';
import { BLOWS, blowGrade, FAULTS, faultGrade, JOBS, mechaniced, mudGrade, nutFits, NUTS, nutsGrade, oilGrade, OPENS, PARTS, POUR, SPOTS, stepsFor, WORTH, type JobId, type MechanicTask, type Step } from '../shared/mechanic.js';
import { Bench, type Desk, type Guild } from './trades.js';

interface Driver { by: string; car: number; color: number; /** what it cost when they asked: the most they pay */ den: number; gone?: number }
type Task = MechanicTask & { part?: number; /** when the needle or the oil began */ t0?: number };
type D = Desk<MechanicTask>;
const AWAY = 8000, COLORS = 12;

export class Mechanic extends Bench<'mechanic'> {
  private drivers = new Map<string, Driver>();
  constructor(h: Guild) { super(h, 'mechanic'); }

  protected next(id: string) {
    const rank = this.rank(id), g = [...this.drivers].find(([, q]) => q.by === id), p = g && this.h.mine(g[0]), can = JOBS.filter((k) => OPENS[k] <= rank);
    if (g && p) { const [who, q] = g, n = Math.min(can.length, stepsFor(q.den)), steps = this.steps(can, n); return { who: p.name, real: who, min: WORTH[n], task: this.task(steps, q.color, q.den) }; }
    const steps = this.steps(can, Math.min(3, can.length)); return { who: this.someone(), min: WORTH[steps.length], task: this.task(steps, Math.floor(this.h.dice() * COLORS) % COLORS) };
  }
  /** The newest kind of work is always on the list; washing comes last. */
  private steps(can: JobId[], n: number) { const l = [can.at(-1)!, ...this.shuffled(can.slice(0, -1))].slice(0, n); return this.shuffled(l).sort((a, b) => Number(a === 'wash') - Number(b === 'wash')); }
  private task(steps: JobId[], car: number, price?: number): Task { const k: Task = { car, steps, i: 0, grades: [], now: { k: 'nuts', done: [], slips: 0 }, ...(price && { price }) }; this.set(k); return k; }
  private set(k: Task) {
    const { h } = this; k.t0 = undefined; k.part = undefined;
    const make: Record<JobId, () => Step> = {
      wash: () => ({ k: 'wash', mud: this.shuffled(Array.from({ length: SPOTS }, (_, i) => i)).slice(0, 12) }), nuts: () => ({ k: 'nuts', done: [], slips: 0 }),
      dents: () => ({ k: 'dents', mids: Array.from({ length: BLOWS }, () => Math.round((h.dice() * 1.3 - 0.65) * 100) / 100), hits: [], at: 0 }), oil: () => ({ k: 'oil', line: Math.round((0.55 + h.dice() * 0.3) * 100) / 100 }),
      fault: () => { const [say, part] = this.pick(FAULTS); k.part = part; return { k: 'fault', say, off: [], parts: this.shuffled([part, ...this.shuffled(PARTS.map((_, i) => i).filter((i) => i !== part)).slice(0, 3)]) }; },
    }; k.now = make[k.steps[k.i]](); if (k.now.k === 'dents') k.t0 = h.now();
  }
  protected began(d: D) { const k = d.task as Task; if (k.now.k === 'dents') k.t0 = this.h.now(); }
  protected view(d: D): MechanicTask { const { t0, part: _p, ...k } = d.task as Task, t = this.h.now(), n = k.now; return { ...k, now: n.k === 'dents' ? { ...n, at: t - (t0 ?? t) } : n.k === 'oil' && t0 !== undefined ? { ...n, at: t - t0 } : n }; }

  /* ---------- the work ---------- */
  protected press(id: string, d: D, m: { do?: unknown; i?: unknown; s?: unknown; o?: unknown }) {
    const k = d.task as Task, n = k.now, i = m.i as number, t = this.h.now();
    if (m.do === 'nut' && n.k === 'nuts' && Number.isInteger(i) && i >= 0 && i < NUTS && !n.done.includes(i)) { d.begun = true; if (!nutFits(n.done, i)) { n.slips++; return n.slips > 2 ? this.passed(id, d, 3) : this.tell(id); } n.done.push(i); return n.done.length === NUTS ? this.passed(id, d, nutsGrade(n.slips)) : this.tell(id); }
    if (m.do === 'hit' && n.k === 'dents' && k.t0 !== undefined) { d.begun = true; n.hits.push(blowGrade(this.seconds(d, k.t0, m.s), n.mids[n.hits.length])); if (n.hits.length < BLOWS) return this.tell(id); return this.passed(id, d, Math.round(n.hits.reduce<number>((s, g) => s + g, 0) / BLOWS) as Grade); }
    if (m.do === 'part' && n.k === 'fault' && n.parts.includes(i) && !n.off.includes(i)) { d.begun = true; if (i === k.part) return this.passed(id, d, faultGrade(n.off.length)); n.off.push(i); return n.off.length > 2 ? this.passed(id, d, 3) : this.tell(id); }
    if (m.do === 'down' && n.k === 'oil' && k.t0 === undefined) { d.begun = true; k.t0 = t; return this.tell(id, true); }
    if (m.do === 'up' && n.k === 'oil' && k.t0 !== undefined) return this.passed(id, d, oilGrade(Math.min(1.1, this.seconds(d, k.t0, m.s) * POUR), n.line));
    if (m.do === 'wipe' && n.k === 'wash' && Array.isArray(m.o) && m.o.length <= SPOTS) { d.begun = true; n.mud = n.mud.filter((q) => !(m.o as unknown[]).includes(q)); return n.mud.length ? undefined : this.passed(id, d, 0); }
    if (m.do === 'done' && n.k === 'wash' && d.begun) return this.passed(id, d, mudGrade(n.mud.length));
    this.tell(id);
  }
  /** One step is done: the next, or that was all. */
  private passed(id: string, d: D, g: Grade) { const k = d.task as Task; k.grades.push(g); if (k.i < k.steps.length - 1) { k.i++; this.set(k); return this.tell(id, true); } const all = mechaniced(k.steps, k.grades); this.finish(id, d, all.g, all.why); }
  /** Oil that nobody stops runs over. */
  protected runs(id: string, d: D) { const k = d.task as Task; if (k.now.k === 'oil' && k.t0 !== undefined && this.h.now() - k.t0 > (1.1 / POUR) * 1000 + 700) this.passed(id, d, 3); }

  /* ---------- real cars ---------- */
  protected waiting(id: string) { return [...this.drivers.values()].some((q) => q.by === id); }
  private same(id: string, q: Driver) { const p = this.h.mine(id); return !!p && p.car === q.car && p.carSeat === 0 && this.h.damage(id)?.car === q.car; }
  protected stays(d: D) { return this.drivers.has(d.real!); }
  protected settled(id: string, d: D, g: Grade) {
    const who = d.real, q = who ? this.drivers.get(who) : undefined, by = this.h.mine(id)?.name ?? ''; if (!who || !q) return; this.drivers.delete(who); this.h.tell(who, { t: 'trade', served: null });
    if (g > 2 || !this.same(who, q)) return this.note(who, `${by} не успеа. Ништо не плаќаш, а на пумпата и понатаму ја поправаат колата.`);
    const den = this.h.mend(who, q.car, g < 2 ? q.den : Math.ceil(q.den / 2), id); this.note(who, g < 2 ? `${by} ја среди колата за ${den} ден. Како од салон!` : `${by} ја среди само половина, па и плаќаш половина: ${den} ден.`);
  }
  protected dropped(d: D) { if (d.real && this.drivers.delete(d.real)) { this.h.tell(d.real, { t: 'trade', served: null }); if (this.h.mine(d.real)) this.note(d.real, 'Поправката прекина. Ништо не плаќаш.'); } }
  /** Mend my car: whoever asks agrees to today's price, and never pays more. */
  ask(id: string) {
    const { h } = this, p = h.mine(id), x = h.damage(id); if (!p || this.drivers.has(id)) return; if (!x) return this.note(id, 'Сега нема што да се поправи.'); const by = this.free(id, 1).find((q) => ![...this.drivers.values()].some((g) => g.by === q)); if (!by) return this.note(id, 'Механичарот сега има работа. На пумпата ја поправаат веднаш.');
    this.drivers.set(id, { by, car: x.car, color: x.color, den: x.den }); h.tell(id, { t: 'trade', served: { c: 'mechanic', by: h.mine(by)!.name } }); this.note(by, `${p.name} чека со удрена кола. Вистинска муштерија!`); const d = this.desks.get(by)!, t = h.now(); if (d.until !== undefined) d.until = Math.min(d.until, t + 1500);
  }
  no(id: string) { const q = this.drivers.get(id); if (!q) return; this.drivers.delete(id); this.h.tell(id, { t: 'trade', served: null }); const d = this.desks.get(q.by); if (d?.real === id) this.cancel(q.by, `${d.who} си замина. Не е до тебе!`); }
  back(id: string) { super.back(id); const q = this.drivers.get(id); if (q) this.h.tell(id, { t: 'trade', served: { c: 'mechanic', by: this.h.mine(q.by)?.name ?? '' } }); }
  step() {
    const t = this.h.now(); for (const [id, q] of [...this.drivers]) { if (!this.h.mine(id)) { q.gone ??= t; if (t - q.gone > AWAY) this.no(id); continue; } q.gone = undefined; if (!this.desks.has(q.by) || !this.same(id, q)) this.no(id); }
    super.step();
  }
}
