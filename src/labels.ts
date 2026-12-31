/** Names, speech bubbles and hints, drawn over either picture of the town. */
import type { Ctx } from './canvas.js';
import type { Actor } from './render.js';
import { FONT } from './font.js';
import { handIcon } from './items.js';
import { medal } from './medals.js';
import { bankIcon, micIcon, mutedIcon } from './sprites.js';
import { LUCKY, MARRIED } from '../shared/wedding.js';

export { FONT };
export function label(c: Ctx, str: string, x: number, y: number, size: number, color: string) {
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `600 ${size}px ${FONT}`; c.lineJoin = 'round'; c.lineWidth = Math.max(3, size / 4);
  c.strokeStyle = '#16101c'; c.strokeText(str, x, y); c.fillStyle = color; c.fillText(str, x, y);
}
/** The sign of a verified account. */
function tickAt(c: Ctx, x: number, y: number, r: number) {
  c.beginPath(); c.arc(x, y, r + Math.max(1, r * 0.25), 0, Math.PI * 2); c.fillStyle = '#16101c'; c.fill(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = '#2f8fff'; c.fill();
  c.beginPath(); c.moveTo(x - r * 0.45, y + r * 0.02); c.lineTo(x - r * 0.1, y + r * 0.38); c.lineTo(x + r * 0.48, y - r * 0.32); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, r * 0.3); c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
/** The sign of the chief of a shift. */
function starAt(c: Ctx, x: number, y: number, r: number) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.46 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = Math.max(2, r * 0.55); c.strokeStyle = '#16101c'; c.stroke(); c.fillStyle = '#ffd45c'; c.fill();
}
/** The cup from last Friday in Пролет: gold for the quiz, with a red note for the best voice. */
function cupAt(c: Ctx, x: number, y: number, r: number, k: 1 | 2) {
  c.lineJoin = 'round'; const shape = () => { c.beginPath(); c.moveTo(x - r * 0.7, y - r); c.lineTo(x + r * 0.7, y - r); c.quadraticCurveTo(x + r * 0.62, y + r * 0.25, x + r * 0.16, y + r * 0.35); c.lineTo(x + r * 0.16, y + r * 0.7); c.lineTo(x + r * 0.55, y + r); c.lineTo(x - r * 0.55, y + r); c.lineTo(x - r * 0.16, y + r * 0.7); c.lineTo(x - r * 0.16, y + r * 0.35); c.quadraticCurveTo(x - r * 0.62, y + r * 0.25, x - r * 0.7, y - r); c.closePath(); }, ears = (w: number, s: string) => { c.lineWidth = w; c.strokeStyle = s; for (const d of [-1, 1]) { c.beginPath(); c.arc(x + d * r * 0.68, y - r * 0.5, r * 0.34, 0, Math.PI * 2); c.stroke(); } };
  ears(r * 0.7, '#16101c'); shape(); c.lineWidth = r * 0.5; c.strokeStyle = '#16101c'; c.stroke(); ears(r * 0.2, '#ffc93a'); shape(); c.fillStyle = '#ffc93a'; c.fill(); if (k === 2) { c.fillStyle = '#d2382f'; c.beginPath(); c.arc(x, y - r * 0.4, r * 0.3, 0, Math.PI * 2); c.fill(); }
}
/** Two rings for whoever is married, a flower for whoever caught the bouquet. */
function ringsAt(c: Ctx, x: number, y: number, r: number) { for (const [w, col] of [[r * 0.95, '#16101c'], [r * 0.42, '#ffd45c']] as const) { c.lineWidth = w; c.strokeStyle = col; for (const q of [-0.62, 0.62]) { c.beginPath(); c.arc(x + q * r, y, r, 0, Math.PI * 2); c.stroke(); } } }
function flowerAt(c: Ctx, x: number, y: number, r: number) { for (const [grow, col] of [[0.35, '#16101c'], [0, '#ff8fb6']] as const) { c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * (0.52 + grow), 0, Math.PI * 2); c.fill(); } } c.fillStyle = '#ffe07a'; c.beginPath(); c.arc(x, y, r * 0.42, 0, Math.PI * 2); c.fill(); }
/** Who sleeps is not here: a pale name, what that means, and z's that rise. */
function asleep(c: Ctx, a: Actor, x: number, y: number, size: number, k: number, time: number) {
  const top = y - size * 1.05, all = c.globalAlpha; label(c, a.name, x, top, size, '#c9d0ea'); const half = c.measureText(a.name).width / 2;
  if (a.verified) tickAt(c, x + half + 5.5 * k, top - size * 0.34, 3.4 * k);
  label(c, 'спие, не е тука', x, y, Math.round(size * 0.78), '#9fb4ff');
  for (let i = 0; i < 3; i++) { const u = (time / 2700 + i / 3) % 1; c.globalAlpha = all * Math.sin(Math.PI * u); label(c, 'Z', x + (4 + 13 * u + Math.sin(u * 7) * 2) * k, top - size - u * 17 * k, Math.round(size * (0.7 + 0.8 * u)), '#bfe0ff'); }
  c.globalAlpha = all;
}
/** A name with its microphone, battery and sound bars. */
export function nameTag(c: Ctx, a: Actor, x: number, y: number, size: number, k: number, mine: boolean, time: number) {
  if (a.asleep) return asleep(c, a, x, y, size, k, time);
  label(c, a.name, x, y, size, mine ? '#ffe57a' : a.npc ? '#9fe3ff' : '#ffffff');
  const half0 = c.measureText(a.name).width / 2; let end = half0;
  if (a.verified) { tickAt(c, x + end + 5.5 * k, y - size * 0.34, 3.4 * k); end += 8.5 * k; }
  if (a.chief) { starAt(c, x + end + 6.5 * k, y - size * 0.36, 4.6 * k); end += 11 * k; }
  if (a.trophy) { cupAt(c, x + end + 7 * k, y - size * 0.36, 4.4 * k, a.trophy); end += 13 * k; }
  if ((a.wed ?? 0) & MARRIED) { ringsAt(c, x + end + 7.5 * k, y - size * 0.34, 2.7 * k); end += 13 * k; }
  if ((a.wed ?? 0) & LUCKY) { flowerAt(c, x + end + 6 * k, y - size * 0.34, 3.9 * k); end += 11 * k; }
  if (a.atTable) { const im = a.muted ? mutedIcon() : micIcon(a.mic); c.drawImage(im, Math.round(x + end + 2 * k), Math.round(y - 6.5 * k), im.width * k * 0.75, im.height * k * 0.75); }
  if (a.bank) { const im = bankIcon(), h = 9 * k, w = (im.width / im.height) * h; c.drawImage(im, Math.round(x + end + (a.atTable ? 11 : 2) * k), Math.round(y - 7.5 * k), w, h); }
  if (a.raise === 0) { const im = handIcon(), h = 15 * k, w = (im.width / im.height) * h; c.drawImage(im, Math.round(x - w / 2 + Math.sin(time / 130) * 1.5 * k), Math.round(y - (a.bubble ? 34 : 24) * k), w, h); }
  if (a.badge) { const w = 15 * k, h = (a.badge.height / a.badge.width) * w; c.drawImage(a.badge, Math.round(x - w / 2), Math.round(y - (a.bubble ? 44 : 24) * k + Math.sin(time / 130) * 1.5 * k), w, h); }
  const m = a.level && !a.npc ? medal(a.level, a.founder, a.turn) : null, w = 13.5 * k; if (m) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(m, x - half0 - w - 1.5 * k, y - size * 0.36 - w / 2, w, w); }
  const half = half0 + (m ? w + 1 * k : 0);
  if (a.talking) for (let i = 0; i < 3; i++) {
    const bar = (2 + Math.abs(Math.sin(time / 90 + i * 1.7)) * 6) * k;
    c.fillStyle = '#16101c'; c.fillRect(x - half - (11 - i * 3) * k - k * 0.5, y - bar - k * 0.5, 3 * k, bar + k);
    c.fillStyle = '#6ff08a'; c.fillRect(x - half - (11 - i * 3) * k, y - bar, 2 * k, bar);
  }
}
export function bubble(c: Ctx, str: string, x: number, bottom: number, size: number, k: number) {
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `600 ${size}px ${FONT}`;
  const max = 110 * k, lines: string[] = [];
  let line = '';
  for (const word of str.split(/\s+/).flatMap((w) => w.match(/.{1,18}/gu) ?? [])) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width > max && line) { lines.push(line); line = word; } else line = next;
  }
  lines.push(line);
  if (lines.length > 4) { lines.length = 4; lines[3] += '…'; }
  const w = Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width))) + 10 * k, lh = size + k, h = lines.length * lh + 6 * k;
  const x0 = Math.round(x - w / 2), y0 = Math.round(bottom - h);
  c.fillStyle = '#16101c'; c.fillRect(x0 - k, y0, w + 2 * k, h); c.fillRect(x0, y0 - k, w, h + 2 * k); c.fillRect(x - 2 * k, y0 + h, 4 * k, 3 * k);
  c.fillStyle = '#fdf8ea'; c.fillRect(x0, y0, w, h); c.fillRect(x - k, y0 + h - k, 2 * k, 3 * k);
  c.fillStyle = '#d9ceb4'; c.fillRect(x0, y0 + h - k, w, k);
  c.fillStyle = '#2a1f2e';
  lines.forEach((l, i) => c.fillText(l, x, y0 + 3 * k + size * 0.85 + i * lh));
}
