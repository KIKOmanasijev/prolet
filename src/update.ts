/**
 * New versions without a refresh. Every deploy carries its own number in /version.json; when it changes, the page says so
 * and counts down, notes where I am, reloads and puts me back there. Whoever is typing, driving or talking gets a little longer.
 */
import { APP } from './site.js';
declare const __BUILD__: string;
declare const __VERSION__: string;
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';
export const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : '';
const KEY = 'prolet-resume', FRESH = 90_000, EVERY = 20_000, NOTICE = 8_000, PATIENCE = 40_000, READS = 300_000;

export interface Resume { name?: string; look?: number[]; /** where my car stood, if I drove it */ carAt?: [number, number, number] | null; map: number; x: number; y: number; dir: number; table: number | null; seat: number | null; drink: number | null; laptop: boolean; bank: boolean; wantMic: boolean; wear?: number; hand?: number; whisper?: boolean; car?: number | null; carSeat?: number | null; /** and it is my own */ own?: boolean | 'moped' }

/** What was noted before the reload; only once, and only when it just happened. */
export function resume(now = Date.now()): Resume | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    sessionStorage.removeItem(KEY);
    return s && now - s.at < FRESH && Number.isFinite(s.me?.x) && Number.isFinite(s.me?.y) ? s.me : null;
  } catch { return null; }
}

/** In the app a new version is fetched into it first, see native.ts. */
let bridge: typeof import('./native.js') | undefined, ready: (() => Promise<void>) | undefined;
export async function asApp(inTown: () => boolean) { bridge = await import('./native.js'); bridge.begin(inTown); }

/** Since when the countdown runs, 0: it does not. Somebody in the middle of something gets a while, somebody who reads or types in a window much longer: a page that goes away under their hands looks like a crash. */
export const quiet = (o: { now: number; since: number; was: number; calm: boolean; reads: boolean }) => (o.calm || o.now - o.since > (o.reads ? READS : PATIENCE) - NOTICE ? o.was || o.now : 0);

export class Updater {
  /** the installed app is too old for the town */ store = false; private looking = false;
  private next: string | null = null;
  private since = 0;
  private quietSince = 0;
  leaving = false;

  /** `calm`: nobody would notice a two second break now. */
  constructor(private calm: () => boolean, private note: () => Resume, private found: (/** seconds left; null while it waits for a better moment */ left: number | null) => void, /** a window is open, or somebody types */ private reads: () => boolean = () => false) {
    if (BUILD === 'dev') return;
    setInterval(() => void this.look(), EVERY);
    setInterval(() => this.tick(), 500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void this.look(); });
  }

  private async look() {
    if (this.next || this.looking) return;
    if (APP) return this.fetch();
    try {
      const r = await fetch(`/version.json?${Date.now()}`, { cache: 'no-store' }), v = r.ok ? (await r.json()).build : null;
      if (typeof v !== 'string' || v === BUILD || sessionStorage.getItem('prolet-tried') === v) return; // one try per version
      this.next = v; this.since = Date.now(); this.tick();
    } catch { /* offline, next time */ }
  }

  /** The same for the app: true when the newer files are here. */
  private async fetch() {
    this.looking = true;
    try {
      const b = await bridge?.newest(); this.store = b === 'store'; if (!b || b === 'store' || b.build === BUILD || sessionStorage.getItem('prolet-tried') === b.build) return;
      ready = await bridge!.fetched(b); this.next = b.build; this.since = Date.now(); this.tick();
    } catch (e) { console.warn('update', e); /* next time */ } finally { this.looking = false; }
  }
  /** The town has moved on and this app has not: fetch the new version now. False: not possible, or not enough. */
  async hurry() { while (this.looking) await new Promise((ok) => setTimeout(ok, 200)); if (!this.next) await this.fetch(); return !!this.next && this.go(this.next); }

  private tick() {
    if (!this.next || this.leaving) return;
    const now = Date.now();
    this.quietSince = quiet({ now, since: this.since, was: this.quietSince, calm: this.calm(), reads: this.reads() });
    const left = this.quietSince ? this.quietSince + NOTICE - now : null;
    if (left !== null && left <= 0) this.go(this.next); else this.found(left === null ? null : Math.ceil(left / 1000));
  }

  /** Reload now and come back to the same place. False when this version was tried before. */
  go(version: string) {
    try {
      if (sessionStorage.getItem('prolet-tried') === version) return false;
      sessionStorage.setItem('prolet-tried', version);
      sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), me: this.note() }));
    } catch { return false; }
    this.leaving = true;
    if (ready) void ready().catch(() => location.reload()); else location.reload();
    return true;
  }
}
