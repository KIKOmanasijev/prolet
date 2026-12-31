/** All counters and the field together, so that the town only has to know one. */
import type { Craft } from '../shared/trade.js';
import { Barber } from './barber.js';
import { Field } from './field.js';
import { Mechanic } from './mechanic.js';
import { Seller } from './seller.js';
import { isCraft, type Guild } from './trades.js';

export class Trades {
  readonly barber: Barber; readonly mechanic: Mechanic; readonly seller: Seller; readonly field: Field;
  constructor(h: Guild) { this.barber = new Barber(h); this.mechanic = new Mechanic(h); this.seller = new Seller(h); this.field = new Field(h); }
  private get all() { return [this.barber, this.mechanic, this.seller, this.field]; }
  private of(c: Craft) { return this[c]; }
  /** Behind which counter? */
  at(id: string): Craft | undefined { return this.all.find((b) => b.on(id))?.craft; }
  on(id: string) { return this.all.some((b) => b.on(id)); }
  working(id: string) { return this.all.some((b) => b.working(id)); }
  message(id: string, m: { c?: unknown; do?: unknown; n?: unknown; i?: unknown; s?: unknown; o?: unknown }) {
    if (!isCraft(m.c)) return;
    if (m.do === 'old') return this.barber.old(id); if (m.do === 'no') { this.barber.no(id); return this.mechanic.no(id); }
    if (m.do === 'want') return this.barber.want(id, m.o); if (m.do === 'ask') return this.mechanic.ask(id);
    if (m.do === 'take' && this.on(id) && !this.of(m.c).on(id)) return; this.of(m.c).message(id, m);
  }
  /** Out of it all, and nobody's fault: prison, or carried away. Also as a customer. */
  drop(id: string) { for (const b of this.all) b.leave(id, '', true); this.barber.no(id); this.mechanic.no(id); }
  back(id: string) { for (const b of this.all) b.back(id); }
  step() { for (const b of this.all) b.step(); }
}
