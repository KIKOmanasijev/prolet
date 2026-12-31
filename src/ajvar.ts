/** Ајвар for me: the green market with its sellers, the stoves in town on the flat map, and the panel with the three small pieces of work. The server decides; this looks good meanwhile. */
import './ajvar.css';
import { A_DAY, AGAIN, GOOD, HANDS, JARS, KIT, LEAVES, missing, PEEL, PEELS, PLACES, PRICE, REACH, RESTS, ROAST, SIZE, SKINS, spotFor, STAGES, STIR, TIRES, WOOD, type AjvarAsk, type AjvarTold, type MineTold, type PotTold } from '../shared/ajvar.js';
import { ITEMS, STALLS, type ItemId } from '../shared/bag.js';
import { autumn, BEDS, BUYER, COUNTER, FIRST, from, MARKET_GATE, MARKET_STALLS, PEPPERS, priceNow, type MarketStall } from '../shared/market.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import { OX, OY, type World } from '../shared/world.js';
import type { Choice } from './ask.js';
import { stands } from './events.js';
import { itemIcon } from './items.js';
import { sour, ting, tssss } from './kitchen-art.js';
import type { Actor } from './render.js';
import type { Row } from './todo.js';
import { buzz, make, push, sheet, type Make } from './trade.js';

export interface Yard {
  touch: boolean; world: World; me: { x: number; y: number; table: number | null; car: number | null }; id(): string; others: Map<string, Player>; /** which way I look: 0 south, π/2 east */ look(): number; /** nothing else to do and both hands free */ free(): boolean; has(id: ItemId): number; coins(): number; /** has a place of their own */ owner(): boolean;
  send(m: ClientMsg): void; /** my position, exactly */ here(): void; still(): void; toast(text: string): void; guide(name: string, x: number, y: number): void; sound(name: string, make: Make, loud: number): void; /** to the 3D picture, once it is there */ shows(pots: PotTold[]): void;
}
/** Who sells there, all invented; by MARKET_STALLS. */
const SELLERS: { name: string; look: Player['look']; says: string }[] = [
  { name: 'Тетка Рада', look: [1, 5, 1, 2, 1, 0, 0, 1], says: 'Пиперки за ајвар, месести!' }, { name: 'Чичко Мирко', look: [1, 4, 5, 3, 0, 1, 0, 0], says: 'Пробај па купи!' },
  { name: 'Стојна', look: [0, 1, 6, 6, 2, 0, 0, 1], says: 'Сирењето е од утрово.' }, { name: 'Тетка Љуба', look: [2, 5, 5, 8, 0, 0, 0, 1], says: 'Сè за зимница!' },
  { name: 'Горан', look: [1, 0, 0, 0, 1, 1, 0, 0], says: 'Откупувам домашен ајвар!' }, { name: 'Весна', look: [0, 1, 2, 7, 1, 0, 0, 1], says: 'Топли ѓевреци!' },
  { name: 'Кире', look: [2, 0, 1, 2, 2, 0, 0, 0], says: 'Цвеќе за некого?' }, { name: 'Дедо Ристо', look: [1, 4, 6, 9, 0, 1, 0, 0], says: 'Има од сè по малку.' },
];
const APRON = '#b3301a', NOW = ['Земи ја пиперката кога ќе поцрне', 'Тргни ја кората со прст', 'Мешај! Ако никој не меша, загорува'], ROOFS: Record<number, string> = { 5: '#2f8a4a', 6: '#d9822b', 7: '#3f7fc4', 8: '#b3303c', 9: '#c79a2e', 10: '#c2558a', 11: '#6b5aa8', 12: '#a82a1c' };
export const roofOf = (v: number) => ROOFS[v] ?? '#2f8a4a';

