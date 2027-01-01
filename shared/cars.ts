/**
 * Cars anyone can drive. The driver's browser moves the car and the server passes it on;
 * the others ride along. Metres in map tiles, `a` is the heading: 0 north, π/2 east.
 */
import { BEND_CARS, SQUARE_CARS, VLAHOV_CARS } from './centre.js';
import { touching, up } from './ponikva.js';
import { KAREV_SOUTH_CARS } from './karev-south.js';
import { INNO_CARS } from './innoverse.js';
import { WEST_CARS } from './vlahov.js';
import { MAALO_CARS } from './maalo.js';
import { ROWS, spot } from './paunov.js';
import { BOOST, CLASSES, CRUISE, ENGINES, PATROL_ENGINE, type Engine } from './speeds.js';
import { flag, Sectors, spot as inSquare } from './grid.js';
import { isMoped, MOPED, MOPED_BACK, MOPED_BEND, MOPED_ENGINE, MOPED_HALF, MOPED_NAME, MOPED_PAINTS, mopedColor, mopedSeats } from './moped.js';
import { noCars } from './steps.js';
import { bay, SLANT, STILL } from './walk.js';
import { stationParking, peachCar, ADMIRAL_CARS, FOR_SALE, NORTH_CARS, SOUTH_CARS } from './south.js';
import { FORECOURT_CARS } from './town.js';
import { blocked, H, idx, inMap, OX, OY, T, W, type PropKind, type World } from './world.js';

/** Seat 0 is the driver's. */
export const SEATS = 5;
/** Half the length and half the width of a car. */
export const HALF = { l: 2.1, w: 0.95 };
/** The same for this one: a moped is much smaller. */
export const sizeOf = (color?: number) => (isMoped(color) ? MOPED_HALF : HALF);
export const seatsOf = (color: number) => (isMoped(color) ? mopedSeats(color) : SEATS);
export const TOP = ENGINES.medium.top; // metres per second forward; every car has its own, see engineOf
export const BACK = 4.5; // in reverse
/** How far from a car's middle somebody can still get in. */
export const REACH = 3.4;
/** A car's number, where it is, which way it points, how fast it goes, and when the server last heard of it. */
export type CarStep = [number, number, number, number, number, number];
export interface Car { id: number; x: number; y: number; a: number; v: number; color: number; at: number }

