import { useEffect, useState } from "react";
import { usePlanner } from "../../../hooks/usePlanner.js";
import { WEEKDAYS, isUpcoming, longDate, roleLabel, timeValue } from "../../../lib/planner/format.js";
import { NON_CHOIR_ROLES, PASTOR_ROLE, eligibleLead } from "../../../lib/planner/rules.js";
import { Field, Options, TimeField } from "../controls.jsx";
import PlannerDialog from "./PlannerDialog.jsx";

function LeadSelect({ name, context, value, onChange, defaultValue }) {
  const { model } = usePlanner();
  const { stale, staleLabel, list } = model.leadChoices(context, value ?? defaultValue);
  const props = onChange ? { value, onChange: (event) => onChange(event.target.value) } : { defaultValue: defaultValue || "" };
  return (
    <select name={name} {...props}>
      {stale && (
        <option disabled value={value ?? defaultValue}>
          {staleLabel}
        </option>
      )}
      <Options empty="Choose scheduler" values={list.map((m) => [m.id, m.name])} />
    </select>
  );
}

const NEW_MEETING = { name: "", branch: "Main Church", team: "Malayalam", day: 0, time: "09:30", duration: 120 };

/** Adds a weekly church meeting, or edits a series (all upcoming dates). */
export function ChurchMeetingDialog({ meetingId }) {
  const { model, actions } = usePlanner();
  const meetings = model.state.meetings || [];
  const unavailable = !model.canMeetings() || (meetingId && !meetings.some((m) => m.id === meetingId && !m.archived));
  const m = meetings.find((x) => x.id === meetingId) || NEW_MEETING;
  const [place, setPlace] = useState({ branch: m.branch, team: m.team });
  const [leads, setLeads] = useState({ pastorLeadId: "", choirLeadId: "" });

  useEffect(() => {
    if (!unavailable) return;
    actions.closeDialog();
    if (model.canMeetings()) actions.showMessage("This meeting series is no longer available for editing.", true);
    // Checked once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A changed branch or team drops schedulers who are not part of it.
  const changePlace = (patch) => {
    const next = { ...place, ...patch };
    setPlace(next);
    setLeads((current) => ({
      pastorLeadId: eligibleLead(model.member(current.pastorLeadId), "ministry", next) ? current.pastorLeadId : "",
      choirLeadId: eligibleLead(model.member(current.choirLeadId), "service", next) ? current.choirLeadId : "",
    }));
  };

  if (unavailable) return null;
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.save({
          action: "meeting",
          meeting: {
            ...m,
            name: f.get("name"),
            branch: f.get("branch"),
            team: f.get("team"),
            day: Number(f.get("day")),
            time: timeValue(f),
            duration: Number(f.get("duration")),
            pastorLeadId: f.get("pastorLeadId"),
            choirLeadId: f.get("choirLeadId"),
          },
        })
      }
      submitLabel="Save meeting"
      title={meetingId ? "Edit meeting details" : "Add a church meeting"}
    >
      <Field label="Meeting name">
        <input defaultValue={m.name} name="name" placeholder="e.g. Sunday Malayalam Service" required type="text" />
      </Field>
      <Field label="Branch">
        <select name="branch" onChange={(event) => changePlace({ branch: event.target.value })} value={place.branch}>
          <Options values={model.branches} />
        </select>
      </Field>
      <Field label="Language / team">
        <input list="wp-teams" name="team" onChange={(event) => changePlace({ team: event.target.value })} required value={place.team} />
        <datalist id="wp-teams">
          {model.teams().map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </Field>
      <div className="vs-form-grid">
        <Field label="Day">
          <select defaultValue={String(m.day)} name="day">
            <Options values={WEEKDAYS.map((d, i) => [String(i), d])} />
          </select>
        </Field>
        <TimeField value={m.time} />
        <Field label="Duration · minutes">
          <input defaultValue={m.duration} max="720" min="15" name="duration" required type="number" />
        </Field>
      </div>
      {!meetingId && (
        <>
          <Field label="Pastoral scheduler">
            <LeadSelect
              context={{ ...place, kind: "ministry" }}
              name="pastorLeadId"
              onChange={(value) => setLeads({ ...leads, pastorLeadId: value })}
              value={leads.pastorLeadId}
            />
          </Field>
          <Field label="Choir & media lead">
            <LeadSelect
              context={{ ...place, kind: "service" }}
              name="choirLeadId"
              onChange={(value) => setLeads({ ...leads, choirLeadId: value })}
              value={leads.choirLeadId}
            />
          </Field>
        </>
      )}
      <p className="vs-callout">
        Enter the meeting once. It appears in both planners. Saving updates all upcoming dates in both planners, including already-created
        dates. Past records stay unchanged. Changed assignments return to draft for review; cancellations remain cancelled.
      </p>
    </PlannerDialog>
  );
}

/** Moves or cancels one date (or reinstates a cancelled one) in both planners. */
export function OccurrenceDialog({ sessionId }) {
  const { model, actions } = usePlanner();
  const s = model.state.sessions.find((x) => x.id === sessionId);
  if (!s) return null;
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.save({
          action: "meeting-occurrence",
          sessionId: s.id,
          date: f.get("date"),
          time: timeValue(f),
          cancelled: f.has("cancelled"),
          comment: f.get("comment"),
        })
      }
      submitLabel={s.cancelled ? "Reinstate meeting" : "Save meeting change"}
      title={s.cancelled ? "Reinstate this meeting" : "Change this church meeting"}
    >
      <Field label="Date">
        <input defaultValue={s.date} name="date" required type="date" />
      </Field>
      <TimeField value={s.time} />
      <label className="vs-chip">
        <input name="cancelled" type="checkbox" />
        Cancel this meeting
      </label>
      <Field label="Comment · tell both teams what changed">
        <textarea defaultValue={s.cancelled ? "Meeting reinstated for review." : ""} maxLength={1000} name="comment" required />
      </Field>
      <p className="vs-callout">
        {s.cancelled
          ? "This restores the meeting in both planners as a draft. You can then replace or clear old assignments before confirming."
          : "This updates both planners as a draft. Review the assignments afterwards, then confirm."}
      </p>
    </PlannerDialog>
  );
}

