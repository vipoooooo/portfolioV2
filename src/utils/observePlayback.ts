/** Plays a video while more than `threshold` of it is on screen. */
export const observePlayback = (video: HTMLVideoElement, threshold: number) => {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[entries.length - 1].isIntersecting) {
        // Browsers may refuse autoplay (e.g. low power mode); keep the poster.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    },
    { threshold }
  );
  observer.observe(video);
  return () => observer.disconnect();
};
