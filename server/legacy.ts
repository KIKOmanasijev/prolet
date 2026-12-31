/** A new page, stars and the plaque. All of it lies in the purse. */
import { LEVELS_MAX, levelOf, starsOf } from '../shared/levels.js';
import { isWord, LINES, PAGE, PLAQUE, shineOf, townLevel, type Carved, type Shine } from '../shared/legacy.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import type { Kept, Purses } from './purse.js';

/** Pages begun after the first one; points until the one that is open; sentences on the plaque, there when the name is up. */
export interface LegacyKept { turn: number; base: number; lines?: number[] }
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), whole = (v: unknown, a: number, b: number): v is number => Number.isInteger(v) && (v as number) >= a && (v as number) <= b, RICH = 1_000_000_000;
const cleanLines = (v: unknown): number[] | undefined => (Array.isArray(v) ? LINES.map((l, i) => (whole(v[i], 0, l.length - 1) ? v[i] : -1)) : undefined);
/** Out of the file. More points before this page than there are at all cannot be: then the page begins now. */
export function cleanLegacy(v: unknown, xp: number): LegacyKept | undefined {
  if (!isObj(v)) return undefined; const { turn, base, lines, __proto__: _, ...more } = v, l = cleanLines(lines), t = whole(turn, 1, 999) ? turn : 0; if (!t && !l && !Object.keys(more).length) return undefined;
  return { ...more, turn: t, base: t && whole(base, 0, RICH) ? Math.min(base, xp) : 0, ...(l && { lines: l }) };
}

export interface LegacyHost {
  now(): number; here(): Player[]; purse(id: string): Kept | undefined; purses(): Purses; tell(id: string, m: ServerMsg): void; all(text: string): void; /** in the middle of work, a race or a sentence */ busy(id: string): boolean;
  /** the level everybody sees is another one now */ level(id: string, level: number): void; /** what others see beside the name */ shine(id: string, s: Shine | undefined): void;
}

export class Legacy {
  private lookAt = -Infinity;
  constructor(private h: LegacyHost) {}
  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  /** What others see follows by itself, a few seconds later. */
  tick() { const t = this.h.now(); if (t - this.lookAt < 3000) return; this.lookAt = t; for (const p of this.h.here()) this.shows(p); }
  came(id: string) { const p = this.h.here().find((q) => q.id === id); if (p) this.shows(p); }
  private shows(p: Player) { const u = this.h.purse(p.id), s = u && shineOf(u); if (JSON.stringify(s) !== JSON.stringify(p.shine)) this.h.shine(p.id, s); }

  message(id: string, m: { do?: unknown; v?: unknown }) {
    const u = this.h.purse(id), p = this.h.here().find((q) => q.id === id); if (!u || !p) return;
    switch (m.do) {
      case 'see': return this.tell(id, u);
      case 'page': {
        if (townLevel(u) < PAGE.from) return this.note(id, `Нова страница има од ниво ${PAGE.from}`); if (!isWord(m.v)) return this.note(id, `За нова страница напиши: ${PAGE.word}`); if (this.h.busy(id)) return this.note(id, 'Прво заврши го тоа што го почна');
        const l = (u.legacy ??= { turn: 0, base: 0 }); l.turn++; l.base = u.xp; l.lines ??= LINES.map(() => -1); this.h.purses().touch(); this.h.purses().save(); this.h.level(id, 1); this.shows(p); this.h.all(`${p.name} отвори нова страница и почнува пак од ниво 1. Капа долу!`); return this.tell(id, u, true);
      }
      case 'sign': {
        const level = levelOf(u.xp), v = cleanLines(m.v); if (level < PLAQUE.from && !u.legacy?.turn) return this.note(id, `На плочата се запишуваш од ниво ${PLAQUE.from}`); if (!v) return; if (level < PLAQUE.from) v[0] = -1; if (level < PLAQUE.second) v[1] = -1;
        (u.legacy ??= { turn: 0, base: 0 }).lines = v; this.h.purses().touch(); return this.tell(id, u);
      }
      case 'off': { if (!u.legacy?.lines) return; delete u.legacy.lines; if (!u.legacy.turn && Object.keys(u.legacy).length === 2) delete u.legacy; this.h.purses().touch(); return this.tell(id, u); }
    }
  }
  /** Everybody whose name is up: most pages first, then most points. */
  private plaque(): Carved[] {
    return [...this.h.purses().each()].filter((u) => u.legacy?.lines && u.called).sort((a, b) => b.legacy!.turn - a.legacy!.turn || b.xp - a.xp).slice(0, 100).map((u) => ({ name: u.called!, turn: u.legacy!.turn, stars: starsOf(u.xp), ...(levelOf(u.xp) >= LEVELS_MAX && { legend: 1 as const }), lines: u.legacy!.lines! }));
  }
  private tell(id: string, u: Kept, fresh = false) { this.h.tell(id, { t: 'legacy', turn: u.legacy?.turn ?? 0, base: u.legacy?.base ?? 0, ...(u.legacy?.lines && { lines: u.legacy.lines }), plaque: this.plaque(), ...(fresh && { fresh: 1 as const }) }); }
}
