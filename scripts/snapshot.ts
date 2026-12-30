/** Renders the town to PNG files without a browser: npm run snapshot */
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { buildWorld, OX, OY, SPAWN } from '../shared/world.js';
import { parkedCars } from '../shared/cars.js';
import type { Look } from '../shared/look.js';
import { setCanvasFactory, sprite, type Canvas } from '../src/canvas.js';
import { Renderer, type Actor, type Scene } from '../src/render.js';
import { loadArt, loadGround, setArt, type Pic } from '../src/art.js';
import type { AnimName } from '../src/sprites.js';

setCanvasFactory((w, h) => createCanvas(w, h) as unknown as Canvas);
for (const s of ['latin', 'cyrillic']) GlobalFonts.register(readFileSync(`node_modules/@fontsource/pixelify-sans/files/pixelify-sans-${s}-600-normal.woff2`), 'Pixelify Sans');
mkdirSync('snapshots', { recursive: true });
const save = (name: string, cv: Canvas) => writeFileSync(`snapshots/${name}.png`, (cv as any).toBuffer('image/png'));
setArt(async (f) => (await loadImage(`src/${/^(ground|roof)/.test(f) ? 'art' : 'packed'}/${f}`)) as unknown as Pic);
await loadArt();
await loadGround();

const world = buildWorld();
const r = new Renderer(world);

const looks: Look[] = [[0, 0, 1, 1, 0, 1, 0, 0], [1, 1, 0, 8, 1, 0, 1, 1], [2, 2, 3, 2, 2, 0, 0, 0], [0, 4, 2, 5, 0, 1, 1, 0], [3, 6, 0, 3, 3, 0, 0, 0], [1, 7, 4, 7, 4, 0, 0, 2], [0, 5, 6, 4, 5, 0, 0, 3], [4, 3, 0, 6, 0, 1, 0, 0]];
const names = ['Kiko', 'Ана', 'Bojan', 'Ѓорѓи', 'Stefan', 'Марија', 'Elena', 'Дејан'];
const sit = (i: number, table: number, seat: number, extra: Partial<Actor> = {}): Actor => {
  const s = world.tables[table].seats[seat];
  return { id: `${i}`, name: names[i], outfit: { look: looks[i] }, x: s.x, y: s.y, anim: 'sit', frame: 0, heading: { 0: 0, 1: 6, 2: 2, 3: 4 }[s.dir], seat: { table, dir: s.dir }, atTable: true, mic: true, talking: false, cup: i, ...extra };
};
const walk = (i: number, x: number, y: number, heading: number, frame = 1, anim: AnimName = 'walk'): Actor => ({ id: `${i}`, name: names[i], outfit: { look: looks[i] }, x, y, anim, frame, heading, seat: null, atTable: false, mic: false, talking: false });

