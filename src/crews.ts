/** Crews on the screen: a line under each work, the page of a crew, the strip when a spot is free, and the residents at work, with the one who brings food. The server decides; from here only goes what was pressed. */
import './crews.css';
import { skopje } from '../shared/clock.js';
import { CAREERS, type CareerId } from '../shared/careers.js';
import { FOLK, folkAt, folkName, isPlace, placeOf, POOL, runAt, STRONG, TIPS, type BookLine, type CrewAsk, type CrewPage, type CrewRow, type CrewTold, type LineKind, type Mate, type PlaceId, type Run, type Spot } from '../shared/crews.js';
import { GIFT } from '../shared/bag.js';
import { FOODS } from '../shared/food.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import type { Ask } from './ask.js';
import { stands } from './events.js';
import type { Actor } from './render.js';
import type { Heading } from './sprites.js';
import { APRONS } from './trade.js';
import { shortly } from './when.js';

export interface Shop {
  hud: HTMLElement; me: { x: number; y: number }; ask: Ask; send(m: ClientMsg): void; still(): void; /** on the map, and a way there */ go(p: PlaceId): void; /** open the page of careers at the crew */ open(): void; redraw(): void; /** is that page open? */ shown(): boolean; sound(what: 'coins' | 'up' | 'bad'): void; /** rank there */ rank(c: CareerId): number;
}
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string, run: () => void, cls = 'btn small') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const clock = (h: number) => `${String(h % 24).padStart(2, '0')}:00`, span = (h: number) => `${clock(h)} до ${clock(h + STRONG.hours)}`;
const people = (n: number) => (n === 1 ? '1 човек' : `${n} луѓе`);
const BOOK: Record<LineKind, (a: string, b: string, n: number) => string> = {
  chief: (a) => `Нов шеф на смена: ${a}`, town: () => 'Оваа недела шеф е некој од маалото', hours: (a, _, n) => `${a} избра силна смена: ${span(n)}`, pool: (a, b, n) => `${a} даде бонус: ${b}, ${n} ден`, left: (_, __, n) => `Остатокот од бонусот е поделен: ${n} ден`, praise: (a, b) => `${a} пофали: ${b}`, remind: (a, b) => `${a} прати совет: ${b}`, first: (a, b) => `${a} пушти напред во редот: ${b}`,
  voted: (_, b) => `Екипата гласаше за друг шеф наместо ${b}`, resign: (a) => `${a} веќе не сака да е шеф`, drop: (a, b) => `${a} го ослободи шефот: ${b}`, undo: (a) => `${a} врати една одлука назад`, propose: (a, b) => `${a} предложи одмор: ${b}`, rest: (_, b) => `Слободен ден: ${b}`, talk: (_, b) => `Договор на кафе: ${b}`, no: (_, b) => `Без одмор, сè е во ред: ${b}`, named: (a, b) => `${a} избра шеф: ${b}`, allow: (a) => `${a} смени што смее шефот`,
};
/** The one line of the book, in words. */
export const bookText = ([, k, a, b = '', n = 0]: BookLine) => BOOK[k](a, b, n);

