/** Trust, inspections, the envelope and influence on the screen. Every way shows first, in plain numbers, what it costs, how likely it goes wrong and how long the next sentence is. */
import './power.css';
import { nameOf } from '../shared/firms.js';
import { long, when } from '../shared/law.js';
import { levelOf } from '../shared/levels.js';
import { BIDS, BOOKS, booksCost, booksEver, CASE, chanceOf, envelopeCost, fineOf, fixes, foundCost, foundEver, INFLUENCE, JOBS, MEET, meanEnvelope, meanHonest, newsOf, OPENS_AT, POSTER_TOWN, RULES, sum, TOPICS, TRUST, type CaseTold, type PowerAsk, type PowerTold } from '../shared/power.js';
import type { ServerMsg } from '../shared/protocol.js';
import type { Page } from './firms.js';

/** What this needs from the window it is in. */
export interface PowerFrame extends Page { draw(): void; go(): void }
const den = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.'), pc = (n: number) => `${Math.round(n * 1000) / 10}`.replace('.', ',') + ' %', whole = (n: number) => `${Math.round(n * 100)} %`, days = (n: number) => (n === 1 ? '1 ден' : `${n} дена`);
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string, run: () => void, cls = 'btn') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const small = (text: string) => make('small', '', text), card = (cls: string, ...inside: (string | Node)[]) => make('section', `card ${cls}`, ...inside);
const rows = (...l: [string, string, ('plus' | 'minus')?][]) => make('dl', 'sums', ...l.flatMap(([a, b, c]) => [make('dt', '', a), make('dd', c ?? '', b)]));
const meter = (part: number) => { const i = make('i', 'meter'); i.style.setProperty('--full', `${Math.round(part * 100)}%`); return i; };

export class PowerPage {
  private now: PowerTold | null = null; private off = 0; /** which way is open */ private way: '' | 'talk' | 'plik' | 'books' = ''; private on = '';
  constructor(private f: PowerFrame) {}
  private ask(m: Omit<PowerAsk, 't'>) { this.f.send({ t: 'power', ...m }); }
  see() { if (this.now) this.ask({ do: 'see' }); }
  /** There is something to see at all. */
  get there() { return !!this.now; }
  /** Somebody waits for an answer. */
  get waits() { return !!this.now?.case; }
  take(m: ServerMsg): boolean {
    if (m.t !== 'power') return false; const was = this.now, news = m.last && was && JSON.stringify(m.last) !== JSON.stringify(was.last); this.now = m; this.off = m.now - Date.now(); if (was?.case?.id !== m.case?.id) this.way = '';
    if (news) this.f.sound(newsOf(m.last![0], m.last![1]).good ? 'coins' : 'bad'); return true;
  }
  private get clock() { return Date.now() + this.off; }
  private open(way: typeof this.way, on = '') { const same = this.way === way && this.on === on; this.way = same ? '' : way; this.on = on; this.f.draw(); if (this.way) document.querySelector('#firms .fold')?.scrollIntoView({ block: 'nearest' }); }

