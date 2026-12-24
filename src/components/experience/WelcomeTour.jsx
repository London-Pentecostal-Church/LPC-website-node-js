import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useVisitor } from "../../context/visitorContext.js";
import { useCalendarEvents } from "../../hooks/useCalendarEvents.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { prefersReducedMotion } from "../../lib/browser.js";
import { nextGathering, relativeTime } from "../../lib/gatherings.js";
import { visitDate, visitTime } from "../../lib/visitPlan.js";
import ModalDialog from "../common/ModalDialog.jsx";
import Glyph from "./Glyph.jsx";

const SLIDE_MS = 8000;

function useSlides() {
  const { branchCards, getHero, pastors } = useSiteData();
  const { church, matchBranch } = useVisitor();
  const { events } = useCalendarEvents();
  const image = (key, file) => getHero(key, `./assets/images/derived/${file}`).desktopImage;
  const next = nextGathering(events, Date.now(), church, matchBranch)?.event;
  const senior = pastors.find((person) => person.id === "senior-pastor") || pastors[0];
  const nextDetails = next && [
    matchBranch(next.location)?.name,
    `${visitDate(next.start)}, ${visitTime(next.start)}`,
    relativeTime(Date.parse(next.start), Date.now()),
  ];
  return [
    {
      image: "./assets/images/LPC-google-images/LPC photo 09.jpg",
      focal: "center bottom",
      kicker: "Welcome",
      title: "Welcome to London Pentecostal Church.",
      text: "A multicultural church family growing in faith and doing life together. Wherever you are on your journey, you’re welcome here.",
    },
    {
      image: image("about", "branches-hero.jpg"),
      kicker: "Who we are",
      title: "Know Jesus. Make Him known.",
      text: "Building a spiritual house for spiritual sacrifices. A community from all walks of life, growing in relationship with God.",
      actions: [["About LPC", "/about"]],
    },
    {
      image: image("branches", "branches-hero.jpg"),
      kicker: "Where we meet",
      title: `${branchCards.length} churches. One family.`,
      text: branchCards.map((branch) => branch.name).join(" · "),
      actions: [["Explore the map", "/branches"]],
    },
    {
      image: image("plan-your-visit", "visit-family.jpg"),
      kicker: next ? "Coming up" : "Sundays",
      title: next ? next.title : "Worship together every Sunday.",
      text: next
        ? `${nextDetails.filter(Boolean).join(" · ")}. Services in Hindi, English and Malayalam.`
        : "Services in Hindi, English and Malayalam at the main church, and across our branches.",
      actions: [["Build my visit plan", "journey"]],
    },
    {
      image: image("youth", "youth-hero.jpg"),
      kicker: "For every generation",
      title: "A place for all ages to belong.",
      text: "Sunday School · Christ Envoys Youth · Women in Christ · Food Bank",
      actions: [["Explore ministries", "/ministries"]],
    },
    {
      image: image("pastors", "pastors-hero.jpg"),
      kicker: "Our ministers",
      title: "People who walk with you.",
      text: senior
        ? `${senior.name}${senior.role ? `, ${senior.role}` : ""}, and a pastoral team serving the LPC family.`
        : "A pastoral team serving the LPC family.",
      actions: [["Meet our ministers", "/pastors"]],
    },
    {
      image: image("watch", "watch-camera.jpg"),
      kicker: "Online",
      title: "Worship wherever you are.",
      text: "Live services and recent messages from our churches, together in one place.",
      actions: [["Watch services", "/watch"]],
    },
    {
      image: image("plan-your-visit", "visit-family.jpg"),
      kicker: "Your next step",
      title: "You belong here.",
      text: "Come as you are. Build a personal visit plan in under a minute, or ask us anything.",
      actions: [
        ["Build my visit plan", "journey"],
        ["Ask a question", "ask"],
      ],
    },
  ];
}

