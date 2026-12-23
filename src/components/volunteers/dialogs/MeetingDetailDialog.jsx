import { useEffect, useRef, useState } from "react";
import { usePlanner } from "../../../hooks/usePlanner.js";
import { longDate, meetingTitle, roleLabel, stamp } from "../../../lib/planner/format.js";
import { ADD_VOLUNTEER, ENABLE_ROLE } from "../../../lib/planner/model.js";
import {
  PRAYER_LEADER_ROLE,
  blockedChoice,
  canServe,
  needsReview,
  bookingClashes,
  readiness,
  readinessClass,
} from "../../../lib/planner/rules.js";
import { Badge, Btn, Field, Options } from "../controls.jsx";
import { AvailabilityButton, AvailabilityLabel } from "../Coverage.jsx";
import { EditMeetingButton } from "../MeetingTile.jsx";
import PlannerDialog from "./PlannerDialog.jsx";

/** Restores unsaved choices kept while a clash or a new volunteer was handled. */
function initialForm(session, actor, drafts) {
  if (drafts.clash && drafts.clash.actorId !== actor.id) drafts.clash = null;
  if (drafts.quickAdd && drafts.quickAdd.actorId !== actor.id) drafts.quickAdd = null;
  let draft = drafts.quickAdd?.id === session.id ? drafts.quickAdd : drafts.clash?.id === session.id ? drafts.clash : null;
  let stale = false;
  if (draft && draft.baseline !== JSON.stringify(session)) {
    drafts.clash = null;
    drafts.quickAdd = null;
    draft = null;
    stale = true;
  }
  const s = draft
    ? { ...session, slots: draft.slots, ...(draft.leadId !== undefined ? { leadId: draft.leadId } : {}), emergencyCover: draft.emergencyCover }
    : session;
  return {
    stale,
    notice: draft?.notice || "",
    view: s,
    rows: s.slots.map((slot) => ({ id: slot.id, main: slot.main || "", backup: slot.backup || "" })),
    leadId: s.leadId || "",
    comment: draft?.comment || "",
    emergency: {
      mode: !!s.emergencyCover?.memberId,
      memberId: s.emergencyCover?.memberId || "",
      reason: s.emergencyCover?.reason || "",
    },
  };
}

function BookingWarning({ session, memberId, position }) {
  const { model, actions } = usePlanner();
  const clashes = bookingClashes(session, memberId, position, model.state.sessions);
  if (!clashes.length) return null;
  return (
    <small className="vs-warning" data-overlap-warning="" role="status">
      Booking restriction:{" "}
      {clashes.map(({ session: other, rule }, index) => (
        <span key={other.id}>
          {index > 0 && "; "}
          <a
            href="#/volunteers"
            onClick={(event) => {
              event.preventDefault();
              actions.openClash(other.id);
            }}
          >
            {other.branch} · {other.name} · {other.date} {other.time} ({other.duration} min)
          </a>
          {rule.type === "travel"
            ? ` — only ${rule.gapMinutes} min between events; ${rule.requiredMinutes} min travel time is required between branches.`
            : " — event times overlap."}
        </span>
      ))}
      {" Choose another person or change the event time. Reserve overlaps are allowed only at the same premises/branch."}
    </small>
  );
}

