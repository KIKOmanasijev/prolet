/** The rice field: a season that everybody works on together, and the four small pieces of work in it. Residents go on slowly when nobody is there. */
import type { Grade } from '../shared/careers.js';
import { BED, CROP, eased, FLOW, FROGS, HOLES, planted, PLANTS, reapGrade, SHEAVES, SLOW, STAGES, stepsAt, STRIPS, waterGrade, WEEDS, WHY, WORTH, type FieldStep, type FieldTask, type FieldTold, type StageId } from '../shared/field.js';
import { slipped, together } from '../shared/trade.js';
import { Bench, type Desk, type Guild } from './trades.js';

/** The season. Kept with the goods of the town, see goods.ts. */
export class Paddy {
  s = 0; n = 0; /** harvests in all */ r = 0; at = 0; dirty = false; /** harvests of players since the last morning */ reaped = 0; private hands = 0;
  constructor(private now: () => number, private told: (m: FieldTold) => void) {}
  load(v: unknown) {
    const o = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>, int = (x: unknown, most: number) => (Number.isInteger(x) && (x as number) >= 0 ? Math.min(most, x as number) : 0);
    this.s = int(o.s, STAGES.length - 1); this.n = int(o.n, STRIPS - 1); this.r = int(o.r, 1e9); this.reaped = int(o.p, 99); this.hands = int(o.h, STRIPS); this.at = Math.min(this.now(), typeof o.at === 'number' && Number.isFinite(o.at) ? Math.max(0, o.at) : this.now());
  }
  save() { return { s: this.s, n: this.n, r: this.r, at: this.at, p: this.reaped, h: this.hands }; }
  seen(): FieldTold { return { t: 'field', s: this.s, n: this.n, r: this.r }; }
  private strip() { if (++this.n < STRIPS) return; if (this.s === STAGES.length - 1) { this.r++; if (this.hands * 2 >= STRIPS) this.reaped++; } this.n = this.hands = 0; this.s = (this.s + 1) % STAGES.length; }
  /** A player did a strip well. */
  worked() { this.hands++; this.strip(); this.at = this.now(); this.dirty = true; this.told(this.seen()); }
  /** Residents, also for the time when nobody looked. */
  step() { if (!this.at) { this.at = this.now(); return; } let k = Math.floor((this.now() - this.at) / SLOW); if (k < 1) return; this.at += k * SLOW; k %= STRIPS * STAGES.length; while (k-- > 0) this.strip(); this.dirty = true; this.told(this.seen()); }
}

type Task = FieldTask & { /** when the hand or the water began */ t0?: number };
type D = Desk<FieldTask>;

export class Field extends Bench<'field'> {
  protected bored = 'се исуши од чекање'; protected gone = 'Браздата не почека. Дојди пак кога ќе сакаш!';
  private row = 0;
  constructor(h: Guild) { super(h, 'field'); }
  protected next(id: string) {
    const n = stepsAt(this.rank(id)), first = STAGES[this.h.paddy?.().s ?? 0], steps: StageId[] = [first, ...this.shuffled(STAGES.filter((s) => s !== first)).slice(0, n - 1)], k: Task = { steps, i: 0, grades: [], now: { k: 'weed', weeds: [], slips: 0 } };
    this.set(k, this.rank(id)); return { who: `Бразда ${(this.row = (this.row % 24) + 1)}`, min: WORTH[n], task: k as FieldTask };
  }
  private some(of: number, n: number) { return this.shuffled(Array.from({ length: of }, (_, i) => i)).slice(0, n).sort((a, b) => a - b); }
  private set(k: Task, rank: number) {
    const { h } = this, make: Record<StageId, () => FieldStep> = {
      plant: () => ({ k: 'plant', holes: Array.from({ length: HOLES }, (_, i) => Math.round((0.1 + i * 0.2 + (h.dice() - 0.5) * 0.08) * 1000) / 1000), done: [], hits: [], at: 0 }),
      water: () => ({ k: 'water', line: Math.round((0.5 + h.dice() * 0.35) * 100) / 100, ease: eased(rank) }), weed: () => ({ k: 'weed', weeds: this.some(PLANTS, WEEDS), slips: 0 }),
      reap: () => { const frogs = this.some(SHEAVES, FROGS); return { k: 'reap', left: Array.from({ length: SHEAVES }, (_, i) => i).filter((i) => !frogs.includes(i)), frogs, slips: 0 }; },
    }; k.now = make[k.steps[k.i]](); k.t0 = k.now.k === 'plant' ? h.now() : undefined;
  }
  protected began(d: D) { const k = d.task as Task; if (k.now.k === 'plant') k.t0 = this.h.now(); }
  protected view(d: D): FieldTask { const { t0, ...k } = d.task as Task, t = this.h.now(), n = k.now; return { ...k, now: n.k === 'plant' ? { ...n, at: t - (t0 ?? t) } : n.k === 'water' && t0 !== undefined ? { ...n, at: t - t0 } : n }; }

