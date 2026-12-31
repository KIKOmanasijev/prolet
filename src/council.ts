/** „Општина“ in the phone: who is mayor and what that means, when the next vote is and who stands, what the town builds, and the town chest. Every rule stands next to what it is about, in plain numbers. */
import './council.css';
import { dayOf, momentOf, skopje } from '../shared/clock.js';
import { ACTIVE, AWAY, choices, EVENTS, FROM, GIVES, IDEA, PARK, PART, PROJECTS, RESIDENTS, rhythm, RUNS, SIGNS, TAX, THANKS, VOTES, type CandTold, type CouncilAsk, type CouncilTold } from '../shared/council.js';
import type { Purse } from '../shared/jobs.js';
import { levelOf } from '../shared/levels.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/size.js';
import { GIFTS, INCOME, type Income, type Town } from '../shared/streets.js';
import { dayOf as dateOf, weekday } from './when.js';

/** What this needs from the page. */
export interface Hall { purse(): Purse | null; town(): Town | null; send(m: ClientMsg): void; /** stop walking, and close what is open */ still(): void; /** on the map, and a way there */ guide(name: string, x: number, y: number): void; /** something new stands */ stands(m: CouncilTold): void; coins(): void }
type Show = 'town' | 'vote' | 'build';
const TABS: [Show, string][] = [['town', 'Градот'], ['vote', 'Избори'], ['build', 'Проекти']];

const den = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string, run: () => void, cls = 'btn') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const small = (text: string) => make('small', '', text), card = (cls: string, ...inside: (string | Node)[]) => make('section', `card ${cls}`, ...inside), line = (...inside: (string | Node)[]) => make('div', 'line', ...inside);
const meter = (part: number) => { const i = make('i', 'meter'); i.style.setProperty('--full', `${Math.round(Math.max(0, Math.min(1, part)) * 100)}%`); return i; };
const rows = (...l: [string, string][]) => make('dl', '', ...l.flatMap(([a, b]) => [make('dt', '', a), make('dd', '', b)]));
/** Days and hours by the clock of the town, whatever this machine says. */
const there = (ms: number) => { const d = new Date(skopje(ms)); return { date: new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), hour: d.toISOString().slice(11, 16) }; };
const when = (ms: number) => { const { date, hour } = there(ms); return `${weekday(date).toLowerCase()} во ${hour}`; }, onDay = (day: number) => dateOf(there(momentOf(day, 12)).date);
const names = (l: string[], many: number) => `${l.join(', ')}${many > l.length ? `${l.length ? ' и уште ' : ''}${many - l.length}` : ''}`;

