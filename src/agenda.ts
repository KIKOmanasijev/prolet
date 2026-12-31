/** Events people plan in Пролет: what the town told me, the one line that calls me there, and the way into the calendar, which is loaded when somebody opens it (agendabook.ts). The server decides. */
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { headline, RULES, titleOf, type AgendaAsk, type AgendaTold, type Entry, type PlanTold } from '../shared/agenda.js';
import { hour, KINDS, whenOf } from '../shared/evening.js';
import { whenBig } from '../shared/quiz.js';
import type { View } from './quiz.js';
import type { Row } from './todo.js';
import { buzz, make } from './trade.js';

export interface Diary {
  touch: boolean; playing(): boolean; /** nothing important that a line would be in the way of */ calm(): boolean; /** I am in Пролет */ inside(): boolean; /** and who else is */ there(): { id: string; name: string }[]; coins(): number;
  send(m: ClientMsg): void; /** over to Пролет */ go(): void; still(): void; toast(text: string): void; /** what the mayor chose for a day */ special(): { day: number; name: string; about: string } | null; /** who won on Friday */ week(): string; ding(): void;
}
const MIN = 60_000, SEEN = 'prolet-nastani', mins = (ms: number) => `${Math.max(1, Math.ceil(ms / MIN))} мин`;
export const come = (n: number) => (n === 1 ? 'доаѓа 1' : `доаѓаат ${n}`);
const button = (cls: string, text: string, run: () => void) => { const b = make('button', `btn ${cls}`, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };

export class Agenda {
  told: AgendaTold | null = null; private off = 0; private line: { is: 'hello' | 'now' | 'soon'; id?: number; until: number } | null = null; private seen = 0; private wanted: number | null = null; private book: import('./agendabook.js').Book | null = null; private loading = false; private hello = false; private hid = new Set<string>();
  constructor(readonly f: Diary) {
    try { this.seen = Number(localStorage.getItem(SEEN)) || 0; } catch { /* storage blocked */ }
    // Somebody sent me the link of an event
    try { const u = new URL(location.href), id = Number(u.searchParams.get('nastan')); if (u.searchParams.has('nastan')) { u.searchParams.delete('nastan'); history.replaceState(history.state, '', u); if (Number.isInteger(id) && id > 0) this.wanted = id; } } catch { /* no address here */ }
  }
  /** The clock of the town, whatever this machine thinks. */
  get now() { return Date.now() + this.off; }
  ask(m: AgendaAsk) { this.f.send({ t: 'agenda', ...m }); }
  reset() { this.told = this.line = null; this.hello = false; this.book?.close(); }
  plan(id: number | undefined) { return this.told?.plans.find((p) => p.id === id); }

  take(m: ServerMsg): boolean {
    if (m.t !== 'agenda') return false; const { f } = this, first = !this.hello; this.told = m; this.off = Math.abs(m.now - Date.now()) < 400 ? 0 : m.now - Date.now(); const { say } = m, p = this.plan(say?.id);
    if (say && p) {
      if (say.is === 'new') { if (f.calm()) f.toast(`Најава: ${titleOf(p.k, p.who)}, ${whenOf(p.at, this.now)}`); }
      else { this.line = { is: say.is, id: say.id, until: performance.now() + (say.is === 'now' ? 180_000 : 90_000) }; if (f.calm()) f.ding(); if (p.in || p.mine) buzz(120); }
    }
    if (first) { this.hello = true; if (!this.line && headline(m, this.now)) this.line = { is: 'hello', until: performance.now() + 25_000 }; if (this.wanted !== null) { const id = this.wanted; this.wanted = null; setTimeout(() => this.open(id), 900); } }
    if (m.took !== undefined) { this.saw(); this.open(m.took); } this.book?.hear(); return true;
  }

  /* ---------- in the phone and in the list of things to do ---------- */
  /** Announced by others since I last looked. */
  get news() { return this.told?.plans.filter((p) => p.id > this.seen && !p.mine && (!p.st || p.st === 'on')).length ?? 0; }
  saw() { const most = Math.max(this.seen, ...(this.told?.plans.map((p) => p.id) ?? [])); if (most === this.seen) return; this.seen = most; try { localStorage.setItem(SEEN, String(most)); } catch { /* storage blocked */ } }
  get on() { return !!this.told?.on || !!this.told?.plans.some((p) => p.st === 'on' || (!p.st && this.now >= p.at)); }
  /** „Томбола со Ана, денес во 20:00“ */
  next(): string { const e = this.told && headline(this.told, this.now); return e ? (e.on ? `Сега: ${e.name}` : `${e.name}, ${whenOf(e.at, this.now)}`) : `Голема вечер: ${whenBig(this.now)}`; }
  row(): Row { return { icon: 'spark', name: 'Настани', about: this.told?.on ? `Сега во Пролет: ${KINDS[this.told.on.kind]}` : this.next(), tag: this.news ? `${this.news} нови` : undefined, run: () => this.open() }; }
  open(id?: number) {
    this.f.still(); if (this.book) return this.book.show(id); if (this.loading) return; this.loading = true;
    void import('./agendabook.js').then(({ Book }) => { this.book = new Book(this); this.book.show(id); }).catch(() => this.f.toast('Настаните не се вчитаа. Пробај пак.')).finally(() => { this.loading = false; });
  }

  /* ---------- one line ---------- */
  private shut(key: string, run?: () => void) { return () => { this.hid.add(key); this.line = null; run?.(); }; }
  private words(big: string, small: string) { return make('div', 'say', make('b', '', big), make('span', '', make('small', '', small))); }
  /** What to say over the picture, or nothing. */
  view(near: boolean): View | null {
    const { told, f, now } = this; if (!told || !f.calm()) return null; const own = told.plans.find((p) => p.mine && !p.st && now >= p.at - RULES.early * MIN); if (own && near) return this.mine(own);
    const waits = told.plans.find((p) => !p.st && now >= p.at); if (waits && near) { const k = `w${waits.id}`; return this.hid.has(k) ? null : { key: k, kind: 'call', shut: this.shut(k), build: () => [this.words(titleOf(waits.k, waits.who), 'Почнува штом ќе бидат двајца во Пролет')] }; }
    const { line } = this; if (!line) return null; if (performance.now() > line.until) { this.line = null; return null; } if (line.is === 'hello') { const e = headline(told, now); if (!e || (near && e.on)) return null; return this.greets(e); }
    const p = this.plan(line.id); if (!p || (p.st && p.st !== 'on') || near) return null; const title = titleOf(p.k, p.who), key = `${line.is}${p.id}`;
    return { key: `${key}${p.n}`, kind: line.is === 'soon' ? 'soon' : 'call', shut: this.shut(key), build: () => [this.words(line.is === 'soon' ? `Наскоро: ${title}` : `Почнува: ${title}`, line.is === 'soon' ? `Во ${hour(p.at)} во Пролет` : p.n ? `Во Пролет, ${come(p.n)}` : 'Во Пролет, дојди и ти'), button('go', 'Дојди', () => f.go())] };
  }
  private greets(e: Entry): View {
    const p = e.plan, small = e.on ? `Сега во Пролет, до ${hour(e.until)}` : `Денес во ${hour(e.at)}${p?.n ? `, ${come(p.n)}` : ''}`;
    return { key: `h${e.name}${e.on}${p?.in}${p?.n}`, kind: 'call', shut: this.shut('hello'), build: () => [this.words(e.name, small), ...(e.on ? [button('go', 'Дојди', () => this.f.go())] : p && !p.in ? [button('go', 'Доаѓам', () => this.ask({ do: 'going', id: p.id }))] : []), ...(e.on ? [] : [button('', 'Настани', () => { this.line = null; this.open(p?.id); })])] };
  }
  /** For the organiser, from ten minutes before. */
  private mine(p: PlanTold): View {
    const others = this.f.there().length, enough = others + (this.f.inside() ? 1 : 0) >= RULES.enough, left = p.at - this.now;
    return { key: `m${p.id}${enough}${Math.ceil(left / MIN)}`, kind: 'call', build: () => [this.words(titleOf(p.k, p.who), enough ? (left > 0 ? `Во ${hour(p.at)}, за ${mins(left)}. Може и порано` : 'Сите чекаат на тебе') : 'Се чека барем уште еден човек во Пролет'), ...(enough ? [button('go', 'Почни', () => this.ask({ do: 'begin', id: p.id }))] : []), button('', 'Види', () => this.open(p.id))] };
  }
}
