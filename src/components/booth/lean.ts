interface Parts {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  /** Whether this machine is the one in front. */
  on: () => boolean;
  /** Without motion, the eye does not follow the mouse. */
  still: boolean;
  wake: () => void;
}

/** The eye follows a mouse a little, so that light slides over the metal. */
export const followMouse = ({ canvas, signal, on, still, wake }: Parts) => {
  const lean = [0, 0];
  let toward = [0, 0];
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || still || !on()) return;
    const box = canvas.getBoundingClientRect();
    toward = [((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2];
    wake();
  }, { signal });
  canvas.addEventListener("pointerleave", () => {
    toward = [0, 0];
    wake();
  }, { signal });
  return {
    lean,
    get resting() {
      return lean[0] === toward[0] && lean[1] === toward[1];
    },
    follow: (seconds: number) => {
      for (const i of [0, 1]) {
        const next = toward[i] + (lean[i] - toward[i]) * Math.exp(-5 * seconds);
        lean[i] = Math.abs(next - toward[i]) < 0.001 ? toward[i] : next;
      }
    },
  };
};
