// Whether this computer keeps up. The picture gets lighter, one step at a time, when it does not.
const LATE = 46, REST = 2500        // ms: a frame that took longer is a late one; and how long every step gets to show what it does
export class Pace {
  /** steps: how many there are, finest first. step: the one to begin with */
  constructor(steps, step = 0) { this.steps = steps; this.step = step; this.late = 0; this.since = -1500 /* the first pictures are always slow */ }
  /** after every frame: how long it took (ms), and whether the picture was moving. True when it is time for a lighter one. A single long gap (a hiccup, a nap, a hidden page) is not enough */
  beat(gone, moving) { if (!moving) return false; const g = Math.min(gone, 700); this.since += gone; this.late += ((gone > LATE ? 1 : 0) - this.late) * (1 - Math.exp(-g / 1500)); if (this.since < REST || this.late < .5 || this.step >= this.steps - 1) return false; this.step++; this.late = this.since = 0; return true }
}
