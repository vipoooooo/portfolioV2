import { boxOf, COLOURS, inkOn, type Design, type SoundName } from "./design";
import { settles, toLinear } from "./spring";
import { TONES } from "./tones";

const lines = (sound: SoundName) =>
  TONES[sound].map((tone) => `    tone(${tone.map((part) => JSON.stringify(part)).join(", ")});`).join("\n");

/** A button to paste into any page: no library and no build needed. */
export const makeCode = (design: Design) => {
  const { height, radius, aside, words } = boxOf(design);
  const { hex } = COLOURS[design.colour];
  const long = Math.round(settles(design.bounce) * 1000);
  return `<button class="my-button" type="button">Press me</button>

<style>
  .my-button {
    height: ${height}px;
    padding: 0 ${aside}px;
    border: 0;
    border-radius: ${radius}px;
    background: ${hex};
    color: ${inkOn(hex)};
    font: 600 ${words}px/1 system-ui, sans-serif;
    cursor: pointer;
    touch-action: manipulation;
    transition: scale ${long}ms ${toLinear(design.bounce)};
  }
  .my-button:active {
    scale: 0.92;
    transition: scale 80ms cubic-bezier(.215, .61, .355, 1);
  }
  .my-button:focus-visible {
    outline: 2px solid ${hex};
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) {
    .my-button { transition: none; }
    .my-button:active { scale: 1; }
  }
</style>

<script>
  document.querySelector(".my-button").addEventListener("click", () => {
    const sound = (window.mySound ??= new AudioContext());
    const t = sound.currentTime;
    const tone = (type, from, to, loud, long) => {
      const wave = new OscillatorNode(sound, { type });
      const level = new GainNode(sound);
      wave.frequency.setValueAtTime(from, t);
      wave.frequency.exponentialRampToValueAtTime(to, t + long);
      level.gain.setValueAtTime(loud, t);
      level.gain.exponentialRampToValueAtTime(0.001, t + long);
      wave.connect(level).connect(sound.destination);
      wave.start(t);
      wave.stop(t + long);
    };
${lines(design.sound)}
  });
</script>
`;
};
