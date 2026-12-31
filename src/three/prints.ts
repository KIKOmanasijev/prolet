/** Everything printed, painted or tiled inside Prolet. All drawn here; only the idea of each comes from the real place. */
import * as THREE from 'three';
import { drawn } from './assets.js';

type C = CanvasRenderingContext2D;
/** The same dice for everybody. */
const dice = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
const tiling = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const ring = (c: C, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };

/** Lace pressed into wet plaster: rings of petals and dots. */
function lace(c: C, x: number, y: number, r: number) {
  for (const [k, n] of [[1, 28], [0.8, 22], [0.58, 16], [0.36, 10]]) {
    ring(c, x, y, r * k);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = r * (k - 0.1); c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.07, r * 0.035, a, 0, 7); c.stroke(); }
  }
  ring(c, x, y, r * 0.12);
}
function net(c: C, x0: number, y0: number, w: number, h: number) {
  const a = 34, b = 46;
  for (let j = 0; j * b < h; j++) for (let i = 0; i * a * 2 < w; i++) {
    const x = x0 + i * a * 2 + (j % 2 ? a : 0), y = y0 + j * b;
    c.beginPath(); c.moveTo(x, y - b); c.quadraticCurveTo(x + a * 0.9, y - b * 0.4, x + a, y); c.quadraticCurveTo(x + a * 0.9, y + b * 0.4, x, y + b); c.stroke();
    c.beginPath(); c.moveTo(x, y - b); c.quadraticCurveTo(x - a * 0.9, y - b * 0.4, x - a, y); c.quadraticCurveTo(x - a * 0.9, y + b * 0.4, x, y + b); c.stroke();
  }
}
/** The off-white walls and pillars: netting and lace in relief, with blue and red showing through. 2 m each way. */
export function relief() {
  const S = 1024;
  const lines = (c: C, dark: string, w: number) => { c.strokeStyle = dark; c.lineWidth = w; c.save(); c.beginPath(); c.rect(0, 60, 560, 420); c.rect(430, 560, 594, 400); c.clip(); net(c, 0, 0, S + 80, S + 80); c.restore(); lace(c, 790, 260, 170); lace(c, 210, 760, 190); lace(c, 640, 540, 90); lace(c, 980, 900, 70); };
  const map = drawn(S, S, (c) => {
    const r = dice(7); c.fillStyle = '#e6e0d1'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,252,242' : '178,168,148'},${0.05 + r() * 0.1})`; c.beginPath(); c.ellipse(r() * S, r() * S, 10 + r() * 50, 5 + r() * 18, r() * 3, 0, 7); c.fill(); }
    lines(c, 'rgba(120,110,94,.42)', 3);
    for (let i = 0; i < 58; i++) { // where the paint came off, in patches that run downwards
      const x = r() * S, y = r() * S; c.fillStyle = ['#6f86ad', '#8ea3c0', '#6f86ad', '#b5423a', '#8d949c'][Math.floor(r() * 5)]; c.globalAlpha = 0.55 + r() * 0.35;
      for (let k = 0; k < 7; k++) { c.beginPath(); c.ellipse(x + (r() - 0.5) * 26, y + k * 9 + r() * 8, 2 + r() * 8, 3 + r() * 9, r() * 3, 0, 7); c.fill(); }
    } c.globalAlpha = 1;
  });
  const bumps = drawn(S, S, (c) => { c.fillStyle = '#777'; c.fillRect(0, 0, S, S); const r = dice(3); for (let i = 0; i < 700; i++) { const v = r() < 0.5 ? 150 : 90; c.fillStyle = `rgba(${v},${v},${v},.25)`; c.beginPath(); c.ellipse(r() * S, r() * S, 4 + r() * 24, 3 + r() * 9, r() * 3, 0, 7); c.fill(); } lines(c, '#fff', 5); }, false);
  return { map: tiling(map), bumpMap: tiling(bumps) };
}
/** Patchwork under the ceiling: shards of dotted cloth with white seams. */
export const patchwork = () => drawn(1024, 512, (c) => {
  const r = dice(21), tones = ['#c39a5f', '#b0803f', '#6f8f86', '#4f7378', '#8a7a5a', '#a5553a', '#d0b17c', '#7f8a6c', '#5d4a3a'], W = 8, H = 4, P: [number, number][][] = [];
  for (let j = 0; j <= H; j++) { P.push([]); for (let i = 0; i <= W; i++) P[j].push([(i + (i % W ? (r() - 0.5) * 1.1 : 0)) * 128, (j + (j % H ? (r() - 0.5) * 1.1 : 0)) * 128]); }
  const shard = (p: [number, number][]) => { c.fillStyle = tones[Math.floor(r() * tones.length)]; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.lineWidth = 7; c.strokeStyle = '#eee6d4'; c.stroke(); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const [a, b, d, e] = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]], k = r(); if (k < 0.4) { shard([a, b, d]); shard([a, d, e]); } else if (k < 0.7) { shard([a, b, e]); shard([b, d, e]); } else shard([a, b, d, e]); }
  c.fillStyle = 'rgba(245,235,210,.4)'; for (let y = 6; y < 512; y += 11) for (let x = 6 + (y % 2) * 5; x < 1024; x += 11) c.fillRect(x, y, 3, 3);
});
/** Concrete-look floor tiles of 60 cm; 2.4 m each way. */
export const slabs = () => tiling(drawn(1024, 1024, (c) => {
  const r = dice(5), n = 4, s = 256;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 92 + r() * 16; c.fillStyle = `rgb(${v},${v - 2},${v - 5})`; c.fillRect(i * s, j * s, s, s); c.save(); c.beginPath(); c.rect(i * s, j * s, s, s); c.clip(); for (let k = 0; k < 90; k++) { const u = r() < 0.5 ? 140 : 58; c.fillStyle = `rgba(${u},${u - 2},${u - 6},${0.03 + r() * 0.07})`; c.beginPath(); c.ellipse(i * s + r() * s, j * s + r() * s, 8 + r() * 60, 5 + r() * 26, r() * 3, 0, 7); c.fill(); } c.restore(); }
  c.fillStyle = '#4b4946'; for (let k = 0; k < n; k++) { c.fillRect(k * s - 2, 0, 4, 1024); c.fillRect(0, k * s - 2, 1024, 4); }
}));
/** Worn blue-grey patterned tiles around the first two tables; 1.2 m each way. */
export const oldTiles = () => tiling(drawn(1024, 1024, (c) => {
  const r = dice(11); c.fillStyle = '#c6c8c6'; c.fillRect(0, 0, 1024, 1024);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 256 + 128, y = j * 256 + 128, v = Math.floor(r() * 3), t = 190 + r() * 26; c.fillStyle = `rgb(${t},${t + 2},${t + 1})`; c.fillRect(i * 256, j * 256, 256, 256); c.strokeStyle = c.fillStyle = ['#7f93a6', '#8b97a0', '#6f869c'][v]; c.lineWidth = 7;
    if (v === 0) { lace(c, x, y, 104); } else for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; c.beginPath(); c.ellipse(x + Math.cos(a) * 62, y + Math.sin(a) * 62, 42, v === 1 ? 17 : 10, a, 0, 7); v === 1 ? c.fill() : c.stroke(); }
    for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { c.beginPath(); c.arc((i + p) * 256, (j + q) * 256, 34, 0, 7); c.stroke(); }
    c.fillStyle = 'rgba(206,208,206,.5)'; for (let k = 0; k < 40; k++) { c.beginPath(); c.ellipse(i * 256 + r() * 256, j * 256 + r() * 256, 6 + r() * 30, 4 + r() * 14, r() * 3, 0, 7); c.fill(); } }
  c.fillStyle = '#7d7f7e'; for (let k = 0; k < 4; k++) { c.fillRect(k * 256 - 2, 0, 5, 1024); c.fillRect(0, k * 256 - 2, 1024, 5); }
}));
/** Chips of stone in the floor where people smoke; 1.5 m each way. */
export const terrazzo = () => tiling(drawn(512, 512, (c) => {
  const r = dice(9); c.fillStyle = '#c9c6bd'; c.fillRect(0, 0, 512, 512); for (let k = 0; k < 1500; k++) { c.fillStyle = ['#8d8a82', '#eae7de', '#5d5b57', '#b39c80', '#a5a29a'][Math.floor(r() * 5)]; c.beginPath(); c.ellipse(r() * 512, r() * 512, 2 + r() * 5, 1 + r() * 4, r() * 3, 0, 7); c.fill(); }
}));
/** Thick clear nylon: milky, with streaks and creases that catch the light. */
export const nylon = () => tiling(drawn(512, 512, (c) => {
  const r = dice(13); c.fillStyle = 'rgba(226,234,236,.17)'; c.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 46; k++) { const x = r() * 512, w = 3 + r() * 26, g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${0.06 + r() * 0.2})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, 0, w, 512); }
  c.strokeStyle = 'rgba(255,255,255,.3)'; for (let k = 0; k < 22; k++) { const x = r() * 512, y = r() * 512; c.lineWidth = 0.8 + r() * 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - 0.5) * 120, y + 60, x + (r() - 0.5) * 140, y + 60 + r() * 150); c.stroke(); }
}));
/** Shapes and lines on cream, in the spirit of the 1920s. */
export const abstract = () => drawn(384, 480, (c) => {
  c.fillStyle = '#ead9ae'; c.fillRect(0, 0, 384, 480); c.translate(192, 236);
  const tri = (f: string, ...p: number[]) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
  tri('#d9722c', 20, -40, 128, 26, 30, 70); tri('#c23b2c', -110, 30, -20, -20, -50, 96); tri('#e2b23c', -70, -92, 24, -60, -36, 6); tri('#2b4a86', -20, -120, 44, -134, 34, -62); tri('#1d1b1a', -8, 60, 46, 30, 26, 170); tri('#8d9a86', -96, 84, -10, 60, -40, 140);
  for (const [x, y, r, f] of [[0, -20, 46, '#2f5a94'], [8, -26, 24, '#d8432f'], [70, -88, 22, '#1d1b1a'], [72, -90, 11, '#e8c04a'], [-84, -36, 16, '#1d1b1a'], [60, 104, 20, '#5a86a0']] as const) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.strokeStyle = '#1d1b1a'; for (const [a, b, d, e, w] of [[-140, 150, 120, -170, 7], [-120, -140, 130, 150, 4], [-60, 190, 60, -190, 3], [-150, 20, 150, -30, 3], [-20, -190, 90, 180, 2], [-130, 90, 40, 190, 5]]) { c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
  for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#1d1b1a' : '#f4ead0'; c.fillRect(-130 + k * 13, -160, 13, 13); c.fillRect(84, 60 + k * 11, 24, 11); }
  c.lineWidth = 4; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(-40, 40, 60 + k * 11, 2.2, 3.7); c.stroke(); }
});
/** A face out of paint: black strokes over splashes of colour. */
export const graffiti = () => drawn(384, 480, (c) => {
  const r = dice(17), tones = ['#d43c2e', '#2f7fb0', '#e6a42c', '#3f8f6a', '#e86f9a', '#f0ede4']; c.fillStyle = '#cfd3cf'; c.fillRect(0, 0, 384, 480);
  for (let k = 0; k < 90; k++) { c.fillStyle = tones[Math.floor(r() * 6)]; c.globalAlpha = 0.5 + r() * 0.5; const x = r() * 384, y = r() ** 0.7 * 480; c.beginPath(); c.ellipse(x, y, 8 + r() * 46, 5 + r() * 26, r() * 3, 0, 7); c.fill(); c.fillRect(x, y, 3, 20 + r() * 80); } c.globalAlpha = 1;
  c.fillStyle = '#f2ead9'; c.beginPath(); c.ellipse(200, 220, 82, 112, 0.15, 0, 7); c.fill(); c.fillRect(168, 310, 70, 90);
  c.fillStyle = '#17171a'; c.beginPath(); c.moveTo(96, 250); c.bezierCurveTo(70, 60, 300, 20, 304, 210); c.bezierCurveTo(270, 130, 200, 130, 150, 150); c.bezierCurveTo(130, 190, 140, 300, 96, 330); c.fill();
  c.lineWidth = 8; c.strokeStyle = '#17171a'; for (const x of [166, 238]) { c.beginPath(); c.arc(x, 214, 17, 3.4, 6); c.stroke(); c.beginPath(); c.arc(x, 216, 7, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 24, 186); c.quadraticCurveTo(x, 172, x + 24, 186); c.stroke(); }
  c.beginPath(); c.moveTo(204, 220); c.lineTo(196, 262); c.lineTo(212, 264); c.stroke(); c.fillStyle = '#c8322c'; c.beginPath(); c.ellipse(204, 292, 26, 11, 0, 0, 7); c.fill();
});
/** An old-fashioned advertisement for gin. */
export const poster = () => drawn(512, 704, (c) => {
  c.fillStyle = '#7d2f2c'; c.fillRect(0, 0, 512, 704); c.fillStyle = '#d9cdb4'; c.fillRect(38, 38, 436, 628); const r = dice(4);
  for (let k = 0; k < 60; k++) { const a = k < 30, x = a ? 20 + r() * 60 : 432 + r() * 60, y = r() * 704; c.fillStyle = ['#b8342f', '#93312c', '#5d6b4c'][k % 3]; c.beginPath(); for (let p = 0; p < 5; p++) c.ellipse(x + Math.cos(p * 1.26) * 12, y + Math.sin(p * 1.26) * 12, 11, 8, p, 0, 7); c.fill(); }
  c.fillStyle = '#3a2824'; c.textAlign = 'center'; c.font = '700 34px Georgia, serif'; c.fillText('ГОСПОДСКИ', 256, 96); c.font = '900 82px Georgia, serif'; c.fillText('ЏИН', 256, 172); c.font = 'italic 27px Georgia, serif'; c.fillText('за добра вечер', 256, 210); c.fillStyle = '#93312c'; c.fillRect(120, 226, 272, 4);
  for (const [x, s] of [[166, 1], [256, 1.16], [348, 1]] as const) { c.save(); c.translate(x, 470); c.scale(s, s); c.fillStyle = '#38302e'; c.beginPath(); c.moveTo(-52, 100); c.quadraticCurveTo(-48, -6, 0, -14); c.quadraticCurveTo(48, -6, 52, 100); c.fill(); c.fillStyle = '#e6d6bc'; c.beginPath(); c.ellipse(0, -56, 27, 35, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-14, -12); c.lineTo(14, -12); c.lineTo(0, 46); c.fill(); c.fillStyle = '#38302e'; c.fillRect(-40, -88, 80, 9); c.fillRect(-26, -128, 52, 42); c.beginPath(); c.ellipse(0, -40, 18, 6, 0, 0, 7); c.fill(); c.restore(); }
  c.fillStyle = '#3a2824'; c.font = '700 40px Georgia, serif'; c.fillText('КОЧАНИ', 256, 634);
});
/** Green hills for the television. */
export const hills = () => drawn(512, 288, (c) => {
  const s = c.createLinearGradient(0, 0, 0, 150); s.addColorStop(0, '#5fa8e0'); s.addColorStop(1, '#d8ecf2'); c.fillStyle = s; c.fillRect(0, 0, 512, 288);
  for (let k = 0; k < 6; k++) { c.fillStyle = ['#5f8f86', '#4f8a4c', '#63a53c', '#8cc23a', '#5fa02c', '#a5cf44'][k]; c.beginPath(); c.moveTo(0, 288); for (let x = 0; x <= 512; x += 8) c.lineTo(x, 96 + k * 30 + Math.sin(x / (46 + k * 13) + k * 2.1) * (20 - k)); c.lineTo(512, 288); c.fill(); }
  c.strokeStyle = 'rgba(40,90,20,.35)'; c.lineWidth = 3; for (let k = 0; k < 16; k++) { c.beginPath(); c.moveTo(k * 40 - 60, 288); c.quadraticCurveTo(k * 30 + 20, 220, k * 24 + 90, 206); c.stroke(); }
});
/** Words on a plate. */
export const words = (text: string, w: number, h: number, back: string, ink: string, font: string) => drawn(w, h, (c) => { c.fillStyle = back; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = font; const l = text.split('\n'); l.forEach((t, i) => c.fillText(t, w / 2, h * ((i + 0.5) / l.length) + h * 0.03, w * 0.92)); });
export const charger = () => drawn(256, 640, (c) => {
  c.fillStyle = '#f1f0ec'; c.fillRect(0, 0, 256, 640); c.fillStyle = '#1b1c20'; c.fillRect(24, 22, 150, 190); c.fillStyle = '#2f62d8'; c.fillRect(34, 34, 130, 120); c.fillStyle = '#bcd4ff'; c.fillRect(70, 58, 58, 72); for (let k = 0; k < 4; k++) { c.fillStyle = '#d5d6d6'; c.fillRect(186, 30 + k * 46, 48, 34); c.fillStyle = '#23262c'; c.fillRect(192, 44 + k * 46, 36, 6); }
  c.fillStyle = '#22242a'; c.font = '600 47px Arial, sans-serif'; ['CHARGE', 'YOUR', 'DEVICE.'].forEach((t, i) => c.fillText(t, 26, 330 + i * 58, 206)); 
});
/** Covers, price lists and flyers on one sheet: magazine, magazine, menu, plan, leaflet. */
export const papers = () => drawn(640, 160, (c) => {
  for (const [i, back, ink, text] of [[0, '#e9e4dc', '#8a2f3a', 'МОДА'], [1, '#1a1a1c', '#d9b24a', 'СТИЛ'], [2, '#efe6cf', '#5b4630', 'МЕНИ'], [3, '#f4f4f2', '#44617a', 'ИЗЛЕЗ'], [4, '#f3dfe4', '#b03048', 'НОВО']] as const) { c.fillStyle = back; c.fillRect(i * 128, 0, 128, 160); c.fillStyle = ink; c.font = '800 34px Arial, sans-serif'; c.textAlign = 'center'; c.fillText(text, i * 128 + 64, 40, 112); for (let k = 0; k < 6; k++) c.fillRect(i * 128 + 20, 64 + k * 14, 50 + ((k * 37 + i * 11) % 40), 4); }
});
/** Large stone-look wall tiles with light joints, 60 by 30 cm; 1.2 m each way. Tinted dark in the washroom. */
export const slate = () => tiling(drawn(1024, 1024, (c) => {
  const r = dice(23); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const v = 150 + r() * 16; c.save(); c.beginPath(); c.rect(i * 512, j * 256, 512, 256); c.clip(); c.fillStyle = `rgb(${v},${v},${v - 1})`; c.fillRect(i * 512, j * 256, 512, 256);
    for (let k = 0; k < 130; k++) { const d = r() < 0.5; c.fillStyle = d ? 'rgba(96,98,100,.07)' : 'rgba(214,214,210,.07)'; c.beginPath(); c.ellipse(i * 512 + r() * 512, j * 256 + r() * 256, 12 + r() * 90, 6 + r() * 34, (r() - 0.5) * 0.8, 0, 7); c.fill(); } c.restore(); }
  c.fillStyle = '#d9d8d2'; for (let k = 0; k < 2; k++) c.fillRect(k * 512 - 2, 0, 4, 1024); for (let k = 0; k < 4; k++) c.fillRect(0, k * 256 - 2, 1024, 4);
}));
/** Small patterned tiles in cream, brown and black, no two neighbours alike, 15 cm; 1.2 m each way. */
export const motifs = () => tiling(drawn(1024, 1024, (c) => {
  const r = dice(29), inks = ['#4a4038', '#6d5c4b', '#35302c', '#8a7763'], backs = ['#d8d0bf', '#c9bea8', '#e2dccd', '#b5a68e'];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const s = 128, v = Math.floor(r() * 7), dark = r() < 0.3; c.save(); c.translate(i * s + 64, j * s + 64); c.beginPath(); c.rect(-64, -64, s, s); c.clip();
    const a = inks[Math.floor(r() * 4)], b = backs[Math.floor(r() * 4)]; c.fillStyle = dark ? a : b; c.fillRect(-64, -64, s, s); c.fillStyle = c.strokeStyle = dark ? b : a; c.lineWidth = 5;
    if (v === 0) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { c.beginPath(); c.arc(x * 28, y * 28, 9, 0, 7); c.fill(); }
    else if (v === 1) for (let k = -5; k < 6; k++) { c.beginPath(); c.moveTo(k * 26 - 64, -64); c.lineTo(k * 26 + 64, 64); c.moveTo(k * 26 + 64, -64); c.lineTo(k * 26 - 64, 64); c.stroke(); }
    else if (v === 2) { for (let k = 0; k < 8; k++) { c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(0, -34, 10, 26, 0, 0, 7); c.fill(); } ring(c, 0, 0, 60); }
    else if (v === 3) for (let k = 1; k < 5; k++) c.strokeRect(-k * 14, -k * 14, k * 28, k * 28);
    else if (v === 4) for (const [x, y] of [[-64, -64], [64, -64], [-64, 64], [64, 64]]) for (const q of [24, 42, 60]) ring(c, x, y, q);
    else if (v === 5) for (let y = -2; y < 2; y++) for (let x = -2; x < 2; x++) { c.beginPath(); c.moveTo(x * 32, y * 32); c.lineTo(x * 32 + 32, y * 32); c.lineTo(x * 32, y * 32 + 32); c.fill(); }
    else { c.beginPath(); c.moveTo(0, -58); c.lineTo(58, 0); c.lineTo(0, 58); c.lineTo(-58, 0); c.fill(); c.fillStyle = dark ? a : b; c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill(); c.fillStyle = dark ? b : a; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); }
    c.restore(); }
  c.fillStyle = '#5b5249'; for (let k = 0; k < 8; k++) { c.fillRect(k * 128 - 2, 0, 4, 1024); c.fillRect(0, k * 128 - 2, 1024, 4); }
}));
/** Grey-brown veneer in upright strips, for doors; 1 m each way. */
export const walnut = () => tiling(drawn(512, 512, (c) => {
  const r = dice(37); for (let x = 0; x < 512;) { const w = 18 + r() * 46, v = r(); c.fillStyle = `rgb(${92 + v * 40},${78 + v * 35},${68 + v * 31})`; c.fillRect(x, 0, w + 1, 512); for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(${r() < 0.5 ? '50,38,32' : '170,150,134'},.16)`; c.fillRect(x + r() * w, 0, 1 + r() * 2, 512); } x += w; }
}));
/** Speckled yellow-grey granite; 60 cm each way. */
export const granite = () => tiling(drawn(512, 512, (c) => { const r = dice(41); c.fillStyle = '#b3a98c'; c.fillRect(0, 0, 512, 512); for (let k = 0; k < 5200; k++) { c.fillStyle = ['#8a8069', '#d3cbb0', '#4e483d', '#c0b594', '#2c2a26'][Math.floor(r() ** 1.3 * 5)]; c.beginPath(); c.ellipse(r() * 512, r() * 512, 1.5 + r() * 7, 1 + r() * 4, r() * 3, 0, 7); c.fill(); } }));
/** The round plate on the WC door: a bird with a hat. */
export const plate = () => drawn(128, 128, (c) => { c.fillStyle = '#d9cf9c'; c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill(); c.fillStyle = '#22201c'; c.beginPath(); c.ellipse(62, 74, 26, 17, 0.35, 0, 7); c.fill(); c.beginPath(); c.arc(80, 54, 12, 0, 7); c.fill(); c.fillRect(64, 40, 34, 5); c.fillRect(72, 26, 18, 16); c.beginPath(); c.moveTo(90, 52); c.lineTo(106, 58); c.lineTo(90, 60); c.fill(); c.fillRect(58, 88, 4, 18); c.fillRect(68, 88, 4, 18); });
/** Oiled oak: long quiet grain without joints; 1.6 m along the boards. */
export const contact = () => drawn(64,64,c=>{
  const g = c.createRadialGradient(32,32,8,32,32,32);
  g.addColorStop(0,'rgba(27,14,8,.82)'); g.addColorStop(.4,'rgba(27,14,8,.52)'); g.addColorStop(1,'rgba(27,14,8,0)');
  c.fillStyle=g; c.fillRect(0,0,64,64);
});
export const oak = () => { const S = 1024, grain = (c: C, base: string, a: number) => { const r = dice(31); c.fillStyle = base; c.fillRect(0, 0, S, S);
  for (let k = 0; k < 420; k++) { const y = r() * S, d = r() < 0.6, w = 0.6 + r() * 3.2, h = (r() - 0.5) * 16; c.strokeStyle = d ? `rgba(92,58,26,${a * (0.3 + r() * 0.7)})` : `rgba(255,226,176,${a * (0.3 + r() * 0.7)})`; c.lineWidth = w; for (const o of [-S, 0, S]) { c.beginPath(); c.moveTo(0, y + o); c.bezierCurveTo(S * 0.3, y + o + h, S * 0.7, y + o - h, S, y + o); c.stroke(); } }
  for (let k = 0; k < 9; k++) { const x = 120 + r() * 780, y = r() * S; for (let q = 1; q < 9; q++) { c.strokeStyle = `rgba(92,58,26,${a * 0.55})`; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, q * 15, q * 3.4, 0, 0, 7); c.stroke(); } }
  for (let k = 0; k < 2600; k++) { c.fillStyle = `rgba(74,44,18,${a * 0.6})`; c.fillRect(r() * S, r() * S, 6 + r() * 22, 1); } }; return tiling(drawn(S, S, (c) => grain(c, '#e2c79f', 0.32))); };
