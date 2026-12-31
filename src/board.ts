/** Everybody in town on one board: Tab. Held, it shows as long as the key is down; a short press leaves it open. */
import { chip, put as badge } from './medals.js';
import './board.css';
import { shineShort, shineWords, type Shine } from '../shared/legacy.js';
import { glyph } from './phone.js';
import { tick } from './account.js';

export interface Row { id: string; name: string; me: boolean; level: number; founder?: boolean; shine?: Shine; title: string; /** where they are or what they do */ doing: string; /** metres from me */ /** has an account */ verified?: boolean; /** not here: since when, in ms */ asleep?: number; far: number; mic: 'on' | 'off' | 'whisper'; talking: boolean; muted: boolean; /** on the phone with me, or with somebody else */ call: 'me' | 'other' | null }
/** The highest level first, me before others of the same level, then by name. */
export const ranked = (rows: Row[]) => [...rows].sort((a, b) => Number(!!a.asleep) - Number(!!b.asleep) || b.level - a.level || Number(b.me) - Number(a.me) || a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
export const distance = (m: number) => (m < 1000 ? `${Math.round(m)} м` : `${(m / 1000).toFixed(1)} км`);
/** Shorter than this and the board stays when the key comes up. */
export const TAP = 260;

type Line = { li: HTMLLIElement; set(r: Row, n: number): void };
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const put = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; };

export class Board {
  private box = make('section', 'panel'); private list = make('ul'); private count = make('span'); private lines = new Map<string, Line>();
  private downAt: number | null = null; private drawn = 0;
  constructor(private rows: () => Row[], private face: (id: string) => HTMLElement, private mute: (id: string) => void, private go: (id: string) => void, private call: (id: string) => void, private report: (id: string) => void) {
    this.box.id = 'board'; this.box.hidden = true; this.box.setAttribute('aria-label', 'Сите во градот');
    const head = make('header'), shut = make('button', 'btn small', 'Затвори'); shut.type = 'button'; shut.addEventListener('click', () => this.close());
    head.append(make('h2', '', 'Во градот'), this.count, shut); this.box.append(head, this.list); document.querySelector('#hud')!.append(this.box);
  }
  get open() { return !this.box.hidden; }
  show() { if (this.open) return; this.box.hidden = false; this.list.scrollTop = 0; this.draw(); }
  close() { this.box.hidden = true; this.downAt = null; }
  /** The key goes down: opens, or closes a board that was left open. */
  press(now: number) { if (this.open) return this.close(); this.show(); this.downAt = now; }
  release(now: number) { if (this.downAt === null) return; const short = now - this.downAt < TAP; this.downAt = null; if (!short) this.close(); }
  /** The page lost the keyboard, so the key will never come up here. */
  lost() { if (this.downAt !== null) this.close(); }
  update(now: number) { if (this.open && now - this.drawn > 250) { this.drawn = now; this.draw(); } }
  draw() {
    if (!this.open) return;
    const rows = ranked(this.rows()), here = new Set(rows.map((r) => r.id)); const here_ = rows.filter((r) => !r.asleep).length, sleep = rows.length - here_; put(this.count, (here_ === 1 ? 'Само ти' : `${here_} луѓе`) + (sleep ? ` · ${sleep} ${sleep === 1 ? 'спие' : 'спијат'}` : ''));
    for (const [id, l] of this.lines) if (!here.has(id)) { l.li.remove(); this.lines.delete(id); }
    // Lines stay the same elements, so that a click never lands on one that was just replaced
    rows.forEach((r, i) => { let l = this.lines.get(r.id); if (!l) this.lines.set(r.id, l = this.line(r)); l.set(r, i + 1); if (this.list.children[i] !== l.li) this.list.insertBefore(l.li, this.list.children[i] ?? null); });
  }
  private line(r: Row): Line {
    const li = make('li', r.me ? 'me' : ''), n = make('i'), who = make('div', 'who-is'), name = make('b'), doing = make('small'), level = make('div', 'level'), lv = make('b'), title = make('small'), sign = chip(), far = make('span', 'far'), mic = make('span', 'mic'), does = make('div', 'does');
    who.append(name, doing); level.append(sign, lv, title); li.append(n, this.face(r.id), who, level, far, mic, does);
    const button = (text: string, run: () => void) => { const b = make('button', 'btn small', text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); this.draw(); }); does.append(b); return b; };
    const ring = r.me ? null : button('', () => this.call(r.id)); if (ring) { ring.classList.add('call'); ring.append(glyph('phone')); }
    const mute = r.me ? null : button('Исклучи звук', () => this.mute(r.id)), go = r.me ? null : button('Оди таму', () => this.go(r.id)), flag = r.me ? null : button('Пријави', () => this.report(r.id)); flag?.classList.add('flag');
    return { li, set: (q, k) => {
      put(n, String(k)); const called = q.me ? `${q.name} (ти)` : q.name; const shine = shineShort(q.shine), is = `${called}${q.verified}${shine}`; if (name.dataset.is !== is) { name.dataset.is = is; name.textContent = called; if (q.verified) name.append(tick()); if (shine) name.append(make('span', 'shine', shine)); name.title = shineWords(q.shine); } li.classList.toggle('asleep', !!q.asleep); if (ring) ring.hidden = !!q.asleep; if (mute) mute.hidden = !!q.asleep; put(doing, q.doing); put(lv, `Ниво ${q.level}`); badge(sign, q.level, q.founder, q.shine?.t); level.title = q.title; put(title, q.title); put(far, q.me ? '' : distance(q.far));
      put(mic, q.asleep ? '' : q.muted ? 'без звук' : q.mic === 'whisper' ? 'шепоти' : q.mic === 'off' ? 'без микрофон' : q.talking ? 'зборува' : 'со микрофон');
      li.classList.toggle('talking', q.talking && !q.muted); li.classList.toggle('muted', q.muted); li.classList.toggle('quiet', q.mic === 'off');
      if (ring) { const s = q.call ?? ''; if (ring.dataset.call !== s) { ring.dataset.call = s; ring.title = q.call === 'me' ? 'Прекини' : q.call ? 'На телефон' : 'Јави се'; } ring.setAttribute('aria-label', q.call === 'me' ? `Прекини со ${q.name}` : `Јави се: ${q.name}`); }
      if (mute) { put(mute, q.muted ? 'Врати звук' : 'Исклучи звук'); mute.setAttribute('aria-pressed', String(q.muted)); mute.setAttribute('aria-label', `${q.muted ? 'Врати звук' : 'Исклучи звук'} ${q.name}`); go!.setAttribute('aria-label', `Оди кај ${q.name}`); flag!.setAttribute('aria-label', `Пријави: ${q.name}`); }
    } };
  }
}
