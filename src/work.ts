/** What I earn and what I am doing for it: the purse under the map, the box with the arrow, and the guests who wait for somebody. */
import { levelOf, titleOf, toNext, LEVELS, type Customer, type Job, type Purse } from '../shared/jobs.js';
import type { World } from '../shared/world.js';
import { chip, gained, put } from './medals.js';
import { Motion } from './motion.js';

const $ = <E extends HTMLElement>(s: string) => document.querySelector(s) as E;
export interface Waiting extends Customer { body: Motion }

/** The secret of my purse: the same in every tab, and never shown to anybody but the server. */
export const secret = (() => {
  let k = '';
  try { k = localStorage.getItem('prolet-purse') ?? ''; } catch { /* storage blocked */ }
  if (!/^[\w-]{16,64}$/.test(k)) { k = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem('prolet-purse', k); } catch { /* until this page closes */ } }
  return k;
})();

export class Work {
  purse: Purse | null = null;
  job: Job | null = null;
  guests = new Map<string, Waiting>();
  private ends = 0; private drawn = ''; private dir = NaN;
  constructor(private world: World, quit: () => void) { $('#job-quit').addEventListener('click', () => { $('#job-quit').blur(); quit(); }); }

  private sign = chip();
  /** True when this brought me to a new level. */
  pay(p: Purse) {
    const was = this.purse && this.level; this.purse = p; const level = levelOf(p.xp), b = $('#purse'); b.hidden = false; if (!this.sign.isConnected) b.prepend(this.sign); put(this.sign, level);
    b.querySelector('b')!.textContent = `${p.coins} ден`; b.querySelector('span')!.textContent = p.bills?.length ? `Неплатени сметки: ${p.bills.length}` : `Ниво ${level} · ${titleOf(level)}`; b.classList.toggle('owes', !!p.bills?.length);
    b.querySelector<HTMLElement>('i')!.style.setProperty('--full', `${Math.round(toNext(p.xp) * 100)}%`);
    if (p.got && (p.got.den || p.got.xp >= 3)) this.fly(p.got);
    const up = was !== null && level > was; if (up && p.got) gained(level); return up && !!p.got;
  }
  get level() { return this.purse ? levelOf(this.purse.xp) : 1; }
  /** How far it is to the next level, in words. */
  get next() { const xp = this.purse?.xp ?? 0, l = levelOf(xp); return l >= LEVELS.length ? 'највисоко ниво' : `уште ${LEVELS[l] - xp} поени до ниво ${l + 1}, ${titleOf(l + 1)}`; }
  private fly({ den, xp, what }: { den: number; xp: number; what: string }) {
    const e = document.createElement('div'); e.className = `got${den < 0 ? ' spent' : ''}`;
    e.textContent = [den ? `${den > 0 ? '+' : '−'}${Math.abs(den)} ден` : '', xp ? `+${xp} поени` : '', what].filter(Boolean).join(' · ');
    $('#gains').append(e); setTimeout(() => e.remove(), 3200); while ($('#gains').children.length > 3) $('#gains').firstChild!.remove();
  }

  take(j: Job | null, now: number) { this.job = j; this.ends = j?.left === undefined ? 0 : now + j.left; this.drawn = ''; $('#job').hidden = !j; if (j) this.draw(now, null, 0); }
  /** ahead: the way to the goal as seen now, in radians, 0 is straight on; null without a goal. */
  draw(now: number, ahead: number | null, metres: number) {
    const j = this.job; if (!j) return;
    const left = this.ends ? Math.max(0, this.ends - now) / (j.of ?? 1) : null, text = `${j.text}${j.n ? ` (${j.n[0] + 1} од ${j.n[1]})` : ''}`, far = ahead === null ? '' : `${Math.round(metres)} m`, key = `${text}|${far}|${left === null ? '' : Math.round(left * 100)}`;
    if (key !== this.drawn) {
      this.drawn = key; $('#job-text').textContent = text; $('#job-far').textContent = far;
      const bar = $('#job-left'); bar.hidden = left === null; if (left !== null) { bar.style.setProperty('--full', `${Math.round(left * 100)}%`); bar.classList.toggle('late', left < 0.3); }
    }
    const a = ahead === null ? NaN : Math.round((ahead * 180) / Math.PI / 4) * 4; if (Object.is(a, this.dir)) return;
    this.dir = a; const arrow = $('#job-arrow'); arrow.classList.toggle('none', Number.isNaN(a)); if (!Number.isNaN(a)) arrow.style.transform = `rotate(${a}deg)`;
  }

  /** Everybody who waits; who is new sits or stands there at once. */
  come(list: Customer[]) {
    const here = new Set(list.map((g) => g.id)); for (const id of this.guests.keys()) if (!here.has(id)) this.guests.delete(id);
    for (const g of list) {
      const old = this.guests.get(g.id); if (old) { Object.assign(old, g); continue; }
      const body = new Motion(this.world, g.x, g.y, g.dir); if (g.table !== null && g.seat !== null) body.sit(this.world.tables[g.table].seats[g.seat], true);
      this.guests.set(g.id, { ...g, body });
    }
  }
}
