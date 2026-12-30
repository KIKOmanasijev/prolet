/** Small football on this page: my feet and the ball, the button for a shot, teams, score and sounds. The rules are in shared/football.ts. */
import { BIBS, BOARD, boardAt, FIELD, Flight, GOAL, helped, kick, MID, onPitch, pack, R, REACH, still, TEAMS, unpack, WATCH, type Ball, type Heard, type Seen, type Team } from '../shared/football.js';
import { isPig, type Look } from '../shared/look.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import type { Burst } from './bursts.js';
import type { Actor } from './render.js';
import './football.css';

/** What this needs from the page; see Page in friends.ts. */
export interface Turf {
  me: Pick<Player, 'x' | 'y' | 'table'> & { car: number | null }; id(): string; others: Map<string, Player>; touch: boolean; send(m: ClientMsg): void; here(): void; toast(text: string): void; spot(x: number, h: number, y: number): [number, number] | null;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void;
}
const wave = (rate: number, s: number, f: (t: number, n: number) => number) => { const out = new Float32Array(Math.floor(rate * s)); for (let i = 0; i < out.length; i++) out[i] = f(i / rate, Math.random() * 2 - 1); return out; };
const thud = (rate: number) => { let low = 0; return wave(rate, 0.22, (t, n) => { low += (n - low) * 0.25; return 0.8 * Math.sin(2 * Math.PI * (150 * t - 160 * t * t)) * Math.exp(-t * 24) + 0.5 * low * Math.exp(-t * 60); }); };
const rattle = (rate: number) => wave(rate, 0.5, (t, n) => 0.4 * n * Math.exp(-t * 14) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 47 * t)) + 0.15 * Math.sin(2 * Math.PI * 1310 * t) * Math.exp(-t * 11));
const clang = (rate: number) => wave(rate, 0.8, (t) => 0.4 * (Math.sin(2 * Math.PI * 523 * t) + 0.6 * Math.sin(2 * Math.PI * 1297 * t) + 0.3 * Math.sin(2 * Math.PI * 2411 * t)) * Math.exp(-t * 7));
const blow = (long: number) => (rate: number) => wave(rate, long, (t, n) => 0.35 * Math.sin(2 * Math.PI * 2750 * t + 6 * Math.sin(2 * Math.PI * 34 * t)) * Math.min(1, t * 60) * Math.min(1, (long - t) * 30) + 0.04 * n * (t < long ? 1 : 0));
const crowd = (rate: number) => { let a = 0, b = 0; return wave(rate, 1.8, (t, n) => { a += (n - a) * 0.12; b += (a - b) * 0.05; return 2.6 * (a - b) * Math.min(1, t * 9) * Math.exp(-t * 1.7) * (0.8 + 0.2 * Math.sin(t * 37)); }); };