/** Full-screen, story-style introduction to the church. */
export default function WelcomeTour({ onClose }) {
  const slides = useSlides();
  const navigate = useNavigate();
  const { openAsk, openJourney } = useVisitor();
  const barsRef = useRef(null);
  const elapsedRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [held, setHeld] = useState(false);
  const last = slides.length - 1;
  const slide = slides[index];

  function show(target) {
    elapsedRef.current = 0;
    setIndex(Math.min(last, Math.max(0, target)));
  }

  useEffect(() => {
    const bar = barsRef.current.children[index].firstChild;
    bar.style.setProperty("--fill", Math.min(1, elapsedRef.current / SLIDE_MS));
    if (paused || held) return undefined;
    let previous = 0;
    let frame = requestAnimationFrame(function tick(now) {
      const passed = previous ? now - previous : 0;
      previous = now;
      if (!document.hidden) elapsedRef.current += passed;
      bar.style.setProperty("--fill", Math.min(1, elapsedRef.current / SLIDE_MS).toFixed(3));
      if (elapsedRef.current < SLIDE_MS) frame = requestAnimationFrame(tick);
      else if (index < last) {
        elapsedRef.current = 0;
        setIndex(index + 1);
      } else setPaused(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [index, paused, held, last]);

  function togglePause() {
    if (paused && index === last && elapsedRef.current >= SLIDE_MS) show(0);
    setPaused(!paused);
  }

  function follow(target) {
    onClose();
    if (target === "journey") openJourney();
    else if (target === "ask") openAsk();
    else navigate(target);
  }

  return (
    <ModalDialog
      aria-label="Welcome tour"
      className={`tour-dialog${paused || held ? " is-paused" : ""}`}
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") show(index + 1);
        else if (event.key === "ArrowLeft") show(index - 1);
        else if (event.key === " " && !event.target.closest("button")) {
          event.preventDefault();
          togglePause();
        }
      }}
      onPointerCancel={() => setHeld(false)}
      onPointerLeave={() => setHeld(false)}
      onPointerUp={() => setHeld(false)}
    >
      <div aria-hidden="true" className="tour-bars" ref={barsRef}>
        {slides.map((item, i) => (
          <span key={item.kicker + i}>
            <i key={i === index ? "current" : "still"} style={i === index ? undefined : { "--fill": i < index ? 1 : 0 }} />
          </span>
        ))}
      </div>
      <header>
        <span className="tour-brand">
          <img alt="" src="./assets/images/brand/lpc-logo.png" />
          LPC · Welcome tour
        </span>
        <button aria-label={paused ? "Play the tour" : "Pause the tour"} onClick={togglePause} type="button">
          <Glyph name={paused ? "play" : "pause"} size={18} />
        </button>
        <button aria-label="Close the tour" data-autofocus onClick={onClose} type="button">
          <Glyph name="close" size={18} />
        </button>
      </header>
      <div className="tour-stage" onPointerDown={(event) => !event.target.closest("button") && setHeld(true)}>
        <article aria-label={`${index + 1} of ${slides.length}`} aria-roledescription="slide" className="tour-slide" key={index}>
          {slide.image && <img alt="" className="tour-slide__image" src={slide.image} style={{ objectPosition: slide.focal }} />}
          <div className="tour-slide__copy">
            <p>{slide.kicker}</p>
            <h2>{slide.title}</h2>
            <span>{slide.text}</span>
            <div className="tour-slide__actions">
              {slide.actions?.map(([label, target], i) => (
                <button className={`btn ${i ? "btn--hero-glass" : "btn--gold"}`} key={label} onClick={() => follow(target)} type="button">
                  {label}
                  {!i && <span aria-hidden="true"> →</span>}
                </button>
              ))}
            </div>
          </div>
        </article>
      </div>
      <button aria-label="Previous slide" className="tour-nav tour-nav--previous" disabled={index === 0} onClick={() => show(index - 1)} type="button">
        ‹
      </button>
      <button aria-label="Next slide" className="tour-nav tour-nav--next" disabled={index === last} onClick={() => show(index + 1)} type="button">
        ›
      </button>
      <p aria-live="polite" className="sr-only">
        {slide.kicker}: {slide.title}
      </p>
    </ModalDialog>
  );
}

export function TourLaunch() {
  const { openTour } = useVisitor();
  return (
    <button className="tour-launch" onClick={openTour} type="button">
      <span aria-hidden="true" className="tour-launch__ring">
        <Glyph name="play" size={16} />
      </span>
      <span>
        <strong>New here? Take the 60-second tour</strong>
        <small>Who we are, where we meet and your first step</small>
      </span>
    </button>
  );
}
