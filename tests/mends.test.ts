import { expect, it } from 'vitest';
import { blocked, buildWorld, OX, OY, T, W } from '../shared/world.js';
import { DIRT, FLIGHTS, LANES, OVER_RAILS, RAILSIDE, SHEDS, SWAPPED, WALKS, ZEBRAS } from '../shared/mends-data.js';
import { GONE, MEND_LOOKS, PAVES, SHELTER, zebraBars } from '../shared/mends.js';
import { SOUTH_BUILDINGS, southStripes } from '../shared/south.js';
import { SOUTH_LOOKS } from '../shared/south-looks.js';
import { stripes } from '../shared/stripes.js';
import { inside } from '../shared/looks.js';

const world = buildWorld();
it('the ways that were missing in the centre can be walked', () => {
  const shut: string[] = [];
  for (const [kind, list] of Object.entries({ LANES, DIRT, FLIGHTS, WALKS, rails: [RAILSIDE, OVER_RAILS] })) for (const [, p] of list) { let n = 0, bad = 0; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], k = Math.ceil(Math.hypot(c - a, d - b) * 2); for (let s = 0; s <= k; s++) { n++; if (blocked(world, a + ((c - a) * s) / k + OX, b + ((d - b) * s) / k + OY)) bad++; } } if (bad / n > 0.25) shut.push(`${kind} ${p[0]} … ${p[p.length - 1]}: ${bad} of ${n}`); }
  expect(shut).toEqual([]);
});
it('the sheds have a look', () => { for (const [id] of [...SHEDS, ...SWAPPED]) expect(MEND_LOOKS[id], id).toBeTruthy(); });
it('a measured house stands alone in its place, off the street', () => {
  const bad: string[] = [];
  for (const [id, p] of SWAPPED) for (const [other, q] of SOUTH_BUILDINGS) if (/^e\d/.test(other) && q.some(([x, y]) => inside(x, y, p) && p.every(([a, b]) => Math.hypot(a - x, b - y) > 0.4))) bad.push(`${id} ${other}`);
  for (const [id] of SOUTH_BUILDINGS) if (GONE.has(id)) bad.push(id);
  for (const [id, p] of SWAPPED) { let n = 0, on = 0; const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); for (let y = Math.min(...ys); y < Math.max(...ys); y++) for (let x = Math.min(...xs); x < Math.max(...xs); x++) if (inside(x, y, p)) { n++; if (world.tiles[Math.floor(y + OY) * W + Math.floor(x + OX)] === T.Building) on++; } if (on / n < 0.7) bad.push(`${id} ${on}/${n}`); }
  expect(bad).toEqual([]);
});

it('every measured crossing is painted on asphalt, and none twice', () => {
  const road = (x: number, y: number) => world.tiles[Math.floor(y + OY) * W + Math.floor(x + OX)] === T.Road, mid = (b: number[]) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  const mine = [...zebraBars(true), ...zebraBars(false)].map(mid), all = [...stripes(road), ...southStripes].map(mid);
  expect(ZEBRAS.length).toBeGreaterThan(15); expect(mine.filter(([x, y]) => !road(x, y)).length / mine.length).toBeLessThan(0.1);
  for (const [x, y] of mine) expect(all.filter(([a, b]) => Math.hypot(a - x, b - y) < 0.6).length, `${x.toFixed(1)}, ${y.toFixed(1)}`).toBe(1);
});

it('what is paved from wall to wall has no grass left in it', () => {
  for (const p of PAVES) { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); let n = 0, grass = 0; for (let y = Math.min(...ys); y < Math.max(...ys); y++) for (let x = Math.min(...xs); x < Math.max(...xs); x++) if (inside(x, y, p)) { n++; if (world.tiles[Math.floor(y + OY) * W + Math.floor(x + OX)] === T.Grass) grass++; } expect(grass / n, `${p[0]}`).toBeLessThan(0.06); }
});

it('the covered way leads from the car park to the square', () => {
  for (let x = -148; x < -112; x += 0.5) expect(world.solid[Math.floor(-248 + OY) * W + Math.floor(x + OX)], `x ${x}`).toBeFalsy();
});

