/** Decides how sharp each picture of the 3D view is. It draws nothing itself, so the tests can try it with made-up graphics cards.
 *  The rule: a picture may lose sharpness only while the view really moves. A highlight, a selection or a new reading never changes it. */
export const LEVELS = [1, 0.8, 0.62, 0.48, 0.35] as const;
/** Milliseconds for one picture: what to aim for, what is too much, and from where on a sharp picture has to wait for a quick one. */
const GOAL = 34, MUCH = 45, CRAWL = 250;
const middle = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
export class Pace {
  /** Which of the LEVELS is used while things move. */ level = 0; /** The usual time of a picture at that level, and of a sharp one, the best of the last six. 0 is not known yet. */ mid = 0; sharp = 0;
  private until = 0; private times: number[] = []; private full: number[] = []; private last = -1e9; private row = 0; private hold = 0; private wait = 2000; private rose = -1e9;
  /** The camera or a part is being moved. */
  move(now: number) { this.until = Math.max(this.until, now + 250); }
  /** A running simulation turned or shifted something. Only a steady stream of these counts as movement. One change a second does not. */
  tick(now: number) { this.row = now - this.last < 160 ? this.row + 1 : 0; this.last = now; if (this.row >= 4) this.until = Math.max(this.until, now + 700); else this.change(now); }
  /** Something else changed. It is drawn sharp at once, unless one sharp picture takes a quarter of a second or more. */
  change(now: number) { if (this.sharp > CRAWL) this.move(now); }
  moving(now: number) { return now < this.until; }
  res(now: number): number { return this.moving(now) ? LEVELS[this.level] : 1; }
  /** Even the coarsest picture is too slow, so less detail is the only thing left. */
  get hard() { return this.level === LEVELS.length - 1 && this.mid > GOAL; }
  /** A picture was finished. Times come in whole screen refreshes, so 17 ms can also mean 2 ms: then the next level is worth a try, and a failed try waits longer before the next one.
   *  One slow picture means nothing: the first ones always are, because the graphics driver is still preparing. */
  took(ms: number, res: number, moving: boolean, now: number) {
    if (res === 1) { this.full = [...this.full.slice(-5), ms]; this.sharp = this.full.length > 5 ? Math.min(...this.full) : 0; }
    if (!moving || res !== LEVELS[this.level]) return; this.times = [...this.times.slice(-4), ms]; if (this.times.length < 3) return; this.mid = middle(this.times); const share = (l: number) => this.mid * (LEVELS[l] / LEVELS[this.level]) ** 2;
    if (this.mid > MUCH && this.level < LEVELS.length - 1) { let l = this.level + 1; while (l < LEVELS.length - 1 && share(l) > GOAL) l++; if (now - this.rose < 5000) this.wait = Math.min(60000, this.wait * 3); this.level = l; this.times = []; this.hold = now + this.wait; }
    else if (this.level > 0 && this.times.length >= 5 && now > this.hold && (share(this.level - 1) < 30 || this.mid < 18)) { this.level--; this.times = []; this.rose = now; this.hold = now + this.wait; }
  }
}
