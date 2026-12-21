import { useState } from "react";
import { usePlanner } from "../../../hooks/usePlanner.js";
import { roleLabel } from "../../../lib/planner/format.js";
import { canServe, participates } from "../../../lib/planner/rules.js";
import { plannerApi } from "../../../services/plannerApi.js";
import { Checks, Field, Options } from "../controls.jsx";
import PlannerDialog from "./PlannerDialog.jsx";

/**
 * Adds a person (or enables a role for an existing one) without leaving the
 * meeting: the team's unsaved choices are kept, and the new person is
 * selected when the meeting reopens.
 */
export default function QuickVolunteerDialog({ sessionId, role, slotId, position, existingMemberId = "" }) {
  const { model, actions } = usePlanner();
  const { actor, state } = model;
  const original = state.sessions.find((s) => s.id === sessionId);
  const draft = actions.drafts.current.quickAdd;
  const [memberId, setMemberId] = useState(existingMemberId);
  const [skills, setSkills] = useState(() => model.member(existingMemberId)?.skills || []);
  if (!original) return null;

  const oppositeId = slotId ? draft?.slots.find((slot) => slot.id === slotId)?.[position === "main" ? "backup" : "main"] : "";
  const existing = state.members.filter(
    (m) =>
      m.active &&
      m.id !== oppositeId &&
      (actor.admin || canServe(m, original, role) || (original.kind === "service" && participates(m, original))),
  );
  const extraRoles = [...new Set(original.slots.map((slot) => slot.role))].filter((value) => value !== role);
  const resume = () => actions.openDetail(original.id);

  const submit = (f) =>
    actions.request(async () => {
      const result = await plannerApi("/action", {
        action: "quick-volunteer",
        revision: state.revision,
        sessionId: original.id,
        role,
        roles: [role, ...f.getAll("quick-skills")],
        memberId: f.get("quick-existing"),
        name: f.get("quick-name"),
        qualified: f.has("quick-qualified"),
      });
      actions.setData(result);
      const quickAdd = actions.drafts.current.quickAdd;
      if (quickAdd) {
        quickAdd.baseline = JSON.stringify(result.sessions.find((s) => s.id === original.id));
        if (position === "emergency") quickAdd.emergencyCover = { ...quickAdd.emergencyCover, memberId: result.quickVolunteerId };
        else quickAdd.slots.find((slot) => slot.id === slotId)[position] = result.quickVolunteerId;
        quickAdd.notice = "Volunteer ready and selected. Your earlier choices are kept. Save draft or Confirm to save these assignments.";
      }
      resume();
    });

  return (
    <PlannerDialog
      onCancel={resume}
      onSubmit={submit}
      submitLabel="Save person & continue"
      title={existingMemberId ? `Enable ${roleLabel(role)}` : "Add volunteer & continue"}
    >
      <p>
        <strong>{roleLabel(role)}</strong>
        <br />
        {original.branch} · {original.team}
      </p>
      <p>Your team choices and comment are kept while you add this person.</p>
      <Field label="Existing volunteer (optional)">
        <select
          name="quick-existing"
          onChange={(event) => {
            setMemberId(event.target.value);
            setSkills(model.member(event.target.value)?.skills || []);
          }}
          value={memberId}
        >
          <Options empty="Add a new person" values={existing.map((m) => [m.id, m.name])} />
        </select>
      </Field>
      <Field label="Full name">
        <input autoComplete="off" disabled={!!memberId} maxLength={100} name="quick-name" required={!memberId} type="text" />
      </Field>
      {extraRoles.length > 0 && (
        <fieldset>
          <legend>Other roles they can do (optional)</legend>
          <Checks
            checked={skills}
            name="quick-skills"
            onToggle={(value) => setSkills((current) => (current.includes(value) ? current.filter((x) => x !== value) : [...current, value]))}
            values={extraRoles}
          />
        </fieldset>
      )}
      <label className="vs-chip">
        <input name="quick-qualified" required type="checkbox" />I confirm this person can serve as {roleLabel(role)} and any other roles
        ticked above, for this branch and service team.
      </label>
      <p className="vs-help">
        {actor.admin
          ? "For an existing volunteer, approval adds the selected serving roles, branch and service team. "
          : "You can confirm additional choir/media skills for an active person already in this branch and service team. Pastoral skills, other branches and service teams remain with the website administrator. "}
        A new person is added without login or admin access. Only the website administrator can enable or invite login access.
      </p>
    </PlannerDialog>
  );
}