export class CrewBox {
  private rows = new Map<PlaceId, CrewRow>(); private page_: CrewPage | null = null; private at = ''; private asked = -Infinity; private open_ = ''; private hour = 18; private strip = make('div', 'panel'); private spot: { p: PlaceId; until: number } | null = null; private timer = 0;
  private folk: [number, number, number?][] = []; private run: Run | null = null; private off = 0;
  constructor(private f: Shop) { this.strip.id = 'crew-spot'; this.strip.hidden = true; this.strip.setAttribute('role', 'status'); f.hud.append(this.strip); }
  private ask(m: Omit<CrewAsk, 't'>) { this.f.send({ t: 'crew', ...m }); }
  reset() { this.strip.hidden = true; this.spot = null; clearInterval(this.timer); }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'crew') return false; const s = m as CrewTold;
    if ('folk' in s) { this.folk = s.folk; this.run = s.run; this.off = s.now - Date.now(); if (Math.abs(this.off) < 150) this.off = 0; } else if ('all' in s) { this.rows = new Map(s.all.map((r) => [r.p, r])); this.f.redraw(); } else if ('page' in s) { this.page_ = s.page; this.f.redraw(); } else if ('full' in s) this.full(s.full); else this.free(s.spot);
    return true;
  }
  /** No room: wait in line, or do something else that is open now. Never a dead end. */
  private full({ p, on, line, other }: Extract<CrewTold, { full: unknown }>['full']) {
    const { f } = this, name = placeOf(p).name; f.still(); f.ask.show(`${name}: полно е`, on.length ? `На смена: ${on.join(', ')}. Кога некој ќе заврши, местото оди на првиот во редот.` : 'Местото е ветено на друг.', null, [
      { text: 'Влези во ред', note: line ? `Пред тебе: ${line}. Дотогаш работи што сакаш` : 'Пред тебе нема никој. Дотогаш работи што сакаш', run: () => this.ask({ do: 'line', p }) },
      ...other.map((q) => ({ text: placeOf(q).name, note: 'Има место сега', run: () => f.go(q) })), { text: 'Ништо, фала', note: 'Ќе наминам подоцна', run: () => {} }], f.me);
  }
  private free(s: { p: PlaceId; ms: number } | null) {
    clearInterval(this.timer); if (!s) { this.spot = null; this.strip.hidden = true; return; } if (!this.spot) this.f.sound('up'); this.spot = { p: s.p, until: performance.now() + s.ms }; const left = make('b'), tick = () => { const sec = Math.max(0, Math.ceil((this.spot!.until - performance.now()) / 1000)), text = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; if (left.textContent !== text) left.textContent = text; if (!sec) this.free(null); };
    this.strip.replaceChildren(make('span', '', `Има место: ${placeOf(s.p).name}`), left, button('Доаѓам', () => { this.ask({ do: 'come' }); this.f.go(s.p); }, 'btn go'), button('Не сега', () => { this.ask({ do: 'out' }); this.free(null); }, 'btn')); this.strip.hidden = false; tick(); this.timer = window.setInterval(() => { if (this.spot) tick(); }, 500);
  }

  /* ---------- on the page of careers ---------- */
  /** Asks for news, every few seconds while somebody looks. */
  see() { this.asked = performance.now(); this.ask(this.at ? { do: 'see', p: this.at } : { do: 'see' }); }
  /** Under each work: is there room, and who is chief. */
  line(c: number, locked: boolean): Node[] {
    const p = CAREERS[c], r = isPlace(p) ? this.rows.get(p) : undefined; if (!r || locked) return []; const wait = r.mine ? `Во ред си, ${r.mine}. по ред` : r.on < r.most ? `${r.on} од ${r.most} на смена` : `Полно е${r.line ? `, чекаат ${r.line}` : ''}`;
    return [make('div', 'crew-line', make('small', !r.new && r.on >= r.most ? 'full' : '', r.new ? 'Има место' : `${wait} · шеф: ${r.chief}`), button('Екипа', () => this.look(r.p)))];
  }
  look(p: string) { this.at = p; this.page_ = null; this.open_ = ''; this.f.open(); this.see(); }
  /** While the page is open; sooner when the first answer got lost. */
  update(now: number) { if (now - this.asked > (!this.at || this.page_?.p === this.at ? 8000 : 1200) && this.f.shown()) this.see(); }
  close() { this.at = ''; }

  /* ---------- the page of a crew ---------- */
  page(back: () => void): Node[] {
    const g = this.page_, out: Node[] = [make('div', 'row', button('‹ Назад', () => { this.at = ''; this.see(); back(); }))]; if (!g || g.p !== this.at) return [...out, make('p', '', 'Се вчитува…')]; const own = !isPlace(g.p);
    out.push(make('h3', 'crew-name', g.name)); if (!own) out.push(this.duty(g)); out.push(this.chief(g)); if (g.lead) out.push(this.lead(g)); if (g.own) out.push(this.owner(g)); if (!g.lead) out.push(this.crew(g)); if (g.vote && !g.lead) out.push(this.vote(g)); out.push(this.book(g)); return out;
  }
  private duty(g: CrewPage) {
    const p = g.p as PlaceId, new_ = this.rows.get(p)?.new, rest = g.most - g.on.length, e = make('section', 'card', make('div', 'title', make('b', '', 'На смена'), make('span', '', `${g.on.length} од ${g.most}`)), make('p', '', g.on.length ? g.on.join(', ') : g.residents.length ? `${g.residents.length > 1 ? 'Работат' : 'Работи'} ${g.residents.join(' и ')} од маалото. Штом ќе дојдеш, местото е твое.` : 'Моментално нема никој.'));
    if (g.line.length) e.append(make('small', '', `Во ред: ${g.line.map((q) => q.name).join(', ')}`)); const row = make('div', 'row');
    if (g.mine) row.append(button('Излези од редот', () => this.ask({ do: 'out', p }))); else if (!g.duty) { if (new_ || (rest > 0 && !g.line.length)) row.append(button('Оди таму', () => this.f.go(p), 'btn small go')); else row.append(button('Влези во ред', () => { this.ask({ do: 'line', p }); setTimeout(() => this.see(), 400); }, 'btn small go')); }
    if (row.childElementCount) e.append(row); return e;
  }
  private chief(g: CrewPage) {
    const { chief } = g, e = make('section', `card${chief?.me ? ' on' : ''}`, make('div', 'title', make('b', '', chief ? (chief.me ? 'Ти си шеф на смена' : `Шеф: ${chief.name}`) : 'Нема шеф'), make('span', '', chief?.res ? 'од понеделник може да си ти' : chief && isPlace(g.p) ? `${chief.weeks}. недела` : '')));
    if (g.owner) e.append(make('small', '', `Над шефот е газдата: ${g.owner}`)); if (g.hours !== undefined) e.append(make('p', g.strong ? 'crew-strong' : '', `Силна смена: секој ден од ${span(g.hours)}, сите +5 %${g.strong ? '. Сега!' : ''}`));
    if (isPlace(g.p)) e.append(make('small', '', chief?.res ? 'Шеф се станува со најмногу добри минути во неделата, од звање 7. Ако нема таков, доволно е 4.' : 'Шефот дели бонус и пофалби и ја бира силната смена. Не може да отпушти, да казни или да земе пари.')); return e;
  }
  private fold(id: string, text: string, inside: () => Node[], cls = 'btn small') { if (this.open_ !== id) return button(text, () => { this.open_ = id; this.f.redraw(); }, cls); return make('div', 'crew-fold', ...inside(), button('Откажи', () => { this.open_ = ''; this.f.redraw(); })); }
  private does(m: Omit<CrewAsk, 't' | 'p'>) { return () => { this.open_ = ''; this.ask({ ...m, p: this.at }); }; }
  private hours() { const s = make('select'); s.setAttribute('aria-label', 'Силна смена'); for (let h = 6; h <= STRONG.last; h++) s.append(new Option(span(h), String(h))); s.value = String(this.hour); s.addEventListener('change', () => { this.hour = Number(s.value); }); return s; }
  /** The few buttons of a chief. */
  private lead(g: CrewPage) {
    const l = g.lead!, e = make('section', 'card on', make('div', 'title', make('b', '', 'Твојата недела'), make('span', '', `бонус: уште ${g.pool.left} од ${g.pool.den} ден`)), make('small', '', `Пофалби: уште ${l.praises ? l.praise : 0}. Што ќе остане од бонусот, ${isPlace(g.p) ? 'в понеделник се дели на другите што работеле.' : 'останува во касата.'}`)), row = make('div', 'row');
    if (l.hours) row.append(this.fold('hours', 'Избери силна смена', () => [make('small', '', 'Два часа секој ден, сите +5 %. Се бира еднаш неделно.'), this.hours(), button('Избери', () => this.does({ do: 'hours', v: this.hour })(), 'btn small go')])); row.append(this.fold('resign', 'Не сакам да бидам шеф', () => [make('small', '', 'Звањето и заработеното остануваат твои.'), button('Да, доста е', this.does({ do: 'resign' }), 'btn small bad')])); e.append(row);
    if (!g.crew.some((m) => !m.me)) e.append(make('p', '', 'Сега си само ти. Кога ќе дојдат други, овде ќе можеш да ги пофалиш.')); for (const m of g.crew) if (!m.me) e.append(this.mate(g, m));
    if (l.first && g.line.length > 1) e.append(make('small', '', 'Еднаш на ден пушти некого напред во редот:'), make('div', 'row', ...g.line.slice(1).map((q) => button(q.name, this.does({ do: 'first', v: q.n }))))); return e;
  }
  private about(m: Mate) { return `${m.duty ? 'на смена · ' : ''}${m.min} добри мин. оваа недела${m.den ? ` · бонус ${m.den} ден` : ''}`; }
  private mate(g: CrewPage, m: Mate) {
    const c = m.can, row = make('div', 'row'), id = `m${m.n}`; if (c?.praise) row.append(button('Пофали', this.does({ do: 'praise', n: m.n }))); if (c?.den) { const most = c.den, sums = [...new Set([POOL.step, 300, 600].filter((v) => v < most).concat(most))].slice(-3); row.append(this.fold(`${id}den`, 'Дај бонус', () => sums.map((v) => button(`${v} ден`, this.does({ do: 'pool', n: m.n, v }), 'btn small go')))); }
    if (c?.remind) row.append(this.fold(`${id}tip`, 'Прати совет', () => [make('small', '', 'Без казна, само добар збор.'), ...TIPS.map((t, v) => button(t, this.does({ do: 'remind', n: m.n, v })))])); if (c?.propose) row.append(this.fold(`${id}ask`, 'Предложи одмор', () => [make('small', '', g.owner ? 'Газдата одговара.' : 'Градот одговара веднаш: само ако многу работи тргнале наопаку.'), button('Предложи', this.does({ do: 'propose', n: m.n }), 'btn small go')]));
    return make('div', 'crew-mate', make('b', '', m.name), make('small', '', this.about(m)), ...(row.childElementCount ? [row] : []));
  }
  private crew(g: CrewPage) { return make('section', 'card', make('div', 'title', make('b', '', 'Екипа'), make('span', '', isPlace(g.p) ? 'оваа недела' : '')), ...(g.crew.length ? g.crew.map((m) => make('div', 'crew-mate', make('b', '', m.me ? `${m.name} (ти)` : m.name), make('small', '', this.about(m)))) : [make('p', '', 'Оваа недела уште никој не работел тука. Почни ти!')])); }
  private vote(g: CrewPage) {
    const v = g.vote!, e = make('section', 'card', make('div', 'title', make('b', '', 'Друг шеф?'), make('span', '', `${v.votes} од ${v.need} потребни гласа`)), make('small', '', `Гласаат ${people(v.crew)} што работеа тука последнава недела. Никој не гледа чиј глас е.`));
    if (v.done) e.append(make('p', '', 'Твојот глас е даден.')); else if (v.may) e.append(make('div', 'row', this.fold('vote', 'Сакам друг шеф', () => [button('Да, гласам', this.does({ do: 'vote' }), 'btn small go')]))); return e;
  }
  private owner(g: CrewPage) {
    const o = g.own!, e = make('section', 'card on', make('div', 'title', make('b', '', 'Ти си газда'), make('span', '', 'што смее шефот'))), flip = (n: number, on: boolean, text: string) => { const b = button(`${text}: ${on ? 'да' : 'не'}`, this.does({ do: 'allow', n, v: on ? 0 : 1 })); b.setAttribute('aria-pressed', String(on)); return b; };
    e.append(make('div', 'row', flip(0, o.praise, 'Пофалби'), flip(1, o.hours, 'Силна смена')));
    if (o.top) e.append(make('small', '', `Бонус од касата, неделно: ${o.pool ? `${o.pool} ден` : 'ништо'}`), make('div', 'row', ...[...new Set([0, Math.floor(o.top / 100) * 50, o.top])].map((v) => { const b = button(v ? `${v} ден` : 'Без бонус', this.does({ do: 'allow', n: 2, v })); b.setAttribute('aria-pressed', String(v === o.pool)); return b; })));
    for (const a of o.asks) e.append(make('div', 'crew-mate', make('b', '', `Предлог за одмор: ${a.name}`), make('small', '', a.rest ? 'Доста слаби работи по ред. Еден слободен ден, звањето останува.' : 'За слободен ден нема доволно причина.'), make('div', 'row', ...(a.rest ? [button('Слободен ден', this.does({ do: 'answer', n: a.n, v: 0 }))] : []), button('Ќе поразговараме', this.does({ do: 'answer', n: a.n, v: 1 })), button('Не', this.does({ do: 'answer', n: a.n, v: 2 })))));
    if (o.names?.length) e.append(make('small', '', g.chief ? 'Избери друг шеф:' : 'Избери шеф од вработените:'), make('div', 'row', ...o.names.map((q) => button(q.name, this.does({ do: 'name', n: q.n }))))); else if (!isPlace(g.p) && !g.chief) e.append(make('small', '', 'Шеф избираш кога имаш барем двајца вработени.'));
    const row = make('div', 'row'); if (o.undo) row.append(button(o.undo.what === 'hours' ? 'Врати ја старата силна смена' : `Врати ја пофалбата: ${o.undo.whom ?? ''}`, this.does({ do: 'undo' }))); if (o.drop) row.append(this.fold('drop', 'Ослободи го шефот', () => [make('small', '', 'Работата и звањето остануваат, само веќе не е шеф.'), button('Да', this.does({ do: 'drop' }), 'btn small bad')])); if (row.childElementCount) e.append(row); return e;
  }
  private book(g: CrewPage) { return make('section', 'card', make('div', 'title', make('b', '', 'Книга на екипата'), make('span', '', 'сите ја гледаат')), ...(g.book.length ? [make('ul', 'crew-book', ...g.book.map((l) => make('li', '', make('small', '', shortly(skopje(l[0]))), make('span', '', bookText(l)))))] : [make('p', '', 'Уште е празна.')])); }

  /* ---------- the residents, on the map and in 3D ---------- */
  dress(actors: Actor[], now: number) {
    const { me } = this.f, t = Date.now() + this.off, near = (s: Spot, far = 75) => Math.abs(s.x - me.x) < far && Math.abs(s.y - me.y) < far, turn = Math.floor(t / 8000);
    for (const on of this.folk) {
      const f = FOLK[on[0]]; if (!f || (f.p === 'courier' && this.run)) continue; const s = folkAt(on, t); if (!s || !near(s)) continue; const idle = turn % 5 === on[0] % 5 && Math.hypot(s.x - me.x, s.y - me.y) < 9 ? f.says[turn % f.says.length] : undefined;
      actors.push(figure(on[0], s, now, s.says ?? idle, s.works ? f.does : undefined));
    }
    if (this.run) { const s = runAt(this.run, t); if (near(s, 110)) actors.push(courier(s, this.run, now)); }
  }
  /** For the map: where the one with the food is now. */
  walker(): Spot | null { return this.run && runAt(this.run, Date.now() + this.off); }
}
const APRON: Partial<Record<PlaceId, string>> = { kitchen: '#f1eee6', setek: APRONS.seller, barber: APRONS.barber, mechanic: APRONS.mechanic, town: '#e07b2a', courier: '#c23b3b' };
/** How a resident looks who stands or walks at this spot. */
function figure(n: number, s: Spot, now: number, bubble?: string, does?: 'work' | 'wipe' | 'reach' | 'idle'): Actor {
  const f = FOLK[n], heading = ((Math.round(s.a / (Math.PI / 4)) + 8) % 8) as Heading, a = stands({ id: `crew-${n}`, name: folkName(n), look: f.look, x: s.x, y: s.y, dir: 0 }, now, bubble), anim = s.moving ? 'walk' : does ?? 'idle';
  const reach = anim === 'reach' && (now + n * 900) % 3600 > 1100; return { ...a, npc: true, heading, angle: s.a, outfit: { look: f.look, apron: APRON[f.p] }, anim: reach ? 'idle' : anim, frame: anim === 'reach' && !reach ? [0, 1, 2, 2, 1, 0][Math.floor(((now + n * 900) % 3600) / 184)] ?? 0 : Math.floor(now / (s.moving ? 130 : 210)) % (s.moving ? 8 : 4), ...(s.moving && { speed: 1.35, phase: (s.far / 1.5) % 1 }) };
}
/** The one with the food, drawn on foot. Only this has to change for him to come some other way: where he is, which way he looks and whether he moves is all in `s`, see runAt(). */
export function courier(s: Spot, run: Run, now: number): Actor {
  const n = FOLK.findIndex((f) => f.p === 'courier'), a = figure(n, s, now, run.says ?? (!s.moving && run.food === undefined ? 'Момент!' : undefined)), fast = run.v > 3;
  return { ...a, ...(s.moving && { anim: fast ? 'run' : 'walk', speed: run.v, phase: (s.far / (fast ? 2.6 : 1.7)) % 1 }), ...(run.food !== undefined && { hand: GIFT, name: `${folkName(n)} · ${(FOODS[run.food] ?? 'храна').toLowerCase()}` }) };
}
