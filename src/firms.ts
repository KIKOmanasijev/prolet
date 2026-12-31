/** My places on the screen: the books with every product, prices with a look ahead, the three things of the day, arguments, and what is for sale. */
import './firms.css';
import { DEAL, forecast, FROM, GOODS, OPENING, PRICE, PRODUCTS, RESALE, slotsOf, SLOTS, starsOf, TIERS, UPGRADE, upCost, priceOf } from '../shared/economy.js';
import { ANSWERS, COLORS, frontOf, KINDS, KINDS_MANY, nameOf, reaches, realOf, rivalOf, STYLES_OF, whereOf, WORDS, type Books, type FirmAsk, type FirmTold, type Task } from '../shared/firms.js';
import type { Purse } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { PROLET } from '../shared/partners.js';
import { townLevel } from '../shared/legacy.js';
import { factoryCards } from './factory.js';
import { gainOf, More, planOf, roadOf } from './firms-more.js';
import { PowerPage } from './power.js';

/** What this needs from the page. */
export interface Page { /** the crew of this place, see crews.ts */ crew?(id: string): void; touch: boolean; me: { x: number; y: number }; purse(): Purse | null; send(m: ClientMsg): void; /** everybody else in town */ people(): { id: string; name: string }[]; toast(text: string): void; /** stop walking, and close what is open */ still(): void; /** on the map, and a way there */ guide(name: string, x: number, y: number): void; /** the signs in town changed */ signs(list: FirmTold[]): void; sound(what: 'coins' | 'bad'): void; /** goods for this place, in one card; see goods.ts */ goods?(id: string): Node[] }
type Show = 'mine' | 'sale' | 'books' | 'price' | 'more' | 'task' | 'people' | 'deals' | 'shares' | 'work' | 'power';
/** Pages of one place. */
const OWN: Show[] = ['books', 'price', 'more', 'people', 'deals'];

