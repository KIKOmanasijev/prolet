/**
 * Accounts with a verified address, kept in one small file. The address itself is not kept, only a hash of it:
 * enough to know somebody again who types it once more. Codes and sessions are kept as hashes, too.
 */
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { cleanMail, CODE_LASTS, CODE_WAIT, DIGITS, SESSION, type AccountTold } from '../shared/account.js';
import { cleanLook, type Look } from '../shared/look.js';
import { cleanText, MAX_NAME } from '../shared/protocol.js';

/** Where somebody fell asleep. Only means something on the same map. */
export interface Place { map: number; at: number; x: number; y: number; dir: number; table: number | null; seat: number | null; drink: number | null; wear: number }
export interface Account { id: string; mail: string; name: string; look: Look; made: number; seen: number; sessions: { h: string; at: number }[]; place?: Place; /** whom they blocked, and the name that one had */ blocked?: [string, string][] }
interface Code { h: string; until: number; tries: number; sent: number[] }

const SAVE = 20_000, HOUR = 3_600_000, KEEP = 180 * 86_400_000;
const TRIES = 5, PER_MAIL = 5, PER_IP = 12, IN_ALL = 90, GUESSES = 40, DEVICES = 10;

export class Accounts {
  private all = new Map<string, Account>(); private byMail = new Map<string, Account>(); private bySession = new Map<string, Account>();
  private codes = new Map<string, Code>();
  /** what the last hour brought: from one address of the internet, and in all */
  private asks = new Map<string, number[]>(); private guesses = new Map<string, number[]>();
  private pepper = randomBytes(32).toString('base64url');
  private dirty = false; private savedAt = 0; broken = false;

