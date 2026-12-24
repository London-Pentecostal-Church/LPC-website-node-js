import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { registerPlayer } from "../../lib/playback.js";
import { findChannelMedia, loadYouTubePlayerApi } from "../../services/youtube.js";
import Icon from "../common/Icon.jsx";

const PLAYER_TIMEOUT_MS = 15000;

/**
 * Embedded YouTube player with a thumbnail link that stays visible until the
 * video plays, and becomes the fallback if the player fails to load.
 */
function YouTubeVideo({ title, video, autoplaySilent }) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const [stillHidden, setStillHidden] = useState(false);
  const [ready, setReady] = useState(false);

  // A layout effect, so the position is read before the player is removed.
  useLayoutEffect(() => {
    if (!ready) return undefined;
    return registerPlayer({
      id: video.id,
      title: video.title || title,
      read() {
        const player = playerRef.current;
        const state = player?.getPlayerState?.();
        return {
          title: video.title || title,
          time: player?.getCurrentTime?.() || 0,
          watching: (state === 1 || state === 3) && !player.isMuted?.(),
        };
      },
      pause: () => playerRef.current?.pauseVideo?.(),
    });
  }, [ready, video.id, video.title, title]);

  useEffect(() => {
    const host = hostRef.current;
    // The YouTube API replaces this node with an iframe, so React must not own it.
    const mount = document.createElement("div");
    host.append(mount);
    let player;
    let failed = false;
    const fallback = () => {
      failed = true;
      setStillHidden(false);
      setReady(false);
      player?.destroy();
      host.replaceChildren();
    };
    const timeout = setTimeout(fallback, PLAYER_TIMEOUT_MS);
    const reveal = () => {
      clearTimeout(timeout);
      setStillHidden(true);
    };
    loadYouTubePlayerApi()
      .then((YT) => {
        if (failed || !mount.isConnected) return;
        player = new YT.Player(mount, {
          videoId: video.id,
          playerVars: {
            autoplay: autoplaySilent ? 1 : 0,
            mute: autoplaySilent ? 1 : 0,
            playsinline: 1,
            controls: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              playerRef.current = player;
              setReady(true);
              if (!autoplaySilent) reveal();
            },
            onStateChange: (event) => {
              if (event.data === 1) reveal();
            },
            onError: () => {
              clearTimeout(timeout);
              fallback();
            },
          },
        });
      })
      .catch(() => {
        clearTimeout(timeout);
        fallback();
      });
    return () => {
      failed = true;
      clearTimeout(timeout);
      player?.destroy();
      host.replaceChildren();
    };
  }, [video.id, autoplaySilent]);

  return (
    <>
      <div className="youtube-video-mount" ref={hostRef} />
      <a
        aria-label={`Watch ${title} on YouTube`}
        className="youtube-video-still"
        hidden={stillHidden}
        href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`}
        rel="noopener"
        target="_blank"
      >
        <img
          src={video.thumbnail || `https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/hqdefault.jpg`}
          alt={video.title || title}
        />
        <span>Watch on YouTube ↗</span>
      </a>
    </>
  );
}

function ChannelLink({ channelUrl, mode, message, detail }) {
  return (
    <a aria-label="Open YouTube channel" className="youtube-preview__button" href={channelUrl} rel="noopener" target="_blank">
      <span className="youtube-preview__shade"></span>
      <span className="youtube-play-mark">
        <Icon name="play" />
      </span>
      <span className="youtube-preview__text">
        <strong>{message}</strong>
        <span>{detail}</span>
      </span>
      <span className="youtube-preview__mode">{mode}</span>
    </a>
  );
}

/**
 * Shows a channel's live stream or latest video. `children` is shown while
 * loading. `variant` adds youtube-preview--hero or --compact styling.
 */
export default function YouTubePreview({ handle, channelUrl, title = "Branch media", autoplay, variant, children }) {
  const [media, setMedia] = useState(null);

  useEffect(() => {
    let active = true;
    setMedia(null);
    findChannelMedia(handle, channelUrl, () => active).then((result) => {
      if (active && result) setMedia(result);
    });
    return () => {
      active = false;
    };
  }, [handle, channelUrl]);

  return (
    <div
      className={`youtube-preview${variant ? ` youtube-preview--${variant}` : ""}`}
      data-youtube-mode={media?.kind === "video" ? media.mode : undefined}
    >
      {!media && children}
      {media?.kind === "video" && <YouTubeVideo autoplaySilent={autoplay === "silent"} title={title} video={media.video} />}
      {media?.kind === "channel" && <ChannelLink channelUrl={channelUrl} {...media} />}
    </div>
  );
}
