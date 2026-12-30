/** Night races on the screen: what one can win and lose before it begins, the lights to drive through, who is ahead, and how close the police is. */
import './streetrace.css';
import { engineOf, type Car } from '../shared/cars.js';
import { long, when } from '../shared/law.js';
import { levelOf } from '../shared/levels.js';
import type { Purse } from '../shared/jobs.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { clockOf } from '../shared/race.js';
import { BETS, CATCH, CHASE, CLASSES, GEAR, HIDES, isNight, LETTERS, NAME, NEAR_START, NIGHT, prizeOf, riskOf, ROUTES, venue, type StreetTold } from '../shared/streetrace.js';
import { OX, OY } from '../shared/size.js';
import { Glide, type Timing } from './glide.js';

/** What this needs from the page. */
export interface StreetPage {
  touch: boolean; timing: Timing; me: { x: number; y: number }; send(m: ClientMsg): void; toast(text: string): void; still(): void; purse(): Purse | null; /** the car I drive, if I do */ wheel(): Car | null;
  /** my car stands here now */ grid(car: number, x: number, y: number, a: number): void; /** shows me the way there, by car or on foot */ go(x: number, y: number, name: string): void; /** where a fast car stands that nobody uses */ fast(): void;
  /** which way a place is, seen from how I look: 0 is ahead */ way(x: number, y: number): number; sound(what: 'tick' | 'go' | 'win' | 'lose' | 'bad' | 'gate'): void;
}
type Told<K extends StreetTold['is']> = Extract<StreetTold, { is: K }>;
/** A car in the picture, as in the Scene. */
export interface Ride { id: number; x: number; y: number; a: number; color: number; names: string; mine: boolean; talking: boolean; lights: boolean }
/** What stands on the street for me: the next light and the one after it, the finish, and places to hide. */
export interface Lights { next?: { x: number; y: number; a: number; last: boolean }; then?: { x: number; y: number; a: number; last: boolean }; hides: { x: number; y: number }[] }

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const button = (text: string, run: () => void, cls = 'btn') => { const b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), put = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; }, part = (e: HTMLElement, v: number) => { const t = `scaleX(${Math.max(0, Math.min(1, v)).toFixed(2)})`; if (e.style.transform !== t) e.style.transform = t; };
const percent = (p: number) => `${Math.max(1, Math.round(p * 100))} %`, STEPS = ['Подобри гуми: 4 % повеќе држење', 'Подобри сопирачки: 6 % пократко', 'Потивок ауспух: потешко те забележуваат'];
/** A number no real car has. */
const FIRST = 200_000, HIDES_AT = HIDES.map(([x, y]) => ({ x: x + OX, y: y + OY }));

