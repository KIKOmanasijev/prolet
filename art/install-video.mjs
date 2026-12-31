/** Makes the two short films of the guide to the home screen (src/install) out of recordings of an iPhone simulator and an Android emulator:
 *  node art/install-video.mjs <folder with ios.mov, ios-home.png, android.mp4, android-home.png>
 *  Record: xcrun simctl io <id> recordVideo, adb shell screenrecord. The times below are where the taps are in those recordings; look them up again for new ones.
 *  Prints the second at which each step begins: they belong into STEPS in src/homescreen.ts. */
import { execFileSync, spawn } from 'node:child_process'; import { mkdtempSync, readdirSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { createCanvas, loadImage } from '@napi-rs/canvas';
const dir = process.argv[2], FPS = 30, W = 480, H = 560, EDGE = 18, PH = W - EDGE * 2, HOLD = 2.3;
/** hold: the seconds shown while the ring asks for a tap at [x, y] (0 to 1 of the screen), wide: half the width of a whole row; go: what happens after it. */
const FILMS = {
  ios: { file: 'ios.mov', home: 'ios-home.png', ratio: 874 / 402, round: 58, steps: [
    { hold: 12.6, at: [112 / 402, 816 / 874], go: [[15.4, 16.1]] }, { hold: 17.5, at: [0.515, 0.402], wide: 0.28, go: [[22.65, 23.6]] }, { hold: 25, at: [332 / 402, 778 / 874], go: [[29.2, 29.9]] },
    { hold: 31, at: [0.5, 0.729], wide: 0.44, go: [[34.2, 34.6], [38.7, 39.7]] }, { hold: 39.7, at: [354 / 402, 100 / 874], go: [[42, 42.25]] }, { home: true, at: [339 / 402, 218 / 874] }] },
  android: { file: 'android.mp4', home: 'android-home.png', ratio: 2424 / 1080, round: 34, steps: [
    { hold: 0.2, at: [1008 / 1080, 215 / 2424], go: [[2.4, 2.45], [3.4, 3.5]] }, { hold: 3.5, at: [0.675, 0.6985], wide: 0.29, go: [[5.75, 5.85], [6.9, 7.3]] }, { hold: 8, at: [0.827, 0.609], wide: 0.1, go: [[10.6, 12.6]] }, { home: true, at: [170 / 1080, 350 / 2424] }] },
};
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
for (const [name, film] of Object.entries(FILMS)) {
  const tmp = mkdtempSync(join(tmpdir(), 'install-')), tall = Math.round(PH * film.ratio); execFileSync('ffmpeg', ['-v', 'error', '-i', join(dir, film.file), '-vf', `fps=${FPS},scale=${PH}:${tall}:flags=lanczos`, '-q:v', '2', join(tmp, '%05d.jpg')]);
  const count = readdirSync(tmp).length, frame = (t) => loadImage(join(tmp, `${String(Math.max(1, Math.min(count, Math.round(t * FPS) + 1))).padStart(5, '0')}.jpg`)), home = await loadImage(join(dir, film.home)), c = createCanvas(W, H), g = c.getContext('2d'), most = tall + EDGE * 2 - H;
  const out = join('src/install', `${name}.mp4`), enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', `${FPS}`, '-i', '-', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '27', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const look = (at) => Math.max(0, Math.min(most, EDGE + at[1] * tall - H / 2)), starts = []; let n = 0, cam = look(film.steps[0].at), last = null;
  /** ring: null, or how far the tap is, 0 to 1. */
  const draw = async (img, y, { at, wide }, dark, ring, old = 0) => {
    g.fillStyle = '#151a36'; g.fillRect(0, 0, W, H); g.save(); g.translate(0, -y); g.beginPath(); g.roundRect(EDGE, EDGE, PH, tall, film.round); g.save(); g.clip(); g.drawImage(img, EDGE, EDGE, PH, tall); if (old > 0 && last) { g.globalAlpha = old; g.drawImage(last, EDGE, EDGE, PH, tall); g.globalAlpha = 1; }
    const X = EDGE + at[0] * PH, Y = EDGE + at[1] * tall, R = wide ? 27 : 38, half = wide ? wide * PH : R, shape = (more) => { const r = R + more, w = half + more; g.roundRect(X - w, Y - r, w * 2, r * 2, Math.min(r, wide ? 18 + more : r)); };
    if (dark > 0) { g.beginPath(); g.rect(EDGE, EDGE, PH, tall); shape(0); g.fillStyle = `rgba(8,10,28,${0.5 * dark})`; g.fill('evenodd'); }
    g.restore(); g.beginPath(); g.roundRect(EDGE, EDGE, PH, tall, film.round); g.lineWidth = 7; g.strokeStyle = '#05060f'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#5b6390'; g.stroke();
    if (dark > 0) {
      const wave = (ring * 2.4) % 1, press = ring > 0.86 ? Math.sin(((ring - 0.86) / 0.14) * Math.PI) : 0; g.globalAlpha = dark; g.lineWidth = 5; g.strokeStyle = '#ffd84d'; g.beginPath(); shape(-press * 6); g.stroke();
      if (ring < 0.86) { g.globalAlpha = dark * (1 - wave) * 0.8; g.lineWidth = 3; g.beginPath(); shape(wave * 14); g.stroke(); } else { g.globalAlpha = press * 0.45; g.fillStyle = '#ffd84d'; g.beginPath(); shape(-press * 6); g.fill(); }
    }
    g.restore(); if (!enc.stdin.write(Buffer.from(g.getImageData(0, 0, W, H).data.buffer))) await new Promise((ok) => enc.stdin.once('drain', ok)); n++;
  };
  for (const [i, s] of film.steps.entries()) {
    starts.push(+(n / FPS).toFixed(2)); const from = cam, to = look(s.at), move = Math.abs(to - from) > 4 ? 0.55 : 0, hold = HOLD + (i ? 0 : 0.5) + (s.home ? 0.9 : 0), all = Math.round((move + hold) * FPS);
    for (let k = 0; k < all; k++) { const t = k / FPS, img = s.home ? home : await frame(s.hold + Math.min(t, 2.2)); await draw(img, from + (to - from) * ease(t / (move || 1)), s, ease((t - move) / 0.3), Math.max(0, Math.min(1, (t - move) / hold)), s.home ? 1 - ease(t / 0.35) : 0); last = s.home ? last : img; }
    cam = to; const parts = s.go ?? [];
    for (const [a, b] of parts) for (let t = a; t < b; t += 1 / FPS) { last = await frame(t); const k = (t - a) * FPS; await draw(last, cam, s, a === parts[0][0] ? 1 - k / 4 : 0, 1); }
  }
  enc.stdin.end(); await new Promise((ok) => enc.on('close', ok)); console.log(name, 'steps at', JSON.stringify(starts), 'seconds', (n / FPS).toFixed(1));
}