/** Ends a weekly series and removes its upcoming dates; past records stay. */
export function DeleteSeriesDialog({ meetingId }) {
  const { model, actions } = usePlanner();
  const meeting = model.state.meetings?.find((m) => m.id === meetingId);
  if (!meeting || !model.canMeetings()) return null;
  const sessions = model.state.sessions.filter((s) => s.meetingId === meetingId && isUpcoming(s));
  const dates = [...new Set(sessions.map((s) => s.date))].sort();
  const assigned = sessions.reduce((count, s) => count + s.slots.reduce((n, slot) => n + !!slot.main + !!slot.backup, 0), 0);
  return (
    <PlannerDialog
      onSubmit={() => actions.save({ action: "delete-meeting-series", meetingId, confirm: true })}
      submitLabel="Delete upcoming dates"
      title="Delete upcoming meeting series?"
    >
      <p>
        <strong>{meeting.name}</strong>
        <br />
        {meeting.branch} · {meeting.team}
      </p>
      <p>
        This ends the weekly pattern and removes <strong>{dates.length} upcoming dates</strong> from both planners. Past meetings and
        assignments are preserved.
      </p>
      {dates.length > 0 && (
        <p>
          {longDate(dates[0])} to {longDate(dates.at(-1))} · {assigned} upcoming assignments
        </p>
      )}
      <p>Related future cover requests and availability will be removed. Affected volunteers will receive an update.</p>
      <label>
        <input required type="checkbox" /> End this series and remove its upcoming meetings.
      </label>
    </PlannerDialog>
  );
}

/** Website admin only: permanently removes an ended test series' past dates. */
export function CleanseSeriesDialog({ meetingId }) {
  const { model, actions } = usePlanner();
  const meeting = model.state.archivedSeries?.find((m) => m.id === meetingId);
  if (!model.actor.admin || !meeting) return null;
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.save({
          action: "cleanse-meeting-series",
          meetingId,
          confirm: true,
          confirmTestData: f.get("confirmation") === "DELETE",
          reason: f.get("reason"),
        })
      }
      submitLabel="Permanently remove test data"
      title="Permanently remove past test data?"
    >
      <p>
        <strong>{meeting.name}</strong> · {meeting.branch} · {meeting.team}
      </p>
      <p>
        This permanently removes all {meeting.pastDates} past dates and their assignments, availability, related cover requests and audit
        details. Other series and volunteer accounts are kept.
      </p>
      <Field label="Reason for test-data cleansing">
        <textarea maxLength={1000} name="reason" required />
      </Field>
      <Field label="Type DELETE to confirm">
        <input autoComplete="off" name="confirmation" pattern="DELETE" required />
      </Field>
    </PlannerDialog>
  );
}

/** Choir & media team setup: lead and the number of places per role. */
export function TeamSetupDialog({ serviceId }) {
  const { model, actions } = usePlanner();
  const service = model.state.services.find((s) => s.id === serviceId);
  if (!service) return null;
  const ministry = service.kind === "ministry";
  const roles = model.state.roles.filter((role) => (ministry ? role === PASTOR_ROLE : !NON_CHOIR_ROLES.includes(role)));
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.save({
          action: "team-settings",
          serviceId,
          leadId: f.get("leadId"),
          applyDrafts: f.has("applyDrafts"),
          roles: model.state.roles.map((role) => ({ role, count: Number(f.get("role:" + role) || 0) })).filter((r) => r.count),
        })
      }
      submitLabel="Save setup"
      title={ministry ? "Pastoral team setup" : "Choir & media setup"}
    >
      <Field label={ministry ? "Scheduler" : "Team lead"}>
        <LeadSelect context={service} defaultValue={service.leadId || ""} name="leadId" />
      </Field>
      <fieldset>
        <legend>Required places · use 0 to omit a role</legend>
        {roles.map((role) => (
          <Field key={role} label={roleLabel(role)}>
            <input
              defaultValue={service.roles.find((r) => r.role === role)?.count || 0}
              max="20"
              min="0"
              name={"role:" + role}
              type="number"
            />
          </Field>
        ))}
      </fieldset>
      <label className="vs-chip">
        <input defaultChecked name="applyDrafts" type="checkbox" />
        Also update upcoming draft meetings
      </label>
      <p className="vs-help">Confirmed meetings stay unchanged. Existing people and backup assignments are preserved.</p>
    </PlannerDialog>
  );
}
