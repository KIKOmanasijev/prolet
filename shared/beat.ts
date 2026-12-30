/** When something really happened, told by a clock elsewhere: messages come late by a different amount each time, their own times do not. */
export class Beat {
  private off = NaN; private heard = 0;
  /** `most`: so many ms late at most. */
  constructor(private most = 300) {}
  /** `then` on their clock, `now` on mine: gives when that was on mine. */
  at(then: number, now: number): number {
    const late = now - then;
    // The quickest message knows best; a little slower with time, because no two clocks run alike
    this.off = !(Math.abs(late - this.off) < 5000) ? late : Math.min(late, this.off + Math.max(0, now - this.heard) * 0.004); this.heard = now;
    return Math.max(now - this.most, Math.min(now, then + this.off));
  }
}