/** A taxi is a yellow Octavia with a sign on the roof, the police and the GT are Peugeots 408 with models of their own. All others: see colorOf. */
export const TAXI = 6, POLICE = 7, GT = 8;
/** A taxi that nobody drives: a blue Mercedes E-Class of 2006 covered in stickers, see busstop.ts. The only one of its kind. */
export const STICKERS = 9;
/** A white BMW E92 with a model of its own, see src/three/bmw.ts. */
export const COUPE = -1;
/** What drives around in Macedonia: shape and badges are in src/three/models.ts. New ones go to the end, then npx tsx art/peugeot.ts and npm run pack. */
export const MODELS = { golf: 'VW Golf', golf2: 'VW Golf II', passat: 'VW Passat', a4: 'Audi A4', bmw3: 'BMW 320d', cclass: 'Mercedes C 220', astra: 'Opel Astra', octavia: 'Škoda Octavia', p206: 'Peugeot 206', clio: 'Renault Clio', focus: 'Ford Focus', punto: 'Fiat Punto', yugo: 'Yugo 45', duster: 'Dacia Duster', yaris: 'Toyota Yaris', c3: 'Citroën C3', e92: 'BMW E92', p407: 'Peugeot 407', f11: 'BMW 520d', giulia: 'Alfa Romeo Giulia', eclass: 'Mercedes E 220' } as const;
export type ModelId = keyof typeof MODELS;
export const MODEL_IDS = Object.keys(MODELS) as ModelId[];
/** Those one meets anywhere: not the taxi with the stickers. */
export const EVERYDAY = MODEL_IDS.filter((m) => m !== 'eclass');
/** Silver, white, black, grey, dark blue, red, light blue, green, Monaco blue. */
export const PAINTS = ['#b4b9bd', '#eceeed', '#15171a', '#565c62', '#1f3358', '#96191c', '#5d86a8', '#2c4a3a', '#133068'];
const YELLOW = '#f2b10f', BLUE = '#1b4a96', FIRST = 10;
/** One number for a model in a paint. */
export const colorOf = (model: ModelId, paint: number) => FIRST + MODEL_IDS.indexOf(model) * PAINTS.length + paint;
/** Which model it is and its paint; null for the Peugeots 408 and the mopeds. */
export const lookOf = (color: number): { model: ModelId; paint: string } | null => (color === TAXI ? { model: 'octavia', paint: YELLOW } : color === STICKERS ? { model: 'eclass', paint: BLUE } : color === COUPE ? { model: 'e92', paint: PAINTS[1] } : color < FIRST || isMoped(color) ? null : { model: MODEL_IDS[Math.floor((color - FIRST) / PAINTS.length)] ?? 'golf', paint: PAINTS[(color - FIRST) % PAINTS.length] });
export const nameOf = (color: number) => { const l = lookOf(color); return isMoped(color) ? MOPED_NAME : color === TAXI ? 'taxi' : l ? MODELS[l.model] : color === POLICE ? 'полициска кола' : 'Peugeot 408 GT'; };
/** What a car can do: how fast it gets and how it pulls away. */
export const engineOf = (color: number): Engine => { const l = lookOf(color); return isMoped(color) ? MOPED_ENGINE : color === POLICE ? PATROL_ENGINE : ENGINES[l ? CLASSES[l.model] : 'medium']; };
/** The more often here, the more often in town. */
const MIX: ModelId[] = ['golf', 'astra', 'passat', 'p206', 'a4', 'golf2', 'octavia', 'clio', 'bmw3', 'punto', 'golf', 'cclass', 'focus', 'yugo', 'astra', 'c3', 'passat', 'yaris', 'a4', 'duster', 'golf', 'bmw3', 'octavia'], COATS = [0, 1, 2, 3, 0, 4, 5, 2, 1, 6, 3, 0, 4, 7];
/** x, y relative to Prolet, heading, colour. Along Никола Карев, then the cars that stood around town. */
const PARKED: [number, number, number, number][] = [
  ...[[7, 0], [13, 1], [19, 2], [25, 3], [33, 4], [39, 5], [46, 0], [52, 1]].map(([y, c]) => {
    // the strip leans west as it goes south
    const x = y < 13 ? -7.5 : y < 32 ? -7.5 - ((y - 13) / 19) * 2.5 : y < 51 ? -10 - ((y - 32) / 19) * 3 : -13 - ((y - 51) / 11) * 2;
    return [x - 2.2, y, y % 2 ? Math.PI : 0, c] as [number, number, number, number];
  }),
  ...[1, 3].map((i, c): [number, number, number, number] => [bay(i)[0] - 0.5, bay(i)[1] + 1, SLANT.a, c]), [-43, -30, 0, 2], [48.5, -44, 6.1, 3], [43.6, -66, 0, 4], [58.7, 0, 5.99, 5],
  [-22, 100, 3.4, 0], [-23.7, 106, 3.4, 1], [-25.5, 112, 3.4, 3], [-29.5, 124, 3.45, 2], [-31.6, 130, 3.45, 4], [-15.4, 122, 0.31, 5], [-13.2, 114.5, 0.31, 0], [-78, 96, 0, 1], [-86, 93.5, 0, 2], [-92, 93.2, 0, 3], [-104, 92.4, 0, 1],
  [-70, -132, 0, 5], [-62.5, -100, 0, 1], [98, -70, 0, 2], [95, -100, 0, 0],
];
const all = [
  ...PARKED.map(([x, y, a, color]) => ({ x: OX + x + 0.5, y: OY + y - 1, a, color })),
  // The ones in the bays and car parks around the park and the centre
  ...STILL.map(([x, y, a, color]) => ({ x: OX + x, y: OY + y, a: (a + 2 * Math.PI) % (2 * Math.PI), color })),
  // Along ул. Тодосија Паунов past the station; the first one there belongs to the police
  ...ROWS.slice(1).map(([s, o], i) => { const [x, y] = spot(s, o), north = 2 * Math.PI - Math.atan2(0.685, 0.7285); return { x: OX + x, y: OY + y, a: o > 0 ? north : north - Math.PI, color: (i * 5 + 1) % 6 }; }),
  // The Peugeots 408: the patrol car in front of the station, the GT in front of Ginger. New cars go to the end, so that the others keep their numbers
  (([x, y]) => ({ x: OX + x, y: OY + y, a: Math.PI - Math.atan2(0.685, 0.7285), color: POLICE }))(spot(...ROWS[0])),
  { x: OX - 61.4, y: OY - 95.4, a: 0, color: GT },
  // Behind the police station, as far as the school
  ...SOUTH_CARS.map(([x, y, a], i) => ({ x: OX + x, y: OY + y, a, color: i === 8 ? 1 : i % 6 })),
  // In front of the long block south of the roundabout
  ...FORECOURT_CARS.map(([x, y, a], i) => ({ x: OX + x, y: OY + y, a, color: i === 8 ? 1 : i % 6 })),
  // The detailed E92, first in the row in front of Prolet
  { x: OX - 9.2, y: OY, a: Math.PI, color: COUPE },
  // The way into Крушарско Маало, and two more in front of Admiral
  ...[...MAALO_CARS, ...ADMIRAL_CARS].map(([x, y, a], i) => ({ x: OX + x, y: OY + y, a, color: i === 8 ? 1 : i % 6 })),
  // In front of InnoVerse
  ...INNO_CARS.map(([x, y, a], i) => ({ x: OX + x, y: OY + y, a, color: i % 6 })),
  // The car parks along ул. Никола Карев
  ...KAREV_SOUTH_CARS.map(([x, y, a], i) => ({ x: OX + x, y: OY + y, a: (a + 2 * Math.PI) % (2 * Math.PI), color: (i * 5) % 6 })),
  // ул. Димитар Влахов on to its roundabout
  ...WEST_CARS.map(([x, y, a], i) => ({ x: OX + x, y: OY + y, a, color: (i * 5 + 1) % 6 })),
  // Маршал Тито, the quay and Градски плоштад
  ...NORTH_CARS.map(([x, y, a], i) => ({ x: OX + x, y: OY + y, a: (a + 2 * Math.PI) % (2 * Math.PI), color: (i * 5 + 2) % 6 })),
  // Append only: the old parked cars retain their persistent numbers.
  { x: OX+peachCar.x, y: OY+peachCar.y, a: Math.atan2(-peachCar.uy,-peachCar.ux), color: GT },
  ...stationParking.map(({x,y,a}) => ({x:OX+x, y:OY+y, a, color:0})),
  ...[...VLAHOV_CARS, ...SQUARE_CARS, ...BEND_CARS].map(([x, y, a], i) => ({ x: OX + x, y: OY + y, a, color: i % 6 })),
];
/** The three taxis: the cars that stand closest to Prolet, Стоковна and Lollipop. */
export const TAXIS = ([[-8, 12], [-107, -238], [54, -30]] as const).map(([x, y]) => all.reduce((best, c, i) => (Math.hypot(c.x - OX - x, c.y - OY - y) < Math.hypot(all[best].x - OX - x, all[best].y - OY - y) ? i : best), 0));
/** These stand in one paint only, the first of each in front of Prolet: silver 407, white E92, black 520d, blue Giulia. */
const PICKED: Record<number, number> = {}; for (const [m, paint, ids] of [['giulia', 8, [0, 113, 100]], ['e92', 1, [2, 115, 46]], ['p407', 0, [3, 117, 102]], ['f11', 2, [4, 116, 8]]] as const) for (const id of ids) PICKED[id] = colorOf(m, paint);
export const parkedCars = (): Car[] => all.map((c, id) => ({ id, v: 0, at: 0, ...c, color: TAXIS.includes(id) ? TAXI : c.color === POLICE || c.color === GT || c.color === COUPE ? c.color : PICKED[id] ?? colorOf(MIX[id % MIX.length], COATS[(id * 3 + Math.floor(id / MIX.length)) % COATS.length]) }));