  protected press(id: string, d: D, m: { do?: unknown; i?: unknown; s?: unknown; o?: unknown }) {
    const k = d.task as Task, n = k.now, i = m.i as number;
    if (m.do === 'hit' && n.k === 'plant' && k.t0 !== undefined) {
      d.begun = true; const p = planted(this.seconds(d, k.t0, m.s), n.holes, n.done); n.done.push(p.i); n.hits.push(p.g);
      return n.done.length < HOLES ? this.tell(id) : this.passed(id, d, Math.round(n.hits.reduce<number>((s, g) => s + g, 0) / HOLES) as Grade);
    }
    if (m.do === 'down' && n.k === 'water' && k.t0 === undefined) { d.begun = true; k.t0 = this.h.now(); return this.tell(id, true); }
    if (m.do === 'up' && n.k === 'water' && k.t0 !== undefined) return this.passed(id, d, waterGrade(Math.min(1.1, this.seconds(d, k.t0, m.s) * FLOW), n.line, n.ease));
    if (m.do === 'part' && n.k === 'weed' && Number.isInteger(i) && i >= 0 && i < BED.cols * BED.rows) {
      d.begun = true; if (n.weeds.includes(i)) { n.weeds = n.weeds.filter((q) => q !== i); return n.weeds.length ? this.tell(id) : this.passed(id, d, slipped(n.slips)); }
      return ++n.slips > 2 ? this.passed(id, d, 3) : this.tell(id);
    }
    if (m.do === 'wipe' && n.k === 'reap' && Array.isArray(m.o) && m.o.length <= CROP.cols * CROP.rows) {
      d.begun = true; const o = m.o as unknown[], hit = n.frogs.filter((q) => o.includes(q)); n.left = n.left.filter((q) => !o.includes(q)); n.frogs = n.frogs.filter((q) => !hit.includes(q)); n.slips += hit.length;
      return n.left.length ? (hit.length ? this.tell(id) : undefined) : this.passed(id, d, reapGrade(0, n.slips));
    }
    if (m.do === 'done' && n.k === 'reap' && d.begun) return this.passed(id, d, reapGrade(n.left.length, n.slips));
    this.tell(id);
  }
  private passed(id: string, d: D, g: Grade) {
    const k = d.task as Task; k.grades.push(g); if (k.i < k.steps.length - 1) { k.i++; this.set(k, this.rank(id)); return this.tell(id, true); }
    const all = together(k.grades), bad = k.steps[k.grades.indexOf(Math.max(...k.grades) as Grade)]; this.finish(id, d, all, all ? WHY[bad] : 'права како конец');
  }
  protected settled(_id: string, _d: D, g: Grade) { if (g < 3) this.h.paddy?.().worked(); }
  /** Water that nobody stops runs over. */
  protected runs(id: string, d: D) { const k = d.task as Task; if (k.now.k === 'water' && k.t0 !== undefined && this.h.now() - k.t0 > (1.1 / FLOW) * 1000 + 700) this.passed(id, d, 3); }
}
