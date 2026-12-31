/** Working online on the screen: the open laptop with what a client wants, the counter of Сетек, the desk in Green Hub, and teams. */
import { townLevel } from '../shared/legacy.js';
import './online.css';
import { CAREERS, GRADES, TOOL, TRADES, wageOf } from '../shared/careers.js';
import { DOOR } from '../shared/greenhub.js';
import type { Purse } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import { COUNTER_AT, CREW, HUB, INNO, isAt, KINDS, SHOP, TEAM, TIME, TOOLS, TRIES, type OnlineTold, type Task, type Window } from '../shared/online.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/size.js';
import type { Ask } from './ask.js';

/** What this needs from the page. */
export interface Page {
  hud: HTMLElement; touch: boolean; me: { x: number; y: number; table: number | null; laptop: boolean }; ask: Ask; purse(): Purse | null;
  send(m: ClientMsg): void; toast(text: string): void; /** stop walking, and close what is open */ still(): void; /** the map, with this spot on it */ guide(name: string, x: number, y: number): void; sound(what: 'tick' | 'bad' | 'new'): void;
}
type Mine = Extract<OnlineTold, { t: 'it' }>;
const IT = CAREERS.indexOf('it'), FROM = TRADES.find((t) => t.c === IT)!.from, ABOUT = ['Што сака клиентот, од горе надолу?', 'Допри го погрешниот ред', 'Кој одговор е најдобар?'];
const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string | Node, run: () => void, cls = 'btn small') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
/** Once in this browser. */
const once = (id: string) => { try { const k = `prolet-step-${id}`; if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); return true; } catch { return false; } };

