/** Goods for my places on the screen: what each costs today against what the place pays now, what is on the shelves, what else a store can have, and other owners. */
import './goods.css';
import { atShed, PADDY, SHED, STAGE_NAMES, STAGE_SAYS, STRIPS, type FieldTold } from '../shared/field.js';
import { backFor, COOL, costOf, DAYS, FROM_STORE, KITCHEN, LORRY_COST, RENT, REAL_PART, WARES, type GoodsAsk, type GoodsTold, type Shelf } from '../shared/goods.js';
import { nameOf } from '../shared/firms.js';
import type { Purse } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/size.js';

/** What this needs from the page. */
export interface Page { touch: boolean; me: { x: number; y: number; car: number | null }; purse(): Purse | null; send(m: ClientMsg): void; /** my position, exactly */ here(): void; still(): void; guide(name: string, x: number, y: number): void; /** the field looks different now */ season(s: FieldTold): void; /** the places that are for sale */ sale(): void }
type Show = 'buy' | 'store' | 'owners';
const den = (n: number) => { const r = Math.round(n); return `${r < 0 ? '−' : ''}${String(Math.abs(r)).replace(/\B(?=(\d{3})+$)/g, '.')}`; }, one = (n: number) => (n >= 100 || Math.abs(n - Math.round(n)) < 0.05 ? den(n) : n.toFixed(1).replace('.', ',')), much = (n: number, w: number) => `${n > 0 && n < 0.05 ? '0,1' : one(n)} ${WARES[w].unit}`, days = (n: number) => (n === 1 ? '1 ден' : `${n} дена`);
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string | Node, run: () => void, cls = 'btn') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const small = (text: string, cls = '') => make('small', cls, text), plain = (n: number) => nameOf(n).replace(/[„“]/g, '');
const sums = (...rows: [string, string, ('plus' | 'minus')?][]) => make('dl', 'sums', ...rows.flatMap(([a, b, c]) => [make('dt', '', a), make('dd', c ?? '', b)]));

