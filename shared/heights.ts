/**
 * How high the ground is, in metres above the floor of Prolet. The town rises to the east and north: ул. АСНОМ beside
 * Тошо Комерц climbs seven metres in thirty. Real terrain from art/heights.ts, made level around Prolet itself.
 */
import { MAK, makLocal } from './paunov-east.js';
import { GRID, HEIGHTS } from './heights-data.js';
import { dug } from './pit.js';
import { DEEP, FLOOR, FRONT, into, rise as indoors } from './station.js';
import { hillAt, up } from './ponikva.js';
import { hubFloor } from './greenhub.js';
import { gymFloor } from './gym.js';
import { homeFloor } from './homes.js';
import { gallery, tread } from './steps.js';
import { OX, OY } from './world.js';

/**
 * The satellites see hills but no streets, so the streets that were looked at from the ground are set here: x, y, height,
 * then how far to either side it is that high and over how many metres it goes back to the terrain. Later ones win.
 * 'less': the ground keeps its shape there and is that much lower.
 * Measured on the pictures of June 2026 (art/town-notes.md): Тодосија Паунов is level, ул. АСНОМ starts right at the crossing.
 */
export const WAYS: [[number, number, number][], number, number, 'less'?][] = [
  // The river north of the centre with the two streets beside it, up to the mosque: the satellites see roofs and crowns, it falls evenly
  [[[-181, -1050, 15.2], [-182, -985, 13.4], [-182, -930, 12], [-187, -870, 11.2], [-197, -805, 10.6], [-220, -745, 10], [-190, -697, 9.4], [-150, -655, 8.6], [-138, -620, 7.9], [-150, -585, 7.2], [-172, -540, 6.4], [-189, -495, 5.6], [-190, -455, 5], [-168, -415, 4.4], [-143, -371, 3.7]], 30, 40],
  [[[-112, -623, 8.1], [-55, -622, 10]], 9, 34], [[[-105, -640, 8.5], [-70, -638, 9.6]], 13, 46], // Градски плоштад
  // ул. Димитар Влахов is level from InnoVerse to its roundabout; the satellites laid it across the foot of the hill. North of it the lane goes up to ул. Браќа Ставреви
  [[[-234, -230, 5.2], [-236, -294, 7.2]], 9, 45], [[[-234, -144, 3.5], [-234, -230, 5.2]], 9, 90],
  [[[-234, -144, 3.5], [-247, -113, 3.4], [-284, -70, 3.3], [-304.9, -36.1, 3.2], [-315.6, -6.1, 3.1], [-333.2, 45, 3], [-337, 76, 2.8]], 16, 100],
  // South of the boulevard and behind the police station the satellites took blocks and trees for a hill of two metres: it is flat
  [[[-20, 112, -1.7], [50, 112, -1.15], [80, 122, -0.85], [130, 170, -0.45], [168, 208, -0.6]], 24, 18],
  [[[-137, 132.5, -1.75], [-120, 132.5, -1.75]], 15, 9], // the football pitch of the schools is level
  [[[-66, 79, -1.98], [-30, 74, -1.75], [10, 74, -1.5], [50, 74, -1.3], [71, 74, -1.15], [84, 80, -1], [106, 96, -0.6], [150, 143, 0], [200, 197, 0.6]], 13, 24],
  // Кеј на Револуцијата and the park beside it are level. The satellites took the hill behind the houses for the street, up to
  // eight metres too high: the hill comes down by that much, then the park with the river, the other bank, the bridge and the street
  [[[90, -188, 0], [80, -206, 1], [70, -223, 2.7], [65, -232, 3.3], [60, -240, 4.0], [55, -249, 4.5], [50, -258, 5.3], [45, -266, 5.8], [35, -284, 7.2], [20, -310, 8.7], [2, -342, 8.5], [-20, -379, 5], [-40, -413, 1.5], [-60, -448, 0]], 80, 45, 'less'],
  [[[-41, -199, 0.8], [-72, -254, 2.4], [-88, -284, 3]], 28, 26],
  // The car park between Маршал Тито and the shopping centre is level, from the shops to the street; the satellites leaned it against the tower
  [[[-110, -156, 2.5], [-100, -156, 2.5]], 7, 20], [[[-101, -180, 2.45], [-102, -205, 2.45], [-104, -231, 2.45]], 14.5, 12],
  // The lane for people from the car park up to the square, and beside it the level way to the gallery of the arcade
  [[[-141, -167.5, 4.38], [-148, -167, 4.5]], 2, 5], [[[-98, -162, 2.35], [-106, -162, 2.45], [-142.6, -162, 3.6], [-151, -162, 4.5], [-156, -162, 4.5]], 3, 3],
  [[[-65, -126, 1.5], [-74, -155, 2.1], [-79.5, -190, 2.45], [-89, -230, 2.45], [-98, -255, 2.6], [-112, -282, 3.2], [-121, -295, 3.5], [-133, -312, 3.8], [-141, -327, 3.9], [-164, -364, 4.1]], 8, 24], // Маршал Тито; along the car park it lies two metres below the gallery of the arcade, as in three pictures of June 2026
  [[[-122, -246, 3.4], [-111, -246, 3.4]], 4.6, 4], [[[-117, -256, 3.3], [-106, -254.5, 2.8]], 3.5, 4], [[[-130, -287, 3.75], [-121, -284, 3.7], [-119.5, -262, 3.5]], 2.5, 5], [[[-149, -246.7, 3.4], [-120, -246.7, 3.4]], 2.5, 4], // the pavement with the painted stairs, and the covered way: level, then up to the square at its far end
  [[[-121, -295, 3.5], [-134, -295, 3.75], [-150, -294, 3.85], [-163, -293, 3.95], [-180, -295, 4.3]], 7, 9], [[[-163.5, -291, 3.9], [-163.5, -272, 4], [-152.5, -259.5, 4.05]], 2.5, 8], // Димитар Влахов along the mall is level with the crossing and the square
  [[[-76, -297, 3.2], [-70, -308, 3.4], [-69, -320, 4], [-68, -332, 4.9], [-66, -362, 7.4]], 12, 26], [[[-76, -297, 3.2], [-121, -295, 3.5]], 8, 14], // Браќа Ставреви, the bridge: level with both banks
  [[[-122, -371, 3.8], [-114, -357, 4], [-91, -319, 3.6], [-76, -297, 3.2]], 7, 10],
  [[[-76, -297, 3.2], [-58, -265, 3], [-36, -227, 1.8], [-12, -186, 0.6], [7, -155, 0.5], [24, -126, 0.5], [30, -116, 0.42], [32, -105, 0.38], [38, -75, 0.3], [46, -41, 0.24], [53, -9, 0.18], [58, 10, 0], [64, 28, -0.35], [67, 40, -0.7], [66, 57, -1.2]], 9, 20],
  [[[30, -116.7, 0.42], [34, -117, 0.55], [38, -117.2, 1.3], [44, -117.5, 2.75], [52, -117.9, 4.8], [60, -118.3, 6.8], [66, -118.6, 7.9], [74, -119, 8.9], [94, -120, 10.45]], 5, 13],
  // Behind the police station: car parks and yards that are level, then the street itself. The satellites see it run along the
  // foot of the hill, up at the school of Малина Поп Иванова, down behind Autowelt, up again to the last school
  [[[176, 222, -0.2], [205, 236, 0.4], [224, 246, 0.8]], 11, 12], [[[190, 270, 0.2], [240, 280, 0.6], [300, 300, 1]], 9, 14], // Жито, the railway station
  [[[593, 348, 3.2], [628, 359, 2.3], [685, 372, 0.7], [716, 383, -0.8], [731, 406, -1.4], [720, 422, -1.5], [666, 418, -1.1], [589, 410, -0.4], [501, 400, 0.6], [460, 402, 0.8]], 7, 14], [[[520, 445, -0.2], [640, 448, -0.8], [690, 446, -1.2]], 20, 16], // to the rice factory
  [[[908, 131, 6.6], [945, 131, 6.5]], 17, 10], [[[970, 126, 5.6], [1004, 126, 5.6]], 6, 9], [[[971, 134, 5.35], [1004, 134, 5.35]], 5, 9], [[[973, 152, 5.3], [1004, 152, 5.3]], 13.5, 7], [[[1035, 140, 6], [1075, 145, 6.3]], 12, 12], [[[1225, 152, 5.3], [1282, 158, 5.2]], 12, 12],
  [[[1416, 137, 5.2], [1500, 140, 1.8]], 12, 12],
  [[[2000, 130, 7.4], [2130, 125, 8.8], [2205, 85, 8.8]], 24, 26],
  [[[150, 143, 0], [200, 197, 0.6], [249, 254, 1.2], [318, 287, 1.9], [409, 306, 2.3], [488, 324, 2.6], [557, 328, 3.5], [623, 285, 5.8], [689, 239, 7.2], [770, 182, 7.7], [855, 121, 6.7], [911, 95, 6.5], [995, 104.5, 6.4], [1086, 117, 7], [1165, 127, 6.6], [1246, 138, 5.9], [1325, 149, 6.2], [1396, 159, 5.4], [1436, 163, 3.8], [1475, 168, 2], [1515, 172, 0.8], [1555, 177, 0], [1595, 182, -0.3], [1634, 187, 0.1], [1714, 196, 1.7], [1781, 204, 3.3], [1860, 214, 5.2], [1912, 221, 5.9], [1985, 226, 6.3], [2061, 213, 7.1], [2135, 183, 8], [2204, 143, 7.8], [2348, 57, 7.7], [2383.3, 34.6, 7.7], [2408, 14, 7.7]], 14, 20],
];

