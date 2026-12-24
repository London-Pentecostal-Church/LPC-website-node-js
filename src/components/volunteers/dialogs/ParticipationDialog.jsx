import { useEffect, useRef, useState } from "react";
import { usePlanner } from "../../../hooks/usePlanner.js";
import { isIsoDate } from "../../../lib/planner/format.js";
import { needsOpportunity, participationCohort, rankParticipation, reportRoles } from "../../../lib/planner/participation.js";
import { plannerApi } from "../../../services/plannerApi.js";
import { Field, Options } from "../controls.jsx";
import PlannerDialog from "./PlannerDialog.jsx";

const PAGE_SIZE = 8;
const DATE_DELAY_MS = 250;

function Metric({ value, label }) {
  return (
    <div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function PersonBar({ person: r, max, role }) {
  const needs = needsOpportunity(r);
  const status = r.confirmed === 0 ? "No allocations" : needs ? "Below average" : "";
  return (
    <details className={`wp-report-person${needs ? " needs-opportunity" : ""}`}>
      <summary>
        <span className="wp-report-person-name">
          {r.name}
          {status && <small>{status}</small>}
        </span>
        <span aria-hidden="true" className="wp-report-bar">
          <i className="wp-report-past" style={{ width: `${(100 * r.past) / max}%` }} />
          <i className="wp-report-future" style={{ width: `${(100 * r.upcoming) / max}%` }} />
        </span>
        <strong aria-label={`${r.confirmed} confirmed allocations`} className="wp-report-total">
          {r.confirmed}
          <span aria-hidden="true">⌄</span>
        </strong>
      </summary>
      <div className="wp-report-person-detail">
        <Metric label="Past confirmed" value={r.past} />
        <Metric label="Upcoming" value={r.upcoming} />
        <Metric label="Draft" value={r.draft} />
        <Metric label="Reserve" value={r.reserve} />
        <Metric label={role ? "Eligible meetings" : "Eligible role opportunities"} value={r.eligible} />
        <Metric label={role ? "Availability to check" : "Availability checks"} value={r.unknown} />
        <p>
          Last: {r.last || "None in period"} · Next: {r.next || "Not booked"}
        </p>
      </div>
    </details>
  );
}

/** Confirmed duties per person, fewest opportunities first. */
export function ParticipationChart({ report, role = "", needsOnly = false, search = "", page = 0, onPage }) {
  const cohort = participationCohort(report, role);
  const matches = rankParticipation(cohort, { needsOnly, search });
  const max = Math.max(1, ...cohort.map((r) => r.confirmed));
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const current = Math.min(Math.max(0, page), pages - 1);
  const first = current * PAGE_SIZE;
  return (
    <>
      <div className="wp-report-metrics">
        <Metric label="Eligible people" value={cohort.length} />
        <Metric label="Confirmed duties" value={cohort.reduce((n, r) => n + r.confirmed, 0)} />
        <Metric label="Need opportunity" value={cohort.filter(needsOpportunity).length} />
      </div>
      <div className="wp-report-chart-head">
        <h3>Allocation balance</h3>
        <span className="wp-report-legend">
          <span>
            <i className="wp-report-past" />
            Past
          </span>
          <span>
            <i className="wp-report-future" />
            Upcoming
          </span>
        </span>
      </div>
      <p className="wp-report-chart-hint">
        {role ? "Primary allocations" : "All roles · duties combined"} · fewest opportunities first · tap a name for detail
      </p>
      <div aria-label="Confirmed allocations by person" className="wp-report-bars" role="group">
        {matches.length ? (
          matches.slice(first, first + PAGE_SIZE).map((r) => <PersonBar key={r.memberId || r.name} max={max} person={r} role={role} />)
        ) : (
          <p className="wp-report-empty">No matching people for this view.</p>
        )}
      </div>
      <div className="wp-report-pagination">
        <span>{matches.length ? `${first + 1}–${Math.min(first + PAGE_SIZE, matches.length)} of ${matches.length}` : "0 people"}</span>
        <button
          aria-label="Previous people"
          className="vs-btn vs-secondary"
          disabled={current === 0}
          onClick={() => onPage?.(current - 1)}
          type="button"
        >
          ←
        </button>
        <button
          aria-label="Next people"
          className="vs-btn vs-secondary"
          disabled={current >= pages - 1}
          onClick={() => onPage?.(current + 1)}
          type="button"
        >
          →
        </button>
      </div>
    </>
  );
}

const reportQuery = (report, start, end) =>
  new URLSearchParams({ kind: report.kind, start, end, branch: report.branch || "", team: report.team || "" });

const validRange = (start, end) =>
  isIsoDate(start) && isIsoDate(end) && end >= start && (Date.parse(end) - Date.parse(start)) / 86400000 <= 366;

/**
 * Who has served and who is due an opportunity, with an Excel download. A new
 * date range hides the old figures until the matching report has loaded.
 */
export default function ParticipationDialog({ initialReport }) {
  const { actions } = usePlanner();
  const [report, setReport] = useState(initialReport);
  const [range, setRange] = useState({ start: initialReport.start, end: initialReport.end });
  const [status, setStatus] = useState("Dates update automatically.");
  const [filters, setFilters] = useState({ role: "", needsOnly: false, search: "" });
  const [page, setPage] = useState(0);
  const loadedFor = useRef(range);

  const current = range.start === report.start && range.end === report.end;
  const { setDialogError } = actions;

  useEffect(() => {
    if (loadedFor.current === range) return undefined;
    loadedFor.current = range;
    setDialogError(null);
    if (range.start === report.start && range.end === report.end) {
      setStatus(`Showing ${report.start} to ${report.end}`);
      return undefined;
    }
    if (!validRange(range.start, range.end)) {
      setStatus("Choose valid dates, up to one year apart.");
      return undefined;
    }
    setStatus("Updating date range…");
    let active = true;
    const timer = setTimeout(() => {
      plannerApi("/report?" + reportQuery(report, range.start, range.end)).then(
        (next) => {
          if (!active) return;
          setReport(next);
          setPage(0);
          setFilters((value) => ({ ...value, role: reportRoles(next).includes(value.role) ? value.role : "" }));
          setStatus(`Showing ${next.start} to ${next.end}`);
        },
        (error) => {
          if (!active) return;
          setStatus("");
          setDialogError({ text: error.message, conflictId: "" });
        },
      );
    }, DATE_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [range, report, setDialogError]);

  const filter = (patch) => {
    setFilters({ ...filters, ...patch });
    setPage(0);
  };
  const roles = reportRoles(report);
  return (
    <PlannerDialog
      className="wp-report-dialog"
      footer={(cancel) => (
        <button className="vs-btn" onClick={cancel} type="button">
          Cancel
        </button>
      )}
      title={report.kind === "ministry" ? "Pastoral participation report" : "Choir & media participation report"}
    >
      <p className="vs-help" data-report-scope>
        {report.branch || "All branches"} · {report.team || "All teams"}
        {current && ` · ${report.meetings} meetings`}
      </p>
      <div className="wp-report-toolbar">
        <div className="wp-report-dates">
          <Field label="From">
            <input name="start" onChange={(event) => setRange({ ...range, start: event.target.value })} required type="date" value={range.start} />
          </Field>
          <Field label="To">
            <input name="end" onChange={(event) => setRange({ ...range, end: event.target.value })} required type="date" value={range.end} />
          </Field>
        </div>
        {current && (
          <a
            className="vs-btn"
            data-report-download
            download
            href={`/api/volunteers/report?${reportQuery(report, report.start, report.end)}&format=xlsx`}
          >
            Download Excel (.xlsx)
          </a>
        )}
      </div>
      <p aria-live="polite" className="vs-help wp-report-status" data-report-status role="status">
        {status}
      </p>
      <section className="wp-participation-dashboard">
        <div className="wp-report-filters">
          <Field label="Compare roles">
            <select data-report-role onChange={(event) => filter({ role: event.target.value })} value={filters.role}>
              <Options empty="All roles" values={roles} />
            </select>
          </Field>
          <label className="wp-report-needs">
            <input checked={filters.needsOnly} data-report-needs onChange={(event) => filter({ needsOnly: event.target.checked })} type="checkbox" />
            Needs opportunity
          </label>
          <Field label="Find a person">
            <input
              data-report-search
              onChange={(event) => filter({ search: event.target.value })}
              placeholder="Search name"
              type="search"
              value={filters.search}
            />
          </Field>
        </div>
        <div data-report-chart hidden={!current}>
          <ParticipationChart {...filters} onPage={setPage} page={page} report={report} />
        </div>
      </section>
      <details className="wp-report-method">
        <summary>How the comparison works</summary>
        <p className="vs-help">
          All roles combines duties per person. Fairness is compared with the expected opportunities for their eligible role mix.
        </p>
        {report.notes.map((note) => (
          <p className="vs-help" key={note}>
            {note}
          </p>
        ))}
      </details>
    </PlannerDialog>
  );
}
