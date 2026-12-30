/** The evenings of the town on the screen: what is on and what comes, who may help with what, the people on the square, and the way there for midnight. */
import './events.css';
import { crowdAt, endsAt, eventAt, GROUP, hourOf, liftAt, nextAt, openAt, progress, ROLES, sceneAt, startsAt, type EventTold, type On, type Resident, type Role, type Slot } from '../shared/calendar.js';
import { WAGE_MIN } from '../shared/careers.js';
import { greeted, onSquare } from '../shared/newyear.js';
import type { ClientMsg, ServerMsg } from '../shared/protocol.js';
import { OX, OY } from '../shared/world.js';
import type { Burst } from './bursts.js';
import { coins, jingle, thump } from './effects.js';
import { wait } from './newyear.js';
import type { Actor } from './render.js';
import type { Heading } from './sprites.js';
import type { Row } from './todo.js';

/** What this and the photographer need from the page. */
export interface Stage {
  hud: HTMLElement; touch: boolean; me: { x: number; y: number; table: number | null; car: number | null }; id(): string; others: Map<string, { bubble?: string; bubbleUntil: number }>; level(): number; working(): boolean; send(m: ClientMsg): void; here(): void; still(): void; toast(text: string): void; info(text: string): void;
  guide(name: string, x: number, y: number): void; taxi(): void; put(x: number, y: number): void; sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void;
}
const HEADS: Heading[] = [0, 6, 2, 4], SEEN = 85;
/** Somebody of the town who only stands there. */
export function stands(r: Resident, now: number, bubble?: string, hand?: number): Actor {
  const n = [...r.id].reduce((s, c) => s * 7 + c.charCodeAt(0), 0) % 4000, heading = HEADS[r.dir];
  return { id: r.id, name: r.name, outfit: { look: r.look }, x: r.x, y: r.y, anim: r.walks ? 'walk' : 'idle', frame: Math.floor((now + n) / (r.walks ? 140 : 400)) % 4, heading, angle: (heading * Math.PI) / 4, phase: r.walks ? (now / 900) % 1 : 0.3, speed: r.walks ? 1.3 : 0, blink: (now + n) % 3700 < 140, seat: null, atTable: false, mic: false, talking: !!bubble, bubble, hand };
}
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...inside: (string | Node)[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside); return e; };
const press = (cls: string, text: string | Node[], run: () => void) => { const b = make('button', cls, ...(typeof text === 'string' ? [text] : text)); b.type = 'button'; b.addEventListener('click', () => { b.blur(); run(); }); return b; };
/** What a good one brings somebody who has just begun. */
export const paysOf = (r: Role) => Math.round(r.min * WAGE_MIN[0]);
const CHAT = ['Каде е Серџо?', 'Ќе има ли снег?', 'Убаво е вечерва!', 'Ми замрзнаа рацете.', 'Доаѓа ли уште некој?', 'Кој ја носи баницата?', 'Да ни е среќна!'];