it('one can walk between the stalls of Градски Пазар, across its yard and to the bridge', () => {
  const free = (x: number, y: number) => !world.solid[Math.floor(y + OY) * W + Math.floor(x + OX)], from = [-166, -737], seen = new Set([from.join()]), todo = [from]; expect(free(from[0], from[1])).toBe(true);
  for (let q; (q = todo.pop());) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[0] + i, y = q[1] + j, k = `${x},${y}`; if (seen.has(k) || x < -215 || x > -158 || y < -815 || y > -700 || !free(x, y)) continue; seen.add(k); todo.push([x, y]); }
  for (const [x, y] of [[-180, -735], [-188, -784], [-200, -770], [-170, -800]]) expect(seen.has(`${x},${y}`), `${x}, ${y}`).toBe(true);
});

it('the red pavilions on Димитар Влахов stand on paving, the crossing at the toy shop on asphalt', () => {
  const at = (x: number, y: number) => world.tiles[Math.floor(y + OY) * W + Math.floor(x + OX)]; for (const [x, y] of [[-227, -192], [-226, -186], [-214, -180], [-227, -174]]) expect(at(x, y), `${x}, ${y}`).toBe(3); for (const y of [-295, -297, -299]) expect(at(-222, y)).toBe(4);
});

it('the bays at the square are asphalt, with paving and no lawn around them', () => {
  const at = (x: number, y: number) => world.tiles[Math.floor(y + OY) * W + Math.floor(x + OX)]; for (const [x, y] of [[-165, -284], [-172, -285], [-190, -291]]) expect(at(x, y), `${x}, ${y}`).toBe(4);
  for (let y = -294; y < -274; y++) for (let x = -208; x < -162; x++) expect(at(x + 0.5, y + 0.5), `${x}, ${y}`).not.toBe(0);
});

it('in front of the towers: the platform between the two blocks is open, and so is the way through the railings', () => {
  const at = (x: number, y: number) => blocked(buildWorld(), x + OX, y + OY);
  expect(at(-181, -229)).toBe(false); expect(at(-181, -240)).toBe(true); expect(at(-178, -218)).toBe(true); expect(at(-172, -271)).toBe(false); expect(at(-174.5, -271)).toBe(false);
});

it('the shops in the bend at the quay have pavement at the door, the offices across have asphalt bays', () => {
  const { tiles } = buildWorld(), at = (x: number, y: number) => tiles[Math.floor(y + OY) * W + Math.floor(x + OX)];
  for (const [x, y] of [[-210, -357.5], [-203, -365.5], [-197.5, -373], [-194, -383], [-193.5, -392]]) expect(at(x, y), `${x}, ${y}`).toBe(T.Concrete);
  for (const [x, y] of [[-197, -362], [-201, -359], [-205, -356]]) expect(at(x, y), `${x}, ${y}`).toBe(T.Road);
});

it('one can walk under the steel roof to the door of Kipper, and its posts stand in the way', () => {
  for (const [x, y] of SHELTER.posts) expect(blocked(world, x + OX, y + OY)).toBe(true);
  const [x, y] = [0, 1].map((i) => SHELTER.roof.reduce((n, p) => n + p[i], 0) / SHELTER.roof.length);
  expect(blocked(world, x + OX, y + OY)).toBe(false); expect(world.tiles[Math.floor(y + OY) * W + Math.floor(x + OX)]).toBe(T.Concrete);
});

it('the grey block on the quay has no shops, and its park can be crossed on the path', () => {
  expect(SOUTH_LOOKS.w849617182.ground).not.toMatch(/[SE]/);
  for (let k = 0; k <= 1; k += 0.02) expect(blocked(world, -101 + 34 * k + OX, -358 - 2 * k + OY), `${k}`).toBe(false);
});

