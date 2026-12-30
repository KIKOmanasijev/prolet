/**
 * New versions without a refresh. Every deploy carries its own number in /version.json; when it
 * changes, the page waits for a quiet moment, notes where I am, reloads and puts me back in my chair.
 */
declare const __BUILD__: string;
declare const __VERSION__: string;
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : 'dev';
export const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : '';
const KEY = 'prolet-resume', FRESH = 90_000, EVERY = 45_000, PATIENCE = 180_000;

export interface Resume { map: number; x: number; y: number; dir: number; table: number | null; seat: number | null; drink: number | null; laptop: boolean; bank: boolean; wantMic: boolean; wear?: number; hand?: number; whisper?: boolean; car?: number | null; carSeat?: number | null }

/** What was noted before the reload; only once, and only when it just happened. */
export function resume(now = Date.now()): Resume | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    sessionStorage.removeItem(KEY);
    return s && now - s.at < FRESH && Number.isFinite(s.me?.x) && Number.isFinite(s.me?.y) ? s.me : null;
  } catch { return null; }
}

export class Updater {
  private next: string | null = null;
  private since = 0;
  private quietSince = 0;
  leaving = false;

  /** `calm`: nobody would notice a two second break now. */
  constructor(private calm: () => boolean, private note: () => Resume, private found: () => void) {
    if (BUILD === 'dev') return;
    setInterval(() => void this.look(), EVERY);
    setInterval(() => this.tick(), 500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void this.look(); });
  }

  private async look() {
    if (this.next) return;
    try {
      const r = await fetch(`/version.json?${Date.now()}`, { cache: 'no-store' }), v = r.ok ? (await r.json()).build : null;
      if (typeof v !== 'string' || v === BUILD || sessionStorage.getItem('prolet-tried') === v) return; // one try per version
      this.next = v; this.since = Date.now(); this.found();
    } catch { /* offline, next time */ }
  }

  private tick() {
    if (!this.next || this.leaving) return;
    const now = Date.now();
    if (!this.calm()) this.quietSince = 0; else this.quietSince ||= now;
    if ((this.quietSince && now - this.quietSince > 4000) || now - this.since > PATIENCE) this.go(this.next);
  }

  /** Reload now and come back to the same place. False when this version was tried before. */
  go(version: string) {
    try {
      if (sessionStorage.getItem('prolet-tried') === version) return false;
      sessionStorage.setItem('prolet-tried', version);
      sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), me: this.note() }));
    } catch { return false; }
    this.leaving = true;
    location.reload();
    return true;
  }
}
