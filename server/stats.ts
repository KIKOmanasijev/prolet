/** What the town counts for the start page: only sums, never who. Kept in one small file, so it survives a restart. */
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DRINKS } from '../shared/drinks.js';
import type { Counted, TownStats } from '../shared/stats.js';

interface Kept { since: string; visits: number; most: number; mostOn: string; days: Record<string, number>; walked: number; driven: number; fives: number; rockets: number; drinks: number[]; /** pieces of work by career and grade, minutes, dismissals, den made and spent */ jobs?: Record<string, number> }
const DAYS = 14, SAVE = 60_000;
const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Skopje', year: 'numeric', month: '2-digit', day: '2-digit' });
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

export class Stats {
  private k: Kept;
  private dirty = false;
  private savedAt = 0;
  constructor(private file?: string, private now: () => number = Date.now) {
    let s: Partial<Kept> = {};
    if (file) try { s = JSON.parse(readFileSync(file, 'utf8')) ?? {}; } catch { /* the first start */ }
    const days: Record<string, number> = {}; for (const [d, n] of Object.entries(s.days ?? {})) if (/^\d{4}-\d\d-\d\d$/.test(d)) days[d] = count(n);
    const jobs: Record<string, number> = {}; for (const [k, n] of Object.entries(s.jobs ?? {}).slice(0, 200)) if (/^[\w:]{1,30}$/.test(k)) jobs[k] = count(n);
    this.k = { since: typeof s.since === 'string' ? s.since : this.day(), visits: count(s.visits), most: count(s.most), mostOn: typeof s.mostOn === 'string' ? s.mostOn : '', days, walked: count(s.walked), driven: count(s.driven), fives: count(s.fives), rockets: count(s.rockets), drinks: DRINKS.map((_, i) => count(s.drinks?.[i])), ...(Object.keys(jobs).length && { jobs }) };
  }
  private day(ago = 0) { return calendar.format(this.now() - ago * 86_400_000); }

  add(what: Counted, n = 1) {
    this.dirty = true;
    if (what.startsWith('job:')) { const j = (this.k.jobs ??= {}), k = what.slice(4); j[k] = Math.round(((j[k] ?? 0) + n) * 100) / 100; return; }
    if (what !== 'visits') { this.k[what as Exclude<Counted, `job:${string}` | 'visits'>] += n; return; }
    this.k.visits += n; const d = this.day(); this.k.days[d] = (this.k.days[d] ?? 0) + n;
    for (const old of Object.keys(this.k.days).sort().slice(0, -DAYS)) delete this.k.days[old];
  }
  drink(i: number) { if (i in this.k.drinks) { this.k.drinks[i]++; this.dirty = true; } }
  /** So many people are in town right now. */
  crowd(n: number) { if (n > this.k.most) { this.k.most = n; this.k.mostOn = this.day(); this.dirty = true; } }

  read(here: number, seated: number): TownStats {
    const { since, visits, most, mostOn, days, walked, driven, fives, rockets, drinks } = this.k, best = Math.max(...drinks);
    return { here, seated, since, visits, today: days[this.day()] ?? 0, week: Array.from({ length: 7 }, (_, i) => days[this.day(6 - i)] ?? 0), most, mostOn, walked: Math.round(walked), driven: Math.round(driven), fives, rockets, drinks: drinks.reduce((a, b) => a + b, 0), favourite: best ? drinks.indexOf(best) : null };
  }
  /** Called every second; writes at most once a minute. */
  tick() { if (this.dirty && this.now() - this.savedAt >= SAVE) this.save(); }
  save() {
    if (!this.file || !this.dirty) return;
    this.savedAt = this.now();
    try { writeFileSync(`${this.file}.new`, JSON.stringify(this.k)); renameSync(`${this.file}.new`, this.file); this.dirty = false; } catch (e) { console.warn('stats', (e as Error).message); }
  }
}
