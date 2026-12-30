/** Behind the counter of Сетек. A player who buys a tool has it at once and pays what it always costs; whoever works here wraps it and gives the change. */
import type { Grade } from '../shared/careers.js';
import { EXACT, fits, FITS, givenFor, GOODS, REAL, sold, sumOf, TRAITS, TWO, WORTH, type Box, type Need, type SellerTask } from '../shared/seller.js';
import { Bench, type Desk, type Guild } from './trades.js';

type D = Desk<SellerTask>;
/** So long somebody may still wrap what was bought. */
const OFFER = 60_000;

export class Seller extends Bench<'seller'> {
  private bought: { id: string; name: string; tool: string; den: number; at: number }[] = [];
  constructor(h: Guild) { super(h, 'seller'); }
  /** A player bought this just now. */
  offer(id: string, tool: string, den: number) { this.bought = [...this.bought.filter((q) => q.id !== id), { id, name: this.h.mine(id)?.name ?? '', tool, den, at: this.h.now() }].slice(-10); }
  private mine(id: string) { const u = this.h.purse(id); return this.rank(id) < REAL ? undefined : this.bought.find((q) => q.id !== id && this.h.now() - q.at < OFFER && this.h.purse(q.id) !== u); }
  protected waiting(id: string) { return !!this.mine(id); }

  private price(g: number, rank: number) { const [a, b] = GOODS[g].den, den = (a + Math.floor(this.h.dice() * (b - a + 1)) % (b - a + 1)) * 100; return rank < EXACT ? den : den - this.pick([1, 5, 10, 20, 35, 51]); }
  protected next(id: string) {
    const rank = this.rank(id), q = this.mine(id), all = GOODS.map((_, i) => i);
    if (q) { this.bought = this.bought.filter((x) => x !== q); const others = this.shuffled(all).slice(0, 3).map((g): Box => ({ g, den: this.price(g, 1) })); return { who: q.name, real: q.id, min: WORTH.real, task: { needs: [{ g: -1, say: 0, tool: q.tool }], boxes: this.shuffled([{ g: -1, den: q.den, tool: q.tool }, ...others]), slips: 0 } }; }
    const two = rank >= TWO && this.h.dice() < 0.6, wanted = this.shuffled(all).slice(0, two ? 2 : 1), needs: Need[] = [], boxes: Box[] = [];
    for (const g of wanted) {
      const say = Math.floor(this.h.dice() * GOODS[g].says.length) % GOODS[g].says.length; if (rank < FITS) { needs.push({ g, say }); boxes.push({ g, den: this.price(g, rank) }); continue; }
      // Three of a kind: one costs too much, one is not like that, one is right
      const [t, no] = this.shuffled(TRAITS.map((_, i) => i)), right: Box = { g, den: this.price(g, rank), trait: t }, most = Math.ceil((right.den * 1.1) / 100) * 100; needs.push({ g, say, most, trait: t });
      boxes.push(right, { g, den: Math.max(right.den + 100, most + this.pick([200, 400, 700])), trait: t }, ...(two ? [] : [{ g, den: Math.max(100, right.den - this.pick([0, 100])), trait: no }]));
    }
    for (const g of this.shuffled(all.filter((i) => !wanted.includes(i))).slice(0, rank < FITS ? 3 : two ? 2 : 3)) boxes.push({ g, den: this.price(g, rank), ...(rank >= FITS && { trait: this.pick(TRAITS.map((_, i) => i)) }) });
    return { who: this.someone(), min: two ? WORTH.two : WORTH.one, task: { needs, boxes: this.shuffled(boxes), slips: 0 } };
  }

  protected press(id: string, d: D, m: { do?: unknown; i?: unknown; o?: unknown }) {
    const k = d.task, end = (g: Grade, why: string) => this.finish(id, d, g, why); k.says = undefined;
    if (m.do === 'give' && !k.till && Number.isInteger(m.i)) {
      const b = k.boxes[m.i as number]; if (!b || b.off || b.sold) return this.tell(id); d.begun = true; const open = this.open(k), n = open.find((q) => fits(b, q));
      if (!n) { b.off = true; k.slips++; const like = open.find((q) => q.g === b.g && q.tool === b.tool); k.says = !like ? 'Не, не ми треба тоа.' : like.most !== undefined && b.den > like.most ? 'Леле, прескапо е за мене!' : `Јас барав ${TRAITS[like.trait!]}.`; return k.slips > 2 ? end(3, 'три пати погрешна кутија') : this.tell(id); }
      b.sold = true; if (!this.open(k).length) { const den = k.boxes.reduce((s, q) => s + (q.sold ? q.den : 0), 0); k.till = { den, given: givenFor(den), help: this.rank(id) < EXACT }; } return this.tell(id);
    }
    if (m.do === 'change' && k.till) {
      const sum = sumOf(m.o), due = k.till.given - k.till.den; if (sum === null) return this.tell(id);
      if (sum > due) return end(Math.max(2, sold(k.slips)) as Grade, `даде ${sum - due} ден повеќе кусур`);
      if (sum < due) { k.slips++; k.says = `Чекај, ми фалат уште ${due - sum} ден!`; return k.slips > 2 ? end(3, 'кусурот не се погоди') : this.tell(id); }
      const g = sold(k.slips); if (d.real && this.h.mine(d.real)) this.note(d.real, `${this.h.mine(id)?.name ?? ''} ти ја спакува алатката: „${k.needs[0].tool}“. Со среќа!`); return end(g, g ? 'не беше од прва' : 'сѐ до последен денар');
    }
    this.tell(id);
  }
  /** What is still wanted. */
  private open(k: SellerTask) { const got = k.boxes.filter((b) => b.sold); return k.needs.filter((n) => !got.some((b) => fits(b, n))); }
}
