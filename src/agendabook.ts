/** The calendar „Настани“: what is on now, the next eight days, one event with everybody who comes, and planning one in three taps. Loaded when somebody opens it. */
import './agenda.css';
import { calendar, comesBack, freeTimes, HOSTED, icsOf, MOTTOS, RULES, titleOf, WHAT, bookedOf, type Day, type Entry, type Hosted, type PlanTold } from '../shared/agenda.js';
import { dayOf } from '../shared/clock.js';
import { dayName, hour, KINDS, whenOf } from '../shared/evening.js';
import { nextBig, PRIZE } from '../shared/quiz.js';
import { come, type Agenda } from './agenda.js';
import { APP, SITE } from './site.js';
import { make } from './trade.js';

/** The page inside the app from the stores cannot hand over a file. */
const FILES = !APP;
const MIN = 60_000, big = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), ENDED: Record<string, string> = { fell: 'Не се собраа доволно луѓе', off: 'Откажано', over: 'Заврши' };
const LOOK: Record<Hosted | 'wedding' | 'big', string> = { karaoke: '#c2364e', quiz: '#2f5fc4', mic: '#b5791a', tombola: '#2f8f5b', party: '#8a3fc4', wedding: '#c25a8a', big: '#c2364e' };
type Page = { is: 'days' } | { is: 'one'; id: number } | { is: 'friday' } | { is: 'what' } | { is: 'when'; k: Hosted; day: number; m?: number };

export class Book {
  private box = make('dialog', 'panel'); private body = make('div', 'body'); private page: Page = { is: 'days' }; private key = ''; private timer = 0;
  constructor(private a: Agenda) {
    const { box } = this; box.id = 'agenda'; box.setAttribute('aria-label', 'Настани'); document.body.append(box); box.addEventListener('click', (e) => { if (e.target === box) box.close(); }); box.addEventListener('close', () => clearInterval(this.timer));
    box.addEventListener('cancel', (e) => { if (this.page.is !== 'days') { e.preventDefault(); this.back(); } });
  }
  close() { this.box.close(); }
  show(id?: number) { const p = this.a.plan(id); if (id !== undefined && !p) this.a.f.toast('Тој настан веќе помина.'); this.turn(p ? { is: 'one', id: p.id } : { is: 'days' }); if (!this.box.open) { this.box.showModal(); clearInterval(this.timer); this.timer = window.setInterval(() => this.draw(), 5000); } this.box.focus(); }
  /** The town said something new. */
  hear() { if (this.box.open) this.draw(); }
  private turn(p: Page) { this.page = p; this.key = ''; this.draw(); this.body.scrollTop = 0; if (p.is === 'when') { const all = [...this.body.querySelectorAll<HTMLElement>('.time')], e = all.find((b) => b.classList.contains('eve')); if (e && all.indexOf(e) > 12) this.body.scrollTop = e.offsetTop - this.body.offsetTop - 120; } }
  private back() { this.turn(this.page.is === 'when' ? { is: 'what' } : { is: 'days' }); }
  private tap(cls: string, run: () => void, ...inside: (string | Node)[]) { const b = make('button', cls, ...inside); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; }
  /** Twice, so that nothing is called off by a finger that slipped. */
  private twice(cls: string, text: string, really: string, run: () => void) { let sure = 0; const b = this.tap(cls, () => { if (performance.now() < sure) return run(); sure = performance.now() + 4000; b.textContent = really; b.classList.add('sure'); setTimeout(() => { b.textContent = text; b.classList.remove('sure'); }, 4000); }, text); return b; }

  private draw() {
    const { a, page } = this, now = a.now, told = a.told; if (!told) return; if (page.is === 'one' && !a.plan(page.id)) return this.turn({ is: 'days' });
    // Built again only when something changed, so that no button moves away under a finger
    const key = JSON.stringify([page, told.plans, told.weds, told.on, Math.floor(now / (page.is === 'one' ? 15_000 : MIN)), a.f.special(), page.is === 'one' && a.f.there().map((p) => p.id), a.f.inside()]); if (key === this.key) return; this.key = key; const top = this.body.scrollTop, title = { days: 'Настани', one: 'Настан', friday: 'Големата вечер', what: 'Што организираш?', when: 'Кога?' }[page.is];
    const list = page.is === 'days' ? this.days(now) : page.is === 'one' ? this.one(a.plan(page.id)!, now) : page.is === 'friday' ? this.friday(now) : page.is === 'what' ? this.what() : this.when(page, now); if (page.is === 'days') a.saw();
    this.body.replaceChildren(...list); const shut = this.tap('btn x', () => this.box.close(), '✕'); shut.setAttribute('aria-label', 'Затвори'); const back = page.is === 'days' ? [] : [this.tap('btn back', () => this.back(), '‹')]; back[0]?.setAttribute('aria-label', 'Назад');
    const mine = told.plans.find((p) => p.mine && (!p.st || p.st === 'on')); this.box.replaceChildren(make('header', '', ...back, make('h2', '', title), make('span', 'clock', hour(now)), shut), this.body, ...(page.is === 'days' ? [this.tap('btn go wide', () => (mine ? this.turn({ is: 'one', id: mine.id }) : this.turn({ is: 'what' })), mine ? 'Мојот настан' : 'Организирај настан')] : [])); this.body.scrollTop = top;
  }

