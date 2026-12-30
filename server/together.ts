/** What people do with each other: greetings, gifts, questions and their answers. Money and things change hands in one step, here, or not at all. */
import { ITEMS, type ItemId } from '../shared/bag.js';
import { DRINKS } from '../shared/drinks.js';
import { levelOf, PRICES } from '../shared/jobs.js';
import type { Player, ServerMsg } from '../shared/protocol.js';
import { cannot, GROWN, isAct, isGivable, MOST_GIFT, NEWCOMER, SOLO, STRAY, THINK, WAITS, type Act, type Asked } from '../shared/together.js';
import { count, put, room, take } from './bag.js';
import type { Kept } from './purse.js';

/** Somebody in town. `here`: their browser is connected right now. */
export interface Folk { p: Player; here: boolean; purse?: Kept }
/** What this needs from the town. */
export interface Host {
  now(): number; dice(): number; who(id: unknown): Folk | undefined;
  tell(id: string, m: ServerMsg): void; /** to everybody who can see this person */ near(p: Player, m: ServerMsg): void;
  /** money and experience come or go */ pay(id: string, den: number, xp: number, what: string): void;
  /** something in this purse's bag changed */ bag(k: Kept): void;
  /** does the police have them? */ held(id: string): boolean;
  /** onto a free chair, or a free seat that is not the driver's; false: there is none */ seat(id: string, table: number): boolean; ride(id: string, car: number): boolean;
  /** a drink into their hand, or onto their table */ drink(id: string, drink: number): void;
}
interface Offer { n: number; from: string; to: string; what: Asked; at: number; item?: ItemId; drink?: number; /** they do not want to hear from this one */ quiet: boolean }
interface Duel { a: string; b: string; at: number; hands: Map<string, number> }

const RICH = 1_000_000, GAP = 1200, FRIENDS = 600_000;
const pair = (a: string, b: string) => [a, b].sort().join();

export class Together {
  private offers = new Map<number, Offer>();
  private duels = new Map<number, Duel>();
  /** who walks with whom: follower to leader */ private walks = new Map<string, string>();
  private blocks = new Map<string, Set<string>>();
  /** who gave money last, when */ private gave = new Map<string, number>();
  /** after a no: how often, and when one may ask again */ private noes = new Map<string, { n: number; until: number }>();
  private friends = new Map<string, number>();
  private n = 0;
  constructor(private h: Host) {}

  private note(id: string, text: string) { this.h.tell(id, { t: 'note', text }); }
  private blocked(by: string, whom: string) { return !!this.blocks.get(by)?.has(whom); }
  /** Doing something together counts a little, once in ten minutes for each pair. */
  private bond(a: string, b: string) { const k = pair(a, b), t = this.h.now(); if (t - (this.friends.get(k) ?? -Infinity) < FRIENDS) return; this.friends.set(k, t); for (const id of [a, b]) this.h.pay(id, 0, 3, 'Good company'); }

  act(id: string, m: { what?: unknown; to?: unknown; den?: unknown; item?: unknown; drink?: unknown }) {
    const { h } = this, a = h.who(id), b = h.who(m.to), what = m.what; if (!a || !isAct(what) || a.p === b?.p) return;
    if (!b) { if (what === 'wave' || what === 'nice') h.near(a.p, { t: 'act', what, a: id, line: Math.floor(h.dice() * 1000) }); return; } // to the waiter and the like, who live in every browser
    const drink = Number.isInteger(m.drink) && DRINKS[m.drink as number] ? (m.drink as number) : undefined, item = isGivable(m.item) ? m.item : undefined;
    if ((what === 'drink' && drink === undefined) || (what === 'thing' && !item)) return;
    const why = this.refused(what, a, b, drink); if (why) return this.note(id, why);
    if (SOLO.includes(what as never) && what !== 'money') return h.near(a.p, { t: 'act', what: what as 'wave' | 'nice', a: id, ...(!this.blocked(b.p.id, id) && { b: b.p.id }), line: Math.floor(h.dice() * 1000) });
    if (what === 'money') return this.money(a, b, m.den);
    this.ask(a, b, { what: what as Asked, item, drink });
  }
  /** Why not, now. Asked again when the answer comes. */
  private refused(what: Act, a: Folk, b: Folk, drink?: number): string | null {
    if (!a.here || !b.here) return `${(a.here ? b : a).p.name} is not here right now`;
    if (/^(walk|table|car|hug|dance)$/.test(what) && (this.h.held(a.p.id) || this.h.held(b.p.id))) return 'Not while the police is involved';
    return cannot(what, a.p, b.p, { drink });
  }

