import { MAP } from '../shared/protocol.js';
/** The real server, the real client networking and real WebRTC, all on this machine. */
import type { AddressInfo } from 'node:net';
import wrtc from '@roamhq/wrtc';
import { afterAll, beforeAll, expect, test } from 'vitest';
import WebSocket from 'ws';
import { createApp } from '../server/app.js';
import type { ServerMsg } from '../shared/protocol.js';
import { Net } from '../src/net.js';
import { Voice } from '../src/voice.js';

const app = createApp();
let port = 0;
beforeAll(async () => {
  await new Promise<void>((r) => app.server.listen(0, '127.0.0.1', r));
  port = (app.server.address() as AddressInfo).port;
  class Browserish extends WebSocket { constructor(url: string) { super(url, { origin: `http://127.0.0.1:${port}` }); } }
  Object.assign(globalThis, { WebSocket: Browserish });
});
afterAll(() => app.close());

const until = async (what: string, ok: () => boolean, ms = 8000) => {
  const end = Date.now() + ms;
  while (!ok()) { if (Date.now() > end) throw new Error(`timed out: ${what}`); await new Promise((r) => setTimeout(r, 20)); }
};

class Person {
  id = ''; seat: number | null = null; table: number | null = null; welcomes = 0; left = 0;
  heard = new Map<string, any>(); at = new Map<string, number | null>(); status: string[] = [];
  source = new wrtc.nonstandard.RTCAudioSource();
  voice = new Voice(() => this.id, (to, data) => this.net.send({ t: 'sig', to, data }), (id, t) => { if (t) this.heard.set(id, t); else this.heard.delete(id); }, undefined, (c) => new wrtc.RTCPeerConnection(c) as unknown as RTCPeerConnection);
  net: Net;
  constructor(readonly name: string, handover?: number) {
    this.net = new Net(`ws://127.0.0.1:${port}/api/ws`, () => ({ t: 'hello', map: MAP, key: name.padEnd(20, 'k'), name, look: [0, 0, 0, 0, 0, 0, 0, 0], x: 64, y: 72, dir: 0, table: this.table, seat: this.seat, mic: true, drink: null }), (m) => this.on(m), (s) => this.status.push(s), handover);
    this.net.start();
  }
  on(m: ServerMsg) {
    if (m.t === 'welcome') { this.id = m.id; this.welcomes++; for (const p of m.players) this.see(p); }
    if (m.t === 'player') this.see(m.p);
    if (m.t === 'left') { this.left++; this.at.delete(m.id); }
    if (m.t === 'sig') void this.voice.receive(m.from, m.data);
    this.voice.sync(this.table === null ? [] : [...this.at].filter(([id, t]) => id !== this.id && t === this.table).map(([id]) => id));
  }
  see(p: any) { if (p.id === this.id) { this.table = p.table; this.seat = p.seat; } this.at.set(p.id, p.table); }
  async sit(table: number) { this.net.send({ t: 'sit', table, mic: true }); await until(`${this.name} sits`, () => this.table === table); }
  /** Plays a tone until the other side's track carries sound. */
  async hears(other: Person) {
    await until(`${this.name} linked to ${other.name}`, () => this.voice.state(other.id) === 'connected' && this.heard.has(other.id));
    const sink = new wrtc.nonstandard.RTCAudioSink(this.heard.get(other.id));
    let loud = false;
    sink.ondata = (d: any) => { if (d.samples.some((s: number) => Math.abs(s) > 1500)) loud = true; };
    let n = 0;
    const t = setInterval(() => other.source.onData({ samples: Int16Array.from({ length: 480 }, () => Math.sin((n++ / 48000) * 440 * 6.283) * 12000), sampleRate: 48000, bitsPerSample: 16, channelCount: 1, numberOfFrames: 480 }), 10);
    try { await until(`${this.name} hears ${other.name}`, () => loud); } finally { clearInterval(t); sink.stop(); }
  }
  quit() { this.net.stop(true); this.voice.sync([]); }
}

test('three friends at one table hear each other, and voice survives a socket handover', async () => {
  const [a, b, c] = [new Person('Ana', 1500), new Person('Bojan'), new Person('Ivan')];
  await until('all in', () => [a, b, c].every((p) => p.at.size === 3));
  b.voice.setMic(b.source.createTrack());
  await a.sit(0); await b.sit(0); await c.sit(0);
  a.voice.setMic(a.source.createTrack()); // unmuted after the link was requested
  c.voice.setMic(c.source.createTrack());
  await a.hears(b); await b.hears(a); await c.hears(a); await a.hears(c);

  const before = a.heard.get(b.id);
  await until('handover', () => a.welcomes >= 2);
  await new Promise((r) => setTimeout(r, 300));
  expect(a.heard.get(b.id)).toBe(before);
  expect(a.table).toBe(0);
  expect(a.status).not.toContain('offline');
  expect([b.left, c.left]).toEqual([0, 0]);
  await b.hears(a);

  c.net.send({ t: 'stand' });
  await until('voice closes', () => !a.heard.has(c.id) && c.heard.size === 0);
  await c.sit(0);
  await c.hears(b);
  for (const p of [a, b, c]) p.quit();
  await until('town is empty', () => app.room.players().length === 0);
}, 40_000);

test('other websites cannot open a socket', async () => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/api/ws`, { origin: 'https://evil.example' });
  await expect(new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); })).rejects.toThrow('403');
});
