/* global AudioWorkletProcessor, registerProcessor, sampleRate */
/**
 * Runs next to the page and reads the song the way a needle reads a groove:
 * as fast as the record turns, also backwards. Dust crackles along.
 * Used by src/components/player/sound.ts.
 */
class Needle extends AudioWorkletProcessor {
  constructor() {
    super();
    this.song = null;
    /** Samples of the song for each sample that is heard, at normal speed. */
    this.ratio = 1;
    this.at = 0;
    this.rate = 0;
    this.wanted = 0;
    this.loud = 0;
    this.down = false;
    this.told = 0;
    this.pop = 0;
    this.popFall = 0.9;
    this.hiss = 0;
    this.port.onmessage = ({ data }) => {
      if ("song" in data) {
        this.song = data.song;
        this.ratio = data.sampled / sampleRate;
        this.at = 0;
      }
      if ("seconds" in data) this.at = data.seconds * this.ratio * sampleRate;
      if ("rate" in data) this.wanted = data.rate;
      if ("down" in data) this.down = data.down;
    };
  }

  /** The curve between two samples, so that slow turning stays smooth. */
  read(side, at) {
    const i = Math.floor(at);
    const t = at - i;
    const a = side[i - 1] || 0;
    const b = side[i] || 0;
    const c = side[i + 1] || 0;
    const d = side[i + 2] || 0;
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  }

  process(_, [out]) {
    const [left, right = left] = out;
    const { song } = this;
    for (let i = 0; i < left.length; i++) {
      // The hand and the motor report a few times a second; this fills in.
      this.rate += (this.wanted - this.rate) * 0.0022;
      const over = song !== null && this.rate > 0 && this.at >= song[0].length - 1;
      this.loud += ((this.down && !over ? 1 : 0) - this.loud) * 0.004;
      const speed = Math.min(Math.abs(this.rate), 1.6);
      // A record that hardly turns makes hardly any sound.
      const heard = this.loud * Math.min(speed * 4, 1);
      let l = 0;
      let r = 0;
      if (song) {
        const end = song[0].length - 1;
        if (this.loud > 0.001) this.at = Math.min(Math.max(this.at + this.rate * this.ratio, 0), end);
        const near = Math.min(this.at, end - this.at) / 400;
        const edge = Math.min(near, 1);
        l = this.read(song[0], this.at) * edge;
        r = this.read(song[1] || song[0], this.at) * edge;
      }
      if (Math.random() < 0.00009 * speed) {
        this.pop = (Math.random() * 2 - 1) * Math.random() * 0.16;
        this.popFall = 0.55 + Math.random() * 0.35;
      }
      this.pop *= -this.popFall;
      this.hiss += (Math.random() * 2 - 1 - this.hiss) * 0.35;
      const dust = this.pop + this.hiss * 0.0055 * speed;
      left[i] = (l + dust) * heard;
      if (right !== left) right[i] = (r + dust * 0.8) * heard;
    }
    this.told += left.length;
    if (this.told >= 2048) {
      this.told = 0;
      this.port.postMessage(song ? this.at / (this.ratio * sampleRate) : null);
    }
    return true;
  }
}

registerProcessor("needle", Needle);
