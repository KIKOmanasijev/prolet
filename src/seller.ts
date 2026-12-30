/** Behind the counter of Сетек on the screen: the shelf, and the till with notes and coins. */
import { CASH, GOODS, TRAITS, type Need, type SellerTask } from '../shared/seller.js';
import type { Duty } from '../shared/trade.js';
import { coins } from './effects.js';
import { make, push, type Tools, type View } from './trade.js';

const den = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
/** Drawn in a square of 48, by the order of GOODS; the last one is a wrapped tool. */
const W = '#e9eef6', G = '#8b95aa', D = '#2a2f42', R = '#e0604e', Y = '#f2c14e', B = '#5aa6e0';
const PICS = [
  `<path d="M6 12h22a9 9 0 0 1 0 18H6z" fill="${R}"/><path d="M18 30h9l-3 13h-7z" fill="${D}"/><circle cx="29" cy="21" r="5" fill="${W}"/>`,
  `<rect x="7" y="17" width="34" height="23" rx="6" fill="${G}"/><rect x="13" y="8" width="9" height="13" rx="2" fill="${Y}"/><rect x="26" y="8" width="9" height="13" rx="2" fill="${Y}"/><rect x="37" y="24" width="7" height="5" fill="${D}"/>`,
  `<path d="M5 36c2-13 11-18 22-18h14l3 18z" fill="${B}"/><path d="M18 18c0-9 20-9 21 0" fill="none" stroke="${D}" stroke-width="5"/><rect x="5" y="36" width="39" height="4" fill="${W}"/>`,
  `<path d="M12 8h9l10 27" fill="none" stroke="${G}" stroke-width="5"/><rect x="5" y="35" width="24" height="7" rx="3" fill="${D}"/><circle cx="34" cy="33" r="10" fill="${R}"/><circle cx="34" cy="33" r="4" fill="${W}"/>`,
  `<circle cx="24" cy="18" r="15" fill="none" stroke="${G}" stroke-width="3"/><path d="M24 18c-9-3-9-12 0-12 2 5 2 8 0 12 9-3 14 5 9 10-6-1-8-5-9-10-1 9-10 11-13 5 3-5 8-6 13-5" fill="${B}"/><path d="M22 33h4v8h9v4H13v-4h9z" fill="${D}"/>`,
  `<rect x="7" y="9" width="34" height="30" rx="4" fill="${W}"/><path d="M13 15v18M19 15v18M25 15v18M31 15v18" stroke="${R}" stroke-width="4"/><path d="M12 39v5M36 39v5" stroke="${D}" stroke-width="4"/>`,
  `<path d="M13 12h20l4 29H9z" fill="${W}"/><path d="M35 17c11 0 10 16 1 17" fill="none" stroke="${D}" stroke-width="4"/><path d="M13 12l-7 6 5 4z" fill="${W}"/><rect x="17" y="6" width="12" height="5" rx="2" fill="${D}"/><rect x="16" y="22" width="12" height="14" rx="2" fill="${B}"/>`,
  `<rect x="8" y="9" width="30" height="13" rx="6" fill="${R}"/><path d="M14 22v9M28 22v9" stroke="${D}" stroke-width="3"/><path d="M10 31h8v9h-8zM24 31h8v9h-8z" fill="none" stroke="${G}" stroke-width="3"/>`,
  `<rect x="4" y="9" width="40" height="26" rx="3" fill="${D}"/><rect x="7" y="12" width="34" height="20" fill="${B}"/><path d="M16 40h16M24 35v5" stroke="${D}" stroke-width="4"/>`,
  `<path d="M8 30V24a16 16 0 0 1 32 0v6" fill="none" stroke="${D}" stroke-width="5"/><rect x="4" y="27" width="11" height="15" rx="4" fill="${R}"/><rect x="33" y="27" width="11" height="15" rx="4" fill="${R}"/>`,
  `<path d="M17 6h14l8 18H9z" fill="${Y}"/><path d="M24 24v14" stroke="${G}" stroke-width="4"/><rect x="13" y="38" width="22" height="5" rx="2" fill="${D}"/>`,
  `<rect x="6" y="10" width="36" height="32" rx="6" fill="${G}"/><path d="M15 24a9 9 0 0 1 18 0z" fill="${W}"/><path d="M24 24l4-6" stroke="${R}" stroke-width="2.500"/>`,
];
const TOOL = `<rect x="7" y="14" width="34" height="28" rx="3" fill="#c98d4b"/><path d="M24 14v28M7 26h34" stroke="${R}" stroke-width="4"/><path d="M24 14c-12-1-9-11 0-3 9-8 12 2 0 3" fill="${R}"/>`;
function picture(g: number) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = PICS[g] ?? TOOL; return s; } // only constants from above
const says = (n: Need) => (n.tool ? `Ја зедов „${n.tool}“. Може да ми се спакува?` : `${GOODS[n.g].says[n.say]}${n.most === undefined ? '' : ` Сакам ${TRAITS[n.trait!]}, до ${den(n.most)} ден.`}`);