export class GoodsBox {
  /** The season, for the 3D view. */ field: FieldTold = { t: 'field', s: 0, n: 0, r: 0 };
  private now: GoodsTold | null = null; private box = make('dialog', 'panel'); private title = make('h2'); private tabs = make('nav'); private body = make('div', 'body'); private shown: Show = 'buy'; private sure = ''; private asked = '';
  constructor(private f: Page) {
    const { box } = this; box.id = 'goods'; this.body.tabIndex = -1; box.setAttribute('aria-label', 'Стока'); box.append(make('header', '', this.title, this.tabs), this.body, button('Затвори', () => box.close())); document.body.append(box); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  }
  private ask(m: Omit<GoodsAsk, 't'>) { this.f.send({ t: 'goods', ...m }); }
  private get level() { return levelOf(this.f.purse()?.xp ?? 0); }
  private get coins() { return this.f.purse()?.coins ?? 0; }
  open(show: Show = 'buy') { this.shown = show; this.sure = ''; this.f.still(); this.f.here(); this.ask({ do: 'see' }); this.draw(); if (!this.box.open) { this.box.showModal(); this.body.focus(); } this.body.scrollTop = 0; }
  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t === 'field') { this.field = m; this.f.season(m); return true; }
    if (m.t === 'goods') { this.now = m; if (this.box.open) this.draw(); return true; } return false;
  }
  /** What E does in front of the shed. */
  use() { return this.f.me.car !== null || this.box.open || !atShed(this.f.me) ? null : { label: 'Откуп: цени и стока', tap: 'Откуп', x: SHED.x + OX, y: SHED.y + OY - 2.2, hint: true, run: () => this.open() }; }

  /* ---------- numbers ---------- */
  /** What so much of it leaves in my pocket, against today. */
  private gain(s: Shelf, w: number, n: number) { return n * s.pays - costOf(w, n, s.price / WARES[w].price); }
  private cheap(s: Shelf) { return s.need > 0 && s.pays - s.price > s.pays * 0.005; }
  /** Everything worth buying now. */
  private all() { const l = this.now!.shelves.map((s, w) => ({ s, w })).filter(({ s }) => this.cheap(s) && s.room >= 0.05), cost = l.reduce((a, { s, w }) => a + costOf(w, s.room, s.price / WARES[w].price), 0); return { l, cost, gain: l.reduce((a, { s, w }) => a + this.gain(s, w, s.room), 0) }; }
  /** One card on the page of a place. */
  strip(id: string): Node[] {
    const m = this.now; if (m && this.asked !== id && !m.places.some((p) => p.id === id)) { this.asked = id; this.ask({ do: 'see' }); } /* bought just now */ if (!m?.at) return []; const mine = m.all || m.at.id === id, { l, gain } = this.all(), bad = m.shelves.findIndex((s) => s.bad && s.bad[0] <= 2 && s.bad[1] > s.need * 2);
    const text = !mine ? `Полиците сега го служат „${plain(m.at.name)}“.` : bad >= 0 ? `Внимавај: ${WARES[bad].name.toLowerCase()} наскоро се расипува.` : l.length ? `Поевтино денес: ${l.map(({ w }) => WARES[w].name.toLowerCase()).join(', ')}. Со полни полици ти остануваат околу ${den(gain)} ден повеќе.` : 'Градот ти носи сè сам. Кога нешто ќе поевтини, набави си и заработи на разликата.';
    if (!mine && m.places.every((p) => p.id !== id)) return []; return [make('h3', '', 'Стока'), make('section', `card${bad >= 0 && mine ? ' on' : ''}`, small(text), button('Отвори ги полиците', () => this.open(), 'btn small go'))];
  }

  /* ---------- pages ---------- */
  private draw() {
    const top = this.body.scrollTop, m = this.now; this.title.textContent = 'Стока'; const tab = (text: string, show: Show) => { const e = button(text, () => { this.shown = show; this.sure = ''; this.draw(); this.body.scrollTop = 0; }); e.setAttribute('aria-pressed', String(this.shown === show)); return e; };
    this.tabs.replaceChildren(...(m?.at ? [tab('Набавка', 'buy'), tab('Магацин', 'store'), tab('Други газди', 'owners')] : []));
    this.body.replaceChildren(...(!m ? [make('p', '', 'Денес градот носи сè сам. Наврати подоцна.')] : !m.at ? this.guest(m) : this.shown === 'buy' ? this.buy(m) : this.shown === 'store' ? this.store(m) : this.owners(m))); this.body.scrollTop = top;
  }
  /** The last mornings, small, and whether it went up. */
  private trend(s: Shelf, w: number) {
    const l = [...s.was, s.price / WARES[w].price], last = s.was.at(-1), p = l.at(-1)!, bars = make('span', 'days', ...l.slice(-7).map((v, i, a) => { const b = make('i', i === a.length - 1 ? 'now' : ''); b.style.height = `${Math.round(20 + ((v - 0.7) / 0.6) * 80)}%`; return b; })); bars.setAttribute('aria-hidden', 'true');
    return make('span', 'trend', bars, last === undefined || Math.abs(p - last) < 0.004 ? small('исто') : p > last ? small('▲ поскапо', 'minus') : small('▼ поевтино', 'plus'));
  }
  /** Somebody without a place: what there is, and what it is for. */
  private guest(m: GoodsTold): Node[] {
    const f = this.field; return [make('p', 'tip', `${STAGE_SAYS[f.s]}. ${STAGE_NAMES[f.s]}: ${f.n} од ${STRIPS} ленти. Кога играчите ќе ожнеат, оризот утре е поевтин.`), make('p', '', `Тука газдите купуваат стока за своите места. ${this.level < FROM_STORE.owner ? `Од ниво ${FROM_STORE.owner} и ти можеш да имаш своја тезга.` : 'Купи своја тезга, па и ти ќе заработуваш на разликата.'}`),
      make('div', 'wares', ...m.shelves.map((s, w) => make('section', 'card', make('div', 'line', make('b', '', `${WARES[w].icon} ${WARES[w].name}`), this.trend(s, w)), small(`Денес ${one(s.price)} ден за ${WARES[w].unit}, обично ${WARES[w].price}`)))), ...(this.level >= FROM_STORE.owner ? [button('Види ги местата', () => { this.box.close(); this.f.sale(); }, 'btn go')] : [])];
  }
  private buy(m: GoodsTold): Node[] {
    const out: Node[] = [], at = m.at!, { l, cost, gain } = this.all(), order = m.shelves.map((s, w) => ({ s, w })).filter(({ s }) => s.need > 0 || s.n > 0).sort((a, b) => Number(this.cheap(b.s)) - Number(this.cheap(a.s)));
    out.push(make('div', 'tiles', make('div', '', small('Досега ти остана повеќе'), make('strong', m.saved < 0 ? 'minus' : 'plus', `${den(m.saved)} ден`)), make('div', '', small('Денес местото зеде од полици'), make('strong', '', `за ${den(m.used)} ден`))));
    out.push(make('p', '', `Полиците ${m.all && m.places.length > 1 ? 'ги служат сите твои места' : `го служат „${plain(at.name)}“`}. Местото прво ја троши твојата стока и ти плаќа исто како на градот. Поевтино купено, разликата е твоја. Празни полици? Градот носи сè, како и досега.`));
    if (m.direct) out.push(make('p', 'tip', 'Тука си, кај полето: оризот и брашното се 8 % поевтини.')); else if (this.level >= FROM_STORE.direct) out.push(make('div', 'line', small('Оризот и брашното се 8 % поевтини кај откупот на полето.'), button('Покажи на мапа', () => { this.box.close(); this.f.guide('откупот кај полето', SHED.x + OX, SHED.y - SHED.d - 0.75 + OY); }, 'btn small')));
    if (m.all && l.length) { const b = button(`Наполни сè што е поевтино: ${den(cost)} ден`, () => this.ask({ do: 'fill', v: cost }), 'btn go'); b.disabled = cost > this.coins; out.push(make('section', 'card on', make('b', '', 'Една набавка за сите места'), sums(['Плаќаш сега', `${den(cost)} ден`, 'minus'], ['Ти се враќаат додека се троши', `${den(cost + gain)} ден`], ['Остануваат за тебе', `+${den(gain)} ден`, 'plus']), b)); }
    out.push(make('div', 'wares', ...order.map(({ s, w }) => this.ware(m, s, w)))); return out;
  }
  private ware(m: GoodsTold, s: Shelf, w: number) {
    const x = WARES[w], part = s.price / x.price, off = s.pays - s.price, c = make('section', `card${this.cheap(s) ? ' cheap' : ''}`, make('div', 'line', make('b', '', `${x.icon} ${x.name}`), this.trend(s, w)), sums(['Денес купуваш', `${one(s.price)} ден/${x.unit}`, this.cheap(s) ? 'plus' : undefined], ['Местото сега плаќа', `${one(s.pays)} ден/${x.unit}`])), fill = make('i', 'fill'), full = s.n + s.room; fill.style.setProperty('--full', `${Math.round(Math.min(1, full ? s.n / full : 0) * 100)}%`);
    c.append(fill, small(s.n >= 0.05 ? `На полица ${much(s.n, w)}, доста за ${s.need > 0 ? this.lasts(s.n / s.need) : 'долго'}` : `На ден трошиш околу ${much(s.need, w)}`)); if (s.bad && s.n >= 0.05) c.append(small(s.bad[0] <= 1 ? `Последен ден за ${much(s.bad[1], w)}!` : `Најстарото трае уште ${days(s.bad[0])}`, s.bad[0] <= 2 ? 'minus' : ''));
    if (!this.cheap(s) && this.level < FROM_STORE.sell) { c.append(small(s.need > 0 ? `Денес не се исплати${off < 0 ? `: ${one(-off)} ден поскапо` : ''}. Градот ти носи сам.` : 'Твоето место не го користи')); return c; }
    const max = this.now!.lorry ? DAYS.lorry : this.now!.house ? DAYS.house : DAYS.shelf, picks = new Map<number, string>(); if (s.need > 0 && s.room > s.need * 1.05) picks.set(Math.round(s.need * 100) / 100, 'За 1 ден'); if (s.room >= 0.05) picks.set(s.room, s.n >= 0.05 ? 'Дополни' : `За ${days(max)}`);
    if (!picks.size) c.append(small('Полиците се полни.')); c.append(make('div', 'picks', ...[...picks].map(([n, text]) => { const cost = costOf(w, n, part), gain = this.gain(s, w, n), b = button('', () => this.ask({ do: 'buy', v: [w, n, cost] }), `btn${gain >= 1 ? ' go' : ''}`); b.append(make('b', '', `${text}: ${den(cost)} ден`), small(much(n, w)), small(gain >= 0 ? `+${one(gain)} ден за тебе` : `губиш ${one(-gain)} ден`)); b.disabled = cost > this.coins; return b; }))); if (picks.size && costOf(w, Math.min(...picks.keys()), part) > this.coins) c.append(small(`Имаш ${den(this.coins)} ден`)); return c;
  }
  private lasts(d: number) { return d < 0.95 ? `${Math.max(1, Math.round(d * 24))} ч.` : `${one(Math.round(d * 10) / 10)} ${Math.round(d * 10) === 10 ? 'ден' : 'дена'}`; }

  private store(m: GoodsTold): Node[] {
    const out: Node[] = [], lvl = this.level, has = m.shelves.map((s, w) => ({ s, w })).filter(({ s }) => s.n >= 0.01), lock = (n: number) => small(`Од ниво ${n}`, 'lock'), card = (title: string, ...e: (Node | string)[]) => out.push(make('section', 'card', make('b', '', title), ...e));
    if (m.places.length > 1) { if (m.all) out.push(small('Полиците ги служат сите твои места.')); else card('Кое место го служат полиците?', make('div', 'row', ...m.places.map((p) => { const b = button(nameOf(p.name), () => this.ask({ do: 'at', id: p.id }), 'btn small'); b.setAttribute('aria-pressed', String(p.id === m.at!.id)); return b; })), small(`Од ниво ${FROM_STORE.all} ги служат сите одеднаш.`)); }
    out.push(make('h3', '', 'На полиците')); if (!has.length) out.push(small('Празно е. Градот носи сè, како и секогаш.')); for (const { s, w } of has) { const back = backFor(w, s.n), id = `back${w}`; out.push(make('div', 'line shelf', make('span', '', `${WARES[w].icon} ${WARES[w].name}: ${much(s.n, w)}`, ...(s.bad ? [small(` трае уште ${days(s.bad[0])}`, s.bad[0] <= 2 ? 'minus' : '')] : [])), button(this.sure === id ? `Да, за ${den(back)} ден` : 'Врати му на градот', () => { if (this.sure !== id) { this.sure = id; return this.draw(); } this.sure = ''; this.ask({ do: 'back', v: w }); }, `btn small${this.sure === id ? ' bad' : ''}`))); }
    if (has.length) out.push(small('Градот откупува за 70 % од вообичаената цена. Поарно е местото да ја потроши.'));
    out.push(make('h3', '', 'Магацин'));
    card(m.house ? '✓ Мал магацин' : 'Мал магацин', sums(['Место за стока', `${DAYS.house} дена, наместо ${DAYS.shelf}`, 'plus'], ['Кирија', `${RENT} ден на ден`, 'minus']), lvl < FROM_STORE.house ? lock(FROM_STORE.house) : button(m.house ? 'Откажи го' : 'Изнајми', () => this.ask({ do: 'house' }), `btn small${m.house ? '' : ' go'}`));
    const pay = (what: 'cool' | 'lorry' | 'kitchen', cost: number, need: number, ok = true, why = '') => { if (lvl < need) return lock(need); if (!ok) return small(why); const id = `up${what}`, b = button(this.sure === id ? `Да, плати ${den(cost)} ден` : `Купи за ${den(cost)} ден`, () => { if (this.sure !== id) { this.sure = id; return this.draw(); } this.sure = ''; this.ask({ do: what }); }, 'btn small go'); b.disabled = this.coins < cost; return b; };
    card(m.cool ? '✓ Ладилник' : 'Ладилник', sums(['Месо, сирење и зеленчук траат', `${COOL.days} дена, наместо ${WARES[2].fresh}`, 'plus']), ...(m.cool ? [] : [pay('cool', COOL.cost, FROM_STORE.house, m.house, 'Прво изнајми магацин.')]));
    card(m.lorry ? '✓ Свој камион' : 'Свој камион', sums(['Секоја набавка од градот', '4 % поевтина', 'plus'], ['Место за стока', `${DAYS.lorry} дена`, 'plus']), ...(m.lorry ? [] : [pay('lorry', LORRY_COST, FROM_STORE.lorry, m.house, 'Прво изнајми магацин.')]));
    const n = Math.min(KITCHEN.most, KITCHEN.street / Math.max(1, m.kitchens + (m.kitchen ? 0 : 1))), day = n * (KITCHEN.price - KITCHEN.goods - KITCHEN.hands) * (1 - KITCHEN.tax);
    card(m.kitchen ? '✓ Кујна за достава' : 'Своја кујна за достава', small('Градот нарачува по телефон, твојата кујна готви. Кога вистински играч ќе нарача храна, и од тоа ти останува дел.'), sums(['Нарачки на ден', `околу ${Math.round(n)}`], ['Останува на ден', `околу +${den(day)} ден`, 'plus'], ['Од нарачка на играч', `${Math.round(REAL_PART * 100)} % од цената`, 'plus'], ['Кујни во градот', `${m.kitchens}, нарачките се делат`], ...(m.kitchen ? [['Вчера', `${m.boxes[0]} нарачки, ${den(m.boxes[1])} ден`] as [string, string]] : [['Се враќа за околу', days(Math.ceil(KITCHEN.cost / day))] as [string, string]])), ...(m.kitchen ? [] : [pay('kitchen', KITCHEN.cost, FROM_STORE.kitchen, m.places.some((p) => KITCHEN.kind.includes(p.kind)), 'Треба дуќан или кафуле што ти го водиш.')])); return out;
  }
  private owners(m: GoodsTold): Node[] {
    const out: Node[] = [make('p', '', 'Меѓу газди стоката е 8 % поевтина од градот, а продавачот добива повеќе отколку од откупот. И двајцата се на арно.')], lvl = this.level; out.push(make('h3', '', 'Се продава'));
    if (!m.offers.length) out.push(small('Сега никој не продава.')); for (const o of m.offers) {
      const x = WARES[o.ware], s = m.shelves[o.ware], n = Math.min(o.have, s.room), part = o.price / x.price, cost = costOf(o.ware, n, part), gain = n * s.pays - cost, b = button(n >= 0.05 ? `Купи ${much(n, o.ware)} за ${den(cost)} ден` : s.need > 0 ? 'Полиците ти се полни' : 'Не ти треба за твоето место', () => this.ask({ do: 'deal', v: [o.n, o.ware, n, cost] }), `btn small${gain > 0 ? ' go' : ''}`); b.disabled = n < 0.05 || cost > this.coins;
      out.push(make('section', 'card', make('div', 'line', make('b', '', `${x.icon} ${x.name}`), small(o.who)), sums(['Има', much(o.have, o.ware)], ['Цена', `${one(o.price)} ден/${x.unit}`, o.price < s.pays ? 'plus' : undefined], ['Местото сега плаќа', `${one(s.pays)} ден/${x.unit}`], ...(n >= 0.05 ? [['Ти остануваат', `${gain > 0 ? '+' : ''}${one(gain)} ден`, gain > 0 ? 'plus' : 'minus'] as [string, string, 'plus' | 'minus']] : [])), b));
    }
    out.push(make('h3', '', 'Мојата стока за продажба')); if (lvl < FROM_STORE.sell) out.push(small(`Од ниво ${FROM_STORE.sell}`, 'lock')); else { const l = m.shelves.map((s, w) => ({ s, w })).filter(({ s }) => s.n >= 0.05 || s.ask); if (!l.length) out.push(small('Прво наполни ги полиците.')); for (const { s, w } of l) { const b = button(s.ask ? '✓ Се нуди' : 'Понуди', () => this.ask({ do: 'ask', v: w }), 'btn small'); b.setAttribute('aria-pressed', String(!!s.ask)); out.push(make('div', 'line shelf', make('span', '', `${WARES[w].icon} ${WARES[w].name}: ${much(s.n, w)}`), b)); } if (l.length) out.push(small('Цената сама ја следи онаа на градот. Твоето место и понатаму зема од истите полици.')); } return out;
  }

  /** Runs a place that uses goods. */
  get supplies() { return !!this.now?.at; }
  /** On the flat map: the field with its strips, and the shed. `tile`: pixels to a metre. */
  under(c: CanvasRenderingContext2D, tile: number) {
    const { me } = this.f; if (Math.hypot(me.x - PADDY.x0 - OX, me.y - PADDY.y0 - OY) > 70) return; const { s, n } = this.field, UNDONE = ['#6d5238', '#6f8a48', '#5c8a34', '#d9ab3a'], DONE = ['#6f8a48', '#5f9f8a', '#6fae3f', '#b89a5c'], w = (PADDY.x1 - PADDY.x0) / STRIPS; c.save(); c.scale(tile, tile); c.translate(OX, OY);
    c.fillStyle = '#7a5a3a'; c.fillRect(PADDY.x0 - 0.3, PADDY.y0 - 0.3, PADDY.x1 - PADDY.x0 + 0.6, PADDY.y1 - PADDY.y0 + 0.6); for (let i = 0; i < STRIPS; i++) { c.fillStyle = i < n ? DONE[s] : UNDONE[s]; c.fillRect(PADDY.x0 + i * w + 0.1, PADDY.y0 + 0.2, w - 0.2, PADDY.y1 - PADDY.y0 - 0.4); c.fillStyle = 'rgba(30,50,20,.22)'; for (let y = PADDY.y0 + 0.7; y < PADDY.y1 - 0.4; y += 0.6) for (let x = 0.4; x < w - 0.2; x += 0.6) c.fillRect(PADDY.x0 + i * w + x, y, 0.18, 0.18); }
    c.fillStyle = 'rgba(18,14,34,.3)'; c.fillRect(SHED.x - SHED.w + 0.15, SHED.y - SHED.d + 0.15, SHED.w * 2, SHED.d * 2 + 0.2); c.fillStyle = '#9a4a32'; c.fillRect(SHED.x - SHED.w, SHED.y - SHED.d, SHED.w * 2, SHED.d * 2); c.fillStyle = '#c4694a'; c.fillRect(SHED.x - SHED.w, SHED.y - SHED.d, SHED.w * 2, SHED.d); c.fillStyle = '#fff3d6'; c.font = "700 0.6px 'Rubik Variable', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ОТКУП', SHED.x, SHED.y + 0.6); c.restore();
  }
}
