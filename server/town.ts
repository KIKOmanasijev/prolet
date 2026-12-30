/** The town chest: parking, tickets, repairs and gifts go in; when it is full the town pays everybody's drinks for a while. Kept in one small file. */
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { GOAL, INCOME, TREAT, type Income, type Town } from '../shared/streets.js';

const SAVE = 20_000;
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);

export class Chest {
  private coins = 0; private from: Partial<Record<Income, number>> = {}; private until = 0;
  private dirty = false; private savedAt = 0;
  constructor(private file?: string, private now: () => number = Date.now) {
    if (file) try { const s = JSON.parse(readFileSync(file, 'utf8')) ?? {}; this.coins = count(s.coins); this.until = count(s.until); for (const k of Object.keys(INCOME) as Income[]) if (count(s.from?.[k])) this.from[k] = count(s.from[k]); } catch { /* the first start */ }
  }
  /** True when that filled it. */
  add(den: number, what: Income) {
    if (den <= 0) return false;
    this.coins += den; this.from[what] = (this.from[what] ?? 0) + den; this.dirty = true;
    if (this.coins < GOAL || this.treating) return false;
    this.coins -= GOAL; this.until = this.now() + TREAT;
    return true;
  }
  get treating() { return this.until > this.now(); }
  read(): Town { return { coins: this.coins, goal: GOAL, from: this.from, ...(this.treating && { treat: this.until - this.now() }) }; }
  tick() { if (this.dirty && this.now() - this.savedAt >= SAVE) this.save(); }
  save() {
    if (!this.file || !this.dirty) return;
    this.savedAt = this.now();
    try { writeFileSync(`${this.file}.new`, JSON.stringify({ coins: this.coins, from: this.from, until: this.until })); renameSync(`${this.file}.new`, this.file); this.dirty = false; } catch (e) { console.warn('town', (e as Error).message); }
  }
}
