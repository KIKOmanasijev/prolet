/** The board of табла on the screen: whoever sits at the table plays or watches. */
import { ALL, apply, BAR, copy, diceOf, HOUSE, offOf, pips, STAKES, steps, type Men, type Move, type Seen, type Side } from '../shared/tabla.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import type { World } from '../shared/world.js';
import type { Actor } from './render.js';
import { wheelIcon } from './wheel-icons.js';
import './tabla.css';

/** What this needs from the page; see Page in friends.ts. */
export interface Salon {
  world: World; touch: boolean; me: Pick<Player, 'x' | 'y' | 'table'>; id(): string; others: Map<string, Player>; send(m: ClientMsg): void; toast(text: string): void; coins(): number;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void;
}
/** One man set down on wood, and two dice across it. */
const clack = (rate: number) => { const out = new Float32Array(Math.floor(rate * 0.09)); let n = 0, seed = 5; for (let i = 0; i < out.length; i++) { const t = i / rate; seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; n += (seed / 0x3fffffff - 1 - n) * 0.5; out[i] = (n * 0.6 * Math.exp(-t * 160) + Math.sin(2 * Math.PI * 940 * t) * 0.4 * Math.exp(-t * 70) + Math.sin(2 * Math.PI * 310 * t) * 0.5 * Math.exp(-t * 48)); } return out; };
const rattle = (rate: number) => { const out = new Float32Array(Math.floor(rate * 0.62)), one = clack(rate); for (const [at, v] of [[0, 0.8], [0.05, 0.6], [0.13, 0.9], [0.18, 0.5], [0.27, 0.6], [0.34, 0.45], [0.42, 0.3], [0.47, 0.25]]) for (let i = 0; i < one.length; i++) { const k = Math.floor(at * rate) + i; if (k < out.length) out[k] += one[i] * v; } return out; };

/* ---------- the picture, in units of one point's width ---------- */
const W = 15.3, H = 10.8, EDGE = 0.45, LEFT = EDGE, MID = 0.9, R = 0.455, TALL = 4.3, TRAY = LEFT + 12 + MID + 0.25;
type C = CanvasRenderingContext2D; const ROLL = 520, SLIDE = 300;
/** Where a point is: `r` as counted from the home of whoever looks. */
const column = (r: number) => { const c = r < 12 ? 11 - r : r - 12; return LEFT + c + (c > 5 ? MID : 0) + 0.5; };
function spot(r: number, k: number, n: number, mine: boolean): [number, number] {
  if (r === BAR) return [LEFT + 6 + MID / 2, H / 2 + (mine ? 1 : -1) * (0.75 + k * 0.62)];
  if (r < 0) return [TRAY + 0.62, mine ? H - EDGE - 0.16 - k * 0.27 : EDGE + 0.16 + k * 0.27];
  const gap = Math.min(R * 2, (TALL - R) / Math.max(1, n - 1)), d = EDGE + R + 0.03 + k * gap; return [column(r), r < 12 ? H - d : d];
}
interface Slide { side: Side; from: [number, number]; to: [number, number]; at: number }

