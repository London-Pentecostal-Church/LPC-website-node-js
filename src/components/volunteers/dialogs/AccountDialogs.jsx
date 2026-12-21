import { usePlanner } from "../../../hooks/usePlanner.js";
import { plannerApi } from "../../../services/plannerApi.js";
import { Btn, ContactAdmin, Field } from "../controls.jsx";
import PlannerDialog from "./PlannerDialog.jsx";

/** A message with a single closing button (e.g. "Check your email"). */
export function NoticeDialog({ title, submitLabel = "Back to sign in", children }) {
  const { actions } = usePlanner();
  return (
    <PlannerDialog
      footer={
        <button className="vs-btn" type="submit">
          {submitLabel}
        </button>
      }
      onSubmit={actions.closeDialog}
      title={title}
    >
      {children}
    </PlannerDialog>
  );
}

export function PasswordDialog() {
  const { actions } = usePlanner();
  return (
    <PlannerDialog
      onSubmit={async (f) => {
        if (await actions.save({ action: "password", current: f.get("current"), password: f.get("password") })) await actions.restart();
      }}
      submitLabel="Change password"
      title="Change password"
    >
      <Field label="Current password">
        <input autoComplete="current-password" name="current" required type="password" />
      </Field>
      <Field label="New password">
        <input autoComplete="new-password" maxLength={200} minLength={12} name="password" required type="password" />
      </Field>
    </PlannerDialog>
  );
}

/** Creates a one-time backup code for resetting a forgotten password. */
export function RecoveryCodeDialog() {
  const { model, actions } = usePlanner();
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.request(async () => {
          const result = await plannerApi("/recovery-code", { current: f.get("current"), revision: model.state.revision });
          actions.setData(await plannerApi());
          actions.openDialog("recovery-code-result", { code: result.code });
        })
      }
      submitLabel="Create recovery code"
      title="Save a recovery code"
    >
      <p>
        Use this code to reset a forgotten password without email or SMS. Keep it in your password manager or a safe place. Creating a new
        code replaces the old one.
      </p>
      <Field label="Current password">
        <input autoComplete="current-password" maxLength={200} name="current" required type="password" />
      </Field>
    </PlannerDialog>
  );
}

export function RecoveryCodeResultDialog({ code }) {
  const { model } = usePlanner();
  return (
    <NoticeDialog submitLabel="I have saved my code" title="Keep this code safe">
      <p>
        This code is shown once. Copy it to your password manager or write it down somewhere safe. Anyone with this code and your username
        can reset your password.
      </p>
      <Field label="Your recovery code">
        <input aria-label="Your recovery code" autoComplete="off" className="vs-recovery-code" readOnly value={code} />
      </Field>
      <p>
        Your username: <strong>{model?.actor.username}</strong>
      </p>
      <p>After using it or changing your password, create a new code.</p>
    </NoticeDialog>
  );
}

/** Resets a password with a saved backup code (from the sign-in screen). */
export function RecoveryDialog() {
  const { actions } = usePlanner();
  return (
    <PlannerDialog
      onSubmit={(f) => {
        if (f.get("password") !== f.get("confirmation")) {
          actions.setDialogError({ text: "The new passwords do not match.", conflictId: "" });
          return;
        }
        actions.request(async () => {
          await plannerApi("/recover", { username: f.get("username"), code: f.get("code"), password: f.get("password") });
          actions.closeDialog();
          await actions.restart({ notice: "Password reset. Sign in with your new password, then save a new recovery code." });
        });
      }}
      submitLabel="Reset password"
      title="Reset your password"
    >
      <p>
        Enter the recovery code you saved from My account. It can be used once. If you have no code, contact your church administrator to
        verify your identity and reset access.
      </p>
      <Field label="Volunteer username">
        <input autoComplete="username" maxLength={80} name="username" required type="text" />
      </Field>
      <Field label="Recovery code">
        <input autoComplete="off" maxLength={100} name="code" required spellCheck={false} type="text" />
      </Field>
      <Field label="New password">
        <input autoComplete="new-password" maxLength={200} minLength={12} name="password" required type="password" />
      </Field>
      <Field label="Confirm new password">
        <input autoComplete="new-password" maxLength={200} minLength={12} name="confirmation" required type="password" />
      </Field>
    </PlannerDialog>
  );
}

/**
 * Password reset by email, or (website admin) an emailed invitation. Without
 * email configured, explains the alternatives instead.
 */
export function EmailRequestDialog({ registration = false }) {
  const { actions, emailEnabled } = usePlanner();
  if (!emailEnabled)
    return (
      <PlannerDialog
        onSubmit={actions.closeDialog}
        submitLabel="Back to sign in"
        title={registration ? "Ask for a volunteer account" : "Recover volunteer access"}
      >
        <p>Email registration and password reset are not set up on this site yet.</p>
        <p>For a volunteer account, ask your church administrator to create your login or reset your password.</p>
        {!registration && (
          <Btn onClick={() => actions.openDialog("recovery")} secondary>
            Use a saved backup code
          </Btn>
        )}
        <p>
          <ContactAdmin />
        </p>
        <p>Website administrator? Your login is separate. Ask the site owner to replace the administrator credentials in hosting settings.</p>
        <a href="#/lpcadmin">Website admin sign-in</a>
      </PlannerDialog>
    );
  return (
    <PlannerDialog
      onSubmit={(f) =>
        actions.request(async () => {
          const result = await plannerApi(registration ? "/register" : "/forgot-password", { name: f.get("name"), email: f.get("email") });
          actions.openDialog("notice", { title: "Check your email", message: result.message });
        })
      }
      submitLabel={registration ? "Send invitation" : "Send reset link"}
      title={registration ? "Invite team member" : "Forgot your password?"}
    >
      <p>
        {registration
          ? "Enter the selected person’s name and email. They will receive a password setup link. After they verify, approve the account and assign its access here."
          : "Enter your email. We will send a link so you can choose a new password."}
      </p>
      {registration && (
        <Field label="Full name">
          <input autoComplete="name" maxLength={100} name="name" required type="text" />
        </Field>
      )}
      <Field label="Email address">
        <input autoComplete="email" maxLength={254} name="email" required type="email" />
      </Field>
      <p className="vs-help">
        Need help? <ContactAdmin />.
      </p>
      {!registration && (
        <details>
          <summary>Other ways to recover access</summary>
          <p>If you previously saved a backup recovery code, you can use it instead.</p>
          <Btn onClick={() => actions.openDialog("recovery")} secondary>
            Use a backup code
          </Btn>
        </details>
      )}
    </PlannerDialog>
  );
}
