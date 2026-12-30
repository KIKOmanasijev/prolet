import { expect, test } from 'vitest';
import { Frames, head, Pieces } from '../src/stream.js';

/** 128 kbit/s, 44.1 kHz: 417 bytes. */
const mp3 = (n: number) => { const f = new Uint8Array(417).fill(n % 200); f.set([0xff, 0xfb, 0x90, 0x00]); return f; };
/** 48 kHz. */
const aac = (n: number, len = 300) => { const f = new Uint8Array(len).fill(n % 200); f.set([0xff, 0xf1, 0x4c, 0x80 | (len >> 11), (len >> 3) & 255, ((len & 7) << 5) | 0x1f, 0xfc]); return f; };
const join = (l: Uint8Array[]) => { const b = new Uint8Array(l.reduce((s, f) => s + f.length, 0)); let o = 0; for (const f of l) { b.set(f, o); o += f.length; } return b; };
const cut = (b: Uint8Array, by: number) => { const f = new Frames(), out = []; for (let i = 0; i < b.length; i += by) out.push(...f.push(b.slice(i, i + by))); return out; };

test('a frame says how long it is and how long it sounds', () => {
  expect(head(mp3(1), 0)).toMatchObject({ n: 417, s: 1152 / 44100 }); expect(head(aac(1), 0)).toMatchObject({ n: 300, s: 1024 / 48000 }); expect(head(new Uint8Array([0xff, 0xff, 0xff, 0xff, 1, 1, 1, 1]), 0)).toBeNull();
});
for (const [name, make] of [['MP3', mp3], ['AAC', aac]] as const) test(`${name}: whole frames come out however the stream is cut, and what is in between is left out`, () => {
  const all = Array.from({ length: 40 }, (_, i) => make(i + 1)), b = join([new Uint8Array([1, 2, 0xff, 0xfb, 3]), ...all.slice(0, 20), new Uint8Array(33).fill(7), ...all.slice(20)]);
  for (const by of [1, 7, 500, 1400, 1e6]) { const got = cut(b, by); expect(got.length, `${by}`).toBeGreaterThanOrEqual(38); expect(all.some((f) => f.every((v, i) => v === got[5].data[i]))).toBe(true); expect(got.every((f) => f.data[0] === 0xff)).toBe(true); }
});
test('the pieces follow each other without a gap, also when a decoder leaves out the start', async () => {
  const s = 1152 / 44100, frames = Array.from({ length: 700 }, (_, i) => ({ data: mp3(i), s }));
  for (const drop of [0, 0.025, 0.05]) {
    const ends: number[] = [], p = new Pieces(async (b) => ({ duration: (b.byteLength / 417) * s - drop }) as AudioBuffer), parts = []; for (let i = 0; i < 700; i += 9) parts.push(...await p.add(frames.slice(i, i + 9)));
    expect(parts.length).toBe(Math.floor((700 - 4) / Math.round(2 / s))); for (const q of parts) { expect(q.from).toBeGreaterThanOrEqual(0); expect(q.from + q.s).toBeLessThanOrEqual(q.buffer.duration - 0.05); ends.push(q.s); }
    for (const e of ends.slice(1)) expect(e).toBeCloseTo(Math.round(2 / s) * s, 6);
  }
});
