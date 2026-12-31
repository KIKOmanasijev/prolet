/** The town chest: parking, tickets, repairs and gifts go in; when it is full the town pays everybody's drinks for a while. Kept in one small file. */
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { GOAL, INCOME, TREAT, type Income, type Town } from '../shared/streets.js';

const SAVE = 20_000;
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);

export class Chest {
  private coins = 0; private from: Partial<Record<Income, number>> = {}; private until = 0;
  private laps: ({ ms: number; name: string } | null)[] = []; private dirty = false; private savedAt = 0;
  /** Something else that has to be there again after a restart: the games of табла. */ keep?: { dirty: boolean; save(): unknown[] }; kept: unknown; /** and the fires of Коледе */ fires?: { dirty: boolean; save(): unknown[] }; burnt: unknown; /** and the evening that goes on, see events.ts */ evening?: { dirty: boolean; save(): unknown }; went: unknown;
  /** and the best time on the sledge */ slope?: { dirty: boolean; save(): unknown }; slid: unknown;
  /** the mayor, the vote and the projects, see council.ts */ hall?: { dirty: boolean; save(): unknown }; sat: unknown; /** stoves with ајвар, see ajvar.ts */ stoves?: { dirty: boolean; save(): unknown }; cooked: unknown; /** the evenings in Prolet, see stage.ts */ mic?: { dirty: boolean; save(): unknown }; sung: unknown; /** what another version put there */ private more: Record<string, unknown> = {};
  /** 1 once everybody from before the careers was welcomed, see career.ts */ levels = 0;
  constructor(private file?: string, private now: () => number = Date.now) {
    if (file) try { const s = JSON.parse(readFileSync(file, 'utf8')) ?? {}; this.coins = count(s.coins); this.until = count(s.until); this.kept = s.tabla; this.burnt = s.fires; this.slid = s.slope; this.went = s.evening; this.sat = s.council; this.cooked = s.ajvar; this.sung = s.stage; const { coins: _1, from: _2, until: _3, laps: _4, levels: _5, tabla: _6, fires: _7, slope: _8, evening: _9, council: _10, ajvar: _11, stage: _12, ...more } = s; this.more = more; this.levels = count(s.levels); if (Array.isArray(s.laps)) this.laps = s.laps.slice(0, 20).map((l: { ms?: unknown; name?: unknown } | null) => (count(l?.ms) && typeof l?.name === 'string' ? { ms: count(l.ms), name: l.name.slice(0, 24) } : null)); for (const k of Object.keys(INCOME) as Income[]) if (count(s.from?.[k])) this.from[k] = count(s.from[k]); } catch { /* the first start */ }
  }
  /** True when that filled it. */
  add(den: number, what: Income) {
    if (den <= 0) return false;
    this.coins += den; this.from[what] = (this.from[what] ?? 0) + den; this.dirty = true;
    if (this.coins < GOAL || this.treating) return false;
    this.coins -= GOAL; this.until = this.now() + TREAT;
    return true;
  }
  /** Somebody finished a race; true for a new best time of the town. */
  lap(race: number, ms: number, name: string) { const was = this.laps[race]; if (was && was.ms <= ms) return false; for (let i = 0; i < race; i++) this.laps[i] ??= null; this.laps[race] = { ms, name }; this.dirty = true; return true; }
  touch() { this.dirty = true; }
  /** Who deleted their account keeps no name on a record. */
  unname(name: string) { let any = false; for (const l of this.laps) if (l?.name === name) { l.name = 'Некој'; any = true; } if (any) { this.dirty = true; this.save(); } return any; }
  get treating() { return this.until > this.now(); }
  read(): Town { return { coins: this.coins, goal: GOAL, from: this.from, ...(this.laps.length && { laps: this.laps }), ...(this.treating && { treat: this.until - this.now() }) }; }
  tick() { if ((this.keep?.dirty || this.fires?.dirty || this.slope?.dirty || this.evening?.dirty || this.hall?.dirty || this.stoves?.dirty || this.mic?.dirty) && this.now() - this.savedAt >= 3000) return this.save(); if (this.dirty && this.now() - this.savedAt >= SAVE) this.save(); }
  save() {
    if (!this.file || !(this.dirty || this.keep?.dirty || this.fires?.dirty || this.slope?.dirty || this.evening?.dirty || this.hall?.dirty || this.stoves?.dirty || this.mic?.dirty)) return;
    this.savedAt = this.now();
    try { writeFileSync(`${this.file}.new`, JSON.stringify({ ...this.more, coins: this.coins, from: this.from, until: this.until, laps: this.laps, ...(this.levels && { levels: this.levels }), tabla: this.keep?.save() ?? this.kept, fires: this.fires?.save() ?? this.burnt, slope: this.slope?.save() ?? this.slid, evening: this.evening?.save() ?? this.went, council: this.hall?.save() ?? this.sat, ajvar: this.stoves?.save() ?? this.cooked, stage: this.mic?.save() ?? this.sung })); renameSync(`${this.file}.new`, this.file); this.dirty = false; } catch (e) { console.warn('town', (e as Error).message); }
  }
}