export class Online {
  private box = make('section', 'panel'); private top = make('header'); private body = make('div', 'body'); private pill = button('', () => this.show(true), ''); private clock = make('i', 'clock');
  private mine: Mine | null = null; private at = 0; private drew = ''; private was = false; private n = -1; /** the blocks I have put down, by window */ private put: number[][] = [];
  constructor(private f: Page) {
    const { box, pill } = this; box.id = 'laptop'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Лаптоп'); box.append(this.top, this.clock, this.body); pill.id = 'laptop-pill'; pill.hidden = true; f.hud.append(pill, box);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || f.ask.open || document.activeElement instanceof HTMLInputElement || document.querySelector('dialog[open]')) return; const own = () => { e.preventDefault(); e.stopPropagation(); };
      if (e.code === 'KeyE' && this.busy) { own(); if (!e.repeat) this.show(box.hidden); return; } // not up from the chair by accident
      if (box.hidden) return; if (e.code === 'Escape') { own(); return this.show(false); }
      const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), all = [...this.body.querySelectorAll<HTMLButtonElement>('button[data-key]')], b = d ? all[Number(d[1]) - 1] : undefined; if (d) { own(); if (!e.repeat && b && !b.disabled) b.click(); }
    }, true);
  }
  private get busy() { return !!this.mine?.task && this.f.me.table !== null; }
  private get level() { return levelOf(this.f.purse()?.xp ?? 0); }
  private show(on: boolean) { this.box.hidden = !on; this.drew = ''; if (on) { this.f.still(); this.f.send({ t: 'it', do: 'see' }); } }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t === 'crews') { this.crews(m); return true; } if (m.t !== 'it') return false;
    const old = this.mine, fresh = !!m.task && m.task.n !== this.n; this.mine = m; this.at = performance.now();
    if (fresh) { this.n = m.task!.n; this.put = m.task!.w.map(() => []); if (old) this.f.sound('new'); }
    else if (m.task) m.task.w.forEach((w, i) => { if (w.wrong > (old?.task?.w[i]?.wrong ?? 0)) { this.put[i] = [...w.kept]; this.f.sound('bad'); } });
    this.drew = ''; return true;
  }

  /* ---------- every picture ---------- */
  update(now: number) {
    const { me } = this.f, here = me.table !== null && me.laptop, m = this.mine;
    if (here !== this.was) { this.was = here; if (here) this.show(true); else this.box.hidden = true; }
    this.goals(); this.pill.hidden = !here || !this.box.hidden; if (!here) return;
    if (!this.pill.hidden) { const word = m?.task ? 'Те чека клиент' : m?.on ? 'Лаптоп: на работа' : 'Лаптоп'; if (this.pill.textContent !== word) this.pill.textContent = word; this.pill.classList.toggle('mine', !!m?.task); return; }
    if (!m) return; const left = m.task ? m.task.left - (now - this.at) : 0, wait = m.next === undefined ? 0 : Math.max(0, m.next - (now - this.at));
    this.clock.hidden = !m.task && m.next === undefined; const part = m.task ? Math.max(0, left) / TIME : m.next ? 1 - wait / Math.max(1, m.next) : 1, full = `${Math.round(part * 100)}%`; if (this.clock.style.getPropertyValue('--full') !== full) this.clock.style.setProperty('--full', full); this.clock.classList.toggle('late', !!m.task && part < 0.3); this.clock.classList.toggle('calm', !m.task);
    const key = `${this.put.join('|')}/${left < 0}/${Math.ceil(wait / 1000)}/${this.f.purse()?.coins}`; if (key === this.drew) return; this.drew = key; this.draw(m, left < 0, Math.ceil(wait / 1000));
  }
  /** What to save for, told once when its moment comes. */
  private goals() {
    const p = this.f.purse(), m = this.mine, price = TOOLS[0].price; if (!p || !m || this.level < FROM || !this.box.hidden) return; // the open laptop says it itself
    if (m.can === 'old') { if (once('it-old')) this.f.toast('Твојот стар лаптоп сега заработува. Отвори го на маса!'); return; }
    if (m.tools[IT]) return; if (p.coins >= price) { if (once('it-enough')) this.f.toast(`Имаш доволно за свој лаптоп! Сетек е на ул. Маршал Тито.`); } else if (once('it-goal')) this.f.toast(`Свој лаптоп чини ${den(price)} ден. Со него работиш онлајн, на топло. Имаш ${den(p.coins)}.`);
  }
  /** One line that adds up. */
  private sum(m: Mine) {
    const { tools, place, team, loan, perk = 0, all } = m.bonus, parts = [...(loan ? [`Позајмен лаптоп ${signed(loan)}`] : [`Алатки ${signed(tools)}`]), `Место ${signed(place)}`, ...(team ? [`Тим ${signed(team)}`] : []), ...(perk ? [`Вешти раце ${signed(perk)}`] : [])], more = tools + place + team + loan + perk > all;
    return make('p', 'sum', make('span', '', `${parts.join(' · ')} · `), make('b', '', `Вкупно ${signed(all)} %`), ...(more ? [make('small', '', 'Повеќе од +60 % не може.')] : []));
  }
  private placeText(m: Mine) { return m.where === 'home' ? 'Дома: мирно и без казна за врева' : m.where !== 'hub' ? 'Во кафуле е бучно: −10 %' : m.bonus.loan && !m.paid ? 'Без карта: местото не носи ништо' : m.others ? `Green Hub: со тебе ${m.others === 1 ? 'работи уште еден човек' : `работат уште ${m.others}`}` : `Green Hub: +10 %, и по +3 % за секого што работи со тебе`; }
  private draw(m: Mine, late: boolean, secs: number) {
    const close = button('×', () => this.show(false), 'btn x'); close.setAttribute('aria-label', 'Затвори'); const works = m.can && this.level >= FROM;
    this.top.replaceChildren(works ? this.sum(m) : make('p', 'sum', make('b', '', 'Лаптоп')), ...(works ? [make('small', 'pay', `${m.pay} ден на минута`)] : []), close);
    this.box.classList.toggle('two', m.task?.w.length === 2); this.body.className = `body ${m.task ? 'task' : m.on ? 'wait' : 'home'}`;
    this.body.replaceChildren(...(m.task ? this.task(m.task, late) : m.on ? this.pause(m, secs) : this.home(m)));
  }

  /* ---------- before work ---------- */
  private home(m: Mine): Node[] {
    const f = this.f, coins = f.purse()?.coins ?? 0, price = TOOLS[0].price, row = (...b: Node[]) => make('div', 'row', ...b), shop = () => button('Каде е Сетек?', () => { this.show(false); f.guide('Сетек', SHOP.x, SHOP.y); }), out: Node[] = [];
    if (this.level < FROM) return [make('h3', '', 'Работа онлајн'), make('p', '', `Од ниво ${FROM} можеш да работиш онлајн, од која било маса во градот. Дотогаш лаптопот ти е за друштво.`)];
    if (!m.can) {
      const bar = make('i', 'fill'); bar.style.setProperty('--full', `${Math.min(100, Math.round((coins / price) * 100))}%`);
      return [make('h3', '', coins >= price ? 'Имаш доволно за свој лаптоп!' : 'Собери за свој лаптоп'), make('p', '', 'Овој е само за друштво. За работа ти треба подобар, од Сетек.'), make('div', 'save', bar, make('b', '', `${den(coins)} од ${den(price)} ден`)), row(shop(), button('Позајми во Green Hub', () => { this.show(false); f.guide('Green Hub', DOOR[0] + OX, DOOR[1] + OY); })), make('small', '', `Во Green Hub на првата маса до прозорците има лаптоп за позајмување. Со него минутата носи 20 % помалку.`)];
    }
    const pays = m.where === 'hub' && m.can !== 'loan' && !m.paid; out.push(make('h3', '', 'Работа онлајн'), make('p', '', pays ? 'За место во Green Hub ти треба карта. Со неа минутата носи повеќе.' : 'Клиентите пишуваат, ти средуваш. Добра работа носи повеќе, брзање не помага.'));
    if (pays) out.push(this.cards()); else out.push(row(button('Почни со работа', () => f.send({ t: 'it', do: 'begin' }), 'btn go')), make('small', '', this.placeText(m)));
    if (m.can === 'loan' && !m.paid) out.push(make('small', '', 'Сакаш и бонус од местото?'), this.cards());
    const step = m.tools[IT], next = TOOLS[step]; if (next) { const w = wageOf(Math.max(1, m.ranks[IT])); out.push(make('p', 'tip', `${townLevel(this.f.purse()) < next.level ? `Од ниво ${next.level} во Сетек: ` : 'Во Сетек: '}„${next.names.it}“, ${den(next.price)} ден. Минутата од ${gain(w, step)[0]} станува ${gain(w, step)[1]} ден.`), ...(townLevel(this.f.purse()) >= next.level ? [row(shop())] : [])); }
    if (m.crew) out.push(this.crewLine(m)!); return out;
  }
  private cards() { const f = this.f, b = make('div', 'row', button(`До полноќ: ${HUB.pass} ден`, () => f.send({ t: 'it', do: 'pass' }), 'btn go'), button(`30 дена: ${den(HUB.month)} ден`, () => f.send({ t: 'it', do: 'month' }))); return b; }
  private crewLine(m: Mine) { const c = m.crew; return c && make('p', `crew${c.rhythm ? ' on' : ''}`, make('b', '', `Тим: ${c.names.join(', ')}`), make('span', '', c.names.length < 2 ? 'Чекаш соработници. Тимот го наоѓаат кај InnoVerse.' : `${c.rhythm ? 'Во ритам сте! ' : ''}Договор за ${c.firm}: ${c.n} од ${CREW.pieces} работи`)); }

  /* ---------- between two clients ---------- */
  private pause(m: Mine, secs: number): Node[] {
    const l = m.last, out: Node[] = [];
    if (l) out.push(make('h3', `g${l.g}`, GRADES[l.g]), make('p', '', make('b', '', l.who)), make('p', '', l.why)); else out.push(make('h3', '', 'Чекаш клиент'));
    out.push(make('p', 'soon', secs > 0 ? `Следниот клиент пишува… уште ${secs} с` : 'Стигнува порака…'), make('small', '', this.placeText(m))); if (m.crew) out.push(this.crewLine(m)!); out.push(make('div', 'row', button('Доста за денес', () => this.f.send({ t: 'it', do: 'stop' })))); return out;
  }

  /* ---------- a client ---------- */
  private task(t: Task, late: boolean): Node[] {
    const head = make('p', 'what', make('b', '', KINDS[t.k]), ...(t.taste ? [make('em', '', 'Проба за следното звање')] : []), ...(late ? [make('em', 'late', 'Клиентот веќе чека!')] : []));
    return [head, ...t.w.map((w, i) => this.window(t, w, i))];
  }
  private window(t: Task, w: Window, c: number) {
    const e = make('article', `k${w.k}${w.done ? ' done' : ''}`), side = make('div', 'client', make('b', '', w.who), ...(w.mood ? [make('em', '', w.mood)] : []), make('p', '', w.ask)), list = make('div', 'list'); e.append(side, list);
    if (w.done) { list.append(make('p', 'sent', 'Пратено!')); return e; }
    const key = (b: HTMLButtonElement) => { b.dataset.key = '1'; if (!this.f.touch) { const n = t.w.slice(0, c).reduce((s, x) => s + (x.done ? 0 : x.show.length), 0) + list.querySelectorAll('button[data-key]').length + 1; if (n < 10) b.prepend(make('kbd', '', `${n}`)); } return b; };
    if (w.k === 0) {
      const put = this.put[c] ?? [], page = make('div', 'page'), block = (i: number) => make('span', `b${w.look![i]}`, w.look![i] === 1 ? `Слика: ${w.show[i]}` : w.show[i]);
      for (let i = 0; i < 4; i++) { const at = put[i]; if (at === undefined) page.append(make('span', 'gap', `${i + 1}`)); else { const s = block(at); if (w.kept[i] === at) s.classList.add('kept'); page.append(s); } }
      w.show.forEach((_, i) => { const used = put.includes(i), b = key(button(block(i), () => this.lay(t, c, i), 'btn block')); b.disabled = used; list.append(b); });
      side.append(page); if (put.length > w.kept.length) side.append(button('Врати', () => { this.put[c] = put.slice(0, -1); this.drew = ''; }));
    } else w.show.forEach((s, i) => { const b = key(button(make('span', '', s), () => { this.f.sound('tick'); this.f.send({ t: 'it', do: 'answer', n: t.n, c, v: [i] }); }, 'btn line')); if (w.off.includes(i)) { b.disabled = true; b.classList.add('off'); } list.append(b); });
    side.append(make('small', w.wrong ? 'slip' : '', w.wrong ? (w.k === 0 && w.kept.length ? `${w.kept.length === 1 ? 'Само првиот блок е на место' : `Првите ${w.kept.length} се на место`}. ` : 'Не е тоа. ') + (TRIES - w.wrong === 1 ? 'Уште еден обид!' : `Уште ${TRIES - w.wrong} обиди`) : ABOUT[w.k])); return e;
  }
  /** One block further down; the fourth sends the page. */
  private lay(t: Task, c: number, i: number) {
    const put = (this.put[c] ??= []); if (put.length > 3 || put.includes(i)) return; put.push(i); this.f.sound('tick'); this.drew = ''; const w = t.w[c];
    if (put.length < 4) { if (put.length < 3) return; const last = w.show.findIndex((_, k) => !put.includes(k)); put.push(last); } // only one is left
    this.f.send({ t: 'it', do: 'answer', n: t.n, c, v: [...put] });
  }

  /* ---------- places in town ---------- */
  /** What E does at Сетек, at the counter of Green Hub and at InnoVerse. */
  use() {
    const { me, ask } = this.f, open = (s: { x: number; y: number }, label: string, run: () => void) => ({ label, x: s.x, y: s.y - 1, hint: !ask.open, run: () => { if (ask.open) return ask.close(); this.f.still(); run(); } });
    if (isAt(me, SHOP)) return open(SHOP, 'Сетек: алатки за работа', () => this.trades()); if (isAt(me, COUNTER_AT)) return open(COUNTER_AT, 'Место за работа', () => this.desk());
    return isAt(me, INNO) ? open(INNO, 'Влези во InnoVerse', () => this.f.send({ t: 'it', do: 'team' })) : null;
  }
  private trades() {
    const m = this.mine; if (!m) return; const l = [...TRADES].filter((t) => TOOLS[0].names[CAREERS[t.c]]).sort((a, b) => Number(b.c === IT) - Number(a.c === IT) || m.ranks[b.c] - m.ranks[a.c]);
    this.f.ask.show('Сетек', `Секоја алатка носи +${Math.round(TOOL * 100)} % на секоја минута од таа работа, засекогаш. За што бараш?`, null, l.map((t) => { const n = m.tools[t.c], s = TOOLS[n], name = s?.names[CAREERS[t.c]]; return { text: t.c === IT ? 'Работа онлајн' : t.name, note: name ? `${n ? `Имаш ${n} од ${TOOLS.length}. ` : ''}Следно: ${name}, ${den(s.price)} ден` : 'Имаш сè', stay: true, run: () => this.steps(t.c) }; }), this.f.me);
  }
  /** The five steps of one career, each with what a minute brings before and after. */
  private steps(c: number) {
    const m = this.mine!, trade = TRADES.find((t) => t.c === c)!, had = m.tools[c], w = wageOf(Math.max(1, m.ranks[c])), coins = this.f.purse()?.coins ?? 0;
    this.f.ask.show(c === IT ? 'Сетек: работа онлајн' : `Сетек: ${trade.name}`, `Имаш ${den(coins)} ден. Се купува по ред: без првата нема втора.`, null, [...TOOLS.map((s, i) => {
      const name = s.names[CAREERS[c]]!, [a, b] = gain(w, i), more = `Минута работа: ${a} → ${b} ден`;
      return { text: name, note: i < had ? 'Веќе е твое' : `${den(s.price)} ден${townLevel(this.f.purse()) < s.level ? `, од ниво ${s.level}` : ''}. ${c === IT && !i && m.can !== 'old' ? `Со него почнуваш онлајн. ` : ''}${more}, тоа е +${den((b - a) * 60)} на час`, stay: true, run: () => {
        if (i < had) return this.f.ask.say(`„${name}“ веќе е твое.`); if (i > had) return this.f.ask.say(`Прво ти треба „${TOOLS[had].names[CAREERS[c]]}“.`);
        if (townLevel(this.f.purse()) < s.level) return this.f.ask.say(`„${name}“ се купува од ниво ${s.level}. Сега си ниво ${townLevel(this.f.purse())}.`); if (coins < s.price) return this.f.ask.say(`Ти недостигаат уште ${den(s.price - coins)} ден.`);
        this.f.send({ t: 'it', do: 'tool', c, v: [i + 1] }); this.f.ask.close();
      } };
    }), { text: 'Назад', note: 'За друга работа', stay: true, run: () => this.trades() }], this.f.me);
  }
  private desk() {
    const m = this.mine, days = m?.paid && m.paid > 1 ? Math.ceil(m.paid / 86_400_000) : 0;
    this.f.ask.show('Green Hub', m?.paid ? (days ? `Местото е твое уште ${days === 1 ? 'еден ден' : `${days} дена`}. Седни каде сакаш.` : 'Местото е твое до полноќ. Седни каде сакаш.') : `Тука минутата носи +10 %, и по +3 % за секого што работи со тебе, до +20 % вкупно.${m?.can ? '' : ' Немаш лаптоп? На првата маса до прозорците има за позајмување.'}`, null, [
      ...(days ? [] : [...(m?.paid ? [] : [{ text: `До полноќ: ${HUB.pass} ден`, note: 'За една вечер', run: () => this.f.send({ t: 'it', do: 'pass' }) }]), { text: `30 дена: ${den(HUB.month)} ден`, note: 'Се исплаќа по 17 дена', run: () => this.f.send({ t: 'it', do: 'month' }) }]), { text: 'Во ред', note: 'Затвори', run: () => {} }], this.f.me);
  }
  private crews(m: Extract<OnlineTold, { t: 'crews' }>) {
    const send = (c: number) => () => this.f.send({ t: 'it', do: 'team', c }), price = m.paid ? 'Денес веќе е платено' : `${CREW.pass} ден до полноќ`, mine = m.list.find((c) => c.id === m.mine), leads = this.level >= CREW.from;
    if (!isAt(this.f.me, INNO, 1)) return;
    this.f.ask.show('InnoVerse: тимови', mine ? `Твојот тим: ${mine.names.join(', ')}. Работете сите во Green Hub или на иста маса. Четири работи за три минути, од секого барем една, и три минути сите имате +${Math.round(TEAM * 100)} %.` : `Две до четири лица работат заедно и носат повеќе.${m.list.length ? ' Избери тим.' : leads ? ' Сега нема отворен тим, направи свој!' : ` Сега нема отворен тим. Свој водиш од ниво ${CREW.from}.`}`, null, [
      ...(mine ? [{ text: 'Излези од тимот', note: 'Другите продолжуваат', run: send(-1) }] : [...m.list.slice(0, 7).map((c) => ({ text: c.names.join(', '), note: c.names.length >= CREW.most ? 'Полн' : `Влези. ${price}`, stay: true, run: send(c.id) })), ...(leads ? [{ text: 'Направи тим', note: price, stay: true, run: send(0) }] : [])]), { text: 'Затвори', note: 'Другпат', run: () => {} }], this.f.me);
  }
}
/** Den for a minute with so many steps, and with one more. */
const gain = (wage: number, steps: number) => [steps, steps + 1].map((n) => Math.round(wage * (1 + TOOL * n)));