function EmergencyFields({ session, view, edit, emergency, setEmergency, assigned, onAddVolunteer }) {
  const { model } = usePlanner();
  const cover = view.emergencyCover;
  if (!edit)
    return cover?.memberId ? (
      <div className="vs-callout">
        <strong>Standby prayer leader: {model.name(cover.memberId)}</strong>
        <p>{cover.reason}</p>
      </div>
    ) : null;
  const candidates = model.state.members.filter(
    (m) => canServe(m, session, PRAYER_LEADER_ROLE) && m.availability?.[session.id] !== "unavailable",
  );
  const invalid = emergency.memberId && !candidates.some((m) => m.id === emergency.memberId);
  return (
    <details className="wp-emergency" open={!!cover?.memberId || undefined}>
      <summary>Record standby prayer leader (optional)</summary>
      <p>
        Arrange locally without blocking the meeting. The pastoral scheduler can record the name here later. For emergency pastor cover,
        record the reason below.
      </p>
      <label className="vs-chip">
        <input
          checked={emergency.mode}
          name="emergency-mode"
          onChange={(event) => setEmergency({ ...emergency, mode: event.target.checked })}
          type="checkbox"
        />
        Record a standby prayer leader
      </label>
      <div data-emergency-fields hidden={!emergency.mode}>
        <Field label="Branch prayer leader">
          <select
            name="emergency-member"
            onChange={(event) =>
              event.target.value === ADD_VOLUNTEER ? onAddVolunteer() : setEmergency({ ...emergency, memberId: event.target.value })
            }
            value={emergency.memberId}
          >
            {invalid && (
              <option disabled value={emergency.memberId}>
                {model.name(emergency.memberId)} · No longer eligible — replace
              </option>
            )}
            <option value="">Choose emergency cover</option>
            {candidates.map((m) => (
              <option disabled={m.id !== emergency.memberId && assigned.has(m.id)} key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
            <option value={ADD_VOLUNTEER}>+ Add volunteer…</option>
          </select>
          {emergency.mode && <BookingWarning memberId={emergency.memberId} position="main" session={session} />}
        </Field>
        <Field label="Notes (optional)">
          <textarea
            maxLength={1000}
            name="emergency-reason"
            onChange={(event) => setEmergency({ ...emergency, reason: event.target.value })}
            value={emergency.reason}
          />
        </Field>
        <p className="vs-help">Only volunteers with the Branch prayer leader role and matching branch/service team can be selected.</p>
      </div>
    </details>
  );
}

/**
 * One meeting lane (pastoral or choir & media): assign main and reserve
 * people, the scheduler and standby cover, then save as draft or confirm.
 */
export default function MeetingDetailDialog({ sessionId }) {
  const { model, actions } = usePlanner();
  const { actor } = model;
  const drafts = actions.drafts.current;
  const session = model.state.sessions.find((s) => s.id === sessionId);
  const [form, setForm] = useState(() => (session ? initialForm(session, actor, drafts) : null));
  const formRef = useRef(form);
  formRef.current = form;

  useEffect(() => {
    if (form?.stale) actions.showMessage("The original meeting changed. Review the latest assignments before editing.", true);
    // Shown once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const edit = !!session && !!form && model.canEdit(form.view) && !form.view.cancelled;

  // Lets the controller keep these choices while another meeting is opened.
  useEffect(() => {
    if (!session) return undefined;
    const capture = () => {
      const current = formRef.current;
      if (!edit || !current) return null;
      return {
        id: session.id,
        actorId: actor.id,
        baseline: JSON.stringify(session),
        slots: session.slots.map((slot) => {
          const row = current.rows.find((r) => r.id === slot.id);
          return { ...slot, main: current.emergency.mode ? "" : row.main, backup: row.backup };
        }),
        comment: current.comment,
        leadId: edit && (actor.admin || actor.manage?.includes(session.kind)) ? current.leadId : undefined,
        emergencyCover: current.emergency.mode ? { memberId: current.emergency.memberId, reason: current.emergency.reason } : null,
      };
    };
    actions.captureRef.current = capture;
    return () => {
      if (actions.captureRef.current === capture) actions.captureRef.current = null;
    };
  }, [actions.captureRef, actor, edit, session]);

  if (!session || !form) return null;

  const s = form.view;
  const pastoral = s.kind === "ministry";
  const singlePastor = pastoral && s.slots.length === 1;
  const schedulerField = edit && (actor.admin || actor.manage?.includes(s.kind));
  const mine = model.ownDuty(s);
  const r = readiness(s);
  const emergencyId = form.emergency.mode ? form.emergency.memberId : "";
  const assigned = new Set([...form.rows.flatMap((row) => [form.emergency.mode ? "" : row.main, row.backup]), emergencyId].filter(Boolean));
  const clash = drafts.clash;

  const setRow = (slotId, position, value) =>
    setForm((current) => ({ ...current, rows: current.rows.map((row) => (row.id === slotId ? { ...row, [position]: value } : row)) }));
  const setEmergency = (emergency) =>
    setForm((current) => ({
      ...current,
      emergency,
      // Recording standby cover clears and locks the main pastor choices.
      rows: emergency.mode && !current.emergency.mode ? current.rows.map((row) => ({ ...row, main: "" })) : current.rows,
    }));
  const addVolunteer = (role, slotId, position, memberId = "") => {
    drafts.quickAdd = { ...actions.captureRef.current() };
    actions.openDialog("quick-volunteer", { sessionId: session.id, role, slotId, position, existingMemberId: memberId });
  };
  const choose = (slot, position, value) => {
    if (value === ADD_VOLUNTEER) return addVolunteer(slot.role, slot.id, position);
    if (value.startsWith(ENABLE_ROLE)) return addVolunteer(slot.role, slot.id, position, value.slice(ENABLE_ROLE.length));
    setRow(slot.id, position, value);
  };
  const saveAllocation = (status) =>
    actions.save({
      action: "allocation",
      sessionId: session.id,
      slots: form.rows.map((row) => ({ id: row.id, main: form.emergency.mode ? "" : row.main, backup: row.backup })),
      status,
      ...(pastoral ? { emergencyCover: form.emergency.mode ? { memberId: form.emergency.memberId, reason: form.emergency.reason } : null } : {}),
      comment: form.comment,
      ...(schedulerField ? { leadId: form.leadId } : {}),
    });

  const positionLabel = (position) =>
    position === "main" ? (pastoral ? "Pastor" : "Main volunteer") : pastoral ? "Reserve (optional)" : "Backup (optional)";
  const lead = schedulerField ? model.leadChoices(s, s.leadId) : null;

  return (
    <PlannerDialog
      footer={(cancel) => (
        <>
          {clash && clash.id !== s.id && (
            <Btn onClick={() => actions.openDetail(clash.id)} secondary>
              Back to original meeting
            </Btn>
          )}
          <Btn onClick={cancel} secondary>
            Done
          </Btn>
        </>
      )}
      title={meetingTitle(s.name)}
    >
      <p className="wp-detail-meta">
        <strong>{s.branch}</strong> · {s.team}
        <br />
        {longDate(s.date)} · {s.time} (London time)
      </p>
      <p>
        {pastoral ? "Pastoral scheduler" : "Choir & media scheduler"}: <strong>{s.leadId ? model.name(s.leadId) : "Not set"}</strong>
      </p>
      <Badge className={readinessClass(s)}>{r.label}</Badge>
      {!pastoral && (
        <p className={r.pastorId ? "vs-ok" : "wp-pastor-needed"}>
          <strong>Pastor in charge:</strong> {r.pastorId ? model.name(r.pastorId) : "Not assigned — contact the pastoral scheduler"}
        </p>
      )}
      <p className="vs-help">
        {pastoral ? "Pastoral" : "Choir & media"} plan: {s.status === "confirmed" ? "Confirmed" : "Draft"}. Choir and media vacancies do not
        prevent the meeting from going ahead.
      </p>
      {form.notice && (
        <p className="vs-callout" role="status">
          {form.notice}
        </p>
      )}
      {needsReview(s, model.state.members) && (
        <p className="vs-callout">
          An assigned volunteer no longer meets the active, role, service team or branch requirements. Replace or clear the marked assignment
          before saving.
        </p>
      )}
      {!pastoral && (
        <p className="vs-help">
          One volunteer may cover several roles here if they have the skills. Main and reserve for the same role must be different people.
        </p>
      )}
      {edit && (
        <p className="vs-help">
          Different branches need 1 hour between events, measured from finish to next start. Main duties cannot overlap. Overlapping reserve
          cover is allowed only at the same premises/branch.
        </p>
      )}
      <div className="vs-table-wrap">
        <table className="wp-detail-table">
          <thead>
            <tr>
              {!singlePastor && <th>{pastoral ? "Duty" : "Role"}</th>}
              <th>{pastoral ? "Pastor" : "Main volunteer"}</th>
              <th>{pastoral ? "Reserve (optional)" : "Backup"}</th>
            </tr>
          </thead>
          <tbody>
            {s.slots.map((slot) => {
              const row = form.rows.find((x) => x.id === slot.id);
              return (
                <tr data-slot={slot.id} key={slot.id}>
                  {!singlePastor && <th>{roleLabel(slot.role)}</th>}
                  {["main", "backup"].map((position) => {
                    const value = position === "main" && form.emergency.mode && pastoral ? "" : row[position];
                    return (
                      <td data-label={positionLabel(position)} key={position}>
                        {edit ? (
                          <>
                            <select
                              aria-label={`${roleLabel(slot.role)} ${position}`}
                              data-position={position}
                              disabled={position === "main" && pastoral && form.emergency.mode}
                              onChange={(event) => choose(slot, position, event.target.value)}
                              value={value}
                            >
                              {model.memberOptions(session, slot, slot[position]).map((option) => {
                                const taken = blockedChoice(form.rows, slot.id, position, option.memberId || option.value, emergencyId);
                                return (
                                  <option
                                    disabled={taken || option.ineligible}
                                    hidden={taken}
                                    key={option.value || "empty"}
                                    value={option.value}
                                  >
                                    {option.label}
                                  </option>
                                );
                              })}
                            </select>
                            <BookingWarning memberId={value} position={position} session={session} />
                          </>
                        ) : (
                          <strong>{value ? model.name(value) : "Not assigned"}</strong>
                        )}
                        {value && <AvailabilityLabel memberId={value} session={s} />}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {schedulerField && (
        <Field label={pastoral ? "Pastoral scheduler" : "Choir & media scheduler"}>
          <select name="allocation-lead" onChange={(event) => setForm({ ...form, leadId: event.target.value })} value={form.leadId}>
            {lead.stale && (
              <option disabled value={s.leadId}>
                {lead.staleLabel}
              </option>
            )}
            <Options empty="Choose scheduler" values={lead.list.map((m) => [m.id, m.name])} />
          </select>
        </Field>
      )}
      {pastoral && (
        <EmergencyFields
          assigned={assigned}
          edit={edit}
          emergency={form.emergency}
          onAddVolunteer={() => addVolunteer(PRAYER_LEADER_ROLE, null, "emergency")}
          session={session}
          setEmergency={setEmergency}
          view={s}
        />
      )}
      {edit && (
        <Field label="Comment (optional)">
          <input
            maxLength={1000}
            name="allocation-comment"
            onChange={(event) => setForm({ ...form, comment: event.target.value })}
            placeholder="Explain an agreed change"
            type="text"
            value={form.comment}
          />
        </Field>
      )}
      {!actor.admin && !s.cancelled && (
        <div className="wp-my-actions">
          <AvailabilityButton session={s} />
          <Btn onClick={() => actions.save({ action: "availability", sessionId: s.id, value: "unavailable" })} secondary>
            I cannot attend
          </Btn>
          {mine && !mine.emergency && (
            <Btn onClick={() => actions.openDialog("choose-cover", { sessionId: s.id })} secondary>
              I need cover
            </Btn>
          )}
        </div>
      )}
      {s.updatedAt && (
        <p className="vs-help">
          Last updated by {s.updatedBy} · {stamp(s.updatedAt)}
        </p>
      )}
      <EditMeetingButton session={s} />
      {model.canMeetings() && (
        <Btn onClick={() => actions.openDialog("occurrence", { sessionId: s.id })} secondary>
          {s.cancelled ? "Reinstate meeting" : "Change meeting date / cancel"}
        </Btn>
      )}
      {edit && (
        <div className="wp-detail-save">
          <Btn onClick={() => saveAllocation("draft")} secondary>
            Save draft
          </Btn>
          <Btn onClick={() => saveAllocation("confirmed")}>Confirm</Btn>
        </div>
      )}
    </PlannerDialog>
  );
}
