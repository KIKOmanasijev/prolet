import pg from 'pg';
import type { BusMsg } from './room.js';

const PART = 7000; // Postgres allows 8000 bytes per NOTIFY

/** JSON with only ASCII in it, so characters and bytes are the same thing. */
const ascii = (v: unknown) => JSON.stringify(v).replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

export function split(m: BusMsg, id: string): string[] {
  const text = ascii(m), n = Math.ceil(text.length / PART);
  return Array.from({ length: n }, (_, i) => `${id}:${i}:${n}:${text.slice(i * PART, (i + 1) * PART)}`);
}

export function joiner() {
  const open = new Map<string, string[]>();
  return (payload: string): BusMsg | null => {
    const match = /^([^:]+):(\d+):(\d+):/.exec(payload);
    if (!match) return null;
    const [head, id, i, n] = match, body = payload.slice(head.length);
    if (n === '1') return JSON.parse(body);
    const parts = open.get(id) ?? [];
    parts[Number(i)] = body;
    open.set(id, parts);
    if (open.size > 200) open.delete(open.keys().next().value!);
    if (Object.keys(parts).length < Number(n)) return null;
    open.delete(id);
    return JSON.parse(parts.join(''));
  };
}

/**
 * Connects server instances through Postgres LISTEN/NOTIFY. Nothing is stored.
 * Without a database the town still works, as long as one instance serves everyone.
 */
export class Bus {
  private client: pg.Client | null = null;
  private starting = false;
  private join = joiner();
  private seq = 0;
  private waiting: string[] = [];
  private sending = false;
  private lastHeard = 0;
  private retryAt = 0;
  ready = false;

  constructor(private url: string | undefined, private channel: string, private instance: string,
    private onMessage: (m: BusMsg) => void, private onReady: () => void) {}

  publish = (m: BusMsg) => {
    if (!this.ready || !this.client) return;
    this.waiting.push(...split(m, `${this.instance}-${this.seq++}`));
    if (!this.sending) void this.flush();
  };

  /** One query at a time, in order; whatever piles up meanwhile travels together in the next one. */
  private async flush() {
    this.sending = true;
    while (this.waiting.length && this.client) {
      const client = this.client, parts = this.waiting.splice(0, 200);
      try { await client.query('select pg_notify($1, p) from unnest($2::text[]) with ordinality as q(p, n) order by n', [this.channel, parts]); }
      catch { if (this.client === client) this.drop(); }
    }
    this.sending = false;
  }

  /** Keeps the connection alive while `wanted`; our own heartbeat proves it still works. */
  check(wanted: boolean, now = Date.now()) {
    if (!wanted) return this.stop();
    if (this.ready && now - this.lastHeard > 40_000) this.drop();
    if (this.url && !this.client && !this.starting && now >= this.retryAt) void this.start();
  }

  private async start() {
    this.starting = true;
    const client = new pg.Client({ connectionString: this.url?.replace('sslmode=require', 'sslmode=verify-full'), connectionTimeoutMillis: 8000 });
    client.on('error', () => { if (this.client === client) this.drop(); });
    client.on('notification', (n) => {
      this.lastHeard = Date.now();
      try { const m = n.payload && this.join(n.payload); if (m) this.onMessage(m); } catch (e) { console.error('bus message', e); }
    });
    try {
      await client.connect();
      await client.query(`listen "${this.channel}"`);
      this.client = client;
      this.lastHeard = Date.now();
      this.ready = true;
      this.onReady();
    } catch (e) {
      console.error('bus connect failed', (e as Error).message);
      this.retryAt = Date.now() + 5000;
      client.end().catch(() => {});
    } finally { this.starting = false; }
  }

  private drop() { this.stop(); this.retryAt = Date.now() + 1000; }
  stop() {
    const c = this.client;
    this.client = null;
    this.waiting = [];
    this.ready = false;
    c?.end().catch(() => {});
  }
}