export class Ajvar {
  readonly pots = new Map<number, PotTold>(); private mine: { i: number; ready: number[]; tired: number; out: boolean; at: number } | null = null; private day = 0;
  private box = make('section', 'panel'); private title = make('h2'); private pack: HTMLButtonElement; private sure = 0; private bar = make('div', 'bar'); private cv = make('canvas'); private word = make('p', 'word'); private who = make('p', 'who'); private act: HTMLButtonElement; private wood: HTMLButtonElement; private side = make('div', 'side'); private play = make('div', 'play'); private made = make('div', 'made');
  private stage = -1; private skins = 0; private off_: { a: number; at: number }[] = []; private peeledAt = 0; private stirs = false; private woodAt = -1e9; private turn = 0; private last = 0; private puffs: { i: number; at: number; good: boolean }[] = []; private looked = 0; private place = false; private calm = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(hud: HTMLElement, private f: Yard) {
    const { box, play, side } = this; box.id = 'ajvar'; box.hidden = true; box.setAttribute('role', 'dialog'); this.pack = push('small', () => this.packs(), 'Спакувај'); const quit = push('small', () => this.leaves(), 'Тргни се');
    this.act = push('act', () => this.does(true)); this.act.addEventListener('contextmenu', (e) => e.preventDefault()); this.wood = push('wood', () => this.fire(), 'Додај дрва', ...(f.touch ? [] : [make('kbd', '', 'Q')]));
    for (const e of ['pointerup', 'pointercancel', 'pointerleave'] as const) { this.act.addEventListener(e, () => this.does(false)); this.cv.addEventListener(e, () => this.does(false)); }
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.stage === STIR) this.does(true); else this.touches(e); }); this.cv.addEventListener('pointermove', (e) => { if (this.stage === PEEL && (e.buttons || e.pressure > 0)) this.touches(e); });
    this.bar.setAttribute('role', 'progressbar'); this.word.setAttribute('aria-live', 'polite'); side.append(this.bar, this.word, this.act, this.wood, this.who); play.append(this.cv, side); box.append(make('header', 'top', this.title, this.pack, quit), play, this.made); hud.append(box);
    const key = (e: KeyboardEvent, down: boolean) => {
      if (box.hidden || e.ctrlKey || e.metaKey || e.altKey || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement || document.querySelector('dialog[open]')) return; const what = e.code === 'KeyE' || e.code === 'Space' ? 'act' : e.code === 'KeyQ' ? 'wood' : e.code === 'Escape' ? 'off' : ''; if (!what) return;
      e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (what === 'act') this.does(down); else if (!down) return; else if (what === 'wood') this.fire(); else this.leaves();
    };
    window.addEventListener('keydown', (e) => key(e, true), true); window.addEventListener('keyup', (e) => key(e, false), true); window.addEventListener('blur', () => this.does(false));
  }
  get open() { return !this.box.hidden; }
  private ask(m: AjvarAsk) { this.f.send({ t: 'ajvar', ...m }); }
  reset() { this.pots.clear(); this.shut(); this.f.shows([]); }
  private shut() { this.box.hidden = true; this.mine = null; this.stage = -1; this.stirs = false; }

  /* ---------- the server ---------- */
  take(m: ServerMsg): boolean {
    if (m.t !== 'ajvar') return false; const a: AjvarTold = m;
    if (a.pots) { this.pots.clear(); for (const p of a.pots) this.pots.set(p.i, p); } if (a.pot) this.pots.set(a.pot.i, a.pot); if (a.gone !== undefined) this.pots.delete(a.gone); if (a.pots || a.pot || a.gone !== undefined) this.f.shows([...this.pots.values()]);
    if (a.day !== undefined) this.day = a.day; if (a.took) { this.puffs.push({ i: a.took[0], at: performance.now(), good: a.took[1] }); if (a.took[1]) this.f.sound('ajvar', tssss, 0.1); else { this.f.sound('ajvar', sour, 0.12); buzz(60); } }
    if (a.mine !== undefined) this.my(a.mine); if (a.made) this.ends(a.made); if (this.open && this.mine) this.draw(); return true;
  }
  private my(m: MineTold | null) {
    if (!m) { if (!this.made.childElementCount) this.shut(); else this.mine = null; return; } const now = performance.now(), fresh = this.mine?.i !== m.i;
    this.mine = { i: m.i, ready: m.tray?.map((r) => now + r) ?? [], tired: m.tired ?? 0, out: !!m.out, at: now }; if (m.out) this.stirs = false; if (fresh || this.box.hidden) { this.made.replaceChildren(); this.play.hidden = false; this.stage = -1; this.box.hidden = false; }
  }
  private ends(d: { n: number; all: number; who: string[] }) {
    this.stirs = false; this.mine = null; this.stage = -1; this.box.hidden = false; this.play.hidden = this.pack.hidden = true; this.title.textContent = 'Ајварот е готов!'; this.f.sound('ajvar', ting, 0.4); buzz(120);
    const pic = itemIcon('ajvar'), cv = make('canvas'); cv.width = pic.width; cv.height = pic.height; cv.getContext('2d')!.drawImage(pic, 0, 0);
    const go = push('go', () => { this.close(); this.f.guide('Зелен пазар', MARKET_GATE.x, MARKET_GATE.y); }, 'Однеси ги на пазар');
    this.made.replaceChildren(cv, make('strong', '', d.n ? `${d.n} ${d.n % 10 === 1 && d.n !== 11 ? 'тегла' : 'тегли'} за тебе` : 'Овојпат без тегла'), make('p', '', d.who.length > 1 ? `Заедно: ${d.who.join(', ')}. Вкупно ${d.all} тегли.` : `Со друштво оди побрзо и излегуваат повеќе тегли.`), make('p', 'small', `Јади, подари, или продај на Зелениот пазар за ${PRICE} ден теглата.`), make('div', 'row', push('', () => this.close(), 'Во ред'), ...(d.n ? [go] : [])));
  }
  private close() { this.made.replaceChildren(); this.shut(); }
  private leaves() { if (this.mine) this.ask({ do: 'off' }); this.close(); }
  private packs() { const now = performance.now(); if (now > this.sure) { this.sure = now + 3000; this.pack.textContent = 'Сигурно?'; setTimeout(() => { this.pack.textContent = 'Спакувај'; }, 3000); return; } this.sure = 0; this.ask({ do: 'pack' }); }

  /* ---------- where it is ---------- */
  private near(r = REACH) { const { me } = this.f; let best: PotTold | null = null; for (const p of this.pots.values()) { const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < r) { r = d; best = p; } } return best; }
  /** What E does: at a stove, or with everything for ајвар in the bag and free ground around. */
  use() {
    const { f } = this, { me } = f; if (this.open) return { label: 'Ајвар', tap: null, x: me.x, y: me.y, hint: false, run: () => {} }; if (me.table !== null || me.car !== null || !f.free()) return null; const p = this.near(); if (!p) return null;
    const own = p.w === f.id(); return { label: p.h.length >= HANDS ? 'Тука има доволно раце' : own ? 'Продолжи со ајварот' : `Помогни: ајвар на ${p.n}`, tap: p.h.length >= HANDS ? null : own ? 'Ајвар' : 'Помогни', x: p.x, y: p.y - 1.5, hint: true, run: () => { f.still(); f.here(); this.ask({ do: 'join', i: p.i }); } };
  }
  /** After everything else: put the stove down here. */
  begins() {
    const { f } = this, { me } = f, now = performance.now(); if (this.open || me.table !== null || me.car !== null || !f.free() || missing((k) => f.has(k)).length || [...this.pots.values()].some((p) => p.w === f.id())) return null;
    if (now - this.looked > 400) { this.looked = now; this.place = !!spotFor(f.world, me, f.look(), [...this.pots.values()]); } return this.place ? { label: 'Направи ајвар тука', tap: 'Направи ајвар', x: me.x, y: me.y - 1.6, hint: true, run: () => this.starts() } : null;
  }
  /** From the bag, or with E. */
  starts() {
    const { f } = this, lack = missing((k) => f.has(k)); if (lack.length) { const what = lack.map((k) => ITEMS[k].name.toLowerCase()).join(', '); return f.toast(`За ајвар ти треба уште: ${what}. Има на Зелениот пазар`); }
    if (f.me.car !== null || f.me.table !== null) return f.toast(f.me.car !== null ? 'Прво излези од колата' : 'Прво стани'); f.still(); f.here(); this.ask({ do: 'put', i: f.look() });
  }
  /** More for the counter of a stall, below what it sells; see shop() in main.ts. */
  more(v: number): Choice[] {
    const { f } = this, out: Choice[] = [], lack = missing((k) => f.has(k)), now = Date.now();
    if (v === FIRST || v === FIRST + 3) { const den = lack.reduce((s, k) => s + this.price(k, now), 0); out.push(lack.length ? { text: 'Сè за ајвар', note: `${lack.length === KIT.length ? 'за еден шпорет' : `уште ${lack.map((k) => ITEMS[k].name.toLowerCase()).join(', ')}`}: ${den} ден`, icon: itemIcon('ajvar'), run: () => { f.here(); this.ask({ do: 'kit' }); } } : { text: 'Сè за ајвар ✓', note: 'Стави го шпоретот надвор од пазарот', icon: itemIcon('ajvar'), run: () => f.toast('Излези од пазарот, најди слободно место и притисни „Направи ајвар“') }); }
    if (v === BUYER) {
      const n = Math.min(f.has('ajvar'), A_DAY - this.day); out.push({ text: 'Продај тегла', note: `${PRICE} ден`, icon: itemIcon('ajvar'), stay: true, run: () => { f.here(); this.ask({ do: 'sell', i: 1 }); } });
      if (n > 1) out.push({ text: `Продај ${n} тегли`, note: `${n * PRICE} ден`, icon: itemIcon('ajvar'), run: () => { f.here(); this.ask({ do: 'sell', i: n }); } }); if (n > 0 && f.owner()) out.push({ text: 'За твојот дуќан', note: 'Ајварот оди на полиците', icon: itemIcon('jars'), run: () => { f.here(); this.ask({ do: 'stock', i: n }); } });
    }
    return out;
  }
  /** What the counter says first. */
  says(v: number) { if (v === FIRST && autumn(Date.now())) return ` Есен е: гајба пиперки за ${PEPPERS.autumn} ден!`; return v === BUYER ? ` Денес донесе ${this.day} од ${A_DAY} тегли.` : ''; }
  private price(id: ItemId, clock: number) { for (const s of STALLS) for (const [k, den] of s.sells) if (k === id) return priceNow(id, den, clock); return 0; }
  /** For the list of what to do in town. */
  row(): Row { const ready = !missing((k) => this.f.has(k)).length; return { icon: 'pan', name: 'Ајвар', about: ready ? 'Имаш сè. Стави го шпоретот каде сакаш' : 'Купи пиперки на Зелениот пазар и свари со друштво', tag: `${JARS.own} тегли и повеќе`, run: () => (ready ? this.f.toast('Излези надвор, најди слободно место и притисни „Направи ајвар“') : this.f.guide('Зелен пазар', MARKET_GATE.x, MARKET_GATE.y)) }; }

  /* ---------- the work ---------- */
  private does(down: boolean) {
    const p = this.mine && this.pots.get(this.mine.i); if (!p || !this.mine) { this.stirs = false; return; } const now = performance.now();
    if (p.s === STIR) { if (down === this.stirs) return; if (down && (this.mine.out || (p.by && p.by !== this.f.id()))) return; this.stirs = down; this.ask({ do: down ? 'stir' : 'rest' }); return; }
    if (!down) return; if (p.s === PEEL) return this.strip(this.off_.length); let best = -1, at = Infinity; this.mine.ready.forEach((r, i) => { if (r <= now && r < at) { at = r; best = i; } }); if (best >= 0) this.lift(best); else this.f.sound('ajvar', sour, 0.04);
  }
  private lift(i: number) { const m = this.mine; if (!m || m.ready[i] > performance.now()) return; m.ready[i] = Infinity; this.ask({ do: 'take', i }); }
  private strip(i: number) { const now = performance.now(); if (i >= SKINS || this.off_.some((o) => o.a === i) || (this.off_.at(-1) && now - this.off_.at(-1)!.at < 90)) return; this.off_.push({ a: i, at: now }); this.f.sound('ajvar', tssss, 0.035); }
  private touches(e: PointerEvent) {
    const b = this.cv.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * 200, y = ((e.clientY - b.top) / b.height) * 200;
    if (this.stage === ROAST) { if (e.type === 'pointerdown') this.lift((x > 100 ? 1 : 0) + (y > 100 ? 2 : 0)); } else if (this.stage === PEEL && x > 40 && x < 160 && y > 30 && y < 180) { const i = Math.floor((y - 30) / 30); for (const k of [i, i - 1, i + 1]) if (k >= 0 && k < SKINS && !this.off_.some((o) => o.a === k)) return this.strip(k); }
  }
  private fire() { const now = performance.now(), p = this.mine && this.pots.get(this.mine.i); if (!p || p.s !== STIR || this.stirs || now - this.woodAt < WOOD.every * 1000) return; this.woodAt = now; this.ask({ do: 'wood' }); this.f.sound('ajvar', tssss, 0.08); }

  private draw() {
    const m = this.mine, p = m && this.pots.get(m.i); if (!p || !m) return; const { f } = this, me = f.id(), touch = f.touch;
    if (this.stage !== p.s) { if (this.stage >= 0) { f.sound('ajvar', ting, 0.25); buzz(40); } this.stage = p.s; this.off_ = []; this.stirs = false; this.wood.hidden = p.s !== STIR; this.cv.setAttribute('aria-label', STAGES[p.s]); this.box.dataset.stage = String(p.s); }
    this.title.textContent = `${STAGES[p.s]} · ${p.s + 1} од ${STAGES.length}`; this.pack.hidden = p.w !== me; this.bar.style.setProperty('--full', `${Math.round(p.p * 100)}%`); this.bar.setAttribute('aria-valuenow', String(Math.round(p.p * 100)));
    const name = (id: string) => f.others.get(id)?.name ?? 'некој', busy = p.by && p.by !== me ? name(p.by) : '', word = p.s !== STIR ? NOW[p.s] : m.out ? 'Раката ти се измори. Одмори малку' : busy ? `Меша ${busy}. Ти додавај дрва` : this.stirs ? 'Така, полека…' : p.b > 0.35 ? 'Загорува! Мешај!' : NOW[STIR]; if (this.word.textContent !== word) this.word.textContent = word; this.word.classList.toggle('bad', p.s === STIR && !p.by && p.b > 0.35);
    const text = p.s === ROAST ? 'Земи' : p.s === PEEL ? 'Лупи' : busy ? `Меша ${busy}` : m.out ? 'Одмор…' : touch ? 'Држи и мешај' : 'Држи и мешај'; if (this.act.dataset.text !== text) { this.act.dataset.text = text; this.act.replaceChildren(text, ...(touch ? [] : [make('kbd', '', 'E')])); } this.act.disabled = p.s === STIR && (!!busy || m.out);
    this.wood.disabled = this.stirs; const others = p.h.filter((id) => id !== me).map(name), who = others.length ? `Со тебе: ${others.join(', ')}` : 'Викни некого: со друштво има повеќе тегли'; if (this.who.textContent !== who) this.who.textContent = who + (p.l ? ` · загорени: ${p.l}` : '');
  }

  /** Every picture. */
  dress(actors: Actor[], now: number) {
    const { me } = this.f; this.sellers(actors, now); const at = new Map<string, PotTold>(); for (const p of this.pots.values()) for (const id of p.h) at.set(id, p);
    if (at.size) for (const a of actors) { const p = at.get(a.id); if (!p || a.seat || (a.speed ?? 0) > 0.4) continue; const to = Math.atan2(p.x - a.x, p.y - a.y); Object.assign(a, { anim: 'work', frame: Math.floor(now / 160) % 4, angle: to, heading: (Math.round(to / (Math.PI / 4)) + 8) % 8, hand: undefined }); a.outfit = { ...a.outfit, apron: APRON }; }
    if (!this.open) return; const m = this.mine, p = m && this.pots.get(m.i); if (!m || !p) { if (!this.made.childElementCount) this.shut(); return; }
    if (Math.hypot(p.x - me.x, p.y - me.y) > LEAVES || me.table !== null || me.car !== null) return this.leaves(); const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.frame(p, now, dt);
  }
  private sellers(actors: Actor[], now: number) {
    const { me } = this.f; if (Math.hypot(MARKET_GATE.x - me.x, MARKET_GATE.y - me.y) > 65) return; const k = Math.floor(now / 6000);
    MARKET_STALLS.forEach((s, i) => { const [x, y] = from(s, 0.1, -1.05), q = SELLERS[i], near = Math.hypot(x + OX - me.x, y + OY - me.y) < 8, a = ((s.a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); actors.push({ ...stands({ id: `market-${i}`, name: q.name, look: q.look, x: x + OX, y: y + OY, dir: 0 } as Parameters<typeof stands>[0], now, near && k % 4 === i % 4 ? q.says : undefined), npc: true, angle: a, heading: (Math.round(a / (Math.PI / 4)) % 8) as Actor['heading'], outfit: { look: q.look, apron: roofOf(s.v) } }); });
  }
  /** Nobody walks through a stove. */
  keep() { const { me } = this.f; if (me.car !== null || me.table !== null) return; for (const p of this.pots.values()) { const d = Math.hypot(me.x - p.x, me.y - p.y); if (d < SIZE + 0.25 && d > 0.01) { const k = (SIZE + 0.26) / d, x = p.x + (me.x - p.x) * k, y = p.y + (me.y - p.y) * k; me.x = x; me.y = y; } } }

  private frame(p: PotTold, now: number, dt: number) {
    const m = this.mine!, c = sheet(this.cv); this.draw(); if (!c) return; const calm = this.calm.matches;
    if (p.s === ROAST) return this.roasts(c, m.ready, now, calm); if (p.s === PEEL) return this.peels(c, now, calm);
    const mine = p.by === this.f.id(); if (mine !== this.stirs && now - m.at > 1200) this.stirs = mine; m.tired = Math.max(0, Math.min(1, m.tired + (mine ? dt / TIRES : -dt / RESTS))); if (p.by) this.turn += dt * 3.4;
    if (m.out && m.tired < AGAIN * 0.8) m.out = false; const left = Math.max(0, WOOD.every - (now - this.woodAt) / 1000); this.wood.style.setProperty('--full', `${Math.round((1 - left / WOOD.every) * 100)}%`); this.wood.classList.toggle('waits', left > 0); this.act.style.setProperty('--tired', `${Math.round(m.tired * 100)}%`); this.stirring(c, p, now, calm);
  }
  /** One pepper, lying; `k`: 0 raw, 1 ready, 2 burnt. */
  private pepper(c: CanvasRenderingContext2D, k: number, seed: number) {
    const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t)))).join()})`, body = k < 1 ? mix([226, 44, 38], [150, 40, 28], k) : mix([110, 36, 26], [28, 20, 20], k - 1);
    c.fillStyle = body; c.beginPath(); c.moveTo(-32, -7); c.bezierCurveTo(-34, -24, -8, -25, 6, -18); c.bezierCurveTo(24, -12, 38, -4, 40, 6); c.bezierCurveTo(26, 14, 8, 22, -10, 20); c.bezierCurveTo(-28, 19, -34, 8, -32, -7); c.fill(); c.strokeStyle = 'rgba(40,8,8,.55)'; c.lineWidth = 2.5; c.stroke();
    if (k > 0.35) { c.fillStyle = `rgba(22,14,14,${Math.min(0.92, (k - 0.35) * 1.3)})`; for (let i = 0; i < 7; i++) { const a = seed * 3.1 + i * 2.4, r = 6 + ((i * 5) % 3) * 6; c.beginPath(); c.ellipse(Math.cos(a) * r * 1.6 + 1, Math.sin(a) * r * 0.72, 4 + Math.min(1, k) * 5, 3 + Math.min(1, k) * 3, a, 0, 7); c.fill(); } } else { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-10, -11, 13, 3.4, -0.1, 0, 7); c.fill(); }
    c.fillStyle = k > 1.4 ? '#2a2a20' : '#3f8a3c'; c.beginPath(); c.ellipse(-32, -1, 6, 9, 0, 0, 7); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 5; c.beginPath(); c.moveTo(-34, -2); c.quadraticCurveTo(-44, -4, -46, -12); c.stroke();
  }
  private roasts(c: CanvasRenderingContext2D, ready: number[], now: number, calm: boolean) {
    c.fillStyle = '#2b2d33'; c.beginPath(); c.roundRect(3, 3, 194, 194, 18); c.fill(); const g = c.createRadialGradient(100, 100, 10, 100, 100, 110); g.addColorStop(0, `rgba(255,110,30,${calm ? 0.3 : 0.28 + 0.08 * Math.sin(now / 190)})`); g.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = g; c.fillRect(3, 3, 194, 194); c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 2; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(12, i * 25); c.lineTo(188, i * 25); c.stroke(); }
    this.puffs = this.puffs.filter((q) => now - q.at < 700);
    for (let i = 0; i < PLACES; i++) {
      const x = i % 2 ? 149 : 51, y = i > 1 ? 149 : 51, r = ready[i], late = now - r; c.save(); c.translate(x, y); const puff = this.puffs.find((q) => q.i === i);
      if (Number.isFinite(r)) {
        const k = late < 0 ? Math.max(0, 1 + late / 5000) : 1 + Math.min(1, late / GOOD); if (late >= 0 && late < GOOD) { c.strokeStyle = '#7df08f'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - late / GOOD)); c.stroke(); if (!calm) c.scale(1 + 0.05 * Math.sin(now / 70), 1 + 0.05 * Math.sin(now / 70)); }
        c.rotate(((i * 1.7) % 1) * 0.7 - 0.35); if (late < -4800) c.globalAlpha = Math.max(0.2, 1 - (-late - 4800) / 900); this.pepper(c, k, i + 1); if (late > GOOD * 0.8 && !calm) { c.rotate(-(((i * 1.7) % 1) * 0.7 - 0.35)); c.globalAlpha = 0.4; c.fillStyle = '#c9c4be'; for (let q = 0; q < 3; q++) { const t = (now / 900 + q / 3) % 1; c.beginPath(); c.arc((q - 1) * 9, -14 - t * 28, 5 + t * 7, 0, 7); c.fill(); } }
      }
      c.restore(); if (puff) { const t = (now - puff.at) / 700; c.globalAlpha = 1 - t; c.fillStyle = puff.good ? '#7df08f' : '#ff9a8a'; c.font = "700 26px 'Rubik Variable', sans-serif"; c.textAlign = 'center'; c.fillText(puff.good ? '+1' : 'изгоре', x, y - 6 - t * 26); c.globalAlpha = 1; }
    }
  }
  private peels(c: CanvasRenderingContext2D, now: number, calm: boolean) {
    const whole = this.off_.length >= SKINS && now - this.off_.at(-1)!.at > 180 && now - this.peeledAt >= PEELS + 40; if (whole) { this.peeledAt = now; this.ask({ do: 'peel' }); this.off_ = []; this.skins++; this.f.sound('ajvar', ting, 0.08); }
    c.fillStyle = '#c99a62'; c.beginPath(); c.roundRect(6, 8, 188, 184, 20); c.fill(); c.strokeStyle = 'rgba(110,66,30,.35)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(14, 34 + i * 33); c.quadraticCurveTo(100, 26 + i * 33 + (i % 2) * 14, 186, 36 + i * 33); c.stroke(); }
    const path = () => { c.beginPath(); c.moveTo(100, 30); c.bezierCurveTo(150, 24, 160, 62, 150, 98); c.bezierCurveTo(142, 134, 122, 176, 100, 180); c.bezierCurveTo(78, 176, 58, 134, 50, 98); c.bezierCurveTo(40, 62, 50, 24, 100, 30); };
    c.fillStyle = '#e23a22'; path(); c.fill(); c.fillStyle = 'rgba(255,190,150,.45)'; c.beginPath(); c.ellipse(80, 78, 9, 30, 0.12, 0, 7); c.fill(); c.save(); path(); c.clip();
    for (let i = 0; i < SKINS; i++) { if (this.off_.some((o) => o.a === i)) continue; const y = 28 + i * 31; c.fillStyle = ['#2a1a18', '#33201b', '#241614'][(i + this.skins) % 3]; c.beginPath(); c.moveTo(30, y); for (let q = 0; q <= 10; q++) c.lineTo(30 + q * 14, y + (q % 2 ? 3 : -2)); for (let q = 10; q >= 0; q--) c.lineTo(30 + q * 14, y + 32 + (q % 2 ? -3 : 2)); c.fill(); c.fillStyle = 'rgba(150,50,36,.6)'; for (let q = 0; q < 4; q++) { c.beginPath(); c.ellipse(62 + q * 25, y + 10 + ((q * 7 + i) % 3) * 5, 6, 3, q, 0, 7); c.fill(); } }
    c.restore(); c.strokeStyle = 'rgba(50,14,10,.7)'; c.lineWidth = 3; path(); c.stroke(); c.fillStyle = '#3f8a3c'; c.beginPath(); c.ellipse(100, 30, 22, 9, 0, 0, 7); c.fill(); c.strokeStyle = '#3f8a3c'; c.lineWidth = 9; c.beginPath(); c.moveTo(100, 28); c.quadraticCurveTo(100, 14, 112, 10); c.stroke();
    if (!calm) for (const o of this.off_) { const t = (now - o.at) / 420; if (t > 1) continue; c.save(); c.globalAlpha = 1 - t; c.translate(100 + (o.a % 2 ? 1 : -1) * t * 70, 44 + o.a * 31 + t * t * 30); c.rotate(t * (o.a % 2 ? 1.4 : -1.4)); c.fillStyle = '#2a1a18'; c.beginPath(); c.roundRect(-46, -13, 92, 26, 9); c.fill(); c.restore(); }
  }
  private stirring(c: CanvasRenderingContext2D, p: PotTold, now: number, calm: boolean) {
    const t = this.turn, hot = p.f ? 1 : 0.5; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, k = calm ? 0.5 : 0.5 + 0.5 * Math.sin(now / 90 + i * 2.1), r = 88 + (5 + 8 * k) * hot; c.fillStyle = i % 2 ? 'rgba(255,150,40,.85)' : 'rgba(255,90,30,.85)'; c.beginPath(); c.arc(100 + Math.cos(a) * r * 0.97, 100 + Math.sin(a) * r * 0.97, 7 + 4 * hot, 0, 7); c.fill(); }
    c.fillStyle = '#3a3f49'; c.beginPath(); c.arc(100, 100, 89, 0, 7); c.fill(); c.strokeStyle = '#7b8492'; c.lineWidth = 5; c.stroke(); const g = c.createRadialGradient(100, 100, 12, 100, 100, 80), b = p.b; g.addColorStop(0, '#d8401f'); g.addColorStop(0.7, `rgb(${Math.round(200 - b * 90)},${Math.round(50 - b * 14)},${Math.round(26)})`); g.addColorStop(1, `rgb(${Math.round(176 - b * 146)},${Math.round(40 - b * 22)},${Math.round(24 - b * 6)})`); c.fillStyle = g; c.beginPath(); c.arc(100, 100, 78, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,170,110,.4)'; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(100, 100, 22 + i * 19, t + i * 1.2, t + i * 1.2 + 2.4); c.stroke(); } c.fillStyle = 'rgba(255,205,120,.75)'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * 0.55, r = 14 + ((i * 29) % 56); c.beginPath(); c.arc(100 + Math.cos(a) * r, 100 + Math.sin(a) * r, 2.6, 0, 7); c.fill(); }
    const x = 100 + Math.cos(t) * 42, y = 100 + Math.sin(t) * 42; c.strokeStyle = '#5f3c1e'; c.lineWidth = 15; c.beginPath(); c.moveTo(x, y); c.lineTo(188, 12); c.stroke(); c.strokeStyle = '#b98148'; c.lineWidth = 10; c.stroke(); c.fillStyle = '#b98148'; c.beginPath(); c.ellipse(x, y, 17, 12, t, 0, 7); c.fill();
    if (b > 0.3 && !calm) { c.fillStyle = `rgba(210,205,200,${(b - 0.3) * 0.8})`; for (let i = 0; i < 5; i++) { const q = (now / 1100 + i / 5) % 1; c.beginPath(); c.arc(50 + i * 25, 96 - q * 70, 8 + q * 14, 0, 7); c.fill(); } }
    if (b > 0.03) { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 8; c.beginPath(); c.arc(100, 100, 94, -Math.PI / 2, Math.PI * 1.5); c.stroke(); c.strokeStyle = b > 0.6 ? '#ff5f52' : '#ffb45a'; c.lineWidth = 6; c.beginPath(); c.arc(100, 100, 94, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, b)); c.stroke(); }
  }

  /** On the flat map, under the people: the stalls, and every stove. `tile`: pixels to a metre. */
  under(c: CanvasRenderingContext2D, tile: number) {
    const { me } = this.f; c.save(); c.scale(tile, tile); c.lineJoin = 'round';
    if (Math.hypot(me.x - MARKET_GATE.x, me.y - MARKET_GATE.y) < 75) { for (const s of MARKET_STALLS) this.stall(c, s); for (const [x, y] of BEDS) { c.fillStyle = '#8a8478'; c.beginPath(); c.arc(x + OX, y + OY, 0.95, 0, 7); c.fill(); c.fillStyle = '#3f8a45'; c.beginPath(); c.arc(x + OX, y + OY, 0.8, 0, 7); c.fill(); c.fillStyle = '#5aa84e'; c.beginPath(); c.arc(x + OX - 0.2, y + OY - 0.2, 0.45, 0, 7); c.fill(); } }
    const now = performance.now(); for (const p of this.pots.values()) if (Math.hypot(p.x - me.x, p.y - me.y) < 60) this.stove(c, p, now); c.restore();
  }
  private stall(c: CanvasRenderingContext2D, s: MarketStall) {
    const { w } = COUNTER, roof = roofOf(s.v); c.save(); c.translate(s.x + OX, s.y + OY); c.rotate(-s.a); c.fillStyle = 'rgba(18,14,34,.28)'; c.fillRect(-w - 0.15, -2.1, w * 2 + 0.5, 2.85);
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fbf6ea' : roof; c.fillRect(-w - 0.25 + (i * (w * 2 + 0.5)) / 8, -2.3, (w * 2 + 0.5) / 8 + 0.01, 0.95); } c.strokeStyle = '#1c1420'; c.lineWidth = 0.07; c.strokeRect(-w - 0.25, -2.3, w * 2 + 0.5, 0.95);
    c.fillStyle = '#a4743f'; c.fillRect(-w, -0.45, w * 2, 0.9); c.strokeRect(-w, -0.45, w * 2, 0.9); const sells = STALLS[s.v].sells; c.imageSmoothingEnabled = false; const n = Math.max(3, sells.length); for (let i = 0; i < n; i++) { const im = itemIcon(sells[i % sells.length][0]), x = -w + ((i + 0.5) * w * 2) / n; c.save(); c.translate(x, 0); c.rotate(s.a); c.drawImage(im, -0.4, -0.4, 0.8, 0.8); c.restore(); } c.restore();
  }
  private stove(c: CanvasRenderingContext2D, p: PotTold, now: number) {
    c.save(); c.translate(p.x, p.y); c.lineWidth = 0.07; c.strokeStyle = '#1c1420'; const g = c.createRadialGradient(0, 0.1, 0.1, 0, 0.1, 1.7), k = 0.3 + 0.08 * Math.sin(now / 170) + (p.f ? 0.2 : 0); g.addColorStop(0, `rgba(255,150,50,${k})`); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(-1.7, -1.6, 3.4, 3.4);
    c.fillStyle = '#4a4f5a'; c.beginPath(); c.roundRect(-0.62, -0.5, 1.24, 1.1, 0.12); c.fill(); c.stroke(); c.fillStyle = '#ff8a2a'; c.fillRect(-0.32, 0.38, 0.64, 0.14); c.fillStyle = '#2b2d33'; c.beginPath(); c.arc(0.44, -0.62, 0.13, 0, 7); c.fill(); c.stroke();
    if (p.s === ROAST) for (let i = 0; i < 4; i++) { c.fillStyle = i % 3 ? '#d8303c' : '#5a1f1a'; c.beginPath(); c.ellipse(-0.27 + (i % 2) * 0.54, -0.24 + (i >> 1) * 0.36, 0.2, 0.11, 0.4 * i, 0, 7); c.fill(); }
    else { c.fillStyle = '#8d96a4'; c.beginPath(); c.arc(0, -0.05, 0.44, 0, 7); c.fill(); c.stroke(); c.fillStyle = p.s === PEEL ? '#e85a3a' : p.b > 0.5 ? '#7a2414' : '#cf3a1e'; c.beginPath(); c.arc(0, -0.05, 0.36, 0, 7); c.fill(); if (p.s === STIR) { const a = p.by ? now / 300 : 0.6; c.strokeStyle = '#d6a45c'; c.lineWidth = 0.1; c.beginPath(); c.moveTo(Math.cos(a) * 0.18, -0.05 + Math.sin(a) * 0.18); c.lineTo(0.55, -0.6); c.stroke(); } }
    c.fillStyle = '#b98a4e'; c.fillRect(-1.12, 0.05, 0.42, 0.46); c.fillStyle = '#d8303c'; c.fillRect(-1.07, 0.1, 0.32, 0.18); c.textAlign = 'center'; c.font = "700 0.42px 'Rubik Variable', sans-serif"; const text = `Ајвар · ${Math.round(((p.s + p.p) / 3) * 100)} %`; c.lineWidth = 0.14; c.strokeStyle = '#1c1420'; c.strokeText(text, 0, 1.05); c.fillStyle = '#ffe07a'; c.fillText(text, 0, 1.05); c.restore();
  }
}
