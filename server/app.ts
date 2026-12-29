import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { Bus } from './bus.js';
import { Room, type Conn } from './room.js';

const STUN = { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] };

/** Voice goes directly between browsers. A TURN relay is optional and helps on strict networks. */
export function iceServers(env = process.env) {
  if (!env.TURN_URLS) return [STUN];
  return [STUN, { urls: env.TURN_URLS.split(',').map((u) => u.trim()), username: env.TURN_USERNAME, credential: env.TURN_CREDENTIAL }];
}

export function createApp(opts: { databaseUrl?: string; channel?: string } = {}) {
  const instance = randomUUID().slice(0, 8);
  const room: Room = new Room(instance, (m) => bus.publish(m), iceServers);
  const bus = new Bus(opts.databaseUrl, opts.channel ?? 'prolet', instance, (m) => room.onBus(m), () => room.announce());

  const server = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ ok: true, here: room.players().length }));
    req.resume();
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024 });
  server.on('upgrade', (req, socket, head) => {
    // Only pages served from this same site may connect
    let ok = false;
    try { ok = new URL(req.headers.origin ?? '').host === (req.headers['x-forwarded-host'] ?? req.headers.host); } catch { /* no origin */ }
    if (!ok) { socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return socket.destroy(); }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  let timer: NodeJS.Timeout | null = null;
  const tick = () => {
    room.tick();
    const busy = room.size > 0 || wss.clients.size > 0;
    bus.check(busy);
    if (!busy && timer) { clearInterval(timer); timer = null; }
  };

  wss.on('connection', (ws: WebSocket) => {
    const conn: Conn = {
      send: (text) => { if (ws.readyState === ws.OPEN && ws.bufferedAmount < 1_000_000) ws.send(text); },
      // Late sound is worse than missing sound
      sound: (data) => { if (ws.readyState === ws.OPEN && ws.bufferedAmount < 20_000) ws.send(data, { binary: true }); },
      close: (code, reason) => ws.close(code, reason),
    };
    timer ??= setInterval(tick, 1000);
    bus.check(true);
    const quiet = setTimeout(() => { if (!said) ws.terminate(); }, 10_000);
    let said = false;
    ws.on('message', (data, binary) => { said = true; if (binary) room.sound(conn, data as Buffer); else room.message(conn, data.toString()); });
    ws.on('close', () => { clearTimeout(quiet); room.closed(conn); });
    ws.on('error', () => {});
  });

  return { server, room, bus, close: () => { if (timer) clearInterval(timer); bus.stop(); for (const c of wss.clients) c.terminate(); server.close(); } };
}
