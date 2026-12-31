/** The big map: the whole town from above, with the names of places and of everybody in it. Drag, zoom, M opens and closes it. */
import type { Ctx } from './canvas.js';
import { FONT, label } from './labels.js';
import { H, OX, OY, ROOF, W } from '../shared/world.js';
import { pic, type Pic } from './art.js';
import { FIRES, season } from '../shared/koleda.js';
import { SOUTH_PINS } from '../shared/south.js';
import { TOWN } from '../shared/world.js';
import { PX, PY, up } from '../shared/ponikva.js';
import { AREA, map2d, PINS } from './ponikva2d.js';
import { NORTH_PIC as N, SOUTH_PIC as S } from './south2d.js';

export interface Pin { name: string; x: number; y: number; kind: 'me' | 'player' | 'regular' | 'staff' | 'dog'; talking?: boolean }
/** What stands where, from Prolet's corner. The first ones show from far away, the rest when there is room. */
const PLACES: [string, string, number, number][] = [
  ['Пролет', 'Кафе, муабет и Серџо', 9, 5], ['Парк на Револуцијата', 'Парк на Револуцијата', 24, -52], ['Плоштад', 'Фонтана и новогодишен пазар', 1.5, -78], ['Кочанска Река', 'Реката', -31, 12],
  ['Ла Кучина', 'Пицерија', 28, 0], ['Паркинг', 'Коли што можеш да ги возиш', -10, 30], ['Никола Карев', 'Споменик', 17, -33], ['Ривер', 'Кафе за носење', -16, -45], ['Детско игралиште', 'Детско игралиште', -8, -26],
  ['Парк на кејот', 'Игралиште и сенка', -30, -186], ['Бели мугри', 'Дом на култура', -10, -125], ['Македонска Пошта', 'Пошта', -70, -28], ['Аптека Зегин', 'Аптека', 109, 80], ['GSP Pro Audio', 'Звук и светло', 61, -11], ['Аптека Галениум', 'Аптека', 56, -45], ['NLB Банка', 'Банка', -57, 5],
  ['Мистер Блек', 'Кафе-бар', 3, 113], ['Два Другара', 'Ресторан', 61, 51], ['Буре', 'Кафе-бар', -131, -145], ['Сетек', 'Бела техника', -60, 37], ['Уни Конзум', 'Книжарница', 64, 109], ['Др Ленче', 'Доктор', 81, 57], ['Бутик Аура', 'Облека', 46, -91], ['Лолипоп', 'Детска облека', 62, -19], ['Џинџер', 'Бар', -71, -96], ['Мегаспорт', 'Спортска опрема', -58, 20], ['Паце Гарден', 'Ресторан', -75, -125],
  ['Ловен Дом', 'Музеј', 100, 25], ['Фрмата Базата', 'Музеј', 93, -80], ['Полициска станица', 'Полиција', 102, 126], ['Спортски терени', 'Спортски терени', -120, 110], ['Крушарско Маало', 'Маало', -105, -60],
  ['ул. Маршал Тито', 'Улица', -47, -40], ['ул. Тодосија Паунов', 'Улица', 58, 12], ['бул. Стево Теодосиевски', 'Булевар', 10, 74], ...SOUTH_PINS,
  ...(season(Date.now()) ? FIRES.map((f): [string, string, number, number] => [f.name, 'Дрва за Коледе', ...f.at]) : []),
];
const COLORS = { me: '#ffe57a', player: '#ffffff', regular: '#9fe3ff', staff: '#ffb3d1', dog: '#e8b98a' };

