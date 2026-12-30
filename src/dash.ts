/** The round speedometer: a needle for the speed, red above 50, a ring inside it for how hard the car speeds up or brakes, and the gear. */
import { zoneAt } from '../shared/streets.js';

const MOST = 100, LIMIT = 50, FROM = -120, SWEEP = 240, HARD = 9;
const NS = 'http://www.w3.org/2000/svg';
/** From these speeds on the next gear, m/s. */
const GEARS = [0, 4.5, 9, 14, 20];
export const gearOf = (v: number) => (v < -0.1 ? 0 : GEARS.reduce((g, from, i) => (v >= from ? i + 1 : g), 1));
/** How fast the engine turns, 0 to 1: it climbs in every gear and falls when the next one goes in. */
export function revs(v: number) { const g = gearOf(v); if (!g) return Math.min(1, -v / 5); const from = GEARS[g - 1], to = GEARS[g] ?? 27; return (g === 1 ? 0 : 0.35) + ((v - from) / (to - from)) * (g === 1 ? 0.9 : 0.55); }
const angle = (kmh: number) => FROM + (Math.min(MOST, Math.max(0, kmh)) / MOST) * SWEEP;
const at = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [100 + Math.sin(a) * r, 100 - Math.cos(a) * r].map((n) => n.toFixed(1)).join(' '); };
const arc = (a: number, b: number, r: number) => `M${at(Math.min(a, b), r)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} 1 ${at(Math.max(a, b), r)}`;

export class Dash {
  private box = document.querySelector<HTMLElement>('#dash')!;
  private needle: SVGElement; private force: SVGElement; private kmh: SVGElement; private gear: SVGElement; private g: SVGElement; private sign: SVGElement; private park: SVGElement; private hot: SVGElement; /** how close the police is to coming, 0 to 100 */ heat = 0;
  private shown = 0; private acc = 0; private was = 0; private text = '';
  constructor() {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('aria-hidden', 'true');
    let marks = '';
    for (let k = 0; k <= MOST; k += 5) { const big = k % 10 === 0, a = angle(k); marks += `<path d="M${at(a, 88)}L${at(a, big ? 77 : 82)}" class="${k > LIMIT ? 'fast' : ''}" stroke-width="${big ? 3 : 1.5}"/>`; if (k % 20 === 0) { const [x, y] = at(a, 64).split(' '); marks += `<text x="${x}" y="${y}" class="num${k > LIMIT ? ' fast' : ''}">${k}</text>`; } }
    svg.innerHTML = `<defs><radialGradient id="dash-face"><stop offset="0" stop-color="#262433"/><stop offset=".82" stop-color="#14121f"/><stop offset="1" stop-color="#0a0912"/></radialGradient><linearGradient id="dash-rim" x2="0" y2="1"><stop stop-color="#d9dbe2"/><stop offset=".5" stop-color="#6c6f7c"/><stop offset="1" stop-color="#b9bcc7"/></linearGradient></defs>
      <circle cx="100" cy="100" r="96" fill="url(#dash-face)" stroke="url(#dash-rim)" stroke-width="5"/>
      <path d="${arc(angle(0), angle(LIMIT), 90)}" class="ok"/><path d="${arc(angle(LIMIT), angle(MOST), 90)}" class="over"/>
      <g class="marks">${marks}</g>
      <path d="${arc(-70, 70, 47)}" class="groove"/><path data-k="force" class="force"/><path d="M${at(0, 51)}L${at(0, 43)}" class="zero"/>
      <text x="100" y="77" class="g" data-k="g"></text>
      <g data-k="needle"><path d="M97 112L99.1 24L100.9 24L103 112Z" class="needle"/></g><circle cx="100" cy="100" r="8" class="hub"/>
      <text x="100" y="142" class="kmh" data-k="kmh">0</text><text x="100" y="161" class="unit">km/h</text><text x="100" y="180" class="gear" data-k="gear">N</text>
      <g data-k="sign" class="sign"><circle cx="42" cy="176" r="15"/><text x="42" y="177">50</text></g>
      <path data-k="heat" class="heat"/><g data-k="park" class="park"><rect x="144" y="162" width="28" height="28" rx="4"/><text x="158" y="177">P</text></g>`;
    this.box.append(svg);
    const get = (k: string) => svg.querySelector<SVGElement>(`[data-k="${k}"]`)!;
    this.needle = get('needle'); this.force = get('force'); this.kmh = get('kmh'); this.gear = get('gear'); this.g = get('g'); this.sign = get('sign'); this.park = get('park'); this.hot = get('heat');
  }
  /** v in m/s, or null when I do not drive. */
  draw(v: number | null, dt: number, x: number, y: number) {
    if (this.box.hidden !== (v === null)) { this.box.hidden = v === null; this.shown = this.acc = this.was = 0; this.text = ''; }
    if (v === null || dt <= 0) return;
    const speed = Math.abs(v) * 3.6, a = (Math.abs(v) - Math.abs(this.was)) / dt; this.was = v;
    // A needle has some weight, and the force is felt, not measured
    this.shown += (speed - this.shown) * (1 - Math.exp(-dt * 14)); this.acc += (Math.max(-HARD * 1.5, Math.min(HARD, a)) - this.acc) * (1 - Math.exp(-dt * 7));
    const n = Math.round(this.shown), push = Math.max(-1, Math.min(1, this.acc / HARD)) * 70, key = `${this.shown.toFixed(1)}|${push.toFixed(0)}|${gearOf(v)}|${v === 0}|${this.heat}`;
    if (key === this.text) return; this.text = key;
    this.needle.setAttribute('transform', `rotate(${angle(this.shown).toFixed(1)} 100 100)`);
    this.force.setAttribute('d', Math.abs(push) < 2 ? '' : arc(0, push, 47)); this.force.classList.toggle('brake', push < 0);
    this.g.textContent = `${(this.acc / 9.81).toFixed(1).replace('-0.0', '0.0')} g`;
    this.kmh.textContent = String(n); this.kmh.classList.toggle('fast', n > LIMIT); this.sign.classList.toggle('on', n > LIMIT);
    { const r = 20, to = (Math.min(99.9, this.heat) / 100) * 360, a = (to * Math.PI) / 180; this.hot.setAttribute('d', this.heat < 5 ? '' : `M42 ${176 - r}A${r} ${r} 0 ${to > 180 ? 1 : 0} 1 ${(42 + Math.sin(a) * r).toFixed(1)} ${(176 - Math.cos(a) * r).toFixed(1)}`); }
    this.gear.textContent = v === 0 ? 'N' : gearOf(v) ? String(gearOf(v)) : 'R';
    this.park.classList.toggle('on', speed < 15 && zoneAt(x, y) !== null);
  }
}