const FULL = 700, FOOT = 0.55 + R, two = (n: number) => String(n).padStart(2, '0'), clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${two(s % 60)}`; };
const typing = () => document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;

export class Football {
  /** For the pictures: where the ball is, how far it has turned, and the painted keeper. */
  readonly shown = { on: false, x: MID.x, y: MID.y, z: 0, dx: 0, dy: 0, board: null as number | null };
  private g: Seen | null = null; private gAt = 0; private flight = new Flight(still(MID.x, MID.y), performance.now()); private n = -1; private mine = false; private kickedAt = -Infinity; private touchedAt = -Infinity; private slip = [0, 0, 0];
  private was = { x: 0, y: 0, at: 0, vx: 0, vy: 0, angle: 0 }; private hold = 0; private wants = 0; private wantsK = 0; private looked = 0; private drew = '';
  private box = document.createElement('section'); private shot = document.createElement('button'); private big = document.createElement('div'); private bibs = new Map<string, { key: string; outfit: Actor['outfit'] }>();
  constructor(hud: HTMLElement, private f: Turf) {
    const { box, shot, big } = this; box.id = 'football'; box.hidden = true; shot.id = 'kick'; shot.type = 'button'; shot.hidden = true; shot.innerHTML = `<i></i>${f.touch ? '' : '<kbd>E</kbd>'}<span>Шут</span>`; shot.setAttribute('aria-label', 'Шут: држи за посилно'); big.id = 'goal'; big.hidden = true; big.setAttribute('aria-live', 'assertive'); hud.append(box, shot, big);
    box.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b) { b.blur(); this.ask(b.dataset.do!); } });
    shot.addEventListener('pointerdown', (e) => { e.preventDefault(); try { shot.setPointerCapture(e.pointerId); } catch { /* already up */ } this.down(); }); for (const k of ['pointerup', 'pointercancel'] as const) shot.addEventListener(k, () => { shot.blur(); this.up(); }); shot.addEventListener('contextmenu', (e) => e.preventDefault());
    // Before the page hears of it: on the pitch, E is for the ball
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing() || !this.g) return;
      if (e.code === 'KeyE' && (this.hold || this.ready())) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.down(); return; }
      if (e.repeat || this.box.hidden || document.querySelector('.panel.choices:not([hidden])')) return; const to = e.code === 'Digit1' ? '1' : e.code === 'Digit2' ? '2' : e.code === 'KeyU' ? 'start' : ''; if (to && this.box.querySelector(`[data-do="${to}"]`)) { e.stopImmediatePropagation(); this.ask(to); }
    }, true);
    window.addEventListener('keyup', (e) => { if (e.code === 'KeyE') this.up(); }); window.addEventListener('blur', () => { this.hold = 0; });
  }
  private get team(): Team | undefined { return this.f.others.get(this.f.id())?.team; }
  private get free() { return this.f.me.table === null && this.f.me.car === null; }
  /** May I touch the ball now? */
  private get may() { const { g } = this; return !!g && this.free && !this.flight.b.in && (g.phase === 'free' || g.phase === 'over' || (g.phase === 'play' && !!this.team && (!g.alone || this.alone))); }
  /** Do I play this round alone? Then I am the only one in a team. */
  private get alone() { return !!this.g?.alone && !!this.team; }
  private far() { const b = this.flight.b; return Math.hypot(b.x - this.f.me.x, b.y - this.f.me.y); }
  private ready() { return this.free && onPitch(this.f.me.x, this.f.me.y, 1) && (this.g?.phase === 'play' || this.g?.phase === 'count' || this.g?.phase === 'goal' ? !!this.team : this.may && this.far() < 2); }
  private ask(what: string) { this.f.here(); this.f.send({ t: 'football', do: what === '1' ? 1 : what === '2' ? 2 : what === 'off' ? 'off' : 'start' }); }

  hear(m: Extract<ServerMsg, { t: 'football' | 'ball' }>) {
    const now = performance.now();
    if (m.t === 'football') {
      const old = this.g, near = onPitch(this.f.me.x, this.f.me.y, WATCH * 0.6); this.g = m.g; this.gAt = now; this.drew = ''; this.flight.since = m.g.since === undefined ? undefined : now - m.g.since;
      if (!near || !old) return; const at = [MID.x, MID.y] as const, goal = m.g.phase === 'goal' && old.phase !== 'goal' && !!m.g.say;
      if (goal) { this.f.sound('crowd', crowd, ...at, 0.7); this.cry(m.g.say!); if (!m.g.alone) this.f.burst({ kind: 'paper', x: this.flight.b.x, y: MID.y, h: 2.4, at: now }); }
      if (m.g.phase === 'play' && old.phase === 'count') this.f.sound('whistle', blow(0.55), ...at, 0.5); if (m.g.phase === 'over' && old.phase !== 'over') { this.f.sound('whistle', blow(0.35), ...at, 0.5); this.f.sound('whistle2', blow(0.9), ...at, 0.5, 0.45); this.cry(m.g.say ?? ''); }
      return;
    }
    if (m.n < this.n && m.by) return; this.n = m.n; const b = unpack(m.b), here = this.flight.to(now);
    if (m.by === this.f.id() && Math.hypot(b.x - here.x, b.y - here.y) < 1.3) return; // my own touch: seen here already
    if (m.by && m.by !== this.f.id() && Math.hypot(b.vx, b.vy) > 5) this.f.sound('thud', thud, b.x, b.y, Math.min(0.6, Math.hypot(b.vx, b.vy) / 30));
    const s = this.slip; s[0] += here.x - b.x; s[1] += here.y - b.y; s[2] += here.z - b.z; if (Math.hypot(s[0], s[1]) > 4) s.fill(0);
    this.flight = new Flight(b, now, this.flight.since); this.mine = m.by === this.f.id();
  }
  private cry(text: string) { if (!text) return; const { big } = this; big.textContent = text; big.hidden = false; big.getAnimations().forEach((a) => { a.currentTime = 0; }); clearTimeout(this.crying); this.crying = window.setTimeout(() => { big.hidden = true; }, 2000); }
  private crying = 0;

  /* ---------- my feet ---------- */
  private down() { if (!this.hold) this.hold = performance.now(); }
  private up() { if (!this.hold) return; const now = performance.now(); this.wantsK = Math.min(1, Math.max(0, now - this.hold - 90) / FULL); this.hold = 0; this.wants = now + 260; this.shoot(now); }
  /** Kicks, or waits a moment for the ball to come. */
  private shoot(now: number) {
    const b = this.flight.to(now); if (!this.may || this.far() > REACH || b.z > 1.4) return; this.wants = 0; const { me } = this.f, angle = this.was.angle;
    // From in front of the foot, never through the wire
    const from = { ...b, x: Math.max(FIELD.x0 + R, Math.min(FIELD.x1 - R, me.x + Math.sin(angle) * 0.5)), y: Math.max(FIELD.y0 + R, Math.min(FIELD.y1 - R, me.y + Math.cos(angle) * 0.5)), z: Math.min(b.z, 0.5) };
    this.kickedAt = now; this.put(kick(from, this.team ? helped(from, angle, this.team) : angle, this.wantsK), now); this.f.here(); this.f.sound('thud', thud, me.x, me.y, 0.35 + 0.4 * this.wantsK);
  }
  private put(b: Ball, now: number) { const o = this.flight.b, s = this.slip; s[0] += o.x - b.x; s[1] += o.y - b.y; s[2] += o.z - b.z; this.flight = new Flight(b, now, this.flight.since); this.mine = true; this.touchedAt = now; this.f.send({ t: 'football', do: 'touch', b: pack(b) }); }
  /** Pushes the ball along while I run, and stops it when I stand. */
  private feet(now: number) {
    const { me } = this.f, b = this.flight.b, w = this.was, v = Math.hypot(w.vx, w.vy), d = this.far(); if (!this.may || b.z > 0.9 || now - this.kickedAt < 330 || now - this.touchedAt < 70 || !onPitch(me.x, me.y, 0.4)) return;
    const s = Math.hypot(b.vx, b.vy), inside = (x: number, y: number): Ball => ({ x: Math.max(FIELD.x0 + R, Math.min(FIELD.x1 - R, x)), y: Math.max(FIELD.y0 + R, Math.min(FIELD.y1 - R, y)), z: 0, vx: 0, vy: 0, vz: 0, in: 0 });
    // I brake with the ball at my feet: it stops with me
    if (this.mine && s > 2 && v < s * 0.55 && d < 1.9 && now - this.touchedAt < 450) { const k = Math.min(1, 0.7 / (d || 1)), q = inside(me.x + (b.x - me.x) * k, me.y + (b.y - me.y) * k); q.vx = w.vx; q.vy = w.vy; return this.put(q, now); }
    if (now - this.touchedAt < 105 || d > (this.mine ? 1.15 : FOOT)) return;
    if (v > 0.8) {
      const ux = w.vx / v, uy = w.vy / v, turned = s > 0.5 ? (b.vx * ux + b.vy * uy) / s : -1; if (d > FOOT && turned > 0.93) return; if (((b.x - me.x) * ux + (b.y - me.y) * uy) / (d || 1) < -0.6 && !this.mine) return;
      const q = inside(me.x + ux * 0.62, me.y + uy * 0.62), fast = v * 1.04 + 0.5; q.vx = ux * fast; q.vy = uy * fast; this.put(q, now); if (v > 4) this.f.sound('thud', thud, me.x, me.y, 0.1);
    } else if (s > 0.6) { const q = inside(b.x, b.y); if (s > 15 && !this.mine) { q.vx = b.vx * -0.25; q.vy = b.vy * -0.25; } this.put(q, now); this.f.sound('thud', thud, me.x, me.y, Math.min(0.35, s / 30)); }
  }

  /* ---------- every picture ---------- */
  dress(actors: Actor[], now: number) {
    const { me } = this.f, { shown, was, slip } = this, near = !!this.g && onPitch(me.x, me.y, WATCH + 10), dt = Math.min(0.1, (now - was.at) / 1000);
    for (const a of actors) { const t = this.f.others.get(a.id)?.team; if (t && !isPig(a.outfit.look)) a.outfit = this.bib(a, t); else if (this.bibs.size) this.bibs.delete(a.id); }
    shown.on = near; if (!near) { if (!this.box.hidden || !this.shot.hidden) this.box.hidden = this.shot.hidden = true; this.hold = 0; was.x = me.x; was.y = me.y; was.at = now; return; }
    if (dt > 0) { const k = 1 - Math.exp(-dt * 25), jump = Math.hypot(me.x - was.x, me.y - was.y) > 2; was.vx += ((jump ? 0 : (me.x - was.x) / dt) - was.vx) * k; was.vy += ((jump ? 0 : (me.y - was.y) / dt) - was.vy) * k; } was.x = me.x; was.y = me.y; was.at = now;
    const mine = actors.find((a) => a.id === this.f.id()); if (mine) was.angle = Math.hypot(was.vx, was.vy) > 1 ? Math.atan2(was.vx, was.vy) : mine.angle ?? (mine.heading ?? 0) * Math.PI / 4;
    const hit = (what: Heard, b: Ball) => { const v = Math.hypot(b.vx, b.vy); if (what === 'wire' && v > 1.5) this.f.sound('rattle', rattle, b.x, b.y, Math.min(0.5, v / 22)); else if (what === 'post') this.f.sound('clang', clang, b.x, b.y, 0.4); else if (what === 'board') this.f.sound('thud', thud, b.x, b.y, 0.5); else if (what === 'bounce') this.f.sound('thud', thud, b.x, b.y, 0.1); };
    this.flight.to(now, hit); if (this.wants) { if (now > this.wants) this.wants = 0; else this.shoot(now); } this.feet(now);
    const b = this.flight.b, left = Math.exp(-dt * 13), ox = shown.x, oy = shown.y; for (let i = 0; i < 3; i++) slip[i] *= left;
    // Between two steps of the rules, so that it does not stutter on fast screens
    const part = (now - this.flight.at) / 1000; shown.x = b.x + b.vx * part + slip[0]; shown.y = b.y + b.vy * part + slip[1]; shown.z = Math.max(0, b.z + (b.z > 0 ? b.vz * part : 0) + slip[2]); shown.dx = shown.x - ox; shown.dy = shown.y - oy; if (Math.hypot(shown.dx, shown.dy) > 3) shown.dx = shown.dy = 0;
    shown.board = this.flight.since === undefined ? this.g!.alone && this.g!.phase === 'count' ? MID.y : null : boardAt(now - this.flight.since);
    const ready = this.ready(); if (this.shot.hidden === ready) this.shot.hidden = !ready; if (!ready) this.hold = 0; else { const k = this.hold ? Math.min(1, Math.max(0, now - this.hold - 90) / FULL) : 0; this.shot.style.setProperty('--k', k.toFixed(3)); this.shot.classList.toggle('near', this.far() < REACH); }
    if (now - this.looked > 120) { this.looked = now; this.draw(now); }
  }
  private bib(a: Actor, t: Team) { const o = a.outfit, key = `${t}${JSON.stringify(o)}`, had = this.bibs.get(a.id); if (had?.key === key) return had.outfit; const look = [...o.look] as Look; look[3] = BIBS[t]; const outfit = { ...o, look, wear: undefined }; this.bibs.set(a.id, { key, outfit }); return outfit; }
  private draw(now: number) {
    const { g, box, team } = this, { me } = this.f; if (!g) return; const close = onPitch(me.x, me.y, 5), show = close || (g.phase !== 'free' && onPitch(me.x, me.y, 25)); if (box.hidden === show) box.hidden = !show; if (!show) return;
    const left = Math.max(0, g.left - (now - this.gAt)), [a, b] = g.teams, playing = g.phase === 'play' || g.phase === 'goal' || g.phase === 'count', both = !!(a.length && b.length), idle = !playing && close && this.free;
    const middle = g.phase === 'count' ? String(Math.ceil(left / 1000)) : g.phase === 'free' ? ':' : g.phase === 'over' ? 'крај' : clock(left);
    const text = g.phase === 'over' ? g.say ?? '' : playing ? (team ? (g.phase === 'count' ? (g.alone ? 'Измами го нацртаниот голман!' : `Твојот гол е ${team === 1 ? 'на запад' : 'на исток'}`) : g.say ?? (g.alone ? 'Што повеќе голови за една минута' : this.f.touch ? 'Шут: држи за посилно' : 'E: пас, држи за шут')) : g.say ?? 'Се игра натпревар') : team ? (both ? 'Може да почнете' : 'Почни сам, или почекај противник') : `Избери екипа${g.best ? ` · Денес најмногу: ${g.best.name}, ${g.best.n}` : ''}`;
    const key = this.f.touch ? () => '' : (k: string) => `<kbd>${k}</kbd>`, full = (t: Team) => g.teams[t - 1].length >= 3, pick = (t: Team) => `<button type="button" class="t${t}${team === t ? ' on' : ''}" data-do="${t}"${full(t) && team !== t ? ' disabled' : ''}>${key(String(t))}${TEAMS[t]} ${g.teams[t - 1].length}/3</button>`;
    const score = g.alone && (playing || g.phase === 'over') ? `<div class="score"><b class="t1">${g.score[0]}</b><time>${middle}</time></div>` : playing || g.phase === 'over' ? `<div class="score"><b class="t1">${g.score[0]}</b><time>${middle}</time><b class="t2">${g.score[1]}</b></div>` : '<strong>Мал фудбал</strong>';
    const html = `${score}<small></small>${idle ? `<div class="row">${pick(1)}${pick(2)}${team ? `<button type="button" class="go" data-do="start">${key('U')}${both ? 'Почни' : 'Сам: 1 минута'}</button><button type="button" class="off" data-do="off" aria-label="Излези од екипата">×</button>` : ''}</div>` : ''}`;
    if (html + text === this.drew) return; this.drew = html + text; box.innerHTML = html; box.querySelector('small')!.textContent = text; // names are never put into the page as HTML
  }
  /** On the flat map there is no picture of it: the goals, the ball with its shadow, and the painted keeper. `s`: pixels of the canvas to one of the page. */
  paint(c: CanvasRenderingContext2D, s: number) {
    const { shown } = this; if (!shown.on) return; const at = (x: number, h: number, y: number): [number, number] => { const q = this.f.spot(x, h, y)!; return [q[0] * s, q[1] * s]; }, m = at(1, 0, 0)[0] - at(0, 0, 0)[0], line = (...p: [number, number][]) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };
    c.save(); c.lineJoin = 'round';
    for (const [x, back] of [[FIELD.x0, -GOAL.deep], [FIELD.x1, GOAL.deep]]) { const a = MID.y - GOAL.half, b = MID.y + GOAL.half, h = GOAL.high; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, m * 0.03); for (let i = 0; i <= 8; i++) { const y = a + ((b - a) * i) / 8; line(at(x, h, y), at(x + back, h * 0.9, y), at(x + back, 0, y)); } for (let i = 0; i < 5; i++) line(at(x + back, (h * i) / 5, a), at(x + back, (h * i) / 5, b)); c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, m * 0.1); line(at(x, 0, a), at(x, h, a), at(x, h, b), at(x, 0, b)); }
    if (shown.board !== null) { const [x, y1] = at(BOARD.x, 0, shown.board), y0 = at(BOARD.x, BOARD.high, shown.board)[1]; c.fillStyle = '#1d6b4a'; c.fillRect(x - m * 0.32, y0 + (y1 - y0) * 0.25, m * 0.64, (y1 - y0) * 0.75); c.fillStyle = '#eab58a'; c.beginPath(); c.arc(x, y0 + (y1 - y0) * 0.14, m * 0.18, 0, 7); c.fill(); }
    const [gx, gy] = at(shown.x, 0, shown.y), [x, y] = at(shown.x, shown.z + R, shown.y), r = Math.max(3 * s, m * R * 1.5); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(gx, gy, r, r * 0.5, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#1c1420'; c.lineWidth = Math.max(1, r * 0.18); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#1c1420'; const roll = (shown.x + shown.y) * 3; for (let i = 0; i < 3; i++) { const q = roll + i * 2.1; c.beginPath(); c.arc(x + Math.cos(q) * r * 0.55, y + Math.sin(q * 0.8) * r * 0.55, r * 0.24, 0, 7); c.fill(); } c.restore();
  }
  reset() { this.g = null; this.n = -1; this.hold = 0; this.shown.on = false; this.box.hidden = this.shot.hidden = this.big.hidden = true; this.bibs.clear(); this.drew = ''; }
}
