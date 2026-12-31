/** The round speedometer: a needle for the speed, red above 50, a ring inside it for how hard the car speeds up or brakes, the gear, and whether the car is a fast one. */
import { ENGINES, gearOf, type Engine } from '../shared/speeds.js';
import type { Wear } from '../shared/wreck.js';
import { zoneAt } from '../shared/streets.js';

const MOST = 120, LIMIT = 50, FROM = -120, SWEEP = 240, HARD = 9;
const NS = 'http://www.w3.org/2000/svg';
const angle = (kmh: number) => FROM + (Math.min(MOST, Math.max(0, kmh)) / MOST) * SWEEP;
const at = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [100 + Math.sin(a) * r, 100 - Math.cos(a) * r].map((n) => n.toFixed(1)).join(' '); };
const arc = (a: number, b: number, r: number) => `M${at(Math.min(a, b), r)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} 1 ${at(Math.max(a, b), r)}`;

export class Dash {
  private box = document.querySelector<HTMLElement>('#dash')!;
  private needle: SVGElement; private force: SVGElement; private kmh: SVGElement; private gear: SVGElement; private g: SVGElement; private sign: SVGElement; private park: SVGElement; private kind: SVGElement; private hot: SVGElement; /** how close the police is to coming, 0 to 100 */ heat = 0;
  private fuel: SVGElement; private hull: SVGElement[]; private worn = '';
  /** The tank, and where the car was hit. Its front is on the right. */
  wear(w: Wear) {
    const key = `${Math.ceil(w.fuel * 50)}|${w.d.map((v) => Math.round(v * 20))}`; if (key === this.worn) return; this.worn = key;
    this.fuel.setAttribute('width', (76 * w.fuel).toFixed(1)); this.fuel.classList.toggle('low', w.fuel < 0.15); [w.d[1], w.d[0], w.d[2], w.d[3]].forEach((v, i) => { this.hull[i].style.fill = v < 0.02 ? '#7fd6a0' : `hsl(${Math.round(55 * (1 - v))} 90% 58%)`; });
  }
  private shown = 0; private acc = 0; private was = 0; private text = '';
  constructor() {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 -34 200 234'); svg.setAttribute('aria-hidden', 'true');
    let marks = '';
    for (let k = 0; k <= MOST; k += 5) { const big = k % 10 === 0, a = angle(k); marks += `<path d="M${at(a, 88)}L${at(a, big ? 77 : 82)}" class="${k > LIMIT ? 'fast' : ''}" stroke-width="${big ? 3 : 1.5}"/>`; if (k % 20 === 0) { const [x, y] = at(a, 64).split(' '); marks += `<text x="${x}" y="${y}" class="num${k > LIMIT ? ' fast' : ''}">${k}</text>`; } }
    svg.innerHTML = `<defs><radialGradient id="dash-face"><stop offset="0" stop-color="#262433"/><stop offset=".82" stop-color="#14121f"/><stop offset="1" stop-color="#0a0912"/></radialGradient><linearGradient id="dash-rim" x2="0" y2="1"><stop stop-color="#d9dbe2"/><stop offset=".5" stop-color="#6c6f7c"/><stop offset="1" stop-color="#b9bcc7"/></linearGradient></defs>
      <circle cx="100" cy="100" r="96" fill="url(#dash-face)" stroke="url(#dash-rim)" stroke-width="5"/>
      <path d="${arc(angle(0), angle(LIMIT), 90)}" class="ok"/><path d="${arc(angle(LIMIT), angle(MOST), 90)}" class="over"/>
      <g class="marks">${marks}</g>
      <path d="${arc(-70, 70, 47)}" class="groove"/><path data-k="force" class="force"/><path d="M${at(0, 51)}L${at(0, 43)}" class="zero"/>
      <text x="100" y="77" class="g" data-k="g"></text>
      <g data-k="needle"><path d="M97 112L99.1 24L100.9 24L103 112Z" class="needle"/></g><circle cx="100" cy="100" r="8" class="hub"/>
      <text x="100" y="121" class="kind" data-k="kind"></text>
      <text x="100" y="142" class="kmh" data-k="kmh">0</text><text x="100" y="161" class="unit">км/ч</text><text x="100" y="180" class="gear" data-k="gear">N</text>
      <g data-k="sign" class="sign"><circle cx="42" cy="176" r="15"/><text x="42" y="177">50</text></g>
      <path data-k="heat" class="heat"/><g data-k="park" class="park"><rect x="144" y="162" width="28" height="28" rx="4"/><text x="158" y="177">P</text></g>
      <g class="tank"><rect x="8" y="-32" width="184" height="26" rx="8" class="plate"/><path d="M18 -12V-25h9v13M27 -20h3v5a2 2 0 0 0 4 0v-7l-4 -3" class="pump"/><rect x="42" y="-23" width="76" height="8" rx="4" class="empty"/><rect x="42" y="-23" width="76" height="8" rx="4" data-k="fuel" class="fuel"/>
      <g data-k="hull" class="hull"><rect x="142" y="-25" width="10" height="12" rx="3"/><rect x="172" y="-25" width="10" height="12" rx="3"/><rect x="154" y="-26" width="16" height="4" rx="2"/><rect x="154" y="-16" width="16" height="4" rx="2"/></g></g>`;
    this.box.append(svg);
    const get = (k: string) => svg.querySelector<SVGElement>(`[data-k="${k}"]`)!;
    this.needle = get('needle'); this.force = get('force'); this.kmh = get('kmh'); this.gear = get('gear'); this.g = get('g'); this.sign = get('sign'); this.park = get('park'); this.hot = get('heat'); this.kind = get('kind'); this.fuel = get('fuel'); this.hull = [...get('hull').children] as SVGElement[];
  }
  /** v in m/s, or null when I do not drive. */
  draw(v: number | null, dt: number, x: number, y: number, car: Engine = ENGINES.medium) {
    if (this.box.hidden !== (v === null)) { this.box.hidden = v === null; this.shown = this.acc = this.was = 0; this.text = ''; }
    if (v === null || dt <= 0) return;
    const speed = Math.abs(v) * 3.6, a = (Math.abs(v) - Math.abs(this.was)) / dt; this.was = v;
    // A needle has some weight, and the force is felt, not measured
    this.shown += (speed - this.shown) * (1 - Math.exp(-dt * 14)); this.acc += (Math.max(-HARD * 1.5, Math.min(HARD, a)) - this.acc) * (1 - Math.exp(-dt * 7));
    const gear = gearOf(v, car.top), n = Math.round(this.shown), push = Math.max(-1, Math.min(1, this.acc / HARD)) * 70, key = `${this.shown.toFixed(1)}|${push.toFixed(0)}|${gear}|${v === 0}|${car.class}|${this.heat}`;
    if (key === this.text) return; this.text = key;
    this.needle.setAttribute('transform', `rotate(${angle(this.shown).toFixed(1)} 100 100)`);
    this.force.setAttribute('d', Math.abs(push) < 2 ? '' : arc(0, push, 47)); this.force.classList.toggle('brake', push < 0);
    this.g.textContent = `${(this.acc / 9.81).toFixed(1).replace('-0.0', '0.0')} g`;
    this.kmh.textContent = String(n); this.kmh.classList.toggle('fast', n > LIMIT); this.sign.classList.toggle('on', n > LIMIT);
    { const r = 20, to = (Math.min(99.9, this.heat) / 100) * 360, a = (to * Math.PI) / 180; this.hot.setAttribute('d', this.heat < 5 ? '' : `M42 ${176 - r}A${r} ${r} 0 ${to > 180 ? 1 : 0} 1 ${(42 + Math.sin(a) * r).toFixed(1)} ${(176 - Math.cos(a) * r).toFixed(1)}`); }
    this.gear.textContent = v === 0 ? 'N' : gear ? String(gear) : 'R';
    this.kind.textContent = car.name ?? { slow: 'бавна', medium: 'средна', fast: 'брза' }[car.class]; this.kind.setAttribute('class', `kind ${car.class}-car`);
    this.park.classList.toggle('on', speed < 15 && !car.name && zoneAt(x, y) !== null);
  }
}