export class StreetBox {
  private page: Told<'page'> | null = null; private wait: (Told<'wait'> & { end: number }) | null = null; private race: (Told<'grid'> & { go: number }) | null = null; private pos: Told<'cars'> | null = null; private chase: (Told<'chase'> & { at: number }) | null = null; private alarm: (Told<'alarm'> & { end: number }) | null = null; private done = false; private choice = -1;
  private ghosts: { name: string; color: number; glide: Glide }[] = []; private heard = -Infinity; private no = ''; private ticked = 9; private seen = -1;
  private box = make('dialog', 'panel'); private hud = make('section', 'panel'); private count = make('div'); private card = make('div'); private blue = make('div'); private timer = 0;
  private arrow = make('i', 'arrow'); private place = make('b', 'place'); private info = make('span', 'info'); private cop = make('div', 'cop'); private copText = make('b'); private hold = make('i'); private gone = make('i'); private tip = make('small'); private row = make('div', 'row'); private rows = '';
  constructor(hud: HTMLElement, private f: StreetPage) {
    this.box.id = 'street'; this.box.setAttribute('aria-label', 'Ноќна трка'); this.box.tabIndex = -1; this.hud.id = 'street-hud'; this.hud.hidden = this.count.hidden = this.card.hidden = this.blue.hidden = this.cop.hidden = true; this.count.id = 'street-count'; this.card.id = 'street-card'; this.card.setAttribute('role', 'status'); this.count.setAttribute('aria-live', 'assertive'); this.blue.id = 'street-blue';
    this.cop.append(this.copText, make('div', 'bars', make('span', 'hold', this.hold), make('span', 'gone', this.gone)), this.tip); this.hud.append(make('div', 'line', this.arrow, this.place, this.info), this.cop, this.row); hud.append(this.blue, this.hud, this.count, this.card); document.body.append(this.box);
    this.box.addEventListener('click', (e) => { if (e.target === this.box) this.box.close(); }); this.box.addEventListener('close', () => { this.no = this.spot; });
  }
  private get spot() { const v = venue(Date.now()); return `${v}`; }
  private get level() { return levelOf(this.f.purse()?.xp ?? 0); }
  /** On the road for a race, also while the police is still there. */
  get racing() { return !!this.race; }
  /** The foot stays off the gas until the count is over. */
  get holds() { return !!this.race && performance.now() < this.race.go; }
  /** Better tyres and brakes, for the cars one can race with. */
  tune<T extends object>(fit: T, car: Car): T { const g = this.f.purse()?.gear ?? 0; return g && engineOf(car.color).class === 'fast' ? { ...fit, grip: 1.04, ...(g > 1 && { brake: 1.06 }) } : fit; }
  /** Where they meet tonight, for the map. */
  get meets() { const t = Date.now(); if (this.level < CLASSES[0][0] || !isNight(t)) return null; const r = ROUTES[venue(t)]; return { name: `Ноќна трка: ${r.place}`, x: r.gates[0][0], y: r.gates[0][1] }; }
  open() { this.f.still(); this.seen = -1; this.f.send({ t: 'race2', do: 'see' }); }
  /** What E does at the line; driving on takes it away. */
  use(): { label: string; tap: string; x: number; y: number; hint: boolean; run: () => void } | null {
    const m = this.meets, c = this.f.wheel(), { me } = this.f; if (!m || this.race || this.wait || Math.hypot(m.x - me.x, m.y - me.y) > NEAR_START) { if (this.no && (!m || Math.hypot(m.x - me.x, m.y - me.y) > NEAR_START + 10)) this.no = ''; return null; } if ((c && Math.abs(c.v) > 2) || this.no === this.spot) return null;
    return { label: 'Ноќна трка', tap: 'Ноќна трка', x: me.x, y: me.y - 1.6, hint: !this.box.open, run: () => this.open() };
  }
  reset() { this.race = this.wait = this.chase = this.alarm = this.pos = null; this.ghosts = []; this.hud.hidden = this.count.hidden = this.card.hidden = this.blue.hidden = true; if (this.box.open) this.box.close(); }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'race2') return false; const now = performance.now();
    switch (m.is) {
      case 'page': this.page = m; if (this.choice < 0 || this.choice > m.best) this.choice = Math.max(0, m.best); this.draw(); if (!this.box.open) { this.f.still(); this.box.showModal(); this.box.focus(); } return true;
      case 'call': this.f.sound('gate'); this.f.toast(`Непознат број: „Вечерва, ${ROUTES[m.i].place.toLowerCase()}. Дојди со брза кола.“`); return true;
      case 'wait': this.wait = { ...m, end: now + m.left }; if (m.mine && this.box.open) this.box.close(); this.rows = ''; return true;
      case 'off': this.wait = null; if (this.race) { this.race = null; this.chase = null; } this.f.toast(m.why); this.rows = ''; return true;
      case 'grid': {
        this.wait = null; this.done = false; this.chase = null; this.pos = null; this.ticked = 9; this.race = { ...m, go: now + m.left }; this.rows = ''; if (this.box.open) this.box.close(); this.card.hidden = true;
        this.ghosts = m.ghosts.map(([name, color]) => ({ name, color, glide: new Glide(this.f.timing, 125) })); if (m.left) { this.f.still(); this.f.grid(m.car, m.x, m.y, m.a); } return true;
      }
      case 'gate': if (this.race) { this.race.gate = m.n; this.f.sound('gate'); } return true;
      case 'cars': {
        this.heard = now; this.f.timing.hear(m.at, now); if (m.ghosts && !this.race && (this.ghosts.length !== m.ghosts.length || this.ghosts.some((g, i) => g.name !== m.ghosts![i][0]))) this.ghosts = m.ghosts.map(([name, color]) => ({ name, color, glide: new Glide(this.f.timing, 125) })); if (this.race) this.pos = m;
        m.g.forEach(([x, y, a, v], i) => this.ghosts[i]?.glide.push(m.at, x, y, a, v)); return true;
      }
      case 'chase': if (m.began) { this.f.sound('bad'); this.show('bad', 'Полиција зад тебе!', m.by ? `${m.by} вози по тебе. Бегај!` : 'Бегај напред, издржи една минута, или скриј се.'); } this.chase = { ...m, at: now }; return true;
      case 'away': this.chase = null; this.f.sound('win'); this.show('good', m.hid ? 'Не те најдоа!' : 'Избега!', m.den ? `+${den(m.den)} ден` : this.done ? 'Сега вози полека дома.' : 'Трката уште трае!'); if (this.done) this.race = null; return true;
      case 'over': {
        this.done = true; const won = m.place === 1; this.chase = m.out ? null : this.chase; if (!m.chased) this.race = null; this.f.sound(m.out ? 'lose' : won ? 'win' : 'gate');
        this.show(m.out ? 'bad' : won ? 'good' : '', m.out ?? (won ? 'Прво место!' : `${m.place}. место од ${m.of}`), m.trial ? (m.ms ? `Пробно возење · ${clockOf(m.ms)}` : 'Пробно возење, без влог') : m.out ? (m.stake ? `Влогот од ${den(m.stake)} ден остана таму.` : '') : m.den ? (m.chased ? `${den(m.den)} ден те чекаат. Прво избегај!` : `+${den(m.den)} ден · ${clockOf(m.ms)}`) : `Влогот остана таму · ${clockOf(m.ms)}`); return true;
      }
      case 'alarm': this.alarm = { ...m, end: now + m.left }; this.f.sound('bad'); this.rows = ''; return true;
    }
  }
  private show(cls: string, title: string, text: string) { this.card.className = cls; this.card.replaceChildren(make('b', '', title), ...(text ? [make('span', '', text)] : [])); this.card.hidden = false; clearTimeout(this.timer); this.timer = window.setTimeout(() => { this.card.hidden = true; }, 4500); }

  /* ---------- in every picture ---------- */
  /** The invented ones, for the picture. */
  cars(now: number): Ride[] { if (now - this.heard > 1500 && !(this.race && now < this.race.go)) return []; return this.ghosts.flatMap(({ name, color, glide }, i) => { const s = glide.at(now); return s ? [{ id: FIRST + i, ...s, color, names: name, mine: false, talking: false, lights: true }] : []; }); }
  /** What I have to drive through, or null. */
  get lights(): Lights | null {
    const r = this.race; if (!r) return null; const { gates, line, marks } = ROUTES[r.i], at = (n: number) => (gates[n] && !this.done ? { x: gates[n][0], y: gates[n][1], a: line.a[marks[n]], last: n === gates.length - 1 } : undefined), next = at(r.gate), then = at(r.gate + 1);
    return { ...(next && { next }), ...(then && { then }), hides: this.chase ? HIDES_AT.filter((h) => Math.hypot(h.x - this.f.me.x, h.y - this.f.me.y) < 260) : [] };
  }
  /** The same lights on the map view. `spot`: where a place of the town is on the screen, `s`: pixels per dot. */
  paint(c: CanvasRenderingContext2D, s: number, now: number, spot: (x: number, h: number, y: number) => [number, number] | null) {
    const l = this.lights; if (!l) return; c.save(); c.globalCompositeOperation = 'lighter'; const lamp = (x: number, y: number, m: number, col: string, a: number) => { const p = spot(x, 0, y); if (!p) return; const [u, v] = [p[0] * s, p[1] * s], r = m * s, g = c.createRadialGradient(u, v, 0, u, v, r); c.globalAlpha = a; g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(u - r, v - r, 2 * r, 2 * r); };
    for (const [g, a] of [[l.next, 0.85 + 0.15 * Math.sin(now / 160)], [l.then, 0.4]] as const) if (g) for (const k of [-6, -3, 0, 3, 6]) lamp(g.x + Math.cos(g.a) * k, g.y + Math.sin(g.a) * k, k % 6 ? 26 : 44, g.last ? '#7dff9a' : '#ffc93a', a); for (const h of l.hides) lamp(h.x, h.y, 70, '#4a86ff', 0.8); c.restore();
  }
  get goal() { return this.lights?.next ?? null; }
  update(now: number) {
    const r = this.race, w = this.wait, k = this.chase, a = this.alarm; if (w && now > w.end + 4000) this.wait = null; if (a && now > a.end) { this.alarm = null; this.rows = ''; }
    const on = !!(r || w || a); if (this.hud.hidden === on) this.hud.hidden = !on; const close = !!k && k.gap < CHASE.warn; if (this.blue.hidden === close) this.blue.hidden = !close; if (this.cop.hidden === !!k) this.cop.hidden = !k;
    const left = r ? Math.ceil((r.go - now) / 1000) : 0; if (r && left !== this.ticked && left <= 3 && left >= 0 && now < r.go + 900) { this.ticked = left; this.count.hidden = false; put(this.count, left ? String(left) : 'Вози!'); this.f.sound(left ? 'tick' : 'go'); } if (!this.count.hidden && (!r || now > r.go + 900)) this.count.hidden = true;
    if (!on) return;
    const goal = this.goal, aim = goal ?? (a ? { x: a.x, y: a.y } : null); this.arrow.classList.toggle('none', !aim); if (aim) this.arrow.style.transform = `rotate(${Math.round((this.f.way(aim.x, aim.y) * 180) / Math.PI / 4) * 4}deg)`;
    if (r) { put(this.place, this.done ? 'Готово' : this.pos?.place ? `${this.pos.place}. од ${this.pos.of}` : 'На старт'); put(this.info, this.done ? 'Само уште полицијата' : now < r.go ? ROUTES[r.i].place : `светло ${r.gate} од ${ROUTES[r.i].gates.length - 1} · ${clockOf(now - r.go).split('.')[0]}`); }
    else if (w) { put(this.place, w.mine ? `Тргнува за ${Math.max(0, Math.ceil((w.end - now) / 1000))} с` : `Трка за ${Math.max(0, Math.ceil((w.end - now) / 1000))} с`); put(this.info, `${ROUTES[w.i].place} · ${w.names.join(', ')}`); }
    else if (a) { put(this.place, 'Дојава'); put(this.info, 'Бучни мотори, нелегална трка'); }
    if (k) {
      put(this.copText, k.hide !== undefined ? 'Се криеш… мотор изгаснат' : k.free ? 'Полицијата запре. Бегај!' : k.gap < CHASE.near ? 'Те имаат! Додади гас!' : `Полиција ${k.gap} m зад тебе`); part(this.hold, k.hold); part(this.gone, k.hide ?? k.gone); this.cop.classList.toggle('near', k.gap < CHASE.near && !k.free);
      const hide = HIDES_AT.map((h) => ({ h, d: Math.hypot(h.x - this.f.me.x, h.y - this.f.me.y) })).sort((p, q) => p.d - q.d)[0]; put(this.tip, `${k.gap > CHASE.away ? 'Уште малку, те губат!' : `Издржи ${Math.ceil(Math.max(0, k.left - (now - k.at)) / 1000)} с`}${hide.d < 260 ? ` · скривница ${Math.round(hide.d)} m (сино)` : ''}`);
    }
    const rows = `${!!r}${this.done}${!!k}${w?.mine}${w?.bet}${w?.offers?.length}${!!a}`; if (rows === this.rows) return; this.rows = rows; const s = (m: ClientMsg) => () => this.f.send(m);
    this.row.replaceChildren(...(r ? (this.done || k ? [] : [button('Откажи', s({ t: 'race2', do: 'out' }), 'btn small')]) : w?.mine ? [button('Тргни веднаш', s({ t: 'race2', do: 'go' }), 'btn small go'), button('Откажи', s({ t: 'race2', do: 'out' }), 'btn small')] : w ? (w.bet ? [make('small', '', `Твојот облог: ${w.bet}`)] : (w.offers ?? []).map((o) => button(`${o.name} ×${String(o.odds).replace('.', ',')}`, () => this.bet(o.id, o.name, o.odds), 'btn small'))) : a ? [button('Прифати', () => { this.f.send({ t: 'race2', do: 'accept' }); this.alarm = null; }, 'btn small go')] : []));
  }
  private bet(id: string, name: string, odds: number) {
    this.f.still(); this.box.replaceChildren(make('h2', '', `Облог на ${name}`), make('p', '', `Ако стигне на прво место, добиваш ${String(odds).replace('.', ',')} пати повеќе. Инаку облогот пропаѓа. До почетокот можеш само еднаш.`), make('div', 'row', ...BETS.map((d) => { const b = button(`${d} ден`, () => { this.box.close(); this.f.send({ t: 'race2', do: 'bet', id, den: d }); }); b.disabled = (this.f.purse()?.coins ?? 0) < d; return b; })), button('Само гледам', () => this.box.close())); if (!this.box.open) this.box.showModal(); this.box.focus();
  }

  /* ---------- before it begins ---------- */
  private draw() {
    const m = this.page!, r = ROUTES[m.i], c = this.choice, [level, stake, , fine, repairs] = CLASSES[c], coins = this.f.purse()?.coins ?? 0, prize = prizeOf(c, 1, 3, m.paid), t = m.now, no = m.no ?? (m.far ? 'Стартот не е тука.' : coins < stake + fine ? `За влог и можна казна треба ${den(stake + fine)} ден, а имаш ${den(coins)}.` : ''), drive = !m.no && !m.far;
    const fact = (cls: string, big: string, small: string) => make('div', cls, make('b', '', big), make('small', '', small)), chance = m.chance;
    const all: (Node | string)[] = [make('header', '', make('h2', '', `Ноќна трка: ${r.place}`), make('small', '', `${(r.metres / 1000).toFixed(1).replace('.', ',')} км · ${r.about}`))];
    const body = make('div', 'body'); all.push(body);
    if (m.all) body.append(make('div', 'row', ...ROUTES.map((q, i) => { const b = button(q.place, () => this.f.send({ t: 'race2', do: 'see', i }), 'btn small'); b.setAttribute('aria-pressed', String(i === m.i)); return b; })));
    if (m.best > 0) body.append(make('div', 'row', ...CLASSES.slice(0, m.best + 1).map((_, i) => { const b = button(`Класа ${LETTERS[i]}`, () => { this.choice = i; this.draw(); }, 'btn small'); b.setAttribute('aria-pressed', String(i === c)); return b; })));
    body.append(make('div', 'facts', fact('win', `+${den(prize)} ден`, `за прво место, и влогот назад${m.paid >= NIGHT.full ? '. По три трки вечерва е помалку' : ''}`), fact('stake', `${den(stake)} ден`, 'влог. Второ место го враќа, трето и четврто не'), fact('lose', `${long(m.hours)} затвор`, `и ${den(fine)} ден казна, ако те фатат`)),
      make('p', 'risk', make('b', '', `${riskOf(chance)}. `), `Те забележуваат во околу ${percent(chance)} од трките. Ако возиш добро, обично бегаш: фаќаат околу ${percent(chance * CATCH)}.`),
      ...(m.cool ? [make('p', 'warn', `Веќе те фатија еднаш, па казната е подолга. Чисто досие: ${when(m.cool, t)}.`)] : []),
      make('p', '', `Помини низ сите светла по ред. ${this.f.touch ? 'Палката до крај напред е полн гас.' : 'Shift е полн гас.'} Дојде ли полиција: оди ${CHASE.away} m пред неа, издржи една минута, или скриј се со изгаснат мотор. Поправките чинат ${repairs} ден. Измислените возачи не можеш да ги удриш.`));
    if (no) body.append(make('p', 'warn', no));
    const go = button(`Влегувам: ${den(stake)} ден влог`, () => { this.f.send({ t: 'race2', do: 'in', c, i: m.i, v: m.hours }); }, 'btn go'); go.disabled = !!no || this.level < level;
    const g = GEAR[m.gear], up = g && make('section', 'gear', make('span', '', make('b', '', 'Дотерај ја колата'), make('small', '', STEPS[m.gear])), button(this.level < g[0] ? `од ниво ${g[0]}` : `${den(g[1])} ден`, () => this.f.send({ t: 'race2', do: 'gear', v: m.gear + 1 }), 'btn small')); if (up) { (up.lastChild as HTMLButtonElement).disabled = this.level < g[0] || coins < g[1]; body.append(up); }
    body.append(make('small', '', `Име на улица: ${m.name} од ${NAME.most}${m.name < NAME.choose ? `. Од ${NAME.choose} го избираш местото.` : ''}`));
    all.push(make('footer', '', ...(m.night && m.far ? [button('Покажи ми каде', () => { this.box.close(); this.no = ''; this.f.go(r.gates[0][0], r.gates[0][1], r.place); }, 'btn go')] : []), ...(m.night && m.no?.includes('кола') ? [button('Најди брза кола', () => { this.box.close(); this.f.fast(); }, 'btn go')] : []), ...(drive ? [go, button('Пробно возење', () => { this.f.send({ t: 'race2', do: 'try', c, i: m.i }); }, 'btn')] : []), button('Затвори', () => this.box.close())));
    const at = this.box.querySelector('.body')?.scrollTop ?? 0; this.box.replaceChildren(...all); if (this.seen === m.i) body.scrollTop = at; this.seen = m.i;
  }
}
