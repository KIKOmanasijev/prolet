/** Everybody's money and experience. Kept in one small file, by the hash of a secret that only their browser knows. */
import { createHash } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { CLOTHES } from '../shared/acts.js';
import { DRINKS } from '../shared/drinks.js';
import { cleanBag, type Counts } from './bag.js';
import { cleanAjvar, type AjvarKept } from './ajvar.js';
import { CARRIED, START } from '../shared/jobs.js';
import { cleanNeeds, type Needs } from '../shared/needs.js';
import { isCarColor } from '../shared/garage.js';
import { isOwnMoped } from '../shared/moped.js';
import { cleanDay, type Today } from '../shared/tasks.js';
import { dayOf } from '../shared/clock.js';
import { levelOf } from '../shared/levels.js';
import { cleanText, MAX_NAME } from '../shared/protocol.js';
import { cleanNow, cleanWork, type NowKept, type WorkKept } from './career.js';
import { cleanBills } from '../shared/law.js';
import { cleanLaw, type LawKept } from './law.js';
import { cleanCivic, type CivicKept } from './council.js';
import { cleanPower, type PowerKept } from './power.js';
import { cleanLegacy, type LegacyKept } from './legacy.js';
import { cleanSeason, type SeasonKept } from './seasons.js';
import { cleanHairKept, type HairKept } from './barber.js';
import { cleanStanding, STANDING_KEYS, type StandingKept } from './standing.js';
import type { Bill } from '../shared/streets.js';

export interface Kept extends StandingKept { /** jars of ајвар sold today, see ajvar.ts */ ajvar?: AjvarKept; /** on the slope of Пониква, see ponikva.ts */ sled?: import('./ponikva.js').Slope; coins: number; xp: number; drinks: number[]; /** the day they were last here */ seen: number; /** what they still owe the town */ bills?: Bill[]; /** the record and a sentence, see law.ts */ law?: LawKept; /** health, missing when full */ hp?: number; /** hunger and so on, see needs.ts */ needs?: Needs; /** their own car, by its colour */ car?: number; /** and their own moped, beside the car: see moped.ts */ moped?: number; /** best times, ms */ laps?: number[]; /** the heaviest fish, kg */ fish?: number; /** what they did today, see tasks.ts */ day?: Today; /** what is in the bag and runs out, see bag.ts; when the free things came last */ bag?: Counts; filled?: number; /** money given to others, in all; and [on this day, so much], see gifts.ts */ gave?: number; gifts?: [number, number]; /** how often the police caught them */ caught?: number;
  /** careers, see career.ts; what counts today */ work?: WorkKept; now?: NowKept; /** the day of the first visit; missing for whoever was here before careers */ since?: number;
  /** one of the first; was here before careers; may still begin a career at this rank; the name they put on the wall */ founder?: 1; old?: 1; pick?: number; wall?: string; /** the hair from before the barber, see barber.ts */ hair?: HairKept;
  /** paid for food by phone that is still on its way, see orders.ts; the colour of their work clothes, see acts.ts */ meal?: number; apron?: number; /** trust, inspections and influence, see power.ts */ power?: PowerKept; /** given for what the town builds, see council.ts */ civic?: CivicKept; /** see seasons.ts and legacy.ts */ season?: SeasonKept; legacy?: LegacyKept }
const SAVE = 20_000, DAY = 86_400_000, MOST = 20_000, RICH = 1_000_000_000;
const count = (v: unknown, max = RICH) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.round(v)) : 0);

