/** The ways of shared/mends.ts in the drawn ground of the map view, from the surfaces in south-ground.webp: npx tsx art/mends.ts, then npm run pack. Once after they changed;
 * npx tsx art/mends.ts bars -240,-226: only the crossings and the pieces with these spots, so that no other picture is saved a second time.
 * npx tsx art/mends.ts only -240,-226: only the pieces with these spots. */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { MEND_LANES, MENDS, PAVES, YARDS, zebraBars } from '../shared/mends.js';
import clip from 'polygon-clipping';
import { CENTRE, CENTRE_PARKINGS, PAVED, RUBBER } from '../shared/centre.js';
import { inside, lookOf } from '../shared/looks.js';
import { layGround, OX, OY, TOWN, type Pt } from '../shared/world.js';
import { SURFACES } from '../src/south2d.js';

const { w: W, h: H, x: L, y: N } = TOWN, P = 32, S = 8, A = 'src/art', { tiles } = layGround(S, TOWN), sheet = await loadImage(`${A}/south-ground.webp`), g = createCanvas(sheet.width, 96).getContext('2d'); g.drawImage(sheet, 0, 0);
const patch = new Map(SURFACES.map(([t], i) => [t as number, g.getImageData(i * 96, 0, 96, 96).data])), fold = (v: number) => { const k = v % 192; return k < 96 ? k : 191 - k; };
const mini = createCanvas(W * 2, H * 2), m = mini.getContext('2d'); m.drawImage(await loadImage(`${A}/mini.webp`), 0, 0);
const big = createCanvas(W * 5, H * 5), b = big.getContext('2d'); b.imageSmoothingQuality = 'high'; b.drawImage(await loadImage(`${A}/atlas.webp`), 0, 0); let made = 0; const ONLY = process.argv.includes('only'), BARS = ONLY || process.argv.includes('bars'), AT = process.argv.slice(2).filter((v) => v.includes(',')).map((v) => v.split(',').map(Number));
// The houses west of Димитар Влахов came later than the pictures: their block is drawn again and they are painted on it, as in art/west.ts
const VLAHOV_BLOCK: Pt[] = [[-292, -349.9], [-222.4, -349.9], [-218, -338], [-218.5, -325.4], [-222.4, -325], [-222.4, -292], [-226, -284], [-233, -284], [-233, -229], [-246.5, -229], [-262, -251], [-277, -275], [-281, -292]];
// The same on ул. Иван Иванов-Балашо and between ул. Милан Зечар and ул. Коле Неделков
const BALASHO: Pt[] = [[88, -127], [88, -206], [90.5, -209], [101, -206.5], [101, -222], [113, -222], [153, -196], [155, -127]], NEDELKOV: Pt[] = [[-368, -72.5], [-360, -72.5], [-358, -78.5], [-354.6, -78.5], [-354.6, -83], [-344, -83], [-331, -74.5], [-326, -77.5], [-318, -78.5], [-313, -72.5], [-316, -70.8], [-323, -60], [-322, -57.5], [-324.5, -48], [-319, -41], [-322.5, -36], [-325.5, -33.5], [-340, -33.5], [-342, -31], [-345, -22], [-351, -24], [-368, -36]];
// The east side of Димитар Влахов and the slope behind it
const HILLSIDE: Pt[] = [[-26, -264], [-24, -272], [-6, -271], [2, -255], [5, -241.5], [28, -243.5], [70, -240], [88, -236.5], [100.3, -233], [100.3, -209], [90, -196.5], [91, -190], [100, -186], [100, -126], [92, -122.5], [46, -122.5], [46.5, -127], [46, -134], [41.5, -141.5], [36, -143.5], [34, -147], [33, -152], [29.5, -161], [24, -170], [19, -173], [18, -179], [12, -187], [9, -192], [4, -200], [2, -204], [-5, -216], [-9, -224], [-13, -230], [-20, -242], [-26, -254]];
const JUNCTION: Pt[] = [[-67.2, -349.9], [-67.2, -300], [-66.6, -290], [-65, -284], [-53.2, -265.3], [-51.7, -265.9], [-42, -271.4], [-40, -276], [-45, -290], [-45, -349.9]];
/** Where the street behind Hotel City In leaves the bend. */
const CITYIN: Pt[] = [[-262, -349.9], [-262, -339.5], [-242.3, -339.5], [-231, -339.5], [-227, -343], [-226.5, -349.9]];
// The boulevard with its planted bed, and two small houses in the lane behind it
const BOULEVARD: Pt[] = [[-268, 64.5], [-254, 64.5], [-254, 59.6], [-84, 59.6], [-84, 84], [-181, 84], [-181, 81.4], [-254, 81.4], [-254, 78.4], [-268, 78.4]], LANE22: Pt[][] = [[[-149.5, -79], [-143.5, -79], [-138.4, -69.5], [-142.4, -66.6], [-149.5, -71]], [[-195.4, -27.4], [-187.6, -27.6], [-186.6, -24.6], [-192.6, -19.6]]];
const HALLS: Pt[] = [[-257, 80], [-84, 80], [-64, 92], [-72, 107], [-101, 96], [-174, 93], [-176, 113], [-237, 113], [-237, 160], [-257, 160], [-257, 126], [-272, 126], [-272, 92], [-257, 92]];
const BULWEST: Pt[] = [[-323, 42], [-252, 42], [-252, 66], [-257, 92], [-318, 92]];
const SLOPE: Pt[][] = [BOULEVARD, HALLS, BULWEST, ...LANE22, CITYIN, [[-304, -24], [-301.5, -30], [-297, -42], [-292, -51], [-285, -60.5], [-277, -71], [-262, -88], [-247, -105], [-240, -113.5], [-236, -117], [-231.5, -116.5], [-230, -110.8], [-208, -110.8], [-207, -118], [-187, -118], [-186.5, -104], [-172, -104], [-171, -92.5], [-179.5, -92], [-180, -62], [-184, -50], [-189, -44], [-192, -33], [-187.5, -27], [-189, -22.5], [-198, -13.5], [-203, -11], [-206.5, -5], [-212.5, -15.5], [-224.5, -10.5], [-227, -3], [-246, -1.5], [-264.5, -1.5], [-290, -8], [-302, -8], [-307, -15]], [[-165, -76.5], [-150, -76.5], [-150, -64.5], [-165, -64.5]], [[-313, -4], [-308, -18], [-303, -25], [-290, -16], [-289, 10.9], [-315, 10.9], [-315.5, 2]], [[-325.5, 43], [-312.5, 43], [-312.5, 54.3], [-326, 54.3]], [[-340, -10.5], [-331.8, -10.5], [-331.8, -6.3], [-340, -6.3]], HILLSIDE, JUNCTION];
const PAINTED = CENTRE.filter(([, , , id]) => /^(dv|ib|kn)-|^quay-([1-6]|19|2\d)$|^hill-([a-df-jl-rt-vxy]|s[a-d]|n[de])$|^asnom-1$|^w104692180[89]$|^w105157622[4-7]$|^w902544033$|^vlahov-88$|^w18398(4199|4204)$/.test(id)).sort((a, b) => Math.max(...a[2].map((q) => q[1])) - Math.max(...b[2].map((q) => q[1])));
// The block of Cacao Libre is drawn again, and what is left of two houses that were pulled down there
const BLOCK: Pt[] = [[-178, 8], [-168, -16], [-152, -36], [-128, -44], [-122, -30], [-112, 20], [-112, 38], [-160, 38], [-160, 10]], DOWN: Pt[] = [[-150.5, -27.5], [-166.5, -12]], again = (x: number, y: number, t: number) => DOWN.some(([a, b]) => Math.hypot(a - x, b - y) < 11.5) || (t !== 0 && inside(x, y, BLOCK)) || (x > -182 && x < -147 && y > -165 && y < -149) || (x > -111 && x < -79 && y > -246 && y < -167) || (x > -163 && x < -126 && y > -321 && y < -284) || (x > -193 && x < -118 && y >= -350 && y < (x < -138 ? -317 : -345)) || [VLAHOV_BLOCK, BALASHO, NEDELKOV, ...SLOPE].some((p) => inside(x, y, p)); // and the car park at the arcade, measured again
// The playground south of the arcade was drawn too far north: that place is drawn again, its floor is dark red rubber
const rubber = (x: number, y: number) => x >= RUBBER[0][0] && x < RUBBER[1][0] && y >= RUBBER[0][1] && y < RUBBER[1][1];
// The pixels under a line, by piece
const lines = [...MENDS, ...MEND_LANES.map(([w, p]) => [w, 4, p] as const)];
for (let j = 0; j < H / 30; j++) for (let i = 0; i < W / 32; i++) {
  const x0 = i * 32 + L - OX, y0 = j * 30 + N - OY, here = lines.flatMap(([w, t, p]) => p.slice(1).map((q, k) => ({ w, t, a: p[k], c: q }))).filter(({ w, a, c }) => Math.max(a[0], c[0]) + w > x0 && Math.min(a[0], c[0]) - w < x0 + 32 && Math.max(a[1], c[1]) + w > y0 && Math.min(a[1], c[1]) - w < y0 + 30); const yards = YARDS.filter((p) => Math.max(...p.map((q) => q[0])) > x0 && Math.min(...p.map((q) => q[0])) < x0 + 32 && Math.max(...p.map((q) => q[1])) > y0 && Math.min(...p.map((q) => q[1])) < y0 + 30); const block = (x0 < -110 && x0 + 32 > -180 && y0 < 40 && y0 + 30 > -45) || (x0 < -79 && x0 + 32 > -111 && y0 < -167 && y0 + 30 > -246) || (x0 < -126 && x0 + 32 > -163 && y0 < -284 && y0 + 30 > -321) || (x0 < -118 && x0 + 32 > -193 && y0 < -317 && y0 + 30 > -350) || (x0 < -218 && x0 + 32 > -292 && y0 < -229 && y0 + 30 > -350) || (x0 < 155 && x0 + 32 > 88 && y0 < -127 && y0 + 30 > -222) || (x0 < -313 && y0 < -22 && y0 + 30 > -83) || (x0 < -150 && x0 + 32 > -340 && y0 < 55 && y0 + 30 > -118) || (x0 < -40 && x0 + 32 > -68 && y0 < -264) || (x0 < 101 && x0 + 32 > -26 && y0 < -122 && y0 + 30 > -272) || [BOULEVARD, HALLS, BULWEST, ...LANE22].some((p) => Math.max(...p.map((q) => q[0])) > x0 && Math.min(...p.map((q) => q[0])) < x0 + 32 && Math.max(...p.map((q) => q[1])) > y0 && Math.min(...p.map((q) => q[1])) < y0 + 30); 
  // The bars of the crossings, as wide and as white as the ones that were drawn before
  const bars = zebraBars(true).filter(([x1, y1, x2, y2]) => Math.max(x1, x2) > x0 - 1 && Math.min(x1, x2) < x0 + 33 && Math.max(y1, y2) > y0 - 1 && Math.min(y1, y2) < y0 + 31);
  const paved = [...PAVED.slice(2), ...PAVES, ...CENTRE_PARKINGS.slice(4).map((p) => p.map(([x, y]): Pt => [x, y > -288 ? y + 1.6 : y]))].filter((p) => Math.max(...p.map((q) => q[0])) > x0 && Math.min(...p.map((q) => q[0])) < x0 + 32 && Math.max(...p.map((q) => q[1])) > y0 && Math.min(...p.map((q) => q[1])) < y0 + 30);
  if (!here.length && !yards.length && !paved.length && !block && !bars.length) continue;
  const mine = !BARS || AT.some(([x, y]) => x >= x0 && x < x0 + 32 && y >= y0 && y < y0 + 30); if (!mine && (ONLY || !bars.length)) continue;
  const file = `${A}/ground-${i}-${j}.webp`, cv = createCanvas(1024, 960), c = cv.getContext('2d'); c.drawImage(await loadImage(file), 0, 0); const im = c.getImageData(0, 0, 1024, 960), d = im.data; let touched = false;
  if (mine) for (let y = 0; y < 960; y++) for (let x = 0; x < 1024; x++) {
    const X = x0 + x / P, Y = y0 + y / P, t = tiles[Math.floor((j * 30 + y / P) * S) * W * S + Math.floor((i * 32 + x / P) * S)], s = patch.get(t);
    if (!s || !again(X, Y, t) && !((t === 3 || t === 4) && paved.some((p) => inside(X, Y, p))) && !(t === 1 && yards.some((p) => inside(X, Y, p))) && !here.some((q) => { if (q.t !== t) return false; const u = q.c[0] - q.a[0], v = q.c[1] - q.a[1], k = Math.max(0, Math.min(1, ((X - q.a[0]) * u + (Y - q.a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(q.a[0] + u * k - X, q.a[1] + v * k - Y) <= q.w / 2; })) continue;
    const o = (y * 1024 + x) * 4, k = (fold(Math.floor((j * 30) * P) + y) * 96 + fold(i * 1024 + x)) * 4; if (rubber(X, Y)) { d[o] = 116; d[o + 1] = 64; d[o + 2] = 58; } else { d[o] = s[k]; d[o + 1] = s[k + 1]; d[o + 2] = s[k + 2]; } touched = true;
  }
  if (!touched && !bars.length) continue; c.putImageData(im, 0, 0); c.strokeStyle = '#f4f4f0'; c.lineWidth = 0.48 * P; for (const [x1, y1, x2, y2] of bars) { c.beginPath(); c.moveTo((x1 - x0) * P, (y1 - y0) * P); c.lineTo((x2 - x0) * P, (y2 - y0) * P); c.stroke(); }
  const fill = (p: Pt[], color: string, up = 0, line = '') => { c.beginPath(); for (const [x, y] of p) c.lineTo((x - x0) * P, (y - y0) * P - up); c.closePath(); c.fillStyle = color; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 3; c.stroke(); } };
  if (mine) for (const [style, , p, id] of PAINTED) { fill(p, 'rgb(173,171,165)'); const l = lookOf(id, style, p), h = (3.4 + Math.min(l.floors - 1, 5) * 1.3) * 0.84, base = clip.intersection([p], [p.map(([x, y]): Pt => [x, y + h])]).map((q) => q[0].slice(0, -1) as Pt[])[0] ?? p; fill(base.map(([x, y]) => [x + 0.8, y + 0.5]), 'rgba(20,18,40,.28)'); for (let u = 0; u <= h * P; u += 2) fill(base, l.wall, u); fill(base, l.tiles, h * P, '#3a3336'); }
  writeFileSync(file, await cv.encode('webp', 84)); m.drawImage(cv, i * 64, j * 60, 64, 60); b.drawImage(cv, i * 160, j * 150, 160, 150); made++;
}
writeFileSync(`${A}/mini.webp`, await mini.encode('webp', 90)); writeFileSync(`${A}/atlas.webp`, await big.encode('webp', 80)); console.log(made, 'pieces');
