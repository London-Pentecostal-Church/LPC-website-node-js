import { usePlanner } from "../../hooks/usePlanner.js";
import AccountLinkForm from "./AccountLinkForm.jsx";
import { Btn, ContactAdmin } from "./controls.jsx";
import { LandingNavigation } from "./PlannerHeader.jsx";
import VolunteerLoginForm from "./VolunteerLoginForm.jsx";

export function LoadingScreen() {
  return (
    <>
      <LandingNavigation />
      <p>Loading team access…</p>
    </>
  );
}

export function SignInScreen({ notice }) {
  const { actions } = usePlanner();
  return (
    <>
      <LandingNavigation />
      <section className="vs-login vs-card">
        {notice && <p role="status">{notice}</p>}
        <h1>Team sign-in</h1>
        <p>Invitation-only access for appointed schedulers and volunteers. Use the login provided by your website administrator.</p>
        <VolunteerLoginForm onSignIn={actions.signIn} />
        <div className="vs-login-links">
          <Btn onClick={() => actions.openDialog("email-request", { registration: false })} secondary>
            Forgot password?
          </Btn>
        </div>
        <p className="vs-help">Accounts are created or invited by the website administrator. Public registration is closed.</p>
        <p className="vs-help">
          <ContactAdmin /> for help.
        </p>
        <a href="#/lpcadmin">Website admin sign-in — separate account</a>
      </section>
    </>
  );
}

/** Choose a password from an emailed verification or reset link. */
export function AccountLinkScreen({ verification }) {
  const { actions } = usePlanner();
  return (
    <>
      <LandingNavigation />
      <section className="vs-login vs-card">
        <h1>{verification ? "Choose your password" : "Reset your password"}</h1>
        <p>
          {verification
            ? "Confirm your email by choosing a password for your church account."
            : "Choose a new password to regain access to your church account."}
        </p>
        <AccountLinkForm onComplete={actions.completeAccountLink} verification={verification} />
        <Btn onClick={actions.backToSignIn} secondary>
          Back to sign in
        </Btn>
        <p>
          <ContactAdmin />
        </p>
      </section>
    </>
  );
}

export function AccountLinkDoneScreen({ verification, message }) {
  const { actions } = usePlanner();
  return (
    <>
      <LandingNavigation />
      <section className="vs-login vs-card">
        <h1>{verification ? "Waiting for church approval" : "Password updated"}</h1>
        <p role="status">{message}</p>
        <Btn onClick={actions.backToSignIn}>Back to sign in</Btn>
        <p>
          <ContactAdmin />
        </p>
      </section>
    </>
  );
}

export function AccessDeniedScreen({ actor }) {
  return (
    <>
      <LandingNavigation actor={actor} />
      <section className="vs-card">
        <h1>Site administrator access required</h1>
        <a href="#/volunteers">Return to Team access</a>
      </section>
    </>
  );
}

export function LoadErrorScreen({ actor, message }) {
  const { actions } = usePlanner();
  return (
    <>
      <LandingNavigation actor={actor} />
      <div className="vs-card">
        <h2>Unable to load volunteer schedules</h2>
        <p>{message}</p>
        <Btn onClick={() => actions.restart()}>Try again</Btn>
      </div>
    </>
  );
}
