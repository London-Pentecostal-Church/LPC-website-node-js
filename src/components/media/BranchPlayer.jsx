import { useEffect, useRef } from "react";
import { hasBranchVideo, youtubeVideoId } from "../../lib/branches.js";
import { registerPlayer } from "../../lib/playback.js";
import ComingSoonScene from "./ComingSoonScene.jsx";
import YouTubePreview from "./YouTubePreview.jsx";

/** A saved YouTube link, played as it is. */
function LinkedVideo({ id, label, silent, variant }) {
  const frameRef = useRef(null);
  useEffect(
    () =>
      registerPlayer({
        id,
        title: label,
        // A plain embed does not report its position, so it restarts.
        read: () => ({ title: label, time: 0, watching: false }),
        pause: () => {
          const frame = frameRef.current;
          frame.src = frame.src.replace("&autoplay=1", "");
        },
      }),
    [id, label],
  );
  return (
    <div className={`youtube-preview youtube-preview--${variant}`}>
      <iframe
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        loading="eager"
        ref={frameRef}
        referrerPolicy="strict-origin-when-cross-origin"
        src={`https://www.youtube.com/embed/${id}?playsinline=1&rel=0&controls=1${silent ? "&autoplay=1&mute=1" : ""}`}
        title={`${label} video`}
      />
    </div>
  );
}

/**
 * The video window of a branch. A saved video link plays as it is, a channel
 * link shows its latest service, and a branch with neither shows that one is
 * on the way. `children` is shown while a channel loads.
 */
export default function BranchPlayer({ branch, source, variant, children }) {
  const label = branch.churchName;
  const id = youtubeVideoId(source.videoUrl);
  if (id) return <LinkedVideo id={id} label={label} silent={source.autoplay === "silent"} variant={variant} />;
  if (!hasBranchVideo(source)) return <ComingSoonScene branch={branch} />;
  return (
    <YouTubePreview
      autoplay={source.autoplay || "silent"}
      channelUrl={source.youtubeUrl}
      handle={source.youtubeHandle || ""}
      title={label}
      variant={variant}
    >
      {children}
    </YouTubePreview>
  );
}
