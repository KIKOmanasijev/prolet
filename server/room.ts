import { createHash } from 'node:crypto';
import { atBar, buildWorld, H, SPAWN, standPoint, W, type Dir } from '../shared/world.js';
import { unpack } from '../shared/audio.js';
import { apart, loudness, mates, RANGE, WORTH } from '../shared/hearing.js';
import { inReach, isOwner, keepsBank } from '../shared/bank.js';
import { cleanDrink } from '../shared/drinks.js';
import { cleanLook } from '../shared/look.js';
import { cleanStation, MAD_CHANCE, type Mad, type Tuned } from '../shared/radio.js';
import { YELL_PAUSE, YELLS } from '../shared/yell.js';
import { cleanText, MAP, MAX_CHAT, MAX_NAME, MAX_PLAYERS, REPLACED, type Player, type ServerMsg, type Signal, type Step } from '../shared/protocol.js';

export interface Conn { send(text: string): void; sound(data: Uint8Array): void; close(code: number, reason: string): void }

/** What server instances tell each other. */
export type BusMsg = { from: string } & (
  | { k: 'hi' }
  | { k: 'beat' }
  | { k: 'up'; p: Player }
  | { k: 'left'; id: string; since: number }
  | { k: 'move'; id: string; x: number; y: number; d: Dir; m: boolean }
  | { k: 'moves'; m: Step[] }
  | { k: 'chat'; id: string; name: string; table: number | null; text: string }
  | { k: 'sig'; from_: string; to: string; data: Signal }
  | ({ k: 'radio'; by?: string; mad?: Mad | null } & Tuned)
  | { k: 'yell'; id: string; line: number }
  | { k: 'aud'; id: string; to: string[]; b: string }
);
type Unsent = BusMsg extends infer M ? (M extends unknown ? Omit<M, 'from'> : never) : never;

interface Local { v: number; p: Player; conn: Conn | null; goneAt: number; tokens: number; chatTokens: number; at: number; soundTokens: number; soundAt: number }

const GRACE = 6_000; // a dropped connection may come back without anyone noticing
const BEAT = 15_000;
const PACE = 80; // walking people are announced together, at most this often (ms)
const LINK = RANGE + 8; // how far apart two people may set up a direct voice connection
const world = buildWorld();
const round = (n: number) => Math.round(n * 100) / 100;
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * One town. Every instance holds its own sockets (`locals`) and a copy of the
 * players on other instances (`remotes`), kept in step over the bus.
 */
export class Room {
  private locals = new Map<string, Local>();
  private remotes = new Map<string, { p: Player; from: string }>();
  private peers = new Map<string, number>(); // other instances -> last heard
  private byConn = new Map<Conn, string>();
  private lastBeat = 0;
  /** steps nobody has been told about yet; `mine` are the ones other instances need */
  private steps = new Map<string, Step>();
  private mine = new Map<string, Step>();
  private lastSteps = -Infinity;
  private pacing = false;
  private radio: Tuned = { s: 0, at: 0 };
  private yelledAt = -Infinity;

  constructor(
    readonly instance: string,
    private publish: (m: BusMsg) => void,
    private ice: () => Extract<ServerMsg, { t: 'welcome' }>['ice'] = () => [],
    private now: () => number = Date.now,
    private dice: () => number = Math.random,
    private later: (fn: () => void, ms: number) => void = (fn, ms) => { setTimeout(fn, ms); },
  ) {}

  get size() { return this.locals.size; }
  get connected() { return this.byConn.size; }
  players() { return [...[...this.locals.values()].map((l) => l.p), ...[...this.remotes.values()].map((r) => r.p)]; }

  /* ---------- sockets ---------- */

