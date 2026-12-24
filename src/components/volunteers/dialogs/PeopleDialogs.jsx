import { useState } from "react";
import { usePlanner } from "../../../hooks/usePlanner.js";
import { Checks, Field, Options } from "../controls.jsx";
import PlannerDialog, { EditorSections } from "./PlannerDialog.jsx";

const NEW_MEMBER = { name: "", username: "", skills: [], teams: [], branches: ["Main Church"], manage: [], active: true };

/** Adds or edits one user: login, serving roles, teams, branches and scheduling access. */
export function MemberDialog({ memberId }) {
  const { model, actions } = usePlanner();
  const id = memberId || "";
  const m = model.member(id) || NEW_MEMBER;
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.save({
          action: "member",
          member: {
            id,
            name: f.get("name"),
            username: f.get("username"),
            password: f.get("password"),
            skills: f.getAll("skills"),
            teams: f.getAll("teams"),
            branches: f.getAll("branches"),
            manage: f.getAll("manage"),
            active: f.has("active"),
          },
        })
      }
      submitLabel="Save user"
      title={id ? "Edit user" : "Add new user"}
    >
      <EditorSections
        label="User editor sections"
        sections={[
          ["profile", "Profile & login", <ProfileFields id={id} key="profile" member={m} />],
          ["serving", "Serving roles", <ServingFields key="serving" member={m} />],
          ["access", "Scheduling access", <AccessFields key="access" member={m} />],
        ]}
      />
    </PlannerDialog>
  );
}

function ProfileFields({ id, member: m }) {
  return (
    <>
      <Field label="Full name">
        <input defaultValue={m.name} maxLength={100} name="name" required type="text" />
      </Field>
      <Field label="Login username">
        <input autoComplete="off" defaultValue={m.username} maxLength={80} name="username" required={!id} type="text" />
      </Field>
      <Field label={id ? "New password (leave blank to keep current)" : "Initial password · at least 12 characters"}>
        <input autoComplete="new-password" maxLength={200} minLength={12} name="password" required={!id} type="password" />
      </Field>
      <p className="vs-help">
        A blank username keeps this as a volunteer profile without login access. To enable login, set a username and initial password, or send
        an admin invitation from Members &amp; Skills.
      </p>
      <p className="vs-help">Share login details privately. Volunteers can change their own password after signing in.</p>
      <label className="vs-chip">
        <input defaultChecked={m.active} name="active" type="checkbox" />
        Active volunteer
      </label>
    </>
  );
}

function ServingFields({ member: m }) {
  const { model } = usePlanner();
  return (
    <>
      <fieldset>
        <legend>Roles they can do</legend>
        <Checks chosen={m.skills} name="skills" values={model.state.roles} />
      </fieldset>
      <fieldset>
        <legend>Service teams</legend>
        <Checks chosen={m.teams} name="teams" values={model.teams()} />
      </fieldset>
      <fieldset>
        <legend>Branches</legend>
        <Checks chosen={m.branches} name="branches" values={model.branches} />
      </fieldset>
    </>
  );
}

function AccessFields({ member: m }) {
  return (
      <fieldset>
        <legend>Scheduling access · separate from roles</legend>
        <Checks chosen={m.manage} name="manage" values={["ministry", "service"]} />
        <p className="vs-help">
          Pastoral admin manages pastor assignments. Choir &amp; media admin manages that team’s schedules. Ticking Pastor above only makes
          this person eligible to serve as a pastor. Only website administrators can grant this access.
        </p>
      </fieldset>
  );
}

/** Approves an invited, email-confirmed account, optionally linking an existing volunteer. */
export function ApprovalDialog({ registrationId }) {
  const { model, actions } = usePlanner();
  const [memberId, setMemberId] = useState("");
  const request = model.state.pendingAccounts?.find((r) => r.id === registrationId);
  if (!request) return null;
  const linked = !!memberId;
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.save({
          action: "approve-account",
          registrationId,
          memberId: f.get("memberId"),
          skills: f.getAll("skills"),
          teams: f.getAll("teams"),
          branches: f.getAll("branches"),
          manage: f.getAll("manage"),
        })
      }
      submitLabel="Approve account"
      title="Approve church account"
    >
      <p>
        <strong>{request.name}</strong>
        <br />
        {request.email} · Email confirmed
      </p>
      <Field label="Already on the volunteer list?">
        <select data-approval-identity name="memberId" onChange={(event) => setMemberId(event.target.value)} value={memberId}>
          <Options empty="New volunteer" values={model.state.members.filter((m) => !m.emailVerifiedAt).map((m) => [m.id, m.name])} />
        </select>
      </Field>
      <p className="vs-help">
        Choose an existing person to keep their meetings, assignments and permissions. Only link accounts after you have verified who is
        registering.
      </p>
      <div data-new-account-settings hidden={linked}>
        <fieldset>
          <legend>Roles they can do</legend>
          <Checks disabled={linked} name="skills" values={model.state.roles} />
        </fieldset>
        <fieldset>
          <legend>Service teams</legend>
          <Checks disabled={linked} name="teams" values={model.teams()} />
        </fieldset>
        <fieldset>
          <legend>Branches</legend>
          <Checks disabled={linked} name="branches" values={model.branches} />
        </fieldset>
        <fieldset>
          <legend>Scheduling access · admin permission</legend>
          <Checks disabled={linked} name="manage" values={["ministry", "service"]} />
        </fieldset>
      </div>
    </PlannerDialog>
  );
}

export function DeclineAccountDialog({ registrationId }) {
  const { model, actions } = usePlanner();
  const request = model.state.pendingAccounts?.find((r) => r.id === registrationId);
  return (
    <PlannerDialog
      onSubmit={() => actions.save({ action: "reject-account", registrationId })}
      submitLabel="Decline request"
      title="Decline account request?"
    >
      <p>
        Decline the request from <strong>{request?.name}</strong>? Existing volunteer records and duties are kept.
      </p>
    </PlannerDialog>
  );
}

export function RolesDialog() {
  const { model, actions } = usePlanner();
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.save({
          action: "roles",
          roles: f
            .get("roles")
            .split("\n")
            .map((x) => x.trim())
            .filter(Boolean),
        })
      }
      submitLabel="Save roles"
      title="Manage roles"
    >
      <Field label="One role per line">
        <textarea defaultValue={model.state.roles.join("\n")} name="roles" required rows={12} />
      </Field>
    </PlannerDialog>
  );
}

/** Audit retention period, or deletion of entries outside it (website admin). */
export function AuditDialog({ cleanup = false }) {
  const { model, actions } = usePlanner();
  const { state } = model;
  if (!model.actor.admin) return null;
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.save({ action: cleanup ? "audit-cleanup" : "audit-settings", ...(cleanup ? {} : { days: Number(f.get("days")) }), confirm: true })
      }
      submitLabel={cleanup ? "Delete expired history" : "Save retention"}
      title={cleanup ? "Delete expired audit history?" : "Audit retention settings"}
    >
      {cleanup ? (
        <p>
          Delete {state.expiredAuditCount || 0} audit entries older than {state.auditRetentionDays || 30} days?
        </p>
      ) : (
        <Field label="Days to keep audit history">
          <input defaultValue={state.auditRetentionDays || 30} max="3650" min="1" name="days" required step="1" type="number" />
        </Field>
      )}
      <p>
        Only change history is removed. Meetings, assignments and volunteer records are preserved. Download an archive first if you need a
        copy.
      </p>
      <label>
        <input required type="checkbox" /> I understand that audit entries outside this period will be permanently deleted.
      </label>
    </PlannerDialog>
  );
}