export class Evening {
  private box = make('dialog', 'panel'); private chip = press('btn', [make('b'), make('span')], () => this.open()); private go = press('btn', [make('b', '', 'На плоштадот!'), make('span')], () => { this.f.still(); this.f.send({ t: 'event', do: 'lift' }); });
  private off = 0; private counts = new Map<number, [number, number]>(); private mine = 0; private looked = 0; private told = new Set<string>(); private shown = ''; private drawn = 0; private came = false; private lifted = false;
  constructor(private f: Stage) {
    const { box, chip, go } = this; box.id = 'event'; box.setAttribute('aria-label', 'Што има вечерва'); document.body.append(box); box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    chip.id = 'event-chip'; chip.hidden = true; document.querySelector('#purse')!.after(chip); go.id = 'event-go'; go.hidden = true; f.hud.append(go);
  }
  /** The clock of the town, whatever this machine thinks. */
  get clock() { return Date.now() + this.off; }
  reset() { this.chip.hidden = this.go.hidden = true; this.box.close(); this.came = false; }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'event') return false; const e = m as EventTold;
    if ('put' in e) { this.lifted = true; this.f.put(...e.put); return true; } if ('did' in e) { this.did(...e.did); return true; }
    this.off = e.at - Date.now(); if (Math.abs(this.off) < 400) this.off = 0; this.counts = new Map(e.roles.map(([id, n, people]) => [id, [n, people]])); if (e.mine !== undefined) this.mine = e.mine; this.came = true; if (this.box.open) this.draw(); return true;
  }
  private did(id: string, r: number, i: number, x: number, y: number) {
    const role = ROLES[r], q = this.f.others.get(id), now = performance.now(); if (q && role.says) { q.bubble = role.says[i % role.says.length]; q.bubbleUntil = now + 2200; }
    this.f.burst({ kind: role.litter ? 'clap' : role.at ? 'clap' : 'heart', x, y, h: 1.7, at: now }); this.f.sound(role.at ? 'thump' : 'coins', role.at ? thump : coins, x, y, 0.3);
  }

  /** The one line in the list of things to do, while something is on. */
  row(): Row | null {
    const t = this.clock, e = eventAt(t); if (!e || !this.came) return null; const s = this.first(e, t), n = nextAt(e, t)[0];
    return { icon: 'spark', name: e.h.name, about: s ? s.role.name : n ? `Во ${hourOf(startsAt(e, n))}: ${n.role.name}` : e.h.about, tag: s ? `до ${hourOf(endsAt(e, s))}` : undefined, mine: true, run: () => this.open() };
  }
  /** What is most worth telling now: what I may do and ends first, pictures last. */
  private first(e: On, t: number): Slot | undefined { return openAt(e, t).filter((s) => s.role.need <= this.f.level() && (s.role.how !== 'photo' || s.role.id === 6 || !!sceneAt(t))).sort((a, b) => Number(a.role.how === 'photo' && a.role.id !== 6) - Number(b.role.how === 'photo' && b.role.id !== 6) || a.to - b.to)[0]; }

  /* ---------- several times a second ---------- */
  update(now: number) {
    if (now - this.looked < 250) return; this.looked = now; const t = this.clock, e = this.came ? eventAt(t) : null; if (!e) { if (!this.chip.hidden || !this.go.hidden) { this.chip.hidden = this.go.hidden = true; this.box.close(); } return; }
    const { me } = this.f, lift = liftAt(t) && !onSquare(me.x, me.y) && !this.lifted, m = e.midnight ?? 0; if (!liftAt(t)) this.lifted = false;
    this.announce(e, t); if (this.go.hidden === lift) this.go.hidden = !lift; if (lift) { this.go.lastElementChild!.textContent = t < m ? `Полноќ е за ${wait(m - t)}. Допри и таму си.` : 'Почна! Допри и таму си.'; if (this.box.open) this.box.close(); }
    const s = this.first(e, t), n = nextAt(e, t)[0], calm = m > t && liftAt(t), text = calm ? 'Сите на плоштадот' : s ? s.role.name : n ? n.role.name : e.h.name, small = calm ? `полноќ за ${wait(m - t)}` : s ? `уште ${wait((s.role.how === 'photo' && s.role.id !== 6 ? sceneAt(t)!.until : endsAt(e, s)) - t)}` : n ? `во ${hourOf(startsAt(e, n))}` : `до ${hourOf(e.end)}`, hide = lift || this.f.working(); if (this.chip.hidden !== hide) this.chip.hidden = hide;
    if (this.shown !== text + small) { this.shown = text + small; this.chip.firstElementChild!.textContent = text; this.chip.lastElementChild!.textContent = small; this.chip.setAttribute('aria-label', `${e.h.name}: ${text}, ${small}`); }
    if (this.box.open && now - this.drawn > 1000) this.tick(e, t);
  }
  /** Once when it begins, for everybody in town; whoever comes later hears what is on. */
  private announce(e: On, t: number) {
    const once = (key: string, run: () => void) => { const k = `${e.at} ${key}`; if (this.told.has(k)) return; this.told.add(k); run(); };
    once('hello', () => { for (const s of openAt(e, t)) this.told.add(`${e.at} ${s.role.id} ${s.from}`); this.f.info(e.h.hello); this.f.toast(e.h.hello); });
    for (const s of openAt(e, t)) once(`${s.role.id} ${s.from}`, () => { if (!s.role.news || s.role.need > this.f.level()) return; this.f.info(s.role.news); if (!this.f.working()) this.f.toast(s.role.news); this.chip.classList.remove('new'); void this.chip.offsetWidth; this.chip.classList.add('new'); });
    const m = e.midnight; if (m === undefined) return; if (liftAt(t) && t < m) once('two', () => { this.f.info('Уште малку до полноќ! Остави сѐ и дојди на плоштадот.'); this.f.sound('jingle', jingle, this.f.me.x, this.f.me.y, 0.3); });
    if (t >= m + 180_000 && t < m + 400_000) once('hugs', () => this.f.info('Среќно! Сега е време за гушкање.')); if (t >= m + 600_000 && t < m + 1_200_000) once('oro', () => this.f.info('Прво оро во годината, на плоштадот. Фати се!'));
  }

  /* ---------- the panel ---------- */
  open() { const e = eventAt(this.clock); if (!e) return; this.f.still(); this.draw(); if (!this.box.open) this.box.showModal(); }
  private draw() {
    const t = this.clock, e = eventAt(t); if (!e) return this.box.close(); this.drawn = performance.now(); const list = this.box.querySelector('.body'), top = list?.scrollTop ?? 0, body = make('div', 'body'), open = openAt(e, t).sort((a, b) => Number(a.role.need > this.f.level()) - Number(b.role.need > this.f.level()) || a.to - b.to), next = nextAt(e, t).slice(0, 4), done = e.midnight !== undefined && t < e.midnight;
    if (done) { const show = greeted({ at: 0, long: 0, year: 1 }, false), more = greeted({ at: 0, long: 0, year: 1 }, true); body.append(make('p', 'tip', make('b', '', `Полноќ за ${wait(e.midnight! - t)}`), make('span', '', `Биди на плоштадот: ${show.den} ден за секого, а ${more.den} со прскалка. Работата застанува во 23:57, никој не доцни.`))); }
    body.append(make('h3', '', open.length ? 'Сега можеш' : 'Сега има одмор'), ...open.map((s) => this.card(e, s, t)));
    if (next.length) body.append(make('h3', '', 'Потоа'), make('ul', 'next', ...next.map((s) => make('li', '', make('b', '', hourOf(startsAt(e, s))), make('span', '', s.role.name), ...(s.role.need > this.f.level() ? [make('small', '', `од ниво ${s.role.need}`)] : [])))));
    this.box.replaceChildren(make('header', '', make('h2', '', e.h.name), make('span', 'clock', hourOf(t))), body, press('btn', 'Затвори', () => this.box.close())); body.scrollTop = top;
  }
  /** Only the numbers, so that no button moves away under a finger. */
  private tick(e: On, t: number) { this.drawn = performance.now(); const tip = this.box.querySelector('.tip b'), clock = this.box.querySelector('.clock'); if (openAt(e, t).length !== this.box.querySelectorAll('.role').length || (tip && t >= e.midnight!)) return this.draw(); if (tip) tip.textContent = `Полноќ за ${wait(e.midnight! - t)}`; if (clock) clock.textContent = hourOf(t); }
  private card(e: On, s: Slot, t: number) {
    const { role } = s, shut = role.need > this.f.level(), [n, people] = this.counts.get(role.id) ?? [0, 0], from = startsAt(e, s), all = role.goal ? progress(role.goal, n, (t - from) / (endsAt(e, s) - from)) : 0, did = !!(this.mine & (1 << role.id)), card = make('section', `role${shut ? ' shut' : ''}`);
    const pay = role.how === 'work' ? `плата +${Math.round((role.bonus ?? 0) * 100)} %` : `${paysOf(role)} ден`; card.append(make('div', 'top', make('b', '', `${did ? '✓ ' : ''}${role.name}`), make('strong', '', pay)), make('p', '', role.about), make('small', '', `${role.where} · до ${hourOf(endsAt(e, s))}`));
    if (role.goal) { const bar = make('i', 'fill'); bar.style.setProperty('--full', `${Math.round((all / role.goal) * 100)}%`); card.append(bar, make('small', '', all >= role.goal ? `Доволно се: ${role.goal} ${role.unit}. Може и повеќе!` : `Сите заедно: ${all} од ${role.goal} ${role.unit}${people ? ` · ${people === 1 ? 'помага 1' : `помагаат ${people}`}` : ''}`)); }
    else if (role.id === 9) { const now = sceneAt(t); card.append(make('small', '', now ? 'Сега! Отвори го фотоапаратот.' : 'Огномет има на секој половина час.')); }
    if (shut) card.append(make('small', 'need', `Се отвора на ниво ${role.need}`)); else card.append(press('btn go', role.how === 'round' ? 'Помогни' : role.id === 6 ? 'Ќе сликам јас' : 'Оди таму', () => { this.box.close(); this.help(role); })); return card;
  }
  private help(role: Role) {
    const { f } = this; f.still(); if (role.how === 'round' || role.id === 6) { if (f.me.table !== null || f.me.car !== null) return f.toast(f.me.car !== null ? 'Прво излези од колата' : 'Прво стани'); f.here(); return f.send({ t: 'event', do: 'take', r: role.id }); }
    if (role.c === 'taxi') return f.taxi(); if (role.spot) f.guide(role.how === 'photo' ? 'местото за слика' : 'кујната во Пролет', role.spot[0] + OX, role.spot[1] + OY);
  }

  /* ---------- the people on the square ---------- */
  dress(actors: Actor[], now: number, smiling = '') {
    const { me } = this.f, t = this.clock; if (!onSquare(me.x, me.y, SEEN)) return; const row = Math.floor(t / 9000);
    crowdAt(t).forEach((r, i, l) => { const posed = smiling && Math.abs(r.y - OY - GROUP[1]) < 0.1; actors.push(stands(r, now, posed ? smiling : row % l.length === i && t % 9000 < 3200 ? CHAT[row % CHAT.length] : undefined)); });
  }
}