/** What this version reads. Anything else in a purse stays as it is: another version may know it. */
const KNOWN = new Set(['coins', 'xp', 'drinks', 'seen', 'bills', 'law', 'hp', 'needs', 'car', 'moped', 'laps', 'sled', 'fish', 'day', 'bag', 'filled', 'gave', 'caught', 'work', 'now', 'since', 'founder', 'old', 'pick', 'wall', 'hair', 'meal', 'apron', 'power', 'civic', 'season', 'legacy', 'ajvar', ...STANDING_KEYS, '__proto__']);
const strange = (v: object) => Object.fromEntries(Object.entries(v).filter(([k]) => !KNOWN.has(k)));
const careers = (v: Partial<Kept>) => { const work = cleanWork(v.work), now = cleanNow(v.now), wall = cleanText(v.wall, MAX_NAME), hair = cleanHairKept(v.hair), power = cleanPower(v.power), civic = cleanCivic(v.civic), season = cleanSeason(v.season), legacy = cleanLegacy(v.legacy, count(v.xp)), ajvar = cleanAjvar(v.ajvar); return { ...(ajvar && { ajvar }), ...(civic && { civic }), ...(season && { season }), ...(legacy && { legacy }), ...(hair && { hair }), ...(power && { power }), ...(work && { work }), ...(now && { now }), ...(Number.isInteger(v.since) && { since: v.since }), ...(v.founder && { founder: 1 as const }), ...(v.old && { old: 1 as const }), ...(count(v.pick, 3) && { pick: count(v.pick, 3) }), ...(wall && { wall }), ...(count(v.meal, 1000) && { meal: count(v.meal, 1000) }), ...(Number.isInteger(v.apron) && v.apron! >= 0 && v.apron! < CLOTHES.colours.length && { apron: v.apron }) }; };

/** What else has to be written in the same moment as the money, or not at all: the places and homes people own, see firms.ts and homes.ts. */
export interface Extra { dirty: boolean; /** its key in the file */ name: string; save(): unknown; /** a purse nobody may tidy away */ owns(key: string): boolean; /** a guest became an account */ moved(from: string, to: string): void; /** an account was deleted */ erased(key: string): void }
/** Entries that are not purses begin like this. */
const ASIDE = 'town:';

const keyOf = (secret: string) => createHash('sha256').update(secret).digest('base64url').slice(0, 22), OWNED = 'account:';

