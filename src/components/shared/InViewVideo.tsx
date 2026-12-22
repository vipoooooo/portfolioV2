import React from "react";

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

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Browsers may refuse autoplay (e.g. low power mode); keep the poster.
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(video);
    return () => observer.disconnect();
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
