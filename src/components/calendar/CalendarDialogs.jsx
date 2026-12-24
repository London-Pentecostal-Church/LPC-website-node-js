import { useState } from "react";
import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { downloadBlob } from "../../lib/browser.js";
import { matchCalendarBranch } from "../../lib/branches.js";
import { agendaRows, calendarEventFile, eventWhen } from "../../lib/calendar.js";
import ModalDialog from "../common/ModalDialog.jsx";

function downloadEvent(event) {
  const file = new Blob([calendarEventFile(event)], { type: "text/calendar;charset=utf-8" });
  downloadBlob(file, `lpc-event-${event.start.slice(0, 10)}.ics`);
}

/** One event: when, where, directions and a calendar download. */
export function CalendarEventDialog({ event, onClose }) {
  const { branchConfig } = useSiteData();
  const branch = matchCalendarBranch(event.location, branchConfig.branches);
  return (
    <ModalDialog className="calendar-event-dialog" labelledBy="calendar-event-title" onClose={onClose}>
      <header>
        <p className="section-label">Upcoming at LPC</p>
        <button data-autofocus className="btn btn--outline" onClick={onClose} type="button">
          Close
        </button>
      </header>
      <h2 id="calendar-event-title">{event.title}</h2>
      <dl>
        <dt>When · London time</dt>
        <dd>{eventWhen(event)}</dd>
        <dt>Where</dt>
        <dd>{event.location || "Location to be confirmed."}</dd>
      </dl>
      <div className="calendar-event-actions">
        <button className="btn btn--gold" onClick={() => downloadEvent(event)} type="button">
          Save to calendar
        </button>
        {event.location && (
          <a
            className="btn btn--outline"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
            rel="noopener noreferrer"
            target="_blank"
          >
            Get directions ↗
          </a>
        )}
      </div>
      <p className="calendar-event-help">Download the .ics file, then open it in your calendar app to add this event.</p>
      {branch && (
        <Link className="calendar-event-branch" onClick={onClose} to={`/branches/${encodeURIComponent(branch.slug)}`}>
          Explore {branch.name} →
        </Link>
      )}
    </ModalDialog>
  );
}

/** Every upcoming event as a searchable list. */
export function CalendarAgendaDialog({ events, onClose, onOpenEvent }) {
  const [query, setQuery] = useState("");
  const rows = agendaRows(events, query);
  return (
    <ModalDialog className="calendar-agenda-dialog" labelledBy="calendar-agenda-title" onClose={onClose}>
      <header>
        <div>
          <p className="section-label">Church calendar</p>
          <h2 id="calendar-agenda-title">Find your next gathering.</h2>
        </div>
        <button className="btn btn--outline" onClick={onClose} type="button">
          Close
        </button>
      </header>
      <label className="calendar-agenda-search">
        Search events
        <input
          data-autofocus
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Event, church, town or date"
          type="search"
          value={query}
        />
      </label>
      <p data-agenda-count role="status">
        {rows.length} {rows.length === 1 ? "event" : "events"} {query.trim() ? "found" : "upcoming"}
      </p>
      <div className="calendar-agenda-list">
        {rows.map(({ event, when, time }, index) => (
          <button className="calendar-agenda-row" key={`${event.id}-${event.start}-${index}`} onClick={() => onOpenEvent(event)} type="button">
            <span>
              <strong>{when}</strong>
              <small>{time}</small>
            </span>
            <span>
              <strong>{event.title}</strong>
              {event.location && <small>{event.location}</small>}
            </span>
            <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>
      {rows.length === 0 && <p>No matching events. Try another word or clear the search.</p>}
    </ModalDialog>
  );
}
