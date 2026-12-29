/** One bark of a medium dog, made from scratch: a hoarse voice with a fast pitch hump, shaped by an opening mouth. */
export function bark(rate: number, pitch = 1): Float32Array<ArrayBuffer> {
  const n = Math.floor(rate * 0.24), out = new Float32Array(n);
  let phase = 0, seed = 7, peak = 0;
  // Three resonances of the throat and mouth; they rise as the jaw opens
  const forms = [{ f: 620, up: 420, w: 170, g: 1 }, { f: 1350, up: 500, w: 260, g: 0.65 }, { f: 2700, up: 300, w: 480, g: 0.28 }].map((q) => ({ ...q, a: 0, b: 0 }));
  for (let i = 0; i < n; i++) {
    const t = i / rate, k = i / n;
    const hump = Math.sin(Math.PI * Math.min(1, k * 1.15) ** 0.6);
    const f0 = pitch * (230 + 260 * hump) * (1 + 0.03 * Math.sin(2 * Math.PI * 70 * t));
    phase = (phase + f0 / rate) % 1;
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    const noise = seed / 0x3fffffff - 1;
    const src = (1 - 2 * phase) * 0.8 + noise * (k < 0.08 ? 0.9 : 0.35);
    let v = 0;
    for (const q of forms) {
      const f = (q.f + q.up * hump) * pitch ** 0.3, r = Math.exp((-Math.PI * q.w) / rate), y = (1 - r) * src * 2 + 2 * r * Math.cos((2 * Math.PI * f) / rate) * q.a - r * r * q.b;
      q.b = q.a; q.a = y; v += y * q.g;
    }
    out[i] = Math.tanh(v * 1.6) * Math.min(1, t / 0.008) * Math.min(1, (1 - k) / 0.35) ** 1.6;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] /= peak || 1;
  return out;
}

/** A scolded dog: two thin whimpers that sink at the end, then one small, unsure bark. */
export function whine(rate: number, pitch = 1): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.floor(rate * 1.75));
  let seed = 11, peak = 0;
  // start and length in seconds, pitch at the start, top and end
  for (const [at, len, a, top, b, loud] of [[0, 0.42, 620, 980, 760, 0.8], [0.52, 0.78, 780, 1080, 430, 1]]) {
    let phase = 0;
    const n = Math.floor(len * rate), from = Math.floor(at * rate);
    for (let i = 0; i < n; i++) {
      const k = i / n, t = i / rate, up = 0.3;
      const glide = k < up ? a + (top - a) * Math.sin((Math.PI / 2) * (k / up)) : b + (top - b) * (1 + Math.cos(Math.PI * ((k - up) / (1 - up)))) / 2;
      phase += (2 * Math.PI * pitch * glide * (1 + 0.018 * Math.sin(2 * Math.PI * 8.5 * t))) / rate;
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      const breath = (seed / 0x3fffffff - 1) * 0.035, shake = 1 - 0.28 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 11 * t));
      const env = Math.min(1, t / 0.05) * Math.min(1, (1 - k) / 0.4) ** 1.3;
      out[from + i] += (Math.sin(phase) + 0.34 * Math.sin(2 * phase) + 0.13 * Math.sin(3 * phase) + breath) * env * shake * loud;
    }
  }
  const small = bark(rate, pitch * 1.25), from = Math.floor(rate * 1.46);
  for (let i = 0; i < small.length && from + i < out.length; i++) out[from + i] += small[i] * 0.42;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < out.length; i++) out[i] /= peak || 1;
  return out;
}
