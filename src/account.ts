/** My account: a code by email instead of a password. A guest needs none of this. */
import './account.css';
import { CODE_WAIT, DIGITS, SESSION, type AccountAsk, type AccountTold } from '../shared/account.js';
import type { Look } from '../shared/look.js';
import { SITE } from './site.js';
import { secret } from './work.js';

const KEEP = 'prolet-account';
let session: string | null = null;
try { const s = localStorage.getItem(KEEP); if (s && SESSION.test(s)) session = s; } catch { /* storage blocked */ }
export const mySession = () => session;
function keep(s: string | null) { session = s; try { if (s) localStorage.setItem(KEEP, s); else localStorage.removeItem(KEEP); } catch { /* until this page closes */ } }
/** The town no longer knows it, or I sign out: this browser is a guest again, who begins from nothing. */
export function forget() {
  keep(null);
  try { localStorage.removeItem('prolet-purse'); localStorage.removeItem('prolet-blocked'); sessionStorage.removeItem('prolet-key'); const s = JSON.parse(localStorage.getItem('prolet') ?? '{}'); delete s.bag; localStorage.setItem('prolet', JSON.stringify(s)); } catch { /* fine */ }
}

const WHY: Record<Extract<AccountTold, { ok: false }>['why'], string> = {
  mail: 'Провери ја адресата: нешто не е во ред.', wait: 'Кодот е веќе пратен. Почекај една минута за нов.', code: 'Кодот не е точен. Обиди се пак.', old: 'Овој код веќе не важи. Побарај нов.',
  many: 'Премногу обиди. Обиди се повторно за еден час.', off: 'Профилите моментално не работат. Влези како гостин.', send: 'Пораката не можеше да се прати. Обиди се повторно.', none: 'Нема таков профил.',
};
async function ask(m: AccountAsk): Promise<AccountTold> {
  try { const r = await fetch(`${SITE}/api/account`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m) }); return await r.json(); } catch { return { ok: false, why: 'send' }; }
}
/** The sign of a verified account, beside a name. */
export function tick() {
  const s = document.createElement('span'); s.className = 'tick'; s.title = 'Потврден профил'; s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Потврден профил');
  s.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.500"/><path d="M4.600 8.300 7 10.600 11.500 5.700"/></svg>'; return s;
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
export interface Home { /** what a new account begins with */ me(): { name: string; look: Look }; /** I am in: `fresh` when it was just made */ done(m: { fresh: boolean; name: string; look?: Look }): void; /** signed out */ left(): void; /** opens; stop walking */ before(): void }

export class AccountBox {
  /** accounts can be made in this town */ ready = false;
  private box = make('dialog', 'panel'); private mail = ''; private sent = 0; private clock = 0;
  constructor(private home: Home, private changed: () => void) {
    this.box.id = 'account'; this.box.setAttribute('aria-labelledby', 'account-title'); document.body.append(this.box);
    this.box.addEventListener('click', (e) => { if (e.target === this.box) this.box.close(); }); this.box.addEventListener('close', () => clearInterval(this.clock));
    this.box.addEventListener('keydown', (e) => e.stopPropagation());
    void fetch(`${SITE}/api/stats`, { cache: 'no-store' }).then((r) => r.json()).then((s) => { this.ready = !!s.accounts; this.changed(); }).catch(() => {});
  }
  get open() { return this.box.open; }
  show() { this.home.before(); if (session) this.mine(); else this.address(); if (!this.box.open) this.box.showModal(); this.box.querySelector('input')?.focus(); }
  private button(cls: string, text: string, run?: () => void) { const b = make('button', cls, text); b.type = run ? 'button' : 'submit'; if (run) b.addEventListener('click', run); return b; }
  private page(title: string, text: string, ...rest: Node[]) { clearInterval(this.clock); const h = make('h2', '', title); h.id = 'account-title'; this.box.replaceChildren(h, make('p', '', text), ...rest, this.button('btn small', 'Затвори', () => this.box.close())); }
  private form(label: string, input: HTMLInputElement, button: string, run: () => Promise<string | null>) {
    const f = make('form'), l = make('label', '', label), b = this.button('btn big', button), say = make('p', 'wrong'); say.setAttribute('role', 'alert'); input.id = 'account-input'; l.htmlFor = input.id; f.append(l, input, say, b);
    f.addEventListener('submit', async (e) => { e.preventDefault(); if (b.disabled) return; b.disabled = true; say.textContent = ''; const wrong = await run(); b.disabled = false; if (wrong) { say.textContent = wrong; input.focus(); input.select(); } });
    return f;
  }
  private address() {
    const i = make('input'); Object.assign(i, { type: 'email', required: true, autocomplete: 'email', placeholder: 'ime@primer.mk', value: this.mail, maxLength: 254 });
    this.page('Твој профил', 'Парите, нивото и местото во градот ти остануваат, и на друг уред. Нема лозинка: ќе ти пратиме код на е-пошта.', this.form('Е-пошта', i, 'Прати ми код', async () => {
      this.mail = i.value.trim(); const m = await ask({ do: 'code', mail: this.mail }); if (!m.ok && m.why !== 'wait') return WHY[m.why];
      if (m.ok) this.sent = Date.now(); this.code(); this.box.querySelector('input')?.focus(); return null;
    }), make('p', 'fine', 'Адресата ја користиме само за кодот. Другите не ја гледаат.'));
  }
  private code() {
    const i = make('input', 'code'); Object.assign(i, { inputMode: 'numeric', autocomplete: 'one-time-code', required: true, maxLength: DIGITS + 1, placeholder: '000 000' });
    const again = this.button('link', '', () => void (async () => { again.disabled = true; const m = await ask({ do: 'code', mail: this.mail }); if (m.ok) { this.sent = Date.now(); note.textContent = 'Пративме нов код.'; } else note.textContent = WHY[m.why]; })()), note = make('p', 'fine');
    const f = this.form(`Кодот од ${DIGITS} цифри`, i, 'Потврди', async () => {
      const { name, look } = this.home.me(), m = await ask({ do: 'login', mail: this.mail, code: i.value.replace(/\D/g, ''), purse: secret, name, look }); if (!m.ok) return WHY[m.why];
      if (!m.session) return WHY.send; keep(m.session); this.box.close(); this.changed(); this.home.done({ fresh: !!m.fresh, name: m.name ?? name, look: m.look }); return null;
    });
    i.addEventListener('input', () => { if (i.value.replace(/\D/g, '').length === DIGITS) f.requestSubmit(); });
    this.page('Провери ја поштата', `Пративме код на ${this.mail}. Погледни и во спам.`, f, note, again, this.button('link', 'Друга адреса', () => { this.address(); this.box.querySelector('input')?.focus(); }));
    const draw = () => { const left = Math.ceil((this.sent + CODE_WAIT - Date.now()) / 1000); again.disabled = left > 0; again.textContent = left > 0 ? `Нов код за ${left}` : 'Прати нов код'; }; draw(); this.clock = window.setInterval(draw, 500);
  }
  private mine() {
    const name = make('p', 'name', this.home.me().name); name.append(tick());
    this.page('Твојот профил', 'Кога ќе излезеш, заспиваш на истото место. Кога ќе се вратиш, продолжуваш оттаму.', name, this.button('btn', 'Одјави се', () => void (async () => { const s = session; if (s) await ask({ do: 'out', session: s }); forget(); this.box.close(); this.home.left(); })()), this.button('link', 'Избриши го профилот', () => this.gone()));
  }
  /** Asks once more, then everything is deleted for ever. */
  private gone() {
    const say = make('p', 'wrong'), b = this.button('btn danger', 'Избриши засекогаш', () => void (async () => {
      b.disabled = true; say.textContent = ''; const m = await ask({ do: 'delete', session: session! }); b.disabled = false; if (!m.ok && m.why !== 'none') { say.textContent = m.why === 'send' ? 'Нема врска. Обиди се повторно.' : WHY[m.why]; return; }
      forget(); try { sessionStorage.setItem('prolet-said', 'Профилот е избришан.'); } catch { /* fine */ } this.box.close(); this.home.left();
    })()); say.setAttribute('role', 'alert');
    this.page('Да се избрише профилот?', 'Се бришат парите, нивото, колата, местата, говорната пошта и адресата. Веднаш и засекогаш: ова не може да се врати.', say, b, this.button('btn', 'Задржи го', () => this.mine()));
  }
}
