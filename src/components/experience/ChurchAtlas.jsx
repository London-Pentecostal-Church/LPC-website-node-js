import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useVisitor } from "../../context/visitorContext.js";
import { useCalendarEvents } from "../../hooks/useCalendarEvents.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { estuary, isOnAtlas, projectPlace, smoothPath, thames } from "../../lib/atlas.js";
import { locationProblem, mapsUrl, prefersReducedMotion } from "../../lib/browser.js";
import { filterEvents, nextMeetingPlace, relativeTime } from "../../lib/gatherings.js";
import { churchPosition, milesBetween, milesLabel, rankChurches } from "../../lib/nearby.js";
import { visitDate, visitTime } from "../../lib/visitPlan.js";
import Glyph from "./Glyph.jsx";

const FLIGHT_MS = 2600;
const LABELS = [
  [[51.6, -0.33], "LONDON"],
  [[51.82, 0.72], "ESSEX"],
  [[51.375, 0.42], "KENT"],
  [[51.458, 0.83], "Thames Estuary", "atlas-label--water"],
  [[51.697, -0.12], "M25", "atlas-label--small"],
];
const pinColor = (branch) => (/^#[0-9a-f]{6}$/i.test(branch.color || "") ? branch.color : "#8f0f14");
const point = (place) => projectPlace(place).map((value) => value.toFixed(1));
const estuaryPath = `${estuary.map((place, index) => (index ? "L" : "M") + point(place).join(" ")).join(" ")}Z`;

function linkPath(from, to, index) {
  const [mx, my] = projectPlace(from);
  const [x, y] = projectPlace(to);
  const bend = index % 2 ? 0.16 : -0.16;
  const control = [(mx + x) / 2 + (y - my) * bend, (my + y) / 2 - (x - mx) * bend];
  return `M${point(from).join(" ")} Q${control.map((value) => value.toFixed(1)).join(" ")} ${point(to).join(" ")}`;
}

const shortWhen = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", hour: "2-digit", minute: "2-digit" });

/** Which side of its pin a name goes, so it clears the edge and its neighbours. */
function labelSide(place, others) {
  const [x, y] = projectPlace(place);
  if (x > 760) return "below";
  const crowded = others.some((other) => {
    const [ox, oy] = projectPlace(other);
    return ox > x && ox - x < 280 && Math.abs(oy - y) < 30;
  });
  return crowded ? "left" : "right";
}

function Pin({ branch, place, side, meeting, selected, onSelect }) {
  const [x, y] = projectPlace(place);
  const labelX = { below: 0, left: -20, right: 20 }[side];
  const when = meeting && (meeting.live ? "Meeting now" : `Next · ${shortWhen.format(new Date(meeting.event.start))}`);
  return (
    <g
      aria-label={when ? `${branch.name}. ${when}` : branch.name}
      aria-pressed={selected}
      className={`atlas-pin${selected ? " is-selected" : ""}${meeting ? " is-next" : ""}`}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onSelect();
      }}
      role="button"
      style={{ "--pin": pinColor(branch) }}
      tabIndex={0}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
    >
      <circle className="atlas-pin__pulse" r="13" />
      <circle className="atlas-pin__halo" r="13" />
      <circle className="atlas-pin__dot" r="8" />
      <text textAnchor={{ below: "middle", left: "end", right: "start" }[side]} x={labelX} y={side === "below" ? 34 : 6}>
        {branch.name}
        {when && (
          <tspan className="atlas-pin__when" dy="1.25em" x={labelX}>
            {when}
          </tspan>
        )}
      </text>
    </g>
  );
}

/** A light that travels from one church to the next meeting, drawing its route. */
function Journey({ from, to, onArrive }) {
  const trail = useRef(null);
  const light = useRef(null);
  const arrive = useRef(onArrive);
  useEffect(() => {
    arrive.current = onArrive;
  });
  useEffect(() => {
    const path = trail.current;
    const length = path.getTotalLength();
    path.style.strokeDasharray = length;
    let started;
    let frame = requestAnimationFrame(function step(time) {
      started ??= time;
      const progress = Math.min(1, (time - started) / FLIGHT_MS);
      const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2;
      const { x, y } = path.getPointAtLength(length * eased);
      path.style.strokeDashoffset = length * (1 - eased);
      light.current.setAttribute("transform", `translate(${x} ${y})`);
      if (progress < 1) frame = requestAnimationFrame(step);
      else arrive.current();
    });
    return () => cancelAnimationFrame(frame);
  }, [from, to]);
  return (
    <g aria-hidden="true" className="atlas-journey">
      <path d={linkPath(from, to, 0)} ref={trail} strokeDashoffset="9999" />
      <g ref={light} transform={`translate(${point(from).join(" ")})`}>
        <circle className="atlas-journey__glow" r="26" />
        <circle r="8" />
      </g>
    </g>
  );
}