export class SellerView implements View {
  readonly box = make('div'); private says = make('div', 'says'); private body = make('div'); private k!: SellerTask; private taps: number[] = []; private slips = 0; private sum = make('b'); private key_ = '';
  constructor(private f: Tools) { this.box.append(this.says, this.body); }
  told(d: Duty) {
    if (d.c !== 'seller' || !d.task) return; const k = (this.k = d.task); if (k.slips > this.slips) { this.slips = k.slips; this.f.bad(); }
    const key = JSON.stringify(k); if (key === this.key_) return; this.key_ = key;
    this.says.replaceChildren(make('b', d.real ? 'real' : '', `${d.who}: `), ...(k.says ? [make('span', 'wish', k.says), ' '] : []), ...(k.till ? (k.says ? [] : ['Повели, вака имам.']) : k.needs.map((n, i) => make('span', '', `${i ? ' И уште: ' : ''}${says(n)}`))));
    this.body.replaceChildren(k.till ? this.till(k.till) : this.shelf());
  }
  private shelf() {
    const { k, f } = this; return make('div', `shelf${k.boxes.length < 5 ? ' few' : ''}`, ...k.boxes.map((b, i) => {
      const e = push(b.off ? 'off' : b.sold ? 'sold' : '', () => this.give(i), picture(b.g), make('span', '', b.tool ?? GOODS[b.g].name), ...(b.trait === undefined ? [] : [make('small', '', TRAITS[b.trait])]), make('strong', '', `${den(b.den)} ден`)); if (!f.touch) e.title = `${i + 1}`; e.disabled = !!b.off || !!b.sold; return e;
    }));
  }
  private give(i: number) { const b = this.k.boxes[i]; if (!b || b.off || b.sold) return; this.f.good(); this.f.press({ do: 'give', i }); }
  private till(t: NonNullable<SellerTask['till']>) {
    const cell = (cls: string, name: string, v: string | Node) => make('div', cls, make('small', '', name), v), b = (n: number) => make('b', '', den(n)); this.sums();
    return make('div', 'till', make('div', 'bill', cell('', 'Сметка', b(t.den)), cell('', 'Даде', b(t.given)), t.help ? cell('', 'Кусур', b(t.given - t.den)) : cell('', 'Кусур', make('b', '', '?'))),
      make('div', 'cash', ...CASH.map((v, i) => push(v < 100 ? 'coin' : '', () => this.tap(i), String(v))), push('wipe', () => { this.taps = []; this.sums(); }, 'Бриши')), push('act go', () => this.change(), 'Врати: ', this.sum));
  }
  private tap(i: number) { if (this.taps.length >= 40) return; this.taps.push(i); this.f.sound('coins', coins, 0.12); this.sums(); }
  private sums() { this.sum.textContent = `${den(this.taps.reduce((s, i) => s + CASH[i], 0))} ден`; }
  /** What was given stays on the counter: after too little one only adds what is missing. */
  private change() { if (this.taps.length) this.f.press({ do: 'change', o: this.taps }); }
  frame() {}
  key(code: string, down: boolean, again: boolean) {
    const n = /^Digit([1-9])$/.exec(code)?.[1]; if (n) { if (down && !again) { if (this.k.till) this.tap(Number(n) - 1); else this.give(Number(n) - 1); } return true; }
    if (code === 'Backspace') { if (down) { this.taps.pop(); this.sums(); } return true; } if (code === 'Enter' || code === 'Space') { if (down && !again && this.k.till) this.change(); return true; } return false;
  }
}