  /* ---------- the days ---------- */
  private days(now: number): Node[] {
    const { a } = this, told = a.told!, l = calendar(told, now, a.f.special()), out: Node[] = [], on = l[0].list.find((e) => e.on && (e.plan || e.big || e.wed)), next = l.flatMap((d) => d.list).filter((e) => !e.on && !e.quiet && (e.plan ? !e.plan.st : true) && e.at > now - RULES.waits * MIN).sort((x, y) => x.at - y.at)[0];
    if (on) out.push(this.hero(on, now)); else if (told.on) out.push(make('section', 'hero', make('small', '', 'Сега во Пролет'), make('b', '', big(KINDS[told.on.kind])), make('p', '', `До ${hour(told.on.until)}. Сите се добредојдени.`), this.come())); else if (next) out.push(this.hero(next, now));
    const top = on ?? (told.on ? undefined : next); for (const d of l) out.push(this.day(d, top, now)); const daily = l[1].list.find((e) => e.daily); if (daily) out.push(make('p', 'quiet', `Секоја вечер во ${hour(daily.at)}: ${daily.name}`)); return out;
  }
  private come() { return this.a.f.inside() ? make('p', 'here', 'Веќе си во Пролет') : this.tap('btn go', () => { this.box.close(); this.a.f.go(); }, 'Дојди'); }
  /** The one that counts now, large, with one button. */
  private hero(e: Entry, now: number) {
    const p = e.plan, waits = p && !p.st && now >= p.at, soon = e.at - now < RULES.remind * MIN, s = make('section', 'hero'); s.append(make('small', '', e.on ? 'Сега во Пролет' : waits ? 'Почнува сега' : `Следно, ${whenOf(e.at, now)}`), make('b', '', e.name), make('p', '', e.on ? `До ${hour(e.until)}${p?.n ? ` · ${come(p.n)}` : ''}` : `${e.about}${p?.n ? ` · ${come(p.n)}` : ''}`));
    const row = make('div', 'row'); if (e.on || waits || (soon && !e.wed)) row.append(this.come()); else if (p) row.append(this.going(p)); if (p) row.append(this.tap('btn', () => this.turn({ is: 'one', id: p.id }), 'Повеќе')); else if (e.big) row.append(this.tap('btn', () => this.turn({ is: 'friday' }), 'Повеќе')); if (row.childElementCount) s.append(row); s.style.setProperty('--look', LOOK[p ? p.k : e.wed ? 'wedding' : 'big']); return s;
  }
  private going(p: PlanTold) { return p.in ? this.tap('btn in', () => this.a.ask({ do: 'stay', id: p.id }), '✓ Доаѓам') : this.tap('btn go', () => this.a.ask({ do: 'going', id: p.id }), 'Доаѓам'); }
  private day(d: Day, top: Entry | undefined, now: number) {
    const today = dayOf(now), date = new Date(d.day * 86_400_000), name = dayName(d.day, today), s = make('section', 'day', make('h3', '', big(name), ...(d.day - today < 2 ? [make('small', '', `${date.getUTCDate()}.${date.getUTCMonth() + 1}.`)] : []))), rest = d.list.filter((e) => e !== top);
    const quiet = rest.filter((e) => e.quiet && (!e.daily || d.day === today)), loud = rest.filter((e) => !e.quiet); for (const e of loud) s.append(this.line(e));
    if (!loud.length && d.day === today && top) { /* it stands above */ } else if (!loud.length && !quiet.length) s.append(make('p', 'none', 'Слободно за твој настан'));
    for (const e of quiet) s.append(make('p', 'quiet', `${e.until - e.at > 20 * 60 * MIN ? 'Цел ден' : hour(e.at)} · ${e.name}`)); return s;
  }
  private line(e: Entry) {
    const p = e.plan, ended = p?.st ? ENDED[p.st] : undefined, text = make('span', 'text', make('b', '', e.name), make('small', '', ended ?? e.about)), side = p && !ended ? make('span', p.in ? 'n in' : 'n', p.in ? `✓ ${p.n}` : String(p.n)) : make('span'), inside = [make('time', '', hour(e.at)), text, side]; if (p && !ended) side.setAttribute('aria-label', come(p.n));
    const row = p && !ended ? this.tap('item', () => this.turn({ is: 'one', id: p.id }), ...inside) : e.big ? this.tap('item', () => this.turn({ is: 'friday' }), ...inside) : make('div', `item${ended ? ' ended' : ''}`, ...inside); row.style.setProperty('--look', LOOK[p ? p.k : e.wed ? 'wedding' : 'big']); if (!p && !e.big && !e.wed) row.style.setProperty('--look', '#6a6590'); return row;
  }

