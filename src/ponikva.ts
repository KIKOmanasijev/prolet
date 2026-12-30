/** Пониква for me: the way up and down, the boards, the sledge under me and behind me, the lift, and the clock on the slope. */
import { crossed, FARE, FINISH, groundAt, hillAt, inHut, JUMPS, LIFT, LIFT_LONG, LIFT_SPEED, onLift, PX, PY, RACK, SEASON_OFF, sledge, snowy, SPOTS, START, touching, tripAt, up, type By, type PonikvaTold, type Slide } from '../shared/ponikva.js';
import type { ClientMsg, Player } from '../shared/protocol.js';
import type { Burst } from './bursts.js';
import type { Choice } from './ask.js';
import type { Actor } from './render.js';
import { Ride } from './ponikva-ride.js';
import type { Slider } from './three/ponikva.js';
import './ponikva.css';

export interface Host {
  me: { x: number; y: number; vx: number; vy: number; dir: 0 | 1 | 2 | 3; moving: boolean; table: number | null; car: number | null; carSeat: number | null }; id(): string; others: Map<string, Player & { body: { x: number; y: number } }>; touch: boolean;
  send(m: ClientMsg): void; here(): void; /** puts me there and looks this way (0 south, a quarter east) */ put(x: number, y: number, d: 0 | 1 | 2 | 3, angle: number): void; /** the car I sit in stands there now */ park(car: number, x: number, y: number, a: number): void; /** how fast the car goes that I drive */ speed(): number;
  ask(title: string, text: string, choices: Choice[]): void; asking(): boolean; toast(text: string): void; info(text: string): void; near(): boolean; /** something with a car stands there */ avoid(x: number, y: number): boolean; coins(): number;
  sound(name: string, make: (rate: number) => Float32Array<ArrayBuffer>, x: number, y: number, loud: number, after?: number): void; burst(b: Burst): void; /** builds the mountain, if there is anything to build */ climb(): Promise<unknown>; /** which way I look */ facing(): number; /** 0 by day, 1 at night */ night(): number; crash(v: number): void;
}
export interface Use { label: string; tap?: string | null; x: number; y: number; hint: boolean; run: () => void }
/** The wind and the snow under the runners. */
const glideSound = (rate: number) => { const n = Math.floor(rate * 1.1), out = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a += (w - a) * 0.22; b += (a - b) * 0.03; out[i] = (a - b) * 1.5 * Math.sin((Math.PI * i) / n) ** 2; } return out; };
const thud = (rate: number) => { const n = Math.floor(rate * 0.3), out = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) { const t = i / rate; a += (Math.random() * 2 - 1 - a) * 0.12; out[i] = (a * 2 + Math.sin(2 * Math.PI * 70 * t) * 0.5) * Math.exp(-t * 16); } return out; };
const beep = (f: number, long: number) => (rate: number) => { const n = Math.floor(rate * long), out = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / rate; out[i] = 0.35 * Math.sin(2 * Math.PI * f * t) * Math.min(1, t * 200) * Math.min(1, (long - t) * 30); } return out; };
export const clock = (ms: number) => { const s = ms / 1000; return s < 60 ? `${s.toFixed(1)} с` : `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), dirOf = (a: number): 0 | 1 | 2 | 3 => { const x = Math.sin(a), y = Math.cos(a); return Math.abs(x) > Math.abs(y) ? (x > 0 ? 2 : 1) : y > 0 ? 0 : 3; };

export class Ponikva {
  private box = document.createElement('div'); private drew = ''; private ride_: Ride; private slide: Slide | null = null; private lifted: { at: number; from: number } | null = null; private run: { at: number } | null = null; private result: { text: string; help: string; until: number } | null = null;
  private trails = new Map<string, { x: number; y: number }>(); private hissAt = 0; private sent = 0; private asked = false; private best = 0; private stillSince = 0;
  sleds: Slider[] = [];
  constructor(hud: HTMLElement, private h: Host) { this.box.id = 'slope'; this.box.hidden = true; this.box.setAttribute('role', 'status'); hud.append(this.box); this.ride_ = new Ride(h.touch); }
  private get sled() { return this.h.others.get(this.h.id())?.sled; }
  /** On the way there or back: nothing else to do meanwhile. */
  get away() { return this.ride_.on; }
  /** The sledge or the lift moves me, not my legs. */
  get rides() { const s = this.sled; return s === 2 || s === 3 || s === 4; }

  hear(m: { t: string }): boolean {
    if (m.t === 'trip') { this.go(m as Extract<PonikvaTold, { t: 'trip' }>); return true; }
    if (m.t === 'sledged') { this.told(m as Extract<PonikvaTold, { t: 'sledged' }>); return true; }
    return false;
  }
  private go(m: Extract<PonikvaTold, { t: 'trip' }>) {
    const { h } = this; this.stop(); this.asked = true; h.me.vx = h.me.vy = 0;
    if (m.car) h.park(...m.car); h.put(m.x, m.y, m.d, m.car ? Math.PI - m.car[3] : m.home ? 0 : Math.PI);
    this.ride_.start(m.by, m.home, h.night(), m.home ? Promise.resolve() : h.climb(), () => { h.info(m.home ? 'Стигна во Кочани' : 'Добредојде на Пониква! Санки има кај лифтот, а топол чај во куќарката.'); });
  }
  private told(m: Extract<PonikvaTold, { t: 'sledged' }>) {
    const { h } = this, mine = m.id === h.id(), rider = h.others.get(h.id())?.on === m.id, p = h.others.get(m.id); if (p) h.burst({ kind: 'paper', x: p.x, y: p.y, h: 1.8, at: performance.now() });
    if (m.record) h.toast(`Нов рекорд на патеката! ${m.name}: ${clock(m.ms)}`); else if (!mine && !rider) h.toast(`${m.name} ја помина патеката за ${clock(m.ms)}`);
    if (!mine && !rider) return; if (mine && m.best) this.best = m.ms;
    this.result = { text: `${clock(m.ms)}${m.record ? ' · рекорд на патеката!' : m.best ? ' · твое најдобро!' : ''}`, help: m.top && !m.record ? `Рекорд: ${m.top.name}, ${clock(m.top.ms)}` : 'Лифтот те враќа горе', until: performance.now() + 7000 };
  }

  /* ---------- what E does ---------- */
  use(): Use | null {
    const { h } = this, { me } = h, sled = this.sled; if (me.table !== null || this.away) return null;
    if (me.car !== null) return null; const here = (label: string, run: () => void, tap?: string): Use => ({ label, tap: tap ?? label, x: me.x, y: me.y - 1.4, hint: false, run }), ask = (what: 'take' | 'ride' | 'pull' | 'lift' | 'leave') => () => { h.here(); h.send({ t: 'sled', do: what }); };
    if (!up(me.x)) return tripAt('bus', me.x, me.y) ? { label: 'Автобус за Пониква', tap: 'За Пониква', x: me.x, y: me.y - 1.6, hint: true, run: () => this.offer('bus') } : null;
    if (sled === 4) return here('Стани од санката', ask('pull'), 'Стани'); if (sled === 3) return here('Пушти се од лифтот', ask('pull'), 'Пушти се');
    if (sled === 2) return (this.slide?.v ?? 0) > 3.5 ? null : here('Стани и влечи ја санката', ask('pull'), 'Стани');
    const x = me.x - PX, y = me.y - PY, by = (p: readonly number[], r: number) => Math.hypot(x - p[0], y - p[1]) < r, at = (p: readonly number[], label: string, run: () => void, tap = label): Use => ({ label, tap, x: p[0] + PX, y: p[1] + PY - 1, hint: true, run });
    const n = SPOTS.findIndex((s) => by(s.board, 1.9)); if (n >= 0) return at(SPOTS[n].board, 'Каде сакаш да одиш?', () => this.boards(n), 'Табла');
    if (sled === 1) { if (by(LIFT[0], 4.8)) return at(LIFT[0], 'Качи се на лифтот', ask('lift'), 'На лифт'); if (by(RACK, 2.6)) return at(RACK, 'Остави ја санката', ask('leave')); return h.near() || inHut(me.x, me.y) ? null : here('Седни на санката', ask('ride'), 'Седни'); }
    const free = [...h.others.values()].find((p) => p.sled === 2 && p.id !== h.id() && Math.hypot(p.body.x - me.x, p.body.y - me.y) < 2.6 && ![...h.others.values()].some((q) => q.sled === 4 && q.on === p.id)); if (free) return { label: `Седни зад ${free.name}`, tap: 'Седни позади', x: free.body.x, y: free.body.y - 1, hint: true, run: () => { h.here(); h.send({ t: 'sled', do: 'behind', who: free.id }); } };
    if (by(RACK, 3.2)) return at(RACK, 'Земи санка', ask('take')); if (tripAt('bus', me.x, me.y)) return { label: 'Назад во Кочани', tap: 'Кон дома', x: me.x, y: me.y - 1.6, hint: true, run: () => this.offer('home') };
    return null;
  }
  private offer(what: 'bus' | 'home') {
    const { h } = this, trip = (by: By, home?: true) => () => { h.here(); h.send({ t: 'trip', by, ...(home && { home }) }); };
    if (what === 'home') return h.ask('Назад во Кочани', `Имаш ${h.coins()} ден.`, [{ text: 'Автобус до станицата', note: `${FARE.bus} ден`, run: trip('bus', true) }, { text: 'Такси до Пролет', note: `${FARE.taxi} ден`, run: trip('taxi', true) }, { text: 'Останувам уште малку', run: () => {} }]);
    if (!snowy(Date.now())) return h.toast(SEASON_OFF);
    h.ask('Автобус за Пониква', `Горе има снег, санкање и топол чај. Имаш ${h.coins()} ден.`, [{ text: 'Качи се', note: `${FARE.bus} ден`, run: trip('bus') }, { text: 'Друг пат', run: () => {} }]);
  }
  /** One more line for whoever calls a taxi. */
  taxi(): Choice[] { const { h } = this; return up(h.me.x) || !snowy(Date.now()) ? [] : [{ text: 'Пониква, на снег', note: `${FARE.taxi} ден`, run: () => { h.here(); h.send({ t: 'trip', by: 'taxi' }); } }]; }
  private boards(n: number) { const { h } = this; h.ask('Пониква', 'Каде одиме?', SPOTS.map((s, i) => ({ s, i })).filter(({ i }) => i !== n).map(({ s }): Choice => ({ text: s.name, note: s.sub, run: () => { h.put(s.at[0] + PX, s.at[1] + PY, dirOf(s.a), s.a); this.trails.delete(h.id()); h.here(); h.info(`Стигна: ${s.name}`); } }))); }
  /** Whoever drives and stops at the sign is asked whether to go. */
  sign(x: number, y: number, v: number) {
    const { h } = this; if (!tripAt('car', x, y)) { this.asked = false; return; } if (this.asked || Math.abs(v) > 0.4 || h.asking() || this.away) return; this.asked = true; const home = up(x); if (!home && !snowy(Date.now())) return h.toast(SEASON_OFF);
    h.ask(home ? 'Назад во Кочани?' : 'Пат за Пониква', home ? 'Сите во колата одат со тебе.' : 'Деветнаесет километри нагоре, до снегот. Сите во колата одат со тебе.', [{ text: home ? 'Возиме дома' : 'Возиме горе', run: () => { h.send({ t: 'trip', by: 'car', ...(home && { home }) }); } }, { text: 'Не сега', run: () => {} }]);
  }

  /* ---------- the sledge under me ---------- */
  private stop() { this.slide = null; this.lifted = null; this.run = null; this.result = null; this.stillSince = 0; }
  /** Moves me by one step; steer to the right and gas forwards, each from -1 to 1. Gives the way I look. */
  move(dt: number, now: number, steer: number, gas: number): number {
    const { h } = this, { me } = h, sled = this.sled; let a = 0; me.vx = me.vy = 0;
    if (sled === 4) { const q = h.others.get(h.others.get(h.id())!.on ?? ''); if (q) { me.moving = Math.hypot(q.body.x - me.x, q.body.y - me.y) > 0.02; a = this.trail(q.id)?.a ?? 0; me.x = q.body.x; me.y = q.body.y; } }
    else if (sled === 3) {
      const l = (this.lifted ??= { at: now, from: Math.max(0, Math.min(0.9, (me.y - PY - LIFT[0][1]) / (LIFT[1][1] - LIFT[0][1]))) }), t = l.from + ((now - l.at) / 1000) * (LIFT_SPEED / LIFT_LONG), p = onLift(Math.min(1, t)), k = Math.min(1, (now - l.at) / 700);
      me.x += (p.x - me.x) * (k < 1 ? k * 0.3 : 1); me.y += (p.y - me.y) * (k < 1 ? k * 0.3 : 1); a = Math.atan2(LIFT[1][0] - LIFT[0][0], LIFT[1][1] - LIFT[0][1]); me.moving = true;
      if (t >= 0.985) { this.lifted = null; h.put(START.x + PX + 1.5 - Math.random() * 3, START.y + PY + 9, 3, Math.PI); this.trails.delete(h.id()); h.here(); h.send({ t: 'sled', do: 'pull' }); h.info('Горе си. Седни на санката и пушти се!'); return Math.PI; }
    } else {
      if (!this.slide) { const u = 1.5, gx = hillAt(me.x + u, me.y) - hillAt(me.x - u, me.y), gy = hillAt(me.x, me.y + u) - hillAt(me.x, me.y - u); this.slide = { v: 0, a: Math.hypot(gx, gy) > 0.12 ? Math.atan2(-gx, -gy) : h.facing(), h: 0, vh: 0 }; this.stillSince = now; }
      const s = this.slide, was = me.y, high = s.h > 0; if (s.v < 1.4 && s.h <= 0) s.a -= steer * 1.5 * dt; const to = sledge(s, me.x, me.y, dt, steer, gas < -0.3, gas > 0.3); s.a = turned(s.a);
      if (high && s.h <= 0) { h.sound('thud', thud, me.x, me.y, 0.4); h.burst({ kind: 'smoke', x: me.x, y: me.y, h: 0.2, at: now }); }
      const hit = s.h > 1.1 ? null : touching(to.x, to.y, 0.34);
      if (hit) {
        to.x += hit.x * hit.deep; to.y += hit.y * hit.deep; const into = -(Math.sin(s.a) * hit.x + Math.cos(s.a) * hit.y) * s.v;
        if (into > 0.3) { if (into > 2.5) h.crash(into); if (into > 8) { this.run = null; h.toast('Трас! Падна од санката'); s.v = 0; h.here(); h.send({ t: 'sled', do: 'pull' }); } const tx = Math.sin(s.a) + hit.x * (into / Math.max(0.1, s.v)), ty = Math.cos(s.a) + hit.y * (into / Math.max(0.1, s.v)); if (Math.hypot(tx, ty) > 0.25) s.a = Math.atan2(tx, ty); s.v = Math.max(0, s.v - into * 1.25); }
      }
      if (h.avoid(to.x, to.y)) { if (s.v > 3) h.crash(s.v); s.v = 0; } else { me.x = to.x; me.y = to.y; } a = s.a; me.moving = s.v > 0.25;
      if (crossed(START, me.x, was, me.y)) { this.run = { at: now }; this.result = null; h.sound('gate', beep(880, 0.35), me.x, me.y, 0.4); } else if (this.run && crossed(FINISH, me.x, was, me.y)) { const ms = now - this.run.at; this.run = null; this.result = { text: clock(ms), help: 'Цел!', until: now + 5000 }; h.here(); this.sent = now; h.send({ t: 'sled', do: 'done', ms }); h.sound('gate2', beep(1175, 0.6), me.x, me.y, 0.45); }
      if (s.v > 1.5 && s.h <= 0 && now > this.hissAt) { this.hissAt = now + 480; h.sound('glide', glideSound, me.x, me.y, Math.min(0.5, (s.v / 20) ** 1.3 * (groundAt(me.x, me.y) === 2 ? 0.6 : 0.8))); } if (s.v > 0.5) this.stillSince = now;
    }
    me.dir = dirOf(a); if (now - this.sent > 80 && (me.moving || now - this.stillSince < 400)) { this.sent = now; h.send({ t: 'move', x: me.x, y: me.y, d: me.dir, m: me.moving }); }
    return a;
  }

  /* ---------- every picture ---------- */
  private trail(id: string) { const s = this.sleds.find((q) => q.id === id); return s; }
  dress(actors: Actor[], now: number, dt: number, flat: boolean) {
    const { h } = this, { me } = h; this.sleds = []; if (!up(me.x)) { if (!this.box.hidden) this.box.hidden = true; this.drew = ''; this.stop(); return; }
    const sled = this.sled; if (sled !== 2) { this.slide = null; if (sled !== 4) this.run = null; } if (sled !== 3) this.lifted = null; const byId = new Map(actors.map((a) => [a.id, a]));
    for (const a of actors) {
      const p = h.others.get(a.id), k = p?.sled; if (!k || k === 4 || !up(a.x)) { if (!k) this.trails.delete(a.id); continue; } const mine = a.id === h.id();
      if (k === 2) {
        const angle = mine && this.slide ? this.slide.a : a.angle ?? Math.PI, v = a.speed ?? 0; let high = mine ? this.slide?.h ?? 0 : 0;
        if (!mine && v > 5) for (const j of JUMPS) { const vh = Math.min(4.6, 1 + v * 0.2) * (j.high / 0.6), t = (j.y + PY - a.y) / v; if (Math.abs(a.x - PX - j.x) < j.half + 1 && t > 0 && t < vh / 4.9) high = vh * t - 4.9 * t * t; }
        this.sleds.push({ id: a.id, x: a.x, y: a.y, a: angle, h: high, rides: true }); this.trails.set(a.id, { x: a.x - Math.sin(angle), y: a.y - Math.cos(angle) }); const two = [...h.others.values()].find((q) => q.sled === 4 && q.on === a.id);
        const lean = mine && this.slide ? Math.max(-1, Math.min(1, turned(angle - (this.leanWas ?? angle)) / Math.max(0.001, dt) / 1.2)) : 0; if (mine) { this.leanWas = angle; this.lean += (lean - this.lean) * (1 - Math.exp(-dt * 6)); }
        this.seat(a, angle, high, 0, two ? 0.16 : -0.12, mine ? this.lean : 0, now, flat); const b = two && byId.get(two.id); if (b) { b.x = this.sleds.at(-1)!.x; b.y = this.sleds.at(-1)!.y; this.seat(b, angle, high, 1, -0.34, mine ? this.lean : 0, now, flat); }
        continue;
      }
      // Pulled along on its rope: it follows, but never faster than the rope lets it
      const t = this.trails.get(a.id) ?? { x: a.x - Math.sin(a.angle ?? 0) * 1.3, y: a.y - Math.cos(a.angle ?? 0) * 1.3 }, dx = a.x - t.x, dy = a.y - t.y, d = Math.hypot(dx, dy) || 1; if (d > 1.3) { const q = d > 5 ? 1 : (d - 1.3) / d; t.x += dx * q; t.y += dy * q; if (d > 5) { t.x = a.x - (dx / d) * 1.3; t.y = a.y - (dy / d) * 1.3; } } this.trails.set(a.id, t);
      this.sleds.push({ id: a.id, x: t.x, y: t.y, a: Math.atan2(a.x - t.x, a.y - t.y), h: 0, rides: false });
      if (k === 3 && !flat) { const w = Math.atan2(LIFT[1][0] - LIFT[0][0], LIFT[1][1] - LIFT[0][1]); a.x -= Math.cos(w) * 0.85; a.y += Math.sin(w) * 0.85; this.sleds.at(-1)!.bar = [a.x, a.y]; a.anim = 'idle'; a.speed = 0; a.frame = 0; a.angle = Math.atan2(LIFT[1][0] - LIFT[0][0], LIFT[1][1] - LIFT[0][1]); a.act = { k: 'tow', t: now / 1000, side: 0 }; a.raise = a.act; }
    }
    this.write(now, sled);
  }
  private leanWas: number | undefined; private lean = 0;
  private seat(a: Actor, angle: number, high: number, side: 0 | 1, along: number, lean: number, now: number, flat: boolean) {
    a.x += Math.sin(angle) * along; a.y += Math.cos(angle) * along; a.angle = angle; a.heading = ((Math.round(angle / (Math.PI / 4)) + 16) % 8) as Actor['heading']; a.speed = 0; a.anim = flat ? 'sit' : 'idle'; a.frame = 0; a.leap = undefined; a.reaction = undefined; if (flat) { a.air = high + 0.05; return; }
    a.act = { k: 'sled', t: now / 1000, side, v: [lean, high] }; a.raise = a.act;
  }
  private write(now: number, sled: Player['sled']) {
    const { h } = this, { me } = h, r = this.result, say = (text: string, help: string) => { const key = text + help; if (this.drew === key) return; this.drew = key; this.box.hidden = !text; this.box.innerHTML = '<strong></strong><small></small>'; this.box.querySelector('strong')!.textContent = text; this.box.querySelector('small')!.textContent = help; };
    if (sled === 2 && this.run) return say(clock(Math.floor((now - this.run.at) / 100) * 100), `${Math.round((this.slide?.v ?? 0) * 3.6)} км/ч`);
    if (r && now < r.until) return say(r.text, r.help); this.result = null;
    if (sled === 2) { const v = Math.round((this.slide?.v ?? 0) * 3.6), wait = v < 3; return say(wait ? 'На санка' : `${v} км/ч`, wait ? (h.touch ? 'Нагоре: оттурни се. Лево и десно: врти.' : 'W: оттурни се · A и D: врти · S: кочи') : me.y - PY > START.y ? 'Времето тече од стартот' : ''); }
    if (sled === 3) return say('На лифт', `Уште ${Math.max(0, Math.ceil(((LIFT[1][1] - (me.y - PY)) / Math.abs(LIFT[1][1] - LIFT[0][1])) * (LIFT_LONG / LIFT_SPEED)))} с до врвот`); if (sled === 4) return say('Седиш позади', 'Држи се цврсто!');
    if (sled === 1) return say('Влечеш санка', me.y - PY < 400 ? 'Лифтот кај куќарката те носи горе' : `Седни на неа и пушти се${this.best ? `. Твое најдобро: ${clock(this.best)}` : ''}`);
    say('', '');
  }
  reset() { this.stop(); this.trails.clear(); this.sleds = []; this.box.hidden = true; this.drew = ''; this.ride_.end(); }
}
