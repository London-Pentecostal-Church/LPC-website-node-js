import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarAgendaDialog, CalendarEventDialog } from "../calendar/CalendarDialogs.jsx";
import { useSiteData } from "../../hooks/useSiteData.js";
import { groupCalendarEvents } from "../../lib/calendar.js";
import { fetchCalendarEvents } from "../../services/api.js";

const AUTO_SCROLL_MS = 6000;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)");

function tileStep(track) {
  return (track.querySelector(".calendar-tile")?.getBoundingClientRect().width || 300) + 20;
}

/**
 * Pauses automatic scrolling while the reader hovers, focuses, interacts
 * (for 10 seconds), scrolls it out of view, or switches tabs.
 */
function useAutoScroll(sectionRef, trackRef, enabled, paused) {
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!enabled || !section || !track) return undefined;
    const motion = reducedMotion();
    let hovered = false;
    let visible = false;
    let interactedUntil = 0;
    const onEnter = () => (hovered = true);
    const onLeave = () => (hovered = false);
    const onInteract = () => (interactedUntil = Date.now() + 10000);
    section.addEventListener("mouseenter", onEnter);
    section.addEventListener("mouseleave", onLeave);
    const interactions = ["pointerdown", "keydown", "wheel"];
    interactions.forEach((name) => section.addEventListener(name, onInteract, { passive: true }));
    const visibility = new IntersectionObserver((entries) => (visible = entries[0].isIntersecting), { threshold: 0.25 });
    visibility.observe(track);

    const timer = setInterval(() => {
      if (
        paused || motion.matches || hovered || !visible || document.hidden ||
        section.contains(document.activeElement) || Date.now() < interactedUntil
      )
        return;
      const max = track.scrollWidth - track.clientWidth;
      if (max <= 1) return;
      track.scrollTo({
        left: track.scrollLeft >= max - 2 ? 0 : Math.min(max, track.scrollLeft + tileStep(track)),
        behavior: "smooth",
      });
    }, AUTO_SCROLL_MS);

    return () => {
      clearInterval(timer);
      visibility.disconnect();
      section.removeEventListener("mouseenter", onEnter);
      section.removeEventListener("mouseleave", onLeave);
      interactions.forEach((name) => section.removeEventListener(name, onInteract));
    };
  }, [sectionRef, trackRef, enabled, paused]);
}

function CalendarTile({ tile, onOpen }) {
  return (
    <article className="calendar-tile" style={{ "--calendar-color": tile.color, "--calendar-text": tile.foreground }}>
      <time dateTime={tile.start}>{tile.date}</time>
      {tile.branchLabel && <p className="calendar-tile__branch">{tile.branchLabel}</p>}
      <div className="calendar-tile__services">
        {tile.services.map((service) => (
          <button
            aria-label={`View ${service.title}`}
            className="calendar-tile__service calendar-event-open"
            key={service.key}
            onClick={() => onOpen(service.event)}
            type="button"
          >
            <h3>{service.title}</h3>
            <p>{service.time}</p>
            <span aria-hidden="true" className="calendar-event-indicator">
              ↗
            </span>
          </button>
        ))}
      </div>
      {tile.location && <p className="calendar-tile__location">{tile.location}</p>}
    </article>
  );
}

/** Horizontally scrolling list of upcoming events from the church calendar feed. */
export default function CalendarSection() {
  const { branchConfig } = useSiteData();
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const [state, setState] = useState({ status: "loading", events: [] });
  const [scroll, setScroll] = useState({ atStart: true, atEnd: true });
  const [openEvent, setOpenEvent] = useState(null);
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [paused, setPaused] = useState(() => reducedMotion().matches);

  useEffect(() => {
    let active = true;
    fetchCalendarEvents().then(
      (events) => active && setState({ status: "ready", events }),
      () => active && setState({ status: "error", events: [] }),
    );
    return () => {
      active = false;
    };
  }, []);

  const tiles = useMemo(
    () => groupCalendarEvents(state.events, branchConfig.branches),
    [state.events, branchConfig.branches],
  );

  const updateScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    setScroll({ atStart: track.scrollLeft <= 1, atEnd: track.scrollLeft >= max - 1 });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const observer = new ResizeObserver(updateScroll);
    observer.observe(track);
    updateScroll();
    return () => observer.disconnect();
  }, [updateScroll, tiles]);

  const hasTiles = tiles.length > 0;
  useAutoScroll(sectionRef, trackRef, hasTiles, paused);

  function step(direction) {
    const track = trackRef.current;
    track.scrollBy({ left: direction * tileStep(track), behavior: reducedMotion().matches ? "instant" : "smooth" });
  }

  let message = null;
  if (state.status === "loading") message = "Loading upcoming events…";
  else if (state.status === "error") message = "The calendar is temporarily unavailable. Please check back shortly.";
  else if (!hasTiles) message = "Upcoming events will appear here soon.";

  return (
    <section className="section section--calendar" ref={sectionRef}>
      <div className="container">
        <div className="calendar-heading">
          <div>
            <p className="section-label">Church calendar</p>
            <h2 className="section-title">Upcoming events at LPC</h2>
          </div>
          <div className="calendar-controls">
            {hasTiles && (
              <button
                className="calendar-agenda-open"
                onClick={() => {
                  setPaused(true);
                  setAgendaOpen(true);
                }}
                type="button"
              >
                Browse events
              </button>
            )}
            {hasTiles && (
              <button
                aria-label={paused ? "Start automatic calendar scrolling" : "Pause automatic calendar scrolling"}
                aria-pressed={paused}
                className="calendar-pause"
                onClick={() => setPaused((value) => !value)}
                type="button"
              >
                {paused ? "Play" : "Pause"}
              </button>
            )}
            <button aria-label="Previous events" disabled={scroll.atStart} onClick={() => step(-1)} type="button">
              ←
            </button>
            <button aria-label="Next events" disabled={scroll.atEnd} onClick={() => step(1)} type="button">
              →
            </button>
          </div>
        </div>
        <div
          aria-busy={state.status === "loading"}
          aria-label="Upcoming church events"
          className="calendar-tiles"
          onScroll={updateScroll}
          ref={trackRef}
          tabIndex={0}
        >
          {message ? (
            <p className="calendar-message" role="status">
              {message}
            </p>
          ) : (
            tiles.map((tile) => <CalendarTile
                key={tile.key}
                onOpen={(event) => {
                  setPaused(true);
                  setOpenEvent(event);
                }}
                tile={tile}
              />)
          )}
        </div>
      </div>
      {agendaOpen && (
        <CalendarAgendaDialog events={state.events} onClose={() => setAgendaOpen(false)} onOpenEvent={setOpenEvent} />
      )}
      {openEvent && <CalendarEventDialog event={openEvent} onClose={() => setOpenEvent(null)} />}
    </section>
  );
}
