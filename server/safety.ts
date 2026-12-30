/**
 * Keeps the town a decent place: who blocked whom, reports about people, and who has to be quiet or stay away for a while.
 * Reports go into one small file and by email to whoever looks after the town (REPORT_TO). A report holds the last lines the
 * reported one wrote, nothing else of what people say is ever kept. After KEEP it is deleted.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { cleanText } from '../shared/protocol.js';
import { isReason, MAX_LETTER, MAX_NOTE, REASONS, type Reason } from '../shared/safety.js';

const HOUR = 3_600_000, DAY = 24 * HOUR, KEEP = 90 * DAY;
/** Lines of each person that a report takes along, and how old they may be. */
const LINES = 10, FRESH = 20 * 60_000;
/** Reports one person may write in an hour; letters from one address, and in all. */
const PER_HOUR = 5, LETTERS = 3, LETTERS_ALL = 40;
/** So many different people within a day, and somebody is quiet until a person has looked, but no longer than a day. */
const MANY = 3;
/** What whoever looks after the town can decide. */
export const DEEDS = { hush: DAY, week: 7 * DAY, out: 30 * DAY, fine: 0 } as const;
export type Deed = keyof typeof DEEDS;

/** Somebody as the town knows them. `net`: where a guest comes from, hashed; an account is known without. */
export interface Who { id: string; name: string; net?: string }
export interface Report { n: string; at: number; by: string; byNet?: string; who: Who; why: Reason; note: string; lines: string[]; done?: Deed }
interface Ban { until: number; /** may not even come in */ out: boolean; /** decided by numbers, not by a person */ auto?: boolean }
export type Post = (to: string, subject: string, text: string) => Promise<void>;

