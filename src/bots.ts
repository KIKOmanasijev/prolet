/**
 * Regulars who are always around: they stroll through Prolet and sit down at tables. Like the
 * waiter and Serdzho they are played by every browser on its own, from the clock, so everybody
 * sees Tomica at the same table at about the same time. A real guest always gets the chair first.
 */
import { BAR, T, idx, type Table, type World } from '../shared/world.js';
import type { Look } from '../shared/look.js';
import { hash, Motion } from './motion.js';

type P = { x: number; y: number };
const SLOT = 55_000; // how long one plan lasts
const STROLL = 11_000; // a new spot this often while walking around
const LINES = ['Добро утро!', 'Уште едно кафе?', 'Што има ново?', 'Ајде бе!', 'Стварно?', 'Убаво е денеска.', 'Кој плаќа?', 'Ха-ха!'];

export interface Regular { id: string; name: string; look: Look; body: Motion; table: number | null; seat: number | null; drink: number; bubble?: string; bubbleUntil: number }

/** The first few are at home in Prolet; those after them sit on the terraces in the centre. */
const PEOPLE: [string, Look, string][] = [
  ['Tomica', [1, 0, 0, 1, 0, 1, 0, 0], 'Јас сум Томица, мене сите ме знаат!'],
  ['Весна', [0, 5, 3, 8, 1, 0, 1, 1], 'Ми требаат уште две кафиња за да се разбудам.'],
  ['Goce', [2, 4, 1, 5, 3, 0, 0, 0], 'Вардар вчера одигра одлично.'],
  ['Билјана', [1, 1, 1, 2, 5, 0, 0, 2], 'Кој е за прошетка во паркот?'],
];
const CENTRE: typeof PEOPLE = [
  ['Зоран', [2, 1, 2, 4, 1, 0, 0, 0], 'Најдобро кафе е во центар.'], ['Елена', [0, 5, 1, 7, 2, 0, 1, 1], 'Чекам другарка, пак доцни.'],
  ['Mitko', [1, 0, 4, 2, 0, 1, 0, 0], 'Денес имаше гужва на пазар.'], ['Сања', [1, 6, 2, 5, 4, 0, 0, 2], 'По кафето, на прошетка по кеј!'],
  ['Борче', [3, 2, 0, 1, 3, 1, 0, 0], 'Оризот годинава е одличен.'], ['Ана-Марија', [0, 5, 5, 3, 1, 0, 1, 1], 'Уште пет минути па одам.'],
  ['Дејан', [2, 4, 3, 6, 2, 0, 0, 0], 'Кој игра вечер?'], ['Kristina', [0, 6, 0, 8, 5, 0, 0, 2], 'Убаво сонце, а?'],
];

function dice(n: number, salt: number) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}

export class Regulars {
  readonly list: Regular[];
  private plans = new Map<string, string>();
  private floor: P[] = [];
  private home: Table[]; private out: Table[];
  private said = new Map<string, number>();

  constructor(private world: World, clock = Date.now()) {
    // Free floor inside Prolet, away from walls and furniture
    for (let y = BAR.y0; y <= BAR.y1; y++) for (let x = BAR.x0; x <= BAR.x1; x++) {
      if (world.tiles[idx(x, y)] !== T.Floor) continue;
      if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => world.tiles[idx(x + i, y + j)] === T.Floor && !world.solid[idx(x + i, y + j)])) this.floor.push({ x: x + 0.5, y: y + 0.6 });
    }
    this.home = world.tables.filter((t) => !t.cafe); this.out = world.tables.filter((t) => t.cafe);
    this.list = [...PEOPLE, ...(this.out.length ? CENTRE : [])].map(([name, look], i) => {
      const spot = this.floor[Math.floor(dice(Math.floor(clock / SLOT), i * 7 + 3) * this.floor.length)];
      return { id: `regular-${i}`, name, look, body: new Motion(world, spot.x, spot.y, 0), table: null, seat: null, drink: Math.floor(dice(i, 5) * 5), bubbleUntil: 0 };
    });
  }

  /** taken: chairs real guests sit on, as "table:seat". */
  update(dt: number, now: number, clock: number, taken: Set<string>) {
    const mine = new Set<string>();
    this.list.forEach((r, i) => {
      const off = hash(r.name) % SLOT, slot = Math.floor((clock + off) / SLOT), out = i >= PEOPLE.length, sits = out || dice(slot, i * 13 + 1) < 0.62;
      let plan = '', seat: { table: number; seat: number } | null = null;
      if (sits) {
        const tables = out ? this.out : this.home, start = Math.floor(dice(out ? 0 : slot, i * 13 + 2) * tables.length); // on a terrace one stays
        for (let k = 0; k < tables.length && !seat; k++) {
          const t = tables[(start + k) % tables.length], first = Math.floor(dice(out ? 0 : slot, i * 13 + 3) * t.seats.length);
          for (let j = 0; j < t.seats.length; j++) {
            const s = (first + j) % t.seats.length, key = `${t.id}:${s}`;
            if (!taken.has(key) && !mine.has(key)) { seat = { table: t.id, seat: s }; break; }
          }
        }
      }
      if (seat) { plan = `sit ${seat.table}:${seat.seat}`; mine.add(`${seat.table}:${seat.seat}`); }
      else plan = `walk ${Math.floor((clock + off) / STROLL)}`;
      if (plan !== this.plans.get(r.id)) {
        const first = !this.plans.has(r.id);
        this.plans.set(r.id, plan);
        if (seat) {
          r.table = seat.table; r.seat = seat.seat;
          r.body.sit(this.world.tables[seat.table].seats[seat.seat], first);
        } else {
          r.table = r.seat = null;
          const n = Math.floor((clock + off) / STROLL);
          r.body.walkTo(this.floor[Math.floor(dice(n, i * 13 + 4) * this.floor.length)]);
        }
      }
      r.body.update(dt, r.body);
      // Now and then a word to the table
      if (r.body.down >= 1) {
        const beat = Math.floor((clock + off) / 17_000);
        if (this.said.get(r.id) !== beat && dice(beat, i * 13 + 5) < 0.45) {
          this.said.set(r.id, beat);
          r.bubble = dice(beat, i * 13 + 6) < 0.25 ? [...PEOPLE, ...CENTRE][i][2] : LINES[Math.floor(dice(beat, i * 13 + 7) * LINES.length)];
          r.bubbleUntil = now + 4200;
        }
      }
      if (r.bubble && now > r.bubbleUntil) r.bubble = undefined;
    });
  }
}