  message(conn: Conn, raw: string) {
    let m: unknown;
    try { m = JSON.parse(raw); } catch { return; }
    if (!isObj(m)) return;
    const id = this.byConn.get(conn);
    if (!id) { if (m.t === 'hello') this.hello(conn, m); return; }
    const l = this.locals.get(id);
    if (!l || l.conn !== conn) return;

    const t = this.now(), dt = Math.max(0, t - l.at) / 1000;
    l.at = t;
    l.tokens = Math.min(120, l.tokens + dt * 40);
    l.chatTokens = Math.min(5, l.chatTokens + dt);
    if (l.tokens < 1) return;
    l.tokens--;

    const p = l.p;
    switch (m.t) {
      case 'move': {
        if (p.table !== null || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
        this.place(p, m.x, m.y, m.d);
        p.moving = m.m === true;
        return this.stepped(p, true);
      }
      case 'sit': {
        const table = world.tables[m.table];
        if (!Number.isInteger(m.table) || !table || p.table !== null) return;
        const seat = this.freeSeat(m.table, p);
        if (seat < 0) return this.tell(conn, { t: 'full', what: 'table' });
        this.seat(p, m.table, seat);
        p.mic = m.mic === true;
        p.drink = null;
        p.laptop = false;
        return this.changed(l);
      }
      case 'stand':
        if (p.table === null) return;
        if (l.v < 3) p.mic = false; // those pages switch it off by themselves
        this.stand(p);
        return this.changed(l);
      case 'order': {
        const drink = cleanDrink(m.drink);
        if (p.table === null || drink === null) return;
        p.drink = drink;
        return this.changed(l);
      }
      case 'mic':
        p.mic = m.on === true;
        return this.changed(l);
      case 'laptop': {
        const on = m.on === true;
        if (p.table === null || on === !!p.laptop || l.chatTokens < 1) return;
        l.chatTokens--;
        p.laptop = on;
        if (!on && isOwner(p)) p.bank = false; // nothing left to charge
        return this.changed(l);
      }
      case 'bank': {
        const on = m.on === true;
        if (on === !!p.bank || l.chatTokens < 1) return;
        if (on && isOwner(p)) {
          if (!p.laptop) return;
          for (const q of this.players()) if (q.bank) this.dropBank(q); // it is his, so he may take it back
        } else if (on && (this.players().some((q) => q.bank) || !this.players().some((q) => isOwner(q) && inReach(p, q, 1)))) return;
        l.chatTokens--;
        p.bank = on;
        return this.changed(l);
      }
      case 'yell': {
        // Every browser plays the dog by itself, so only the browser knows whether he is close
        if (l.chatTokens < 1 || t - this.yelledAt < YELL_PAUSE) return;
        l.chatTokens--;
        const line = Math.floor(this.dice() * YELLS.length);
        this.yelled(id, line);
        return this.emit({ k: 'yell', id, line });
      }
      case 'radio': {
        const s = cleanStation(m.s);
        if (s === null || s === this.radio.s || p.table !== null || !atBar(p.x, p.y, 1) || l.chatTokens < 1) return;
        l.chatTokens--;
        const mad: Mad | null = this.dice() < MAD_CHANCE ? { who: this.dice() < 0.5 ? 'bartender' : 'waiter', line: Math.floor(this.dice() * 1000) } : null;
        const news = { s, at: Math.max(this.now(), this.radio.at + 1), by: p.name, mad };
        this.tune(news);
        return this.emit({ k: 'radio', ...news });
      }
      case 'chat': {
        const text = cleanText(m.text, MAX_CHAT);
        if (!text || l.chatTokens < 1) return;
        l.chatTokens--;
        const table = m.scope === 'table' ? p.table : null;
        if (m.scope === 'table' && table === null) return;
        this.chat(id, p.name, table, text);
        return this.emit({ k: 'chat', id, name: p.name, table, text });
      }
      case 'sig': {
        const other = this.find(m.to);
        if (!other || !(mates(p, other) || apart(p, other) < LINK) || !validSignal(m.data)) return;
        const target = this.locals.get(m.to);
        if (target) { if (target.conn) this.tell(target.conn, { t: 'sig', from: id, data: m.data }); }
        else this.emit({ k: 'sig', from_: id, to: m.to, data: m.data });
        return;
      }
      case 'bye':
        this.byConn.delete(conn);
        return this.remove(l);
    }
  }

  /** Voice for people who should hear the speaker but have no direct connection. */
  sound(conn: Conn, data: Uint8Array) {
    const id = this.byConn.get(conn), l = id ? this.locals.get(id) : undefined;
    if (!id || !l || l.conn !== conn || !l.p.mic) return;
    const t = this.now();
    l.soundTokens = Math.min(40, l.soundTokens + (Math.max(0, t - l.soundAt) / 1000) * 25);
    l.soundAt = t;
    const m = unpack(data);
    if (!m || l.soundTokens < 1) return;
    l.soundTokens--;
    const far: string[] = [];
    for (const to of new Set(m.to)) {
      const ear = this.find(to);
      if (to === id || !ear || loudness(ear, l.p) < WORTH) continue;
      const near = this.locals.get(to);
      if (near) near.conn?.sound(Buffer.concat([Buffer.from(id), m.sound])); else far.push(to);
    }
    if (far.length) this.emit({ k: 'aud', id, to: far, b: Buffer.from(m.sound).toString('base64') });
  }

  closed(conn: Conn) {
    const id = this.byConn.get(conn);
    this.byConn.delete(conn);
    const l = id && this.locals.get(id);
    if (l && l.conn === conn) { l.conn = null; l.goneAt = this.now(); l.p.moving = false; }
  }

  private hello(conn: Conn, m: Record<string, any>) {
    this.tick();
    if (typeof m.key !== 'string' || !/^[\w-]{16,64}$/.test(m.key)) return conn.close(1008, 'bad key');
    if (m.map !== MAP) {
      if (Number(m.v) >= 4) this.tell(conn, { t: 'reload' });
      else { // pages from before the town grew only know these two messages
        this.tell(conn, { t: 'chat', id: '', name: 'Prolet', scope: 'all', text: 'The town was rebuilt! Refresh this page to come in.' });
        this.tell(conn, { t: 'full', what: 'town' });
      }
      return conn.close(1008, 'old map');
    }
    // The key stays secret between one browser and the server; everyone else sees only the id.
    const id = createHash('sha256').update(m.key).digest('base64url').slice(0, 12);
    const old = this.locals.get(id), before = old?.p ?? this.remotes.get(id)?.p;
    if (!before && this.players().length >= MAX_PLAYERS) { this.tell(conn, { t: 'full', what: 'town' }); return conn.close(1013, 'full'); }

    const p: Player = {
      id, name: cleanText(m.name, MAX_NAME) || 'Guest', look: cleanLook(m.look),
      x: SPAWN.x, y: SPAWN.y, dir: 0, moving: false, table: null, seat: null, mic: false, drink: null,
      since: Math.max(this.now(), (before?.since ?? 0) + 1),
    };
    if (Number.isFinite(m.x) && Number.isFinite(m.y)) this.place(p, m.x, m.y, m.dir);
    if (Number.isInteger(m.table) && world.tables[m.table]) {
      const taken = this.players().some((q) => q.id !== id && q.table === m.table && q.seat === m.seat);
      const seat = world.tables[m.table].seats[m.seat] && !taken ? m.seat : this.freeSeat(m.table, p);
      if (seat >= 0) { this.seat(p, m.table, seat); p.mic = m.mic === true; p.drink = cleanDrink(m.drink); p.laptop = m.laptop === true; }
    } else p.mic = m.mic === true;
    p.bank = m.bank === true && (!isOwner(p) || !!p.laptop) && !this.players().some((q) => q.id !== id && q.bank);

    const l: Local = { v: Number(m.v) || 1, p, conn, goneAt: 0, tokens: 120, chatTokens: 5, at: this.now(), soundTokens: 40, soundAt: this.now() };
    this.locals.set(id, l);
    this.remotes.delete(id);
    this.byConn.set(conn, id);
    if (old?.conn && old.conn !== conn) { this.byConn.delete(old.conn); old.conn.close(REPLACED, 'replaced'); }
    // Servers come and go every few minutes; the people in the bar remember what was on
    const on = m.radio, s = isObj(on) ? cleanStation(on.s) : null;
    if (isObj(on) && s !== null && Number.isFinite(on.at) && on.at > this.radio.at && on.at <= this.now() + 5000) { this.tune({ s, at: on.at }, id); this.emit({ k: 'radio', ...this.radio }); }
    this.tell(conn, { t: 'welcome', id, players: this.players(), ice: this.ice(), radio: this.radio });
    this.changed(l);
  }

  /* ---------- other instances ---------- */

  onBus(m: BusMsg) {
    if (m.from === this.instance) return;
    const known = this.peers.has(m.from);
    this.peers.set(m.from, this.now());
    if (!known || m.k === 'hi') {
      if (m.k !== 'hi') this.emit({ k: 'beat' });
      for (const l of this.locals.values()) this.emit({ k: 'up', p: l.p });
      if (this.radio.at) this.emit({ k: 'radio', ...this.radio });
    }
    switch (m.k) {
      case 'up': {
        const l = this.locals.get(m.p.id);
        if (l) {
          if (l.p.since >= m.p.since) return;
          this.locals.delete(m.p.id);
          if (l.conn) { this.byConn.delete(l.conn); l.conn.close(REPLACED, 'replaced'); }
        }
        const r = this.remotes.get(m.p.id);
        if (r && r.p.since > m.p.since) return;
        this.forget(m.p.id);
        this.remotes.set(m.p.id, { p: m.p, from: m.from });
        if (m.p.bank) for (const q of this.players()) {
          if (q.id === m.p.id || !q.bank) continue;
          if (keepsBank(q, m.p)) m.p.bank = false; else this.dropBank(q);
        }
        this.toAll({ t: 'player', p: m.p });
        // Two instances gave away the same chair: the lower id keeps it
        if (m.p.table !== null) for (const x of this.locals.values()) {
          if (x.p.table !== m.p.table || x.p.seat !== m.p.seat || x.p.id < m.p.id) continue;
          const seat = this.freeSeat(m.p.table, x.p);
          if (seat >= 0) this.seat(x.p, m.p.table, seat); else this.stand(x.p);
          this.changed(x);
        }
        return;
      }
      case 'left': {
        const r = this.remotes.get(m.id);
        if (!r || r.p.since !== m.since) return;
        this.remotes.delete(m.id);
        this.toAll({ t: 'left', id: m.id });
        return this.ownerLeft(r.p);
      }
      case 'move': {
        const r = this.remotes.get(m.id);
        if (!r || r.from !== m.from) return;
        Object.assign(r.p, { x: m.x, y: m.y, dir: m.d, moving: m.m });
        return this.stepped(r.p, false);
      }
      case 'moves':
        for (const [id, x, y, d, on] of m.m) {
          const r = this.remotes.get(id);
          if (!r || r.from !== m.from) continue;
          Object.assign(r.p, { x, y, dir: d, moving: on === 1 });
          this.stepped(r.p, false);
        }
        return;
      case 'radio': if (m.at > this.radio.at) this.tune({ s: m.s, at: m.at, by: m.by, mad: m.mad }); return;
      case 'yell': return this.yelled(m.id, m.line);
      case 'chat': return this.chat(m.id, m.name, m.table, m.text);
      case 'aud': {
        const data = Buffer.concat([Buffer.from(m.id), Buffer.from(m.b, 'base64')]), who = this.find(m.id);
        for (const to of m.to) { const l = this.locals.get(to); if (l && who && loudness(l.p, who) >= WORTH) l.conn?.sound(data); }
        return;
      }
      case 'sig': {
        const l = this.locals.get(m.to);
        if (l?.conn) this.tell(l.conn, { t: 'sig', from: m.from_, data: m.data });
      }
    }
  }

  /** Say hello to the other instances; called whenever the bus (re)connects. */
  announce() {
    this.emit({ k: 'hi' });
    for (const l of this.locals.values()) this.emit({ k: 'up', p: l.p });
  }

  /** Runs every second or so, and before anyone new is let in. */
  tick() {
    const t = this.now();
    for (const l of [...this.locals.values()]) if (!l.conn && t - l.goneAt > GRACE) this.remove(l);
    for (const [from, at] of this.peers) {
      if (t - at < BEAT * 3) continue;
      this.peers.delete(from);
      for (const [id, r] of this.remotes) if (r.from === from) { this.remotes.delete(id); this.toAll({ t: 'left', id }); this.ownerLeft(r.p); }
    }
    if (t - this.lastBeat >= BEAT) { this.lastBeat = t; this.emit({ k: 'beat' }); }
  }

  /* ---------- helpers ---------- */

  private find(id: unknown) { return typeof id === 'string' ? this.locals.get(id)?.p ?? this.remotes.get(id)?.p : undefined; }

  private freeSeat(table: number, p: Player) {
    const taken = new Set(this.players().filter((q) => q.id !== p.id && q.table === table).map((q) => q.seat));
    let best = -1, dist = Infinity;
    world.tables[table].seats.forEach((s, i) => {
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (!taken.has(i) && d < dist) { best = i; dist = d; }
    });
    return best;
  }

  private seat(p: Player, table: number, seat: number) {
    const s = world.tables[table].seats[seat];
    Object.assign(p, { table, seat, x: s.x, y: s.y, dir: s.dir, moving: false });
  }

  private stand(p: Player) {
    if (p.table === null || p.seat === null) return;
    Object.assign(p, standPoint(world, world.tables[p.table], p.seat), { table: null, seat: null, drink: null, laptop: false });
    if (isOwner(p)) p.bank = false;
  }

  private dropBank(p: Player) {
    p.bank = false;
    const l = this.locals.get(p.id);
    if (l) this.changed(l); else this.toAll({ t: 'player', p });
  }
  /** The power bank goes home with Emil. Every instance takes it from its own people. */
  private ownerLeft(gone: Player) {
    if (!isOwner(gone) || this.players().some(isOwner)) return;
    for (const l of [...this.locals.values()]) if (l.p.bank) this.dropBank(l.p);
  }

  private place(p: Player, x: number, y: number, d: unknown) {
    p.x = round(Math.max(0, Math.min(W, x)));
    p.y = round(Math.max(0, Math.min(H, y)));
    if (d === 0 || d === 1 || d === 2 || d === 3) p.dir = d;
  }

  /** Tells everyone about a step: at once when it is quiet, otherwise bundled with the others. */
  private stepped(p: Player, local: boolean) {
    const s: Step = [p.id, p.x, p.y, p.dir, p.moving ? 1 : 0];
    this.steps.set(p.id, s);
    if (local && this.peers.size) this.mine.set(p.id, s);
    if (this.pacing) return;
    const wait = PACE - (this.now() - this.lastSteps);
    if (wait <= 0) return this.tellSteps();
    this.pacing = true;
    this.later(() => { this.pacing = false; this.tellSteps(); }, wait);
  }
  private tellSteps() {
    this.lastSteps = this.now();
    if (this.steps.size) {
      const m = [...this.steps.values()], text = JSON.stringify({ t: 'moves', m } satisfies ServerMsg);
      this.steps.clear();
      let single: ServerMsg[] | undefined;
      for (const l of this.locals.values()) {
        if (!l.conn || (m.length === 1 && m[0][0] === l.p.id)) continue;
        if (l.v >= 2) { l.conn.send(text); continue; }
        // Pages opened before the last update only know one step per message
        single ??= m.map(([id, x, y, d, on]) => ({ t: 'move', id, x, y, d, m: on === 1 }));
        for (const s of single) if (s.t === 'move' && s.id !== l.p.id) this.tell(l.conn, s);
      }
    }
    if (this.mine.size) { this.emit({ k: 'moves', m: [...this.mine.values()] }); this.mine.clear(); }
  }
  private forget(id: string) { this.steps.delete(id); this.mine.delete(id); }

  private remove(l: Local) {
    this.forget(l.p.id);
    this.locals.delete(l.p.id);
    this.toAll({ t: 'left', id: l.p.id });
    this.emit({ k: 'left', id: l.p.id, since: l.p.since });
    this.ownerLeft(l.p);
  }

  private changed(l: Local) {
    this.forget(l.p.id); // the whole person goes out now, an older step must not follow
    this.toAll({ t: 'player', p: l.p });
    this.emit({ k: 'up', p: l.p });
  }

  private tune(m: Tuned & { by?: string; mad?: Mad | null }, except?: string) {
    this.radio = { s: m.s, at: m.at };
    this.toAll({ t: 'radio', ...m }, except);
  }

  private yelled(id: string, line: number) { this.yelledAt = this.now(); this.toAll({ t: 'yell', id, line }); }

  /** table === null means the whole town hears it; otherwise only people sitting there. */
  private chat(id: string, name: string, table: number | null, text: string) {
    const msg: ServerMsg = { t: 'chat', id, name, scope: table === null ? 'all' : 'table', text };
    for (const l of this.locals.values()) if (l.conn && (table === null || l.p.table === table)) this.tell(l.conn, msg);
  }

  private tell(conn: Conn, m: ServerMsg) { conn.send(JSON.stringify(m)); }
  private toAll(m: ServerMsg, except?: string) {
    const text = JSON.stringify(m);
    for (const l of this.locals.values()) if (l.conn && l.p.id !== except) l.conn.send(text);
  }
  private emit(m: Unsent) { this.publish({ ...m, from: this.instance } as BusMsg); }
}

function validSignal(d: unknown): d is Signal {
  if (!isObj(d)) return false;
  if (d.k === 'retry') return true;
  if (typeof d.s !== 'string' || d.s.length > 40) return false;
  if (d.k === 'ice') return isObj(d.c) && JSON.stringify(d.c).length < 2000;
  return (d.k === 'offer' || d.k === 'answer') && typeof d.sdp === 'string' && d.sdp.length < 20_000;
}
