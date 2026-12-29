/** Contact sheet of the Blender people: npx tsx scripts/peek.ts guest hair0 out.png */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFileSync, writeFileSync } from 'node:fs';
import { paintCell, ramp, rim, type Sheet } from '../src/tint.js';
const [set, hair, out, zoom = '2', from = '0', to = '999'] = process.argv.slice(2), Z = Number(zoom);
const meta = JSON.parse(readFileSync('src/art/people.json', 'utf8')), m = meta[set];
const load = async (n: string): Promise<Sheet> => { const im = await loadImage(`src/art/${set}-${n}.png`), c = createCanvas(im.width, im.height).getContext('2d'); c.drawImage(im, 0, 0); return { width: im.width, height: im.height, step: 4, data: c.getImageData(0, 0, im.width, im.height).data as any }; };
const body = await load('body'), tops = await Promise.all(hair.split(',').filter(Boolean).map(load));
const R = (...a: string[]) => [undefined, ...a.map(ramp)], bodyR = R('#eab58a', '#2e6fbf', '#3a3a44', '#3b2a26', '#241a24', '#a8584a', '#222'), hairR = R('#5a3620', '#c0392b', '#7d2219');
const names = Object.entries<any>(m.anims), n = names.reduce((s, [, a]) => s + a.frames * a.heads.length, 0), lo = Number(from), hi = Math.min(n, Number(to)), cols = 20, { cw, ch } = meta;
const cv = createCanvas(cols * cw * Z, Math.ceil((hi - lo) / cols) * ch * Z), c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.fillStyle = '#8a9a6a'; c.fillRect(0, 0, 9999, 9999);
for (let i = lo; i < hi; i++) {
  const d = new Uint8ClampedArray(cw * ch * 4), x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
  paintCell(d, body, x, y, cw, ch, bodyR); for (const t of tops) paintCell(d, t, x, y, cw, ch, hairR); rim(d, cw, ch);
  const t = createCanvas(cw, ch), tc = t.getContext('2d'), im = tc.createImageData(cw, ch); im.data.set(d); tc.putImageData(im, 0, 0);
  c.drawImage(t, ((i - lo) % cols) * cw * Z, Math.floor((i - lo) / cols) * ch * Z, cw * Z, ch * Z);
}
writeFileSync(out, cv.toBuffer('image/png'));
