/** Fines and sentences on the screen: the bar that stays while something waits, the page with every paper, the officer's question, and what one can do inside. */
import './law.css';
import { comes, helps, LEAVE, left, leastOf, long, SHORTER, SIZES, TASKS, toneOf, urgent, VISIT, when, type Inside, type LawTold, type Paper } from '../shared/law.js';
import { LITTER, type Purse } from '../shared/jobs.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { GATE, shut } from '../shared/station.js';

/** What this needs from the page. */
export interface LawPage {
  send(m: ClientMsg): void; toast(text: string): void; /** stop walking, and close what is open */ still(): void; purse(): Purse | null; people(): { id: string; name: string }[];
  /** the server has put me there */ put(x: number, y: number): void; /** shows me the way to work for the town */ park(): void; sound(what: 'coins' | 'bad' | 'gate'): void; playing(): boolean;
}
type Page = 'bills' | 'back' | 'inside' | 'ask' | 'vouch' | 'began';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string, run: () => void, cls = 'btn') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const put = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
/** What leaves a mark asks once more, in the button itself. */
function sure(text: string, again: string, run: () => void, cls = 'btn') {
  let until = 0; const b = make('button', cls, text); b.type = 'button';
  b.addEventListener('click', () => { b.blur(); if (Date.now() < until) return run(); until = Date.now() + 5000; b.textContent = again; b.classList.add('sure'); setTimeout(() => { if (b.isConnected) { b.textContent = text; b.classList.remove('sure'); } }, 5000); }); return b;
}
const LITTLE = ['📄', '🥫', '🍾', '🍌'];

