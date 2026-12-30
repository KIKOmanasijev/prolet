/** Icons and launch screens of the app for iPhone and Android, from public/cup.svg: npx tsx art/app-pictures.ts */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';

const parts = [...readFileSync('public/cup.svg', 'utf8').matchAll(/fill="(#\w+)" d="([^"]+)"/g)], GRASS = '#2f7d38', SHADE = '#286b30';
/** The cup in the middle, its 16 points `wide` pixels wide. */
function cup(g: SKRSContext2D, size: number, wide: number) {
  const k = Math.max(1, Math.floor(wide / 16)), at = Math.round((size - 16 * k) / 2);
  for (const [, fill, d] of parts) for (const one of d.split(/z/i).filter(Boolean)) {
    let x = 0, y = 0; g.fillStyle = fill; g.beginPath();
    for (const [, w, n] of one.matchAll(/([MhvHV])([-\d. ]+)/g)) {
      const v = n.trim().split(/ /).map(Number); if (w === 'M') { [x, y] = v; g.moveTo(at + x * k, at + y * k); continue; }
      if (w === 'h') x += v[0]; else if (w === 'v') y += v[0]; else if (w === 'H') x = v[0]; else y = v[0]; g.lineTo(at + x * k, at + y * k);
    }
    g.closePath(); g.fill();
  }
}
function picture(file: string, size: number, wide: number, back: 'square' | 'round' | 'none' | 'plain') {
  const c = createCanvas(size, size), g = c.getContext('2d');
  if (back === 'round') { g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, 7); g.clip(); }
  if (back !== 'none') { g.fillStyle = GRASS; g.fillRect(0, 0, size, size); } if (back === 'square' || back === 'round') { g.fillStyle = SHADE; g.fillRect(0, Math.round(size * 0.74), size, size); }
  cup(g, size, size * wide); writeFileSync(file, c.toBuffer('image/png'));
}
const APPLE = 'ios/App/App/Assets.xcassets', RES = 'android/app/src/main/res';
picture(`${APPLE}/AppIcon.appiconset/AppIcon-512@2x.png`, 1024, 0.62, 'square');
for (const n of ['', '-1', '-2']) picture(`${APPLE}/Splash.imageset/splash-2732x2732${n}.png`, 2732, 0.12, 'plain');
for (const [dpi, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]] as const) {
  picture(`${RES}/mipmap-${dpi}/ic_launcher.png`, 48 * k, 0.67, 'square'); picture(`${RES}/mipmap-${dpi}/ic_launcher_round.png`, 48 * k, 0.6, 'round');
  picture(`${RES}/mipmap-${dpi}/ic_launcher_foreground.png`, 108 * k, 0.45, 'none'); // the outer third is cut off by the phone
  for (const way of ['land', 'port']) rmSync(`${RES}/drawable-${way}-${dpi}`, { recursive: true, force: true });
}
// The pictures of the store pages
mkdirSync('store', { recursive: true }); picture('store/icon-512.png', 512, 0.62, 'square');
{ const c = createCanvas(1024, 500), g = c.getContext('2d'); g.fillStyle = GRASS; g.fillRect(0, 0, 1024, 500); g.fillStyle = SHADE; g.fillRect(0, 370, 1024, 130); g.translate(262, 0); cup(g, 500, 300); writeFileSync('store/feature-1024x500.png', c.toBuffer('image/png')); }