  /* ---------- money and things ---------- */
  private money(a: Folk, b: Folk, den: unknown) {
    const { h } = this, t = h.now(), from = a.p.id, to = b.p.id; if (!a.purse) return;
    if (typeof den !== 'number' || !Number.isInteger(den) || den < 1 || den > MOST_GIFT) return this.note(from, `Whole denars, from 1 to ${MOST_GIFT}`);
    if (t - (this.gave.get(from) ?? -Infinity) < GAP) return; // a second click is not a second gift
    if (!b.purse || b.purse === a.purse) return this.note(from, b.purse ? 'That is your own purse' : `${b.p.name} has no purse yet`);
    if (this.blocked(to, from)) return this.note(from, `${b.p.name} takes nothing right now`);
    if (a.purse.coins < den) return this.note(from, `You have ${a.purse.coins} ден`);
    if (b.purse.coins + den > RICH) return this.note(from, `${b.p.name} has more than enough`);
    const gave = a.purse.gave ?? 0; if (levelOf(a.purse.xp) < GROWN && gave + den > NEWCOMER) return this.note(from, `Until level ${GROWN} you can give away ${NEWCOMER} ден in all${gave < NEWCOMER ? `: ${NEWCOMER - gave} ден left` : ''}`);
    this.gave.set(from, t); a.purse.gave = Math.min(RICH, gave + den);
    h.pay(from, -den, 0, `For ${b.p.name}`); h.pay(to, den, 0, `From ${a.p.name}`);
    this.note(to, `${a.p.name} gives you ${den} ден`); h.near(a.p, { t: 'act', what: 'give', a: from, b: to });
  }
  private thing(a: Folk, b: Folk, item: ItemId): string | null {
    if (!a.purse || !b.purse || a.purse === b.purse || !room(b.purse, item)) return `${b.p.name} has no room for that`;
    return count(a.purse, item) ? null : `${a.p.name} no longer has it`;
  }

  /* ---------- questions ---------- */
  private ask(a: Folk, b: Folk, o: { what: Asked; item?: ItemId; drink?: number }) {
    const { h } = this, t = h.now(), from = a.p.id, to = b.p.id, name = b.p.name;
    if ((this.noes.get(`${from}>${to}`)?.until ?? 0) > t) return this.note(from, `Give ${name} a moment`);
    if (o.item) { const why = this.thing(a, b, o.item); if (why) return this.note(from, why); }
    if (o.what === 'drink' && (a.purse?.coins ?? 0) < PRICES[o.drink!]) return this.note(from, `That costs ${PRICES[o.drink!]} ден, and you have ${a.purse?.coins ?? 0}`);
    if (o.what === 'walk' && this.walks.get(to) === from) return this.note(from, `${name} walks with you already`);
    // Both want the same: that is a yes
    const back = [...this.offers.values()].find((q) => q.from === to && q.to === from && q.what === o.what && !q.item && o.what !== 'drink' && !q.quiet); if (back) return this.reply(from, { n: back.n, yes: true });
    const mine = [...this.offers.values()].find((q) => q.from === from);
    if (mine) { if (mine.to === to && mine.what === o.what && mine.item === o.item && mine.drink === o.drink) return; this.end(mine, 'gone'); }
    const quiet = this.blocked(to, from); if (!quiet && [...this.offers.values()].filter((q) => q.to === to && !q.quiet).length >= 3) return this.note(from, `Everybody asks ${name} something right now`);
    const q: Offer = { ...o, n: ++this.n, from, to, at: t, quiet }; this.offers.set(q.n, q); this.show(q);
  }
  private show(q: Offer, only?: string) { for (const id of q.quiet ? [q.from] : [q.from, q.to]) if (!only || only === id) this.h.tell(id, { t: 'offer', n: q.n, from: q.from, to: q.to, what: q.what, item: q.item, drink: q.drink, left: Math.max(0, q.at + WAITS - this.h.now()) }); }
  private end(q: Offer, how: 'yes' | 'no' | 'late' | 'gone') { if (!this.offers.delete(q.n)) return; for (const id of q.quiet ? [q.from] : [q.from, q.to]) this.h.tell(id, { t: 'offered', n: q.n, how }); }

