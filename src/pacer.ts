/** Lets at most so many pictures through, whatever the screen can do. */
export class Pacer {
  private due = 0;
  /** gap: ms between two pictures; eager: somebody steers, so do not finish a long wait first. */
  go(now: number, gap: number, eager: boolean) {
    if (now < this.due - 2 && !(eager && this.due - now > 17)) return false;
    // Never further ahead than one gap: otherwise pictures let through early add up, and the game stands still for that long afterwards
    this.due = Math.min(now + gap + 2, Math.max(this.due + gap, now + gap / 2));
    return true;
  }
}
