import { useEffect, useRef } from "react";
import { videoType } from "../../lib/heroes.js";

/**
 * Muted, looping background video. React does not reflect `muted` as an
 * attribute, so it is set on the element before autoplay is attempted.
 */
export function BackgroundVideo({ src, poster, className, label, videoRef, onPlayingChange }) {
  const localRef = useRef(null);
  const ref = videoRef || localRef;

  useEffect(() => {
    const video = ref.current;
    if (!video) return undefined;
    const sync = () => onPlayingChange?.(!video.paused);
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) video.pause();
    else {
      video.muted = true;
      video.play().catch(sync);
    }
    sync();
    return () => {
      video.removeEventListener("play", sync);
      video.removeEventListener("pause", sync);
    };
  }, [ref, src, onPlayingChange]);

  return (
    <video
      aria-label={label}
      autoPlay
      className={className}
      loop
      muted
      playsInline
      poster={poster}
      preload="metadata"
      ref={ref}
    >
      <source src={src} type={videoType(src)} />
    </video>
  );
}

/** Desktop image with an optional mobile-only replacement. */
export function ResponsiveImage({ desktopImage, mobileImage, alt }) {
  return (
    <picture>
      {mobileImage && <source media="(max-width: 760px)" srcSet={mobileImage} />}
      <img src={desktopImage} alt={alt} />
    </picture>
  );
}
