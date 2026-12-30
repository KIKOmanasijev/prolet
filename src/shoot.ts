/** The photographer on the screen: what to photograph, the ring in the camera that shows where and when, and the question before a portrait. */
import { sceneAt } from '../shared/calendar.js';
import { WAGE_MIN } from '../shared/careers.js';
import { onSquare } from '../shared/newyear.js';
import type { ServerMsg } from '../shared/protocol.js';
import { AIM, FACES, framed, FROM, MODELS, NEAR, offOf, ORDERS, PLACES, SECOND, SMILES, turnOf, WORTHS, type Kind, type Shot, type ShootTold } from '../shared/shoot.js';
import { OX, OY } from '../shared/world.js';
import type { Ask } from './ask.js';
import { stands, type Stage } from './events.js';
import type { Actor } from './render.js';
import type { Row } from './todo.js';

export interface Studio extends Stage {
  ask: Ask; /** the rank of the photographer, 0 without one */ rank(): number; press(): boolean; grows(): boolean; clock(): number; /** open the camera */ camera(): void; open(): boolean; ignores(id: string): boolean; people(): { id: string; name: string; x: number; y: number }[]; /** where a spot is on the page, in CSS pixels */ spot(x: number, h: number, y: number): [number, number] | null;
}
const FOUNTAIN = { name: PLACES[0].name, x: PLACES[0].at[0] + OX, y: PLACES[0].at[1] + OY }, SMILE = 'Насмевка!', den = (k: Kind) => `${Math.round(WORTHS[k] * WAGE_MIN[0])} ден`;

export class Shoot {
  private shot: Shot | null = null; private smileAt?: number; private taken = 0; private told = false; private box = document.createElement('div'); private ring = document.createElement('i'); private word = document.createElement('b'); private shown = '';
  constructor(private f: Studio) { this.box.id = 'aim'; this.box.hidden = true; this.box.append(this.ring, this.word); document.querySelector('#finder .frame')!.append(this.box); }
  reset() { this.shot = null; this.smileAt = undefined; this.box.hidden = true; }
  private get scene() { const { me } = this.f, s = sceneAt(this.f.clock()); return s && s.key !== this.taken && onSquare(me.x, me.y, 45) ? s : null; }
  /** Who has a camera at the eye: photographers always, everybody while there is something on the square. */
  get lens() { return !!this.shot || this.f.rank() > 0 || !!sceneAt(this.f.clock()) && onSquare(this.f.me.x, this.f.me.y, 45); }

  /** True when it was for this. */
  take(m: ServerMsg): boolean {
    if (m.t !== 'shoot') return false; const { f } = this, s = m as ShootTold;
    if ('ask' in s) {
      const { id, name } = s.ask; if (f.ignores(id)) { f.send({ t: 'shoot', do: 'no' }); return true; } const no = () => f.send({ t: 'shoot', do: 'no' });
      f.still(); f.ask.show('Портрет', `${name} сака да направи портрет од тебе. Сликата останува само кај фотографот.`, null, [{ text: 'Да, може', note: 'Застани и насмевни се', run: () => f.send({ t: 'shoot', do: 'yes' }) }, { text: 'Не, фала', note: 'Друг пат', run: no }], f.me); return true;
    }
    const was = this.shot; this.shot = s.shot; this.smileAt = s.shot?.smile === undefined ? undefined : performance.now() + s.shot.smile; if (s.shot && !was) this.told = false; return true;
  }
  row(): Row { const { f } = this; return { icon: 'camera', name: 'Фотограф', about: 'Места, насмевки и портрети', tag: `од ${den('smile')}`, from: f.press() ? undefined : FROM, mine: f.grows(), run: () => this.menu() }; }
  private menu() {
    const { f } = this, r = f.press() ? Math.max(2, f.rank()) : f.rank(), l = f.level(), go = (k: Kind) => () => { f.here(); f.send({ t: 'shoot', do: 'start', k }); }, shut = (text: string) => () => f.toast(text);
    f.still(); f.ask.show('Фотограф', 'Што ќе сликаш? Сликите остануваат само кај тебе.', null, [
      { text: 'Убави места', note: `Фати го местото во средина · ${den('place')}`, run: go('place') },
      r >= SMILES ? { text: 'Насмевки', note: `Сликај кога ќе се насмеат · ${den('smile')}`, run: go('smile') } : { text: 'Насмевки', note: r ? 'Со второто звање или на испит' : 'Со второто звање', run: r ? go('smile') : shut('Насмевките доаѓаат со второто звање') },
      { text: 'Портрет на некого', note: r >= FACES ? `Прво прашај · ${den('face')}` : 'Со третото звање', run: r >= FACES ? () => this.whom() : shut('Портретите доаѓаат со третото звање') },
      { text: 'Портрет по нарачка', note: l >= ORDERS ? `Со желба што да има позади · ${den('order')}` : `Од ниво ${ORDERS}`, run: l >= ORDERS ? go('order') : shut(`Нарачките се отвораат на ниво ${ORDERS}`) },
    ], f.me);
  }
  private whom() {
    const { f } = this, l = f.people().map((p) => ({ ...p, d: Math.hypot(p.x - f.me.x, p.y - f.me.y) })).filter((p) => p.d < NEAR - 1).sort((a, b) => a.d - b.d).slice(0, 6); if (!l.length) return f.toast('Нема никој блиску. Приближи се до некого.');
    f.ask.show('Портрет', 'Кого ќе прашаш?', null, l.map((p) => ({ text: p.name, note: `${Math.round(p.d)} m`, run: () => { f.here(); f.send({ t: 'shoot', do: 'ask', id: p.id }); } })), f.me);
  }
  /** What E does close to it. */
  use() { const { shot, f } = this; if (!shot || f.open() || f.me.table !== null || f.me.car !== null || Math.hypot(shot.x - f.me.x, shot.y - f.me.y) > shot.far) return null; return { label: 'Отвори го фотоапаратот', tap: 'Сликај', x: f.me.x, y: f.me.y - 1.4, hint: true, run: () => f.camera() }; }

