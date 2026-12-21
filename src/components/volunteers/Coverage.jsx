import { usePlanner } from "../../hooks/usePlanner.js";
import { plural, roleLabel } from "../../lib/planner/format.js";
import { NON_CHOIR_ROLES, choirTeamBadge, pastorReserveIds, readiness } from "../../lib/planner/rules.js";
import { Badge, Btn } from "./controls.jsx";

/** A person's availability response for one session. */
export function AvailabilityLabel({ session, memberId }) {
  const { model } = usePlanner();
  const value = model.availability(session, memberId);
  return (
    <small className={`vs-status ${value === "available" ? "vs-ok" : value === "unavailable" ? "vs-warning" : ""}`}>
      {value === "unsure" ? "No availability response yet" : value === "available" ? "✓ Available to serve" : "Cannot attend"}
    </small>
  );
}

/** "Confirm I'm available", or a confirmation once given. */
export function AvailabilityButton({ session }) {
  const { model, actions } = usePlanner();
  if (model.availability(session, model.actor.id) === "available")
    return (
      <span className="vs-availability-confirmed" role="status">
        ✓ I’m available
      </span>
    );
  return (
    <Btn onClick={() => actions.save({ action: "availability", sessionId: session.id, value: "available" })} secondary>
      Confirm I’m available
    </Btn>
  );
}

/** The shown person's duties at a meeting, main or reserve. */
export function DutyCallout({ duties }) {
  const { model } = usePlanner();
  const id = model.personalId();
  return (
    <section aria-label="Your assigned duties" className="wp-duty-callout">
      <span className="wp-duty-label">
        {model.viewedMemberId ? `${model.name(id)} · Assigned duties` : `Your ${duties.length > 1 ? "duties" : "duty"}`}
      </span>
      {duties.map((duty, index) => (
        <div className="wp-duty-line" key={`${duty.role}-${index}`}>
          <strong>{roleLabel(duty.role)}</strong>
          <span className={`wp-duty-position ${duty.main === id ? "" : "wp-duty-reserve"}`}>
            {duty.main === id ? "Main" : "Reserve"}
          </span>
        </div>
      ))}
    </section>
  );
}

function CoverageRow({ label, value }) {
  const pastor = label === "Pastor";
  return (
    <p className={pastor && !value ? "wp-pastor-needed" : undefined}>
      <strong>{label}:</strong> {value || (pastor ? "Not arranged — scheduler action needed" : "Arrange locally")}
    </p>
  );
}

/** Pastor, standby, choir lead and reserves for a meeting. */
export function CoverageSummary({ session }) {
  const { model } = usePlanner();
  if (session.cancelled) return null;
  const r = readiness(session);
  const reserves = pastorReserveIds(session, model.state.sessions);
  return (
    <div className="wp-coverage">
      <CoverageRow label="Pastor" value={r.pastorId ? model.name(r.pastorId) : ""} />
      <CoverageRow label="Standby prayer leader (optional)" value={r.emergencyMemberId ? model.name(r.emergencyMemberId) : ""} />
      <CoverageRow label="Choir lead" value={r.choirLeadId ? model.name(r.choirLeadId) : ""} />
      <CoverageRow label="Pastor reserve (optional)" value={reserves.map(model.name).join(", ")} />
      <small>
        {r.otherVacancies ? `${plural(r.otherVacancies, "other place")} to arrange locally. ` : ""}
        Other roles can be arranged locally and recorded later.
      </small>
    </div>
  );
}

const CHOIR_GROUPS = [
  ["Worship lead", ["Lead singer"]],
  ["Singers & musicians", ["Choir singer", "Keyboard player", "Guitarist"]],
  ["Sound, camera & screen", ["Sound operator", "Camera operator", "Screen operator"]],
];

/** Coverage focused on the open planner (pastoral or choir & media). */
export function PlannerCoverage({ session }) {
  const { model } = usePlanner();
  const { tab } = model;
  if (!["pastoral", "choir"].includes(tab)) return <CoverageSummary session={session} />;
  if (session.cancelled) return null;
  const r = readiness(session);
  const heading = tab === "pastoral" ? "Pastoral coverage" : "Choir & media coverage";

  if (tab === "pastoral") {
    const reserves = pastorReserveIds(session, model.state.sessions);
    return (
      <section className="wp-coverage wp-planner-focus">
        <h4>{heading}</h4>
        <p className={!r.pastorId ? "wp-pastor-needed" : "vs-ok"}>
          <strong>Pastor:</strong> {r.pastorId ? model.name(r.pastorId) : "Not arranged — scheduler action needed"}
        </p>
        <p>
          <strong>Pastor reserve (optional):</strong> {reserves.map(model.name).join(", ") || "Arrange locally"}
        </p>
        <p>
          <strong>Standby prayer leader (optional):</strong> {r.emergencyMemberId ? model.name(r.emergencyMemberId) : "Arrange locally"}
        </p>
        <small>Arrange pastoral cover here. Choir and technical duties are managed in Choir &amp; Media.</small>
      </section>
    );
  }

  const shown = new Set(CHOIR_GROUPS.flatMap((group) => group[1]));
  const otherRoles = [
    ...new Set(session.slots.map((slot) => slot.role).filter((role) => !shown.has(role) && !NON_CHOIR_ROLES.includes(role))),
  ];
  const groups = otherRoles.length ? [...CHOIR_GROUPS, ["Other team duties", otherRoles]] : CHOIR_GROUPS;
  const teamBadge = choirTeamBadge(session, model.state.members);
  return (
    <section className="wp-coverage wp-planner-focus">
      <h4>{heading}</h4>
      <p>
        <Badge className={teamBadge.className}>{teamBadge.label}</Badge>
      </p>
      <p className="vs-help">
        {r.pastorId
          ? "Contact the pastor in charge above for service and choir coordination."
          : "Pastor assignment is critical. Contact the pastoral scheduler to arrange the lead."}
      </p>
      {groups.map(([title, roles]) => {
        const slots = session.slots.filter((slot) => roles.includes(slot.role));
        return (
          <div className="wp-team-group" key={title}>
            <h5>{title}</h5>
            {slots.length ? (
              slots.map((slot) => (
                <p key={slot.id}>
                  <strong>{roleLabel(slot.role)}:</strong> {slot.main ? model.name(slot.main) : "Arrange locally"}
                  {slot.backup && <small>Reserve: {model.name(slot.backup)}</small>}
                </p>
              ))
            ) : (
              <p className="vs-help">No places configured</p>
            )}
          </div>
        );
      })}
      <small>Unfilled choir and media roles can be arranged locally and recorded later.</small>
    </section>
  );
}

/** Everyone serving at the meeting, across both planners, and its schedulers. */
export function ServiceTeamSummary({ session }) {
  const { model } = usePlanner();
  const { rows, schedulers } = model.serviceTeam(session);
  return (
    <div className="wp-assigned">
      <strong>Serving with you</strong>
      {rows.length ? (
        rows.map((slot, index) => (
          <div key={`${slot.id || slot.role}-${index}`}>
            <strong>{roleLabel(slot.role)}</strong>
            <span>
              {slot.main ? model.name(slot.main) : "Not assigned"}
              {slot.backup ? ` · Reserve: ${model.name(slot.backup)}` : ""}
            </span>
          </div>
        ))
      ) : (
        <p>No team assignments yet.</p>
      )}
      {schedulers.length > 0 && (
        <div>
          <strong>Scheduler</strong>
          <span>{schedulers.map(model.name).join(" · ")}</span>
        </div>
      )}
    </div>
  );
}
