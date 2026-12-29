/** Voice sent through the server: 16 kHz mono, one mu-law byte per sample. */
export const RATE = 16_000;
export const FRAME = 960; // 60 ms
export const ID_LEN = 12;
export const MAX_TARGETS = 8;

const LOG = Math.log(256);
export function encode(pcm: Float32Array): Uint8Array {
  const out = new Uint8Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) {
    const x = Math.max(-1, Math.min(1, pcm[i]));
    out[i] = 128 + Math.round((Math.sign(x) * Math.log(1 + 255 * Math.abs(x)) * 127) / LOG);
  }
  return out;
}
const TABLE = Float32Array.from({ length: 256 }, (_, b) => { const y = Math.max(-1, (b - 128) / 127); return (Math.sign(y) * (256 ** Math.abs(y) - 1)) / 255; });
export const decode = (bytes: Uint8Array) => Float32Array.from(bytes, (b) => TABLE[b]);

/** To the server: how many people, their ids, then the sound. */
export function pack(to: string[], sound: Uint8Array): Uint8Array {
  const head = new TextEncoder().encode(to.join('')), out = new Uint8Array(1 + head.length + sound.length);
  out[0] = to.length;
  out.set(head, 1);
  out.set(sound, 1 + head.length);
  return out;
}
export function unpack(data: Uint8Array): { to: string[]; sound: Uint8Array } | null {
  const n = data[0], start = 1 + n * ID_LEN;
  if (!n || n > MAX_TARGETS || data.length <= start || data.length > start + FRAME) return null;
  const ids = new TextDecoder().decode(data.subarray(1, start));
  return { to: Array.from({ length: n }, (_, i) => ids.slice(i * ID_LEN, (i + 1) * ID_LEN)), sound: data.subarray(start) };
}
