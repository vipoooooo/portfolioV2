import React from "react";
import { observePlayback } from "../../utils/observePlayback";

type InViewVideoProps = Omit<
  React.ComponentPropsWithoutRef<"video">,
  "autoPlay" | "preload"
>;

/**
 * Muted looping video that downloads nothing until it is on screen and pauses
 * when it leaves. With reduced motion it stays paused and shows controls.
 */
const InViewVideo: React.FC<InViewVideoProps> = (props) => {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const [reduceMotion] = React.useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || reduceMotion) return;

    return observePlayback(video, 0.25);
  }, [reduceMotion]);

  return (
    <video
      {...props}
      ref={videoRef}
      muted
      loop
      playsInline
      preload="none"
      controls={reduceMotion}
    />
  );
};

export default InViewVideo;
