/** Standing, what I have, my diary and my skills: pages of the career window. */
import './standing.css';
import { tradeOf } from '../shared/careers.js';
import type { ClientMsg } from '../shared/protocol.js';
import { CODE, entryText, HAVE, NAMED, namedAt, PARTS, PERK, PERKS, type Row, type StandingAsk, type StandingTold, type Tip } from '../shared/standing.js';
import { dateOf, dayOf } from './when.js';

/** What this needs from the career window. */
export interface Page { touch: boolean; send(m: ClientMsg): void; /** something here changed */ redraw(): void; /** to another page of the window */ go(page: 'work' | Pages): void; /** everything there is to do; closes the window */ jobs(): void; level(): number }
export type Pages = 'name' | 'have' | 'diary';
export const PAGES: [Pages, string][] = [['name', 'Углед'], ['have', 'Имот'], ['diary', 'Дневник']];

const den = (n: number) => `${n < 0 ? '−' : ''}${String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '.')}`;
const signed = (n: number) => (n > 0 ? `+${den(n)}` : den(n));
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string | Node, run: () => void, cls = 'btn small') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const bar = (part: number) => { const i = make('i', 'fill'); i.style.setProperty('--full', `${Math.round(Math.max(0, Math.min(1, part)) * 100)}%`); return i; };
/** A day of the town as a date of this browser, which only the calendar is taken from. */
const dateAt = (day: number) => { const d = new Date(day * 86_400_000); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
const when = (day: number, today: number) => (day === today ? 'денес' : day === today - 1 ? 'вчера' : dateAt(day).getFullYear() === dateAt(today).getFullYear() ? dayOf(dateAt(day)) : dateOf(dateAt(day)));

/** One sentence: what brings most now. */
export function tipText(t: Tip): string {
  const trade = t.c === undefined ? undefined : tradeOf(t.c);
  switch (t.what) {
    case 'people': return 'Послужи, одвези или однеси храна на ново лице. Секој различен човек се брои.';
    case 'friends': return 'Одвези со такси или нахрани вистински играч. Тоа вреди колку тројца други.';
    case 'give': return `Дај ${den(t.n!)} ден во касата на градот. Ќе ја најдеш под „Град“, и секој подарок се памети.`;
    case 'exam': return `Полагај за „${trade?.ranks[t.n! - 1] ?? ''}“. Смените ги имаш, фали само испитот.`;
    case 'rank': return `Работи уште малку во „${trade?.name ?? ''}“ до звањето „${trade?.ranks[t.n! - 1] ?? ''}“.`;
    case 'place': return `Купи своја тезга, од ${den(t.n!)} ден. Од неа растат и имотот и добриот глас.`;
    case 'name': return 'Наврати до своето место: реши што фали и не претерувај со цените. Добриот глас сам ќе порасне.';
    case 'money': return 'Работи и штеди: двојно поголем имот носи уште 23.';
    case 'top': return 'Немаш што повеќе да докажуваш. Седни, нарачај кафе и уживај.';
  }
}
/** Pixels of the line: days across, den upwards. For a canvas of this size. */
export function lineOf(dots: [number, number][], w: number, h: number, pad: { l: number; r: number; t: number; b: number }) {
  const days = dots.map(([d]) => d), all = dots.map(([, n]) => n), d0 = Math.min(...days), d1 = Math.max(...days); let lo = Math.min(...all), hi = Math.max(...all); if (hi - lo < 100) { hi += 50; lo -= 50; }
  return { lo, hi, at: dots.map(([d, n]): [number, number] => [pad.l + (d1 > d0 ? (d - d0) / (d1 - d0) : 0) * (w - pad.l - pad.r), pad.t + (1 - (n - lo) / (hi - lo)) * (h - pad.t - pad.b)]) };
}
/** Every morning, and now as the last one. */
export const dotsOf = (m: Pick<StandingTold, 'hist' | 'day' | 'worth'>): [number, number][] => [...m.hist, [m.day + 1, m.worth]];

/** Several steps of these on one day are told as one. */
const ONLY_HIGHEST = new Set<number>([CODE.level, CODE.rank, CODE.worth, CODE.named]);

export class Standing {
  private mine: StandingTold | null = null; private list: 'around' | 'fresh' = 'around'; /** asked once more before the points go back */ private sure = false;
  constructor(private f: Page) {}
  take(m: StandingTold) { this.mine = m; this.f.redraw(); }
  /** Fresh numbers, when the window opens or a page of these. */
  see() { this.sure = false; this.ask('see'); }
  private ask(what: StandingAsk['do'], v?: number) { this.f.send({ t: 'standing', do: what, ...(v !== undefined && { v }) }); }
  /** What I have gained since this morning. */
  private today(m: StandingTold) { const last = m.hist.at(-1); return last?.[0] === m.day ? m.worth - last[1] : 0; }

  /* ---------- on the first page: two numbers and the skills ---------- */
  get free() { return !!this.mine?.free; }
  tiles(): Node[] {
    const m = this.mine; if (!m) return []; const up = this.today(m), tile = (name: string, big: string, small: string, page: Pages) => { const b = button('', () => this.f.go(page), 'btn st-tile'); b.append(make('small', '', name), make('b', '', big), make('span', '', small)); return b; };
    return [make('div', 'st-tiles', tile('Углед', `${m.all}`, NAMED[namedAt(m.all)][1], 'name'), tile('Имот', `${den(m.worth)} ден`, up ? `денес ${signed(up)}` : 'види како расте', 'have'))];
  }
  skills(): Node[] {
    const m = this.mine; if (!m) return []; const spent = m.perk.reduce((a, b) => a + b, 0), next = (Math.floor(this.f.level() / PERK.every) + 1) * PERK.every, more = spent + m.free < PERK.all, out: Node[] = [make('h3', '', 'Вештини')];
    out.push(make('p', m.free ? 'tip' : '', m.free ? `${m.free === 1 ? 'Имаш еден слободен поен. Стави го' : `Имаш ${m.free} слободни поени. Стави ги`} каде што сакаш: за сѐ нема да има доволно.` : `${spent ? '' : 'Тука бираш што ти оди од рака. '}${more ? `Следниот поен доаѓа на ниво ${next}.` : 'Ги имаш сите поени.'}`));
    out.push(...PERKS.map((p, i) => { const n = m.perk[i], card = make('section', `card st-skill${n ? ' on' : ''}`); card.append(make('div', 'title', make('b', '', p.name), make('span', '', `${n} од ${PERK.steps}`)), this.dots(n), make('p', '', p.step), make('small', '', n ? `Сега: ${p.now(n)}` : p.who)); if (m.free && n < PERK.steps) card.append(button('Стави поен', () => this.ask('perk', i), 'btn go')); return card; }));
    out.push(make('small', '', 'Платата расте со алатките, местото и вештините заедно, до +60 %.'));
    if (spent) out.push(m.wait ? make('small', '', `Се предомисли? Поените можеш да ги прераспоредиш ${m.wait === 1 ? 'утре' : `за ${m.wait} дена`}.`) : this.sure
      ? make('div', 'row', button(`Да, врати ги за ${den(m.cost)} ден`, () => { this.sure = false; this.ask('reset'); }, 'btn st-sure'), button('Не, вака е добро', () => { this.sure = false; this.f.redraw(); }, 'btn'))
      : make('div', 'row', button(`Прераспореди ги поените: ${den(m.cost)} ден`, () => { this.sure = true; this.f.redraw(); }, 'btn')));
    if (spent && !m.wait) out.push(make('small', '', `Може еднаш на ${PERK.rest} дена. Сите поени ти се враќаат и бираш одново.`));
    return out;
  }
  private dots(n: number) { const d = make('div', 'st-dots', ...Array.from({ length: PERK.steps }, (_, i) => make('i', i < n ? 'on' : ''))); d.setAttribute('aria-hidden', 'true'); return d; }

  /* ---------- the pages ---------- */
  page(which: Pages): Node[] { const m = this.mine; return !m ? [make('p', '', 'Се вчитува…')] : which === 'name' ? this.name(m) : which === 'have' ? this.have(m) : this.diary(m); }
  private name(m: StandingTold): Node[] {
    const at = namedAt(m.all), next = NAMED[at + 1], from = NAMED[at][0], out: Node[] = [];
    out.push(make('section', 'st-head', make('div', 'st-big', make('b', '', `${m.all}`), make('small', '', 'од 1.000')), make('div', '', make('strong', '', NAMED[at][1]), bar(next ? (m.all - from) / (next[0] - from) : 1), make('small', '', next ? `Уште ${next[0] - m.all} до „${next[1]}“` : 'Повисоко од ова е само Плачковица'))));
    const t = m.tip, go = /^(people|rank|money)$/.test(t.what) ? button('Каде има работа?', () => this.f.jobs(), 'btn') : t.what === 'give' ? button('Каде е касата?', () => this.f.jobs(), 'btn') : t.what === 'exam' ? button('До испитот', () => this.f.go('work'), 'btn go') : null;
    out.push(make('section', 'tip st-tip', make('div', '', make('b', '', t.gain && t.what !== 'money' ? `Сега најмногу помага (+${String(t.gain).replace('.', ',')} углед)` : 'Сега најмногу помага'), make('span', '', tipText(t))), ...(go ? [go] : [])));
    const { real, others } = m.people, hints = [`${den(m.worth)} ден, сѐ заедно`, 'Твоите три најдобри звања', m.parts[2] ? 'Колку се фалат твоите места' : 'Расте кога имаш свое место', `${real + others === 1 ? 'Еден човек' : `${real + others} различни луѓе`} во последно време${real ? `, вистински: ${real}` : ''}`, `${den(m.given)} од ${den(m.enough)} ден за градот, за три месеци`];
    out.push(make('div', 'st-parts', ...PARTS.map((p, i) => make('div', '', make('b', '', p.name), bar(m.parts[i] / p.most), make('span', '', `${m.parts[i]} / ${p.most}`), make('small', '', hints[i])))));
    const fresh = m.fresh && this.list === 'fresh', rows = fresh ? m.fresh! : m.around, pick = (id: 'around' | 'fresh', name: string) => { const b = button(name, () => { this.list = id; this.f.redraw(); }); b.setAttribute('aria-pressed', String(this.list === id)); return b; };
    out.push(make('div', 'st-list-head', make('h3', '', fresh ? 'Најдобар почеток' : 'Луѓето околу тебе'), ...(m.fresh ? [make('div', 'row', pick('around', 'Сите'), pick('fresh', 'Нови во градот'))] : [])));
    const me = rows.findIndex((r) => r.me), above = rows[me - 1]; out.push(make('small', '', me < 0 ? '' : above ? `Уште ${above.all - rows[me].all + 1} и го стигнуваш местото на ${above.name}.` : rows.length > 1 ? 'На врвот си. Сега сите гледаат во твојот грб.' : 'Засега само ти си на листата. Доведи некого!'));
    out.push(make('ol', 'st-list', ...rows.map((r) => this.row(r)))); if (fresh) out.push(make('small', '', 'Луѓе што дојдоа во последните 30 дена.')); else if (m.of > rows.length) out.push(make('small', '', `Вкупно ${den(m.of)} луѓе. Кој го нема 30 дена, го нема ни на листата.`));
    return out;
  }
  private row(r: Row) { return make('li', r.me ? 'me' : '', make('i', '', `${r.n}.`), make('div', '', make('b', '', r.me ? `${r.name || 'Ти'} (ти)` : r.name), make('small', '', `${NAMED[namedAt(r.all)][1]}${r.den === undefined ? '' : ` · ${den(r.den)} ден`}`)), make('span', '', `${r.all}`)); }

  private have(m: StandingTold): Node[] {
    const up = this.today(m), out: Node[] = [], press = this.f.touch ? 'Допри' : 'Кликни', first = m.hist[0], all = first ? m.worth - first[1] : 0;
    out.push(make('section', 'st-head', make('div', 'st-big', make('b', '', den(m.worth)), make('small', '', 'ден, сѐ што имаш')), make('div', '', make('strong', up < 0 ? 'down' : '', up ? `Денес ${signed(up)} ден` : 'Денес уште ништо ново'), make('small', '', first && first[0] < m.day ? `Од ${dayOf(dateAt(first[0]))}: ${signed(all)} ден` : 'Од денес секој ден се додава по една точка.'))));
    out.push(this.graph(m));
    out.push(make('div', 'st-rows', ...m.have.flatMap((n, i) => (n || !i ? [make('div', '', make('span', '', HAVE[i]), make('b', n < 0 ? 'down' : '', `${den(n)} ден`))] : []))));
    out.push(make('small', '', 'Места, кола и алатки се бројат по она што вредат сега, а не колку чинеле.'));
    const b = button(m.shown ? 'Другите го гледаат мојот имот' : 'Мојот имот го гледам само јас', () => this.ask('show', m.shown ? 0 : 1), 'btn st-show'); b.setAttribute('aria-pressed', String(m.shown));
    out.push(b, make('small', '', m.shown ? `На листата „Углед“ до твоето име пишува колку имаш. ${press} за да го скриеш.` : `На листата „Углед“ стои само твоето име и углед. ${press} ако сакаш да се пофалиш.`)); return out;
  }
  private graph(m: StandingTold) {
    const cv = make('canvas', 'st-graph'), dots = dotsOf(m), first = dots[0], w = 600, h = 160, dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 1)), high = Math.max(...dots.map(([, n]) => n)), pad = { l: 20 + 8 * Math.max(den(high).length, den(Math.min(...dots.map(([, n]) => n))).length), r: 10, t: 12, b: 24 }; cv.width = w * dpr; cv.height = h * dpr; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Имотот од ${dayOf(dateAt(first[0]))} до денес: од ${den(first[1])} до ${den(m.worth)} ден`);
    const c = cv.getContext('2d'); if (!c) return cv; c.scale(dpr, dpr); const { at, lo, hi } = lineOf(dots, w, h, pad), end = at.at(-1)!, floor = h - pad.b;
    c.font = "500 13px 'Rubik Variable', system-ui, sans-serif"; c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; for (const y of [pad.t, (pad.t + floor) / 2, floor]) { c.beginPath(); c.moveTo(pad.l, Math.round(y) + 0.5); c.lineTo(w - pad.r, Math.round(y) + 0.5); c.stroke(); }
    c.beginPath(); at.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = '#8fdc85'; c.lineWidth = 3; c.lineJoin = c.lineCap = 'round'; c.stroke(); c.lineTo(end[0], floor); c.lineTo(at[0][0], floor); c.closePath(); c.fillStyle = 'rgba(143,220,133,.16)'; c.fill();
    c.beginPath(); c.arc(end[0], end[1], 5, 0, 7); c.fillStyle = '#ffe57a'; c.fill(); c.fillStyle = '#c9d2ff'; c.textBaseline = 'alphabetic'; c.textAlign = 'right'; c.fillText(den(high), pad.l - 8, (hi - lo > 100 ? pad.t : (pad.t + floor) / 2) + 5); if (hi - lo > 100) c.fillText(den(lo), pad.l - 8, floor + 5); c.textAlign = 'left';
    c.fillText(first[0] === m.day ? 'почеток на денот' : dayOf(dateAt(first[0])), pad.l, h - 5); c.textAlign = 'right'; c.fillText('сега', w - pad.r, h - 5); return cv;
  }

  private diary(m: StandingTold): Node[] {
    const had = m.diary.filter(([d]) => !d), told = m.diary.map((e, i): [typeof e, number] => [e, i]).filter(([[d, c, n]]) => d && !(ONLY_HIGHEST.has(c) && m.diary.some(([e, k, o]) => e === d && k === c && o > n))).sort((a, b) => b[0][0] - a[0][0] || b[1] - a[1]).map(([e]) => e), out: Node[] = [];
    out.push(make('p', '', 'Добрите денови се запишуваат сами. Лошите ги нема, што било било.'));
    if (told.length) out.push(make('ul', 'st-diary', ...told.map(([d, c, n]) => make('li', c === CODE.best ? 'best' : '', make('small', '', when(d, m.day)), make('b', '', entryText(c, n))))));
    // Of what was there before the diary only the highest of each kind
    const top = new Map<number, number>(); for (const [, c, n] of had) if (c === CODE.people || !top.has(c) || n > top.get(c)!) top.set(c, n);
    if (top.size) out.push(make('h3', '', 'Веќе постигнато'), make('div', 'st-had', ...[...top].map(([c, n]) => make('span', '', entryText(c, n)))));
    return out;
  }
}