  reply(id: string, m: { n?: unknown; yes?: unknown }) {
    const q = this.offers.get(m.n as number), { h } = this; if (!q || q.to !== id || q.quiet) return;
    if (h.now() - q.at > WAITS) return this.end(q, 'late');
    const key = `${q.from}>${q.to}`;
    if (m.yes !== true) { const n = (this.noes.get(key)?.n ?? 0) + 1; this.noes.set(key, { n, until: h.now() + (n > 1 ? 60_000 : 8000) }); return this.end(q, 'no'); }
    // Gone before anything happens: whatever comes next, this question cannot be answered twice
    const a = h.who(q.from), b = h.who(q.to), why = !a || !b ? 'Too late' : this.refused(q.what, a, b, q.drink); this.end(q, why ? 'gone' : 'yes');
    if (why) { for (const who of [q.from, q.to]) this.note(who, why); return; }
    this.noes.delete(key);
    const no = this.go(q, a!, b!); if (no) { for (const who of [q.from, q.to]) this.note(who, no); return; }
    this.bond(q.from, q.to);
  }
  /** They said yes. What is wrong, or null. */
  private go(q: Offer, a: Folk, b: Folk): string | null {
    const { h } = this, from = a.p.id, to = b.p.id, show = (what: 'shake' | 'hug' | 'dance' | 'toast' | 'give') => h.near(a.p, { t: 'act', what, a: from, b: to });
    switch (q.what) {
      case 'shake': case 'hug': case 'dance': case 'toast': show(q.what); return null;
      case 'rps': {
        if ([...this.duels.values()].some((d) => [d.a, d.b].some((x) => x === from || x === to))) return 'One game at a time';
        this.duels.set(q.n, { a: from, b: to, at: h.now(), hands: new Map() });
        h.tell(from, { t: 'duel', n: q.n, with: to, left: THINK }); h.tell(to, { t: 'duel', n: q.n, with: from, left: THINK }); return null;
      }
      case 'walk': this.part(to); if (this.walks.get(from) === to) this.part(from); this.walks.set(to, from); for (const id of [from, to]) h.tell(id, { t: 'walk', lead: from, who: to, on: true }); return null;
      case 'table': return h.seat(to, a.p.table!) ? null : 'Every chair at this table is taken';
      case 'car': return h.ride(to, a.p.car!) ? null : 'There is no free seat, or the car is moving';
      case 'drink': {
        const den = PRICES[q.drink!]; if (!a.purse || a.purse.coins < den) return `${a.p.name} cannot pay for it any more`;
        h.pay(from, -den, 0, `${DRINKS[q.drink!]} for ${b.p.name}`); h.drink(to, q.drink!); this.note(to, `${a.p.name} buys you: ${DRINKS[q.drink!].toLowerCase()}. Наздравје!`); show('give'); return null;
      }
      case 'thing': {
        const item = q.item!, why = this.thing(a, b, item); if (why || !take(a.purse!, item)) return why ?? 'It is gone';
        put(b.purse!, item); h.bag(a.purse!); h.bag(b.purse!); show('give');
        this.note(to, `${a.p.name} gives you: ${ITEMS[item].name.toLowerCase()}. It is in your bag.`); return null;
      }
    }
  }

  /* ---------- rock, paper, scissors ---------- */
  pick(id: string, m: { n?: unknown; hand?: unknown }) {
    const d = this.duels.get(m.n as number); if (!d || (d.a !== id && d.b !== id) || d.hands.has(id) || ![0, 1, 2].includes(m.hand as number)) return;
    d.hands.set(id, m.hand as number); if (d.hands.size === 2) this.reveal(m.n as number, d);
  }
  private reveal(n: number, d: Duel) {
    this.duels.delete(n); const a = this.h.who(d.a); if (!a) return;
    const hand = (id: string) => d.hands.get(id) ?? Math.floor(this.h.dice() * 3) % 3; this.h.near(a.p, { t: 'act', what: 'rps', a: d.a, b: d.b, v: [hand(d.a), hand(d.b)] });
  }

  /** This one goes their own way again. */
  part(who: string) { const lead = this.walks.get(who); if (lead === undefined) return; this.walks.delete(who); for (const id of [lead, who]) this.h.tell(id, { t: 'walk', lead, who, on: false }); }
  /** Whoever leads can end it as well. */
  alone(id: string) { this.part(id); for (const [who, lead] of [...this.walks]) if (lead === id) this.part(who); }
  block(id: string, m: { id?: unknown; on?: unknown }) {
    if (typeof m.id !== 'string' || m.id.length > 64 || m.id === id) return;
    let mine = this.blocks.get(id); if (!mine) this.blocks.set(id, (mine = new Set()));
    if (m.on !== true) { mine.delete(m.id); return; }
    if (mine.size >= 200) return; mine.add(m.id); for (const q of [...this.offers.values()]) if (q.from === m.id && q.to === id) this.end(q, 'no');
  }
  /** Back after a new connection: what they were asked is still there. */
  back(id: string) { for (const q of this.offers.values()) if (q.from === id || (q.to === id && !q.quiet)) this.show(q, id); }
  left(id: string) {
    for (const q of [...this.offers.values()]) if (q.from === id || q.to === id) this.end(q, 'gone');
    for (const [n, d] of this.duels) if (d.a === id || d.b === id) { this.duels.delete(n); this.note(d.a === id ? d.b : d.a, 'The game is over: nobody is there any more'); }
    for (const [who, lead] of [...this.walks]) if (who === id || lead === id) this.part(who);
    this.blocks.delete(id); this.gave.delete(id);
  }
  /** Every second or so. */
  tick() {
    const t = this.h.now();
    for (const q of [...this.offers.values()]) if (t - q.at > WAITS) this.end(q, 'late');
    for (const [n, d] of [...this.duels]) if (t - d.at > THINK + 1500) this.reveal(n, d);
    for (const [who, lead] of [...this.walks]) { const a = this.h.who(lead)?.p, b = this.h.who(who)?.p; if (!a || !b || a.car != null || b.car != null || b.table !== null || a.table !== null || Math.hypot(a.x - b.x, a.y - b.y) > STRAY) this.part(who); }
    for (const [k, x] of this.noes) if (t > x.until + 120_000) this.noes.delete(k);
    for (const [k, at] of this.friends) if (t - at > FRIENDS) this.friends.delete(k);
  }
}