  /* ---------- one of them ---------- */
  private one(p: PlanTold, now: number): Node[] {
    const { a } = this, { f } = a, w = WHAT[p.k], waits = !p.st && now >= p.at, live = p.st === 'on', close = p.at - now < RULES.remind * MIN, ended = p.st && !live, out: Node[] = [], s = make('section', 'hero'); s.style.setProperty('--look', LOOK[p.k]);
    s.append(make('small', '', ended ? ENDED[p.st!] : live ? `Сега во Пролет, до ${hour(p.until)}` : waits ? 'Почнува штом ќе бидат двајца' : `${big(whenOf(p.at, now))}, до ${hour(p.until)}`), make('b', '', titleOf(p.k, p.who)), ...(p.m !== undefined ? [make('p', '', `„${MOTTOS[p.m]}“`)] : []), make('p', '', w.how)); out.push(s); if (ended) return out;
    const row = make('div', 'row'); if (live || close) row.append(this.come()); if (!live && !p.mine) row.append(this.going(p)); if (row.childElementCount) out.push(row);
    out.push(make('p', 'names', make('b', '', p.n ? `${big(come(p.n))}: ` : 'Биди прв што доаѓа!'), p.names.join(', '), p.n > p.names.length ? ` и уште ${p.n - p.names.length}` : ''));
    out.push(make('div', 'row small', this.tap('btn', () => void this.share(p), 'Сподели'), ...(FILES && !live ? [this.tap('btn', () => this.keeps(p), 'Во мојот календар')] : [])));
    if (!p.mine) return out; const early = p.at - RULES.early * MIN, own = make('section', 'own', make('h3', '', 'Ти организираш')); out.push(own);
    if (live) own.append(make('div', 'row', this.twice('btn stop', 'Заврши', 'Сигурно? Допри пак', () => a.ask({ do: 'end', id: p.id }))));
    else {
      const there = f.there().length + (f.inside() ? 1 : 0); own.append(make('p', '', now < early ? `Од ${hour(early)} можеш да почнеш, штом ќе има луѓе. Ако не си тука, почнува само кога ќе има двајца.` : there >= RULES.enough ? 'Има луѓе. Може да почне!' : 'Се чека барем уште еден човек во Пролет.'));
      const b = make('div', 'row'); if (now >= early && there >= RULES.enough) b.append(this.tap('btn go', () => { a.ask({ do: 'begin', id: p.id }); this.box.close(); }, 'Почни')); b.append(this.twice('btn stop', 'Откажи', comesBack(p.at, now) ? `Сигурно? ${RULES.den} ден се враќаат` : 'Сигурно? Депозитот останува', () => a.ask({ do: 'off', id: p.id }))); own.append(b);
    }
    const who = f.there().slice(0, 8); if (who.length && (live || now >= early)) own.append(make('p', '', 'Предај ја организацијата на:'), make('div', 'chips', ...who.map((q) => this.twice('btn chip', q.name, `${q.name}? Допри пак`, () => a.ask({ do: 'hand', id: p.id, to: q.id }))))); return out;
  }
  private friday(now: number): Node[] {
    const { a } = this, b = nextBig(now), s = make('section', 'hero'); s.style.setProperty('--look', LOOK.big); s.append(make('small', '', `${big(whenOf(b.at, now))}, до ${hour(b.last)}`), make('b', '', 'Големата вечер'), make('p', '', `Секој петок. Прво квиз по маси, па караоке. Победничката маса и најдобриот глас добиваат по ${PRIZE.den} ден и пехар за една недела.`)); const week = a.f.week();
    return [s, ...(now >= b.call ? [make('div', 'row', this.come())] : []), ...(week ? [make('p', 'names', week)] : []), make('div', 'row small', this.tap('btn', () => void this.passes('Големата вечер во Пролет', whenOf(b.at, now), SITE), 'Сподели'), ...(FILES ? [this.tap('btn', () => this.file(`petok-${b.at}`, b.at, b.last, 'Квиз и караоке', 'Големата вечер.', SITE), 'Во мојот календар')] : []))];
  }

