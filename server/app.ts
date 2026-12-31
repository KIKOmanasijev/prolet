import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { constants, deflateRawSync } from 'node:zlib';
import * as wsLib from 'ws';
import { WebSocketServer, type WebSocket } from 'ws';
import { Bus } from './bus.js';
import { MAX_PLAYERS } from '../shared/protocol.js';
import type { AccountTold } from '../shared/account.js';
import { Stats } from './stats.js';
import { Purses } from './purse.js';
import { foundsNew, welcomeOld } from './career.js';
import { Chest } from './town.js';
import { Accounts } from './accounts.js';
import { mailer, poster } from './mail.js';
import { cleanMail } from '../shared/account.js';
import { Mailbox } from './voicemail.js';
import { DEEDS, Safety, type Deed, type Post } from './safety.js';
import { REASONS } from '../shared/safety.js';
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

/** The app in the stores brings its own page along: these are its addresses on an iPhone and on Android. */
const APPS = new Set(['capacitor://localhost', 'https://localhost']);
const ours = (req: http.IncomingMessage) => { if (APPS.has(req.headers.origin ?? '')) return true; try { return new URL(req.headers.origin ?? '').host === (req.headers['x-forwarded-host'] ?? req.headers.host); } catch { return false; } }; // no origin

export function createApp(opts: { databaseUrl?: string; channel?: string; limits?: Limits; /** squeeze what goes to everybody */ squeeze?: boolean; /** where the numbers for the start page are kept */ stats?: string; /** where everybody's money is kept */ purses?: string; /** where the town chest is kept */ town?: string; /** where accounts are kept */ accounts?: string; /** where reports are kept */ safety?: string; /** sends reports by email */ post?: Post; /** the folder for voice messages */ voicemail?: string; /** brings a code to an address */ mail?: (mail: string, code: string) => Promise<void> } = {}) {
  const instance = randomUUID().slice(0, 8);
  const room: Room = new Room(instance, (m) => bus.publish(m), iceServers, undefined, undefined, undefined, opts.limits ?? { players: MAX_PLAYERS });
  const bus = new Bus(opts.databaseUrl, opts.channel ?? 'prolet', instance, (m) => room.onBus(m), () => room.announce());

  const stats = new Stats(opts.stats);
  room.purses = new Purses(opts.purses);
  room.chest = new Chest(opts.town); room.keeps();
  room.mails = new Mailbox(opts.voicemail);
  room.safety = new Safety(opts.safety, opts.post ?? poster(), process.env.REPORT_TO, process.env.SITE ?? 'https://prolet.hristijan.dev');
  room.settle(new Accounts(opts.accounts, opts.mail ?? mailer())); welcomeOld(room.purses, room.accounts, room.chest, opts.purses); room.firms.start(opts.purses); room.goods.start(opts.purses); room.crews.start(opts.purses); room.homes.start(opts.purses); room.weddings.start(opts.purses); room.agenda.start(opts.purses); room.standing.start(room.accounts.list());
  room.counted = (what, n) => { stats.add(what, n); if (what === 'visits') stats.crowd(room.players().length); };
  room.drank = (i) => stats.drink(i);

  // Only Caddy talks to this server, and the last address in the list is the one it saw
  const cameFrom = (req: http.IncomingMessage) => { const from = String(req.headers['x-forwarded-for'] ?? '').split(',').pop()!.trim() || req.socket.remoteAddress || ''; return from.includes(':') && !from.includes('.') ? from.split(':').slice(0, 4).join(':') : from; };
  /** The browser inside the app asks first whether it may. */
  const cors = (req: http.IncomingMessage, res: http.ServerResponse) => { const o = req.headers.origin ?? ''; res.setHeader('vary', 'origin'); if (!APPS.has(o)) return; res.setHeader('access-control-allow-origin', o); res.setHeader('access-control-allow-headers', 'content-type'); res.setHeader('access-control-allow-methods', 'GET, POST'); res.setHeader('access-control-max-age', '86400'); };
  /** An account goes for ever: from inside, or with a code from the page. */
  function remove(m: Record<string, unknown>, ip: string): AccountTold {
    if (m.session !== undefined) { const a = room.accounts.of(m.session); if (!a) return { ok: false, why: 'none' }; room.erase(a); return { ok: true }; }
    const p = room.accounts.byCode(m, ip); if (!('a' in p)) return p; if (!p.a) return { ok: false, why: 'none' }; room.erase(p.a); return { ok: true };
  }
  function moderate(m: Record<string, unknown>): AccountTold {
    const r = room.safety.read(m.token); if (!r) return { ok: false, why: 'none' };
    if (typeof m.deed === 'string' && Object.hasOwn(DEEDS, m.deed)) room.safety.decide(r, m.deed as Deed);
    return { ok: true, report: { name: r.who.name, why: REASONS[r.why], note: r.note, lines: r.lines, at: r.at, ...(r.done && { done: r.done }) } };
  }
  /** Codes by email, and coming in with them. */
  async function account(req: http.IncomingMessage, res: http.ServerResponse) {
    const end = (status: number, m: AccountTold) => { res.statusCode = status; res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(m)); };
    if (req.method !== 'POST' || !ours(req) || !/^application\/json\b/.test(req.headers['content-type'] ?? '')) { req.resume(); return end(403, { ok: false, why: 'off' }); }
    let m: Record<string, unknown>;
    try { let text = ''; for await (const part of req) { text += part; if (text.length > 4096) { res.setHeader('connection', 'close'); return end(413, { ok: false, why: 'mail' }); } } m = JSON.parse(text); if (typeof m !== 'object' || !m) throw 0; } catch { return end(400, { ok: false, why: 'mail' }); }
    const ip = cameFrom(req);
    const told = m.do === 'code' ? await room.accounts.code(m.mail, ip) : m.do === 'login' ? room.accounts.login(m, ip, (a) => { room.purses.claim(m.purse, a.id); foundsNew(room.purses, a); }) : m.do === 'out' ? room.accounts.out(m.session) : m.do === 'delete' ? remove(m, ip) : m.do === 'moderate' ? moderate(m)
      : m.do === 'contact' ? (room.safety.letter(cleanMail(m.mail), m.text, ip) ? { ok: true as const } : { ok: false as const, why: room.safety.reachable ? 'many' as const : 'off' as const }) : { ok: false as const, why: 'off' as const };
    end(200, told);
  }
  const server = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    const all = room.players(), path = req.url?.split('?')[0];
    cors(req, res); if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return void req.resume(); }
    if (path === '/api/account') return void account(req, res);
    if (path === '/api/stats') { res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify({ ...stats.read(all.length, all.filter((p) => p.table !== null).length), accounts: room.accounts.open })); }
    else res.end(JSON.stringify({ ok: true, here: all.length }));
    req.resume();
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 32 * 1024, perMessageDeflate: opts.squeeze ? { serverNoContextTakeover: true, clientNoContextTakeover: true, threshold: Number.MAX_SAFE_INTEGER, concurrencyLimit: 32 } : false });
  const squeeze = squeezer();
  server.on('upgrade', (req, socket, head) => {
    // Only pages served from this same site may connect
    if (!ours(req)) { socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return socket.destroy(); }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  let timer: NodeJS.Timeout | null = null, wheels: NodeJS.Timeout | null = null;
  const tick = () => {
    room.tick();
    stats.crowd(room.players().length); stats.tick();
    const busy = room.size > 0 || wss.clients.size > 0;
    bus.check(busy);
    if (!busy && timer) { clearInterval(timer); clearInterval(wheels!); timer = wheels = null; stats.save(); room.purses.save(); room.chest.save(); room.accounts.save(); }
  };

  wss.on('connection', (ws: WebSocket, req: http.IncomingMessage) => {
    const thin = !!opts.squeeze && ws.extensions.includes('permessage-deflate');
    req.socket.setNoDelay(true);
    const conn: Conn = {
      ip: cameFrom(req),
      send: (text) => { if (ws.readyState === ws.OPEN && ws.bufferedAmount < 1_000_000) ws.send(text); },
      ...(thin && { toMany: (text: string) => { if (ws.readyState !== ws.OPEN || ws.bufferedAmount >= 1_000_000) return; if (text.length < SMALL) ws.send(text); else req.socket.write(squeeze(text)); } }),
      bytes: (data) => { if (ws.readyState === ws.OPEN && ws.bufferedAmount < 1_000_000) ws.send(data, { binary: true }); },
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

  return { server, room, bus, stats, close: () => { room.rest(); room.accounts.save(); room.safety.save(); stats.save(); room.purses.save(); room.chest.save(); if (timer) clearInterval(timer); if (wheels) clearInterval(wheels); bus.stop(); for (const c of wss.clients) c.terminate(); server.close(); } };
}