/** The cars for sale at Autowelt. Nobody drives them: they are not in the room, only in the picture, and solid. */
export const SHOWN: Car[] = FOR_SALE.map(([x, y, deg], i) => ({ id: 100_000 + i, x: OX + x, y: OY + y, a: (deg * Math.PI) / 180, v: 0, at: 0, color: colorOf((['a4', 'golf', 'cclass', 'passat', 'bmw3', 'octavia', 'duster', 'f11', 'astra', 'giulia', 'focus', 'e92', 'golf', 'a4', 'p407'] as const)[(i * 7) % 15], [2, 0, 3, 1, 4, 2, 5, 3, 0, 1][(i * 3 + Math.floor(i / 10)) % 10]) }));

// The mopeds there, one in each paint, in the gaps between the cars of the first row
SHOWN.push(...MOPED_PAINTS.map((_, i): Car => { const a = SHOWN[i * 2], b = SHOWN[i * 2 + 1]; return { ...a, id: 100_000 + FOR_SALE.length + i, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, color: mopedColor(i) }; }));

/** The patrol car's number, and where it belongs. */
export const PATROL = parkedCars().find((c) => c.color === POLICE)!;
/** Which of the pictures of the map view a car has. */
export const autoOf = (color: number, a: number) => { const l = lookOf(color); return `auto${(l ? 8 + MODEL_IDS.indexOf(l.model) : color - 1) * 16 + facing(a)}`; };

