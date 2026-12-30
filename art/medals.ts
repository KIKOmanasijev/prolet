/** Packs what art/medals.py rendered into .art/medal: npx tsx art/medals.ts. One small row with all badges, and one sheet of 4 x 4 pictures for each that turns. */
import { createCanvas, loadImage, type Canvas } from '@napi-rs/canvas';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const N = 10, SMALL = 96, BIG = 224, FRONT = 6, O = 'src/medals'; mkdirSync(O, { recursive: true });
const save = (name: string, cv: Canvas, q: string) => { const png = `.art/medal/${name}.sheet.png`; writeFileSync(png, cv.toBuffer('image/png')); execFileSync('cwebp', ['-quiet', '-metadata', 'none', '-q', q, '-alpha_q', '90', '-m', '6', '-sharp_yuv', png, '-o', `${O}/${name}.webp`]); };
const row = createCanvas(N * SMALL, SMALL), r = row.getContext('2d'); r.imageSmoothingQuality = 'high';
for (let l = 1; l <= N; l++) {
  const sheet = createCanvas(BIG * 4, BIG * 4), s = sheet.getContext('2d'); s.imageSmoothingQuality = 'high';
  for (let f = 0; f < 16; f++) { const im = await loadImage(`.art/medal/${l}-${f}.png`); s.drawImage(im, (f % 4) * BIG, Math.floor(f / 4) * BIG, BIG, BIG); if (f === FRONT) r.drawImage(im, (l - 1) * SMALL, 0, SMALL, SMALL); }
  save(String(l), sheet, '82');
}
save('row', row, '90');