export class Tabla {
  private box = document.createElement('section'); private pill = document.createElement('button'); private cv = document.createElement('canvas'); private side = document.createElement('div');
  private g: Seen | null = null; /** the board as it is on the screen */ private men: Men | null = null; private stake = 0; private lately = -1;
  /** my own turn so far */ private mine: Move[] = []; private picked = -1; private sent = -1;
  /** what still has to be shown, one after the other */ private queue: (() => number)[] = []; private busy = 0; private slides: Slide[] = []; private rolled = 0; private face: { side: Side; dice: [number, number] } | null = null;
  private ends = 0; private text = ''; private sure = 0; private drew = '';
  constructor(hud: HTMLElement, private f: Salon) {
    const { box, pill, cv, side } = this; box.id = 'tabla'; box.className = 'panel'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Табла'); side.className = 'side'; box.append(cv, side);
    pill.id = 'tabla-pill'; pill.type = 'button'; pill.hidden = true; pill.innerHTML = '<canvas width="16" height="16"></canvas><span></span>'; hud.append(pill, box);
    pill.querySelector('canvas')!.getContext('2d')!.drawImage(wheelIcon('tabla'), 0, 0); pill.addEventListener('click', () => { pill.blur(); this.toggle(); });
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const b = cv.getBoundingClientRect(); this.touchAt(((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H); });
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.activeElement instanceof HTMLInputElement) return; const own = () => { e.preventDefault(); e.stopPropagation(); };
      if (e.code === 'KeyU' && !e.repeat && this.here) { own(); this.toggle(); } else if (box.hidden) return; else if (e.code === 'Escape') { own(); this.toggle(); } else if ((e.code === 'Space' || e.code === 'Enter') && this.ready) { own(); if (!e.repeat) this.finish(); } else if (e.code === 'Backspace' && this.mine.length) { own(); this.undo(); }
    }, true);
  }
  /** I sit where one can play. */
  private get here() { const { table } = this.f.me, t = table === null ? undefined : this.f.world.tables[table]; return !!t && !t.bench && t.seats.length > 1; }
  private get seat(): Side | -1 { return (this.g?.ids.indexOf(this.f.id()) ?? -1) as Side | -1; }
  private get playing() { return !!this.g && !this.g.over && this.g.ids[1] !== null && this.seat >= 0; }
  /** From whose home the board is seen. */ private get eye(): Side { return this.seat === 1 ? 1 : 0; }
  private get turn() { return this.playing && this.g!.turn === this.seat && this.sent !== this.g!.n && !this.queue.length && performance.now() >= this.busy; }
  private get left() { const l = diceOf(this.g!.dice); for (const [, d] of this.mine) l.splice(l.indexOf(d), 1); return l; }
  private get next(): Move[] { return this.turn && this.men ? steps(this.men, this.seat as Side, this.left) : []; }
  private get ready() { return this.turn && !this.next.length; }

  /** What E does: with a game going on it must not make me stand up by accident. */
  use(): { label: string; x: number; y: number; run: () => void } | null { return this.playing && this.here ? { label: 'Табла', x: this.f.me.x, y: this.f.me.y - 1.4, run: () => this.toggle() } : null; }
  private toggle() { if (this.box.hidden) { this.box.hidden = false; } else { this.box.hidden = true; if (this.g?.over) this.clear(); } this.drew = ''; }
  private clear() { this.g = null; this.men = null; this.mine = []; this.picked = -1; this.sent = -1; this.queue = []; this.slides = []; this.face = null; this.lately = -1; this.busy = 0; }
  reset() { this.clear(); this.box.hidden = this.pill.hidden = true; }

  hear(m: Extract<ServerMsg, { t: 'tabla' }>) {
    const { g } = m; if (!g) { if (!this.g?.over) { this.clear(); this.box.hidden = true; } return; }
    const was = this.g, now = performance.now(), fresh = !was || was.over || was.ids[1] === null || g.n < was.n || !this.men; this.ends = now + g.left; this.sure = 0;
    if (g.ids[1] === null) { this.clear(); this.g = g; this.men = copy(g.men); this.lately = 0; if (g.ids[0] === this.f.id()) { this.box.hidden = false; } return; }
    this.g = g; const seat = this.seat; if ((!was || was.ids[1] === null) && seat >= 0) { this.box.hidden = false; }
    if (fresh) { this.queue = []; this.slides = []; this.mine = []; this.sent = -1; this.men = copy(g.men); this.lately = g.n; if (!g.over) this.queue.push(() => this.roll(g.turn, g.dice)); return; }
    if (g.n === was!.n && !g.over) { if (this.sent === g.n) { this.sent = -1; this.mine = []; this.picked = -1; this.men = copy(g.men); } return; } // what I played did not count: once more
    // What was played since then; my own turn lies on the board already
    const since = g.log.slice(Math.max(0, g.log.length - (g.n - this.lately))), whole = since.length === g.n - this.lately; let own = this.sent === this.lately;
    if (!own && this.mine.length) { this.mine = []; this.men = copy(was!.men); } this.mine = []; this.picked = -1; this.sent = -1; this.lately = g.n;
    if (whole) since.forEach((t, i) => {
      if (own && !i) { own = false; return; }
      if (i || t.side === seat) this.queue.push(() => this.roll(t.side, t.dice)); if (!t.moves.length) this.queue.push(() => { this.say(t.side === seat ? 'Немаш потез' : `${g.names[t.side]} нема потез`); return 1300; });
      else { this.queue.push(() => 250); for (const mv of t.moves) this.queue.push(() => this.slide(t.side, mv)); }
    });
    this.queue.push(() => { this.men = copy(g.men); if (g.over) { this.sound('clack', clack, 0.5); return 0; } return this.roll(g.turn, g.dice); });
  }
  private say(text: string) { this.text = text; this.drew = ''; setTimeout(() => { if (this.text === text) { this.text = ''; this.drew = ''; } }, 1700); }
  private sound(name: string, make: typeof clack, loud: number) { const { me } = this.f; this.f.sound(`tabla ${name}`, make, me.x, me.y, loud * (this.box.hidden ? 0.3 : 1)); }
  private roll(side: Side, dice: [number, number]) { this.face = { side, dice }; this.rolled = performance.now(); this.sound('dice', rattle, 0.4); return ROLL; }
  private at(side: Side, r: number, k: number, n: number) { const mine = side === this.eye; return spot(r === BAR || r < 0 ? r : mine ? r : 23 - r, k, n, mine); }
  private slide(side: Side, mv: Move) {
    const m = this.men!, [f, d] = mv, to = f - d, from = this.at(side, f, m[side][f] - 1, m[side][f]); if (!m[side][f]) return 0; const hit = apply(m, side, mv), n = to < 0 ? offOf(m, side) : m[side][to]; this.slides.push({ side, from, to: this.at(side, Math.max(-1, to), n - 1, n), at: performance.now() });
    this.sound('clack', clack, hit ? 0.7 : 0.45); return SLIDE;
  }

  /* ---------- my turn ---------- */
  private touchAt(x: number, y: number) {
    if (this.ready) return; const all = this.next; if (!all.length) return; const r = this.pointAt(x, y), from = all.filter(([f]) => f === this.picked);
    const to = from.find(([f, d]) => (r === -1 ? f - d < 0 : f - d === r)); if (to) return this.play(to);
    if (all.some(([f]) => f === r)) { const ways = all.filter(([f]) => f === r); if (this.picked === r || ways.length === 1) return this.play(ways.sort((a, b) => b[1] - a[1])[0]); this.picked = r; return; }
    this.picked = -1;
  }
  /** Which point that is, counted from my home; -1 is the tray. */
  private pointAt(x: number, y: number) { if (x > TRAY - 0.1) return -1; const a = x - LEFT; if (a > 6 && a < 6 + MID) return BAR; const c = Math.max(0, Math.min(11, Math.floor(a > 6 ? a - MID : a))); return y > H / 2 ? 11 - c : 12 + c; }
  private play(mv: Move) { this.slide(this.seat as Side, mv); this.mine.push(mv); const ways = this.next; this.picked = this.men![this.seat as Side][BAR] && ways.length ? BAR : -1; }
  private undo() { if (!this.mine.length || this.sent === this.g!.n) return; const back = this.mine.slice(0, -1); this.men = copy(this.g!.men); for (const mv of back) apply(this.men, this.seat as Side, mv); this.mine = back; this.picked = -1; this.slides = []; }
  private finish() { if (!this.ready) return; this.sent = this.g!.n; this.f.send({ t: 'tabla', do: 'play', n: this.g!.n, moves: this.mine }); }

  /* ---------- every picture ---------- */
  dress(actors: Actor[], flat: boolean) {
    for (const a of actors) if (a.seat && this.f.others.get(a.id)?.tabla) { if (flat) a.badge ??= wheelIcon('tabla'); else a.plate ??= { food: 90, left: 1 }; }
    const now = performance.now(), { here, g } = this; if (!here) { if (!this.pill.hidden || !this.box.hidden) this.reset(); return; }
    while (this.queue.length && now >= this.busy) this.busy = now + this.queue.shift()!();
    const wants = g && !g.over && g.ids[1] === null && this.seat < 0, word = !g || g.over ? 'Табла' : wants ? `Играј табла со ${g.names[0]}${g.stake ? ` · ${g.stake} ден` : ''}` : g.ids[1] === null ? 'Чекаш соиграч' : this.playing ? (g.turn === this.seat ? 'Табла: ти си на ред' : 'Табла') : `Гледај: ${g.names[0]} и ${g.names[1]}`;
    this.pill.hidden = !this.box.hidden; if (!this.pill.hidden) { const s = this.pill.querySelector('span')!, t = this.f.touch ? word : `U: ${word}`; if (s.textContent !== t) s.textContent = t; this.pill.classList.toggle('mine', !!wants || (this.playing && g!.turn === this.seat)); return; }
    this.panel(now); if (this.men) this.draw(now);
  }
  private button(text: string, run: () => void, cls = '', off = false) { const b = document.createElement('button'); b.type = 'button'; b.className = `btn small ${cls}`; b.textContent = text; b.disabled = off; b.addEventListener('click', () => { b.blur(); run(); this.drew = ''; }); return b; }
  private line(text: string, cls = '') { const p = document.createElement('p'); p.className = cls; p.textContent = text; return p; }
  /** Names, what is going on, and the buttons; built again only when something of it changed. */
  private panel(now: number) {
    const { g, side, f } = this, waits = !g || (g.ids[1] === null && this.seat === 0), join = !!g && g.ids[1] === null && this.seat < 0, secs = g && !g.over ? Math.max(0, Math.ceil((this.ends - now) / 1000)) : 0, me = this.eye, ready = this.ready, turn = this.turn;
    const key = [g?.n, g?.ids, g?.stake, g?.over && !this.queue.length, waits, join, ready, turn, this.mine.length, this.sent, secs < 21 ? secs : '', this.text, this.stake, f.coins(), now < this.sure, this.men && g ? [pips(this.men, 0), pips(this.men, 1)] : ''].join('|'); if (key === this.drew) return; this.drew = key;
    this.cv.hidden = !this.men || waits || join; this.box.classList.toggle('small', this.cv.hidden);
    const close = this.button('×', () => this.toggle(), 'x'); close.setAttribute('aria-label', 'Затвори'); const out: HTMLElement[] = [close];
    if (join) { out.push(this.line('Табла', 'big'), this.line(g.stake ? `${g.names[0]} игра за ${g.stake} ден. Победникот зема сѐ.` : `${g.names[0]} бара соиграч.`), this.button('Играј', () => f.send({ t: 'tabla', do: 'open', stake: g.stake }), 'go')); return side.replaceChildren(...out); }
    if (waits) {
      const stake = g?.stake ?? this.stake, row = document.createElement('div'); row.className = 'row'; for (const v of STAKES) { const b = this.button(v ? `${v} ден` : 'За забава', () => { this.stake = v; if (g) f.send({ t: 'tabla', do: 'open', stake: v }); }, v === stake ? 'on' : '', v > f.coins()); b.setAttribute('aria-pressed', String(v === stake)); row.append(b); }
      out.push(this.line('Табла', 'big'), this.line(g ? 'Отворена е. Чекаме некој да седне на масата…' : 'Со некого на масата, или со Томица ако си сам.'), row);
      if (!g) out.push(this.button('Барај соиграч', () => f.send({ t: 'tabla', do: 'open', stake }), 'go')); out.push(this.button(`Играј со ${HOUSE}`, () => f.send({ t: 'tabla', do: 'house' }), g ? 'go' : '')); if (g) out.push(this.button('Откажи', () => { f.send({ t: 'tabla', do: 'quit' }); this.clear(); }));
      return side.replaceChildren(...out);
    }
    const who = (s: Side) => { const p = document.createElement('div'), i = document.createElement('i'), b = document.createElement('b'), q = document.createElement('small'); p.className = `who${g!.turn === s && !g!.over ? ' turn' : ''}`; i.className = s ? 'dark' : 'light'; b.textContent = g!.names[s] ?? ''; q.textContent = `уште ${pips(this.men!, s)}`; q.title = 'Колку полиња уште има да помине'; p.append(i, b, q); return p; };
    out.push(who((1 - me) as Side));
    if (g!.over && !this.queue.length) {
      const { win, mars, quit, den } = g!.over, mine = this.seat >= 0; out.push(this.line(mine ? (win === this.seat ? (mars ? 'Марс! Победи!' : 'Победи!') : 'Изгуби') : `Победи ${g!.names[win]}`, 'big'), this.line([quit ? `${g!.names[1 - win]} ја напушти играта.` : mars && win !== this.seat && mine ? 'Марс.' : '', den ? (!mine ? '' : win === this.seat ? `+${den} ден` : g!.stake ? `−${den} ден` : '') : ''].filter(Boolean).join(' ') || 'Добра игра!'));
      if (mine) { const house = g!.ids[1] === '', { stake } = g!; out.push(this.button('Уште една', () => { this.clear(); f.send(house ? { t: 'tabla', do: 'house' } : { t: 'tabla', do: 'open', stake }); }, 'go')); }
    } else {
      out.push(this.line(this.text || (this.sent === g!.n ? 'Се праќа…' : turn ? (ready ? (this.mine.length ? 'Готово?' : 'Немаш потез') : this.mine.length ? 'Уште…' : 'Ти си на ред') : g!.turn === this.seat ? 'Коцките…' : `Игра ${g!.names[g!.turn]}…`) + (secs && secs < 21 ? ` ${secs}` : ''), turn ? 'say mine' : 'say'));
      if (this.seat >= 0) { const row = document.createElement('div'); row.className = 'row'; row.append(this.button('Врати', () => this.undo(), '', !this.mine.length || !turn), this.button('Готово', () => this.finish(), 'go', !ready)); out.push(row); }
    }
    out.push(who(me)); if (g!.stake) out.push(this.line(`Влог: ${g!.stake} ден`, 'dim'));
    if (this.playing) out.push(this.button(now < this.sure ? 'Сигурно?' : 'Предај се', () => { if (performance.now() < this.sure) f.send({ t: 'tabla', do: 'quit' }); else { this.sure = performance.now() + 3000; setTimeout(() => { this.drew = ''; }, 3050); } }, 'quit'));
    side.replaceChildren(...out);
  }
  private draw(now: number) {
    const { cv, g } = this; if (cv.hidden || !g) return; const w = cv.clientWidth, dpr = Math.min(2.5, devicePixelRatio || 1), pw = Math.round(w * dpr), ph = Math.round((pw * H) / W); if (!pw) return; if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    const c = cv.getContext('2d')!, u = pw / W, m = this.men!, { eye } = this, next = this.next; c.setTransform(u, 0, 0, u, 0, 0); this.slides = this.slides.filter((s) => now - s.at < SLIDE);
    wood(c);
    if (next.length) for (const [f, d] of this.picked >= 0 ? next.filter(([q]) => q === this.picked) : []) { const to = f - d; c.fillStyle = 'rgba(120, 230, 140, .55)'; if (to < 0) c.fillRect(TRAY, H / 2, 1.24, H / 2 - EDGE); else wedge(c, to); }
    const going = new Map<string, number>(); for (const s of this.slides) going.set(String(s.to), (going.get(String(s.to)) ?? 0) + 1);
    for (const s of [0, 1] as Side[]) {
      const mine = s === eye; for (let r = 0; r <= BAR; r++) for (let k = 0; k < m[s][r]; k++) { const at = this.at(s, r, k, m[s][r]); if (going.has(String(at)) && k === m[s][r] - 1) continue; const top = k === m[s][r] - 1; man(c, at, s, mine && top && next.some(([f]) => f === r) ? (this.picked === r ? 2 : 1) : 0); if (top && m[s][r] > 5 && r < BAR) count(c, at, m[s][r], s); }
      const off = offOf(m, s); for (let k = 0; k < off; k++) { const [x, y] = spot(-1, k, ALL, mine); c.fillStyle = s ? '#4a1f1c' : '#efe2c2'; c.fillRect(x - 0.46, y - 0.11, 0.92, 0.22); c.fillStyle = s ? '#2c100e' : '#b9a679'; c.fillRect(x - 0.46, y + 0.07, 0.92, 0.04); }
    }
    for (const s of this.slides) { const t = Math.min(1, (now - s.at) / SLIDE), k = t * t * (3 - 2 * t); man(c, [s.from[0] + (s.to[0] - s.from[0]) * k, s.from[1] + (s.to[1] - s.from[1]) * k - Math.sin(k * Math.PI) * 0.35], s.side, 0); }
    if (this.face && !(g.over && !this.queue.length)) {
      const { side, dice } = this.face, k = Math.min(1, (now - this.rolled) / ROLL), all = diceOf(dice), mineNow = side === this.seat && this.turn, left = mineNow ? this.left : all, used = [...left], x0 = side === eye ? LEFT + 6 + MID + 3 : LEFT + 3, gap = all.length > 2 ? 1.12 : 1.35;
      all.forEach((d, i) => { const at = used.indexOf(d), on = at >= 0; if (on) used.splice(at, 1); const wild = k < 1 ? 1 - k : 0, show = wild > 0.15 ? 1 + (Math.floor(now / 55 + i * 3) % 6) : d; die(c, x0 + (i - (all.length - 1) / 2) * gap + wild * 1.6 * (side === eye ? 1 : -1), H / 2 - Math.abs(Math.sin(k * 9)) * wild * 0.7, show, wild * (i % 2 ? 9 : -7), side, on ? 1 : 0.35); });
    }
  }
}
function wedge(c: C, r: number) { const x = column(r), low = r < 12, y = low ? H - EDGE : EDGE; c.beginPath(); c.moveTo(x - 0.48, y); c.lineTo(x + 0.48, y); c.lineTo(x, low ? y - TALL : y + TALL); c.closePath(); c.fill(); }
function wood(c: C) {
  c.fillStyle = '#4a2a17'; c.fillRect(0, 0, W, H); c.fillStyle = '#5f381f'; c.fillRect(0.1, 0.1, W - 0.2, 0.12); c.fillStyle = '#c99a5e'; for (const x of [LEFT, LEFT + 6 + MID]) c.fillRect(x, EDGE, 6, H - EDGE * 2);
  c.fillStyle = 'rgba(90, 50, 20, .10)'; for (const x of [LEFT, LEFT + 6 + MID]) for (let i = 0; i < 26; i++) c.fillRect(x, EDGE + 0.2 + i * 0.38 + 0.09 * Math.sin(i * 5.3), 6, 0.05 + 0.05 * ((i * 7) % 3));
  for (let r = 0; r < 24; r++) { c.fillStyle = r % 2 ? '#7b2f22' : '#f0dcae'; wedge(c, r); }
  c.fillStyle = '#3a2011'; c.fillRect(LEFT + 6, EDGE, MID, H - EDGE * 2); c.fillStyle = '#b08d3a'; for (const y of [2, H - 2.5]) c.fillRect(LEFT + 6 + MID / 2 - 0.16, y, 0.32, 0.5);
  c.fillStyle = '#2f1a0e'; c.fillRect(TRAY, EDGE, 1.24, H / 2 - EDGE - 0.12); c.fillRect(TRAY, H / 2 + 0.12, 1.24, H / 2 - EDGE - 0.12);
}
function man(c: C, [x, y]: [number, number], s: Side, lit: number) {
  c.fillStyle = 'rgba(20, 8, 2, .35)'; c.beginPath(); c.arc(x + 0.05, y + 0.08, R, 0, 7); c.fill(); if (lit) { c.fillStyle = lit > 1 ? '#7ff09a' : '#ffe07a'; c.beginPath(); c.arc(x, y, R + 0.075, 0, 7); c.fill(); }
  c.fillStyle = s ? '#5a2420' : '#f4e9cf'; c.beginPath(); c.arc(x, y, R - 0.02, 0, 7); c.fill(); c.strokeStyle = s ? '#2b0f0d' : '#b7a276'; c.lineWidth = 0.05; c.stroke(); c.beginPath(); c.arc(x, y, R * 0.62, 0, 7); c.stroke(); c.strokeStyle = s ? 'rgba(255,190,170,.35)' : 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x, y, R * 0.8, 3.6, 5.2); c.stroke();
}
function count(c: C, [x, y]: [number, number], n: number, s: Side) { c.fillStyle = s ? '#ffe9d8' : '#4a2a17'; c.font = "600 0.5px 'Rubik Variable', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), x, y + 0.02); }
const PIPS: [number, number][][] = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
function die(c: C, x: number, y: number, n: number, turn: number, s: Side, alpha: number) {
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(turn); c.fillStyle = 'rgba(20, 8, 2, .4)'; c.beginPath(); c.roundRect(-0.42, -0.36, 0.94, 0.94, 0.16); c.fill(); c.fillStyle = s ? '#6d2a24' : '#fffaf0'; c.beginPath(); c.roundRect(-0.47, -0.47, 0.94, 0.94, 0.17); c.fill(); c.fillStyle = s ? '#fff3e2' : '#2a1a12'; for (const [a, b] of PIPS[n]) { c.beginPath(); c.arc(a * 0.25, b * 0.25, 0.09, 0, 7); c.fill(); } c.restore();
}
