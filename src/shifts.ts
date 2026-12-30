/** What the higher ranks bring, on the screen: one small panel for all of it, the page about shifts together, and what a judge is asked. The server decides; this shows it and sends what was pressed. */
import './shifts.css';
import { CLOTHES, JOINT, JUDGE, MIX, MIXED, type ActTold, type ActView } from '../shared/acts.js';
import { tradeOf, type CareerId } from '../shared/careers.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import type { Ask } from './ask.js';

/** What this needs from the page. */
export interface Desk {
  hud: HTMLElement; touch: boolean; me: { x: number; y: number }; ask: Ask; level(): number; rank(c: CareerId): number; /** the colour I wear at work */ apron(): number | undefined; send(m: ClientMsg): void; /** stop walking, and close what is open */ still(): void; /** the page of careers shows something else now */ redraw(): void; sound(what: 'tick' | 'bad' | 'good' | 'new'): void;
}
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string, run: () => void, cls = 'btn') => { const b = make('button', cls); b.type = 'button'; b.append(make('span', '', text)); b.addEventListener('click', () => { b.blur(); run(); }); return b; };
/** Dots that help to tell the signs apart. */
const DOTS = ['#e4574f', '#f0c845', '#4f8fe0', '#57b368', '#f4f1e6', '#a5714a'];
const WIRES = 'Црвена';

