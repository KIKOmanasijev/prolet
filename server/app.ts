import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { constants, deflateRawSync } from 'node:zlib';
import * as wsLib from 'ws';
import { WebSocketServer, type WebSocket } from 'ws';
import { Bus } from './bus.js';
import { MAX_PLAYERS } from '../shared/protocol.js';
import { Stats } from './stats.js';
import { Purses } from './purse.js';
import { Chest } from './town.js';
import { Room, type Conn, type Limits } from './room.js';

const STUN = { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] };

/** Voice goes directly between browsers. A TURN relay is optional and helps on strict networks. */
export function iceServers(env = process.env) {
  if (!env.TURN_URLS) return [STUN];
  return [STUN, { urls: env.TURN_URLS.split(',').map((u) => u.trim()), username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL }];
}

/** Not in the types of ws. */
const { Sender } = wsLib as unknown as { Sender: { frame(data: Buffer, o: { fin: boolean; rsv1: boolean; opcode: number; mask: boolean; readOnly: boolean }): Buffer[] } };

/**
 * A message for everybody is squeezed and framed once, and the same bytes go to every browser that understands them.
 * Everything else goes out as it is, at once, so nothing can overtake anything.
 */
function squeezer() {
  let last = '', frame: Buffer[] = [];
  return (text: string) => {
    if (text !== last) {
      last = text;
      const small = deflateRawSync(text, { level: 3, finishFlush: constants.Z_SYNC_FLUSH });
      frame = [Buffer.concat(Sender.frame(small.subarray(0, small.length - 4), { fin: true, rsv1: true, opcode: 1, mask: false, readOnly: false }))];
    }
    return frame[0];
  };
}
const SMALL = 300; // bytes; below this squeezing is not worth it

export function createApp(opts: { databaseUrl?: string; channel?: string; limits?: Limits; /** squeeze what goes to everybody */ squeeze?: boolean; /** where the numbers for the start page are kept */ stats?: string; /** where everybody's money is kept */ purses?: string; /** where the town chest is kept */ town?: string } = {}) {
  const instance = randomUUID().slice(0, 8);
  const room: Room = new Room(instance, (m) => bus.publish(m), iceServers, undefined, undefined, undefined, opts.limits ?? { players: MAX_PLAYERS });
  const bus = new Bus(opts.databaseUrl, opts.channel ?? 'prolet', instance, (m) => room.onBus(m), () => room.announce());

  const stats = new Stats(opts.stats);
  room.purses = new Purses(opts.purses);
  room.chest = new Chest(opts.town);
  room.counted = (what, n) => { stats.add(what, n); if (what === 'visits') stats.crowd(room.players().length); };
  room.drank = (i) => stats.drink(i);

  const server = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    const all = room.players();
    if (req.url?.split('?')[0] === '/api/stats') { res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(stats.read(all.length, all.filter((p) => p.table !== null).length))); }
    else res.end(JSON.stringify({ ok: true, here: all.length }));
    req.resume();
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024, perMessageDeflate: opts.squeeze ? { serverNoContextTakeover: true, clientNoContextTakeover: true, threshold: Number.MAX_SAFE_INTEGER, concurrencyLimit: 32 } : false });
  const squeeze = squeezer();
  server.on('upgrade', (req, socket, head) => {
    // Only pages served from this same site may connect
    let ok = false;
    try { ok = new URL(req.headers.origin ?? '').host === (req.headers['x-forwarded-host'] ?? req.headers.host); } catch { /* no origin */ }
    if (!ok) { socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return socket.destroy(); }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  let timer: NodeJS.Timeout | null = null, wheels: NodeJS.Timeout | null = null;
  const tick = () => {
    room.tick();
    stats.crowd(room.players().length); stats.tick();
    const busy = room.size > 0 || wss.clients.size > 0;
    bus.check(busy);
    if (!busy && timer) { clearInterval(timer); clearInterval(wheels!); timer = wheels = null; stats.save(); room.purses.save(); room.chest.save(); }
  };

  wss.on('connection', (ws: WebSocket, req: http.IncomingMessage) => {
    const thin = !!opts.squeeze && ws.extensions.includes('permessage-deflate');
    req.socket.setNoDelay(true);
    const conn: Conn = {
      send: (text) => { if (ws.readyState === ws.OPEN && ws.bufferedAmount < 1_000_000) ws.send(text); },
      ...(thin && { toMany: (text: string) => { if (ws.readyState !== ws.OPEN || ws.bufferedAmount >= 1_000_000) return; if (text.length < SMALL) ws.send(text); else req.socket.write(squeeze(text)); } }),
      // Late sound is worse than missing sound
      sound: (data) => { if (ws.readyState === ws.OPEN && ws.bufferedAmount < 20_000) ws.send(data, { binary: true }); },
      close: (code, reason) => ws.close(code, reason),
    };
    timer ??= setInterval(tick, 1000); wheels ??= setInterval(() => room.drive(), 125);
    bus.check(true);
    const quiet = setTimeout(() => { if (!said) ws.terminate(); }, 10_000);
    let said = false;
    ws.on('message', (data, binary) => { said = true; if (binary) room.sound(conn, data as Buffer); else room.message(conn, data.toString()); });
    ws.on('close', () => { clearTimeout(quiet); room.closed(conn); });
    ws.on('error', () => {});
  });

  return { server, room, bus, stats, close: () => { stats.save(); room.purses.save(); room.chest.save(); if (timer) clearInterval(timer); if (wheels) clearInterval(wheels); bus.stop(); for (const c of wss.clients) c.terminate(); server.close(); } };
}