  /* ---------- planning ---------- */
  private what(): Node[] { return [make('div', 'kinds', ...HOSTED.map((k) => { const b = this.tap('kind', () => this.turn({ is: 'when', k, day: this.first(k) }), make('b', '', WHAT[k].name), make('small', '', WHAT[k].about), make('em', '', `${WHAT[k].long} мин`)); b.style.setProperty('--look', LOOK[k]); return b; })), make('p', 'tiny', `Депозит ${RULES.den} ден. Ти се враќаат кога настанот ќе почне, или ако го откажеш барем ${RULES.back} минути порано.`)]; }
  private free(k: Hosted, day: number) { const { told, now } = this.a; if (told!.plans.filter((p) => dayOf(p.at) === day && (!p.st || p.st === 'on')).length >= RULES.aDay) return []; return freeTimes(k, day, now, told!.on ?? null, bookedOf(told!)); }
  /** The first day with a free time. */
  private first(k: Hosted) { const today = dayOf(this.a.now); for (let d = today; d <= today + RULES.days; d++) if (this.free(k, d).length) return d; return today; }
  private when(p: Extract<Page, { is: 'when' }>, now: number): Node[] {
    const today = dayOf(now), { a } = this, poor = a.f.coins() < RULES.den, days = Array.from({ length: RULES.days + 1 }, (_, i) => today + i), times = this.free(p.k, p.day), chip = (on: boolean, run: () => void, text: string) => { const b = this.tap(`btn chip${on ? ' on' : ''}`, run, text); b.setAttribute('aria-pressed', String(on)); return b; }; let eve = false;
    return [make('p', 'lead', `${WHAT[p.k].name}, ${WHAT[p.k].long} минути`), make('div', 'chips days', ...days.map((d) => { const n = this.free(p.k, d).length, b = chip(d === p.day, () => this.turn({ ...p, day: d }), big(dayName(d, today).replace(/^(\S{3})[^,]*,/, '$1'))); if (!n) b.disabled = true; return b; })),
      make('div', 'chips mottos', ...MOTTOS.map((m, i) => chip(p.m === i, () => { const top = this.body.scrollTop; this.page = { ...p, m: p.m === i ? undefined : i }; this.key = ''; this.draw(); this.body.scrollTop = top; }, m))),
      make('p', 'tiny', poor ? `Ти требаат ${RULES.den} ден за депозит.` : `Допри време и настанот е најавен. Депозит ${RULES.den} ден, се враќаат кога ќе почне.`),
      times.length ? make('div', 'times', ...times.map((t) => { const evening = !eve && Number(hour(t).slice(0, 2)) >= 18, b = this.tap(`btn time${evening ? ' eve' : ''}`, () => a.ask({ do: 'plan', k: p.k, at: t, ...(p.m !== undefined && { m: p.m }) }), hour(t)); if (evening) eve = true; b.disabled = poor; return b; })) : make('p', 'none', 'Тој ден нема слободно време. Избери друг.')];
  }

  /* ---------- out into the world ---------- */
  private url(p: PlanTold) { return `${SITE}/?nastan=${p.id}`; }
  private share(p: PlanTold) { return this.passes(`${titleOf(p.k, p.who)} во Пролет`, big(whenOf(p.at, this.a.now)), this.url(p)); }
  private async passes(title: string, when: string, url: string) {
    const text = `${title}. ${when}.`; if (this.a.f.touch && navigator.share) { try { return await navigator.share({ title, text, url }); } catch (e) { if ((e as DOMException).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(`${text} ${url}`); this.a.f.toast('Поканата е копирана. Испрати ја на друштвото!'); } catch { this.a.f.toast(url); }
  }
  private keeps(p: PlanTold) { this.file(`nastan-${p.id}-${p.at}`, p.at, p.until, titleOf(p.k, p.who), WHAT[p.k].how, this.url(p)); }
  /** A file for the calendar of this phone or computer, made here. It reminds by itself, also when the game is closed. */
  private file(id: string, at: number, until: number, name: string, about: string, url: string) {
    const blob = URL.createObjectURL(new Blob([icsOf({ id, at, until, name, about, url }, this.a.now)], { type: 'text/calendar;charset=utf-8' })), l = make('a'); l.href = blob; l.download = 'prolet-nastan.ics'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(blob), 20_000); this.a.f.toast('Отвори ја датотеката за да се зачува во календарот.');
  }
}
