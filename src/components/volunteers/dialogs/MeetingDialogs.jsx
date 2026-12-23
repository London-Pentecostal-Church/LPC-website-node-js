import { Fragment, useEffect, useState } from "react";
import { usePlanner } from "../../../hooks/usePlanner.js";
import { WEEKDAYS, addDays, isIsoDate, isUpcoming, longDate, roleLabel, timeValue, today } from "../../../lib/planner/format.js";
import { NON_CHOIR_ROLES, PASTOR_ROLE, eligibleLead } from "../../../lib/planner/rules.js";
import { Field, Options, TimeField } from "../controls.jsx";
import PlannerDialog, { EditorSections } from "./PlannerDialog.jsx";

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

/** The weekday, or the dates a one-off or daily series will create. */
export function MeetingDatePreview({ pattern, start, days, day }) {
  if (pattern === "weekly")
    return (
      <div className="wp-date-week">
        {WEEKDAYS.map((label, index) => (
          <span className={index === Number(day) ? "is-selected" : ""} key={label}>
            {label.slice(0, 3)}
          </span>
        ))}
      </div>
    );
  if (!isIsoDate(start) || !Number.isInteger(days) || days < 1 || days > 90) return null;
  // Long series show the first and last seven days.
  const indexes = Array.from({ length: days }, (_, i) => i).filter((i) => days <= 14 || i < 7 || i >= days - 7);
  return (
    <div className="wp-date-chips">
      {indexes.map((index, i) => (
        <Fragment key={index}>
          {i === 7 && days > 14 && <span className="wp-date-gap">+{days - 14} days</span>}
          <span>
            <small>Day {index + 1}</small>
            {longDate(addDays(start, index))}
          </span>
        </Fragment>
      ))}
    </div>
  );
}

function datesNote(pattern, start, days) {
  if (pattern === "weekly") return "Repeats every week on the selected day.";
  if (!isIsoDate(start) || !Number.isInteger(days) || days < 1 || days > 90)
    return "Choose a date and a series length from 1 to 90 days.";
  if (pattern === "once") return `One meeting on ${longDate(start)}.`;
  return `${days} daily meetings: ${longDate(start)} to ${longDate(addDays(start, days - 1))}, inclusive. Ends automatically.`;
}

/** When a meeting happens. The pattern and its dates are fixed after creation. */
function MeetingPatternFields({ meeting: m, fixed, dates, setDates }) {
  const { pattern, day, start, length, custom } = dates;
  const days = seriesDays(dates);
  const change = (key) => (event) => setDates({ ...dates, [key]: event.target.value });
  return (
    <>
      <Field label="Meeting pattern">
        <select data-meeting-recurrence disabled={fixed} name="recurrence" onChange={change("pattern")} value={pattern}>
          <Options
            values={[
              ["weekly", "Weekly meeting"],
              ["once", "One-off meeting"],
              ["daily", "Daily series · fasting prayer"],
            ]}
          />
        </select>
      </Field>
      <div className="vs-form-grid">
        <div hidden={pattern !== "weekly"}>
          <Field label="Day">
            <select name="day" onChange={change("day")} value={day}>
              <Options values={WEEKDAYS.map((d, i) => [String(i), d])} />
            </select>
          </Field>
        </div>
        <div hidden={pattern === "weekly"}>
          <Field label="Meeting date / start date">
            <input disabled={fixed || pattern === "weekly"} name="startDate" onChange={change("start")} required type="date" value={start} />
          </Field>
        </div>
        <div hidden={pattern !== "daily"}>
          <Field label="Number of consecutive days">
            <select disabled={fixed || pattern !== "daily"} name="seriesLength" onChange={change("length")} value={length}>
              <Options
                values={[
                  ["3", "3 days"],
                  ["7", "7 days"],
                  ["21", "21 days"],
                  ["custom", "Custom length"],
                ]}
              />
            </select>
          </Field>
          <div hidden={length !== "custom"}>
            <Field label="Custom number of days">
              <input
                disabled={fixed || pattern !== "daily" || length !== "custom"}
                max="90"
                min="1"
                name="dayCount"
                onChange={change("custom")}
                required
                type="number"
                value={custom}
              />
            </Field>
          </div>
        </div>
        <TimeField value={m.time} />
        <Field label="Duration · minutes">
          <input defaultValue={m.duration} max="720" min="15" name="duration" required type="number" />
        </Field>
      </div>
      <p className="vs-help" data-meeting-dates role="status">
        {datesNote(pattern, start, days)}
      </p>
      <div aria-label="Meeting date preview" data-meeting-date-preview>
        <MeetingDatePreview day={day} days={days} pattern={pattern} start={start} />
      </div>
    </>
  );
}

const seriesDays = ({ pattern, length, custom }) => (pattern === "once" ? 1 : Number(length === "custom" ? custom : length));

function initialDates(m) {
  const days = m.startDate && m.endDate ? Math.round((Date.parse(m.endDate) - Date.parse(m.startDate)) / 86400000) + 1 : 7;
  return {
    pattern: m.recurrence || "weekly",
    day: String(m.day),
    start: m.startDate || today(),
    length: [3, 7, 21].includes(days) ? String(days) : "custom",
    custom: String(days),
  };
}

/** Adds a weekly, one-off or daily church meeting, or edits a series (all upcoming dates). */
export function ChurchMeetingDialog({ meetingId }) {
  const { model, actions } = usePlanner();
  const meetings = model.state.meetings || [];
  const unavailable = !model.canMeetings() || (meetingId && !meetings.some((m) => m.id === meetingId && !m.archived));
  const m = meetings.find((x) => x.id === meetingId) || NEW_MEETING;
  const [place, setPlace] = useState({ branch: m.branch, team: m.team });
  const [leads, setLeads] = useState({ pastorLeadId: "", choirLeadId: "" });
  const [dates, setDates] = useState(() => initialDates(m));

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
            day: Number(dates.day),
            recurrence: dates.pattern,
            ...(dates.pattern !== "weekly" ? { startDate: dates.start, endDate: addDays(dates.start, seriesDays(dates) - 1) } : {}),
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
      <EditorSections
        label="Meeting editor sections"
        sections={[
          ["details", "Meeting details", <Fragment key="details">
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
          </Fragment>],
          ["when", "Dates & time", <MeetingPatternFields dates={dates} fixed={!!meetingId} key="when" meeting={m} setDates={setDates} />],
          ["responsibility", "Responsibility", <Fragment key="responsibility">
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
        {meetingId
          ? "Saving updates upcoming details in both planners. Past records stay unchanged; changed assignments return to draft and cancellations remain cancelled. Meeting type and one-off/daily date ranges are fixed after creation. Move or cancel an individual date from its card."
          : "Enter the meeting once. It appears in both planners. One-off and daily meetings are created immediately for the selected dates; daily series end automatically."}
      </p>
          </Fragment>],
        ]}
      />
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
        This ends the meeting pattern and removes <strong>{dates.length} upcoming dates</strong> from both planners. Past meetings and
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
