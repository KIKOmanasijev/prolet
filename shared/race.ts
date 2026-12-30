/** Races against the clock on the streets of the town: through every gate, in order. The server keeps the time. */
import { B, C, D, E1, E2, part } from './south.js';
import { ways } from './traffic.js';
import { OX, OY } from './size.js';
import type { Pt } from './world.js';

/** How close to a gate counts, how far apart they are, and by how many metres per second on average gold, silver and bronze are won. */
export const GATE = 13, APART = 75, PACE = [17, 13.5, 10];
export const MEDALS = [{ name: 'злато', den: 150, xp: 40 }, { name: 'сребро', den: 100, xp: 25 }, { name: 'бронза', den: 60, xp: 15 }], NO_MEDAL = { den: 10, xp: 5 };
export interface Race { name: string; about: string; /** map tiles; the first is the start, the last the finish */ gates: Pt[]; metres: number; /** ms for gold, silver, bronze */ limits: number[] }

const long = (p: Pt[]) => p.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - p[i][0], b[1] - p[i][1]), 0);
function race(name: string, about: string, line: Pt[]): Race {
  const metres = Math.round(long(line)), n = Math.round(metres / APART), gates = Array.from({ length: n + 1 }, (_, i): Pt => (i === 0 ? line[0] : i === n ? line[line.length - 1] : part(line, 0, (metres * i) / n).at(-1)!)).map(([x, y]): Pt => [Math.round((x + OX) * 10) / 10, Math.round((y + OY) * 10) / 10]);
  return { name, about, gates, metres, limits: PACE.map((v) => Math.round((metres / v) * 10) * 100) };
}
/** Once around a way of the town's own traffic, which is certainly a street, from this point on it. */
const round = (way: number, from: number): Pt[] => { const w = ways[way]; return Array.from({ length: Math.floor(w.n / 3) + 1 }, (_, i): Pt => { const k = (from + i * 3) % w.n; return [w.x[k] - OX, w.y[k] - OY]; }); };
export const RACES: Race[] = [
  race('Круг околу паркот', 'По кејот нагоре, па назад покрај реката', round(0, 460)),
  race('Западен круг', 'Кус круг со две кружни раскрсници', round(1, 60)),
  race('До Аутовелт', 'По големата улица, покрај Лукоил', [...B, ...C, ...D, ...E1, ...E2.slice(0, 1)]),
];
/** 0 gold, 1 silver, 2 bronze, or 3 for none. */
export const medalOf = (race: Race, ms: number) => { const i = race.limits.findIndex((l) => ms <= l); return i < 0 ? 3 : i; };
export const clockOf = (ms: number) => `${Math.floor(ms / 60_000)}:${((ms % 60_000) / 1000).toFixed(1).padStart(4, '0')}`;
