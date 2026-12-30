import { lay, laySheet } from './lay.js';
/** A number: the whole centre with that many cells per metre. Otherwise one sheet of what lies behind it. */
self.onmessage = (e: MessageEvent<number | { S: number; x: number; y: number }>) => {
  if (typeof e.data === 'number') { self.postMessage(0); /* on it */ const r = lay(e.data); self.postMessage(r, { transfer: [r.id.buffer, r.hole.buffer, r.waves.buffer] }); }
  else { const r = laySheet(e.data.S, e.data.x, e.data.y); self.postMessage(r, { transfer: [r.id.buffer] }); }
};
