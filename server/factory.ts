/** The night shift and the order from abroad. A factory keeps one thing of this: until which day its order runs, and how many good shifts are done. */
import { GOODS } from '../shared/economy.js';
import { EXPORT, exportSum, FACTORY, isNight, NIGHT, type WorksTold } from '../shared/factory.js';
import { nameOf, reaches, whereOf } from '../shared/firms.js';
import { levelOf } from '../shared/levels.js';
import { STAFF, topOf } from '../shared/partners.js';
import type { Player } from '../shared/protocol.js';
import type { Firm, FirmHost, Firms } from './firms.js';
import { dots } from './partners.js';
import type { Kept } from './purse.js';

export interface FirmWorks { exp?: [last: number, done: number] }
export const cleanWorks = (v: Record<string, unknown>): FirmWorks => { const e = v.exp; return 'exp' in v ? { exp: Array.isArray(e) && e.length === 2 && Number.isInteger(e[0]) && e[0] >= 0 && e[0] < 1e6 && Number.isInteger(e[1]) && e[1] >= 0 && e[1] <= EXPORT.shifts ? [e[0], e[1]] : undefined } : {}; };

export class Factory {
  constructor(private f: Firms, private h: FirmHost) {}
  /** A night shift begins: three buyers, like every shift, and within the same number a day. */
  night(id: string, u: Kept, key: string, f: Firm, p: Player) {
    const say = (t: string) => this.f.note(id, t); if (f.kind !== FACTORY) return; if (levelOf(u.xp) < NIGHT.level) return say(`Ноќна смена има од ниво ${NIGHT.level}`); if (f.care !== undefined || this.f.shut(f, this.f.today())) return say('Местото е затворено'); if (!isNight(this.f.hour())) return say(`Ноќната смена почнува во ${NIGHT.from} часот`);
    if (this.f.side.did(f, key) >= STAFF.shifts) return say('Трите смени за денес се готови. Наспиј се!'); if (p.car != null || !reaches(f.kind, f.spot, p.x, p.y, 1)) return say(`Се работи на самото место: ${whereOf(f.kind, f.spot)}`); this.f.serves(id, f, -3);
  }
  shifted(id: string, f: Firm, grade: 0 | 1 | 2 | 3) {
    const key = this.f.key(id); if (key === undefined || !f.own.some(([k]) => k === key) || this.f.side.did(f, key) >= STAFF.shifts) return; this.f.side.works(f, key, grade); this.counts(f, grade);
    this.h.work(id, STAFF.minutes, grade, 'Ноќна смена', { v: NIGHT.extra, most: topOf(f.kind), paid: (den) => { f.now.f += den; f.now.r -= den; } }); this.f.books(id, f);
  }
  /** One more good shift for the order, whoever did it. */
  counts(f: Firm, grade: number) { const e = f.exp; if (!e || grade > 1 || this.f.today() > e[0] || e[1] >= EXPORT.shifts) return; e[1]++; this.f.dirty = true; if (e[1] >= EXPORT.shifts) this.pays(f); }
  private pays(f: Firm) {
    const { takings, goods, tax, left } = exportSum(this.h.tax?.()), o = f.now, s = takings / f.p; o.s += s; o.t += takings; o.g += goods; o.x += tax; o.r += left; o.n += f.man ? s : 0; o.z += s * GOODS[f.goods].quality; this.f.dirty = true; // guests of a kind, so that the price of the day stays what it was
    for (const [k] of f.own) this.f.writes(k, `Камионот замина преку граница! Нарачката на ${nameOf(f.name)} е готова: ${dots(Math.round(left))} ден за фабриката.`);
  }
  order(id: string, u: Kept, f: Firm) {
    const say = (t: string) => this.f.note(id, t), day = this.f.today(); if (f.kind !== FACTORY) return; if (levelOf(u.xp) < EXPORT.level) return say(`Нарачка за извоз има од ниво ${EXPORT.level}`); if (f.care !== undefined) return say('Прво плати ги сметките'); if (f.exp && f.exp[0] >= day) return say('Една нарачка неделно е доволна'); f.exp = [day + EXPORT.days - 1, 0]; this.f.dirty = true;
    for (const [k] of f.own) this.f.writes(k, `${nameOf(f.name)} прифати нарачка за извоз: ${EXPORT.shifts} добри смени за ${EXPORT.days} дена.`);
  }
  told(f: Firm, key: string): WorksTold { const day = this.f.today(), e = f.exp; return { night: isNight(this.f.hour()), mine: this.f.side.did(f, key), ...(e && { order: { days: Math.max(0, e[0] - day + 1), done: e[1] } }), wait: e ? Math.max(0, e[0] - day + 1) : 0 }; }
}
