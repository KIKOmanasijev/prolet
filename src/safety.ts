/** Reporting somebody, whom I blocked, and the pages with the rules. */
import './safety.css';
import { MAX_NOTE, REASONS, type Reason } from '../shared/safety.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { APP, SITE } from './site.js';

const KEEP = 'prolet-blocked', MOST = 60;
/** `known`: my account keeps the list, so what the server says is right. */
interface Kept { known?: boolean; who: [string, string][] }
const read = (): Kept => { try { const s = JSON.parse(localStorage.getItem(KEEP) ?? 'null'); if (Array.isArray(s?.who)) return { known: !!s.known, who: s.who.filter((x: unknown) => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string') }; } catch { /* storage blocked */ } return { who: [] }; };
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '', ...kids: Node[]) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; e.append(...kids); return e; };

export const PAGES: [string, string][] = [['Правила и услови', '/terms.html'], ['Приватност', '/privacy.html'], ['Пиши ни', '/contact.html'], ['Бришење профил', '/delete.html']];
export const page = (path: string, text: string) => { const a = make('a', 'link', text); a.href = SITE + path; a.target = '_blank'; a.rel = 'noopener'; return a; };

export interface Town { send(m: ClientMsg): void; name(id: string): string; toast(text: string): void; /** opens; stop walking */ before(): void; /** the list changed: voices to connect or not */ changed(): void }
export class Safety {
  private kept = read(); private who = new Map(this.kept.who);
  private box = make('dialog', 'panel');
  constructor(private at: Town) {
    this.box.id = 'safety'; this.box.setAttribute('aria-labelledby', 'safety-title'); document.body.append(this.box);
    this.box.addEventListener('click', (e) => { if (e.target === this.box) this.box.close(); }); this.box.addEventListener('keydown', (e) => e.stopPropagation());
  }
  get open() { return this.box.open; }
  has(id: string) { return this.who.has(id); }
  private save() { try { localStorage.setItem(KEEP, JSON.stringify({ known: this.kept.known, who: [...this.who].slice(-200) })); } catch { /* until this page closes */ } this.at.changed(); }
  block(id: string, on: boolean, quiet = false) {
    const name = this.who.get(id) || this.at.name(id); this.who.delete(id); if (on) this.who.set(id, name); this.save(); this.at.send({ t: 'block', id, on });
    if (!quiet) this.at.toast(on ? `Блокирано: ${name}. Не се слушате, не се читате и не можете да се јавите.` : `Одблокирано: ${name}`);
  }
  /** From the server; true when it was for here. */
  hear(m: ServerMsg): boolean {
    if (m.t === 'welcome') { if (!this.kept.known) for (const id of [...this.who.keys()].slice(-MOST)) this.at.send({ t: 'block', id, on: true }); return false; }
    if (m.t === 'blocks') { this.kept.known = true; this.who = new Map(m.who); this.save(); return true; }
    if (m.t === 'reported') { this.at.toast(m.ok ? 'Пријавата стигна. Фала ти, ќе ја погледнеме.' : 'Премногу пријави. Обиди се повторно за еден час.'); return true; }
    return false;
  }
  private show(title: string, ...rest: Node[]) {
    this.at.before(); const h = make('h2', '', title); h.id = 'safety-title'; const shut = make('button', 'btn small', 'Затвори'); shut.type = 'button'; shut.addEventListener('click', () => this.box.close());
    this.box.replaceChildren(h, ...rest, shut); if (!this.box.open) this.box.showModal(); this.box.scrollTop = 0;
  }
  report(id: string) {
    const name = this.at.name(id), form = make('form'), list = make('div', 'why'), note = make('textarea'), too = make('input'), send = make('button', 'btn big', 'Пријави');
    list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', 'Причина');
    for (const [k, text] of Object.entries(REASONS)) { const i = make('input'); Object.assign(i, { type: 'radio', name: 'why', value: k, required: true }); list.append(make('label', '', '', i, make('span', '', text))); }
    Object.assign(note, { maxLength: MAX_NOTE, rows: 2, placeholder: 'Што се случи? (не мора)' }); note.setAttribute('aria-label', 'Што се случи'); Object.assign(too, { type: 'checkbox', checked: !this.has(id) }); send.type = 'submit';
    form.append(list, note, ...(this.has(id) ? [] : [make('label', 'too', '', too, make('span', '', 'И блокирај: да не се слушаме и читаме'))]), send);
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const why = new FormData(form).get('why') as Reason; this.box.close(); this.at.send({ t: 'report', id, why, ...(note.value.trim() && { note: note.value }) });
      if (too.checked && !this.has(id)) this.block(id, true, true);
    });
    this.show(`Пријави: ${name}`, make('p', '', 'Со пријавата ги праќаш и последните пораки што ги напиша тој играч. Никому не му се кажува кој пријавил.'), form);
  }
  /** What is in the phone under „Безбедност“. */
  home() {
    const list = make('ul'); for (const [id, name] of this.who) { const b = make('button', 'btn small', 'Одблокирај'); b.type = 'button'; b.setAttribute('aria-label', `Одблокирај: ${name}`); b.addEventListener('click', () => { this.block(id, false); this.home(); }); list.append(make('li', '', '', make('b', '', name || 'Играч'), b)); }
    this.show('Безбедност', make('p', '', 'Некој те навредува или мачи? Допри го играчот, или најди го во „Луѓе“, па избери „Пријави“ или „Блокирај“.'), make('h3', '', 'Блокирани'), this.who.size ? list : make('p', 'fine', 'Никој.'), make('h3', '', 'Правила'), make('nav', '', '', ...PAGES.map(([t, p]) => page(p, t))));
  }
}
/** Under the button on the start page: who comes in agrees. */
export function agree(at: HTMLElement) { at.append('Со влегување ги прифаќаш ', page('/terms.html', 'правилата'), ' и ', page('/privacy.html', 'приватноста'), '. Без навреди и мачење.', ...(APP ? [' За глас и пораки треба профил.'] : [])); }
