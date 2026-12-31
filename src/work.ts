/** What I earn and what I am doing for it: the purse under the map, the box with the arrow, and the guests who wait for somebody. */
import { pageXp, townLevel } from '../shared/legacy.js';
import { drinkName, levelOf, titleOf, toNext, LEVELS, type Customer, type Job, type Purse } from '../shared/jobs.js';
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
  /** Where somebody new should go, while there is no work. */ hint: Job | null = null;
  private ends = 0; private drawn = ''; private dir = NaN; private came = 0; /** who is next, when I decide */ private aim = ''; private row = document.createElement('div');
  constructor(private world: World, quit: () => void) {
    $('#job-quit').addEventListener('click', () => { $('#job-quit').blur(); if (this.job) quit(); else this.point(null); }); this.row.id = 'job-hands'; this.row.hidden = true; $('#job > div').append(this.row);
  }
  point(h: { text: string; x: number; y: number } | null) { this.hint = h && !this.job ? { k: 'waiter', ...h, r: 1 } : null; if (this.job) return; this.drawn = ''; this.row.hidden = true; $('#job').hidden = !this.hint; }

  private sign = chip();
  /** True when this brought me to a new level. */
  pay(p: Purse, founder = false) {
    const was = this.purse && this.shown; this.purse = p; const level = this.shown, b = $('#purse'); b.hidden = false; if (!this.sign.isConnected) b.prepend(this.sign); put(this.sign, level, founder, p.turn);
    b.querySelector('b')!.textContent = `${p.coins} ден`; b.querySelector('span')!.textContent = p.bills?.length ? `Неплатени сметки: ${p.bills.length}` : `Ниво ${level} · ${titleOf(level)}`; b.classList.toggle('owes', !!p.bills?.length);
    b.querySelector<HTMLElement>('i')!.style.setProperty('--full', `${Math.round(toNext(pageXp(p)) * 100)}%`);
    if (p.got && (p.got.den || p.got.xp >= 3)) this.fly(p.got);
    const up = was !== null && level > was; if (up) gained(level, founder, p.turn); return up;
  }
  /** What was ever reached opens the work of the town; `shown` is what everybody sees. The same until somebody begins a new page. */
  get level() { return this.purse ? levelOf(this.purse.xp) : 1; }
  get shown() { return townLevel(this.purse); }
  /** How far it is to the next level, in words. */
  get next() { const xp = pageXp(this.purse), l = levelOf(xp); return l >= LEVELS.length ? 'највисоко ниво' : `уште ${LEVELS[l] - xp} поени до ниво ${l + 1}, ${titleOf(l + 1)}`; }
  private fly({ den, xp, what }: { den: number; xp: number; what: string }) {
    const e = document.createElement('div'); e.className = `got${den < 0 ? ' spent' : ''}`;
    e.textContent = [den ? `${den > 0 ? '+' : '−'}${Math.abs(den)} ден` : '', xp ? `+${xp} поени` : '', what].filter(Boolean).join(' · ');
    $('#gains').append(e); setTimeout(() => e.remove(), 3200); while ($('#gains').children.length > 3) $('#gains').firstChild!.remove();
  }

  take(j: Job | null, now: number) { this.job = j; this.came = now; this.ends = j?.left === undefined ? 0 : now + j.left; this.drawn = ''; $('#job').hidden = !j; this.hint = null; this.hold(); if (j) this.draw(now, null, 0); }
  /** What I carry, one button for each: the arrow shows the one I tap. */
  private hold() {
    const j = this.job, l = j?.hands ?? []; this.row.hidden = !l.length; if (!l.some((h) => h.who === this.aim)) this.aim = '';
    this.row.replaceChildren(...l.map((h) => {
      const b = document.createElement('button'), what = h.cond !== undefined ? `${h.load ? 'Стока' : h.cake ? 'Торта' : 'Храна'}, ${h.cond} % цела` : h.drink !== undefined ? drinkName(h.drink) : '?'; b.type = 'button'; b.className = 'btn'; b.disabled = h.left === undefined; b.dataset.who = h.who;
      b.append(h.who, Object.assign(document.createElement('small'), { textContent: what }), document.createElement('i')); b.addEventListener('click', () => { b.blur(); this.aim = h.who; }); return b;
    }));
  }
  /** Who is next: whoever is right here, then the one I chose. */
  aims(x: number, y: number, now: number) {
    const j = this.job, l = j?.hands; if (!j || !l?.length || l[0].left === undefined) return; const far = (h: (typeof l)[number]) => Math.hypot(h.x - x, h.y - y), near = [...l].sort((a, b) => far(a) - far(b))[0], h = far(near) <= j.r ? near : l.find((q) => q.who === this.aim) ?? l[0];
    Object.assign(j, { x: h.x, y: h.y, act: h.act, of: h.of }); this.ends = this.came + h.left!; if (h.drink !== undefined) j.drink = h.drink;
    l.forEach((q, i) => { const b = this.row.children[i] as HTMLElement | undefined, bar = b?.querySelector('i'); if (!b || !bar) return; const part = Math.max(0, this.came + q.left! - now) / q.of!, full = `${Math.round(part * 100)}%`; if (bar.style.getPropertyValue('--full') !== full) bar.style.setProperty('--full', full); bar.classList.toggle('late', part < 0.3); const on = String(q === h); if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on); });
  }
  /** ahead: the way to the goal as seen now, in radians, 0 is straight on; null without a goal. */
  draw(now: number, ahead: number | null, metres: number) {
    const j = this.job ?? this.hint; if (!j) return;
    const left = this.job && this.ends ? Math.max(0, this.ends - now) / (j.of ?? 1) : null, text = `${j.text}${j.n ? ` (${j.n[0] + 1} од ${j.n[1]})` : ''}`, far = ahead === null ? '' : `${Math.round(metres)} m`, key = `${text}|${far}|${left === null ? '' : Math.round(left * 100)}`;
    if (key !== this.drawn) {
      this.drawn = key; $('#job-text').textContent = text; $('#job-far').textContent = far;
      const bar = $('#job-left'); bar.hidden = left === null; bar.classList.toggle('calm', !!j.wait); if (left !== null) { bar.style.setProperty('--full', `${Math.round((j.wait ? 1 - left : left) * 100)}%`); bar.classList.toggle('late', !j.wait && left < 0.3); }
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