it('the houses on Браќа Ставреви, Тошо Арсов, Вита Поп Јорданова, Љупчо Сантов and Анче Пенов stand off the asphalt and apart from each other', () => {
  const mine = SOUTH_BUILDINGS.filter(([id]) => /^stav-|^hotel-leder|^arsov-|^vita-|^san-|^penov-|^lot-|^kej-orange/.test(id)), bad: string[] = []; expect(mine.length).toBe(101);
  for (const [id, p] of mine) { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); for (let y = Math.min(...ys) + 0.3; y < Math.max(...ys); y++) for (let x = Math.min(...xs) + 0.3; x < Math.max(...xs); x++) if (inside(x, y, p)) {
    if (world.tiles[Math.floor(y + OY) * W + Math.floor(x + OX)] === T.Road) bad.push(`${id} on the road`); for (const [o, q] of SOUTH_BUILDINGS) if (o !== id && inside(x, y, q)) bad.push(`${id} in ${o}`); } }
  expect([...new Set(bad)]).toEqual([]);
});

it('the shop floor goes around the south end of the grey block, and the birches stand on the lawn at the corner', () => {
  const t = (x: number, y: number) => world.tiles[Math.floor(y + OY) * W + Math.floor(x + OX)];
  for (const x of [-144, -130, -117]) { expect(t(x, -172)).toBe(T.Building); expect(t(x, -168.5)).not.toBe(T.Building); }
  const near = (x: number, y: number) => world.props.some((p) => p.kind === 'tree' && p.v === 1 && Math.hypot(p.x - OX - x, p.y - OY - y) < 2.5);
  for (const [x, y] of [[-87, -180.5], [-87.5, -174.5], [-85, -174], [-110.3, -165.8]]) expect(near(x, y), `${x}, ${y}`).toBe(true);
});

it('the shops of the arcade are level with the square, on a gallery one can climb to from the car park', async () => {
  const { ON_TERRACE } = await import('../shared/centre.js'), { LOOKS } = await import('../shared/looks.js'), { SPOTS } = await import('../shared/firms.js'), { stuck } = await import('../shared/solid.js'), { heightAt, rise } = await import('../shared/heights.js'), { GALLERY } = await import('../shared/steps.js');
  for (const id of ['gtc-front-s', 'gtc-front-n']) expect(Math.abs(ON_TERRACE[id] + LOOKS[id].low! - ON_TERRACE['gtc-podium'])).toBeLessThan(0.2);
  const free = (x: number, y: number) => !stuck(world, x + OX, y + OY), at = (x: number, y: number) => heightAt(x + OX, y + OY) + rise(x + OX, y + OY);
  // From the car park through the gap up to the gallery, along it to both ends, over to the square, and down the steps in the south
  const walk: [number, number][] = [[-109, -193.5], [-115, -193.5], [-114.5, -222.4], [-111.2, -222.4], [-111.2, -247], [-111.2, -222.4], [-114.5, -222.4], [-114.5, -168], [-150, -168], [-114.5, -168], [-107, -168], [-104.5, -162], [-160, -162]]; let last = at(...walk[0]);
  for (let k = 1; k < walk.length; k++) for (let t = 0; t <= 1; t += 0.001) { const x = walk[k - 1][0] + (walk[k][0] - walk[k - 1][0]) * t, y = walk[k - 1][1] + (walk[k][1] - walk[k - 1][1]) * t, h = at(x, y); expect(free(x, y), `${x.toFixed(1)}, ${y.toFixed(1)}`).toBe(true); expect(Math.abs(h - last), `step at ${x.toFixed(1)}, ${y.toFixed(1)}`).toBeLessThan(0.3); last = h; }
  for (const y of [-217, -205, -193.5, -180, -170]) expect(at(-115, y)).toBeCloseTo(GALLERY.high, 1);
  // The gallery lies two metres above the cars, the walk before the shops in the north one
  for (const y of [-230, -205, -180]) { const h = GALLERY.high - heightAt(-102 + OX, y + OY); expect(h).toBeGreaterThan(1.7); expect(h).toBeLessThan(2.2); } expect(at(-111, -232)).toBeCloseTo(GALLERY.walk, 1);
  // Nobody walks over the parapet
  for (let y = -220.5; y < -169; y += 0.5) if (y < -195.2 || y > -191.8) expect(free(-112.5, y), `parapet ${y}`).toBe(false);
  for (let y = -240.5; y < -221; y += 0.5) expect(free(-109.5, y), `edge ${y}`).toBe(false);
  const shop = SPOTS.flat().find((q) => q.where === 'Трговски центар' && Math.abs(q.y + 216.4) < 0.1)!; expect(shop.x).toBe(-112);
});