export class Atlas {
  /** the metre in the middle, and pixels per metre */
  private x = 0; private y = 0; private k = 0; /** what the map shows: the town, or Пониква */ private high = false;
  private get box() { return this.high ? AREA : { x: 0, y: 0, w: W, h: H }; } private get names() { return this.high ? PINS.map(([n, s, x, y]): [string, string, number, number] => [n, s, x + PX - OX, y + PY - OY]) : [...PLACES, ...(this.town?.places ?? [])]; }
  /** what people built, see council.ts */ town?: { places: [string, string, number, number][]; paint(c: Ctx, spot: (x: number, y: number) => [number, number], k: number, q: number): void };
  private fingers = new Map<number, [number, number]>();
  private pic: Pic | null = null;
  private asked = false;
  /** a finger or the mouse held still on one spot */
  private hold: { id: number; x: number; y: number; timer: number } | null = null;
  /** the spot that was chosen, shown with a flag */ flag: { x: number; y: number } | null = null;
  constructor(private canvas: HTMLCanvasElement, private load: () => Promise<Pic>, private onHold: (x: number, y: number, name: string) => void = () => {}) {
    const c = canvas, at = (e: PointerEvent): [number, number] => { const r = c.getBoundingClientRect(), q = c.width / r.width; return [(e.clientX - r.left) * q, (e.clientY - r.top) * q]; };
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); this.fingers.set(e.pointerId, at(e));
      this.letGo(); if (this.fingers.size > 1 || e.button > 0) return;
      const [x, y] = at(e); this.hold = { id: e.pointerId, x, y, timer: window.setTimeout(() => { if (!this.hold) return; this.hold = null; const mx = (x - c.width / 2) / this.k + this.x, my = (y - c.height / 2) / this.k + this.y; this.onHold(mx, my, this.nameAt(mx, my)); }, 550) }; });
    c.addEventListener('pointermove', (e) => {
      const old = this.fingers.get(e.pointerId), now = at(e); if (!old) return;
      if (this.hold && Math.hypot(now[0] - this.hold.x, now[1] - this.hold.y) > 9 * Math.min(2, devicePixelRatio || 1)) this.letGo();
      if (this.hold) return;
      const other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1];
      if (other) this.zoom(Math.hypot(now[0] - other[0], now[1] - other[1]) / Math.max(20, Math.hypot(old[0] - other[0], old[1] - other[1])), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
      const n = this.fingers.size; this.x -= (now[0] - old[0]) / this.k / n; this.y -= (now[1] - old[1]) / this.k / n;
      this.fingers.set(e.pointerId, now); this.keep();
    });
    for (const ev of ['pointerup', 'pointercancel'] as const) c.addEventListener(ev, (e) => { this.fingers.delete(e.pointerId); this.letGo(); });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('wheel', (e) => { e.preventDefault(); const r = c.getBoundingClientRect(), q = c.width / r.width; this.zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006), (e.clientX - r.left) * q, (e.clientY - r.top) * q); }, { passive: false });
  }
  private letGo() { if (this.hold) clearTimeout(this.hold.timer); this.hold = null; }
  /** The closest place with a name, if one is near. */
  private nameAt(x: number, y: number) { let best = '', near = 12; for (const [name, , a, b] of this.names) { const d = Math.hypot(a + OX - x, b + OY - y); if (d < near) { near = d; best = name; } } return best; }
  /** Around this spot, with Prolet and the park in the picture. */
  show(x: number, y: number) {
    this.high = up(x); this.fingers.clear(); this.letGo(); this.flag = null; this.fit(); this.x = x; this.y = y; this.k = Math.min(this.canvas.width / 95, this.canvas.height / 95); this.keep();
    if (!this.asked) { this.asked = true; this.load().then((p) => { this.pic = p; }, () => { this.asked = false; }); }
  }
  /** Where a spot of the town is on the screen, in canvas pixels. */
  spot(x: number, y: number): [number, number] { return [(x - this.x) * this.k + this.canvas.width / 2, (y - this.y) * this.k + this.canvas.height / 2]; }
  zoom(by: number, px = this.canvas.width / 2, py = this.canvas.height / 2) {
    const ox = (px - this.canvas.width / 2) / this.k, oy = (py - this.canvas.height / 2) / this.k, was = this.k;
    this.k *= by; this.keep(); this.x += ox - (ox * was) / this.k; this.y += oy - (oy * was) / this.k; this.keep();
  }
  private keep() {
    const { width: w, height: h } = this.canvas, b = this.box, least = Math.max(w / b.w, h / b.h);
    this.k = Math.max(least, Math.min(Math.max(w, h) / 24, this.k));
    const mx = w / 2 / this.k, my = h / 2 / this.k; this.x = Math.max(b.x + mx, Math.min(b.x + b.w - mx, this.x)); this.y = Math.max(b.y + my, Math.min(b.y + b.h - my, this.y));
  }
  private fit() { const r = this.canvas.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * q), h = Math.round(r.height * q); if (w && (this.canvas.width !== w || this.canvas.height !== h)) { this.canvas.width = w; this.canvas.height = h; if (this.k) this.keep(); } }

  draw(rough: CanvasImageSource, roof: CanvasImageSource | null, pins: Pin[], time: number) {
    this.fit();
    const c = this.canvas.getContext('2d') as Ctx, { width: w, height: h } = this.canvas, q = Math.min(2, devicePixelRatio || 1), k = this.k, [x0, y0] = this.spot(0, 0);
    c.imageSmoothingEnabled = true; c.fillStyle = '#12101f'; c.fillRect(0, 0, w, h);
    if (this.high) { const [a, b] = this.spot(AREA.x, AREA.y); c.drawImage(map2d(), a, b, AREA.w * k, AREA.h * k); } else {
    c.fillStyle = '#619244'; c.fillRect(x0, y0, W * k, H * k); const south = pic('south'); if (south) c.drawImage(south, x0 + S.x * k, y0 + S.y * k, south.width / S.k * k, S.h * k); const north = pic('north'); if (north) c.drawImage(north, x0 + N.x * k, y0 + N.y * k, N.w * k, N.h * k);
    c.drawImage(this.pic ?? rough, x0, y0 + TOWN.y * k, TOWN.w * k, TOWN.h * k);
    if (this.pic && roof) c.drawImage(roof, x0 + ROOF.x * k, y0 + ROOF.y * k, ROOF.w * k, ROOF.h * k); }
    c.fillStyle = 'rgba(18,16,31,.18)'; c.fillRect(0, 0, w, h); // so that names stand out
    if (!this.high) this.town?.paint(c, (x, y) => this.spot(x, y), k, q);
    const taken: [number, number, number, number][] = [], hits = (r: [number, number, number, number]) => taken.some((t) => r[0] < t[2] && t[0] < r[2] && r[1] < t[3] && t[1] < r[3]);
    const wide = (s: string, size: number) => { c.font = `600 ${size}px ${FONT}`; return c.measureText(s).width; };
    // People first: their names are never left out, only moved a little
    const size = 15 * q, people = pins.map((p) => ({ p, at: this.spot(p.x, p.y) })).filter(({ at }) => at[0] > -40 && at[1] > -20 && at[0] < w + 40 && at[1] < h + 40);
    for (const { at } of people) taken.push([at[0] - 5 * q, at[1] - 5 * q, at[0] + 5 * q, at[1] + 5 * q]);
    const names = people.map(({ p, at }) => {
      const half = wide(p.name, size) / 2 + 3 * q; let spot: [number, number] = [at[0], at[1] - 9 * q];
      for (const [dx, dy] of [[0, -9], [0, 21], [half / q + 8, 5], [-half / q - 8, 5], [0, -26], [0, 38], [half / q + 8, -12], [-half / q - 8, 22], [half / q + 14, 24], [-half / q - 14, -14], [0, -43], [0, 55], [half / q + 20, 42], [-half / q - 20, 42], [half / q + 20, -32], [-half / q - 20, -32], [0, -60], [0, 72], [half / q + 30, 60], [-half / q - 30, 60]]) { spot = [at[0] + dx * q, at[1] + dy * q]; if (!hits([spot[0] - half, spot[1] - size, spot[0] + half, spot[1] + 3 * q])) break; }
      taken.push([spot[0] - half, spot[1] - size, spot[0] + half, spot[1] + 3 * q]);
      return { p, at, spot };
    });
    this.names.forEach(([name, sub, px, py], i) => {
      const [x, middle] = this.spot(px + OX, py + OY), big = (i < 4 ? 20 : 16) * q, small = 13 * q, more = k > 5.5 * q, half = Math.max(wide(name, big), more ? wide(sub, small) : 0) / 2 + 4 * q, room = (y: number): [number, number, number, number] => [x - half, y - big, x + half, y + (more ? small + 4 * q : 3 * q)];
      // The big names look for a free line above or below
      const y = (i < 4 ? [0, -8, 9, 14, -15] : [0]).map((d) => middle + d * k).find((v) => !hits(room(v)));
      if (y === undefined) return;
      const box = room(y);
      if (box[2] < 0 || box[3] < 0 || box[0] > w || box[1] > h) return;
      taken.push(box); label(c, name, x, y, big, i < 4 ? '#ffd98a' : '#fff3d6'); if (more) label(c, sub, x, y + small + 1 * q, small, '#c9d2ff');
    });
    for (const { p, at, spot } of names) {
      if (Math.abs(spot[1] - at[1]) > 24 * q) { c.strokeStyle = COLORS[p.kind]; c.lineWidth = q; c.beginPath(); c.moveTo(at[0], at[1]); c.lineTo(spot[0], spot[1] - size / 3); c.stroke(); }
      const r = (p.kind === 'me' ? 6 + Math.sin(time / 220) : 4.5) * q; c.beginPath(); c.arc(at[0], at[1], r + 2 * q, 0, 7); c.fillStyle = '#12101f'; c.fill(); c.beginPath(); c.arc(at[0], at[1], r, 0, 7); c.fillStyle = p.talking ? '#6ff08a' : COLORS[p.kind]; c.fill();
      label(c, p.name, spot[0], spot[1], size, p.talking ? '#8ff5a4' : COLORS[p.kind]);
    }
    if (this.flag) { const [x, y] = this.spot(this.flag.x, this.flag.y), up = Math.abs(Math.sin(time / 260)) * 4 * q; c.lineWidth = 3 * q; c.strokeStyle = '#12101f'; c.fillStyle = '#ffe57a'; c.beginPath(); c.moveTo(x, y - up); c.lineTo(x - 9 * q, y - 20 * q - up); c.lineTo(x + 9 * q, y - 20 * q - up); c.closePath(); c.stroke(); c.fill(); }
  }
}
