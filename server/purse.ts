/** Everybody's money and experience. Kept in one small file, by the hash of a secret that only their browser knows. */
import { createHash } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DRINKS } from '../shared/drinks.js';
import { cleanBag, type Counts } from './bag.js';
import { CARRIED, START } from '../shared/jobs.js';
import { cleanNeeds, type Needs } from '../shared/needs.js';
import { isCarColor } from '../shared/garage.js';
import { cleanDay, type Today } from '../shared/tasks.js';
import type { Bill } from '../shared/streets.js';

export interface Kept { coins: number; xp: number; drinks: number[]; /** the day they were last here */ seen: number; /** what they still owe the town */ bills?: Bill[]; /** health, missing when full */ hp?: number; /** hunger and so on, see needs.ts */ needs?: Needs; /** their own car, by its colour */ car?: number; /** best times, ms */ laps?: number[]; /** the heaviest fish, kg */ fish?: number; /** what they did today, see tasks.ts */ day?: Today; /** what is in the bag and runs out, see bag.ts; when the free things came last */ bag?: Counts; filled?: number; /** money given to others, in all */ gave?: number; /** how often the police caught them */ caught?: number }
const SAVE = 20_000, DAY = 86_400_000, MOST = 20_000, RICH = 1_000_000;
const count = (v: unknown, max = RICH) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.round(v)) : 0);

const keyOf = (secret: string) => createHash('sha256').update(secret).digest('base64url').slice(0, 22), OWNED = 'account:';

export class Purses {
  private all = new Map<string, Kept>();
  private dirty = false;
  private savedAt = 0;
  constructor(private file?: string, private now: () => number = Date.now) {
    if (!file) return;
    let text = '';
    try { text = readFileSync(file, 'utf8'); } catch { return; } // the first start
    try {
      for (const [k, v] of Object.entries(JSON.parse(text) as Record<string, Partial<Kept>>)) this.all.set(k, { coins: count(v.coins), xp: count(v.xp), drinks: DRINKS.map((_, i) => count(v.drinks?.[i])), seen: count(v.seen), ...(v.caught && { caught: count(v.caught) }), ...(isCarColor(v.car) && { car: v.car }), ...(Array.isArray(v.laps) && { laps: v.laps.slice(0, 20).map((x) => count(x)) }), ...(typeof v.fish === 'number' && v.fish > 0 && v.fish < 100 && { fish: v.fish }), ...(cleanDay(v.day) && { day: cleanDay(v.day) }), ...(Array.isArray(v.needs) && { needs: cleanNeeds(v.needs) }), ...(typeof v.hp === 'number' && { hp: Math.max(1, count(v.hp, 300)) }), ...(Array.isArray(v.bills) && v.bills.length && { bills: v.bills.slice(0, 20).map((b) => ({ den: count(b?.den), what: String(b?.what).slice(0, 80) })) }), ...(v.bag && { bag: cleanBag(v.bag), filled: count(v.filled, Number.MAX_SAFE_INTEGER) }), ...(v.gave && { gave: count(v.gave) }) });
    } catch (e) {
      // Never write over what may still be saved by hand
      console.warn('purses', (e as Error).message); this.all.clear();
      try { renameSync(file, `${file}.broken-${this.now()}`); } catch { /* nothing more to do */ }
    }
  }
  /** `had`: money from before the server kept it, believed up to a limit and only once. */
  open(secret: string, had?: unknown): Kept { return this.at(keyOf(secret), had); }
  /** What belongs to an account. */
  ofAccount(id: string) { return this.at(`${OWNED}${id}`); }
  /** A new account takes over what this browser earned; whoever comes back there as a guest begins again. */
  claim(secret: unknown, id: string) {
    if (typeof secret !== 'string' || !/^[\w-]{16,64}$/.test(secret)) return;
    const k = keyOf(secret), p = this.all.get(k); if (p) { this.all.delete(k); this.all.set(`${OWNED}${id}`, p); this.dirty = true; this.save(); }
  }
  private at(k: string, had?: unknown): Kept {
    const today = Math.floor(this.now() / DAY);
    let p = this.all.get(k);
    if (!p) { this.tidy(today); this.all.set(k, (p = { coins: Math.max(START, count(had, CARRIED)), xp: 0, drinks: DRINKS.map(() => 0), seen: today })); this.dirty = true; }
    if (p.seen !== today) { p.seen = today; this.dirty = true; }
    return p;
  }
  touch() { this.dirty = true; }
  private tidy(today: number) {
    if (this.all.size < MOST) return;
    for (const [k, p] of [...this.all].sort((a, b) => a[1].xp - b[1].xp || a[1].seen - b[1].seen).slice(0, MOST / 10)) if (p.seen < today && !k.startsWith(OWNED)) this.all.delete(k);
  }
  tick() { if (this.dirty && this.now() - this.savedAt >= SAVE) this.save(); }
  save() {
    if (!this.file || !this.dirty) return;
    this.savedAt = this.now();
    try { writeFileSync(`${this.file}.new`, JSON.stringify(Object.fromEntries(this.all)), { mode: 0o600 }); renameSync(`${this.file}.new`, this.file); this.dirty = false; } catch (e) { console.warn('purses', (e as Error).message); }
  }
}
