import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { useVisitor } from "../../context/visitorContext.js";
import { getPlayer, subscribePlayer } from "../../lib/playback.js";
import Glyph from "./Glyph.jsx";

const clamp = (value, max) => Math.max(8, Math.min(value, max));

/** A small video player that stays in the corner from page to page. */
export default function MiniPlayer({ video, onClose }) {
  const ref = useRef(null);
  const [large, setLarge] = useState(false);
  const [position, setPosition] = useState(null);
  const [dragging, setDragging] = useState(false);
  const title = video.title || "LPC service";
  const start = Math.max(0, Math.floor(video.start || 0));

  useEffect(() => {
    document.body.classList.add("has-mini-player");
    return () => document.body.classList.remove("has-mini-player");
  }, []);

  function startDrag(event) {
    if (event.target.closest("button, a") || event.pointerType === "touch") return;
    const box = ref.current.getBoundingClientRect();
    const offset = { x: event.clientX - box.left, y: event.clientY - box.top };
    const move = (drag) =>
      setPosition({
        left: clamp(drag.clientX - offset.x, window.innerWidth - box.width - 8),
        top: clamp(drag.clientY - offset.y, window.innerHeight - box.height - 8),
        right: "auto",
        bottom: "auto",
      });
    const stop = () => {
      setDragging(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    setDragging(true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  }

  return createPortal(
    <aside
      aria-label={`Mini player: ${title}`}
      className={`mini-player${large ? " is-large" : ""}${dragging ? " is-dragging" : ""}`}
      ref={ref}
      style={position || undefined}
    >
      <header onPointerDown={startDrag}>
        <span aria-hidden="true" className="mini-player__dot" />
        <strong>{title}</strong>
        <button data-mini-size="" aria-label={`Make the player ${large ? "smaller" : "larger"}`} onClick={() => setLarge(!large)} type="button">
          <Glyph name="expand" size={16} />
        </button>
        <Link aria-label="Open the Watch page" to="/watch">
          <Glyph name="popout" size={16} />
        </Link>
        <button aria-label="Close the player" onClick={onClose} type="button">
          <Glyph name="close" size={16} />
        </button>
      </header>
      <div className="mini-player__frame">
        <iframe
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          src={`https://www.youtube.com/embed/${encodeURIComponent(video.id)}?autoplay=1&start=${start}&playsinline=1&rel=0`}
          title={title}
        />
      </div>
    </aside>,
    document.body,
  );
}

/** Moves the page's video into the mini player. Hidden until there is one. */
export function KeepWatchingButton() {
  const player = useSyncExternalStore(subscribePlayer, getPlayer, () => null);
  const { playVideo } = useVisitor();
  if (!player) return null;
  return (
    <button
      className="btn btn--outline mini-pop"
      onClick={() => {
        const { title, time } = player.read();
        player.pause();
        playVideo({ id: player.id, title, start: time });
      }}
      type="button"
    >
      <Glyph name="popout" size={18} />
      <span>Keep watching while you browse</span>
    </button>
  );
}
