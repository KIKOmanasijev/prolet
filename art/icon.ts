/** The picture on the Home Screen of a phone, from public/cup.svg: npx tsx art/icon.ts */
import { readFileSync, writeFileSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
const parts = [...readFileSync('public/cup.svg', 'utf8').matchAll(/fill="(#\w+)" d="([^"]+)"/g)];
for (const size of [180, 192, 512]) {
  // The cup keeps to the middle, because phones cut the corners off, and some cut a circle out of it
  const c = createCanvas(size, size), g = c.getContext('2d'), k = Math.floor((size * 0.62) / 16), at = Math.round((size - 16 * k) / 2);
  g.fillStyle = '#2f7d38'; g.fillRect(0, 0, size, size); g.fillStyle = '#286b30'; g.fillRect(0, Math.round(size * 0.74), size, size);
  for (const [, fill, d] of parts) {
    g.fillStyle = fill;
    for (const one of d.split(/z/i).filter(Boolean)) {
      let x = 0, y = 0; g.beginPath();
      for (const [, w, n] of one.matchAll(/([MhvHV])([-\d. ]+)/g)) { const v = n.trim().split(/ /).map(Number); if (w === 'M') { [x, y] = v; g.moveTo(at + x * k, at + y * k); continue; } if (w === 'h') x += v[0]; else if (w === 'v') y += v[0]; else if (w === 'H') x = v[0]; else y = v[0]; g.lineTo(at + x * k, at + y * k); }
      g.closePath(); g.fill();
    }
  }
  writeFileSync(`public/icon-${size}.png`, c.toBuffer('image/png'));
}