/** Points along a car's edge, for bumping into walls. */
export function outline(x: number, y: number, a: number, grow = 0, half = HALF) {
  const fx = Math.sin(a), fy = -Math.cos(a), sx = Math.cos(a), sy = Math.sin(a), l = half.l + grow, w = half.w + grow, pts: [number, number][] = [];
  for (const i of [-1, -0.5, 0, 0.5, 1]) for (const j of [-1, 1]) pts.push([x + fx * l * i + sx * w * j, y + fy * l * i + sy * w * j]);
  pts.push([x + fx * l, y + fy * l], [x - fx * l, y - fy * l]);
  return pts;
}
/** Is a spot inside this car (with some room around it)? */
export function inCar(c: { x: number; y: number; a: number; color?: number }, x: number, y: number, grow = 0) {
  const half = sizeOf(c.color);
  const dx = x - c.x, dy = y - c.y, along = dx * Math.sin(c.a) - dy * Math.cos(c.a), side = dx * Math.cos(c.a) + dy * Math.sin(c.a);
  return Math.abs(along) <= half.l + grow && Math.abs(side) <= half.w + grow;
}
/** Thin things: only the post itself is in the way of a car, not the whole square metre. Radius in metres. */
const POSTS: Partial<Record<PropKind, number>> = { tree: 0.24, pine: 0.24, lamp: 0.12, bin: 0.25, sign: 0.15, postbox: 0.3, plant: 0.25, xmas: 0.5 };
interface Obstacles { solid: Sectors; posts: Map<number, [number, number, number][]> }
const known = new WeakMap<World, Obstacles>();
function obstacles(world: World): Obstacles {
  let o = known.get(world);
  if (o) return o;
  const posts: Obstacles['posts'] = new Map();
  o = { posts, solid: new Sectors((x0, y0, x1, y1, out) => {
    // Walls that stand at an angle are not in the grid; people climb the stairs, cars do not
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = idx(x, y); if (!posts.has(k) && (flag(world.solid, k) || world.tiles[k] === T.Floor || noCars(x + 0.5 - OX, y + 0.5 - OY))) out[inSquare(x, y)] = 1; }
  }) };
  for (const p of world.props) {
    const r = POSTS[p.kind], at = idx(Math.floor(p.x), Math.floor(p.y));
    if (!r || !flag(world.solid, at)) continue;
    o.posts.set(at, [...(o.posts.get(at) ?? []), [p.x, p.y - 0.3, r]]);
  }
  known.set(world, o);
  return o;
}
const colorIn = (cars: Iterable<Car>, id: number) => { for (const c of cars) if (c.id === id) return c.color; return undefined; };
/** Would a car standing here hit a wall, a tree, or another car? */
export function crashes(world: World, cars: Iterable<Car>, me: number, x: number, y: number, a: number, /** mine, when I am not among them */ color = colorIn(cars, me)) {
  const half = sizeOf(color);
  if (up(x)) { if (outline(x, y, a, -0.06, half).some(([px, py]) => touching(px, py, 0.05)) || touching(x, y, half.w - 0.15)) return true; } else {
  const o = obstacles(world);
  if (half !== HALF && blocked(world, x, y)) return true; // where a rider could not stand either
  for (const [px, py] of outline(x, y, a, -0.06, half)) {
    const tx = Math.floor(px), ty = Math.floor(py);
    if (!inMap(tx, ty) || o.solid.at(tx, ty)[inSquare(tx, ty)]) return true;
  }
  for (let ty = Math.max(0, Math.floor(y) - 3); ty <= Math.min(H - 1, Math.floor(y) + 3); ty++) for (let tx = Math.max(0, Math.floor(x) - 3); tx <= Math.min(W - 1, Math.floor(x) + 3); tx++) {
    for (const [px, py, r] of o.posts.get(idx(tx, ty)) ?? []) if (inCar({ x, y, a, color }, px, py, r - 0.06)) return true;
  } }
  for (const c of cars) {
    if (c.id === me || Math.hypot(c.x - x, c.y - y) > HALF.l * 2 + 0.5) continue;
    if (outline(x, y, a, 0, half).some(([px, py]) => inCar(c, px, py, -0.06)) || outline(c.x, c.y, c.a, 0, sizeOf(c.color)).some(([px, py]) => inCar({ x, y, a, color }, px, py, -0.06))) return true;
  }
  return false;
}
/** A free spot beside a car to get out at. */
export function door(world: World, c: Car, cars: Iterable<Car>, seat: number, free: (x: number, y: number) => boolean = () => true) {
  const fx = Math.sin(c.a), fy = -Math.cos(c.a), sx = Math.cos(c.a), sy = Math.sin(c.a), side = seat % 2 ? 1 : -1, list = [...cars];
  const tries: [number, number][] = [...(isMoped(c.color) ? [[side * 0.8, 0], [-side * 0.8, 0]] as [number, number][] : []), [side * 1.6, 0.4], [-side * 1.6, 0.4], [side * 1.6, -0.8], [-side * 1.6, -0.8], [0, -3], [0, 3], [side * 2.4, 0], [-side * 2.4, 0]];
  for (const [s, f] of tries) {
    const x = c.x + sx * s + fx * f, y = c.y + sy * s + fy * f;
    if (!blocked(world, x, y) && !list.some((o) => inCar(o, x, y, 0.2)) && free(x, y)) return { x, y };
  }
  return { x: c.x + sx * 2.4 * side, y: c.y + sy * 2.4 * side };
}
/** One step of driving. gas: -1 to 1, steer: -1 left to 1 right, grade: how steep it climbs ahead, see heights.ts; boost: past the speed limit, too. */
export function drive(c: Car, dt: number, gas: number, steer: number, brake: boolean, grade = 0, boost = true, fit: { pull: number; top: number; drift: number; /** better than usual, by this factor */ brake?: number; grip?: number } = { pull: 1, top: Infinity, drift: 0 }) {
  const small = isMoped(c.color), back = small ? MOPED_BACK : BACK, base = small ? MOPED.base : 2.6;
  const v = c.v, { top, pull: strong } = engineOf(c.color), pull = v > 5 ? strong * fit.pull : strong; // in first gear even a wreck climbs
  let acc = 0;
  if (brake) acc = -Math.sign(v) * Math.min(Math.abs(v) / dt, 16);
  else if (gas > 0) acc = v < -0.2 ? 12 : pull * (boost ? BOOST.more : 1) * gas * (1 - Math.max(0, v) / top);
  else if (gas < 0) acc = v > 0.2 ? -12 * (fit.brake ?? 1) : 4 * gas * (1 - Math.max(0, -v) / back);
  else acc = -Math.sign(v) * Math.min(Math.abs(v) / dt, 2.2); // rolling to a stop
  // Uphill it is slower and downhill faster; standing, the handbrake holds it
  if (grade && !brake && (gas || Math.abs(v) > 0.4)) acc -= 9.81 * grade * 1.4;
  c.v = Math.max(-back, Math.min(top, v + acc * dt));
  if (gas > 0 && !boost) c.v = Math.min(c.v, Math.max(CRUISE, v - BOOST.back * dt)); // after a boost it eases back to the limit
  if (c.v > fit.top) c.v = Math.min(c.v, Math.max(fit.top, v - 3 * dt)); // an empty tank or a broken engine: it gets slower and slower
  if (Math.abs(c.v) < 0.03 && !gas) c.v = 0;
  if (c.v > 1) steer += fit.drift;
  // Turning tighter when slow, like a real car with a wheelbase of 2.6 m
  const lock = Math.min(0.62, Math.atan((base * (small ? MOPED_BEND : 9)) / Math.max(1, c.v * c.v))); // and never so sharp that it would tip over
  c.a += (c.v / base) * Math.tan(steer * lock) * dt;
  c.a = ((c.a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
}
/** Helps the driver: a little steering around what is right ahead, and soft brakes when there is no way past, unless they keep their foot on the gas. Returns the wheel to use. */
export function assist(world: World, cars: Iterable<Car>, c: Car, dt: number, steer: number, brakes = true): number {
  if (c.v < 2) return steer; // slow, or in reverse: exactly as told
  const list = [...cars], far = 1 + c.v * 0.6 + Math.max(0, c.v - 10) ** 2 / 14;
  const room = (a: number) => { for (let d = Math.min(1, far); d <= far; d += 0.8) if (crashes(world, list, c.id, c.x + Math.sin(a) * d, c.y - Math.cos(a) * d, a, c.color)) return d - 0.8; return far; };
  const free = room(c.a + steer * 0.15);
  if (free >= far) return steer;
  // Something thin far ahead is missed on both sides by a wide turn: then a smaller one tells which side is closer
  let left = 0, right = 0, side = 0;
  for (const turn of [0.3, 0.1, 0.03]) { left = room(c.a - turn); right = room(c.a + turn); side = Math.abs(left - right) < 0.4 ? 0 : right > left ? 1 : -1; if (side || Math.max(left, right) < far) break; }
  // As fast as it can still stop before that spot
  const most = Math.sqrt(2 * 9 * Math.max(0.1, Math.max(free, side ? Math.max(left, right) * 0.8 : 0)));
  if (brakes && c.v > most) c.v = Math.max(most, c.v - (7.5 + engineOf(c.color).pull * BOOST.more) * dt); // more than the engine pulls
  return side && side !== -Math.sign(Math.round(steer)) ? Math.max(-1, Math.min(1, steer + side * 0.7)) : steer;
}
/** Rolls the car on. It slides along whatever it touches at an angle, and only stops when the way ahead is shut. Returns how hard it hit, in m/s. */
export function roll(world: World, cars: Iterable<Car>, c: Car, dt: number, before: number): number {
  const list = [...cars], go = c.v * dt, fits = (x: number, y: number, a: number) => !crashes(world, list, c.id, x, y, a, c.color);
  const ahead = (a: number): [number, number] => [c.x + Math.sin(a) * go, c.y - Math.cos(a) * go];
  const put = (x: number, y: number, a: number) => { c.x = x; c.y = y; c.a = (a + 2 * Math.PI) % (2 * Math.PI); return 0; };
  const [nx, ny] = ahead(c.a);
  if (fits(nx, ny, c.a)) return put(nx, ny, c.a);
  const most = 0.05 + Math.min(0.2, Math.abs(go) * 1.2);
  for (const a of c.a === before ? [c.a] : [c.a, before]) for (const k of [0.25, 0.5, 1]) for (const side of [1, -1]) {
    // A little sideways, and the nose turns the same way
    const s = most * k * side, turned = a + side * 0.025 * k * Math.sign(c.v || 1), [x, y] = ahead(turned);
    if (!fits(x + Math.cos(turned) * s, y + Math.sin(turned) * s, turned)) continue;
    c.v *= 1 - 0.05 * k;
    return put(x + Math.cos(turned) * s, y + Math.sin(turned) * s, turned);
  }
  const hit = Math.abs(c.v);
  c.a = before; c.v = 0;
  return hit;
}
/** Which of the 16 pictures shows a car pointing this way. */
export const facing = (a: number) => ((Math.round(a / (Math.PI / 8)) % 16) + 16) % 16;
