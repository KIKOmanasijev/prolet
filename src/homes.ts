/** Homes on the screen: the door in the street, what is for sale and what a loan means, my own homes and guests, the plan on which one moves the furniture. */
import './homes.css';
import { townLevel } from '../shared/legacy.js';
import type { Ask } from './ask.js';
import { icon, paintItem, paintRoom } from './home-plan.js';
import {
  atDoor, AUCTION, BASE, costsOf, doorSpot, entry, fits, FLAT, freeSpot, furnish, GRID, GUESTS, HOUSE, KIND_LEVEL, KIND_NAMES, lend, LET, LOAN, MISSED, MOST_THINGS, mostOf, PENTHOUSE, PLACES, PLANS, planFor, planOf, rentOf, ROOM, seatsOf, SELL, sizeOf, SLOTS, THINGS, WALLS, WALLS_FROM, worthOf,
  type HomeAsk, type HomesTold, type Item, type Mine, type RoomTold,
} from '../shared/homes.js';
import type { Purse } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import type { World } from '../shared/world.js';

/** What this needs from the page. */
export interface Page {
  touch: boolean; hud: HTMLElement; world: World; ask: Ask; me: { x: number; y: number; table: number | null }; purse(): Purse | null; people(): { id: string; name: string }[]; send(m: ClientMsg): void; toast(text: string): void; /** stop walking, and close what is open */ still(): void; /** on the map, and a way there */ guide(name: string, x: number, y: number): void;
  /** I stand here now */ put(x: number, y: number): void; /** another room, or the street again */ room(r: RoomTold | null): void; /** is this chair free? */ free(table: number, seat: number): boolean; sit(table: number): void; sound(what: 'door' | 'coins' | 'put' | 'ring'): void;
}
type Show = 'mine' | 'doors' | 'guests' | 'loan';
type State = Extract<HomesTold, { t: 'homes' }>;

const den = (n: number) => { const r = Math.round(n); return `${r < 0 ? '−' : ''}${String(Math.abs(r)).replace(/\B(?=(\d{3})+$)/g, '.')}`; };
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string | Node, run: () => void, cls = 'btn') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const small = (text: string) => make('small', '', text), tip = (text: string) => make('p', 'tip', text);

export class Homes {
  private s: State | null = null; room: RoomTold | null = null; private first: number;
  private box = make('dialog', 'panel'); private tabs = make('nav'); private body = make('div', 'body'); private shown: Show = 'mine'; private at = -1; private home = ''; private deal: { id: string | number; price: number; name: string } | null = null; private sure = '';
  private bar = make('div'); private decor = make('section', 'panel'); private plan = make('canvas'); private tools = make('div', 'tools'); private shelf = make('div', 'shelf'); private pick = -1; private drag: { item: Item; dx: number; dy: number; ok: boolean } | null = null; private hope: number | null = null;
  constructor(private f: Page) {
    this.first = f.world.tables.findIndex((t) => t.cafe === 'Дома'); const { box, bar, decor, plan } = this; box.id = 'homes'; this.body.tabIndex = -1; box.setAttribute('aria-label', 'Домови'); box.append(make('header', '', make('h2', '', 'Домови'), this.tabs), this.body, button('Затвори', () => box.close())); document.body.append(box); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    bar.id = 'home-bar'; bar.hidden = true; decor.id = 'decor'; decor.hidden = true; decor.setAttribute('aria-label', 'Мебел'); decor.append(make('header', '', make('h2', '', 'Мебел'), button('Готово', () => this.arrange(false), 'btn go')), plan, this.tools, this.shelf); f.hud.append(bar, decor);
    plan.addEventListener('pointerdown', (e) => this.down(e)); plan.addEventListener('pointermove', (e) => this.move(e)); for (const ev of ['pointerup', 'pointercancel'] as const) plan.addEventListener(ev, () => this.up());
    addEventListener('resize', () => { if (!decor.hidden) this.paint(); });
  }
  private ask(m: Omit<HomeAsk, 't'>) { this.f.send({ t: 'home', ...m }); }
  private get level() { return levelOf(this.f.purse()?.xp ?? 0); }
  private get coins() { return this.f.purse()?.coins ?? 0; }
  private get mine() { return this.s?.mine ?? []; }
  get inside() { return !!this.room; }
  /** A few words for the list of things to do. */
  get tag() { const l = this.mine; return l.length ? `${l.length}` : undefined; }
  /** The furniture is being moved. */
  get busy() { return !this.decor.hidden; }