const parked = parkedCars().map((c, i) => ({ ...c, a: i === 3 ? 0.7 : c.a, names: i === 3 ? 'Kiko, Ана' : '', mine: false, talking: i === 3, lights: i === 3 }));
function shot(name: string, scene: Partial<Scene>, w = 1600, h = 1000) {
  save(name, sprite(w, h, (_, c) => {
    const s: Scene = { actors: [], me: '0', camX: OX + 5, camY: OY, time: 1000, night: 0, hint: null, cars: parked, ...scene };
    for (let i = 0; i < 30; i++) r.draw(c, w, h, s);
  }));
}
const waiter: Actor = { ...walk(3, OX + 12, OY + 8.6, 2, 2, 'traywalk'), id: 'waiter', name: 'Andrej', outfit: { look: [1, 0, 0, 6, 1, 0, 0, 0], apron: '#33323c' }, npc: true };
const bartender: Actor = { ...walk(3, OX + 5.5, OY + 3.4, 4, 1, 'work'), id: 'bartender', name: 'Bartender', outfit: { look: [0, 1, 1, 8, 0, 0, 0, 1], apron: '#2f5a48' }, npc: true };
shot('spawn', { actors: [walk(0, SPAWN.x, SPAWN.y, 0), walk(1, SPAWN.x + 3, SPAWN.y - 2, 7, 4), walk(2, SPAWN.x - 3, SPAWN.y - 1, 2, 3, 'run')], camX: SPAWN.x, camY: SPAWN.y, dog: { x: SPAWN.x + 2, y: SPAWN.y + 1.5, anim: 'sit', heading: 0, frame: 1 } });
const full: Actor[] = [sit(0, 5, 0, { talking: true, anim: 'talk', frame: 1, bubble: 'Добро утро! Едно макијато?' }), sit(1, 5, 1, { anim: 'sip', frame: 3, cup: null, holds: { drink: 0, tray: false } }), sit(2, 5, 3, { mic: false }), sit(3, 5, 6, { muted: true }), sit(4, 9, 0), sit(5, 9, 1), sit(6, 9, 2, { laptop: 'open', anim: 'type' }), sit(7, 9, 3),
  { ...sit(0, 13, 2), id: 'a', name: 'Горан' }, { ...sit(1, 13, 0), id: 'b', name: 'Ива' }, { ...sit(2, 0, 2), id: 'c', name: 'Сашо' }, { ...sit(5, 0, 1), id: 'd', name: 'Лина' }, { ...sit(6, 7, 0), id: 'e', name: 'Филип' }, { ...sit(7, 7, 3), id: 'f', name: 'Теа' },
  { ...waiter, holds: { drink: 7, tray: true }, bubble: 'Beer for Bojan!' }, bartender];
const dog: Scene['dog'] = { x: OX + 12.5, y: OY + 12.4, anim: 'bark', heading: 2, frame: 2, bubble: 'Ав! Ав!' }, ready: Scene['ready'] = { drink: 5, x: OX + 6.62, y: OY + 4.62 };
shot('hall', { actors: full, camX: OX + 13, camY: OY + 5, dog, ready });
shot('smoking', { actors: full, camX: OX + 3, camY: OY + 6, dog, ready });
shot('wc', { actors: [...full, walk(1, OX + 19.4, OY + 12.2, 6), walk(5, OX + 16.2, OY + 11.6, 2)], camX: OX + 17, camY: OY + 8, dog, ready });
shot('whole', { actors: full, camX: OX + 9, camY: OY + 4.5, dog, ready }, 1440, 860);
shot('night', { actors: full, camX: OX + 9, camY: OY + 5, night: 1, dog, ready });
shot('roof', { actors: [walk(0, OX - 12, OY - 4, 2)], camX: OX + 6, camY: OY + 4 });
const place = (name: string, x: number, y: number, night = 0) => shot(name, { actors: [walk(0, OX + x, OY + y, 0)], camX: OX + x, camY: OY + y, night });
place('monument', 14, -28); place('street', -12, 40); place('post', -58, -2); place('post2', -53, -25); place('culture', -7, -96); place('museum', 96, 37); place('mrblack', -4, 126); place('restaurant', 52, 60); place('pharmacy', 97, 78);
place('bure', -131, -132); place('market', 3, -80); place('market-night', 3, -80, 1); place('cucina', 33, 5); place('parking', -12, 30); place('parking-night', -12, 30, 1); place('gsp', 100, 86); place('iris', -50, 45); place('station', -17, -36); place('pitch', -118, 105); place('north', 96, -100); place('west', -110, -52); place('post-night', -58, -2, 1);
shot('phone', { actors: full, camX: OX + 9, camY: OY + 6 }, 1170, 2200);
const lap = (i: number, seat: number, extra: Partial<Actor> = {}) => sit(i, 3, seat, { anim: 'type', frame: i % 4, laptop: 'open', ...extra }), t3 = world.tables[3];
shot('laptops', { actors: [lap(0, 0), lap(1, 1, { laptop: 'half', anim: 'sit' }), lap(2, 2), lap(3, 3), lap(4, 4, { bank: true }), lap(5, 5, { talking: true, anim: 'talk', bubble: 'Марш!' })], camX: t3.x + 1.5, camY: t3.y + 1, dog: { x: t3.x + 4.6, y: t3.y + 2, anim: 'sad', heading: 6, frame: 1, bubble: 'Цвииии…' } }, 1000, 700);
