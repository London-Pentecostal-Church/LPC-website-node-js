import { usePlanner } from "../../hooks/usePlanner.js";
import { landing } from "../../lib/teamAuth.js";
import { Btn } from "./controls.jsx";

/**
 * "← Back to …" link. Inside the planner, a volunteer or scheduler returns to
 * their landing view without reloading (`onLanding`).
 */
export function LandingNavigation({ actor = null, onLanding }) {
  const home = landing(actor);
  const inPlace = onLanding && actor && !actor.admin;
  return (
    <nav aria-label="Return navigation" className="landing-navigation">
      <a
        href={home.href}
        onClick={
          inPlace
            ? (event) => {
                event.preventDefault();
                onLanding();
                event.currentTarget.focus();
              }
            : undefined
        }
      >
        ← {home.label}
      </a>
      {actor && <a href="#/home">Website home</a>}
    </nav>
  );
}

function AccountMenu() {
  const { model, actions } = usePlanner();
  return (
    <details className="wp-menu">
      <summary>My account</summary>
      <div>
        {!model.actor.admin ? (
          <>
            <Btn onClick={() => actions.openDialog("recovery-code")} secondary>
              Backup recovery code (optional)
            </Btn>
            <Btn onClick={() => actions.openDialog("password")} secondary>
              Change password
            </Btn>
          </>
        ) : (
          <a href="#/lpcadmin">Website admin</a>
        )}
        <Btn onClick={actions.logout} secondary>
          Sign in as another account
        </Btn>
        <Btn onClick={actions.reload} secondary>
          Refresh
        </Btn>
      </div>
    </details>
  );
}

function CoordinatorMenu() {
  const { model, actions } = usePlanner();
  const { actor } = model;
  return (
    <details className="wp-menu">
      <summary>Coordinator settings</summary>
      <div>
        <Btn onClick={() => actions.setTab("meetings")} secondary>
          Church meetings
        </Btn>
        {actor.admin && (
          <Btn onClick={() => actions.setTab("members")} secondary>
            Members &amp; skills
          </Btn>
        )}
        {(actor.admin || actor.manage?.includes("service")) && (
          <Btn onClick={() => actions.setTeamTab("service")} secondary>
            Choir &amp; media setup
          </Btn>
        )}
        <Btn onClick={() => actions.setTab("history")} secondary>
          Change history
        </Btn>
      </div>
    </details>
  );
}

/** Return link, title, account controls and the planner tabs. */
export default function PlannerHeader({ usersPage }) {
  const { model, actions } = usePlanner();
  const { actor, state, tab } = model;
  const unread = state.notifications.filter((n) => !n.read).length;
  const pending = state.pendingAccounts?.length || 0;
  return (
    <>
      <LandingNavigation actor={actor} onLanding={actions.goToLanding} />
      <header className="wp-heading">
        <div>
          <p className="vs-eyebrow">London Pentecostal Church</p>
          <h1>{usersPage ? "Users & access" : "Church Weekly Planner"}</h1>
          <p>
            {usersPage
              ? "Manage selected team accounts, serving roles and scheduling permissions."
              : "One meeting schedule. Clear responsibilities."}
          </p>
        </div>
        <div className="wp-account">
          <span>
            {actor.name}
            <small className="wp-account-role">{model.accessRole()}</small>
          </span>
          <Btn onClick={actions.logout} secondary>
            Sign out
          </Btn>
          {actor.admin && pending > 0 && (
            <Btn onClick={() => actions.setTab("members")}>Invited accounts awaiting approval ({pending})</Btn>
          )}
          {!usersPage && (
            <Btn onClick={() => actions.setTab("updates")} secondary>
              {"Updates" + (unread ? ` (${unread})` : "")}
            </Btn>
          )}
          <AccountMenu />
          {model.isCoordinator() && !usersPage && <CoordinatorMenu />}
        </div>
      </header>
      <nav aria-label="Choose planner" className="wp-primary">
        {model.visibleTabs().map(([key, label]) => (
          <button
            aria-current={tab === key ? "page" : "false"}
            className={tab === key ? "is-active" : ""}
            data-tab={key}
            key={key}
            onClick={() => !actions.isBusy() && actions.setTab(key)}
            type="button"
          >
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