  /** `send` brings the code to the address; without it there are no accounts here. */
  constructor(private file?: string, private send?: (mail: string, code: string) => Promise<void>, private now: () => number = Date.now) {
    if (!file) return;
    let text = ''; try { text = readFileSync(file, 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') { this.broken = true; console.warn('accounts', (e as Error).message); } return; } // the first start
    try {
      const s = JSON.parse(text); if (typeof s.pepper !== 'string') throw new Error('no pepper'); this.pepper = s.pepper;
      for (const a of s.accounts as Account[]) this.add({ ...a, look: cleanLook(a.look) });
      for (const [k, c] of Object.entries(s.codes ?? {})) this.codes.set(k, c as Code);
    } catch (e) { console.warn('accounts', (e as Error).message); try { renameSync(file, `${file}.broken-${this.now()}`); } catch { this.broken = true; } }
  }
  get open() { return !!this.send && !this.broken; }
  list() { return this.all.values(); }
  private add(a: Account) { this.all.set(a.id, a); this.byMail.set(a.mail, a); for (const s of a.sessions) this.bySession.set(s.h, a); }
  private hash(what: string, v: string) { return createHmac('sha256', this.pepper).update(`${what}:${v}`).digest('base64url'); }
  /** One more within the last hour, unless there were too many already. */
  private count(map: Map<string, number[]>, k: string, most: number) {
    const t = this.now(), l = (map.get(k) ?? []).filter((x) => t - x < HOUR); if (l.length >= most) { map.set(k, l); return false; }
    l.push(t); map.set(k, l); return true;
  }

  /** REVIEW_LOGIN="address:six digits": the people of the app stores, who look at the game before they let it in, cannot get our emails. */
  private reviewer(mail: string) { const m = /^(\S+@\S+):(\d{6})$/.exec(process.env.REVIEW_LOGIN ?? ''); return m && cleanMail(m[1]) === mail ? m : null; }
  async code(address: unknown, ip: string): Promise<AccountTold> {
    if (!this.open) return { ok: false, why: 'off' };
    const mail = cleanMail(address), t = this.now(); if (!mail) return { ok: false, why: 'mail' };
    const k = this.hash('mail', mail), old = this.codes.get(k), sent = (old?.sent ?? []).filter((x) => t - x < HOUR);
    if (old?.h && sent.length && t - sent[sent.length - 1] < CODE_WAIT) return { ok: false, why: 'wait' };
    if (sent.length >= PER_MAIL || !this.count(this.asks, ip, PER_IP) || !this.count(this.asks, '*', IN_ALL)) return { ok: false, why: 'many' };
    const guest = this.reviewer(mail), code = guest ? guest[2] : String(randomInt(10 ** DIGITS)).padStart(DIGITS, '0');
    this.codes.set(k, { h: this.hash('code', `${k}${code}`), until: t + CODE_LASTS, tries: 0, sent: [...sent, t] }); this.dirty = true; this.save();
    if (guest) return { ok: true }; try { await this.send!(mail, code); return { ok: true }; } catch (e) {
      console.warn('mail', (e as Error).message); this.codes.set(k, { h: '', until: 0, tries: 0, sent }); this.dirty = true; return { ok: false, why: 'send' };
    }
  }
  /** Is this the code that was sent there? Works once. The key of the address, or what is wrong. */
  private proves(m: { mail?: unknown; code?: unknown }, ip: string): { k: string } | Extract<AccountTold, { ok: false }> {
    if (!this.open) return { ok: false, why: 'off' };
    const mail = cleanMail(m.mail), t = this.now(); if (!mail) return { ok: false, why: 'mail' };
    if (!this.count(this.guesses, ip, GUESSES)) return { ok: false, why: 'many' };
    const k = this.hash('mail', mail), c = this.codes.get(k);
    if (!c?.h || t > c.until || c.tries >= TRIES) return { ok: false, why: 'old' };
    c.tries++; this.dirty = true;
    const a1 = Buffer.from(this.hash('code', `${k}${typeof m.code === 'string' ? m.code.replace(/\s/g, '').slice(0, 20) : ''}`)), b1 = Buffer.from(c.h);
    if (a1.length !== b1.length || !timingSafeEqual(a1, b1)) return { ok: false, why: c.tries >= TRIES ? 'old' : 'code' };
    c.h = ''; c.until = 0; return { k };
  }
  /** Whose account a code opens, to delete it. Null: the address is right, but nobody has an account there. */
  byCode(m: { mail?: unknown; code?: unknown }, ip: string): { a: Account | null } | Extract<AccountTold, { ok: false }> { const p = this.proves(m, ip); return 'k' in p ? { a: this.byMail.get(p.k) ?? null } : p; }
  /** Gone for ever, with every session and code. */
  remove(a: Account) { this.all.delete(a.id); this.byMail.delete(a.mail); this.codes.delete(a.mail); for (const s of a.sessions) this.bySession.delete(s.h); this.dirty = true; this.save(); }
  /** `made`: runs for a new account, before anybody can use it. */
  login(m: { mail?: unknown; code?: unknown; name?: unknown; look?: unknown }, ip: string, made: (a: Account) => void = () => {}): AccountTold {
    const p = this.proves(m, ip); if (!('k' in p)) return p; const { k } = p, t = this.now();
    let a = this.byMail.get(k); const fresh = !a;
    if (!a) { a = { id: randomBytes(12).toString('base64url'), mail: k, name: cleanText(m.name, MAX_NAME), look: cleanLook(m.look), made: t, seen: t, sessions: [] }; made(a); this.add(a); }
    const session = randomBytes(32).toString('base64url'), h = this.hash('session', session);
    a.sessions.push({ h, at: t }); this.bySession.set(h, a); while (a.sessions.length > DEVICES) this.bySession.delete(a.sessions.shift()!.h);
    a.seen = t; this.dirty = true; this.save();
    return { ok: true, session, fresh, name: a.name, look: a.look };
  }
  /** Whose session this is. */
  of(session: unknown): Account | null {
    if (typeof session !== 'string' || !SESSION.test(session)) return null;
    const h = this.hash('session', session), a = this.bySession.get(h), s = a?.sessions.find((x) => x.h === h), t = this.now(); if (!a || !s) return null;
    if (t - s.at > KEEP) { this.out(session); return null; }
    if (t - s.at > HOUR) { s.at = a.seen = t; this.dirty = true; }
    return a;
  }
  out(session: unknown): AccountTold {
    if (typeof session === 'string') { const h = this.hash('session', session), a = this.bySession.get(h); if (a) { a.sessions = a.sessions.filter((s) => s.h !== h); this.bySession.delete(h); this.dirty = true; this.save(); } }
    return { ok: true };
  }
  touch() { this.dirty = true; }
  tick() {
    const t = this.now(); if (!this.dirty || t - this.savedAt < SAVE) return;
    for (const [k, c] of this.codes) if (t > c.until && !c.sent.some((x) => t - x < HOUR)) this.codes.delete(k);
    for (const m of [this.asks, this.guesses]) for (const [k, l] of m) if (!l.some((x) => t - x < HOUR)) m.delete(k);
    this.save();
  }
  save() {
    if (!this.file || !this.dirty || this.broken) return;
    this.savedAt = this.now();
    try { writeFileSync(`${this.file}.new`, JSON.stringify({ pepper: this.pepper, accounts: [...this.all.values()], codes: Object.fromEntries(this.codes) }), { mode: 0o600 }); renameSync(`${this.file}.new`, this.file); this.dirty = false; } catch (e) { console.warn('accounts', (e as Error).message); }
  }
}