  /** On the page of a place: who is here now, or when somebody will be. */
  hint(id: string): Node[] {
    const m = this.now, p = m?.places.find((x) => x.id === id); if (!m || !p) return []; const c = m.case, mine = c?.id.endsWith(`-${id}`), go = (text: string, cls: string) => button(text, () => this.f.go(), cls);
    if (c && mine) return [card('bad', make('b', '', `${c.who} е на контрола`), small(`Избери што понатаму до ${when(c.until, this.clock)}.`), go('Види што можеш', 'btn go'))];
    return [card('', make('div', 'line', make('div', 'two', make('b', '', `Доверба: ${Math.round(m.trust)} од ${TRUST.most}`), small(p.next === undefined ? 'Сега нема контроли: местото е ново или затворено.' : `Следна контрола: за околу ${days(p.next)} во градот.`)), go('Контроли', 'btn small')))];
  }
  /** Three ways out of one inspection. */
  private case(m: PowerTold, c: CaseTold): Node[] {
    const s = (n: number) => `${den(sum(n, c.x))} ден`, ok = fixes(m.trust), fine = s(fineOf(m.trust)), coins = this.f.purse()?.coins ?? 0, id = c.id, ask = sum(CASE.ask, c.x), ways = make('div', 'ways'), out: Node[] = []; let fold: Node | null = null; // the open question, right below the three
    out.push(card('bad', make('b', '', `Контрола: ${nameOf(c.name)}`), make('blockquote', '', make('b', '', c.who), c.say), make('dl', 'facts', ...c.facts.flatMap(([a, b]) => [make('dt', '', a), make('dd', '', b)])), small(`Избери до ${when(c.until, this.clock)}. Ако не избереш, важи „Среди го“. Ако те нема, контролата чека да се вратиш.`)));
    ways.append(card('way', make('b', '', 'Среди го'), rows([`${pc(ok)}: успева`, s(CASE.fix)], [`${pc(1 - ok)}: не успева`, `казна ${fine}`, 'minus'], ['Во просек', s(meanHonest(m.trust))], ['Доверба, секако', `+${CASE.trust}`, 'plus'], ['Затвор', 'никогаш', 'plus']), button(`Среди го чесно`, () => this.ask({ do: 'fix', id }), 'btn go')));
    const talk = card('way', make('b', '', 'Отворена жалба'), rows(['Ако контролата греши', '0 ден', 'plus'], ['и доверба', `+${CASE.trust}`, 'plus'], ['Ако е во право', `казна ${fine}`, 'minus'], ['Затвор', 'никогаш', 'plus']), small(`Тука нема среќа, само факти. Греши приближно една од ${Math.round(1 / RULES.wrong)} контроли.`)); ways.append(talk);
    if (!c.talk) talk.append(make('small', 'lock', `Од ниво ${OPENS_AT.talk}`)); else { talk.append(button(this.way === 'talk' ? 'Сепак не' : 'Напиши жалба', () => this.open('talk'))); if (this.way === 'talk') fold = make('div', 'fold', small('Кој факт докажува дека контролата греши? Ако нема таков, не се жали.'), make('div', 'row', ...c.facts.map(([a, b], v) => button(`${a}: ${b}`, () => this.ask({ do: 'talk', id, v }))))); }
    const plik = card('way', make('b', '', 'Плик')); ways.append(plik);
    if (!c.plik) plik.append(make('small', 'lock', `Од ниво ${OPENS_AT.plik}`)); else {
      plik.append(rows([`${whole(CASE.takes)}: го зема`, s(CASE.ask)], [`${whole(CASE.refuses)}: го враќа`, `казна ${den(envelopeCost('refused', c.x))} ден`, 'minus'], [`${whole(1 - CASE.takes - CASE.refuses)}: пријавува`, `${den(envelopeCost('reported', c.x))} ден`, 'minus'], ['Се наоѓа потоа', `${whole(foundEver())} до ${whole(foundEver(true))}`, 'minus'], ['Ако се најде', `${den(foundCost([ask]))} ден`, 'minus'], ['и доверба', '0', 'minus'], ['и затвор', long(m.hours), 'minus'], ['Во просек', s(meanEnvelope())], ['со полиција', s(meanEnvelope(true))]), button(this.way === 'plik' ? 'Сепак не' : 'Понуди плик', () => this.open('plik')));
      if (this.way === 'plik') { const yes = button(`Да, ризикувам за ${den(ask)} ден`, () => this.ask({ do: 'plik', id, v: m.hours }), 'btn bad'); yes.disabled = coins < ask + RULES.keep; fold = make('div', 'fold', small(`Земен плик може да се најде уште ${CASE.trace} дена: ${pc(CASE.found)} на ден, а ${pc(CASE.found * CASE.police)} кога некој игра полиција. Со повеќе пликови шансите се собираат. Просекот е без времето во затвор. Следната казна затвор: ${long(m.hours)}${m.cool ? `, оти досието е чисто дури ${when(m.cool, this.clock)}` : ', а секоја нова е подолга'}.`), yes, ...(yes.disabled ? [small(`Треба ${den(ask)} ден, и ${RULES.keep} да ти останат.`)] : [])); }
    }
    out.push(ways, ...(fold ? [fold] : []), make('p', 'tip', m.trust < TRUST.most ? `Чесниот пат станува сè поевтин: со доверба ${TRUST.most}, истата контрола во просек чини ${s(meanHonest(TRUST.most))}. Пликот останува ${s(meanEnvelope())}.` : `Со твојата доверба чесниот пат е најевтин: во просек ${s(meanHonest(m.trust))}, а пликот ${s(meanEnvelope())}.`), small(`Ако немаш доволно пари, ${RULES.keep} ден ти остануваат, а другото е сметка што чека. Плаќаш само ти што го водиш местото, според твојот дел. Ортаците не плаќаат ништо.`)); return out;
  }
  private trust(m: PowerTold): Node {
    const t = Math.round(m.trust), next = m.places.filter((p) => p.next !== undefined), out = card('', make('div', 'line', make('b', '', 'Доверба'), make('b', '', `${t} од ${TRUST.most}`)), meter(m.trust / TRUST.most), rows(['Средувањето успева во', pc(fixes(m.trust))], ['Казна, ако не успее', `${den(fineOf(m.trust))} ден`]), small(`Чесна контрола: +${CASE.trust}. Исполнет договор со играч: +${TRUST.pact}, еднаш на ден. Затвор: −${-TRUST.prison}. Најден плик: 0. Сумите се за цел дуќан; за друго место зависат од цената и од твојот дел.`));
    if (next.length && !m.case) out.append(rows(...next.map((p): [string, string] => [nameOf(p.name), `контрола за околу ${days(p.next!)}`]))); if (!m.places.length) out.append(small('Контроли има само во дуќани и поголеми места што ги водиш ти.')); else out.append(small('Се бројат само деновите кога си во градот. Додека те нема, ништо не се случува.')); return out;
  }
  private traces(m: PowerTold): Node[] {
    if (!m.traces.length) return []; const cost = foundCost(m.traces.map((x) => x[1])), n = m.traces.length;
    return [card('bad', make('b', '', n === 1 ? 'Еден плик остави трага' : `Трага оставија ${n} пликови`), rows(['Се губи по', m.traces.map(([d]) => days(d)).join(', ')], ['Шанса да се најде, на ден', `${pc(CASE.found * n)} до ${pc(CASE.found * n * CASE.police)}`, 'minus'], ['Ако се најде', `${den(cost)} ден, доверба 0`, 'minus'], ['и затвор', long(m.hours), 'minus']), small('Поголемата шанса важи кога некој вчера или денес играл полиција.'))];
  }
  private books(m: PowerTold): Node[] {
    const l = m.places.filter((p) => p.next !== undefined || p.two); if (levelOf(this.f.purse()?.xp ?? 0) < OPENS_AT.books || (!l.length && !m.hidden)) return [];
    const out = card('', make('b', '', 'Двојни книги'), small(`Дел од твојата добивка се крие од данокот. Ти остануваат ${whole(BOOKS.saves)} од неа, секој ден кога си во градот.`), rows(['Се наоѓа, на ден', whole(BOOKS.found), 'minus'], [`Се наоѓа во ${BOOKS.days} дена`, whole(booksEver), 'minus'], ['Казна', `${BOOKS.back} пати скриеното`, 'minus'], ['и затвор', long(m.hours), 'minus'], ['Во просек, за скриен 1 ден', `плаќаш ${booksCost.toFixed(2).replace('.', ',')} ден`, 'minus'], ...(m.hidden ? [['Скриено досега', `${den(m.hidden)} ден`], ['Казна, ако се најде сега', `${den(m.hidden * BOOKS.back)} ден`, 'minus']] as [string, string, 'minus'?][] : [])));
    for (const p of l) { const open = this.way === 'books' && this.on === p.id; out.append(make('div', 'line', make('span', '', `${nameOf(p.name)}${p.hides ? `: ${den(p.hides)} ден на ден` : ''}`), p.two ? button('Врати на обични', () => this.ask({ do: 'books', id: p.id, v: 0 }), 'btn small') : button(open ? 'Сепак не' : 'Води двојни', () => this.open('books', p.id), 'btn small'))); if (open) out.append(make('div', 'fold', small(`Скриеното може да се најде уште ${BOOKS.days} дена, и откако ќе престанеш. Следната казна затвор: ${long(m.hours)}.`), button('Да, ризикувам', () => { this.way = ''; this.ask({ do: 'books', id: p.id, v: m.hours }); }, 'btn bad'))); }
    return [out];
  }
  private tender(m: PowerTold): Node[] {
    const t = m.tender; if (!t) return []; const out = card('', make('b', '', 'Мала работа за градот'));
    if (t.bid !== undefined) out.append(small(`Понудата за „${JOBS[t.n]}“ е затворена во плик. Обичен, со марка! ${den(t.bid)} ден, шанса ${whole(t.p!)}. Се отвора следниот ден кога си во градот.`)); else if (t.days) out.append(small(`Следна понуда за ${days(t.days)} во градот.`)); else {
      out.append(small(`${JOBS[t.n]}. Понуди цена: довербата ја крева шансата, а поевтина понуда минува полесно. Ако не те изберат, не губиш ништо.`)); for (const [v, b] of BIDS.entries()) { const p = chanceOf(m.trust, b.den), e = button('', () => this.ask({ do: 'tender', v }), 'btn bid'); e.append(make('b', '', `${b.name}: ${den(b.den)} ден`), small(`шанса ${whole(p)}`)); e.disabled = !p; out.append(e); } if (!m.trust) out.append(small('Прво ти треба малку доверба.'));
    } return [out];
  }
  private influence(m: PowerTold): Node[] {
    if (m.influence === undefined) return []; const n = m.influence, out = card('', make('div', 'line', make('b', '', 'Влијание'), make('b', '', `${Math.floor(n)} од ${INFLUENCE.most}`)), meter(n / INFLUENCE.most), small(`Расте од подароци за градот (1 на секои ${INFLUENCE.gift} ден), од твојот углед и од собири. Секој ден во градот избледува 2 %. Никогаш не може да се употреби против некого.`));
    for (const p of m.places.filter((x) => x.next !== undefined)) { const b = button(p.poster ? 'Виси' : `Плакат за ${INFLUENCE.poster}`, () => this.ask({ do: 'poster', id: p.id }), 'btn small'); b.disabled = !!p.poster || n < INFLUENCE.poster; out.append(make('div', 'line', make('span', '', nameOf(p.name), small(p.poster ? ` уште ${days(p.poster)}` : '')), b)); }
    if (m.places.length) out.append(small(`Градски плакат: ${days(POSTER_TOWN.days)} местото привлекува ${whole(POSTER_TOWN.like - 1)} повеќе од вообичаено.`)); const all = [out];
    if (m.meet !== undefined) { const c = card('', make('b', '', 'Јавен собир'), small(`Застани на средината на плоштадот и постави прашање. По ${MEET.minutes} минути се брои кој каде стои. Со барем ${MEET.least} други луѓе од ниво ${MEET.level} добиваш од ${MEET.base + MEET.least * MEET.each} до ${MEET.most} влијание.`)); if (m.meet) c.append(small(`Пак можеш за ${days(m.meet)}.`)); else c.append(make('div', 'topics', ...TOPICS.map(([a, b], v) => button(`${a[0].toUpperCase()}${a.slice(1)} или ${b}?`, () => this.ask({ do: 'meet', v }), 'btn small')))); all.push(c); }
    return all;
  }
  private last(m: PowerTold): Node[] { if (!m.last) return []; const [code, n, ago, day] = m.last, w = newsOf(code, n, day); if (ago > 6 || !w.title) return []; return [card(w.good ? 'news' : 'news bad', small(ago ? `Пред ${days(ago)}` : 'Денес'), make('b', '', w.title), make('span', '', w.text), small('Ова го гледаш само ти.'))]; }
  page(): Node[] {
    const m = this.now; if (!m) return [make('p', '', `Доверба и контроли има од ниво ${OPENS_AT.trust}.`)]; const c = m.case;
    return [...(c ? this.case(m, c) : this.last(m)), make('div', 'cols', make('div', 'col', this.trust(m), ...this.traces(m), ...this.tender(m)), make('div', 'col', ...this.books(m), ...this.influence(m), ...(c ? this.last(m) : [])))];
  }
}
