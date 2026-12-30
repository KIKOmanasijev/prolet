/** The numbers on the start page: the town's from the server, and my own, which stay in this browser. */
import { DRINKS } from '../shared/drinks.js';
import type { TownStats } from '../shared/stats.js';

type Own = 'visits' | 'walked' | 'driven' | 'drinks';
export class Mine {
  readonly n: Record<Own, number> = { visits: 0, walked: 0, driven: 0, drinks: 0 };
  private at = 0;
  constructor() {
    try { const s = JSON.parse(localStorage.getItem('prolet-mine') ?? '{}'); for (const k of Object.keys(this.n) as Own[]) if (Number.isFinite(s[k]) && s[k] > 0) this.n[k] = s[k]; } catch { /* storage blocked */ }
    if (typeof window !== 'undefined') window.addEventListener('pagehide', () => this.save());
  }
  add(what: Own, n: number) {
    if (!(n > 0) || n > 50) return;
    this.n[what] += n;
    if (what === 'visits' || what === 'drinks' || Date.now() - this.at > 15_000) this.save();
  }
  private save() { this.at = Date.now(); try { localStorage.setItem('prolet-mine', JSON.stringify(this.n)); } catch { /* storage blocked */ } }
}

/** 640 m, 3.4 km, 128 km */
export const way = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 99_500 ? 1 : 0)} km`);
const many = (n: number, one: string, more: string) => `${n.toLocaleString('en')} ${n === 1 ? one : more}`;
/** One line per number, the number itself first. */
export function lines(s: TownStats): [string, string][] {
  const out: [string, string][] = [[many(s.today, 'visit', 'visits'), 'today'], [s.visits.toLocaleString('en'), 'in total'], [many(s.most, 'person', 'people'), 'at once at most'], [many(s.drinks, 'drink', 'drinks'), 'served']];
  if (s.favourite !== null && DRINKS[s.favourite]) out.push([DRINKS[s.favourite], 'is the favourite']);
  if (s.walked >= 100) out.push([way(s.walked), 'walked']);
  if (s.driven >= 100) out.push([way(s.driven), 'driven']);
  if (s.fives) out.push([many(s.fives, 'high five', 'high fives'), 'given']);
  return out;
}
export function own(n: Mine['n']): string {
  if (!n.visits) return '';
  const parts = [many(n.visits, 'visit', 'visits'), n.drinks ? many(n.drinks, 'drink', 'drinks') : '', n.walked >= 10 ? `${way(n.walked)} walked` : '', n.driven >= 10 ? `${way(n.driven)} driven` : ''].filter(Boolean);
  return `You so far: ${parts.join(', ')}`;
}
/** Fills the box and keeps it fresh while the start page shows. */
export function showStats(box: HTMLElement, mine: Mine, showing: () => boolean) {
  const line = (cls: string, strong: string, rest: string, dot = false) => { const p = document.createElement('span'), b = document.createElement('b'); p.className = cls; b.textContent = strong; if (dot) p.append(document.createElement('i')); p.append(b, rest && ` ${rest}`); return p; };
  const draw = (s: TownStats | null) => {
    const all: HTMLElement[] = [];
    if (s) {
      all.push(line(s.here ? 'here' : 'here empty', s.here ? many(s.here, 'person', 'people') : 'Nobody', s.here ? `in town now${s.seated ? `, ${s.seated} at a table` : ''}` : 'in town yet. Be the first!', true));
      if (s.visits) for (const [a, b] of lines(s)) all.push(line('', a, b));
    }
    const me = own(mine.n); if (me) all.push(line('own', '', me));
    box.replaceChildren(...all); box.hidden = !all.length;
  };
  draw(null);
  const look = async () => {
    if (!showing()) return;
    if (!document.hidden) try { const r = await fetch('/api/stats', { cache: 'no-store' }); if (r.ok) draw(await r.json()); } catch { /* the town is fine without */ }
    setTimeout(() => void look(), 20_000);
  };
  void look();
}
