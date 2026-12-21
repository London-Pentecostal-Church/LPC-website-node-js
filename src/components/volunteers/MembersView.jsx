import { useState } from "react";
import { usePlanner } from "../../hooks/usePlanner.js";
import { memberChoices } from "../../lib/planner/model.js";
import { Btn, Field, Options } from "./controls.jsx";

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

/** Users & access: pick one person to open, rather than a table of everyone. */
export default function MembersView({ emailEnabled }) {
  const { model, actions } = usePlanner();
  const [query, setQuery] = useState("");
  const list = memberChoices(model.state.members, query);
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
        <Field label="Search users">
          <input
            aria-controls="existing-user"
            autoComplete="off"
            data-user-search
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or username"
            type="search"
            value={query}
          />
        </Field>
        <Field label="Select existing user">
          <select
            data-user-select
            disabled={!list.length}
            id="existing-user"
            onChange={(event) => event.target.value && actions.openDialog("member", { memberId: event.target.value })}
            value=""
          >
            <Options empty={list.length ? "Choose a user…" : query ? "No matching users" : "No users yet"} values={list} />
          </select>
        </Field>
        <p className="vs-help" data-user-results role="status">
          {query
            ? `${list.length} matching user${list.length === 1 ? "" : "s"}`
            : `${list.length} user${list.length === 1 ? "" : "s"}. Select a person to open their details.`}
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
    </>
  );
}
