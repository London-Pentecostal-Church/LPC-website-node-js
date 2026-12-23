import { useState } from "react";
import { usePlanner } from "../../hooks/usePlanner.js";
import { roleLabel } from "../../lib/planner/format.js";
import { ACCESS_GROUPS, memberChoices, memberMatchesAccess } from "../../lib/planner/model.js";
import { Badge, Btn, Field, Options } from "./controls.jsx";

function PendingAccounts({ emailEnabled }) {
  const { model, actions } = usePlanner();
  const pending = model.state.pendingAccounts || [];
  if (!model.actor.admin) return null;
  return (
    <section className="vs-account-requests">
      <h2>Invited accounts{pending.length ? ` (${pending.length})` : ""}</h2>
      <p>
        {pending.length
          ? "Email confirmed. Check that you know this person before approving access."
          : "Only admin-invited accounts appear here after email confirmation."}
      </p>
      {!emailEnabled && (
        <p className="vs-warning">
          Email invitations are unavailable until email is configured. You can still create selected accounts with a username and initial
          password.
        </p>
      )}
      {pending.map((r) => (
        <div className="vs-account-request" key={r.id}>
          <div>
            <strong>{r.name}</strong>
            <small>{r.email}</small>
          </div>
          <Btn onClick={() => actions.openDialog("approve-account", { registrationId: r.id })}>Review &amp; approve</Btn>
          <Btn onClick={() => actions.openDialog("decline-account", { registrationId: r.id })} secondary>
            Decline
          </Btn>
        </div>
      ))}
    </section>
  );
}

const ACCESS_LABEL = { ministry: "Pastoral scheduler", service: "Choir & media scheduler" };

/** Roles and access of the chosen person, before opening the editor. */
export function SelectedUser({ member }) {
  const { actions } = usePlanner();
  const edit = (
    <Btn disabled={!member} onClick={() => actions.openDialog("member", { memberId: member.id })}>
      Edit selected user
    </Btn>
  );
  if (!member) return <div className="vs-selected-user-empty">Choose a person to preview their roles and scheduling access.{edit}</div>;
  const facts = [
    ["Login name", member.username || "Profile only · no login name"],
    ["Scheduling access", (member.manage || []).map((role) => ACCESS_LABEL[role] || role).join(" · ") || "No scheduling permissions"],
    ["Serving roles", (member.skills || []).map(roleLabel).join(" · ") || "No serving roles recorded"],
    ["Branches", (member.branches || []).join(" · ") || "No branches recorded"],
  ];
  return (
    <article className="vs-selected-user">
      <header>
        <div>
          <small>Selected profile</small>
          <h3>{member.name}</h3>
        </div>
        <Badge className={member.active ? "vs-green" : ""}>{member.active ? "Active" : "Inactive"}</Badge>
      </header>
      <div className="vs-selected-user-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <strong>{label}</strong>
            <span>{value}</span>
          </div>
        ))}
      </div>
      {edit}
    </article>
  );
}

/** Users & access: pick one person to open, rather than a table of everyone. */
export default function MembersView({ emailEnabled }) {
  const { model, actions } = usePlanner();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [selectedId, setSelectedId] = useState("");
  const { members } = model.state;
  const list = memberChoices(members, query, group);
  const filtering = query || group !== "all";
  const pending = model.state.pendingAccounts || [];
  return (
    <>
      <section className="vs-card vs-user-picker">
        <div className="vs-header">
          <div>
            <h2>Select or add a user</h2>
            <p>Choose one person to view or edit their profile, serving roles and access.</p>
          </div>
          <Btn onClick={() => actions.openDialog("member", { memberId: "" })}>Add new user</Btn>
        </div>
        <div className="vs-user-filters">
          <Field label="Search users">
            <input
              aria-controls="existing-user"
              autoComplete="off"
              data-user-search
              onChange={(event) => {
                setQuery(event.target.value);
                setSelectedId("");
              }}
              placeholder="Name, username or email"
              type="search"
              value={query}
            />
          </Field>
          <Field label="Access group">
            <select
              data-user-group
              onChange={(event) => {
                setGroup(event.target.value);
                setSelectedId("");
              }}
              value={group}
            >
              <Options
                values={ACCESS_GROUPS.map(([value, label]) => [value, `${label} (${members.filter((m) => memberMatchesAccess(m, value)).length})`])}
              />
            </select>
          </Field>
        </div>
        <Field label="Select existing user">
          <select
            data-user-select
            disabled={!list.length}
            id="existing-user"
            onChange={(event) => setSelectedId(event.target.value)}
            value={selectedId}
          >
            <Options empty={list.length ? "Choose a user…" : filtering ? "No matching users" : "No users yet"} values={list} />
          </select>
        </Field>
        <div data-user-preview>
          <SelectedUser member={model.member(selectedId)} />
        </div>
        <p className="vs-help" data-user-results role="status">
          {filtering
            ? `${list.length} matching ${list.length === 1 ? "person" : "people"}`
            : `${list.length} user${list.length === 1 ? "" : "s"}. Select a person, then choose Edit selected user.`}
        </p>
      </section>
      {pending.length > 0 && (
        <details className="vs-user-tools">
          <summary>Invitations awaiting approval ({pending.length})</summary>
          <PendingAccounts emailEnabled={emailEnabled} />
        </details>
      )}
      <details className="vs-user-tools">
        <summary>Invitations &amp; role settings</summary>
        <div className="vs-actions">
          {emailEnabled ? (
            <Btn onClick={() => actions.openDialog("email-request", { registration: true })} secondary>
              Invite team member
            </Btn>
          ) : (
            <p className="vs-help">Email invitations are unavailable. Use Add new user to create a selected account.</p>
          )}
          <Btn onClick={() => actions.openDialog("roles")} secondary>
            Manage serving roles
          </Btn>
        </div>
      </details>
      <details className="vs-user-tools">
        <summary>Private backup &amp; local sync</summary>
        <p>
          Includes all planner users, password hashes, roles, meetings, assignments and responses. Keep this private file outside GitHub.
          Website-admin hosting credentials are configured separately.
        </p>
        <a className="vs-btn vs-secondary" download="lpc-private-planner-backup.json" href="/api/volunteers/backup">
          Download private planner backup
        </a>
        <p className="vs-help">
          Stop the local server, then restore with: npm run data:import -- path-to-backup.json. The existing local planner is backed up
          first.
        </p>
      </details>
    </>
  );
}