function AtlasMap({ placed, selected, here, meeting, journey, onSelect }) {
  const mother = placed.find((item) => item.branch.slug === "chadwell-heath") || placed[0];
  const [lx, ly] = projectPlace([51.475, -0.12]);
  return (
    <svg aria-label="Map of LPC churches across London and Essex" preserveAspectRatio="xMidYMid meet" role="group" viewBox="0 0 1000 620">
      <defs>
        <radialGradient cx="42%" cy="52%" id="atlas-glow" r="75%">
          <stop offset="0" stopColor="#1c4a7c" />
          <stop offset="1" stopColor="#071a3e" />
        </radialGradient>
        <pattern height="24" id="atlas-dots" patternUnits="userSpaceOnUse" width="24">
          <circle cx="2" cy="2" fill="#ffffff" opacity=".1" r="1.1" />
        </pattern>
      </defs>
      {/* Drawn past the edges, which show when the frame has another shape. */}
      <rect fill="url(#atlas-glow)" height="1860" width="2000" x="-500" y="-620" />
      <rect fill="url(#atlas-dots)" height="1860" width="2000" x="-500" y="-620" />
      <ellipse className="atlas-city" cx={lx} cy={ly - 20} rx="205" ry="165" />
      <ellipse className="atlas-ring" cx={lx} cy={ly} rx="269" ry="238" />
      <path className="atlas-water" d={estuaryPath} />
      <path className="atlas-river" d={smoothPath(thames)} />
      {LABELS.map(([place, text, className = ""]) => (
        <text className={`atlas-label ${className}`} key={text} textAnchor={className ? "middle" : "start"} x={point(place)[0]} y={point(place)[1]}>
          {text}
        </text>
      ))}
      <g className="atlas-links">
        {placed
          .filter((item) => item !== mother)
          .map(({ branch, place }, index) => (
            <path
              className={`atlas-link${branch.slug === selected ? " is-selected" : ""}`}
              d={linkPath(mother.place, place, index)}
              key={branch.slug}
            />
          ))}
      </g>
      {here && isOnAtlas(here) && (
        <g className="atlas-you" transform={`translate(${point(here).join(" ")})`}>
          <circle className="atlas-you__pulse" r="12" />
          <circle r="6" />
          <text x="14" y="5">
            You
          </text>
        </g>
      )}
      <g className="atlas-pins">
        {placed.map(({ branch, place }) => (
          <Pin
            branch={branch}
            key={branch.slug}
            meeting={meeting?.slug === branch.slug ? meeting : null}
            onSelect={() => onSelect(branch.slug)}
            place={place}
            selected={branch.slug === selected}
            side={labelSide(place, placed.filter((item) => item.branch !== branch).map((item) => item.place))}
          />
        ))}
      </g>
      {journey && <Journey {...journey} />}
    </svg>
  );
}

function ChurchCard({ branch, place, events, meeting, together, now, quiet }) {
  const { church, here, matchBranch, openJourney, setChurch } = useVisitor();
  const address = String(branch.address || "").trim();
  const next = filterEvents(events, { now, slug: branch.slug }, matchBranch).find((event) => !event.allDay);
  const mine = church?.slug === branch.slug;
  return (
    <aside aria-live={quiet ? "off" : "polite"} className="atlas__card">
      <div className="atlas__card-top" style={{ "--pin": pinColor(branch) }}>
        {branch.logo && <img alt="" src={branch.logo} />}
        <div>
          <h3>{branch.churchName || branch.name}</h3>
          <p>{branch.subtitle || "Pentecostal Church"}</p>
        </div>
      </div>
      <dl>
        <div>
          <dt>Where</dt>
          <dd>{address || branch.summary || "See the church page for location details."}</dd>
        </div>
        <div>
          <dt>{meeting ? (meeting.live ? "Meeting now" : "Next meeting across LPC") : "Next gathering"}</dt>
          <dd>
            {next ? (
              <>
                <strong>{next.title}</strong>
                <br />
                {visitDate(next.start)}, {visitTime(next.start)} · {relativeTime(Date.parse(next.start), now)}
                {together.length > 0 && (
                  <>
                    <br />
                    Also at this time: {together.join(", ")}
                  </>
                )}
              </>
            ) : (
              branch.services || "No meetings are in the church calendar yet. Contact us for times."
            )}
          </dd>
        </div>
        {here && (
          <div>
            <dt>From you</dt>
            <dd>About {milesLabel(milesBetween(here, place))}</dd>
          </div>
        )}
      </dl>
      <button aria-pressed={mine} className="atlas__mine" onClick={() => setChurch(mine ? "" : branch.slug)} type="button">
        {mine ? "★ Remembered as your church · Clear" : "☆ Remember as my church"}
      </button>
      <div className="atlas__card-actions">
        <Link className="btn btn--gold" to={`/branches/${encodeURIComponent(branch.slug)}`}>
          Explore church <span aria-hidden="true">→</span>
        </Link>
        <button className="btn btn--outline" onClick={() => openJourney(branch.slug)} type="button">
          Plan my visit
        </button>
        {address && (
          <a className="atlas__directions" href={mapsUrl(address)} rel="noopener noreferrer" target="_blank">
            Directions ↗
          </a>
        )}
      </div>
    </aside>
  );
}

