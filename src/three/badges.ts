/** The badges of the makers, each drawn into a square of 100 around the middle. */
import { APP } from '../site.js';
import { lion } from './peugeot.js';
type C = CanvasRenderingContext2D;
const M = '#d9dde1', D = '#101215';
const ring = (c: C, x: number, y: number, rx: number, ry: number, w: number, s = M) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
const disc = (c: C, r: number, f: string) => { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = f; c.fill(); };
const lines = (c: C, p: number[][], w: number, s = M) => { c.strokeStyle = s; c.lineWidth = w; c.lineJoin = 'miter'; c.lineCap = 'butt'; for (const q of p) { c.beginPath(); for (let i = 0; i < q.length; i += 2) if (i) c.lineTo(q[i], q[i + 1]); else c.moveTo(q[i], q[i + 1]); c.stroke(); } };
const word = (c: C, t: string, size: number, f: string, y = 0, wide = 90) => { c.fillStyle = f; c.font = `800 ${size}px Arial, "Helvetica Neue", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, y, wide); };
/** wide: how much wider than high it is; round: the plate it sits on is a disc. */
type Badge = { wide: number; round: boolean; draw: (c: C) => void };
/** In the app every car carries the sign of the town: the makers did not give leave for theirs. */
const OURS: Badge = { wide: 1, round: true, draw: (c) => { disc(c, 50, M); disc(c, 45, '#2f7d38'); lines(c, [[-24, 26, -24, -26, 24, -26, 24, 26]], 13, '#f4f4f0'); } };
export const badgeOf = (id: string) => (APP ? OURS : BADGES[id]);
const BADGES: Record<string, Badge> = {
  vw: { wide: 1, round: true, draw: (c) => { disc(c, 50, '#1d2f57'); ring(c, 0, 0, 45, 45, 7); lines(c, [[-15, -41, 0, -8, 15, -41], [-34, -28, -15, 36, 0, 3, 15, 36, 34, -28]], 8.5); } },
  audi: { wide: 2.9, round: false, draw: (c) => { c.scale(1 / 2.9, 1); for (const k of [-1.5, -0.5, 0.5, 1.5]) ring(c, k * 62, 0, 40, 40, 11, '#e4e8eb'); } },
  bmw: { wide: 1, round: true, draw: (c) => { disc(c, 50, M); disc(c, 47, '#15171a'); for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 29, (k * Math.PI) / 2, ((k + 1) * Math.PI) / 2); c.closePath(); c.fillStyle = k % 2 ? '#f4f6f8' : '#2a7fc9'; c.fill(); } c.rotate(0); ring(c, 0, 0, 29, 29, 2.5); c.fillStyle = '#fff'; c.font = '800 17px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, a] of [['B', -0.62], ['M', 0], ['W', 0.62]] as const) { c.save(); c.rotate(a); c.fillText(t, 0, -38); c.restore(); } } },
  mercedes: { wide: 1, round: true, draw: (c) => { disc(c, 50, '#23272c'); ring(c, 0, 0, 45, 45, 7); c.fillStyle = '#e8ebee'; for (let k = 0; k < 3; k++) { c.save(); c.rotate((k * Math.PI * 2) / 3); c.beginPath(); c.moveTo(0, -44); c.lineTo(8, 4.6); c.lineTo(-8, 4.6); c.fill(); c.restore(); } } },
  opel: { wide: 1, round: true, draw: (c) => { disc(c, 50, D); ring(c, 0, 0, 42, 42, 9); c.fillStyle = M; c.beginPath(); c.moveTo(-50, 7); c.lineTo(8, 7); c.lineTo(-2, -7); c.lineTo(50, -7); c.lineTo(-8, -7); c.lineTo(50, -7); c.lineTo(-6, -8); c.lineTo(4, 8); c.closePath(); c.fill(); lines(c, [[-50, 6, 6, 6, -6, -6, 50, -6]], 9); } },
  skoda: { wide: 1, round: true, draw: (c) => { disc(c, 50, '#15181a'); ring(c, 0, 0, 45, 45, 8); disc(c, 37, '#e6eae8'); c.fillStyle = '#2f8b46'; c.beginPath(); c.moveTo(-28, 14); c.quadraticCurveTo(-22, -22, 14, -26); c.lineTo(28, -8); c.lineTo(8, -8); c.quadraticCurveTo(-8, 2, -8, 14); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-28, 14); c.lineTo(20, 14); c.lineTo(8, 26); c.lineTo(-20, 26); c.fill(); disc(c, 5, '#e6eae8'); } },
  peugeot: { wide: 1, round: false, draw: (c) => lion(c, 0, 2, 92) },
  renault: { wide: 0.8, round: false, draw: (c) => { c.scale(1.25, 1); lines(c, [[0, -44, 27, 0, 0, 44, -27, 0, 0, -44, 27, 0]], 13); lines(c, [[0, -20, 11, 0, 0, 20]], 4, '#8f969c'); } },
  citroen: { wide: 1.1, round: false, draw: (c) => lines(c, [[-42, 6, 0, -32, 42, 6], [-42, 40, 0, 2, 42, 40]], 15) },
  ford: { wide: 2.4, round: true, draw: (c) => { disc(c, 50, M); disc(c, 46, '#17388c'); c.scale(1 / 2.4, 1); c.fillStyle = '#fff'; c.font = 'italic 700 62px "Snell Roundhand", "Brush Script MT", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Ford', 0, 4, 170); } },
  fiat: { wide: 1, round: true, draw: (c) => { disc(c, 50, M); disc(c, 43, '#9d1523'); word(c, 'FIAT', 34, '#f4f4f4', 2, 70); } },
  yugo: { wide: 1, round: false, draw: (c) => { c.fillStyle = D; c.fillRect(-46, -46, 92, 92); lines(c, [[-34, -30, 24, -30, -24, 30, 34, 30]], 12); } },
  dacia: { wide: 1.7, round: false, draw: (c) => { c.fillStyle = '#aeb4b9'; c.beginPath(); c.moveTo(-48, -32); c.lineTo(48, -32); c.quadraticCurveTo(46, 24, 0, 42); c.quadraticCurveTo(-46, 24, -48, -32); c.fill(); word(c, 'DACIA', 30, '#20262b', -8, 76); } },
  alfa: { wide: 1, round: true, draw: (c) => { disc(c, 50, M); disc(c, 47, '#16305c'); ring(c, 0, 0, 31, 31, 3); c.save(); c.beginPath(); c.arc(0, 0, 29, 0, 7); c.clip(); c.fillStyle = '#f3f3ef'; c.fillRect(-30, -30, 30, 60); c.fillStyle = '#c3141f'; c.fillRect(-19, -30, 7, 60); c.fillRect(-30, -4, 30, 7); c.fillStyle = '#8fb7d6'; c.fillRect(0, -30, 30, 60); lines(c, [[14, 24, 7, 14, 21, 5, 7, -4, 19, -13, 11, -23]], 6, '#1f7a43'); c.restore(); c.fillStyle = '#fff'; c.font = '800 13px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [...'ALFA ROMEO'].forEach((t, i) => { c.save(); c.rotate((i - 4.5) * 0.31); c.fillText(t, 0, -39); c.restore(); }); } },
  toyota: { wide: 1.45, round: false, draw: (c) => { c.scale(1 / 1.45, 1); ring(c, 0, 0, 62, 42, 9); ring(c, 0, -21, 36, 17, 8); ring(c, 0, 3, 14, 38, 8); } },
};
