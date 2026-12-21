import { usePlanner } from "../../hooks/usePlanner.js";
import { meetingTitle, roleLabel, shortDate } from "../../lib/planner/format.js";
import { choirTeamBadge, needsReview, readiness } from "../../lib/planner/rules.js";
import { Badge, Btn } from "./controls.jsx";
import {
  AvailabilityButton,
  AvailabilityLabel,
  CoverageSummary,
  DutyCallout,
  PlannerCoverage,
  ServiceTeamSummary,
} from "./Coverage.jsx";

/** Opens the series editor when the meeting's weekly series can be edited. */
export function EditMeetingButton({ session }) {
  const { model, actions } = usePlanner();
  if (!model.editableMeeting(session)) return null;
  return (
    <Btn onClick={() => actions.openDialog("church-meeting", { meetingId: session.meetingId })} secondary>
      Edit meeting details
    </Btn>
  );
}

/**
 * A collapsed meeting tile in its branch colour. The summary keeps the time,
 * readiness and the viewer's duty visible; details open on demand.
 */
export function MeetingTile({ session, duty = "", personal = false, children }) {
  const { model } = usePlanner();
  const { tab } = model;
  const badge = model.plannerBadge(session);
  const r = readiness(session);
  const choirBadge = choirTeamBadge(session, model.state.members);
  const showPastor = !session.cancelled && !personal && r.pastorId && tab !== "choir";
  return (
    <details
      className={`wp-meeting wp-collapsible ${session.kind === "ministry" ? "wp-pastoral" : ""} ${session.cancelled ? "wp-cancelled" : ""}`}
      style={model.branchStyle(session.branch)}
    >
      <summary>
        <div className="wp-meeting-top">
          <div className="wp-tile-when">
            <time>{session.time}</time>
            {personal && <span className="wp-tile-date">{shortDate(session.date)}</span>}
          </div>
          <Badge className={badge.className}>{badge.label}</Badge>
        </div>
        <h3>{meetingTitle(session.name)}</h3>
        <p className="wp-branch">
          {session.branch} · {session.team}
        </p>
        {duty && (
          <p className="wp-tile-duty">
            <strong>My duty:</strong> {duty}
          </p>
        )}
        {showPastor && (
          <p className="wp-tile-key vs-ok">
            <strong>Pastor:</strong> {model.name(r.pastorId)}
          </p>
        )}
        {tab === "choir" && !session.cancelled && (
          <>
            <p className="wp-tile-key">
              <strong>Worship lead:</strong> {r.choirLeadId ? model.name(r.choirLeadId) : "Arrange locally"}
            </p>
            <Badge className={choirBadge.className}>{choirBadge.label}</Badge>
          </>
        )}
        {needsReview(session, model.state.members) && <p className="vs-warning">Assignment needs review</p>}
        <span className="wp-expand-label">
          <span className="wp-show-details">View details</span>
          <span className="wp-hide-details">Hide details</span>
          <span aria-hidden="true" className="wp-expand-icon">
            ⌄
          </span>
        </span>
      </summary>
      <div className="wp-card-body">{children}</div>
    </details>
  );
}

/** A meeting in the Pastoral, Choir & Media or Church Meetings agenda. */
export function MeetingCard({ session }) {
  const { model, actions } = usePlanner();
  const { tab } = model;
  const pastoral = session.kind === "ministry";
  const editable = model.canEdit(session);
  const remaining = ["pastoral", "choir"].includes(tab) || pastoral ? [] : session.slots.filter((slot) => slot.role !== "Lead singer");
  const shown = remaining.slice(0, 3);
  const label =
    tab === "meetings"
      ? "View meeting"
      : editable
        ? tab === "pastoral"
          ? "Arrange pastoral cover"
          : tab === "choir"
            ? "Arrange choir & media"
            : "Arrange team"
        : "View team";
  return (
    <MeetingTile session={session}>
      <PlannerCoverage session={session} />
      {tab !== "meetings" && shown.length > 0 && (
        <div className="wp-assigned">
          {shown.map((slot) => (
            <div key={slot.id}>
              <strong>{roleLabel(slot.role)}</strong>
              <span>{slot.main ? model.name(slot.main) : "Needs a volunteer"}</span>
              {slot.backup && <small>Backup: {model.name(slot.backup)}</small>}
            </div>
          ))}
          {remaining.length > shown.length && <small>+ {remaining.length - shown.length} more roles</small>}
        </div>
      )}
      {tab === "meetings" && <p className="wp-area">Shared by both planners</p>}
      {needsReview(session, model.state.members) && (
        <p className="vs-warning">An assignment needs review. Check eligibility and availability in this team.</p>
      )}
      <Btn
        onClick={() => (tab === "meetings" ? actions.openDialog("overview", { sessionId: session.id }) : actions.openDetail(session.id))}
        secondary={!editable || tab === "meetings"}
      >
        {label}
      </Btn>
      <EditMeetingButton session={session} />
    </MeetingTile>
  );
}

/**
 * One My Week card per meeting: every duty the shown person holds across the
 * pastoral and choir lanes, the whole team, and their own actions.
 */
export function PersonalMeetingCard({ session }) {
  const { model, actions } = usePlanner();
  const id = model.personalId();
  const related = model.related(session);
  const duties = related.flatMap((other) => model.ownDuties(other));
  const unique = duties.filter(
    (duty, index) => !duties.slice(0, index).some((other) => other.role === duty.role && (other.main === id) === (duty.main === id)),
  );
  const editing = related.some((other) => model.canEdit(other));
  const lead = related.some((other) => other.leadId === id);
  const summary = unique.map((duty) => roleLabel(duty.role) + (duty.main === id ? "" : " (reserve)")).join(" · ");
  return (
    <MeetingTile duty={summary || (lead ? "You coordinate this service" : "")} personal session={session}>
      {unique.length > 0 && <DutyCallout duties={unique} />}
      {lead && <p className="wp-area">You coordinate this service</p>}
      <CoverageSummary session={session} />
      <ServiceTeamSummary session={session} />
      {related
        .filter((other) => model.ownDuty(other))
        .map((other) => (
          <div key={other.id}>
            <small>{other.kind === "ministry" ? "Pastoral duty" : "Choir & media"}</small>
            <AvailabilityLabel memberId={id} session={other} />
            {!other.cancelled && !model.actor.admin && (
              <div className="wp-my-actions">
                <AvailabilityButton session={other} />
                {model.ownDuty(other).emergency ? (
                  <Btn onClick={() => actions.save({ action: "availability", sessionId: other.id, value: "unavailable" })} secondary>
                    I cannot attend
                  </Btn>
                ) : (
                  <Btn onClick={() => actions.openDialog("choose-cover", { sessionId: other.id })} secondary>
                    I need cover
                  </Btn>
                )}
              </div>
            )}
          </div>
        ))}
      {related.some((other) => needsReview(other, model.state.members)) && <p className="vs-warning">An assignment needs review.</p>}
      <Btn data-action="open-personal-team" onClick={() => actions.openDialog("overview", { sessionId: session.id })} secondary={!editing}>
        {editing ? "Arrange team" : "View team"}
      </Btn>
    </MeetingTile>
  );
}