export class LawBox {
  private now: LawTold | null = null; private off = 0;
  private bar = make('section'); private word = make('em'); private what = make('b'); private rest = make('span'); private next = make('small'); private text = make('button', 'text'); private act = make('button', 'btn go'); private say = make('i', 'say');
  private box = make('dialog', 'panel'); private shown: Page | null = null; private title = make('h2'); private body = make('div', 'body'); private foot = make('footer');
  /** the paper on the bar, since when, and what the screen reader heard */ private at = -1; private since = 0; private key = ''; private told = ''; /** clocks on an open page */ private clocks: [HTMLElement, () => string][] = []; private parting = -1; private asked = false; private run = () => {};
  constructor(private f: LawPage) {
    const { bar, box } = this; bar.id = 'due'; bar.hidden = true; bar.setAttribute('aria-label', 'Што чека на тебе'); this.text.type = this.act.type = 'button'; this.say.setAttribute('aria-live', 'polite');
    this.text.append(this.word, this.what, this.rest, this.next); bar.append(this.text, this.act, this.say); document.querySelector('#gains')!.before(bar);
    this.text.addEventListener('click', () => { this.text.blur(); this.open(); }); this.act.addEventListener('click', () => { this.act.blur(); this.run(); });
    box.id = 'law'; box.append(make('header', '', this.title), this.body, this.foot); document.body.append(box);
    box.addEventListener('cancel', (e) => { if (this.shown === 'ask') e.preventDefault(); }); box.addEventListener('close', () => { if (this.shown === 'ask' && this.now?.ask) return box.showModal(); this.shown = null; this.parting = -1; });
    box.addEventListener('click', (e) => { if (e.target === box && this.shown !== 'ask') box.close(); }); // beside it
    setInterval(() => this.tick(), 500);
  }
  private get clock() { return Date.now() + this.off; }
  /** I serve a sentence, in the room. */
  get inside() { const i = this.now?.in; return !!i && i.until > this.clock && !((i.out ?? 0) > this.clock); }
  /** What E does in there. */
  use(me: { x: number; y: number }) { return this.inside ? { label: 'Што може овде?', x: me.x, y: me.y - 1.4, hint: !this.box.open, run: () => this.open() } : null; }
  reset() { this.now = null; shut.delete(GATE); this.bar.hidden = true; this.shown = null; if (this.box.open) this.box.close(); }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'law') return false; const was = this.now, had = this.inside; this.now = m; this.off = m.now - Date.now();
    if (m.at) this.f.put(m.at.x, m.at.y); const on = this.inside; if (on) shut.add(GATE); else shut.delete(GATE); if (had !== on || m.began) this.f.sound('gate');
    if (m.ask && !was?.ask) { this.asked = false; this.show('ask'); this.f.sound('bad'); } else if (!m.ask && this.shown === 'ask') { this.shown = null; this.box.close(); }
    if (m.began) this.show('began'); else if (m.back && !m.ask) this.show('back'); else if (m.vouch && !was?.vouch && !m.ask) this.show('vouch');
    else if (this.shown === 'vouch' && !m.vouch) this.box.close(); else if ((this.shown === 'inside' || this.shown === 'began') && !m.in) this.box.close(); else if (this.shown) this.draw();
    this.key = ''; this.tick(); return true;
  }

  /** The page behind the bar. */
  open() { if (!this.now) return; this.f.send({ t: 'law', do: 'see' }); this.show(this.now.in ? 'inside' : 'bills'); }
  bills() { if (this.now) this.show('bills'); }
  private show(page: Page) { this.f.still(); this.shown = page; this.parting = -1; this.draw(); if (!this.box.open) this.box.showModal(); this.title.tabIndex = -1; this.title.focus(); this.body.scrollTop = 0; } // never on a button: whoever is typing must not choose by accident

  /* ---------- the bar ---------- */
  private tick() {
    const m = this.now; if (!m || !this.f.playing()) return; const t = this.clock;
    for (const [e, say] of this.clocks) if (e.isConnected) put(e, say());
    if (this.shown === 'ask' && !this.asked && document.visibilityState === 'visible') { this.asked = true; this.f.send({ t: 'law', do: 'seen' }); }
    const all = urgent(m.bills, t), first = all[0]; let tone = '', word = '', what = '', rest = '', next = '', act = '', run = () => this.open(), at = -1; const i = m.in;
    if (i && i.until > t) {
      const out = (i.out ?? 0) > t; tone = 'cell'; word = out ? 'Надвор со пријател' : 'Затвор'; what = out ? `уште ${left(i.out! - t)}` : `уште ${left(i.until - t)}`; rest = out ? '' : `слободно ${when(i.until, t)}`; next = out ? 'Потоа се враќаш во затворот. Без работа и без волан.' : 'Можеш да зборуваш, да играш табла и да примаш гости.'; act = out ? '' : 'Што може?';
    } else if (m.duty) {
      const { n, near } = m.duty; tone = 'duty'; word = 'Патрола'; what = n === 1 ? 'Има 1 потерница во градот' : `Има ${n} потерници во градот`; next = near ? `${near.name} е тука, со неплатена казна.` : 'Ќе видиш кој е кога ќе бидеш блиску.'; act = near ? 'Провери' : ''; run = () => (near ? this.f.send({ t: 'law', do: 'check', id: near.id }) : this.open());
    } else if (first) {
      const { p } = first, poor = (this.f.purse()?.coins ?? 0) < p.den, [c, w] = toneOf(p); at = first.i; tone = c; word = w; what = p.what.replace(/,.*/, ''); act = poor ? 'Плати дел' : 'Плати'; run = () => (poor ? (this.bills(), this.part(at)) : this.pay(at, p));
      rest = `${den(p.den)} ден${p.due && p.due > t ? ` · уште ${left(p.due - t)}` : p.k === 0 && p.step === 4 ? ' · те бараат' : ''}${all.length > 1 ? ` · +${all.length - 1}` : ''}`; next = p.next && p.due ? `потоа ${den(p.next)} ден` : ''; this.text.title = comes(p, t, m.hours);
      this.bar.dataset.long = comes(p, t, m.hours);
    } else if (m.cool && m.cool > t) { tone = 'thin'; what = `Чисто досие за ${left(m.cool - t)}`; }
    const key = [tone, word, what, rest, next, act].join('|'); this.bar.hidden = !tone; if (key !== this.key) {
      this.key = key; this.bar.className = tone; put(this.word, word); put(this.what, what); put(this.rest, rest); put(this.next, at >= 0 ? `${this.bar.dataset.long}` : next); this.next.dataset.short = at >= 0 ? next : ''; put(this.act, act); this.act.hidden = !act; if (at < 0) this.text.title = '';
    }
    this.run = run; const news = `${tone}${at}${word}${m.bills.length}`; if (news !== this.told) { this.told = news; put(this.say, [word, what, rest, next].filter(Boolean).join('. ')); }
    // Only what was really in front of my eyes counts as seen
    const id = at < 0 ? -1 : at + first!.p.den * 100; if (id !== this.at) { this.at = id; this.since = performance.now(); }
    if (at >= 0 && first!.p.fresh && document.visibilityState === 'visible' && performance.now() - this.since > 2500 && this.visible()) { this.since = performance.now(); this.f.send({ t: 'law', do: 'seen', i: at, v: first!.p.den }); }
  }
  private visible() { const r = this.bar.getBoundingClientRect(), e = r.width ? document.elementFromPoint(r.left + r.width / 3, r.top + r.height / 2) : null; return !!e && this.bar.contains(e); }
  private pay(i: number, p: Paper) { this.f.sound('coins'); this.f.send({ t: 'law', do: 'pay', i, v: p.den }); }
  private part(i: number) { this.parting = i; this.draw(); }

  /* ---------- the pages ---------- */
  private live(tag: 'span' | 'p' | 'strong' | 'small', cls: string, say: () => string) { const e = make(tag, cls, say()); this.clocks.push([e, say]); return e; }
  private draw() {
    const m = this.now; if (!m || !this.shown) return; this.clocks = []; const at = this.body.scrollTop, close = button('Затвори', () => this.box.close());
    const [title, body, foot]: [string, Node[], Node[]] = this.shown === 'ask' ? this.asks(m) : this.shown === 'vouch' ? this.vouch(m) : this.shown === 'inside' ? ['Во затвор', this.cell(m), [close]] : this.shown === 'began' ? this.began(m) : this.shown === 'back' ? ['Додека те немаше', this.back(m), [button('Јасно', () => this.box.close(), 'btn go')]] : ['Сметки', this.papers(m), [close]];
    put(this.title, title); this.box.setAttribute('aria-label', title); this.body.replaceChildren(...body); this.foot.replaceChildren(...foot); this.body.scrollTop = at;
  }
  private record(m: LawTold) { return m.cool && m.cool > this.clock ? make('p', 'tip', `Чисто досие: ${when(m.cool, this.clock)}. Следната казна дотогаш би била ${long(m.worse ?? m.hours)}.`) : make('p', 'tip good', 'Чисто досие. Така се вози низ живот!'); }
  private papers(m: LawTold): Node[] {
    const coins = this.f.purse()?.coins ?? 0; if (!m.bills.length) return [this.record(m), make('p', '', 'Ништо не должиш. Градот ти се заблагодарува.')];
    return [this.record(m), ...urgent(m.bills, this.clock).map(({ p, i }) => this.row(m, p, i, coins)), make('p', 'small', 'Доктор, пајак и слично никогаш не носат полиција.')];
  }
  private row(m: LawTold, p: Paper, i: number, coins: number) {
    const [tone, word] = toneOf(p), card = make('section', `card ${tone}`), poor = coins < p.den, say = () => (p.due && p.due > this.clock ? `уште ${left(p.due - this.clock)}` : '');
    card.append(make('div', 'title', make('b', '', p.what), make('strong', '', `${den(p.den)} ден`)), make('div', 'state', ...(word ? [make('em', '', word)] : []), this.live('span', '', say)), this.live('p', '', () => comes(p, this.clock, m.hours)));
    const row = make('div', 'row', button(poor ? `Плати ${den(p.den)} · имаш ${den(coins)}` : `Плати ${den(p.den)} ден`, () => this.pay(i, p), 'btn go')); if (poor) (row.firstChild as HTMLButtonElement).disabled = true;
    if (p.den > 1) row.append(button('Плати дел', () => this.part(this.parting === i ? -1 : i))); if (p.k !== 2) row.append(button(p.work ? 'Откажи одработување' : 'Одработи', () => { this.f.send({ t: 'law', do: 'work', i, v: p.den }); if (!p.work) { this.box.close(); this.f.park(); } }));
    card.append(row); if (p.work) card.append(make('small', '', 'Ја одработуваш: заработката од паркот и Серџо оди тука, за половина повеќе.'));
    if (this.parting === i) { const parts = [...new Set([0.1, 0.25, 0.5].map((x) => Math.max(leastOf(p.den), Math.ceil(p.den * x))))].filter((x) => x < p.den); card.append(make('div', 'row', ...parts.map((x) => { const b = button(`${den(x)} ден${p.k === 0 && helps({ den: p.den, what: '', k: 0 }, x) ? ' · +3 дена' : ''}`, () => { this.parting = -1; this.f.sound('coins'); this.f.send({ t: 'law', do: 'part', i, v: p.den, den: x }); }); b.disabled = coins < x; return b; })), make('small', '', p.k === 0 ? 'Од четвртина нагоре добиваш уште 3 дена, најмногу три пати.' : 'Плати колку можеш.')); }
    return card;
  }
  private back(m: LawTold): Node[] { return [...(m.over ? [make('p', 'tip good', 'Казната заврши додека те немаше. Слободно е!')] : []), ...(m.bills.length ? [make('p', '', 'Ова те чека. Рокот стои кај секоја сметка.'), ...this.papers(m)] : [this.record(m)])]; }

  /** An officer stands in front of me. Three ways, and a minute. */
  private asks(m: LawTold): [string, Node[], Node[]] {
    const a = m.ask!, end = this.clock + a.left, coins = this.f.purse()?.coins ?? 0, answer = (v: number) => this.f.send({ t: 'law', do: 'answer', v }), pay = button(coins < a.den ? `Плати ${den(a.den)} · имаш ${den(coins)}` : `Плати ${den(a.den)} ден`, () => answer(0), 'btn go');
    const all = [pay, ...(a.work ? [button('Одработи во паркот', () => { answer(1); this.f.park(); })] : []), sure(`Одбиј: ${long(m.hours)} затвор`, `Сигурно? ${long(m.hours)} затвор`, () => answer(2), 'btn no')];
    if (!this.asked) { for (const b of all) b.disabled = true; setTimeout(() => { for (const b of all) b.disabled = b === pay && coins < a.den; }, 1200); } else pay.disabled = coins < a.den;
    return [a.by, [make('p', 'big', `„Добар ден. Имаш неплатена казна: ${den(a.den)} ден.“`), make('p', '', `Избери што сакаш. ${a.work ? 'Ако одработиш, до утре никој нема да те побара.' : 'Веќе двапати вети дека ќе одработиш.'}`), this.live('strong', 'time', () => `Уште ${left(end - this.clock)}`), make('div', 'stack', ...all), make('small', '', `Без одговор ${VISIT.silent} пати е исто како да одбиеш.`)], []];
  }
  private vouch(m: LawTold): [string, Node[], Node[]] {
    const v = m.vouch!, answer = (n: number) => { this.f.send({ t: 'law', do: 'vouch', id: v.id, v: n }); this.box.close(); };
    return ['Помош за пријател', [make('p', 'big', `${v.name} е во затвор и сака да излезе малку со друштво.`), make('p', '', `Ако гарантираш, добива ${LEAVE.minutes} минути надвор. Ти не ризикуваш ништо.`)], [button('Гарантирам', () => answer(1), 'btn go'), button('Сега не', () => answer(0))]];
  }
  private began(m: LawTold): [string, Node[], Node[]] {
    const i = m.in!; return ['Во затвор', [make('p', 'big', `${i.why}: ${long((i.full - i.from) / 3_600_000)}.`), make('p', '', `Со добро однесување слободно е ${when(i.until, this.clock)}. Времето тече и кога не си тука.`), make('p', '', 'Ова е соба, не мрак: зборувај, јави се на некого, играј табла, прими гости. Со работа излегуваш порано.'),
      make('p', 'tip', m.cool ? `Ако пак те фатат до ${when(m.cool, this.clock)}, следната казна е ${long(m.worse ?? m.hours)}.` : '')], [button('Што може овде?', () => this.show('inside'), 'btn go'), button('Јасно', () => this.box.close())]];
  }
  /** What one can do inside: each says what it costs and what it brings. */
  private cell(m: LawTold): Node[] {
    const i = m.in!, t = this.clock, coins = this.f.purse()?.coins ?? 0, out: Node[] = [this.live('strong', 'time', () => `Уште ${left(i.until - this.clock)} · слободно ${when(i.until, this.clock)}`)]; if (i.task) return [...out, ...this.task(i.task)];
    const card = (title: string, text: string, ...b: HTMLElement[]) => make('section', 'card', make('div', 'title', make('b', '', title)), make('p', '', text), make('div', 'row', ...b)), send = (what: 'lawyer' | 'guard' | 'bail', v: number) => () => { this.f.send({ t: 'law', do: what, v }); }, can = (b: HTMLButtonElement, ok: boolean) => { b.disabled = !ok; return b; }, whole = i.full - i.from;
    out.push(card('Работа', `${SHORTER.wage * SHORTER.jobMinutes} ден, и секоја ја скратува казната за ${left(whole * SHORTER.job)}. ${i.more ? `Денес уште ${i.more}.` : 'За денес е доста, но пак се плаќа.'}${i.jobAt > t ? ` Следната ${when(i.jobAt, t)}.` : ''}`, ...TASKS.map((k, v) => can(button(k.name, () => this.f.send({ t: 'law', do: 'job', v })), i.jobAt <= t))));
    if (i.leaveAt !== undefined) { const l = this.f.people(); out.push(card('Излез со пријател', i.leaveAt > t ? `Пак можеш ${when(i.leaveAt, t)}.` : `${LEAVE.minutes} минути надвор ако некој гарантира за тебе. Сѐ може, освен работа и волан.${l.length ? '' : ' Сега нема никој во градот.'}`, ...(i.leaveAt > t ? [] : l.slice(0, 12).map((p) => button(p.name, () => this.f.send({ t: 'law', do: 'leave', id: p.id })))))); }
    if (i.lawyer !== undefined) out.push(card('Адвокат', `Казната е пократка за ${left(whole * SHORTER.lawyer)}. Само еднаш.`, can(sure(`${den(i.lawyer)} ден`, `Сигурно? ${den(i.lawyer)} ден`, send('lawyer', i.lawyer)), coins >= i.lawyer)));
    out.push(card('Кауција', i.bailAt > t ? `Можеш да излезеш веднаш, но дури од ${when(i.bailAt, t)}.` : 'Излегуваш веднаш. Со секоја минута е поевтина.', can(sure(`${den(i.bail)} ден`, `Сигурно? ${den(i.bail)} ден`, send('bail', i.bail)), i.bailAt <= t && coins >= i.bail)));
    if (i.guard !== undefined) out.push(card('Плик за стражарот Миле', `Во 50 % казната е пократка за ${left(whole / 4)}. Во 35 % го враќа. Во 15 % те пријавува и почнуваат ${long(i.worse)} од почеток.`, can(sure(`${den(i.guard)} ден`, `Сигурно? ${den(i.guard)} ден`, send('guard', i.guard)), coins >= i.guard)));
    if (m.bills.length) out.push(button(`Сметки: ${m.bills.length}`, () => this.bills())); return out;
  }
  private task({ kind, n, show }: NonNullable<Inside['task']>): Node[] {
    const k = TASKS[kind], face = (x: number) => (kind === 0 ? (x < 0 ? '' : LITTLE[x]) : kind === 1 ? (x ? '🥔' : '✓') : x < 0 ? '✓' : SIZES[x]);
    return [make('p', 'big', k.name), make('p', '', k.how), make('div', `grid k${kind}`, ...show.map((x, v) => { const b = button(face(x), () => { b.classList.add('hit'); this.f.send({ t: 'law', do: 'tap', v }); }, 'btn'); b.setAttribute('aria-label', kind === 0 ? (x < 0 ? 'чисто' : LITTER[x]) : kind === 1 ? (x ? 'неизлупен' : 'излупен') : x < 0 ? 'готов' : SIZES[x]); if (kind !== 1 && x < 0) b.disabled = true; return b; })), make('strong', 'time', `${n} од ${k.of}`)];
  }
}
