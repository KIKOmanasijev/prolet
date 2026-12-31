import type { Pic } from './art.js';
const urls = import.meta.glob<string>(['./packed/*.webp', './art/{ground-*,atlas,roof,south,north,east,west,down,hills,upper,south-ground}.webp'], { query: '?url', import: 'default', eager: true });
/** Loads one picture. A failed or stuck try starts over at an address no cache has seen. */
export async function fromWeb(file: string): Promise<Pic> {
  for (let i = 0; ; i++) {
    const im = new Image();
    im.src = (urls[`./packed/${file}`] ?? urls[`./art/${file}`]) + (i ? `?again=${i}-${Date.now()}` : '');
    try {
      await Promise.race([im.decode(), new Promise((_, no) => setTimeout(() => no(new Error(`${file} took too long`)), 12_000))]);
      return im;
    } catch (e) { im.src = ''; if (i >= 2) throw e; await new Promise((ok) => setTimeout(ok, 600 * (i + 1))); }
  }
}
