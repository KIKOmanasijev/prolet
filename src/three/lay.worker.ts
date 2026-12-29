import { lay } from './lay.js';
self.onmessage = (e: MessageEvent<number>) => { const r = lay(e.data); self.postMessage(r, { transfer: [r.id.buffer, r.hole.buffer, r.waves.buffer] }); };