export class Council {
  now: CouncilTold | null = null; private off = 0; private shown: Show = 'town'; private sure = ''; private timer = 0;
  /** what I am trying out: tax, parking, project; as mayor the same */ private pick = { tax: TAX.now, park: PARK.now, want: -1 }; private rule: { tax: number; park: number } | null = null;
  private box = make('dialog', 'panel'); private tabs = make('nav'); private body = make('div', 'body');
  constructor(private f: Hall) {
    const { box } = this; box.id = 'council'; this.body.tabIndex = -1; box.setAttribute('aria-label', 'Општина'); box.append(make('header', '', make('h2', '', 'Општина'), this.tabs), this.body, button('Затвори', () => box.close())); document.body.append(box);
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); box.addEventListener('close', () => clearInterval(this.timer));
  }
  private get clock() { return Date.now() + this.off; }
  private get level() { return levelOf(this.f.purse()?.xp ?? 0); }
  private ask(m: Omit<CouncilAsk, 't'>) { this.f.send({ t: 'council', ...m }); }
  /** There is a vote, and mine is missing: a dot on the phone. */
  get calls() { const m = this.now; return !!m && m.may === 'ok' && !m.voted && rhythm(this.clock).phase === 'vote'; }
  open(show?: Show) { this.f.still(); this.ask({ do: 'see' }); this.go(show ?? (this.calls ? 'vote' : 'town')); }
  private go(show: Show) { this.shown = show; this.sure = ''; this.rule = null; this.draw(); if (!this.box.open) { this.box.showModal(); this.body.focus(); } this.body.scrollTop = 0; clearInterval(this.timer); this.timer = window.setInterval(() => this.draw(), 30_000); }
  /** True when it was for this. */
  take(m: ServerMsg): boolean { if (m.t !== 'council') return false; this.now = m; this.off = m.now - Date.now(); this.f.stands(m); this.fresh(); return true; }
  /** Also when only the chest changed. */
  fresh() { if (this.box.open) this.draw(); }
  /** A press that cannot be taken back asks once more. */
  private twice(id: string, text: string, yes: string, run: () => void, cls = 'btn go') { return this.sure === id ? button(yes, () => { this.sure = ''; run(); this.draw(); }, cls) : button(text, () => { this.sure = id; this.draw(); }, cls); }
  private choose<T extends number>(list: readonly (readonly [T, string])[], at: T, set: (v: T) => void) { return make('div', 'row', ...list.map(([v, name]) => { const b = button(name, () => { set(v); this.sure = ''; this.draw(); }, 'btn small'); b.setAttribute('aria-pressed', String(v === at)); return b; })); }

  /* ---------- pages ---------- */
  private draw() {
    const m = this.now, top = this.body.scrollTop; this.tabs.replaceChildren(...TABS.map(([id, name]) => { const b = button(name, () => this.go(id)); b.setAttribute('aria-pressed', String(id === this.shown)); if (id === 'vote' && this.calls) { b.append(make('i', 'count', '1')); b.setAttribute('aria-label', 'Избори, твојот глас се чека'); } return b; }));
    this.body.replaceChildren(...(m ? { town: () => this.town(m), vote: () => this.vote(m), build: () => this.build(m) }[this.shown]() : [make('p', '', 'Се вчитува…')])); this.body.scrollTop = top;
  }
  private next() {
    const r = rhythm(this.clock), l = { calm: [`Следно гласање: ${when(r.vote)}`, `Кандидати се пријавуваат од ${when(r.stand)}`], stand: [`Гласање: ${when(r.vote)}`, 'Сега се пријавуваат кандидати и се собираат потписи'], vote: [`Се гласа до ${when(r.count)}`, this.now?.voted ? 'Твојот глас е во кутијата' : 'Секој има по еден глас, и тој е таен'] }[r.phase];
    return card(`next ${r.phase}`, make('b', '', l[0]), small(l[1]));
  }
  /** What the mayor may and may not do: the same words for everybody. */
  private limits() {
    return card('', make('b', '', 'Што смее градоначалникот'), make('ul', 'yes', ...[`Данок на добивка: од ${TAX.least} до ${TAX.most} %`, `Паркинг: од ${PARK.least} до ${PARK.most} ден за десет минути`, 'Еден градски проект неделно, од списокот', 'Еден настан неделно, од списокот'].map((t) => make('li', '', t))),
      make('b', '', 'Што не смее'), make('ul', 'no', ...['Да земе пари: ниту денар од касата', 'Да пипне нечиј бизнис', 'Да казни или да избере некој човек'].map((t) => make('li', '', t))), small(`Најмногу ${RUNS} мандати по ред, секој од шест недели. По ${AWAY} дена отсуство доаѓа вториот од изборите.`));
  }
  private town(m: CouncilTold) {
    const { mayor } = m, res = mayor.res === undefined ? null : RESIDENTS[mayor.res], day = dayOf(this.clock), free = m.event?.[0] === 0 && m.event[1] === day, left = make('div', 'col'), right = make('div', 'col');
    const kept = mayor.vow && (mayor.vow.tax !== m.tax || mayor.vow.park !== m.park) ? `Пред изборите вети: данок ${mayor.vow.tax} %, паркинг ${mayor.vow.park} ден.` : mayor.vow ? 'Данокот и паркингот се како што вети.' : 'Привремено, до првите избори.';
    left.append(card('mayor', small('Градоначалник'), make('strong', '', mayor.me ? `${mayor.name} (ти)` : mayor.name), ...(res ? [small(`Од жителите. ${res.about}`)] : []), small(`${kept}${mayor.runs > 1 ? ' Втор мандат по ред.' : ''}`), make('div', 'tiles', make('div', '', small('Данок на добивка'), make('strong', '', `${m.tax} %`)), make('div', '', small('Паркинг, 10 минути'), make('strong', '', free ? 'Бесплатно' : `${m.park} ден`))),
      ...(m.event ? [make('p', 'tip', `${m.event[1] === day ? 'Денес' : 'Утре'}: ${EVENTS[m.event[0]].name}. ${EVENTS[m.event[0]].about}.`)] : [])));
    const { can } = m; if (can) left.append(this.office(m, can));
    right.append(this.gather(m), ...this.chest()); left.append(this.limits()); return [line(this.next(), button(this.calls ? 'Гласај' : 'Избори', () => this.go('vote'), this.calls ? 'btn go' : 'btn small')), make('div', 'cols', left, right)];
  }
  /** Only the mayor sees this one. */
  private office(m: CouncilTold, can: NonNullable<CouncilTold['can']>) {
    const r = (this.rule ??= { tax: m.tax, park: m.park }), later = small('Одлучено за оваа недела. Пак од понеделник.'), out = card('office', make('b', '', 'Твоите одлуки оваа недела'));
    out.append(small('Данок на добивка')); if (!can.set) out.append(later); else { out.append(this.choose(choices(TAX).map((v) => [v, `${v} %`] as const), r.tax, (v) => { r.tax = v; }), small('Паркинг за десет минути'), this.choose(choices(PARK).map((v) => [v, String(v)] as const), r.park, (v) => { r.park = v; })); const go = this.twice('set', `Постави: ${r.tax} % и ${r.park} ден`, 'Да, важи за сите од сега', () => this.ask({ do: 'set', v: [r.tax, r.park] })); go.disabled = r.tax === m.tax && r.park === m.park; out.append(go); }
    out.append(small('Настан за утре, цел ден')); if (can.event) out.append(make('div', 'list', ...EVENTS.map((e, i) => { const b = this.twice(`event${i}`, e.name, `Да, утре: ${e.name}`, () => this.ask({ do: 'event', v: i }), 'btn small'); b.title = e.about; return b; }))); else out.append(small(m.event ? `Избрано: ${EVENTS[m.event[0]].name}.` : 'Веќе беше оваа недела. Пак од понеделник.'));
    out.append(can.project ? button('Избери градски проект', () => this.go('build'), 'btn small') : small('Проектот за оваа недела е избран.')); return out;
  }
  /** What is collected for, how much is there, who gave. */
  private gather(m: CouncilTold) {
    if (m.project === null) { const done = m.built.length === PROJECTS.length; return card('', make('b', '', 'Градски проект'), small(done ? 'Сѐ од списокот веќе стои во градот. Убаво изгледа!' : 'Следниот проект се избира наскоро.'), small(`Во касата за проекти: ${den(m.pot)} ден. Тука оди данокот на добивка од сите бизниси.`)); }
    const p = PROJECTS[m.project], coins = this.f.purse()?.coins ?? 0, left = Math.max(1, p.cost - m.pot), l = [...new Set(GIVES.map((g) => Math.min(g, left)))];
    return card('gather', small('Градот собира за'), line(make('b', '', p.name), button('Каде?', () => this.guide(m.project!), 'btn small')), small(`${p.about}. Ќе стои ${p.where}.`), meter(m.pot / p.cost), line(make('b', '', `${den(m.pot)} од ${den(p.cost)} ден`), small(m.gave ? `Ти: ${den(m.gave)} ден` : '')),
      make('div', 'row', ...l.map((g, i) => { const b = button(`Дај ${den(g)}`, () => { this.ask({ do: 'give', v: GIVES[i] }); this.f.coins(); }, 'btn go'); b.disabled = coins < g; return b; })), ...(m.many ? [small(`Дадоа: ${names(m.givers, m.many)}`)] : [small('Уште никој нема дадено. Првото име на таблата може да е твоето!')]),
      small(`Секој што дал е дел од проектот засекогаш, а на таблата пишуваат најголемите дарители. Со ${PART} ден или повеќе добиваш и +${THANKS} доверба кога ќе биде готово, а ако некогаш се кандидираш, жителите го помнат тоа. Данокот на добивка исто така оди тука.`));
  }
  /** The chest from before: free drinks when it is full. */
  private chest() {
    const t = this.f.town(); if (!t) return []; const from = (Object.entries(t.from) as [Income, number][]).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${INCOME[k]} ${den(n)}`).join(', '), coins = this.f.purse()?.coins ?? 0;
    return [card('', line(make('b', '', 'Каса за пијалаци'), make('b', '', `${den(t.coins)} од ${den(t.goal)}`)), meter(t.coins / t.goal), small(t.treat ? 'Градот сега ги плаќа пијалаците!' : 'Кога ќе се наполни, градот десет минути ги плаќа пијалаците на сите.'), make('div', 'row', ...GIFTS.slice(1).map((g) => { const b = button(`Дај ${g}`, () => { this.f.send({ t: 'give', to: 'town', den: g }); this.f.coins(); }, 'btn small'); b.disabled = coins < g; return b; })), ...(from ? [small(`Досега од: ${from}.`)] : []))];
  }

  private vote(m: CouncilTold) {
    const r = rhythm(this.clock), out: Node[] = [this.next()], steps = make('ol', 'steps'); ([['calm', r.stand, 'Кандидати и потписи'], ['stand', r.vote, 'Гласање'], ['vote', r.count, 'Броење, и нов градоначалник']] as const).forEach(([, ms, name], i) => { const at = { calm: -1, stand: 0, vote: 1 }[r.phase]; steps.append(make('li', i === at ? 'on' : i < at ? 'done' : '', make('b', '', name), small(when(ms)))); }); out.push(steps);
    if (r.phase !== 'calm') out.push(this.right(m)); if (m.cands.length) { out.push(make('h3', '', r.phase === 'vote' ? 'Кандидати' : 'Собираат потписи'), make('div', 'cands', ...m.cands.map((c) => this.cand(m, c, r.phase === 'vote')))); }
    if (r.phase === 'stand') { if (m.cands.filter((c) => c.res === undefined).length < 2) out.push(make('p', 'tip', 'Ако нема барем двајца играчи, во трката влегуваат жители на градот.')); out.push(...this.stand(m)); }
    if (r.phase === 'calm') out.push(card('', make('b', '', 'Како се станува градоначалник'), small(`На ниво ${FROM.collect} собираш потписи, на ниво ${FROM.stand} си кандидат. Програмата се избира од списоци: данок, паркинг и прв проект. Таа почнува да важи веднаш штом победиш. Ако никој не се пријави, се избира меѓу двајца жители.`)));
    if (m.last) out.push(this.last(m)); out.push(card('', make('b', '', 'Кој одлучува'), rows(['Играчите', 'по еден глас'], ['Жителите, според довербата', `${VOTES.trust} гласа`], ['Жителите, според помогнати проекти', `${VOTES.parts} гласа`], ['Жителите, среќа', `${VOTES.luck} гласа`]), small(`Првите ${VOTES.trust} и вторите ${VOTES.parts} се делат меѓу кандидатите, според тоа колку има секој. Проект се брои ако за него се дадени барем ${PART} ден. Гласот е таен: се чува само збирот.`)), this.limits()); return out;
  }
  /** May I vote, and if not, what is missing. */
  private right(m: CouncilTold) {
    const text = { ok: m.voted ? 'Гласаше. Фала! Резултатот е во недела во 20:00.' : 'Имаш право на глас и на потпис.', account: 'За глас и потпис треба сметка со е-пошта. Се прави во телефонот, горе кај твоето име.', level: `За глас и потпис треба ниво ${FROM.vote}. Сега си на ниво ${this.level}.`, days: `За глас и потпис треба да си во градот барем ${ACTIVE.days} од последните ${ACTIVE.of} дена. Досега: ${m.days}.` }[m.may]; return make('p', m.may === 'ok' ? 'tip good' : 'tip', text);
  }
  private cand(m: CouncilTold, c: CandTold, voting: boolean) {
    const p = PROJECTS[c.want], out = card(`cand${c.me ? ' on' : ''}`, make('b', 'name', c.me ? `${c.name} (ти)` : c.name), small(c.res === undefined ? 'Играч' : `Од жителите. ${RESIDENTS[c.res].about}`), rows(['Данок на добивка', `${c.tax} %`], ['Паркинг', `${c.park} ден`], ['Прв проект', p.short]));
    if (voting) {
      out.append(small(`Од жителите сега: ${c.trust} за доверба, ${c.parts} за проекти, и до ${VOTES.luck} од среќа`), meter((c.trust + c.parts) / (VOTES.trust + VOTES.parts))); if (m.may === 'ok' && !m.voted) out.append(this.twice(`vote${c.id}`, 'Гласај', `Да, мојот глас е за ${c.name}`, () => this.ask({ do: 'vote', v: c.id })));
    } else {
      out.append(line(small('Потписи'), make('b', '', `${c.signs} од ${c.need}`)), meter(c.need ? c.signs / c.need : 1)); if (c.me) out.append(small(this.level < FROM.stand ? `До гласањето ти треба и ниво ${FROM.stand}.` : c.signs >= c.need ? 'Имаш доволно. На гласањето си кандидат!' : 'Замоли некого да потпише, тука во „Општина“.'), this.twice('back', 'Откажи се', 'Да, избриши ги и потписите', () => this.ask({ do: 'back' }), 'btn small')); else if (m.may === 'ok') { const b = button(c.signed ? '✓ Потпишано' : 'Потпиши', () => this.ask({ do: 'sign', v: c.id }), 'btn go'); b.disabled = !!c.signed; out.append(b); }
    } return out;
  }
  private stand(m: CouncilTold): Node[] {
    if (m.cands.some((c) => c.me)) return []; if (this.level < FROM.collect) return [card('', make('b', '', 'Сакаш и ти на листата?'), small(`Потписи се собираат од ниво ${FROM.collect}. Сега си на ниво ${this.level}, но можеш да потпишеш за некој друг и да гласаш.`))];
    if (m.twice) return [card('', make('b', '', 'Време за одмор'), small(`${RUNS} мандати по ред се доста. Пак можеш следниот пат.`))]; if (m.may !== 'ok') return [];
    const { pick } = this, free = PROJECTS.map((p, i) => [i, p.short] as const).filter(([i]) => !m.built.some((b) => b.p === i)); if (!free.some(([i]) => i === pick.want)) pick.want = free[0]?.[0] ?? -1; if (pick.want < 0) return [];
    return [card('office', make('b', '', 'Твојата програма'), small('Данок на добивка. Помал данок: повеќе за бизнисите. Поголем: побрзо се градат проекти.'), this.choose(choices(TAX).map((v) => [v, `${v} %`] as const), pick.tax, (v) => { pick.tax = v; }), small('Паркинг за десет минути. Парите одат во касата за пијалаци.'), this.choose(choices(PARK).map((v) => [v, String(v)] as const), pick.park, (v) => { pick.park = v; }), small('Прв градски проект'), this.choose(free, pick.want, (v) => { pick.want = v; }),
      small(`Ти треба ниво ${FROM.stand} и потписи: половина од активните играчи, најмногу ${SIGNS}. Сите ќе гледаат колку гласови ти носат довербата и проектите.`), this.twice('stand', 'Собирај потписи', `Да: ${pick.tax} %, ${pick.park} ден, ${PROJECTS[pick.want].short}`, () => this.ask({ do: 'stand', v: [pick.tax, pick.park, pick.want] })))];
  }
  private last(m: CouncilTold) {
    const { rows: l, voters, day } = m.last!, most = Math.max(1, ...l.map((x) => x[1])); return card('', make('b', '', `Последни избори, ${onDay(day)}`), ...l.map(([name, all, trust, parts], i) => make('div', 'result', line(make('b', '', `${i + 1}. ${name}`), make('b', '', String(all))), meter(all / most), small(`${trust} за доверба, ${parts} за проекти, ${all - trust - parts} од играчи и среќа`))), small(`Гласаа играчи: ${voters}. Среќата и гласовите од играчите се собрани заедно, за никој да не може да погоди кој за кого гласал.`));
  }

  private build(m: CouncilTold) {
    const choose = !!m.can?.project, left = make('div', 'list'), order = PROJECTS.map((_, i) => i).sort((a, b) => Number(b === m.project) - Number(a === m.project) || Number(m.built.some((x) => x.p === a)) - Number(m.built.some((x) => x.p === b)) || m.asks[b] - m.asks[a] || PROJECTS[a].cost - PROJECTS[b].cost), out: Node[] = [];
    if (choose) out.push(make('p', 'tip good', 'Избери еден проект за оваа недела. Собраното останува во касата за проекти, што и да избереш.')); else if (m.project === null) out.push(this.gather(m));
    for (const i of order) {
      const p = PROJECTS[i], b = m.built.find((x) => x.p === i); if (i === m.project) { out.push(this.gather(m)); continue; }
      const c = card(b ? 'stands' : '', line(make('b', '', `${b ? '✓ ' : ''}${p.name}`), b ? button('Каде е?', () => this.guide(i), 'btn small') : make('b', '', `${den(p.cost)} ден`)), small(`${p.about}. ${b ? 'Стои' : 'Место:'} ${p.where}.`)); left.append(c);
      if (b) { c.append(small(b.names.length || b.many ? `Од ${onDay(b.day)}. Помогнаа: ${names(b.names, b.many)}` : `Од ${onDay(b.day)}. Платено од касата на градот.`)); if (b.mine) c.append(make('p', 'tip good', 'И ти си дел од ова.')); continue; }
      const row = make('div', 'row'); if (m.asks[i]) c.append(small(`Предложено: ${m.asks[i]} ${m.asks[i] === 1 ? 'пат' : 'пати'}`)); if (choose) row.append(this.twice(`project${i}`, 'Избери', `Да, собираме за: ${p.short}`, () => this.ask({ do: 'project', v: i }))); if (this.level >= FROM.ask) row.append(this.twice(`idea${i}`, 'Предложи', `Да, за ${IDEA} влијание`, () => this.ask({ do: 'idea', v: i }), 'btn small')); if (row.children.length) c.append(row);
    }
    out.push(left, small(this.level >= FROM.ask ? `Предлогот чини ${IDEA} влијание. Го гледаат сите, а жителите го избираат најбараното.` : `Од ниво ${FROM.ask} можеш да предлагаш. Да дадеш за проект може секој, од прво ниво.`)); return out;
  }
  private guide(i: number) { const p = PROJECTS[i]; this.box.close(); this.f.guide(p.name, p.at[0] + OX, p.at[1] + OY + p.r + 0.5); }

  /* ---------- seen from above ---------- */
  /** Names for the big map. */
  get places(): [string, string, number, number][] { return (this.now?.built ?? []).map(({ p }) => [PROJECTS[p].short, 'Од сите нас', ...PROJECTS[p].at]); }
  /** On the flat map and on the big one. `spot`: from metres to pixels of the canvas; `k`: pixels of one metre; `q`: pixels of the canvas to one of the page. */
  paint(c: CanvasRenderingContext2D, spot: (x: number, y: number) => [number, number], k: number, q: number) {
    const m = this.now; if (!m) return; for (const i of [...m.built.map((b) => b.p), ...(m.project === null ? [] : [m.project])]) {
      const p = PROJECTS[i], [x, y] = spot(p.at[0] + OX, p.at[1] + OY); if (x < -k * 5 || y < -k * 5 || x > c.canvas.width + k * 5 || y > c.canvas.height + k * 5) continue; c.save(); c.translate(x, y);
      if (k * p.r < 9 * q) { c.beginPath(); c.arc(0, 0, 4 * q, 0, 7); c.fillStyle = i === m.project ? '#c9d2ff' : '#ffd45c'; c.strokeStyle = '#12101f'; c.lineWidth = 2 * q; c.fill(); c.stroke(); } else { c.scale(k, k); if (i === m.project) site(c); else SEEN[i](c); } c.restore();
    }
  }
}
type Draw = (c: CanvasRenderingContext2D) => void;
const box = (c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h); }, disc = (c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const site: Draw = (c) => { for (let i = 0; i < 10; i++) box(c, i % 2 ? '#f4efe2' : '#d8453a', -1.25 + i * 0.25, 0.5, 0.25, 0.18); for (let i = 0; i < 3; i++) box(c, i % 2 ? '#b98a54' : '#c99a64', -0.8, -0.4 + i * 0.2, 1.6, 0.17); };
/** From above, in metres, in the order of PROJECTS. */
const SEEN: Draw[] = [
  (c) => { for (const x of [-1.15, 1.15]) { box(c, 'rgba(18,14,34,.3)', x - 0.8, -0.2, 1.75, 0.62); for (let i = 0; i < 4; i++) box(c, i % 2 ? '#a9713f' : '#c08a55', x - 0.85, -0.3 + i * 0.15, 1.7, 0.13); } },
  (c) => { box(c, 'rgba(18,14,34,.3)', -0.5, -0.25, 1.15, 0.8); box(c, '#4a5b3a', -0.56, -0.34, 1.12, 0.68); box(c, '#c2402f', -0.56, -0.04, 1.12, 0.08); },
  (c) => { for (const [x, y, t] of [[-1.25, 0.25, '#d8303c'], [0.15, -0.75, '#f2c230'], [1.4, 0.4, '#d85a9a']] as const) { disc(c, '#b9b3a6', x, y, 1); disc(c, '#4a5b2f', x, y, 0.84); for (let i = 0; i < 18; i++) { const r = 0.7 * Math.sqrt((i + 0.5) / 18); disc(c, t, x + Math.sin(i * 2.4) * r, y + Math.cos(i * 2.4) * r, 0.08); } } },
  (c) => { for (const x of [-0.95, 0.95]) disc(c, '#a7a297', x, 0, 0.24); box(c, '#c9c4b8', -0.46, -0.46, 0.92, 0.92); for (let i = 0; i < 64; i++) box(c, (i + Math.floor(i / 8)) % 2 ? '#3b3a3d' : '#efe9da', -0.36 + (i % 8) * 0.09, -0.36 + Math.floor(i / 8) * 0.09, 0.09, 0.09); },
  (c) => { for (const [x, y] of [[-1.9, -0.6], [-0.7, 1.5], [0.5, -1.7], [1.5, 0.5], [2.6, -0.9]]) { disc(c, 'rgba(18,14,34,.25)', x + 0.15, y + 0.2, 0.75); disc(c, '#4d8033', x, y, 0.75); disc(c, '#83b855', x - 0.15, y - 0.18, 0.42); } },
  (c) => { for (const [x, y] of [[-2.4, 0.6], [0, -1.1], [2.4, 0.6]]) { disc(c, 'rgba(255,214,130,.35)', x, y, 0.8); disc(c, '#27332f', x, y, 0.24); disc(c, '#ffe9bf', x, y, 0.16); } },
  (c) => { disc(c, '#bdb6a6', 0, 0, 1.2); box(c, '#cfc7b4', -0.42, -0.38, 0.84, 0.54); box(c, '#b3aa96', -0.55, 0.12, 1.1, 0.68); box(c, '#8fc4d8', -0.44, 0.2, 0.88, 0.5); },
  (c) => { for (let i = 0; i < 12; i++) box(c, i % 2 ? '#a87848' : '#b38250', -2.6 + i * 0.4333, -1.9, 0.43, 3.4); box(c, '#a62c3a', -2.6, -1.9, 5.2, 0.25); box(c, '#e9dcc0', -2.75, -1.6, 5.5, 0.9); for (const x of [-2.4, 1.9]) box(c, '#26282d', x, -0.1, 0.5, 0.36); },
];