export class Purses {
  private all = new Map<string, Kept>();
  private dirty = false;
  private savedAt = 0;
  /** all of it goes into the same write */ readonly extras: Extra[] = []; /** what else is in the file, as it was read */ readonly aside: Record<string, unknown> = {}; private keys = new WeakMap<Kept, string>();
  /** What is on the disk could not be read. Then `shut`: it is not written over either. */ broken = false; private shut = false;
  constructor(private file?: string, private now: () => number = Date.now) {
    if (!file) return;
    let text = '';
    try { text = readFileSync(file, 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') { this.broken = this.shut = true; console.warn('purses', (e as Error).message); } return; } // the first start
    try {
      for (const [k, v] of Object.entries(JSON.parse(text) as Record<string, Partial<Kept>>)) if (k.startsWith(ASIDE) || typeof v !== 'object' || !v) this.aside[k] = v; else this.all.set(k, { ...strange(v), ...careers(v), ...cleanStanding(v as Record<string, unknown>), coins: count(v.coins), xp: count(v.xp), drinks: DRINKS.map((_, i) => count(v.drinks?.[i])), seen: count(v.seen), ...(v.caught && { caught: count(v.caught) }), ...(isCarColor(v.car) && { car: v.car }), ...(isOwnMoped(v.moped) && { moped: v.moped }), ...(v.sled && typeof v.sled === 'object' && { sled: { ...(count(v.sled.ms) && { ms: count(v.sled.ms) }), day: count(v.sled.day), n: count(v.sled.n) } }), ...(Array.isArray(v.laps) && { laps: v.laps.slice(0, 20).map((x) => count(x)) }), ...(typeof v.fish === 'number' && v.fish > 0 && v.fish < 100 && { fish: v.fish }), ...(cleanDay(v.day) && { day: cleanDay(v.day) }), ...(Array.isArray(v.needs) && { needs: cleanNeeds(v.needs) }), ...(typeof v.hp === 'number' && { hp: Math.max(1, count(v.hp, 300)) }), ...(Array.isArray(v.bills) && v.bills.length && { bills: cleanBills(v.bills) }), ...(v.law && { law: cleanLaw(v.law, this.now()) }), ...(v.bag && { bag: cleanBag(v.bag), filled: count(v.filled, Number.MAX_SAFE_INTEGER) }), ...(v.gave && { gave: count(v.gave) }) });
    } catch (e) {
      // Never write over what may still be saved by hand
      console.warn('purses', (e as Error).message); this.all.clear(); this.broken = true;
      try { renameSync(file, `${file}.broken-${this.now()}`); } catch { this.shut = true; }
    }
  }
  /** `had`: money from before the server kept it, believed up to a limit and only once. */
  open(secret: string, had?: unknown): Kept { return this.at(keyOf(secret), had); }
  /** What belongs to an account. `quiet`: nobody came, this is not a visit. */
  ofAccount(id: string, quiet = false) { const k = `${OWNED}${id}`; return (quiet && this.all.get(k)) || this.at(k); }
  each() { return this.all.values(); }
  entries() { return this.all.entries(); }
  get(key: string) { return this.all.get(key); }
  /** Under which key it lies. Never leaves the server. */
  keyOf(u: Kept) { let k = this.keys.get(u); if (k !== undefined && this.all.get(k) === u) return k; for (const [key, p] of this.all) if (p === u) { this.keys.set(u, (k = key)); return k; } return undefined; }
  private mid = { at: -Infinity, level: 1 };
  /** The middle level of everybody who played in the last two weeks; looked up every ten minutes. */
  middle() {
    const t = this.now(); if (t - this.mid.at < 600_000) return this.mid.level;
    const day = Math.floor(t / DAY), l = [...this.all.values()].filter((p) => p.xp >= 50 && day - p.seen <= 14).map((p) => levelOf(p.xp)).sort((a, b) => a - b); this.mid = { at: t, level: l[Math.floor(l.length / 2)] ?? 1 }; return this.mid.level;
  }
  /** Names the first ones put on their wall. */
  wall() { return [...this.all.values()].flatMap((p) => (p.founder && p.wall ? [p.wall] : [])).sort((a, b) => a.localeCompare(b)).slice(0, 200); }
  /** A new account takes over what this browser earned; whoever comes back there as a guest begins again. */
  claim(secret: unknown, id: string) {
    if (typeof secret !== 'string' || !/^[\w-]{16,64}$/.test(secret)) return;
    const k = keyOf(secret), p = this.all.get(k); if (p) { this.all.delete(k); this.all.set(`${OWNED}${id}`, p); for (const e of this.extras) e.moved(k, `${OWNED}${id}`); this.dirty = true; this.save(); }
  }
  /** An account was deleted: its money, its things and its places go, too. */
  eraseAccount(id: string) { const k = `${OWNED}${id}`; this.all.delete(k); for (const e of this.extras) e.erased(k); this.dirty = true; return this.save(); }
  private at(k: string, had?: unknown): Kept {
    const today = Math.floor(this.now() / DAY);
    let p = this.all.get(k);
    if (!p) { this.tidy(today); this.all.set(k, (p = { coins: Math.max(START, count(had, CARRIED)), xp: 0, drinks: DRINKS.map(() => 0), seen: today, since: dayOf(this.now()) })); this.dirty = true; }
    if (p.seen !== today) { p.seen = today; this.dirty = true; }
    return p;
  }
  touch() { this.dirty = true; }
  private tidy(today: number) {
    if (this.all.size < MOST) return;
    for (const [k, p] of [...this.all].sort((a, b) => a[1].xp - b[1].xp || a[1].seen - b[1].seen).slice(0, MOST / 10)) if (p.seen < today && !k.startsWith(OWNED) && !this.extras.some((e) => e.owns(k))) this.all.delete(k);
  }
  tick() { if ((this.dirty || this.extras.some((e) => e.dirty)) && this.now() - this.savedAt >= SAVE) this.save(); }
  /** True when everything is on the disk, or there is none. */
  save() {
    const { extras } = this; if (!this.file || !(this.dirty || extras.some((e) => e.dirty))) return true; if (this.shut) return false;
    this.savedAt = this.now();
    try { writeFileSync(`${this.file}.new`, JSON.stringify({ ...this.aside, ...Object.fromEntries(this.all), ...Object.fromEntries(extras.map((e) => [e.name, e.save()])) }), { mode: 0o600 }); renameSync(`${this.file}.new`, this.file); this.dirty = false; for (const e of extras) e.dirty = false; return true; } catch (e) { console.warn('purses', (e as Error).message); return false; }
  }
}
