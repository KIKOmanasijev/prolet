/**
 * Makes the small files the browser really fetches from the pictures in src/art and src/art3d: npm run pack
 * Run it after every change there (tests/pack.test.ts notices when somebody forgot). Needs cwebp, and npx for the models.
 */
import { createCanvas, loadImage, type Canvas } from '@napi-rs/canvas';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { ROOF, TOWN } from '../shared/world.js';

const { w: W, h: H } = TOWN;

const A = 'src/art', D = 'src/art3d', O = 'src/packed';
/** Everything the files are made from, in one short number. Ground pieces, the big map and people are used as they are. */
export function stamp() {
  const h = createHash('sha1'), list = [...readdirSync(A).filter((f) => /\.(png|json)$|^(roof|mini)\.webp$/.test(f)).map((f) => `${A}/${f}`), ...readdirSync(D).filter((f) => f.endsWith('.glb')).map((f) => `${D}/${f}`), ...['t', 'm'].flatMap((d) => readdirSync(`${D}/${d}`).map((f) => `${D}/${d}/${f}`)), 'art/pack.ts'].sort();
  for (const f of list) h.update(f).update(readFileSync(f));
  return h.digest('hex').slice(0, 16);
}
/** What the buttons and menus show: small, so it is there at once. */
const UI = /^(menu\d+|menutray|drink\d+|table3|laptop3|lapshut3)$/;

async function run() {
  const tmp = mkdtempSync(`${tmpdir()}/prolet-pack-`), webp = (name: string, cv: Canvas | string, ...how: string[]) => {
    const src = typeof cv === 'string' ? cv : `${tmp}/${name}.png`; if (typeof cv !== 'string') writeFileSync(src, cv.toBuffer('image/png'));
    execFileSync('cwebp', ['-quiet', '-metadata', 'none', ...how, src, '-o', `${O}/${name}.webp`]);
  };
  const exact = ['-lossless', '-z', '9'], close = ['-near_lossless', '60', '-z', '9'];
  rmSync(O, { recursive: true, force: true }); mkdirSync(`${O}/m`, { recursive: true });

  /* ---- things: the interface, the town and the cars apart, because most people never need the last two ---- */
  const all = JSON.parse(readFileSync(`${A}/things.json`, 'utf8')) as Record<string, number[]>, pic = await loadImage(`${A}/things.png`), out: Record<string, number[]> = {};
  const sheets: [string, (n: string) => boolean, string[]][] = [['ui', (n) => UI.test(n), exact], ['things', (n) => !UI.test(n) && !n.startsWith('auto'), close], ['autos', (n) => n.startsWith('auto'), ['-q', '88', '-m', '6', '-sharp_yuv', '-alpha_q', '90']]];
  for (const [i, [name, mine, how]] of sheets.entries()) {
    const list = Object.keys(all).filter(mine).sort((a, b) => all[b][3] - all[a][3]), wide = i ? 768 : 128, at: [string, number, number][] = []; let x = 0, y = 0, row = 0;
    for (const n of list) { const [, , w, h] = all[n]; if (x + w > wide) { x = 0; y += row; row = 0; } at.push([n, x, y]); x += w; row = Math.max(row, h); }
    const cv = createCanvas(wide, y + row), c = cv.getContext('2d');
    for (const [n, X, Y] of at) { const [sx, sy, w, h, ...foot] = all[n]; c.drawImage(pic, sx, sy, w, h, X, Y, w, h); out[n] = [X, Y, w, h, ...foot, i]; }
    webp(name, cv, ...how);
  }
  writeFileSync(`${O}/things.json`, JSON.stringify(out));
  webp('dog', `${A}/dog.png`, ...close);
  // One byte per pixel that is a number, not a colour: these have to stay exact
  for (const f of readdirSync(A).filter((n) => /^(guest|staff)-.*\.png$/.test(n))) webp(f.replace('.png', ''), `${A}/${f}`, ...exact);
  // The minimap, with the roof already on it
  const map = createCanvas(W * 2, H * 2), m = map.getContext('2d'); m.drawImage(await loadImage(`${A}/mini.webp`), 0, 0, W * 2, H * 2); m.drawImage(await loadImage(`${A}/roof.webp`), ROOF.x * 2, ROOF.y * 2, ROOF.w * 2, ROOF.h * 2);
  webp('map', map, '-q', '72', '-m', '6', '-sharp_yuv');

  /* ---- every surface of the 3D view as a stamp, all in one picture: the town stands long before the real ones arrive ---- */
  const names = readdirSync(`${D}/t`).filter((f) => !f.endsWith('-n.webp')).map((f) => f.replace('.webp', '')).sort(), S = 128, first = createCanvas(S * 4, S * Math.ceil(names.length / 4)), f = first.getContext('2d');
  for (const [i, n] of names.entries()) f.drawImage(await loadImage(`${D}/t/${n}.webp`), (i % 4) * S, Math.floor(i / 4) * S, S, S);
  webp('first', first, '-q', '60', '-m', '6'); writeFileSync(`${O}/first.json`, JSON.stringify(names));

  /* ---- furniture: bumps and shine in half the size; and everywhere, triangles nobody can see left out ---- */
  const gltf = (...a: string[]) => execFileSync('npx', ['-y', '@gltf-transform/cli@4', ...a], { stdio: 'ignore' }), step = (n: number, f: string) => `${tmp}/${n}-${f}`;
  for (const file of readdirSync(`${D}/m`)) {
    gltf('resize', `${D}/m/${file}`, step(1, file), '--pattern', '*{nor,rough,emissive}*', '--width', '256', '--height', '256');
    gltf('simplify', step(1, file), step(2, file), '--ratio', '0', '--error', '0.003');
    gltf('webp', step(2, file), step(3, file), '--quality', '78');
    gltf('meshopt', step(3, file), `${O}/m/${file}`, '--level', 'high');
  }
  // People twice: as good as they were (2 mm), and light ones for phones and weak graphics (7 mm)
  for (const file of readdirSync(D).filter((f) => f.endsWith('.glb'))) for (const [end, off] of [['', '0.001'], ['-light', '0.004']]) {
    gltf('simplify', `${D}/${file}`, step(4, file), '--ratio', '0', '--error', off);
    gltf('meshopt', step(4, file), `${O}/m/${file.replace('.glb', `${end}.glb`)}`, '--level', 'high');
  }
  rmSync(tmp, { recursive: true });
  writeFileSync(`${O}/stamp.json`, JSON.stringify({ from: stamp() }));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await run();