const den = (n: number) => { const r = Math.round(n); return `${r < 0 ? '−' : ''}${String(Math.abs(r)).replace(/\B(?=(\d{3})+$)/g, '.')}`; };
/** A price: half a denar shows, too. */
const price = (n: number) => (Math.abs(n - Math.round(n)) < 0.05 ? den(n) : n.toFixed(1).replace('.', ','));
const pc = (n: number) => `${Math.round(n * 100)} %`, star = (n: number) => n.toFixed(1).replace('.', ',');
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string | Node, run: () => void, cls = 'btn') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
/** Five stars, as full as they are. */
const stars = (n: number) => { const s = make('span', 'stars', '★★★★★'); s.style.setProperty('--full', `${Math.round((n / 5) * 100)}%`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${star(n)} од 5 ѕвезди`); return make('span', 'rated', s, star(n)); };
const sign = (name: number, col: number) => { const e = make('b', 'sign', nameOf(name)); [e.style.background, e.style.color] = COLORS[col] ?? COLORS[0]; return e; };
const days = (n: number) => (n === 1 ? '1 ден' : `${n} дена`);

export class Firms {
  list: FirmTold[] = []; private box = make('dialog', 'panel'); private title = make('h2'); private tabs = make('nav'); private body = make('div', 'body'); private shown: Show = 'mine'; private book: Books | null = null; private at = ''; private task: Task | null = null; private till = 0;
  private kind = 0; private when: 'now' | 'was' | null = null; private day = -1; /** prices I am trying out */ private each: number[] | null = null; private sure = ''; private timer = 0; private side: More; private power: PowerPage;
  constructor(private f: Page) {
    this.side = new More({ ...f, list: () => this.list, draw: () => this.draw(), close: () => this.box.close(), look: (id) => this.look(id), prices: () => { this.each = null; this.go('price'); }, ask: (m) => this.ask(m) });
    this.power = new PowerPage({ ...f, draw: () => this.draw(), go: () => { this.power.see(); this.go('power'); } });
    const { box } = this; box.id = 'firms'; this.body.tabIndex = -1; box.setAttribute('aria-label', 'Мои места'); box.append(make('header', '', this.title, this.tabs), this.body, button('Затвори', () => box.close())); document.body.append(box);
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); box.addEventListener('close', () => clearInterval(this.timer));
  }
  private ask(m: Omit<FirmAsk, 't'>) { this.f.send({ t: 'firm', ...m }); }
  private get level() { return levelOf(this.f.purse()?.xp ?? 0); }
  private get mine() { return this.list.filter((o) => o.me); }

  /** The app in the phone. */
  open() { this.f.still(); const l = this.mine; this.side.see(); this.power.see(); if (this.power.waits) return this.go('power'); if (this.side.waits || (!l.length && this.side.busy)) return this.go('work'); if (l.length === 1) return this.look(l[0].id); this.go(l.length ? 'mine' : 'sale'); }
  private look(id: string) { this.at = id; this.when = null; this.each = null; this.day = -1; if (this.book?.id !== id) this.book = null; this.go('books'); this.ask({ do: 'see', id }); }
  private go(show: Show) {
    this.shown = show; this.sure = ''; this.draw(); if (!this.box.open) { this.box.showModal(); this.body.focus(); } this.body.scrollTop = 0; clearInterval(this.timer);
    this.timer = window.setInterval(() => { if (this.shown === 'task') this.clock(); else if (this.shown === 'books' && this.at && ++this.till % 300 === 0) this.ask({ do: 'see', id: this.at }); }, 200);
  }
  /** What E does in front of a place. */
  use() {
    const { me } = this.f; let best: FirmTold | null = null, d = 2.4; for (const o of this.list) { const at = frontOf(o.kind, o.spot); if (!at) continue; const e = Math.hypot(at.x - me.x, at.y - me.y); if (e < d) { d = e; best = o; } } if (!best || this.box.open) return null;
    const o = best, at = frontOf(o.kind, o.spot)!, name = o.name < 0 ? rivalOf(o.kind, o.spot).name : nameOf(o.name), label = o.me ? `Твое место: ${name}` : o.job !== undefined ? `Твоја работа: ${name}` : o.kind > 2 ? `${name}: ${o.free ? 'има слободни делови' : 'сите делови се продадени'}` : o.price ? `${KINDS[o.kind]} на продажба: ${den(o.price)} ден` : `Погледни: ${name}`;
    return { label, tap: o.me ? 'Твоето место' : o.job !== undefined ? 'На работа' : o.kind < 3 && o.price ? `${KINDS[o.kind]} на продажба` : 'Погледни', x: at.x, y: at.y - 1.4, hint: true, run: () => { this.f.still(); if (o.me) this.look(o.id); else if (o.job !== undefined) { this.side.see(); this.go('work'); } else if (o.kind > 2) { this.side.at(o.kind); this.go('shares'); } else { this.kind = o.kind; this.at = o.id; this.go('sale'); } } };
  }
  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t === 'firms') { this.list = m.list; this.f.signs(m.list); if (this.box.open) { if (OWN.includes(this.shown) && !this.mine.some((o) => o.id === this.at)) this.go(this.mine.length ? 'mine' : 'sale'); else if (['mine', 'sale', 'shares', 'work'].includes(this.shown)) this.draw(); } return true; }
    if (m.t === 'side') { this.side.take(m); if (this.box.open && this.shown !== 'task' && this.shown !== 'price' && this.shown !== 'books') this.draw(); return true; }
    if (this.power.take(m)) { if (this.box.open && (this.shown === 'power' || this.shown === 'books')) this.draw(); return true; }
    if (m.t === 'books') { this.book = m.b; const fresh = !this.at || this.at !== m.b.id; this.at = m.b.id; if (this.box.open && (this.shown === 'sale' || this.shown === 'shares' || (this.shown === 'mine' && fresh))) this.go('books'); else if (this.box.open && this.shown !== 'task' && this.shown !== 'mine' && this.shown !== 'work' && this.shown !== 'power' && !(this.shown === 'price' && this.each)) this.draw(); return true; }
    if (m.t === 'task') { this.task = m.task; if (!m.task) { if (this.shown === 'task') this.go('books'); return true; } this.till = performance.now() + ('left' in m.task ? m.task.left : 0); this.at = m.task.id; if (m.task.what === 'over') this.f.sound(m.task.good ? 'coins' : 'bad'); this.go('task'); return true; }
    return false;
  }

  /* ---------- pages ---------- */
  private draw() {
    const top = this.body.scrollTop, own = OWN.includes(this.shown), b = this.book;
    this.title.replaceChildren(own && b ? sign(b.name, b.col) : this.shown === 'task' ? 'На работа' : 'Мои места'); this.box.classList.toggle('wide', ['books', 'price', 'people', 'deals', 'power'].includes(this.shown));
    const tab = (text: string, on: boolean, run: () => void) => { const e = button(text, run); e.setAttribute('aria-pressed', String(on)); return e; };
    const work = tab('Работа', this.shown === 'work', () => { this.side.see(); this.go('work'); }); if (this.side.waits) work.append(make('i', 'count', String(this.side.waits))); work.setAttribute('aria-label', this.side.waits ? `Работа, понуди: ${this.side.waits}` : 'Работа');
    const power = tab('Доверба', this.shown === 'power', () => { this.power.see(); this.go('power'); }); if (this.power.waits) { power.append(make('i', 'count', '1')); power.setAttribute('aria-label', 'Доверба, контролата чека одговор'); }
    this.tabs.replaceChildren(...(this.shown === 'task' ? [] : own ? [tab('Книги', this.shown === 'books', () => this.go('books')), ...(b?.side.lead ? [tab('Цени', this.shown === 'price', () => { this.each = null; this.go('price'); }), tab('Уреди', this.shown === 'more', () => this.go('more'))] : []), tab('Луѓе', this.shown === 'people', () => this.go('people')), ...(b?.side.lead ? [tab('Договори', this.shown === 'deals', () => this.go('deals'))] : []), tab('Други места', false, () => this.go('mine'))] : [tab('Мои', this.shown === 'mine', () => this.go('mine')), tab('На продажба', this.shown === 'sale', () => this.go('sale')), tab('Удели', this.shown === 'shares', () => this.go('shares')), work, ...(this.power.there ? [power] : [])]));
    const page = own && !b ? [make('p', '', 'Се вчитува…')] : { mine: () => this.all(), sale: () => this.sale(), books: () => this.books(b!), price: () => this.prices(b!), more: () => this.more(b!), people: () => this.side.people(b!), deals: () => this.side.deals(b!), shares: () => this.side.shares(), work: () => this.side.work(), power: () => this.power.page(), task: () => this.work() }[this.shown](); this.body.replaceChildren(...page); this.body.scrollTop = top;
  }
  private all() {
    const l = this.mine, level = townLevel(this.f.purse()), most = Math.max(slotsOf(level), level < this.level ? l.filter((o) => o.lead).length : 0), next = SLOTS.find(([at]) => at > level);
    if (!l.length) return [make('p', '', level < TIERS[0].level ? `Од ниво ${TIERS[0].level} можеш да купиш своја тезга за ${den(TIERS[0].price)} ден. Ти поставуваш цени, гледаш колку носи секое кафе, и се бориш за гости со другите на улицата.` : `Време е за нешто свое! Тезга чини ${den(TIERS[0].price)} ден. Избери место каде што минуваат многу луѓе.`), button('Види ги местата', () => this.go('sale'), 'btn go')];
    return [...l.map((o) => { const c = make('section', 'card', make('div', 'line', sign(o.name, o.col), stars(o.stars)), make('small', '', `${More.line(o)}${o.open ? '' : ' · затворено'}${o.price && !o.free ? ` · на продажба за ${den(o.price)} ден` : ''}`), button('Отвори ги книгите', () => this.look(o.id), 'btn go')); return c; }), make('p', '', `Водиш ${l.filter((o) => o.lead).length} од ${most}${next ? `. Од ниво ${next[0]} можеш да водиш ${next[1]}` : ''}.`)];
  }
  private sale() {
    const level = townLevel(this.f.purse()), coins = this.f.purse()?.coins ?? 0, k = this.kind, t = TIERS[k], full = this.mine.filter((o) => o.lead).length >= slotsOf(level), tabs = make('div', 'row'), out: Node[] = [tabs];
    KINDS_MANY.slice(0, 3).forEach((name, i) => { const b = button(name, () => { this.kind = i; this.at = ''; this.draw(); this.body.scrollTop = 0; }); b.setAttribute('aria-pressed', String(i === k)); tabs.append(b); });
    out.push(make('p', level < t.level ? 'tip' : '', level < t.level ? `Од ниво ${t.level}. Сега си на ниво ${level}.` : `${den(t.price)} ден. Добро водено место носи околу ${den(t.price * t.yield)} ден на ден, а првите ${OPENING.days} дена доаѓаат повеќе гости.`));
    if (full && level >= t.level && this.mine.length) out.push(make('p', 'tip', `Немаш слободно место за уште еден бизнис. Можеш да го продадеш најмалото и да купиш друго, во еден чекор.`));
    const far = (o: FirmTold) => { const a = frontOf(o.kind, o.spot); return a ? Math.hypot(a.x - this.f.me.x, a.y - this.f.me.y) : 9999; }, l = this.list.filter((o) => o.kind === k && !o.me).sort((a, b) => Number(b.id === this.at) - Number(a.id === this.at) || Number(!!b.price) - Number(!!a.price) || far(a) - far(b));
    for (const o of l) {
      const at = frontOf(k, o.spot), here = reaches(k, o.spot, this.f.me.x, this.f.me.y), who = o.name < 0 ? `Сега тука продава ${rivalOf(k, o.spot).name}` : `${nameOf(o.name)} · ${o.owner}`, c = make('section', `card${o.id === this.at ? ' on' : ''}`, make('div', 'line', make('b', '', whereOf(k, o.spot)), stars(o.stars)), make('small', '', `${who}${at ? ` · ${Math.round(far(o))} m` : ''}`));
      if (!o.price) c.append(make('small', '', o.open ? 'Не е на продажба' : 'Моментално затворено'), ...[this.side.whole(o)].filter((e) => e !== null)); else if (level >= t.level) {
        const row = make('div', 'row'), ready = coins >= o.price || (full && this.mine.length > 0);
        if (here) { const id = `buy${o.id}`; const b = button(this.sure === id ? (full ? 'Да, продај го најмалото и купи' : `Да, купи за ${den(o.price)} ден`) : `Купи за ${den(o.price)} ден`, () => { if (this.sure !== id) { this.sure = id; return this.draw(); } this.sure = ''; this.at = o.id; this.ask({ do: 'buy', id: o.id, v: [o.price!, full && this.mine.length ? 1 : 0] }); this.draw(); }, 'btn go'); b.disabled = !ready; row.append(b); } else if (at) row.append(button('Покажи на мапа', () => { this.box.close(); this.f.guide(whereOf(k, o.spot), at.x, at.y); }));
        if (!ready) row.append(make('small', '', `Ти фалат ${den(o.price - coins)} ден`)); c.append(row);
      }
      // Somebody's place that is closed for its bills: anybody can help
      if (o.owner && !o.open && here) c.append(button('Помогни: плати ги сметките', () => this.ask({ do: 'bills', id: o.id }), 'btn small')); out.push(c);
    }
    return out;
  }

  private advice(b: Books) {
    const more = b.tip.more >= 1 ? ` За две недели тоа е околу ${den(b.tip.more)} ден повеќе на ден.` : '', to = pc(b.tip.p ?? 1);
    return { care: 'Прво плати ги сметките: додека не се платат, местото е затворено.', owe: 'Прво плати ги сметките. По три неплатени ноќи местото се затвора.', dear: `Скапо е. Спушти ги цените на ${to} од вообичаените.${more}`, cheap: `Можеш и подобро да наплатиш: ${to} од вообичаените цени.${more}`, round: `Заврши ги трите работи секој ден: гостите го чувствуваат тоа.${more}`, poster: `Залепи постери, да чуе и другата улица.${more}`, up: `Подобри го местото, тоа ќе се исплати.${more}`, goods: `Набави подобра стока.${more}`, fine: 'Сѐ оди добро. Само продолжи вака.' }[b.tip.what];
  }
  private books(b: Books) {
    const was = this.when === 'was' || (this.when === null && !!b.was && b.now.guests < 8), s = was && b.was ? b.was : b.now, out: Node[] = [], left = make('div', 'col'), right = make('div', 'col');
    if (b.owe) out.push(make('section', 'card bad', make('b', '', b.care !== undefined ? `Затворено: неплатени сметки, ${den(b.owe)} ден` : `Неплатени сметки: ${den(b.owe)} ден`), make('small', '', b.care !== undefined ? `Ако не се платат, за ${days(b.care)} местото се продава. Може и пријател да помогне, на самото место.` : 'По три ноќи местото се затвора.'), button('Плати', () => this.ask({ do: 'bills', id: b.id }), 'btn go')));
    if (b.side.lead) out.push(...this.power.hint(b.id));
    const got = button(b.till > 0 ? `Земи го прометот: ${den(b.till)} ден` : 'Сѐ е земено', () => this.ask({ do: 'till', id: b.id }), 'btn go'); got.disabled = b.till < 1;
    left.append(make('p', 'tip', this.advice(b)), make('div', 'tiles', make('div', '', make('small', '', was ? 'Заработка вчера' : 'Заработка денес'), make('strong', s.profit < 0 ? 'minus' : '', `${den(s.profit)} ден`)), make('div', '', make('small', '', 'Гости'), make('strong', '', den(s.guests))), make('div', '', make('small', '', 'Углед'), stars(starsOf(b.rep)))), ...(b.side.part < 10 ? [make('small', '', `Ова е за целото место. Твои се ${b.side.part} од 10 дела, и се делат секое утро во пет.${b.side.lead ? '' : ` Го води ${b.side.holders[0][0]}.`}`)] : []), got);
    const jobs: [string, string][] = [['Нарачај стока', 'Колку за утре?'], ['Реши нешто', 'Секогаш има нешто'], ['Поздрави гости', 'Тројца чекаат']], todo = make('div', 'todo');
    jobs.forEach(([name, note], i) => { const done = !!(b.done & (1 << i)), here = reaches(b.kind, b.spot, this.f.me.x, this.f.me.y), e = button('', () => (here ? this.ask({ do: 'round', id: b.id, v: i }) : this.walk(b)), `btn${done ? ' done' : ''}`); e.append(make('b', '', `${done ? '✓ ' : ''}${name}`), make('small', '', done ? 'Готово за денес' : note)); e.disabled = done; todo.append(e); });
    left.append(make('h3', '', 'Работа за денес'), todo); if (b.done !== 7 && !reaches(b.kind, b.spot, this.f.me.x, this.f.me.y)) left.append(button('Ова се прави на самото место. Покажи на мапа', () => this.walk(b), 'btn small'));
    left.append(...factoryCards(b, { level: this.level, here: reaches(b.kind, b.spot, this.f.me.x, this.f.me.y), night: () => this.ask({ do: 'night', id: b.id }), order: () => this.ask({ do: 'export', id: b.id }) }));
    if (b.side.lead) left.append(...(this.f.goods?.(b.id) ?? []));
    left.append(...this.side.rival(b), ...this.graph(b), ...this.street(b));
    // Every product: what one brings, and all of them together
    const pick = make('div', 'row pick'), table = make('table'), most = Math.max(1, ...b.rows.map((r) => (r.price - r.cost) * (was ? r.was : r.sold))); for (const [id, name] of [['now', 'Денес'], ['was', 'Вчера']] as const) { const e = button(name, () => { this.when = id; this.draw(); }, 'btn small'); e.setAttribute('aria-pressed', String((id === 'was') === was)); e.disabled = id === 'was' && !b.was; pick.append(e); }
    table.append(make('thead', '', make('tr', '', ...['Производ', 'Продадено', 'Цена', 'Набавка', 'Од едно', 'Од сите'].map((t) => make('th', '', t)))));
    table.append(make('tbody', '', ...b.rows.map((r) => {
      const n = was ? r.was : r.sold, one = r.price - r.cost, sum = one * n, bar = make('i'); bar.style.setProperty('--full', `${Math.round(Math.max(0, sum / most) * 100)}%`); const move = was && r.usual > 1 && Math.abs(r.was / r.usual - 1) > 0.05 ? (r.was > r.usual ? make('em', 'up', '▲') : make('em', 'down', '▼')) : ''; if (move) move.title = r.was > r.usual ? 'Повеќе од вообичаено' : 'Помалку од вообичаено';
      return make('tr', '', make('td', '', PRODUCTS[b.kind][r.what].name), make('td', '', den(n), move), make('td', '', price(r.price)), make('td', '', price(r.cost)), make('td', one < 0 ? 'minus' : '', price(one)), make('td', 'sum', bar, make('b', '', den(sum))));
    })));
    right.append(make('div', 'line', make('h3', '', 'Што се продаде'), pick), ...(!b.was && b.now.guests < 1 ? [make('p', '', 'Првите гости се запишуваат на секој полн час, од шест наутро.')] : []), table);
    const cash: [string, number][] = [['Промет', s.takings], ['Стока', -s.goods], ['Кирија, плати и струја', -s.fixed], ['Поправки', -s.upkeep], ...(s.poster ? [['Реклама и членарина', -s.poster] as [string, number]] : []), ['Данок на добивка', -s.tax], ...(s.man ? [['Менаџер', -s.man] as [string, number]] : [])];
    right.append(make('dl', 'cash', ...cash.flatMap(([t, v]) => [make('dt', '', t), make('dd', '', den(v))]), make('dt', 'all', b.side.part < 10 ? 'Останува за сите' : 'Останува за тебе'), make('dd', `all${s.profit < 0 ? ' minus' : ''}`, `${den(s.profit)} ден`))); right.append(make('small', '', `Данокот на добивка сега е ${Math.round(b.rate * 100)} %. Го одредува градоначалникот, а со него градот гради.`)); if (b.tax) right.append(make('small', '', `Градски данок на имот, минатата ноќ: ${den(b.tax)} ден од твојот паричник.`));
    out.push(make('div', 'cols', left, right)); return out;
  }
  private walk(b: Books) { const at = frontOf(b.kind, b.spot); if (!at) return; this.box.close(); this.f.guide(nameOf(b.name), at.x, at.y); }
  /** The last days as small columns; one tap tells more about a day. */
  private graph(b: Books) {
    const l = b.days.slice(-14); if (!l.length) return [make('h3', '', 'Последни денови'), make('small', '', 'Првиот ден завршува во пет наутро. Тогаш овде почнува графикот.')];
    const top = Math.max(1, ...l.map((d) => d[2])), low = Math.min(0, ...l.map((d) => d[2])), all = top - low, box = make('div', 'graph'), at = this.day < 0 || this.day >= l.length ? l.length - 1 : this.day, ago = l.length - 1 - at, d = l[at]; box.style.setProperty('--zero', `${(-low / all) * 100}%`);
    l.forEach((x, i) => { const e = button('', () => { this.day = i; this.draw(); }, i === at ? 'on' : ''), bar = make('i', x[2] < 0 ? 'loss' : ''); bar.style.height = `${Math.max(1.5, (Math.abs(x[2]) / all) * 100)}%`; bar.style.bottom = `${((x[2] < 0 ? x[2] - low : -low) / all) * 100}%`; e.append(bar); const n = l.length - 1 - i; e.setAttribute('aria-label', `${n === 0 ? 'Вчера' : `Пред ${n + 1} дена`}: ${den(x[2])} ден, ${x[0]} гости`); e.title = e.getAttribute('aria-label')!; box.append(e); });
    return [make('h3', '', `Заработка, последни ${days(l.length)}`), box, make('small', '', `${ago === 0 ? 'Вчера' : `Пред ${ago + 1} дена`}: ${den(d[2])} ден · ${den(d[0])} гости · ★ ${star(d[3] / 10)}`)];
  }
  private street(b: Books) {
    const rows: [string, number, boolean][] = [[nameOf(b.name), b.share, true], ...b.street.map(([n, s]): [string, number, boolean] => [n, s, false])], most = Math.max(0.01, ...rows.map((r) => r[1])), rest = 1 - rows.reduce((s, r) => s + r[1], 0); rows.sort((x, y) => y[1] - x[1]);
    return [make('h3', '', `Гостите на улицата: ${pc(b.share)} се твои`), make('div', 'street', ...rows.map(([n, s, me]) => { const i = make('i'); i.style.width = `${Math.max(2, (s / most) * 100)}%`; return make('div', me ? 'me' : '', make('span', '', n), make('span', 'track', i), make('b', '', pc(s))); })), make('small', '', `Уште ${den(Math.max(0, b.places - rows.length))} други: ${pc(Math.max(0, rest))}`)];
  }

  private prices(b: Books) {
    const list = PRODUCTS[b.kind], each = (this.each ??= b.each ? [...b.each] : list.map(() => b.p)), slide = make('input'), head = make('b', 'big'), warn = make('p', 'tip'), look = make('div', 'look'), rows = list.map(() => ({ price: make('b'), left: make('b') })), save = button('Постави ги цените', () => { const l = this.each!; this.each = null; this.ask({ do: 'price', id: b.id, v: l.every((x) => x === l[0]) ? l[0] : l }); this.f.toast('Новите цени важат од сега'); this.go('books'); }, 'btn go');
    const real = realOf(b.kind, b.spot) !== undefined, least = real ? PROLET.least : PRICE.least, most = real ? PROLET.most : PRICE.most; slide.type = 'range'; slide.min = String(Math.round(least * 100)); slide.max = String(Math.round(most * 100)); slide.step = '1'; slide.setAttribute('aria-label', 'Цени за сѐ');
    const show = () => {
      const p = priceOf(b.kind, each); slide.value = String(Math.round(p * 100)); head.textContent = `${Math.round(p * 100)} % од вообичаените цени`; list.forEach((x, i) => { rows[i].price.textContent = `${price(x.price * each[i])} ден`; const one = x.price * each[i] - x.cost * GOODS[b.goods].cost; rows[i].left.textContent = `${one < 0 ? '' : '+'}${price(one)}`; rows[i].left.className = one < 0 ? 'minus' : 'plus'; });
      warn.textContent = p > PRICE.warn + 0.005 ? 'Гостите ќе го забележат ова за неколку дена.' : p < 0.88 ? 'Евтино е: ќе има гости, ама ќе остане ли нешто за тебе?' : 'Цените се како што треба.'; warn.classList.toggle('hot', p > PRICE.warn + 0.005 || p < 0.88);
      const road = roadOf(b), plan = planOf(b), l = forecast(b, road, { ...plan, p, each }, 8), was = forecast(b, road, { ...plan, p: b.p, each: b.each }, 8), top = Math.max(1, ...l.map((d) => d.profit), ...was.map((d) => d.profit));
      look.replaceChildren(...l.map((d, i) => { const bar = make('i', d.profit < 0 ? 'loss' : ''), old = make('u'); bar.style.height = `${Math.max(2, (Math.abs(d.profit) / top) * 100)}%`; old.style.bottom = `${Math.max(0, (was[i].profit / top) * 100)}%`; const e = make('div', '', make('small', '', den(d.profit)), make('span', '', bar, old), make('small', '', i ? `+${i}` : 'Денес')); e.title = `${den(d.guests)} гости`; return e; }));
      const sum = (q: { profit: number }[]) => q.reduce((s, d) => s + d.profit, 0), gain = sum(l) - sum(was); said.textContent = `Гости: ${den(l[0].guests)} денес, ${den(l[7].guests)} за една недела. ${Math.abs(gain) < 5 ? 'Исто како досега.' : `За осум дена: ${den(Math.abs(gain))} ден ${gain > 0 ? 'повеќе' : 'помалку'} отколку со сегашните цени.`}`;
      const same = each.every((x, i) => Math.abs(x - (b.each?.[i] ?? b.p)) < 0.001); save.disabled = same;
    }, said = make('p');
    slide.addEventListener('input', () => { each.fill(Number(slide.value) / 100); show(); });
    const table = make('div', 'steps', ...list.map((x, i) => { const by = (n: number) => () => { each[i] = Math.round(Math.max(least, Math.min(most, (Math.round(x.price * each[i]) + n) / x.price)) * 100) / 100; show(); }, step = x.price >= 60 ? 5 : x.price >= 30 ? 2 : 1, less = button('−', by(-step), 'btn small'), more = button('+', by(step), 'btn small'); less.setAttribute('aria-label', `${x.name}: поевтино`); more.setAttribute('aria-label', `${x.name}: поскапо`); return make('div', '', make('span', '', x.name, make('small', '', `набавка ${price(x.cost * GOODS[b.goods].cost)}`)), less, rows[i].price, more, rows[i].left); }));
    show(); return [make('div', 'cols', make('div', 'col', head, slide, warn, make('h3', '', 'Заработка по ден, ако остане вака'), look, make('small', '', 'Линијата е со сегашните цени.'), said, save), make('div', 'col', make('div', 'line', make('h3', '', 'Секој производ посебно'), make('small', '', 'ти остава')), table))];
  }

  private more(b: Books) {
    const l = this.level, out: Node[] = [], coins = this.f.purse()?.coins ?? 0, card = (title: string, text: string, ...e: Node[]) => out.push(make('section', 'card', make('b', '', title), make('small', '', text), ...e)), locked = (n: number) => l < n && make('small', 'lock', `Од ниво ${n}`), toggle = (on: boolean, text: string, run: () => void, off = false) => { const e = button(text, run); e.setAttribute('aria-pressed', String(on)); e.disabled = off; return e; };
    const brings = (what: string, n: number) => ` ${what} околу ${n >= 0 ? '+' : ''}${den(n)} ден на ден, со сите трошоци.`;
    card('Постери', `Повеќе луѓе дознаваат за тебе. Чинат 3 % од вообичаениот промет на ден.${b.ad ? '' : brings('Ти носат', gainOf(b, { poster: true }))}`, locked(FROM.poster) || toggle(b.ad, b.ad ? 'Тргни ги постерите' : 'Залепи постери', () => this.ask({ do: 'poster', id: b.id, v: b.ad ? 0 : 1 })));
    card('Стока', 'Подобрата стока чини повеќе, ама гостите се враќаат.', locked(FROM.goods) || make('div', 'row', ...['Поевтина', 'Обична', 'Подобра'].map((t, i) => toggle(b.goods === i, t, () => this.ask({ do: 'goods', id: b.id, v: i })))));
    const up = FROM.up[b.ups]; card(`Подобрувања: ${b.ups} од ${UPGRADE.steps}`, `Нова опрема. Квалитетот расте засекогаш.${b.ups < UPGRADE.steps ? brings('Ти носи', gainOf(b, { ups: b.ups + 1 })) : ''}${b.side.part < 10 ? ' Плаќаш само ти, а помага на сите ортаци.' : ''}`, ...(b.ups >= UPGRADE.steps ? [] : [locked(up) || button(`Подобри за ${den(upCost(b.kind))} ден`, () => this.ask({ do: 'up', id: b.id }), 'btn go')])); if (l >= up && b.ups < UPGRADE.steps && coins < upCost(b.kind)) (out.at(-1) as HTMLElement).querySelector('button')!.disabled = true;
    card('Менаџер', 'Го чува квалитетот кога немаш време. Зема петтина од добивката, а додека те нема, парите стигнуваат и вториот ден.' + (b.man ? '' : brings('Ако ти правиш сè што и досега, менаџерот менува', gainOf(b, { man: true, att: Math.max(b.att, 0.7) }))), locked(FROM.manager) || toggle(b.man, b.man ? 'Отпушти го менаџерот' : 'Вработи менаџер', () => this.ask({ do: 'manager', id: b.id, v: b.man ? 0 : 1 })));
    if (realOf(b.kind, b.spot) !== undefined) card('Име', 'Името останува. Ова место е на целиот град, па и цените се држат блиску до вообичаените.'); else if (l < FROM.sign) card('Име и бои', 'Свој натпис на таблата.', locked(FROM.sign) as Node); else {
      const style = make('select'), word = make('select'), set = (c = b.col) => this.ask({ do: 'name', id: b.id, v: [Number(style.value) * WORDS.length + Number(word.value), c] }); style.setAttribute('aria-label', 'Почеток на името'); word.setAttribute('aria-label', 'Име');
      for (const s of STYLES_OF[b.kind]) style.append(new Option(nameOf(s * WORDS.length).replace(/ ?„.*/, '') || 'Само името', String(s))); [...WORDS.keys()].sort((x, y) => WORDS[x].localeCompare(WORDS[y], 'mk')).forEach((i) => word.append(new Option(WORDS[i], String(i)))); style.value = String(Math.floor(b.name / WORDS.length)); word.value = String(b.name % WORDS.length); for (const e of [style, word]) e.addEventListener('change', () => set());
      card('Име и бои', 'Го гледаат сите што поминуваат.', make('div', 'row', style, word), make('div', 'row colors', ...COLORS.map(([bg], i) => { const e = button('', () => set(i), 'color'); e.style.background = bg; e.setAttribute('aria-pressed', String(i === b.col)); e.setAttribute('aria-label', `Боја ${i + 1}`); return e; })));
    }
    const now = Math.floor(b.value * RESALE), sell = this.sure === 'sell';
    if (b.side.part < 10 || TIERS[b.kind].shares) { card('Продај', 'Местото има повеќе делови. Своите ги продаваш во „Луѓе“.', button('Отвори „Луѓе“', () => this.go('people'))); return out; }
    card('Продај', b.sale ? `На продажба за ${den(b.sale)} ден. Купувачот треба да дојде до местото.` : `Вреди ${den(b.value)} ден. Градот веднаш дава ${den(now)}, а друг играч може да даде и повеќе.`, b.sale ? button('Повлечи ја понудата', () => this.ask({ do: 'sell', id: b.id, v: 0 })) : make('div', 'row', ...[DEAL[0] + 0.1, 1, 1.2].map((x) => button(`Понуди за ${den(b.value * x)}`, () => this.ask({ do: 'sell', id: b.id, v: x }), 'btn small'))), button(sell ? `Да, продај засекогаш за ${den(now)} ден` : 'Продај му на градот', () => { if (!sell) { this.sure = 'sell'; return this.draw(); } this.sure = ''; this.ask({ do: 'sell', id: b.id }); }, `btn small${sell ? ' bad' : ''}`)); return out;
  }

  /* ---------- the three things, and people who complain ---------- */
  private work() {
    const t = this.task, out: Node[] = []; if (!t) return out; const say = (v: number | number[]) => this.ask({ do: 'say', v }), bubble = (who: string, text: string) => make('blockquote', '', make('b', '', who), text);
    if (t.what === 'case') { const bar = make('i', 'time'); out.push(bubble(t.who, t.say), make('dl', 'facts', ...t.facts.flatMap(([a, b]) => [make('dt', '', a), make('dd', '', b)])), bar, make('div', 'answers', ...ANSWERS.map((a, i) => { const e = button('', () => say(i)); e.append(make('b', '', a), make('small', '', ['Секогаш помага, малку трае', 'Те чини, ако грешката е твоја помага', 'Ако гостинот греши, види ги фактите', 'Па, не баш љубезно'][i])); return e; }))); }
    else if (t.what === 'wait') out.push(make('p', 'big', 'Го средуваш…'), make('i', 'time'));
    else if (t.what === 'fix') out.push(bubble('Проблем!', t.say), make('div', 'answers', ...t.opts.map((o, i) => button(o, () => say(i)))));
    else if (t.what === 'greet') { const k = this.list.find((o) => o.id === t.id)?.kind ?? 0; out.push(make('small', '', `Гостин ${t.n + 1} од ${t.of}`), bubble(t.who, t.say), make('div', 'answers', ...t.opts.map((o, i) => button(PRODUCTS[k][o].name, () => say(i))))); }
    else if (t.what === 'order') {
      const k = this.list.find((o) => o.id === t.id)?.kind ?? 0, pick = t.rows.map(() => -1), go = button('Нарачај', () => say(pick), 'btn go'); go.disabled = true; out.push(make('p', '', `Утре се чекаат ${t.rows[0].more} % повеќе гости. Колку да нарачаш? Извади го она што остана.`));
      t.rows.forEach((r, i) => { const row = make('div', 'row'), l = r.opts.map((n, j) => { const e = button(String(n), () => { pick[i] = j; l.forEach((x, q) => x.setAttribute('aria-pressed', String(q === j))); go.disabled = pick.includes(-1); }); return e; }); row.append(...l); out.push(make('section', 'card order', make('div', 'line', make('b', '', PRODUCTS[k][r.what].name), make('small', '', `на ден се продаваат ${r.sold} · останаа ${r.left}`)), row)); }); out.push(go);
    } else out.push(make('p', `big ${t.good ? 'plus' : 'minus'}`, t.good ? 'Браво!' : 'Другпат подобро'), make('p', '', t.say), this.list.some((o) => o.id === t.id && o.me) ? button('Назад во книгите', () => this.look(t.id), 'btn go') : button('Назад на работа', () => { this.side.see(); this.go('work'); }, 'btn go'));
    queueMicrotask(() => this.clock()); return out;
  }
  private clock() { const t = this.task, bar = this.body.querySelector<HTMLElement>('i.time'); if (!t || !bar || !('left' in t)) return; const of = t.what === 'case' ? t.of : 5000, part = Math.max(0, Math.min(1, (this.till - performance.now()) / of)); bar.style.setProperty('--full', `${Math.round(part * 100)}%`); bar.classList.toggle('late', t.what === 'case' && part < 0.3); }

  /** On the flat map: what stands there, seen from above. `s`: pixels of the canvas to one of the page. */
  paint(c: CanvasRenderingContext2D, spot: (x: number, h: number, y: number) => [number, number] | null, s: number) {
    for (const o of this.list) {
      const at = frontOf(o.kind, o.spot); if (!at || Math.hypot(at.x - this.f.me.x, at.y - this.f.me.y) > 40) continue; const p = spot(at.x, 0, at.y), q = spot(at.x + 1, 0, at.y); if (!p || !q) continue; const k = Math.abs(q[0] - p[0]) * s, x = p[0] * s, y = p[1] * s - k * 1.5, [bg, fg] = COLORS[o.col]; if (k < 6) continue; c.globalAlpha = Math.hypot(at.x - this.f.me.x, at.y - this.f.me.y) < 1.7 ? 0.4 : 1; // whoever stands in front of it can be seen
      if (o.kind < 2) { const w = (o.kind ? 2.6 : 2.2) * k, h = (o.kind ? 1.7 : 1.1) * k; c.fillStyle = 'rgba(18,14,34,.3)'; c.fillRect(x - w / 2 + k * 0.15, y - h + k * 0.15, w, h + k * 0.2); c.fillStyle = '#8a6644'; c.fillRect(x - w / 2, y - h * 0.4, w, h * 0.55); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#f4efe2' : bg; c.fillRect(x - w / 2 + (i * w) / 6, y - h * 1.35, w / 6 + 1, h); } }
      const text = o.name < 0 ? rivalOf(o.kind, o.spot).name : nameOf(o.name), size = Math.max(11 * s, k * 0.36); c.font = `600 ${size}px 'Rubik Variable', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(text).width + size, h = size * 1.5, ty = y - k * (o.kind === 1 ? 2.6 : 1.9); c.fillStyle = bg; c.fillRect(x - w / 2, ty - h / 2, w, h); c.fillStyle = fg; c.globalAlpha = 1; c.fillText(text, x, ty);
    }
  }
}