export class Safety {
  private blocks = new Map<string, Map<string, string>>(); private said = new Map<string, { at: number; text: string }[]>();
  private reports: Report[] = []; private bans = new Map<string, Ban>(); private often = new Map<string, number[]>();
  private secret = randomBytes(32).toString('base64url'); private dirty = false; private broken = false;
  constructor(private file?: string, private post?: Post, private to = '', private site = '', private now: () => number = Date.now) {
    if (!file) return;
    let text = ''; try { text = readFileSync(file, 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') { this.broken = true; console.warn('safety', (e as Error).message); } return; }
    try { const s = JSON.parse(text); if (typeof s.secret !== 'string') throw new Error('no secret'); this.secret = s.secret; this.reports = s.reports ?? []; this.bans = new Map(Object.entries(s.bans ?? {})); }
    catch (e) { console.warn('safety', (e as Error).message); try { renameSync(file, `${file}.broken-${now()}`); } catch { this.broken = true; } }
  }

  /* ---------- who does not want to hear from whom ---------- */
  block(id: string, whom: string, name: string, on: boolean, most: number) { let l = this.blocks.get(id); if (!l) this.blocks.set(id, (l = new Map())); if (!on) l.delete(whom); else if (l.size < most || l.has(whom)) l.set(whom, name); }
  blocked(by: string, whom: string) { return !!this.blocks.get(by)?.has(whom); }
  /** Either of them wants nothing from the other: then nothing goes across, in both directions. */
  apart(a: string, b: string) { return this.blocked(a, b) || this.blocked(b, a); }
  blocksOf(id: string): [string, string][] { return [...(this.blocks.get(id) ?? [])]; }
  loadBlocks(id: string, l: [string, string][]) { this.blocks.set(id, new Map(l)); }
  left(id: string) { this.blocks.delete(id); }

  /* ---------- reports ---------- */
  net(ip: string) { return ip ? createHmac('sha256', this.secret).update(`net:${ip}`).digest('base64url').slice(0, 16) : undefined; }
  private count(k: string, most: number) { const t = this.now(), l = (this.often.get(k) ?? []).filter((x) => t - x < HOUR); if (l.length >= most) { this.often.set(k, l); return false; } l.push(t); this.often.set(k, l); return true; }
  /** A line somebody wrote; forgotten soon unless they are reported for it. */
  heard(id: string, text: string) { const t = this.now(), l = (this.said.get(id) ?? []).filter((x) => t - x.at < FRESH); l.push({ at: t, text }); this.said.set(id, l.slice(-LINES)); }
  /** Whom that made quiet, if anybody. False: too many reports from this one. */
  report(by: Who, who: Who, why: unknown, note: unknown): boolean | 'hushed' {
    if (!isReason(why) || by.id === who.id) return false;
    const t = this.now(), old = this.reports.find((r) => r.by === by.id && r.who.id === who.id && !r.done && t - r.at < DAY); if (old) return true; // once is enough
    if (!this.count(`by:${by.id}`, PER_HOUR) || (by.net && !this.count(`net:${by.net}`, PER_HOUR * 3))) return false;
    const r: Report = { n: randomBytes(9).toString('base64url'), at: t, by: by.id, ...(by.net && { byNet: by.net }), who, why, note: cleanText(note, MAX_NOTE), lines: (this.said.get(who.id) ?? []).filter((x) => t - x.at < FRESH).map((x) => x.text) };
    this.reports.push(r); this.dirty = true;
    const same = this.reports.filter((o) => o.who.id === who.id && !o.done && t - o.at < DAY), people = new Set(same.map((o) => o.byNet ?? o.by)).size, hush = people >= MANY && !this.quiet(who.id, who.net);
    if (hush) this.ban(who, DAY, false, true);
    this.save(); this.write(r, people, hush); return hush ? 'hushed' : true;
  }
  private write(r: Report, people: number, hush: boolean) {
    const at = new Date(r.at).toLocaleString('mk-MK', { timeZone: 'Europe/Skopje' });
    this.mail(`Пријава: ${r.who.name}, ${REASONS[r.why]}`, [`Кој: ${r.who.name} (${r.who.net ? 'гостин' : 'профил'}, ${r.who.id})`, `Зошто: ${REASONS[r.why]}`, `Кога: ${at}`, r.note && `Забелешка: ${r.note}`, `Пријавиле во последните 24 часа: ${people}`, hush && 'Веќе е без глас и пораки за 24 часа, додека не одлучиш.', '', r.lines.length ? `Последни пораки:\n${r.lines.map((l) => `  ${l}`).join('\n')}` : 'Нема напишани пораки во последните 20 минути.', '', `Одлучи тука: ${this.site}/moderate.html#${this.token(r.n)}`].filter((l) => l !== false && (l !== undefined)).join('\n'));
  }
  private mail(subject: string, text: string) { if (this.post && this.to) void this.post(this.to, subject, text).catch((e) => console.warn('report mail', (e as Error).message)); }
  private sign(n: string) { return createHmac('sha256', this.secret).update(`report:${n}`).digest('base64url').slice(0, 32); }
  token(n: string) { return `${n}.${this.sign(n)}`; }
  /** The report behind a link from an email. */
  read(token: unknown): Report | undefined {
    if (typeof token !== 'string' || token.length > 100) return; const [n, s = ''] = token.split('.'), a = Buffer.from(this.sign(n)), b = Buffer.from(s);
    return a.length === b.length && timingSafeEqual(a, b) ? this.reports.find((r) => r.n === n) : undefined;
  }
  /** A person decided. It counts for every open report about the same one. */
  decide(r: Report, deed: Deed) { for (const o of this.reports) if (o.who.id === r.who.id && (!o.done || o === r)) o.done = deed; this.pardon(r.who); if (DEEDS[deed]) this.ban(r.who, DEEDS[deed], deed === 'out'); this.dirty = true; this.save(); }
  open() { return this.reports.filter((r) => !r.done).length; }

  /* ---------- quiet, or away ---------- */
  private keys(id: string, net?: string) { return [`id:${id}`, ...(net ? [`net:${net}`] : [])]; }
  private pardon(w: Who) { for (const k of this.keys(w.id, w.net)) this.bans.delete(k); }
  /** Many guests may share one address, so there it never lasts longer than a day. */
  private ban(w: Who, ms: number, out: boolean, auto = false) { const t = this.now(); this.bans.set(`id:${w.id}`, { until: t + ms, out, ...(auto && { auto }) }); if (w.net) this.bans.set(`net:${w.net}`, { until: t + Math.min(ms, DAY), out, ...(auto && { auto }) }); this.dirty = true; }
  private of(id: string, net?: string) { const t = this.now(); return this.keys(id, net).flatMap((k) => { const b = this.bans.get(k); return b && b.until > t ? [b] : []; }); }
  /** No voice and no messages. */
  quiet(id: string, net?: string) { return this.of(id, net).length > 0; }
  /** How long they may not come in, in ms. */
  away(id: string, net?: string) { return Math.max(0, ...this.of(id, net).filter((b) => b.out).map((b) => b.until - this.now())); }

  /* ---------- letters from the contact page ---------- */
  letter(from: string, text: unknown, ip: string) {
    const said = typeof text === 'string' ? text.replace(/[^\P{Cc}\n]/gu, ' ').trim().slice(0, MAX_LETTER) : ''; if (said.length < 5 || !this.post || !this.to) return false;
    if (!this.count(`letter:${this.net(ip)}`, LETTERS) || !this.count('letters', LETTERS_ALL)) return false;
    this.mail('Порака од страницата за контакт', `Одговор на: ${from || 'не остави адреса'}\n\n${said}`); return true;
  }
  get reachable() { return !!this.post && !!this.to; }

  /** An account was deleted: nothing here names them any more, neither what they wrote nor whom they reported. A ban stays until it ends, by a hash only. */
  erase(id: string) {
    const gone = createHash('sha256').update(`${this.secret}${id}`).digest('base64url').slice(0, 12);
    this.reports = this.reports.filter((r) => r.who.id !== id); for (const r of this.reports) if (r.by === id) r.by = gone;
    this.said.delete(id); this.blocks.delete(id); for (const l of this.blocks.values()) l.delete(id); this.dirty = true; this.save();
  }
  tick() {
    const t = this.now(), n = this.reports.length; this.reports = this.reports.filter((r) => t - r.at < KEEP); if (n !== this.reports.length) this.dirty = true;
    for (const [k, b] of this.bans) if (b.until <= t) { this.bans.delete(k); this.dirty = true; }
    for (const [k, l] of this.said) if (t - l[l.length - 1].at > FRESH) this.said.delete(k);
    for (const [k, l] of this.often) if (!l.some((x) => t - x < HOUR)) this.often.delete(k);
    this.save();
  }
  save() {
    if (!this.dirty || !this.file || this.broken) return;
    try { writeFileSync(`${this.file}.new`, JSON.stringify({ secret: this.secret, reports: this.reports, bans: Object.fromEntries(this.bans) }), { mode: 0o600 }); renameSync(`${this.file}.new`, this.file); this.dirty = false; } catch (e) { console.warn('safety', (e as Error).message); }
  }
}
