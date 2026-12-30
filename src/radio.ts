import { STATIONS } from '../shared/radio.js';
import { APP } from './site.js';
import { Stream } from './stream.js';

/** Quiet music under the conversation, at full volume. */
export const LOUD = 0.042, UNDER_TALK = 0.013;
/** Each player's own volume starts here, from 0 to 1. */
export const VOLUME = 0.1;
export type RadioState = 'off' | 'tuning' | 'playing' | 'silent';

export class Radio {
  private stream: Stream | null = null;
  private gain: GainNode | null = null;
  private retry = 0;
  private wait = 2000;
  private wanted = false;
  station = 0;
  /** This player's own volume, from 0 to 1. */
  volume = VOLUME;
  state: RadioState = 'off';

  constructor(private context: () => AudioContext | null, private onChange: () => void) {}

  /** The first call must come from a click, or the browser keeps it silent. */
  play(station = this.station) {
    if (APP) return;
    const same = this.wanted && station === this.station && this.state !== 'silent';
    this.station = station; this.wanted = true;
    if (!same) { this.wait = 2000; this.tune(); }
  }
  /** Really hangs up, so nothing is downloaded while it is off. */
  stop() {
    this.wanted = false;
    clearTimeout(this.retry);
    this.stream?.stop(); this.stream = null;
    this.set('off');
  }

  private tune() {
    clearTimeout(this.retry);
    const ctx = this.context();
    if (!ctx) return;
    if (!this.gain) { this.gain = ctx.createGain(); this.gain.connect(ctx.destination); }
    this.gain.gain.cancelScheduledValues(0); this.gain.gain.value = 0;
    this.set('tuning'); this.stream?.stop();
    this.stream = new Stream(ctx, this.gain, STATIONS[this.station].url, () => { this.wait = 2000; this.set('playing'); }, () => this.lost());
  }
  private lost() {
    if (!this.wanted) return;
    this.set('silent');
    clearTimeout(this.retry);
    this.retry = window.setTimeout(() => { if (this.wanted) this.tune(); }, this.wait);
    this.wait = Math.min(this.wait * 2, 60_000);
  }
  private set(s: RadioState) { if (s !== this.state) { this.state = s; this.onChange(); } }

  /** distance: metres from the bar. Call often; it glides to the right loudness. */
  mix(distance: number, talking: boolean, loud = 1) {
    const ctx = this.context();
    if (!ctx || !this.gain) return;
    // Inside in full; through the walls much less, and gone some way down the street
    const far = distance <= 0 ? 1 : 0.4 * Math.max(0, 1 - distance / 18) ** 2;
    this.gain.gain.setTargetAtTime(this.state === 'playing' ? (talking ? UNDER_TALK : LOUD) * this.volume * loud * far * STATIONS[this.station].trim : 0, ctx.currentTime, talking ? 0.12 : 0.6);
  }
}
