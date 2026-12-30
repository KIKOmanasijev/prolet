import { REPLACED, type ClientMsg, type ServerMsg } from '../shared/protocol.js';

type Hello = Extract<ClientMsg, { t: 'hello' }>;
export type Status = 'connecting' | 'online' | 'offline' | 'replaced' | 'full' | 'old' | 'barred';

/** Some hosts and proxies end a socket after five minutes, so we move to a fresh one before that. */
const HANDOVER = 235_000;

export class Net {
  private ws: WebSocket | null = null;
  private next: WebSocket | null = null;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private delay = 500;
  private stopped = true;

  constructor(
    private url: string,
    private hello: () => Hello,
    private onMessage: (m: ServerMsg) => void,
    private onStatus: (s: Status) => void,
    private handover = HANDOVER,
    /** voice, or steps: see wire.ts */ private onSound: (data: Uint8Array) => void = () => {},
  ) {}

  start() { this.stop(); this.stopped = false; this.delay = 500; this.onStatus('connecting'); this.open(); }

  stop(bye = false) {
    this.stopped = true;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    if (bye) this.send({ t: 'bye' });
    const old = [this.ws, this.next];
    this.ws = this.next = null;
    for (const w of old) w?.close();
  }

  send(m: ClientMsg) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }

  sound(data: Uint8Array) { if (this.ws?.readyState === WebSocket.OPEN && this.ws.bufferedAmount < 20_000) this.ws.send(data as Uint8Array<ArrayBuffer>); }

  private after(ms: number, fn: () => void) {
    const t = setTimeout(() => { this.timers.delete(t); fn(); }, ms);
    this.timers.add(t);
  }

  /** Opens a socket and only swaps it in once the server has welcomed us on it. */
  private open() {
    if (this.stopped || this.next) return;
    const ws = (this.next = new WebSocket(this.url));
    ws.binaryType = 'arraybuffer';
    const giveUp = setTimeout(() => ws.close(), 12_000);
    ws.onopen = () => ws.send(JSON.stringify(this.hello()));
    ws.onmessage = (e) => {
      if (ws !== this.ws && ws !== this.next) return;
      if (typeof e.data !== 'string') { if (ws === this.ws) this.onSound(new Uint8Array(e.data as ArrayBuffer)); return; }
      const m = JSON.parse(e.data as string) as ServerMsg;
      if (m.t === 'full' && m.what === 'town') { this.stop(); return this.onStatus('full'); }
      if (m.t === 'barred') { this.stop(); this.onMessage(m); return this.onStatus('barred'); }
      if (m.t === 'reload') { this.stop(); return this.onStatus('old'); }
      if (m.t === 'welcome') {
        clearTimeout(giveUp);
        const old = this.ws;
        this.ws = ws;
        this.next = null;
        old?.close();
        this.delay = 500;
        this.onStatus('online');
        // Not all at the same moment, when many people came together
        this.after(this.handover * (0.75 + Math.random() * 0.25), () => { if (this.ws === ws) this.open(); });
      }
      this.onMessage(m);
    };
    ws.onclose = (e) => {
      clearTimeout(giveUp);
      if (this.stopped) return;
      if (ws === this.next) { this.next = null; this.retry(); }
      else if (ws === this.ws) {
        this.ws = null;
        if (this.next) return; // the replacement is already on its way
        if (e.code === REPLACED) { this.stop(); return this.onStatus('replaced'); }
        this.retry();
      }
    };
  }

  private retry() {
    if (!this.ws) this.onStatus('offline');
    this.after(this.delay * (0.7 + Math.random() * 0.6), () => this.open());
    this.delay = Math.min(this.delay * 2, 10_000);
  }
}
