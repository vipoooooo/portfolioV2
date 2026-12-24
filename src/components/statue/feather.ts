import { Quaternion, Vector3 } from "three";

/** Three strokes over the spot, in seconds, and how wide, in metres. */
const STROKE = { time: 0.9, wide: 0.055, times: 3 };
/** Let go, it drifts to the floor and is gone. */
const DRIFT = { speed: 0.16, sway: 0.09, fade: 0.5 };

/** A feather, for people who do not want to hurt anyone. It does nothing at all. */
export class Feather {
  readonly at = new Vector3();
  readonly turn = new Quaternion();
  /** From 0, gone, to 1. */
  size = 0;
  private hover: Vector3 | null = null;
  private spot: Vector3 | null = null;
  private time = 0;
  private lean = 0;

  /** Holds it ready at a point, or lets it go. */
  poise(point: Vector3 | null) {
    if (point && !this.size) this.at.copy(point);
    if (!point && this.hover) this.time = 0;
    this.hover = point?.clone() ?? null;
  }

  tickle(point: Vector3) {
    if (!this.size) this.at.copy(point).add(new Vector3(0.05, 0.06, 0.05));
    this.spot = point.clone();
    this.time = 0;
  }

  get resting() {
    if (this.spot) return false;
    return this.hover ? this.at.distanceTo(this.hover) < 0.001 && this.size === 1 : !this.size;
  }

  step(seconds: number) {
    this.time += seconds;
    const goal = new Vector3();
    let lean = 0;
    if (this.spot) {
      const part = this.time / STROKE.time;
      const sway = Math.sin(part * STROKE.times * 2 * Math.PI);
      goal.copy(this.spot).add(new Vector3(sway * STROKE.wide, 0.005, 0.02));
      // The tip trails behind the hand.
      lean = -Math.cos(part * STROKE.times * 2 * Math.PI) * 0.5;
      if (part >= 1) {
        this.spot = null;
        this.time = 0;
      }
    } else if (this.hover) goal.copy(this.hover);
    else {
      const swing = Math.sin(this.time * 3.2);
      this.at.y = Math.max(this.at.y - DRIFT.speed * seconds, 0.012);
      this.at.x += Math.cos(this.time * 3.2) * DRIFT.sway * 3.2 * seconds;
      lean = 1.2 + swing * 0.5;
      const landed = this.at.y <= 0.012;
      this.size = Math.max(this.size - (landed ? seconds / DRIFT.fade : 0), 0);
    }
    if (this.spot || this.hover) {
      this.at.lerp(goal, 1 - Math.exp(-18 * seconds));
      this.size = Math.min(this.size + seconds / 0.15, 1);
    }
    this.lean += (lean - this.lean) * (1 - Math.exp(-12 * seconds));
    this.turn.setFromAxisAngle(new Vector3(0, 0, 1), this.lean - 0.45);
  }
}
