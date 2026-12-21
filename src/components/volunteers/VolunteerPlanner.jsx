import { useEffect, useMemo, useRef } from "react";
import { PlannerContext } from "../../context/plannerContext.js";
import { usePlanner } from "../../hooks/usePlanner.js";
import { usePlannerController } from "../../hooks/usePlannerController.js";
import DialogHost from "./dialogs/DialogHost.jsx";
import HistoryView from "./HistoryView.jsx";
import MembersView from "./MembersView.jsx";
import PlannerHeader from "./PlannerHeader.jsx";
import {
  AccessDeniedScreen,
  AccountLinkDoneScreen,
  AccountLinkScreen,
  LoadErrorScreen,
  LoadingScreen,
  SignInScreen,
} from "./PlannerScreens.jsx";
import SettingsView from "./SettingsView.jsx";
import UpdatesView from "./UpdatesView.jsx";
import WeeklyView from "./WeeklyView.jsx";

/** Status line for saves and errors; it takes focus so screen readers announce it. */
function PlannerMessage({ message }) {
  const ref = useRef(null);
  useEffect(() => {
    if (message) ref.current?.focus();
  }, [message]);
  return (
    <p className={`vs-message ${message?.error ? "vs-error" : ""}`} data-vs-message="" ref={ref} role="status" tabIndex={-1}>
      {message?.text}
    </p>
  );
}

const VIEWS = { members: MembersView, settings: SettingsView, updates: UpdatesView, history: HistoryView };

/** The signed-in planner: header, status line and the current view. */
export function PlannerBody({ usersPage, message, emailEnabled }) {
  const { model } = usePlanner();
  const View = VIEWS[model.tab] || WeeklyView;
  return (
    <>
      <PlannerHeader usersPage={usersPage} />
      <PlannerMessage message={message} />
      <div id="vs-content">
        <View emailEnabled={emailEnabled} />
      </div>
    </>
  );
}

function Screen({ controller }) {
  const { screen, actor, usersPage, message, emailEnabled } = controller;
  switch (screen.name) {
    case "signin":
      return <SignInScreen notice={screen.notice} />;
    case "account-link":
      return <AccountLinkScreen verification={screen.verification} />;
    case "account-link-done":
      return <AccountLinkDoneScreen message={screen.message} verification={screen.verification} />;
    case "denied":
      return <AccessDeniedScreen actor={actor} />;
    case "error":
      return <LoadErrorScreen actor={actor} message={screen.message} />;
    case "planner":
      return <PlannerBody emailEnabled={emailEnabled} message={message} usersPage={usersPage && actor?.admin} />;
    default:
      return <LoadingScreen />;
  }
}

/**
 * Church Weekly Planner and team sign-in (/volunteers), and the website
 * admin's Users & access page (`usersPage`).
 */
export default function VolunteerPlanner({ usersPage = false }) {
  const controller = usePlannerController({ usersPage });
  const { model, busy, actions, dialog, dialogError, emailEnabled, screen, actor } = controller;
  const value = useMemo(
    () => ({ model, busy, actions, dialog, dialogError, emailEnabled }),
    [actions, busy, dialog, dialogError, emailEnabled, model],
  );
  const planner = screen.name === "planner";
  return (
    <PlannerContext.Provider value={value}>
      <div
        className={`container vs-app${planner ? " wp-app" : ""}${planner && usersPage && actor?.admin ? " wp-users-page" : ""}`}
        data-users-page={usersPage ? "true" : undefined}
        id="volunteer-app"
      >
        <Screen controller={controller} />
        <DialogHost />
      </div>
    </PlannerContext.Provider>
  );
}