/** The table the game reads: a spot every CELL metres, in map coordinates. The 3D view gives the same one to the graphics card. */
export const CELL = 4, SIDE = (GRID.n - 5) * 4 + 1, ROWS = (GRID.m - 5) * 4 + 1, FROM = { x: OX + GRID.x + GRID.step, y: OY + GRID.y + GRID.step };
export const ground = (() => {
  const raw = Uint8Array.from(atob(HEIGHTS), (c) => c.charCodeAt(0)), cm = new Int16Array(raw.buffer), out = new Float32Array(SIDE * ROWS), k = GRID.step / CELL, { n, m } = GRID;
  // A smooth surface through the rough table: cubic B-splines
  const w = Array.from({ length: k }, (_, i) => { const t = i / k; return [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]; });
  const boxes = WAYS.map(([p, half, fade]) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), r = half + fade; return [Math.min(...xs) - r, Math.max(...xs) + r, Math.min(...ys) - r, Math.max(...ys) + r]; });
  // This runs before anything shows: a column at a time first, then along the row, and only the ways that cross it
  const line = new Float64Array(n);
  for (let j = 0; j < ROWS; j++) {
    const b = Math.floor(j / k), v = w[j % k], y = FROM.y + j * CELL - OY, here: number[] = []; for (let r = 0; r < boxes.length; r++) if (y >= boxes[r][2] && y <= boxes[r][3]) here.push(r);
    for (let c = 0; c < n; c++) { let h = 0; for (let q = 0; q < 4; q++) h += v[q] * cm[Math.min(m - 1, b + q) * n + c]; line[c] = h / 100; }
  for (let i = 0; i < SIDE; i++) {
    const a = Math.floor(i / k), u = w[i % k], x = FROM.x + i * CELL - OX; let h = 0; for (let p = 0; p < 4; p++) h += u[p] * line[Math.min(n - 1, a + p)];
    for (let r = 0; r < here.length; r++) {
      const box = boxes[here[r]]; if (x < box[0] || x > box[1]) continue; const [p, half, fade, less] = WAYS[here[r]];
      let near = 1e18, up = 0;
      for (let k = 1; k < p.length; k++) { const A = p[k - 1], B = p[k], ex = B[0] - A[0], ey = B[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * ex + (y - A[1]) * ey) / (ex * ex + ey * ey))), dx = A[0] + ex * t - x, dy = A[1] + ey * t - y, d = dx * dx + dy * dy; if (d < near) { near = d; up = A[2] + (B[2] - A[2]) * t; } }
      const t = Math.max(0, Math.min(1, 1 - (Math.sqrt(near) - half) / fade)); h += (less ? -up : up - h) * t * t * (3 - 2 * t);
    }
    // Surveyed raised frontage. Leave a whole grid cell between changed vertices
    // and the wall, both endpoints and the road. Shared by physics and GPU terrain.
    if (x > 1200 && x < 1390 && y > 88 && y < 151) {
      const { s, across } = makLocal(x,y);
      const edge = Math.min(s-MAK.from, 376-s, MAK.wall-across, across+37);
      h += 1.65 * Math.max(0,Math.min(1,(edge-5)/4));
    }
    if (x > 260) { out[j * SIDE + i] = h; continue; } // far from Prolet and the station
    const d = Math.hypot(Math.max(-6 - x, 0, x - 33), Math.max(-11 - y, 0, y - 15)), s = Math.max(0, Math.min(1, (d - 6) / 22));
    // The police station has one floor, so its plot is level too
    const [c, e] = into(x, y), g = Math.max(0, Math.min(1, (Math.hypot(Math.max(-c, 0, c - FRONT), Math.max(-e, 0, e - DEEP)) - 5.7) / 9)), q = g * g * (3 - 2 * g);
    out[j * SIDE + i] = FLOOR * (1 - q) + h * s * s * (3 - 2 * s) * q;
  } }
  return out;
})();
/** Metres above the floor of Prolet at a spot of the map; beyond the table it goes on level. */
export function heightAt(x: number, y: number) {
  if (up(x)) return hillAt(x, y);
  const u = Math.max(0, Math.min(SIDE - 1.001, (x - FROM.x) / CELL)), v = Math.max(0, Math.min(ROWS - 1.001, (y - FROM.y) / CELL)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * SIDE + i;
  return dug(x, y, (ground[k] * (1 - a) + ground[k + 1] * a) * (1 - b) + (ground[k + SIDE] * (1 - a) + ground[k + SIDE + 1] * a) * b);
}
/** How far above that ground one stands: in the police station, or on the stairs beside the exchange office. */
export function rise(x: number, y: number) { if (up(x)) return 0; const q = gallery(x - OX, y - OY); if (q !== null) return Math.max(0, q - heightAt(x, y)); const t = tread(x - OX, y - OY) ?? gymFloor(x, y) ?? hubFloor(x, y) ?? homeFloor(x, y); return t === null ? indoors(x, y) : t - heightAt(x, y); }
/** How steep it is that way: 0.1 climbs one metre in ten. dx, dy: any length. */
export function slope(x: number, y: number, dx: number, dy: number) {
  const l = Math.hypot(dx, dy); if (!l) return 0;
  const ex = (dx / l) * 1.5, ey = (dy / l) * 1.5; return (heightAt(x + ex, y + ey) - heightAt(x - ex, y - ey)) / 3;
}
/** How much slower legs get uphill, and a little faster downhill: Tobler's measurements of hikers. */
export const legs = (grade: number) => Math.min(1.08, Math.exp(-3.5 * (Math.abs(grade + 0.05) - 0.05)));