export class Shifts {
  private box = make('section', 'panel'); private body = make('div', 'body'); private clock = make('i', 'clock'); private title = make('h2'); private about = make('p', 'about');
  private on: ActView | null = null; private at = 0; private n = -1; private rises?: number; private sent = false; private running = false; private cup?: { fill: HTMLElement; b: HTMLButtonElement };
  private joint: Extract<ActTold, { t: 'joint' }> = { t: 'joint', l: [] };
  constructor(private f: Desk) {
    const { box } = this, close = button('×', () => f.send({ t: 'shift', do: 'quit' }), 'btn x'); close.setAttribute('aria-label', 'Откажи'); box.id = 'shift'; box.hidden = true; box.setAttribute('role', 'dialog'); box.append(make('header', '', this.title, close), this.about, this.clock, this.body); f.hud.append(box);
    window.addEventListener('keydown', (e) => {
      if (box.hidden || e.ctrlKey || e.metaKey || e.altKey || document.activeElement instanceof HTMLInputElement || document.querySelector('dialog[open]')) return; const own = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (d) { own(); const b = this.body.querySelectorAll<HTMLButtonElement>('button[data-key]')[Number(d[1]) - 1]; if (!e.repeat && b && !b.disabled) b.click(); return; }
      if (/^(Space|KeyE|Enter)$/.test(e.code)) { own(); if (!e.repeat && this.cup) this.pour(); } else if (/^(Key[WASDQX]|Arrow)/.test(e.code)) own(); // nobody walks or drives off by accident
    }, true);
  }
  get open() { return !this.box.hidden; }
  /** While it is open E belongs to it. */
  use() { const { me } = this.f; return this.open ? { label: this.on?.name ?? '', tap: null, x: me.x, y: me.y, hint: false, run: () => {} } : null; }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t === 'joint') { this.joint = m; this.f.redraw(); return true; }
    if (m.t === 'judge') { this.judge(m); return true; }
    if (m.t !== 'shift') return false; const v = m.on, was = this.on; this.on = v; this.at = performance.now(); if (!v) { this.box.hidden = true; this.cup = undefined; this.body.replaceChildren(); return true; }
    if (v.n !== this.n) { this.n = v.n; this.f.still(); this.box.hidden = false; this.f.sound('new'); this.rises = undefined; }
    else if (was) { const wrong = (q: ActView) => ('wrong' in q ? q.wrong : 0); if (wrong(v) > wrong(was)) this.f.sound('bad'); else if (v.k[0] > was.k[0]) this.f.sound(v.is === 'cup' && v.marks.at(-1)! > 1 ? 'bad' : 'good'); }
    this.sent = false; if (v.is === 'cup') { if (v.at === undefined) this.rises = undefined; else this.rises ??= performance.now() - v.at; } this.draw(v); if (!this.running) { this.running = true; requestAnimationFrame(this.frame); } return true;
  }
  private tap(v: number, s?: number) { const { on } = this; if (!on || this.sent) return; this.sent = true; setTimeout(() => { this.sent = false; }, 700); this.f.sound('tick'); this.f.send({ t: 'shift', do: 'tap', n: on.n, v, ...(s !== undefined && { s }) }); }
  private key(b: HTMLButtonElement, i: number) { b.dataset.key = '1'; if (!this.f.touch) b.prepend(make('kbd', '', String(i + 1))); return b; }

  private draw(v: ActView) {
    this.title.textContent = v.exam ? `Испит: ${v.name}` : v.name; this.about.textContent = v.about; this.cup = undefined; this.box.dataset.is = v.is; const { body } = this;
    const steps = v.is !== 'pick' ? make('div', 'steps', ...Array.from({ length: v.k[1] }, (_, i) => make('i', v.is === 'cup' && i < v.marks.length ? `g${v.marks[i]}` : i < v.k[0] ? 'done' : i === v.k[0] ? 'now' : ''))) : null;
    if (v.is === 'pick') return body.replaceChildren(make('div', 'opts', ...v.opts.map((o, i) => { const b = this.key(button(o, () => this.tap(i)), i); b.append(make('small', '', v.notes[i])); return b; })));
    if (v.is === 'cup') {
      const fill = make('i', 'fill'), line = make('i', 'line'), glass = make('div', 'glass', fill, line), b = button(v.at === undefined ? v.go : v.halt, () => this.pour(), `btn big${v.at === undefined ? '' : ' halt'}`); if (!this.f.touch) b.append(make('kbd', '', 'Space')); fill.style.background = v.tint; line.style.bottom = `${v.line * 100}%`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pour(); }); this.cup = { fill, b }; return body.replaceChildren(glass, make('div', 'side', steps!, b));
    }
    if (v.is === 'signs') {
      const dots = v.signs[0] === WIRES, chip = (i: number) => { const e = make('span', 'chip'); if (dots) { const d = make('i', 'dot'); d.style.background = DOTS[i]; e.append(d); } e.append(v.signs[i]); return e; };
      if (v.seq) return body.replaceChildren(make('p', 'say', 'Запомни го редот:'), make('div', 'chips', ...v.seq.map(chip)));
      return body.replaceChildren(steps!, make('div', 'chips small', ...v.got.map(chip)), make('div', 'opts', ...v.signs.map((s, i) => { const b = this.key(button(s, () => this.tap(i)), i); if (dots) { const d = make('i', 'dot'); d.style.background = DOTS[i]; b.append(d); } return b; })));
    }
    if (v.show) return body.replaceChildren(make('p', 'say', 'Запомни:'), make('ul', 'list', ...v.show.map(([a, b]) => make('li', '', make('b', '', a), make('span', '', b)))));
    body.replaceChildren(steps!, make('p', 'say', v.ask), make('div', 'opts', ...v.opts.map((o, i) => { const b = this.key(button(o, () => this.tap(i)), i); b.disabled = v.off.includes(i); return b; })), ...(v.wrong ? [make('small', 'slip', v.wrong > 1 ? 'Уште една грешка и готово е' : 'Не беше тоа. Пробај пак')] : []));
  }
  /** The one button of the glass: begin, and stop. */
  private pour() {
    const { on } = this; if (on?.is !== 'cup' || this.sent) return; if (this.rises === undefined) { this.rises = performance.now(); this.tap(0); if (this.cup) { this.cup.b.firstChild!.textContent = on.halt; this.cup.b.classList.add('halt'); } this.sent = false; return; }
    const s = (performance.now() - this.rises) / 1000; if (s < 0.25) return; this.tap(1, Math.round(s * 1000) / 1000);
  }
  private frame = () => {
    const v = this.on; if (!v || this.box.hidden) { this.running = false; return; } requestAnimationFrame(this.frame); const gone = performance.now() - this.at, shows = 'ms' in v ? v.ms ?? 0 : 0;
    const part = shows ? Math.max(0, 1 - gone / shows) : Math.max(0, Math.min(1, (v.left - gone) / v.of)), full = `${Math.round(part * 200) / 2}%`; if (this.clock.style.getPropertyValue('--full') !== full) this.clock.style.setProperty('--full', full); this.clock.className = `clock${shows ? ' calm' : part < 0.3 ? ' late' : ''}`; this.clock.hidden = v.is === 'pick';
    if (v.is === 'cup' && this.cup && !this.sent) this.cup.fill.style.height = `${this.rises === undefined ? 0 : Math.min(104, (((performance.now() - this.rises) / 1000) * v.line * 100) / v.s)}%`;
  };

  /* ---------- judges ---------- */
  private judge(m: Extract<ActTold, { t: 'judge' }>) {
    const { f } = this, send = (d: 'judge' | 'say', v: number) => () => f.send({ t: 'shift', do: d, v });
    if (m.over) return f.ask.show('Испитот заврши', `${m.name} положи за „${m.what}“. Што ќе кажеш?`, null, JUDGE.says.map((s, i) => ({ text: s, run: send('say', i) })), f.me);
    f.ask.show('Судија на испит', `${m.name} полага за „${m.what}“. Ќе бидеш ли судија? Гледаш, и на крај кажуваш збор-два.`, null, [{ text: 'Може!', note: `${JUDGE.den} ден ако испитот успее`, run: send('judge', 1) }, { text: 'Друг пат', note: 'Ќе најдат некој друг', run: send('judge', 0) }], f.me);
  }

  /* ---------- on the page of careers ---------- */
  page(): Node[] {
    const { f, joint } = this, out: Node[] = [], l = f.level(), mine = joint.l.find((t) => t.mine), small = 'btn small', go = (d: 'open' | 'join' | 'leave', id?: string) => () => f.send({ t: 'shift', do: d, ...(id && { id }) });
    if (joint.deal) out.push(make('p', 'tip', `Договор во „${tradeOf(joint.deal.c)?.name}“: уште ${joint.deal.left === 1 ? 'една добра работа' : `${joint.deal.left} добри работи`} по ред, секоја носи ${Math.round(joint.deal.bonus * 100)} % повеќе.`));
    for (const x of MIXED) { const a = f.rank(x.a), b = f.rank(x.b); if (Math.max(a, b) < MIX.rank || Math.min(a, b) < 1) continue; const on = Math.min(a, b) >= MIX.rank; out.push(make('section', `card${on ? ' on' : ''}`, make('div', 'title', make('b', '', x.name), make('span', '', on ? `+${MIX.bonus * 100} %` : `за обете звање ${MIX.rank}`)), make('small', '', x.about))); }
    if (l >= JOINT.from || joint.l.length) {
      out.push(make('h3', '', 'Заедничка смена'), make('p', '', mine ? `${mine.names.join(', ')}${joint.alone ? ` и ${joint.alone} од соседството` : ''}. ${mine.names.length > 1 ? 'Кога сите работите добро, секоја работа носи 5 до 10 % повеќе.' : joint.alone ? 'Секоја добра работа носи 3 % повеќе.' : 'Чекаш друштво…'}` : 'Работете во исто време, секој своја работа: добрата работа на сите носи повеќе.'));
      out.push(make('div', 'row', ...(mine ? [button('Излези од смената', go('leave'), small)] : [...joint.l.slice(0, 6).map((t) => { const b = button(`Влези: ${t.names.join(', ')}`, go('join', t.id), small); b.disabled = t.names.length >= JOINT.most; return b; }), ...(l >= JOINT.from ? [button('Отвори смена', go('open'), small)] : [])])));
    }
    if (l >= CLOTHES.from) { const now = f.apron(); out.push(make('h3', '', 'Работна облека'), make('div', 'row clothes', ...CLOTHES.colours.map((c, i) => { const b = button('', () => { f.send({ t: 'shift', do: 'wear', v: now === i ? -1 : i }); setTimeout(() => f.redraw(), 400); }, small); b.style.background = c; b.setAttribute('aria-label', CLOTHES.names[i]); b.title = CLOTHES.names[i]; b.setAttribute('aria-pressed', String(now === i)); return b; }))); }
    return out;
  }
}
