import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useVisitor } from "../../context/visitorContext.js";
import { useCalendarEvents } from "../../hooks/useCalendarEvents.js";
import { nextGathering } from "../../lib/gatherings.js";
import { visitDate, visitTime } from "../../lib/visitPlan.js";

function countdown(start, now) {
  const seconds = Math.max(0, Math.floor((start - now) / 1000));
  return [
    ["days", Math.floor(seconds / 86400)],
    ["hrs", Math.floor(seconds / 3600) % 24],
    ["min", Math.floor(seconds / 60) % 60],
    ["sec", seconds % 60],
  ];
}

/** Counts down to the visitor's planned visit, their church's next service, or the next one anywhere. */
export default function NextGathering() {
  const { church, matchBranch, openEvent, visit } = useVisitor();
  const { events } = useCalendarEvents();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const planned = visit?.start && Date.parse(visit.end) > now ? { ...visit, allDay: false } : null;
  const next = planned
    ? { event: planned, live: Date.parse(planned.start) <= now }
    : nextGathering(events, now, church, matchBranch);
  if (!next) return null;

  const { event, live, own } = next;
  const branch = matchBranch(event.location);
  let label = own ? "Next at your church" : "Next gathering";
  if (live) label = "Happening now";
  else if (planned) label = "Your planned visit";

  return (
    <div className={`next-gathering${live ? " is-live" : ""}`}>
      <button className="next-gathering__main" onClick={() => openEvent(event)} type="button">
        <span aria-hidden="true" className="next-gathering__pulse" />
        <span className="next-gathering__copy">
          <small>{label}</small>
          <strong>{event.title}</strong>
          <span>
            {[branch?.calendarLabel || branch?.name, `${visitDate(event.start)}, ${visitTime(event.start)}`].filter(Boolean).join(" · ")}
          </span>
        </span>
      </button>
      {live ? (
        <Link className="next-gathering__live" to="/watch">
          Watch services <span aria-hidden="true">→</span>
        </Link>
      ) : (
        <div aria-hidden="true" className="next-gathering__clock">
          {countdown(Date.parse(event.start), now).map(([unit, value]) => (
            <span key={unit}>
              <b className="is-tick" key={value}>
                {String(value).padStart(2, "0")}
              </b>
              <i>{unit}</i>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