  /** Pressed. Which way on the flat map nobody can choose finely, so there it points at what one wants. */
  press(dx: number, dy: number, flat: boolean) {
    const { f } = this, q = this.shot ?? (this.scene ? FOUNTAIN : null); if (!q) return; if (flat) { dx = q.x - f.me.x; dy = q.y - f.me.y; } if (!this.shot && this.scene && (framed(offOf(f.me, dx, dy, FOUNTAIN)) ?? 3) < 2) this.taken = this.scene.key;
    f.here(); f.send({ t: 'shoot', do: 'take', dx, dy, ...(this.smileAt !== undefined && { s: Math.round(performance.now() - this.smileAt) }) });
  }
  /** Every picture while the camera is open: the ring lies on what I want, and closes until they smile. */
  aim(dx: number, dy: number, flat: boolean) {
    const { f, shot } = this, q = shot ?? (this.scene ? FOUNTAIN : null); if (!f.open() || !q) { if (!this.box.hidden) this.box.hidden = true; return; } this.box.hidden = false;
    if (flat) { dx = q.x - f.me.x; dy = q.y - f.me.y; } const off = offOf(f.me, dx, dy, q), turn = turnOf(f.me, dx, dy, q), at = f.spot(q.x, shot?.kind === 'place' || !shot ? 1.8 : 1.5, q.y), d = Math.hypot(q.x - f.me.x, q.y - f.me.y), left = this.smileAt === undefined ? undefined : this.smileAt - performance.now(), in_ = at && off < AIM.wide && at[0] > 0 && at[0] < innerWidth;
    this.ring.hidden = !in_; if (in_) { this.ring.style.left = `${at[0]}px`; this.ring.style.top = `${Math.max(40, Math.min(innerHeight - 90, at[1]))}px`; this.ring.style.setProperty('--ring', String(left === undefined ? 1 : 1 + Math.max(0, Math.min(3, left / 900)))); }
    const far = shot && d > shot.far, near = shot && d < shot.near, wide = shot?.behind && offOf(f.me, dx, dy, shot.behind) > AIM.wide, ready = !far && !near && !wide && off <= AIM.great, now = left !== undefined && Math.abs(left) <= SECOND[0];
    this.box.className = now && ready ? 'now' : ready ? 'ready' : off <= AIM.good && !far && !near ? 'good' : '';
    const text = far ? 'Приближи се' : near ? 'Тргни се назад' : off > AIM.good ? (turn > 0 ? 'Сврти десно →' : '← Сврти лево') : wide ? `Позади треба: ${shot!.behind!.name}` : off > AIM.great ? 'Уште малку до средина' : shot && shot.kind !== 'place' && shot.kind !== 'face' ? (left === undefined || left < -SECOND[1] ? 'Чекај…' : now ? 'Сега!' : 'Чекај ја насмевката…') : shot?.kind === 'face' ? `${shot.name}: сега!` : 'Убаво! Сликај';
    if (text !== this.shown) this.word.textContent = this.shown = text;
  }
  /** Once, when one gets there: what to do now. */
  update() { const { shot, f } = this; if (!shot || this.told || f.open() || Math.hypot(shot.x - f.me.x, shot.y - f.me.y) > shot.far || shot.kind === 'place' && Math.hypot(shot.x - f.me.x, shot.y - f.me.y) > shot.far * 0.7) return; this.told = true; f.toast(f.touch ? 'Тука е убаво. Допри „Сликај“ и фати го кругот во средина.' : 'Тука е убаво. Притисни E и фати го кругот во средина.'); }

  /** What those say who are about to smile. */
  private get mouth() { if (this.smileAt === undefined) return undefined; const left = this.smileAt - performance.now(); return left > 1200 ? 'Само малку…' : left > SECOND[0] ? 'Еве, сега…' : left > -SECOND[1] ? SMILE : undefined; }
  get row_() { return this.shot?.kind === 'group' ? this.mouth ?? '' : ''; }
  dress(actors: Actor[], now: number) { const { me } = this.f; for (const m of MODELS) if (Math.hypot(m.x - me.x, m.y - me.y) < 60) actors.push(stands(m, now, this.shot?.name === m.name && this.shot.kind !== 'place' && Math.hypot(this.shot.x - m.x, this.shot.y - m.y) < 1 ? this.mouth : undefined)); }
}