/**
 * Interactive map of the churches. When it comes into view it travels to the
 * church with the next meeting, and moves on once that meeting ends. Choosing a
 * church takes over. Hidden when fewer than two churches can be placed.
 */
export default function ChurchAtlas() {
  const { branchCards } = useSiteData();
  const { church, here, locate, matchBranch } = useVisitor();
  const { events } = useCalendarEvents();
  const mapRef = useRef(null);
  const [now, setNow] = useState(Date.now);
  const [seen, setSeen] = useState(false);
  const [chosen, setChosen] = useState("");
  const [arrived, setArrived] = useState(null);
  const [status, setStatus] = useState("");

  const placed = branchCards
    .map((branch) => ({ branch, place: churchPosition(branch) }))
    .filter((item) => item.place && isOnAtlas(item.place));
  const others = branchCards.filter((branch) => !placed.some((item) => item.branch === branch));
  const find = (slug) => placed.find((item) => item.branch.slug === slug);
  const shown = placed.length > 1;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!shown) return undefined;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: 0.45 });
    observer.observe(mapRef.current);
    return () => observer.disconnect();
  }, [shown]);

  if (!shown) return null;

  const meeting = nextMeetingPlace(events, now, placed.map((item) => item.branch.slug), matchBranch);
  const home = find(church?.slug) || placed[0];
  // The first journey needs somewhere else to start when home is the destination.
  const origin = find(arrived?.slug) || (home.branch.slug === meeting?.slug ? placed.find((item) => item !== home) : home);
  const travelling =
    seen && meeting && !chosen && arrived?.key !== meeting.key && origin.branch.slug !== meeting.slug && !prefersReducedMotion();
  const current = find(chosen) || (seen && meeting && !travelling ? find(meeting.slug) : origin);
  const choose = (slug) => {
    setChosen(slug);
    setStatus("");
  };
  const travelToNext = () => {
    setArrived({ slug: current.branch.slug });
    choose("");
  };

  async function showNearest() {
    setStatus("Finding you…");
    try {
      const position = await locate();
      const [nearest] = rankChurches(position, placed.map((item) => item.branch));
      setChosen(nearest.branch.slug);
      const outside = isOnAtlas(position) ? "" : " You are outside the area shown.";
      setStatus(`Nearest: ${nearest.branch.name}, about ${milesLabel(nearest.miles)}.${outside}`);
    } catch (error) {
      setStatus(`${locationProblem(error)} Choose a church instead.`);
    }
  }

  return (
    <section
      aria-labelledby="atlas-title"
      className="atlas container"
    >
      <header className="atlas__heading">
        <p className="section-label">One family · London &amp; Essex</p>
        <h2 id="atlas-title">Explore the LPC family map.</h2>
        <p>Choose a church to see where it is, what is next and how to get there.</p>
      </header>
      <div className="atlas__stage">
        <div className="atlas__map" ref={mapRef}>
          <AtlasMap
            here={here}
            journey={
              travelling && {
                from: origin.place,
                to: find(meeting.slug).place,
                onArrive: () => setArrived({ slug: meeting.slug, key: meeting.key }),
              }
            }
            meeting={meeting}
            onSelect={choose}
            placed={placed}
            selected={current.branch.slug}
          />
          <div className="atlas__tools">
            <button onClick={showNearest} type="button">
              <Glyph name="pin" size={18} />
              <span>Show me on the map</span>
            </button>
            {meeting && !travelling && current.branch.slug !== meeting.slug && (
              <button onClick={travelToNext} type="button">
                <span>{meeting.live ? "Go to the meeting now" : "Go to the next meeting"}</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
            <span data-atlas-status="" role="status">{status}</span>
          </div>
          <p className="atlas__note">Illustrative map · distances are straight-line estimates</p>
        </div>
        <ChurchCard
          branch={current.branch}
          events={events}
          key={current.branch.slug}
          meeting={current.branch.slug === meeting?.slug ? meeting : null}
          now={now}
          place={current.place}
          quiet={!chosen}
          together={current.branch.slug === meeting?.slug ? meeting.also.map((slug) => find(slug).branch.name) : []}
        />
      </div>
      <div aria-label="Choose a church" className="atlas__chips" role="group">
        {placed.map(({ branch }) => (
          <button
            aria-pressed={branch === current.branch}
            key={branch.slug}
            onClick={() => choose(branch.slug)}
            style={{ "--pin": pinColor(branch) }}
            type="button"
          >
            <i aria-hidden="true" />
            {branch.name}
          </button>
        ))}
        {others.map((branch) => (
          <Link key={branch.slug} to={`/branches/${encodeURIComponent(branch.slug)}`}>
            {branch.name} <span aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
