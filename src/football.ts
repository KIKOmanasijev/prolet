/** Small football on this page: my feet and the ball, passes, shots, tricks and slides, my wind, teams and score. The rules are in shared/football.ts. */
import { AGAIN, ALONE, BIBS, BOARD, boardX, FIELD, Flight, GOAL, goalward, GUARD, kick, lob, MATCH, MID, onPitch, owns, pack, pass, R, REACH, shot, still, STUN, TEAMS, TOO_MUCH, unpack, WATCH, WIND, wins, type Ball, type Heard, type How, type Keeps, type Seen, type Skill, type Team } from '../shared/football.js';
import { isPig, type Look } from '../shared/look.js';
import type { ClientMsg, Player, ServerMsg } from '../shared/protocol.js';
import type { Burst } from './bursts.js';
import { blow, clang, crowd, rattle, thud, whoosh } from './football-sounds.js';
import { Television, type Shot } from './football-tv.js';
import type { Act, Actor } from './render.js';
import './football.css';

/** What this needs from the page; see Page in friends.ts. */
export interface Turf {
  me: Pick<Player, 'x' | 'y' | 'table'> & { car: number | null }; id(): string; others: Map<string, Player>; touch: boolean; send(m: ClientMsg): void; here(): void; toast(text: string): void; spot(x: number, h: number, y: number): [number, number] | null;
  /** puts me somewhere else at once */ stand(x: number, y: number, d: 0 | 1 | 2 | 3): void;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void;
}
const FULL = 650, TAP = 0.12, FOOT = 0.55 + R, two = (n: number) => String(n).padStart(2, '0'), clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${two(s % 60)}`; };
const typing = () => document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (t: number) => t * t * (3 - 2 * t);
/** How long one sees it, in ms. */
const LASTS = { kick: 460, spin: 460, cut: 380, slide: 850, trip: 460, fall: STUN.fall, cheer: 1500 } as const;
type Moves = keyof typeof LASTS;

export class Football {
  /** For the pictures: where the ball is, how far it has turned, the painted keepers, and rings on the grass: me, and whoever would get my pass. */
  readonly shown = { on: false, x: MID.x, y: MID.y, z: 0, dx: 0, dy: 0, boards: [null, null] as [number | null, number | null], rings: [] as { x: number; y: number; team: Team; me: boolean }[] };
  /** What the camera on the long side sees, while I play. */ tv: Shot | null = null;
  private g: Seen | null = null; private gAt = 0; private flight = new Flight(still(MID.x, MID.y), performance.now()); private n = -1; private mine = false; private kickedAt = -Infinity; private touchedAt = -Infinity; private slip = [0, 0, 0];
  private was = { x: 0, y: 0, at: 0, vx: 0, vy: 0, angle: 0 }; private hold = 0; private wants = 0; private wantsK = 0; private looked = 0; private drew = '';
  /** where my hands steer; my wind, of 1, and whether I ran out of it */ private want: [number, number] = [0, 0]; private wind = 1; private tired = false;
  /** whose ball it is; who is in the middle of a turn, until when */ private own = { id: '', at: -Infinity }; private guard = { id: '', until: 0 };
  private slide: { at: number; dx: number; dy: number; won: boolean } | null = null; private burstTo = 0; private stunned = 0; private down_ = false; private skillAt = 0; private notNow = 0;
  private doing = new Map<string, { k: Moves; at: number }>(); private seen = new Map<string, { x: number; y: number; vx: number; vy: number; at: number }>(); private film = new Television(); private wide = localStorage.getItem('prolet-football-camera') !== 'near'; private flat = true;
  private box = document.createElement('section'); private shot = document.createElement('button'); private trick = document.createElement('button'); private lungs = document.createElement('div'); private big = document.createElement('div'); private bibs = new Map<string, { key: string; outfit: Actor['outfit'] }>();
  constructor(hud: HTMLElement, private f: Turf) {
    const { box, shot, trick, lungs, big } = this; box.id = 'football'; box.hidden = true; big.id = 'goal'; big.hidden = true; big.setAttribute('aria-live', 'assertive');
    for (const [b, id, key, text, label] of [[shot, 'kick', 'E', 'Шут', 'Кратко: пас. Држи: шут'], [trick, 'trick', 'Space', 'Финта', 'Финта со топката, одземање без неа']] as const) { b.id = id; b.type = 'button'; b.hidden = true; b.innerHTML = `<i></i>${f.touch ? '' : `<kbd>${key}</kbd>`}<span>${text}</span>`; b.setAttribute('aria-label', label); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
    lungs.id = 'lungs'; lungs.hidden = true; lungs.innerHTML = '<span>Кондиција</span><i><b></b></i>'; hud.append(box, lungs, trick, shot, big);
    box.addEventListener('click', (e) => { const b = (e.target as Element).closest('button'); if (b) { b.blur(); this.ask(b.dataset.do!); } });
    shot.addEventListener('pointerdown', (e) => { e.preventDefault(); try { shot.setPointerCapture(e.pointerId); } catch { /* already up */ } this.down(); }); for (const k of ['pointerup', 'pointercancel'] as const) shot.addEventListener(k, () => { shot.blur(); this.up(); });
    trick.addEventListener('pointerdown', (e) => { e.preventDefault(); this.skill(); });
    // Before the page hears of it: on the pitch, E and the space bar are for the ball
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing() || !this.g) return;
      if (e.code === 'KeyE' && (this.hold || this.ready())) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.down(); return; }
      if (e.code === 'Space' && this.ready()) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.skill(); return; }
      if (e.repeat || this.box.hidden || document.querySelector('.panel.choices:not([hidden])')) return; const to = e.code === 'Digit1' ? '1' : e.code === 'Digit2' ? '2' : e.code === 'Digit3' ? 'cam' : e.code === 'KeyU' ? 'start' : ''; if (to && this.box.querySelector(`[data-do="${to}"]`)) { e.stopImmediatePropagation(); this.ask(to); }
    }, true);
    window.addEventListener('keyup', (e) => { if (e.code === 'KeyE') this.up(); }); window.addEventListener('blur', () => { this.hold = 0; });
  }
  /** In a match, or shooting alone: nothing else is offered then. */ get on() { return this.match && !!this.team && this.free; }
  private get team(): Team | undefined { return this.f.others.get(this.f.id())?.team; }
  private get free() { return this.f.me.table === null && this.f.me.car === null; }
  private get match() { const p = this.g?.phase; return p === 'play' || p === 'count' || p === 'goal'; }
  /** May I touch the ball now? */
  private get may() { const { g } = this; return !!g && this.free && performance.now() > this.stunned && !this.flight.b.in && (g.phase === 'free' || g.phase === 'over' || (g.phase === 'play' && !!this.team && (!g.alone || this.alone))); }
  /** Do I play this round alone? Then I am the only one in a team. */
  private get alone() { return !!this.g?.alone && !!this.team; }
  private far() { const b = this.flight.b; return Math.hypot(b.x - this.f.me.x, b.y - this.f.me.y); }
  private ready() { return this.free && onPitch(this.f.me.x, this.f.me.y, 1) && (this.match ? !!this.team : this.may && this.far() < 2); }
  /** The ball is at my feet. */
  private has(now: number) { const b = this.flight.b; return this.mine && this.far() < 1.9 && this.own.id === this.f.id() && owns(now - this.touchedAt - 150, this.far(), Math.hypot(b.vx, b.vy)) && this.touchedAt > this.kickedAt; }
  leave() { this.ask('off'); }
  private ask(what: string) {
    if (what === 'cam') { this.wide = !this.wide; this.film.cut(); try { localStorage.setItem('prolet-football-camera', this.wide ? 'wide' : 'near'); } catch { /* storage blocked */ } this.drew = ''; return; }
    this.f.here(); this.f.send({ t: 'football', do: what === '1' ? 1 : what === '2' ? 2 : what === 'off' ? 'off' : 'start' });
  }

  hear(m: Extract<ServerMsg, { t: 'football' | 'ball' | 'feet' | 'kickoff' }>) {
    const now = performance.now();
    if (m.t === 'kickoff') { this.slide = null; this.stunned = 0; this.hold = this.wants = 0; this.f.stand(m.at[0], m.at[1], m.d); this.was.vx = this.was.vy = 0; this.film.cut(); return; }
    if (m.t === 'feet') return this.other(m.id, m.k, now);
    if (m.t === 'football') {
      const old = this.g, near = onPitch(this.f.me.x, this.f.me.y, WATCH * 0.6); this.g = m.g; this.gAt = now; this.drew = '';
      if (m.g.phase === 'count' && old?.phase !== 'count') { this.wind = 1; this.tired = false; }
      if (!near || !old) return; const at = [MID.x, MID.y] as const, goal = m.g.phase === 'goal' && old.phase !== 'goal' && !!m.g.say;
      if (goal) { this.f.sound('crowd', crowd, ...at, 0.7); this.cry(m.g.say!.split('!')[0] + (m.g.say!.includes('!') ? '!' : '')); if (!m.g.alone) { this.f.burst({ kind: 'paper', x: this.flight.b.x, y: MID.y, h: 2.4, at: now }); this.film.goal(now); } if (this.own.id && !m.g.say!.startsWith('Автогол')) this.doing.set(this.own.id, { k: 'cheer', at: now + 250 }); }
      if (m.g.phase === 'play' && old.phase !== 'play') this.f.sound('whistle', blow(0.55), ...at, m.g.alone && old.phase === 'goal' ? 0 : 0.5); if (m.g.phase === 'over' && old.phase !== 'over') { this.f.sound('whistle', blow(0.35), ...at, 0.5); this.f.sound('whistle2', blow(0.9), ...at, 0.5, 0.45); this.cry(m.g.say ?? ''); }
      return;
    }
    if (m.n < this.n && m.by) return; this.n = m.n; const b = unpack(m.b), here = this.flight.to(now), me = m.by === this.f.id(), v = Math.hypot(b.vx, b.vy), k: Keeps | undefined = m.k && { y: [m.k[0], m.k[1]], v: [m.k[2], m.k[3]] };
    if (me && Math.hypot(b.x - here.x, b.y - here.y) < 1.3) { if (k) this.flight.k = k; return; } // my own touch: seen here already
    if (m.by) this.own = { id: m.by, at: m.free ? -Infinity : now }; else this.notNow = now + 220;
    if (m.by && !me && v > 5) { this.f.sound('thud', thud, b.x, b.y, Math.min(0.7, v / 30)); if (m.free) this.doing.set(m.by, { k: 'kick', at: now - 170 }); }
    const s = this.slip; s[0] += here.x - b.x; s[1] += here.y - b.y; s[2] += here.z - b.z; if (Math.hypot(s[0], s[1]) > 4) s.fill(0);
    this.flight = new Flight(b, now, k); this.mine = me;
  }
  /** Somebody turns, slides, or loses the ball. */
  private other(id: string, k: Skill, now: number) {
    const me = id === this.f.id(), p = this.seen.get(id) ?? this.f.me;
    if (k === 'spin' || k === 'cut') this.guard = { id, until: now + GUARD }; else if (k !== 'slide') { this.f.sound('thud', thud, p.x, p.y, 0.5); if (me) { this.stunned = now + STUN[k]; this.down_ = k === 'fall'; this.mine = false; this.hold = this.wants = 0; if (this.f.touch) navigator.vibrate?.(60); } }
    if (!me || k === 'trip' || k === 'fall') this.doing.set(id, { k, at: now }); if (!me && k !== 'trip' && k !== 'fall') this.f.sound('whoosh', whoosh, p.x, p.y, 0.25);
  }
  private cry(text: string) { if (!text) return; const { big } = this; big.textContent = text; big.hidden = false; big.getAnimations().forEach((a) => { a.currentTime = 0; }); clearTimeout(this.crying); this.crying = window.setTimeout(() => { big.hidden = true; }, 2000); }
  private crying = 0;

  /* ---------- my feet ---------- */
  /** Where I aim: where I steer, or else where I look. */
  private get aim() { const [x, y] = this.want; return Math.hypot(x, y) > 0.2 ? Math.atan2(x, y) : this.was.angle; }
  private down() { if (!this.hold) this.hold = performance.now(); }
  private strength(now: number) { return Math.min(1, Math.max(0, now - this.hold - 90) / FULL); }
  private up() { if (!this.hold) return; const now = performance.now(); this.wantsK = this.strength(now); this.hold = 0; this.wants = now + 420; this.shoot(now); }
  private inside(x: number, y: number): Ball { return still(Math.max(FIELD.x0 + R, Math.min(FIELD.x1 - R, x)), Math.max(FIELD.y0 + R, Math.min(FIELD.y1 - R, y))); }
  /** Who of my team would get it if I played it this way, and where they will be by then. */
  private mate(angle: number, most = 0.8): { x: number; y: number; id: string } | null {
    const { me } = this.f, { team } = this; let best: { x: number; y: number; id: string } | null = null, least = Infinity; if (!team || this.g?.alone) return null;
    for (const [id, p] of this.seen) { if (id === this.f.id() || this.f.others.get(id)?.team !== team) continue; const d = Math.hypot(p.x - me.x, p.y - me.y), off = Math.abs(turned(Math.atan2(p.x - me.x, p.y - me.y) - angle)); if (d < 1.5 || off > most) continue; const cost = off * 9 + d * 0.12; if (cost < least) { least = cost; const t = 0.19 + d / 13, q = this.inside(p.x + p.vx * t, p.y + p.vy * t); best = { x: q.x, y: q.y, id }; } }
    return best;
  }
  /** Kicks, or waits a moment for the ball to come. */
  private shoot(now: number) {
    const b = this.flight.to(now); if (!this.may || this.far() > REACH || b.z > 1.5 || this.robbed(now)) return; this.wants = 0; const { me } = this.f, { aim, team } = this, k = this.wantsK * (this.tired ? 0.75 : 1);
    // From in front of the foot, never through the wire
    const from = { ...this.inside(me.x + Math.sin(aim) * 0.5, me.y + Math.cos(aim) * 0.5), z: Math.min(b.z, 0.5) }, to = this.mate(aim), tap = this.wantsK < TAP;
    const sent = team && !tap && goalward(from, aim, team) ? shot(from, aim, k, team) : to && tap ? pass(from, to.x, to.y) : to ? lob(from, to.x, to.y) : kick(from, aim, tap ? 0 : k);
    this.kickedAt = now; this.wear(WIND.shot * this.wantsK); this.put(sent, now, 'kick'); this.doing.set(this.f.id(), { k: 'kick', at: now - 170 }); this.f.here(); this.f.sound('thud', thud, me.x, me.y, 0.35 + 0.5 * this.wantsK); if (this.wantsK > 0.5) this.f.sound('whoosh', whoosh, me.x, me.y, 0.3);
  }
  private put(b: Ball, now: number, how: How = 'feet') { if (how === 'tackle' || this.theirs(now)) this.f.here(); /* a duel is decided by where we both are */ const o = this.flight.b, s = this.slip; s[0] += o.x - b.x; s[1] += o.y - b.y; s[2] += o.z - b.z; this.flight = new Flight(b, now, this.flight.k); this.mine = true; this.touchedAt = now; this.own = { id: this.f.id(), at: how === 'kick' ? -Infinity : now }; this.f.send({ t: 'football', do: 'touch', b: pack(b), how }); }
  private rival(id: string) { return id !== this.f.id() && (this.g?.phase !== 'play' || this.f.others.get(id)?.team !== this.team); }
  /** It is at the feet of somebody I play against. */
  private theirs(now: number) { const { id, at } = this.own, p = this.seen.get(id), b = this.flight.b; return !!id && this.rival(id) && owns(now - at, p ? Math.hypot(p.x - b.x, p.y - b.y) : 9, Math.hypot(b.vx, b.vy)); }
  /** Somebody else has it, and I cannot get at it now. */
  private robbed(now: number) {
    if (now < this.notNow) return true; if (!this.theirs(now)) return false; const { id } = this.own; if (this.guard.id === id && now < this.guard.until) return true;
    const p = this.seen.get(id), b = this.flight.b; return !!p && !wins(this.far(), Math.hypot(p.x - b.x, p.y - b.y));
  }
  /** With the ball: around somebody. Without it: a slide for it. */
  private skill() {
    const now = performance.now(), { me } = this.f, w = this.was, v = Math.hypot(w.vx, w.vy), id = this.f.id(); if (!this.ready() || now < this.skillAt || now < this.stunned || this.slide || (this.g?.phase !== 'play' && this.match)) return;
    if (this.has(now)) {
      if (this.costs && this.wind < WIND.skill) return; this.wear(WIND.skill); const steer = Math.hypot(...this.want) > 0.2, to = steer ? Math.atan2(...this.want) : w.angle, k = v > 1 && steer && Math.abs(turned(to - Math.atan2(w.vx, w.vy))) > 0.5 ? 'cut' : 'spin';
      this.skillAt = now + AGAIN.skill; this.burstTo = now + GUARD; this.f.here(); this.f.send({ t: 'football', do: k }); this.guard = { id, until: now + GUARD }; const q = this.inside(me.x + Math.sin(to) * 0.6, me.y + Math.cos(to) * 0.6), fast = k === 'cut' ? 7 : Math.max(3.5, v * 1.2); q.vx = Math.sin(to) * fast; q.vy = Math.cos(to) * fast; this.put(q, now); this.doing.set(id, { k, at: now }); this.f.sound('whoosh', whoosh, me.x, me.y, 0.3); return;
    }
    if (this.costs && this.wind < WIND.slide * 0.7) return; this.wear(WIND.slide); const b = this.flight.b, t = 0.18, bx = b.x + b.vx * t - me.x, by = b.y + b.vy * t - me.y, d = Math.hypot(bx, by), at = d < 4.5 && (Math.hypot(...this.want) < 0.2 || Math.abs(turned(Math.atan2(bx, by) - this.aim)) < 1.1) ? Math.atan2(bx, by) : this.aim;
    this.skillAt = now + AGAIN.slide; this.slide = { at: now, dx: Math.sin(at), dy: Math.cos(at), won: false }; this.f.here(); this.f.send({ t: 'football', do: 'slide' }); this.doing.set(id, { k: 'slide', at: now }); this.f.sound('whoosh', whoosh, me.x, me.y, 0.45);
  }
  /** Pushes the ball along while I run, and stops it when I stand. */
  private feet(now: number) {
    const { me } = this.f, b = this.flight.b, w = this.was, v = Math.hypot(w.vx, w.vy), d = this.far(), { slide } = this; if (!this.may || now - this.kickedAt < 330 || !onPitch(me.x, me.y, 0.4)) return;
    if (slide) { if (!slide.won && now - slide.at < 560 && d < 1.35 && b.z < 0.6 && now > this.notNow && !(this.guard.id === this.own.id && now < this.guard.until && this.rival(this.own.id))) { slide.won = true; const q = this.inside(b.x + slide.dx * 0.3, b.y + slide.dy * 0.3); q.vx = slide.dx * 7.5; q.vy = slide.dy * 7.5; this.put(q, now, 'tackle'); this.f.sound('thud', thud, me.x, me.y, 0.6); } return; }
    if (b.z > 0.9 || now - this.touchedAt < 70 || this.robbed(now)) return; const s = Math.hypot(b.vx, b.vy);
    // I brake with the ball at my feet: it stops with me
    if (this.mine && s > 2 && v < s * 0.55 && d < 1.9 && now - this.touchedAt < 450) { const k = Math.min(1, 0.7 / (d || 1)), q = this.inside(me.x + (b.x - me.x) * k, me.y + (b.y - me.y) * k); q.vx = w.vx; q.vy = w.vy; return this.put(q, now); }
    // A long leg for a ball that is somebody else's
    const theirs = this.theirs(now); if (theirs && Math.hypot(...this.want) < 0.2) return; /* pushed around is not going for it */ if (now - this.touchedAt < 105 || d > (this.mine ? 1.15 : theirs ? 1.05 : FOOT)) return;
    if (v > 0.8) {
      const ux = w.vx / v, uy = w.vy / v, same = s > 0.5 ? (b.vx * ux + b.vy * uy) / s : -1; if (this.mine && d > FOOT && same > 0.93) return; if (((b.x - me.x) * ux + (b.y - me.y) * uy) / (d || 1) < -0.6 && !this.mine) return;
      const q = this.inside(me.x + ux * 0.62, me.y + uy * 0.62), fast = v * 1.04 + 0.5; q.vx = ux * fast; q.vy = uy * fast; this.put(q, now); if (v > 4) this.f.sound('thud', thud, me.x, me.y, 0.1);
    } else if (s > 0.6 && !theirs) { /* standing there is not enough to take it from somebody */ const q = this.inside(b.x, b.y); if (s > 17 && !this.mine) { q.vx = b.vx * -0.25; q.vy = b.vy * -0.25; } this.put(q, now); this.f.sound('thud', thud, me.x, me.y, Math.min(0.35, s / 30)); }
  }

  /* ---------- my legs ---------- */
  /** Wind only counts in a match. */
  private get costs() { return this.g?.phase === 'play' && !!this.team; }
  private wear(n: number) { if (this.costs) this.wind = Math.max(0, this.wind - n); }
  /** Where my legs go by themselves: on, in a slide; nowhere, on the ground and before the whistle. dx, dy: where my hands steer. */
  steer(dx: number, dy: number, now: number): [number, number, boolean] | null {
    this.want = [dx, dy]; const { slide } = this; if (!this.g || !this.free) return null;
    if (slide) { const t = now - slide.at; if (t < 480) return [slide.dx, slide.dy, true]; if (t < (slide.won ? 620 : LASTS.slide)) return [0, 0, false]; this.slide = null; }
    if ((now < this.stunned && this.down_) || (this.team && this.g.phase === 'count' && onPitch(this.f.me.x, this.f.me.y, 2))) return [0, 0, false]; return null;
  }
  /** How fast I am, of what I would be. */
  pace(run: boolean, dt: number, now: number): number {
    if (!this.shown.on || !this.free) { this.wind = 1; this.tired = false; return 1; }
    const has = this.has(now), v = Math.hypot(this.was.vx, this.was.vy); this.wind = Math.max(0, Math.min(1, this.wind + dt * (!this.costs ? 0.5 : run && !this.tired && v > 4 ? (has ? WIND.ball : WIND.run) : v > 0.5 ? WIND.walk : WIND.stand))); if (this.wind <= 0) this.tired = true; else if (this.wind > WIND.again) this.tired = false;
    if (this.slide) return 1.5 - 0.9 * Math.min(1, (now - this.slide.at) / 480); if (now < this.stunned) return 0.35; if (now < this.burstTo) return 1.3; return (run && has ? 0.92 : 1) * (run && this.tired ? 0.62 : 1);
  }

  /* ---------- every picture ---------- */
  dress(actors: Actor[], now: number, flat = true) {
    const { me } = this.f, { shown, was, slip } = this, near = !!this.g && onPitch(me.x, me.y, WATCH + 10), dt = Math.min(0.1, (now - was.at) / 1000), id = this.f.id(); this.flat = flat; this.tv = null;
    for (const a of actors) { const t = this.f.others.get(a.id)?.team; if (t && !isPig(a.outfit.look)) a.outfit = this.bib(a, t); else if (this.bibs.size) this.bibs.delete(a.id); }
    shown.on = near; if (!near) { if (!this.box.hidden || !this.shot.hidden) this.box.hidden = this.shot.hidden = this.trick.hidden = this.lungs.hidden = true; this.hold = 0; this.slide = null; this.seen.clear(); was.x = me.x; was.y = me.y; was.at = now; document.body.classList.remove('footy', 'match'); return; }
    if (dt > 0) { const k = 1 - Math.exp(-dt * 25), jump = Math.hypot(me.x - was.x, me.y - was.y) > 2; was.vx += ((jump ? 0 : (me.x - was.x) / dt) - was.vx) * k; was.vy += ((jump ? 0 : (me.y - was.y) / dt) - was.vy) * k; } was.x = me.x; was.y = me.y; was.at = now;
    const mine = actors.find((a) => a.id === id); if (mine) was.angle = Math.hypot(was.vx, was.vy) > 1 ? Math.atan2(was.vx, was.vy) : mine.angle ?? (mine.heading ?? 0) * Math.PI / 4;
    for (const a of actors) { if (a.npc || !this.f.others.has(a.id) || !onPitch(a.x, a.y, 4)) { this.seen.delete(a.id); continue; } const o = this.seen.get(a.id), t = o ? (now - o.at) / 1000 : 0, k = 1 - Math.exp(-t * 10); if (o && t > 0) { const far = Math.hypot(a.x - o.x, a.y - o.y) > 2; o.vx += ((far ? 0 : (a.x - o.x) / t) - o.vx) * k; o.vy += ((far ? 0 : (a.y - o.y) / t) - o.vy) * k; o.x = a.x; o.y = a.y; o.at = now; } else if (!o) this.seen.set(a.id, { x: a.x, y: a.y, vx: 0, vy: 0, at: now }); }
    const hit = (what: Heard, b: Ball) => { const v = Math.hypot(b.vx, b.vy); if (what === 'wire' && v > 1.5) this.f.sound('rattle', rattle, b.x, b.y, Math.min(0.5, v / 22)); else if (what === 'post') { this.f.sound('clang', clang, b.x, b.y, 0.4); if (this.match) this.f.sound('ooh', crowd, MID.x, MID.y, 0.3); } else if (what === 'board') { this.f.sound('thud', thud, b.x, b.y, 0.6); if (v > 4) this.f.sound('ooh', crowd, MID.x, MID.y, 0.25); } else if (what === 'bounce') this.f.sound('thud', thud, b.x, b.y, 0.1); };
    this.flight.to(now, hit); if (this.wants) { if (now > this.wants) this.wants = 0; else this.shoot(now); } this.feet(now);
    const b = this.flight.b, left = Math.exp(-dt * 13), ox = shown.x, oy = shown.y; for (let i = 0; i < 3; i++) slip[i] *= left;
    // Between two steps of the rules, so that it does not stutter on fast screens
    const part = (now - this.flight.at) / 1000; shown.x = b.x + b.vx * part + slip[0]; shown.y = b.y + b.vy * part + slip[1]; shown.z = Math.max(0, b.z + (b.z > 0 ? b.vz * part : 0) + slip[2]);
    const keep = this.flight.k; for (const i of [0, 1]) { const o = shown.boards[i]; shown.boards[i] = !keep?.v[i] ? null : o === null ? keep.y[i] : o + (keep.y[i] - o) * (1 - Math.exp(-dt * 18)); }
    for (const [who, d] of this.doing) { const t = now - d.at, a = actors.find((q) => q.id === who); if (t > LASTS[d.k] || !a) { if (t > 0) this.doing.delete(who); continue; } if (t < 0 || a.seat) continue; if (d.k === 'spin') a.angle = (a.angle ?? 0) + Math.PI * 2 * ease(t / LASTS.spin); if (!flat) a.raise = { k: d.k, t: t / 1000, side: 0 } satisfies Act; }
    // The camera on the long side, and the goal once more
    const { team, match, film } = this; shown.rings.length = 0; let again = false;
    if (!flat && team && this.wide && this.free && (match || this.g!.phase === 'over') && onPitch(me.x, me.y, 3)) {
      film.record(now, actors, [shown.x, shown.y, shown.z], [...shown.boards], (a) => onPitch(a.x, a.y, 2)); const p = this.g!.phase === 'goal' && film.again(now) ? film.play(now, actors) : null; again = !!p;
      if (p) { [shown.x, shown.y, shown.z] = p.ball; shown.boards = [...p.boards]; this.tv = p.shot; } else this.tv = film.live(me, shown, dt, team);
    } else film.cut();
    this.box.classList.toggle('again', again); shown.dx = shown.x - ox; shown.dy = shown.y - oy; if (Math.hypot(shown.dx, shown.dy) > 3) shown.dx = shown.dy = 0;
    document.body.classList.toggle('match', this.on); const ready = this.ready(), has = this.has(now); if (team && match && !again && this.free) { shown.rings.push({ x: me.x, y: me.y, team, me: true }); const to = has || this.wants || this.hold ? this.mate(this.aim) : null, p = to && this.seen.get(to.id); if (p) shown.rings.push({ x: p.x, y: p.y, team, me: false }); }
    if (this.shot.hidden === ready) { this.shot.hidden = this.trick.hidden = !ready; document.body.classList.toggle('footy', ready); } const tired = ready && this.costs; if (this.lungs.hidden === tired) this.lungs.hidden = !tired; if (tired) { this.lungs.style.setProperty('--k', this.wind.toFixed(3)); this.lungs.classList.toggle('low', this.tired || this.wind < 0.2); }
    if (!ready) this.hold = 0; else { const k = this.hold ? this.strength(now) : 0; this.shot.style.setProperty('--k', k.toFixed(3)); this.shot.classList.toggle('near', this.far() < REACH); this.shot.classList.toggle('much', k > TOO_MUCH); this.trick.classList.toggle('near', now > this.skillAt); const word = has || !match ? 'Финта' : 'Одземи', s = this.trick.querySelector('span')!; if (s.textContent !== word) s.textContent = word; }
    if (now - this.looked > 120) { this.looked = now; this.draw(now); }
  }
  private bib(a: Actor, t: Team) { const o = a.outfit, key = `${t}${JSON.stringify(o)}`, had = this.bibs.get(a.id); if (had?.key === key) return had.outfit; const look = [...o.look] as Look; look[3] = BIBS[t]; const outfit = { ...o, look, wear: undefined }; this.bibs.set(a.id, { key, outfit }); return outfit; }
  private draw(now: number) {
    const { g, box, team } = this, { me } = this.f; if (!g) return; const close = onPitch(me.x, me.y, 5), show = close || (g.phase !== 'free' && onPitch(me.x, me.y, 25)); if (box.hidden === show) box.hidden = !show; if (!show) return;
    const left = Math.max(0, g.left - (g.phase === 'goal' ? 0 : now - this.gAt)), [a, b] = g.teams, playing = this.match, both = !!(a.length && b.length), idle = !playing && close && this.free, again = box.classList.contains('again');
    const middle = g.phase === 'count' ? String(Math.ceil(left / 1000)) : g.phase === 'free' ? ':' : g.phase === 'over' ? 'крај' : clock(left);
    const keys = this.f.touch ? 'Кратко „Шут“ е пас, држи за шут' : 'E пас, држи E за шут, Space финта или одземање';
    const text = again ? 'Повторно' : g.phase === 'over' ? g.say ?? '' : playing ? (team ? (g.phase === 'count' ? (g.alone ? 'Измами го нацртаниот голман!' : `Напаѓаш ${team === 1 ? 'надесно' : 'налево'}. ${keys}`) : g.say ?? (g.alone ? (left > ALONE - 9000 ? keys : 'Што повеќе голови за една минута') : left > MATCH - 20_000 ? keys : `Напаѓаш ${team === 1 ? 'надесно' : 'налево'}`)) : g.say ?? 'Се игра натпревар') : team ? (both ? 'Може да почнете' : 'Почни сам, или почекај противник') : `Избери екипа${g.best ? ` · Денес најмногу: ${g.best.name}, ${g.best.n}` : ''}`;
    const s = g.stats, more = g.phase === 'over' && s ? `Удари ${s.shots[0]} : ${s.shots[1]} · Топка ${s.ball}% : ${100 - s.ball}%${s.star ? ` · Најдобар: ${s.star}` : ''}` : '';
    const key = this.f.touch ? () => '' : (k: string) => `<kbd>${k}</kbd>`, full = (t: Team) => g.teams[t - 1].length >= 3, pick = (t: Team) => `<button type="button" class="t${t}${team === t ? ' on' : ''}" data-do="${t}"${full(t) && team !== t ? ' disabled' : ''}>${key(String(t))}${TEAMS[t]} ${g.teams[t - 1].length}/3</button>`;
    const cam = team && !this.flat && (playing || g.phase === 'over') ? `<button type="button" class="cam" data-do="cam" aria-label="Смени камера">${key('3')}Камера</button>` : '';
    const score = playing || g.phase === 'over' ? `<div class="score">${g.alone ? `<b class="t1">${g.score[0]}</b><time>${middle}</time>` : `<em class="t1">ЦРВ</em><b class="t1">${g.score[0]}</b><time>${middle}</time><b class="t2">${g.score[1]}</b><em class="t2">СИН</em>`}${cam}</div>` : '<strong>Мал фудбал</strong>';
    const html = `${score}<small></small>${more ? '<small></small>' : ''}${idle ? `<div class="row">${pick(1)}${pick(2)}${team ? `<button type="button" class="go" data-do="start">${key('U')}${both ? 'Почни' : 'Сам: 1 минута'}</button><button type="button" class="off" data-do="off" aria-label="Излези од екипата">×</button>` : ''}</div>` : ''}`;
    if (html + text + more === this.drew) return; this.drew = html + text + more; box.innerHTML = html; const lines = box.querySelectorAll('small'); lines[0].textContent = text; if (more) lines[1].textContent = more; // names are never put into the page as HTML
  }
  /** On the flat map there is no picture of it: the goals, the ball with its shadow, and the painted keeper. `s`: pixels of the canvas to one of the page. */
  paint(c: CanvasRenderingContext2D, s: number) {
    const { shown } = this; if (!shown.on) return; const at = (x: number, h: number, y: number): [number, number] => { const q = this.f.spot(x, h, y)!; return [q[0] * s, q[1] * s]; }, m = at(1, 0, 0)[0] - at(0, 0, 0)[0], line = (...p: [number, number][]) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };
    c.save(); c.lineJoin = 'round';
    for (const [x, back] of [[FIELD.x0, -GOAL.deep], [FIELD.x1, GOAL.deep]]) { const a = MID.y - GOAL.half, b = MID.y + GOAL.half, h = GOAL.high; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, m * 0.03); for (let i = 0; i <= 8; i++) { const y = a + ((b - a) * i) / 8; line(at(x, h, y), at(x + back, h * 0.9, y), at(x + back, 0, y)); } for (let i = 0; i < 5; i++) line(at(x + back, (h * i) / 5, a), at(x + back, (h * i) / 5, b)); c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, m * 0.1); line(at(x, 0, a), at(x, h, a), at(x, h, b), at(x, 0, b)); }
    for (const g of shown.rings) { const [x, y] = at(g.x, 0, g.y); c.strokeStyle = g.me ? '#ffe07a' : '#fff'; c.lineWidth = Math.max(1.5, m * 0.07); c.beginPath(); c.ellipse(x, y, m * 0.55, m * 0.3, 0, 0, 7); c.stroke(); }
    for (const i of [0, 1] as const) { const w = shown.boards[i]; if (w === null) continue; const [x, y1] = at(boardX(i), 0, w), y0 = at(boardX(i), BOARD.high, w)[1]; c.fillStyle = '#1d6b4a'; c.fillRect(x - m * 0.32, y0 + (y1 - y0) * 0.25, m * 0.64, (y1 - y0) * 0.75); c.fillStyle = '#eab58a'; c.beginPath(); c.arc(x, y0 + (y1 - y0) * 0.14, m * 0.18, 0, 7); c.fill(); }
    const [gx, gy] = at(shown.x, 0, shown.y), [x, y] = at(shown.x, shown.z + R, shown.y), r = Math.max(3 * s, m * R * 1.5); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(gx, gy, r, r * 0.5, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#1c1420'; c.lineWidth = Math.max(1, r * 0.18); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#1c1420'; const roll = (shown.x + shown.y) * 3; for (let i = 0; i < 3; i++) { const q = roll + i * 2.1; c.beginPath(); c.arc(x + Math.cos(q) * r * 0.55, y + Math.sin(q * 0.8) * r * 0.55, r * 0.24, 0, 7); c.fill(); } c.restore();
  }
  reset() { this.g = null; this.n = -1; this.hold = 0; this.shown.on = false; this.box.hidden = this.shot.hidden = this.trick.hidden = this.lungs.hidden = this.big.hidden = true; this.tv = null; this.doing.clear(); this.seen.clear(); document.body.classList.remove('footy', 'match'); this.bibs.clear(); this.drew = ''; }
}