  /* ---------- the app, and the door ---------- */
  open() { this.at = -1; this.go(this.mine.length ? 'mine' : 'doors'); this.ask({ do: 'see' }); }
  private go(show: Show) { this.f.still(); this.shown = show; this.sure = ''; this.draw(); if (!this.box.open) { this.box.showModal(); this.body.focus(); } this.body.scrollTop = 0; }
  private enterable(place: number) { return [...this.mine.filter((h) => h.place === place && !h.let).map((h) => ({ id: h.id, label: 'Влези дома' })), ...(this.s?.asked ?? []).filter((h) => h.place === place).map((h) => ({ id: h.id, label: `Влези кај ${h.name}` }))]; }
  private enter(id: string) { this.box.close(); this.f.still(); this.ask({ do: 'in', id }); }
  /** What E does here: in the street at a door, and in a room beside a chair, a bed or the way out. */
  use() {
    const { me } = this.f; if (this.box.open || this.busy) return null; const r = this.room;
    if (!r) {
      const i = PLACES.findIndex((_, n) => atDoor(n, me.x, me.y)); if (i < 0) return null; const s = doorSpot(i), l = this.enterable(i), one = l.length === 1 ? l[0] : null, y = s.y - Math.cos(PLACES[i].a) * 0.6 - 1.1;
      return { door: true, label: one ? one.label : PLACES[i].name, tap: one ? one.label : 'Погледни ја зградата', x: s.x, y, hint: true, run: () => { if (one) this.enter(one.id); else { this.at = i; this.go('doors'); this.ask({ do: 'see' }); } } };
    }
    const at = SLOTS[r.slot], list = this.list(r), way = entry(r.slot); let best: { door?: boolean; label: string; x: number; y: number; hint: boolean; run: () => void; d: number } | null = null; const take = (d: number, label: string, x: number, y: number, run: () => void, door = false) => { if (!best || d < best.d) best = { d, door, label, x, y, hint: true, run }; };
    { const d = Math.hypot(way.x - me.x, way.y - me.y); if (d < 1) take(d, 'Излези на улица', way.x, way.y + 0.3, () => this.ask({ do: 'out' }), true); }
    seatsOf(list, at).forEach((q, i) => { const d = Math.hypot(q.x - me.x, q.y - me.y); if (d < 1.25 && this.f.free(this.first + r.slot, i)) take(d, 'Седни', q.x, q.y - 0.5, () => this.f.sit(this.first + r.slot)); });
    if (r.me) for (const i of list) { if (!THINGS[i[0]].bed) continue; const [w, h] = sizeOf(i), x = at.x + i[1] / 2, y = at.y + i[2] / 2, d = Math.hypot(Math.max(x - me.x, 0, me.x - x - w / 2), Math.max(y - me.y, 0, me.y - y - h / 2)); if (d < 0.9) take(d + 0.2, r.rested ? 'Дремни малку' : 'Наспи се: +5 % за секоја работа денес', x + w / 4, y + h / 4, () => { this.f.sound('put'); this.ask({ do: 'sleep', id: r.id }); }); }
    return best;
  }
  private list(r: RoomTold) { return [...BASE[planFor(r.kind)], ...r.things]; }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t === 'homes') { const was = this.s; this.s = m; if (this.box.open) this.draw(); if (this.busy) this.stock(); if (was && m.mine.length > was.mine.length) this.f.sound('coins'); return true; }
    if (m.t === 'ring') { this.f.sound('ring'); const s = doorSpot(m.place); if (this.room) return true; this.f.ask.show(`${m.name} те кани дома`, `${PLACES[m.place].name}. Вратата ти е отворена.`, null, [{ text: 'Одам!', note: 'Покажи ми го патот', run: () => this.f.guide(`кај ${m.name}`, s.x, s.y) }, { text: 'Друг пат', run: () => {} }], this.f.me); return true; }
    if (m.t !== 'room') return false;
    const was = this.room, r = m.room; if (was && was.slot !== r?.slot) furnish(this.f.world, was.slot, [], this.first); this.room = r; if (r) furnish(this.f.world, r.slot, this.list(r), this.first);
    if (m.at) this.f.put(m.at.x, m.at.y); if (!was !== !r) { this.f.sound('door'); if (!r) this.arrange(false); else if (!r.me) this.f.toast(`Кај ${r.who}`); } this.f.room(r);
    if (this.hope !== null && r && r.things.length > this.hope) { this.pick = r.things.length - 1; this.f.sound('put'); } this.hope = null; if (this.pick >= (r?.things.length ?? 0)) this.pick = -1; this.drawBar(); if (this.busy) { this.paint(); this.stock(); } return true;
  }
  reset() { this.s = null; if (this.room) { furnish(this.f.world, this.room.slot, [], this.first); this.room = null; this.f.room(null); } this.arrange(false); this.drawBar(); }
  private drawBar() {
    const r = this.room; this.bar.hidden = !r; document.body.classList.toggle('at-home', !!r); if (!r) return;
    this.bar.replaceChildren(...(r.me ? [button('Мебел', () => this.arrange(true), 'btn small go'), button('Гости', () => { this.home = r.id; this.go('guests'); }, 'btn small')] : []), button('Излези', () => this.ask({ do: 'out' }), 'btn small'));
  }

  /* ---------- pages ---------- */
  private draw() {
    if (!this.s) { this.body.replaceChildren(make('p', '', 'Се вчитува…')); return; } const top = this.body.scrollTop, own = this.shown === 'guests' || this.shown === 'loan', tab = (text: string, show: Show) => { const e = button(text, () => { this.at = -1; this.go(show); }); e.setAttribute('aria-pressed', String(show === this.shown)); return e; };
    this.tabs.replaceChildren(...(own ? [button('‹ Назад', () => this.go(this.shown === 'loan' ? 'doors' : 'mine'))] : [tab('Мои', 'mine'), tab('Згради', 'doors')]));
    this.body.replaceChildren(...{ mine: () => this.own(), doors: () => this.doors(), guests: () => this.guests(), loan: () => this.credit() }[this.shown]()); this.body.scrollTop = top;
  }
  /** Asks a second time before something that cannot be undone. */
  private twice(id: string, text: string, again: string, run: () => void, cls = 'btn') { return button(this.sure === id ? again : text, () => { if (this.sure !== id) { this.sure = id; return this.draw(); } this.sure = ''; run(); }, this.sure === id ? 'btn bad' : cls); }
  private own() {
    const l = this.mine, level = townLevel(this.f.purse()), out: Node[] = [], asked = this.s!.asked;
    if (!l.length) out.push(make('p', '', level < ROOM.level ? `Од ниво ${ROOM.level} можеш да земеш соба под кирија, а од ниво ${FLAT.level} да купиш свој стан. Сега си на ниво ${level}.` : level < FLAT.level ? `Време е за своја врата! Соба кај тетка Стојна е ${ROOM.rent} ден на ден. Свој стан се купува од ниво ${FLAT.level}.` : 'Време е за свој кров! Избери зграда, дојди до вратата и купи стан.'), button('Види ги зградите', () => this.go('doors'), 'btn go'));
    for (const h of l) out.push(this.card(h)); if (asked.length) out.push(make('h3', '', 'Отворени врати за тебе'), ...asked.map((a) => { const here = atDoor(a.place, this.f.me.x, this.f.me.y); return make('section', 'card line', make('span', 'two', make('b', '', `Кај ${a.name}`), small(PLACES[a.place].name)), button(here ? 'Влези' : 'Покажи на мапа', () => { if (here) return this.enter(a.id); this.way(a.place); })); }));
    return out;
  }
  private way(place: number) { const s = doorSpot(place); this.box.close(); this.f.guide(PLACES[place].name, s.x, s.y); }
  private card(h: Mine) {
    const p = PLACES[h.place], here = atDoor(h.place, this.f.me.x, this.f.me.y), level = this.level, inn = this.room?.id === h.id, row = make('div', 'row'), e = make('section', 'card', make('div', 'line', make('b', '', `${KIND_NAMES[h.kind]}${h.kind === 1 ? ` ${h.unit + 1}` : ''}`), ...(h.kind ? [make('strong', '', `${den(h.value)} ден`)] : [])), small(`${p.name} · ${p.where}`)), net = rentOf(h.value) - costsOf(h.value);
    if (h.kind === 0) e.append(small(`Кирија: ${ROOM.rent} ден, само за деновите кога си во градот${h.late ? `. Доцниш: ${h.late} од ${MISSED}!` : '.'}`)); else e.append(small(h.let ? (h.soon ? `Издаден. Првата кирија, ${den(net)} ден, стигнува по првиот цел ден.` : `Издаден: ${den(net)} ден чисто на ден. Ако те нема повеќе од ${LET.away} дена, киријата чека да се вратиш.`) : `Живееш тука. Струја, вода и влез: ${den(costsOf(h.value))} ден, само за деновите кога си во градот.`));
    if (!h.let && !inn) row.append(button(here ? 'Влези' : 'Покажи на мапа', () => { if (here) this.enter(h.id); else this.way(h.place); }, 'btn go')); if (!h.let) row.append(button(`Гости: ${h.guests.length}`, () => { this.home = h.id; this.go('guests'); }));
    if (h.kind) { if (h.till >= 1) row.append(button(`Земи кирија: ${den(h.till)} ден`, () => { this.f.sound('coins'); this.ask({ do: 'till', id: h.id }); }, 'btn go')); if (h.let) row.append(this.twice(`let${h.id}`, 'Врати го станот', 'Да, станарот се сели', () => this.ask({ do: 'let', id: h.id, v: 0 }))); else if (level >= LET.level) row.append(this.twice(`let${h.id}`, `Издај за ${den(net)} на ден`, 'Да, издај. Дотогаш не се влегува', () => this.ask({ do: 'let', id: h.id, v: 1 }))); else e.append(small(`Издавање: од ниво ${LET.level}`)); } e.append(row);
    const l = h.loan; if (l) { const bar = make('i', 'full'), all = l.left / Math.max(l.left, l.part * LOAN.days); bar.style.setProperty('--full', `${Math.round((1 - all) * 100)}%`); e.append(make('div', `loan${l.missed ? ' late' : ''}`, make('b', '', `Кредит: уште ${den(l.left)} ден`), bar, small(l.missed ? `Пропуштени по ред: ${l.missed} од ${MISSED}. Плати една рата сега и броењето почнува од почеток.` : `Секое утро ${den(l.due)} ден, уште ${l.days} дена. Прво се зема од киријата, па од паричникот.`), make('div', 'row', button(`Плати рата: ${den(Math.min(l.left, l.part))}`, () => this.ask({ do: 'repay', id: h.id, v: 0 }), 'btn small'), ...(this.coins >= l.left ? [button('Врати сè', () => this.ask({ do: 'repay', id: h.id, v: 1 }), 'btn small')] : [])))); }
    if (h.kind === 2 && h.stage < HOUSE.stages.length) { const price = HOUSE.stages[h.stage], b = this.twice(`up${h.id}`, `Дозидај кат: ${den(price)} ден`, 'Да, ѕидај', () => this.ask({ do: 'grow', id: h.id })); b.disabled = this.coins < price; e.append(small(`Изградено: ${h.stage} од ${HOUSE.stages.length}. Поголема куќа вреди и носи повеќе.`), make('div', 'row', b)); }
    if (h.kind) { const now = Math.floor(h.value * SELL + h.till - (l?.left ?? 0)); e.append(make('details', '', make('summary', '', 'Продај'), small(h.sale ? `На продажба за ${den(h.sale)} ден. Купувачот треба да дојде до вратата.` : `Градот веднаш дава ${den(now)} ден${l ? ', кога ќе се врати кредитот' : ''}. Друг играч може да даде и повеќе. Мебелот останува твој.`), make('div', 'row', ...(h.sale ? [button('Повлечи ја понудата', () => this.ask({ do: 'offer', id: h.id, v: 0 }))] : [0.9, 1, 1.15].map((x) => button(`Понуди за ${den(Math.round((h.value * x) / 100) * 100)}`, () => this.ask({ do: 'offer', id: h.id, v: x }), 'btn small'))), this.twice(`sell${h.id}`, 'Продај му на градот', `Да, продај засекогаш за ${den(now)}`, () => this.ask({ do: 'sell', id: h.id }), 'btn small')))); if (this.sure === `sell${h.id}`) e.querySelector('details')!.open = true; } else e.append(make('div', 'row', this.twice(`quit${h.id}`, 'Откажи ја собата', 'Да, врати го клучот', () => this.ask({ do: 'quit', id: h.id }), 'btn small')));
    return e;
  }
  private doors() {
    const s = this.s!, level = townLevel(this.f.purse()), coins = this.coins, me = this.f.me, far = (i: number) => { const d = doorSpot(i); return Math.hypot(d.x - me.x, d.y - me.y); }, had = this.mine.filter((h) => h.kind).length, most = mostOf(level), out: Node[] = [], order = PLACES.map((_, i) => i).sort((a, b) => Number(b === this.at) - Number(a === this.at) || KIND_LEVEL[PLACES[a].kind] - KIND_LEVEL[PLACES[b].kind] || far(a) - far(b));
    if (level >= FLAT.level && had >= most) out.push(tip(`Имаш ${had} од ${most} дома. Со повисоко ниво може повеќе.`));
    for (const i of order) {
      const p = PLACES[i], here = atDoor(i, me.x, me.y), v = s.places[i], price = p.kind ? worthOf(p.kind, 1, v.v) : ROOM.rent, from = KIND_LEVEL[p.kind], c = make('section', `card${i === this.at ? ' on' : ''}`, make('div', 'line', make('b', '', p.name), make('strong', '', p.kind ? `${den(price)} ден` : `${price} ден на ден`)), small(`${p.where} · ${Math.round(far(i))} m`)); out.push(c);
      for (const e of here ? this.enterable(i) : []) c.append(button(e.label, () => this.enter(e.id), 'btn go'));
      c.append(small(p.kind === 0 ? 'Кревет, биро и своја врата. Наспи се дома и цел ден секоја работа носи 5 % повеќе.' : p.kind === 1 ? `Стан од 48 m², со поглед. Слободни: ${v.free} од ${p.n}. ${v.v >= 1.03 ? 'Улицата е барана.' : v.v <= 0.97 ? 'Сега е поевтино од вообичаено.' : ''}` : `Куќа од 88 m², во ${HOUSE.stages.length} чекори: прво ${den(HOUSE.stages[0])}, па двапати по ${den(HOUSE.stages[1])}. Слободни: ${v.free}.`));
      const row = make('div', 'row'); c.append(row); if (level < from) row.append(make('small', 'lock', `Од ниво ${from}`)); else if (!here) row.append(button('Покажи на мапа', () => this.way(i)));
      else if (p.kind === 0) { if (!this.mine.some((h) => h.kind === 0)) { const b = button(`Земи соба за ${ROOM.rent} ден на ден`, () => this.ask({ do: 'rent', id: i }), 'btn go'); b.disabled = coins < ROOM.rent; row.append(b); } }
      else if (v.free < 1) row.append(small('Сè е продадено. Можеби некој продава свој.')); else if (had < most) row.append(...this.buying(i, price, p.name));
      for (const o of s.offers.filter((q) => q.place === i)) { const e = make('div', 'offer', make('span', 'two', make('b', '', `${KIND_NAMES[o.kind]} од ${o.who}`), small(`${den(o.price)} ден${o.kind === 2 ? ` · изградено ${o.stage} од ${HOUSE.stages.length}` : ''}`))); if (here && level >= KIND_LEVEL[o.kind] && had < most) e.append(make('div', 'row', ...this.buying(o.id, o.price, `${KIND_NAMES[o.kind]} од ${o.who}`))); c.append(e); }
      const lot = s.lots.find((q) => q.place === i); if (lot && level >= PENTHOUSE.level) { const h = Math.floor(lot.left / 3_600_000), min = Math.ceil((lot.left % 3_600_000) / 60_000), e = make('div', 'offer', make('b', '', 'Пентхаус, на аукција'), small(lot.top ? `Највисока понуда: ${lot.top.me ? 'твојата' : lot.top.name}, ${den(lot.top.den)} ден. Уште ${h ? `${h} ч ` : ''}${min} мин.` : `Првата понуда трае ${AUCTION.hours} часа. Парите се тргаат настрана, и се враќаат ако некој даде повеќе.`)); if (here && !lot.top?.me && had < most) { const b = this.twice(`bid${i}`, `Понуди ${den(lot.next)} ден`, `Да, понуди ${den(lot.next)} ден`, () => this.ask({ do: 'bid', id: i, v: lot.next }), 'btn go'); b.disabled = coins < lot.next; e.append(b); } c.append(e); }
    }
    return out;
  }
  /** With my own money, or half of it from the bank. */
  private buying(id: string | number, price: number, name: string): Node[] {
    const coins = this.coins, all = this.twice(`buy${id}`, `Купи за ${den(price)} ден`, `Да, купи за ${den(price)} ден`, () => this.ask({ do: 'buy', id, v: [price, 0] }), 'btn go'), out: Node[] = [all]; all.disabled = coins < price; const free = !this.mine.some((h) => h.loan), own = price - lend(price);
    if (this.level >= LOAN.level && free) { const b = button('Половина со кредит…', () => { this.deal = { id, price, name }; this.go('loan'); }); b.disabled = coins < own; out.push(b); } if (coins < (this.level >= LOAN.level && free ? own : price)) out.push(small(`Ти фалат ${den((this.level >= LOAN.level && free ? own : price) - coins)} ден`)); return out;
  }
  /** What a loan means, in plain words, before one signs. */
  private credit() {
    const d = this.deal; if (!d) return [make('p', '', 'Избери дом од списокот.')]; const loan = lend(d.price), q = planOf(loan), line = (n: string, title: string, text: string) => make('li', '', make('b', '', n), make('span', 'two', make('b', '', title), small(text)));
    return [make('h3', '', `Кредит од банка: ${d.name}`), make('div', 'tiles', make('div', '', small('Даваш сега'), make('strong', '', `${den(d.price - loan)} ден`)), make('div', '', small('Дава банката'), make('strong', '', `${den(loan)} ден`)), make('div', '', small('Враќаш вкупно'), make('strong', '', `${den(q.sum)} ден`))),
      make('ol', '', line('1', `Секое утро во пет: ${den(q.first)} ден`, `${den(Math.ceil(loan / LOAN.days))} назад и камата. Секој ден е по малку помалку, а по ${q.days} дена е готово. Каматата е вкупно ${den(q.interest)} ден.`), line('2', 'Од каде се зема', 'Прво од киријата, ако домот е издаден. Остатокот од твојот паричник.'), line('3', `Ако три утра по ред немаш за рата`, `Банката го продава домот за околу ${den(d.price * SELL)} ден, си го зема долгот, а останатото е твое. Мебелот те чека во остава.`), line('4', 'Ако те нема во градот', 'Кога има пари, ратата се плаќа сама. Кога нема, банката чека да се вратиш.'), line('5', 'Може и порано', 'Врати рата или сè, кога сакаш. Без казна.')),
      make('div', 'row', this.twice('sign', 'Потпиши и купи', `Да, ${den(d.price - loan)} ден сега и ${den(q.first)} секое утро`, () => { this.ask({ do: 'buy', id: d.id, v: [d.price, 1] }); this.go('mine'); }, 'btn go'), button('Ќе размислам', () => this.go('doors')))];
  }
  private guests() {
    const h = this.mine.find((q) => q.id === this.home); if (!h) return [make('p', '', 'Овој дом веќе не е твој.')]; const out: Node[] = [make('p', '', `Кој е на списокот може да влезе кога сака. Можеш да ставиш ${GUESTS.most}.`)];
    if (h.guests.length) out.push(make('div', 'people', ...h.guests.map((n, i) => make('div', 'line', make('b', '', n), button('Тргни', () => this.ask({ do: 'unguest', id: h.id, v: i }), 'btn small')))), button('Ѕвони им на сите: дојдете!', () => this.ask({ do: 'ring', id: h.id }), 'btn go')); if (this.level < GUESTS.level) { out.push(make('small', 'lock', `Гости викаш од ниво ${GUESTS.level}`)); return out; }
    const l = this.f.people().filter((q) => !h.guests.includes(q.name)); out.push(make('h3', '', 'Сега во градот')); out.push(l.length ? make('div', 'people', ...l.map((q) => make('div', 'line', make('b', '', q.name), button('Покани', () => { this.ask({ do: 'guest', id: h.id, to: q.id }); }, 'btn small go')))) : small('Моментално нема никој друг. Кафето ќе почека.')); return out;
  }

  /* ---------- furniture ---------- */
  private arrange(on: boolean) { if (on === this.busy) return; if (on) { this.f.still(); this.pick = -1; } this.drag = null; this.decor.hidden = !on; document.body.classList.toggle('decorating', on); if (on) { this.stock(); requestAnimationFrame(() => this.paint()); } }
  private get scale() { const p = PLANS[planFor(this.room?.kind ?? 1)]; return Math.min(this.plan.clientWidth / (p.w + 0.6), this.plan.clientHeight / (p.h + 0.6)); }
  private corner() { const p = PLANS[planFor(this.room?.kind ?? 1)], k = this.scale; return [(this.plan.clientWidth - p.w * k) / 2, (this.plan.clientHeight - p.h * k) / 2]; }
  private where(e: PointerEvent): [number, number] { const r = this.plan.getBoundingClientRect(), k = this.scale, [x, y] = this.corner(); return [(e.clientX - r.left - x) / k, (e.clientY - r.top - y) / k]; }
  private rest(n: number) { const r = this.room!; return [...BASE[planFor(r.kind)], ...r.things.filter((_, i) => i !== n)]; }
  private down(e: PointerEvent) {
    const r = this.room; if (!r) return; e.preventDefault(); this.plan.setPointerCapture(e.pointerId); const [x, y] = this.where(e), hit = (i: Item, more: number) => { const [w, d] = sizeOf(i); return x > i[1] * GRID - more && x < (i[1] + w) * GRID + more && y > i[2] * GRID - more && y < (i[2] + d) * GRID + more; };
    // What stands on a carpet first; a finger may miss by a little
    let n = -1; for (const more of [0, 0.25]) for (const flat of [false, true]) if (n < 0) n = r.things.findLastIndex((i) => (THINGS[i[0]].hard === null) === flat && hit(i, more)); this.pick = n; if (n >= 0) { const i = r.things[n]; this.drag = { item: [...i], dx: x - i[1] * GRID, dy: y - i[2] * GRID, ok: true }; } this.paint(); this.stock(false);
  }
  private move(e: PointerEvent) { const d = this.drag, r = this.room; if (!d || !r) return; const [x, y] = this.where(e), [w, h] = sizeOf(d.item), p = PLANS[planFor(r.kind)], cap = (v: number, most: number) => Math.max(0, Math.min(most, Math.round(v / GRID))); d.item[1] = cap(x - d.dx, p.w / GRID - w); d.item[2] = cap(y - d.dy, p.h / GRID - h); d.ok = fits(planFor(r.kind), this.rest(this.pick), d.item); this.paint(); }
  private up() { const d = this.drag, r = this.room; this.drag = null; if (!d || !r) return; const was = r.things[this.pick]; if (was && d.ok && (was[1] !== d.item[1] || was[2] !== d.item[2])) { r.things[this.pick] = d.item; this.f.sound('put'); this.ask({ do: 'put', id: r.id, v: [this.pick, ...d.item] }); } this.paint(); }
  private turn() {
    const r = this.room, i = r?.things[this.pick]; if (!r || !i) return; const plan = planFor(r.kind), rest = this.rest(this.pick), [w, d] = sizeOf(i); let best: Item | null = null, least = Infinity;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const q: Item = [i[0], i[1] + x, i[2] + y, (i[3] + 1) % 4], [a, b] = sizeOf(q), off = Math.hypot(x + a / 2 - w / 2, y + b / 2 - d / 2); if (off < least && fits(plan, rest, q)) { least = off; best = q; } }
    if (!best) return this.f.toast('Тука нема место за вртење'); r.things[this.pick] = best; this.f.sound('put'); this.ask({ do: 'put', id: r.id, v: [this.pick, ...best] }); this.paint();
  }
  /** One tap: it stands in the first good spot beside me. */
  private add(k: number) { const r = this.room; if (!r) return; const s = SLOTS[r.slot], p = PLANS[planFor(r.kind)], spot = freeSpot(planFor(r.kind), this.list(r), k, [Math.max(0, Math.min(p.w, this.f.me.x - s.x)), Math.max(0, this.f.me.y - s.y - 1.4)]); if (!spot) return this.f.toast('Нема место за ова. Тргни нешто во остава.'); this.hope = r.things.length; this.ask({ do: 'put', id: r.id, v: [-1, ...spot] }); }
  private paint() {
    const r = this.room, cv = this.plan; if (!r || this.decor.hidden) return; const q = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * q), h = Math.round(cv.clientHeight * q); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = cv.getContext('2d')!, k = this.scale, [x, y] = this.corner(), d = this.drag, base = BASE[planFor(r.kind)];
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(k * q, 0, 0, k * q, x * q, y * q); paintRoom(c, planFor(r.kind), r.wall, this.list(r), d ? this.pick + base.length : -1); const i = d?.item ?? r.things[this.pick]; if (d) { c.globalAlpha = d.ok ? 1 : 0.55; paintItem(c, d.item); c.globalAlpha = 1; }
    if (i) { const [a, b] = sizeOf(i); c.lineWidth = 0.07; c.strokeStyle = d && !d.ok ? '#ff6a5a' : '#ffe57a'; c.strokeRect(i[1] * GRID, i[2] * GRID, a * GRID, b * GRID); } const s = SLOTS[r.slot]; c.fillStyle = '#12101f'; c.beginPath(); c.arc(this.f.me.x - s.x, this.f.me.y - s.y, 0.2, 0, 7); c.fill(); c.fillStyle = '#ffe57a'; c.beginPath(); c.arc(this.f.me.x - s.x, this.f.me.y - s.y, 0.13, 0, 7); c.fill();
  }
  /** The buttons for what is chosen, and the catalogue. `all`: false keeps the catalogue as it is, so that it does not jump. */
  private stock(all = true) {
    const r = this.room; if (!r) return; const i = r.things[this.pick], level = this.level, had = this.s?.box ?? [];
    this.tools.replaceChildren(...(i ? [make('b', '', THINGS[i[0]].name), button('Сврти', () => this.turn(), 'btn small go'), button('Во остава', () => { const n = this.pick; this.pick = -1; this.ask({ do: 'take', id: r.id, v: n }); }, 'btn small')] : [small(r.things.length ? 'Влечи го мебелот по планот. Допри нешто за да го свртиш.' : 'Избери нешто од долу. Потоа влечи го по планот.')])); if (!all) return;
    const left = this.shelf.scrollLeft, order = THINGS.map((_, k) => k).filter((k) => THINGS[k].level <= level || had.includes(k)).sort((a, b) => Number(had.includes(b)) - Number(had.includes(a)) || a - b), next = THINGS.find((t) => t.level > level)?.level;
    this.shelf.replaceChildren(...order.map((k) => { const t = THINGS[k], n = had.filter((o) => o === k).length, b = button(icon(k, 88), () => this.add(k), `thing${n ? ' have' : ''}`); b.append(make('b', '', t.name), small(n ? `Во остава: ${n}` : `${den(t.price)} ден`)); b.disabled = !n && this.coins < t.price; return b; }), ...(level >= WALLS_FROM ? WALLS.map(([name, col], n) => { const b = button('', () => this.ask({ do: 'wall', id: r.id, v: n }), 'thing paint'), e = make('i'); e.style.background = col; b.append(e, make('b', '', name), small('Ѕид')); b.setAttribute('aria-pressed', String(n === r.wall)); return b; }) : []), ...(order.length ? [] : [make('p', '', `Продавницата за мебел се отвора на ниво ${THINGS[0].level}.`)]), ...(next && order.length ? [make('small', 'lock', `Уште мебел од ниво ${next}`)] : []), small(`${r.things.length} од ${MOST_THINGS}`)); this.shelf.scrollLeft = left;
  }

  /** On the flat map: the room from above, instead of the town. c is in pixels of the world, `tile` to a metre. */
  under(c: CanvasRenderingContext2D, tile: number) { const r = this.room; if (!r) return false; const s = SLOTS[r.slot]; c.save(); c.scale(tile, tile); c.translate(s.x, s.y); c.fillStyle = '#17131f'; c.fillRect(-60, -60, 140, 140); paintRoom(c, planFor(r.kind), r.wall, this.list(r)); c.restore(); return true; }
}
