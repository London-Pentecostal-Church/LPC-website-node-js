import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTeamSession } from "../context/teamSessionContext.js";
import { landing, signOut } from "../lib/teamAuth.js";
import { addDays, monday, today } from "../lib/planner/format.js";
import {
  branchColourMap,
  createPlannerModel,
  landingView,
  plannerBranches,
  resolveView,
} from "../lib/planner/model.js";
import { fetchPlannerBranches, plannerApi } from "../services/plannerApi.js";

const RETURN_MESSAGE = {
  "approve-account": "Account approved. The volunteer can now sign in with their email and password.",
  "reject-account": "Account request declined.",
};

function savedMessage(body, returnTo, accountEmailWarning) {
  if (body.action === "availability")
    return body.value === "available"
      ? "Your availability is saved: you can serve at this meeting. This does not change your assigned role."
      : body.value === "unavailable"
        ? "Your availability is saved: you cannot attend. If you are assigned, the scheduler has been notified."
        : "Your availability response has been cleared.";
  if (accountEmailWarning) return accountEmailWarning;
  if (RETURN_MESSAGE[body.action]) return RETURN_MESSAGE[body.action];
  if (body.action === "meeting-occurrence" && !body.cancelled)
    return "Meeting saved as draft. Review the volunteers, then confirm when ready.";
  if (returnTo) return "Conflicting meeting saved. Your original unsaved choices are ready to review.";
  return "Changes saved.";
}

/**
 * State and actions for the weekly planner. The screen moves through
 * loading → sign-in / password link / planner; within the planner it keeps
 * the current view, filters and week, one open dialog, and unsaved team
 * choices ("drafts") while the scheduler opens a clashing meeting or adds a
 * volunteer.
 */
export function usePlannerController({ usersPage = false }) {
  const { refresh: refreshTeamSession } = useTeamSession();
  const [screen, setScreen] = useState({ name: "loading" });
  const [data, setDataState] = useState(null);
  const [branchConfig, setBranchConfig] = useState(null);
  const [view, setViewState] = useState({
    tab: "my-week",
    kind: "service",
    branch: "Main Church",
    team: "",
    focus: "all",
    weekStart: monday(today()),
    viewedMemberId: null,
  });
  const [busy, setBusyState] = useState(false);
  const [message, setMessage] = useState(null);
  const [dialog, setDialogState] = useState(null);
  const [dialogError, setDialogError] = useState(null);
  const [emailEnabled, setEmailEnabled] = useState(false);

  // Async actions read the latest values through refs.
  const dataRef = useRef(null);
  const viewRef = useRef(view);
  const busyRef = useRef(false);
  const dialogRef = useRef(null);
  const generationRef = useRef(0);
  const counterRef = useRef(0);
  const draftsRef = useRef({ clash: null, quickAdd: null });
  const captureRef = useRef(null);

  const setData = useCallback((next) => {
    dataRef.current = next;
    setDataState(next);
  }, []);
  const setView = useCallback((patch) => {
    viewRef.current = { ...viewRef.current, ...patch };
    setViewState(viewRef.current);
  }, []);
  const setBusy = useCallback((value) => {
    busyRef.current = value;
    setBusyState(value);
  }, []);
  const setDialog = useCallback((next) => {
    dialogRef.current = next;
    setDialogState(next);
  }, []);

  const showMessage = useCallback((text, error = false) => {
    setMessage({ text, error, id: ++counterRef.current });
  }, []);
  const openDialog = useCallback(
    (type, props = {}) => {
      setDialogError(null);
      setDialog({ type, key: ++counterRef.current, ...props });
    },
    [setDialog],
  );
  const closeDialog = useCallback(() => {
    setDialogError(null);
    setDialog(null);
  }, [setDialog]);
  const openDetail = useCallback((sessionId) => openDialog("detail", { sessionId }), [openDialog]);

  const ensureWeek = useCallback(async (state, start) => {
    try {
      return await plannerApi("/action", { action: "ensure-week", start, revision: state.revision });
    } catch (error) {
      if (error.status !== 409) throw error;
      const latest = await plannerApi();
      return plannerApi("/action", { action: "ensure-week", start, revision: latest.revision });
    }
  }, []);

  /** Loads the session and planner from scratch (also after sign-in). */
  const start = useCallback(async ({ notice = "" } = {}) => {
    const generation = ++generationRef.current;
    const current = () => generation === generationRef.current;
    draftsRef.current = { clash: null, quickAdd: null };
    setDialog(null);
    setView({ viewedMemberId: null });
    setScreen({ name: "loading" });
    try {
      const link = new URLSearchParams(window.location.hash.split("?")[1] || "");
      if (link.has("verify") || link.has("reset")) {
        const type = link.has("verify") ? "verify" : "reset";
        setScreen({ name: "account-link", verification: type === "verify", token: link.get(type) });
        return;
      }
      const session = await plannerApi("/session");
      if (!current()) return;
      setEmailEnabled(!!session.emailEnabled);
      if (!session.actor) {
        setScreen({ name: "signin", notice });
        return;
      }
      let next = await plannerApi();
      if (!current()) return;
      let tab = link.get("view") || landing(next.actor).view;
      if (usersPage) {
        if (!next.actor.admin) {
          setData(next);
          setScreen({ name: "denied" });
          return;
        }
        tab = "members";
      }
      if (
        !usersPage &&
        (next.plannerVersion !== 2 || next.services.some((s) => !s.meetingId)) &&
        (next.actor.admin || next.actor.manage?.length)
      )
        next = await plannerApi("/action", { action: "upgrade-planner", revision: next.revision });
      if (!usersPage) next = await ensureWeek(next, viewRef.current.weekStart);
      const config = await fetchPlannerBranches();
      if (!current()) return;
      setBranchConfig(config);
      setData(next);
      setView({ tab });
      setScreen({ name: "planner" });
    } catch (error) {
      if (current()) setScreen({ name: "error", message: error.message });
    }
  }, [ensureWeek, setData, setDialog, setView, usersPage]);

  useEffect(() => {
    start();
    return () => {
      generationRef.current += 1;
    };
  }, [start]);

  const reload = useCallback(async () => {
    let next = await plannerApi();
    if (!usersPage) next = await ensureWeek(next, viewRef.current.weekStart);
    const config = await fetchPlannerBranches();
    if (config) setBranchConfig(config);
    setData(next);
    setScreen({ name: "planner" });
  }, [ensureWeek, setData, usersPage]);

  /**
   * Sends one planner action. On success the dialog closes and a status
   * message is shown; failures appear in the open dialog. A revision conflict
   * (409) reloads the latest schedule without saving.
   */
  const save = useCallback(
    async (body) => {
      if (busyRef.current) return false;
      setBusy(true);
      const drafts = draftsRef.current;
      try {
        let next = await plannerApi("/action", { ...body, revision: dataRef.current.revision });
        if (body.action === "allocation" && drafts.clash?.id === body.sessionId) drafts.clash = null;
        if (body.action === "allocation" && drafts.quickAdd?.id === body.sessionId) drafts.quickAdd = null;
        const returnTo =
          body.action === "allocation" && drafts.clash && body.sessionId !== drafts.clash.id
            ? drafts.clash.id
            : body.action === "meeting-occurrence" && !body.cancelled
              ? body.sessionId
              : "";
        const warning = next.accountEmailWarning;
        if (!usersPage) next = await ensureWeek(next, viewRef.current.weekStart);
        setData(next);
        if (returnTo) openDetail(returnTo);
        else closeDialog();
        showMessage(savedMessage(body, returnTo, warning));
        return true;
      } catch (error) {
        if (dialogRef.current) setDialogError({ text: error.message, conflictId: error.conflict?.sessionId || "" });
        else showMessage(error.message, true);
        if (error.status === 409) {
          closeDialog();
          await reload().catch(() => {});
          showMessage("The schedule changed. Your changes were not saved. Please check the latest version and try again.", true);
        }
        return false;
      } finally {
        setBusy(false);
      }
    },
    [closeDialog, ensureWeek, openDetail, reload, setBusy, setData, showMessage, usersPage],
  );

  /** Runs a dialog request that is not a planner action, keeping errors in the dialog. */
  const request = useCallback(
    async (work) => {
      if (busyRef.current) return;
      setBusy(true);
      setDialogError(null);
      try {
        await work();
      } catch (error) {
        if (dialogRef.current) setDialogError({ text: error.message, conflictId: "" });
        else showMessage(error.message, true);
      } finally {
        setBusy(false);
      }
    },
    [setBusy, showMessage],
  );

  const showWeek = useCallback(
    async (weekStart) => {
      if (busyRef.current) return;
      setView({ weekStart });
      if (usersPage) return;
      setBusy(true);
      try {
        setData(await ensureWeek(dataRef.current, weekStart));
      } catch (error) {
        showMessage(error.message, true);
      } finally {
        setBusy(false);
      }
    },
    [ensureWeek, setBusy, setData, setView, showMessage, usersPage],
  );

  /** Keeps the open team's unsaved choices, then opens the clashing meeting. */
  const openClash = useCallback(
    async (id) => {
      const drafts = draftsRef.current;
      const open = dialogRef.current;
      if (!drafts.clash || (open?.type === "detail" && open.sessionId === drafts.clash.id)) {
        const captured = captureRef.current?.();
        if (captured) drafts.clash = captured;
      }
      drafts.quickAdd = null;
      try {
        const latest = await plannerApi();
        setData(latest);
        if (!latest.sessions.some((s) => s.id === id)) {
          if (drafts.clash) openDetail(drafts.clash.id);
          else closeDialog();
          showMessage(
            "That meeting has been removed or is no longer accessible. The latest schedule has been loaded; please retry your assignment.",
            true,
          );
          return;
        }
        openDetail(id);
      } catch (error) {
        showMessage(error.message, true);
      }
    },
    [closeDialog, openDetail, setData, showMessage],
  );

  const actions = useMemo(
    () => ({
      save,
      request,
      reload: () => reload().catch((error) => showMessage(error.message, true)),
      restart: start,
      showMessage,
      openDialog,
      closeDialog,
      openDetail,
      openClash,
      setDialogError,
      setData,
      drafts: draftsRef,
      captureRef,
      setTab(tab) {
        setView({ tab, focus: "all", ...(tab === "my-week" ? { viewedMemberId: null } : {}) });
      },
      setTeamTab: (kind) => setView({ tab: "settings", kind }),
      openLane(sessionId, kind) {
        setView({ tab: kind === "ministry" ? "pastoral" : "choir" });
        openDetail(sessionId);
      },
      goToLanding() {
        closeDialog();
        setView(landingView(dataRef.current?.actor));
      },
      setFocus: (focus) => setView({ focus }),
      async openParticipation() {
        const { kind } = resolveView({ ...viewRef.current, actor: dataRef.current.actor, usersPage });
        const { branch, team } = viewRef.current;
        const start = addDays(today(), -84);
        const end = addDays(today(), 28);
        try {
          const report = await plannerApi("/report?" + new URLSearchParams({ kind, start, end, branch, team }));
          openDialog("participation", { initialReport: report });
        } catch (error) {
          showMessage(error.message, true);
        }
      },
      setFilter: (key, value) => setView({ [key]: value }),
      viewMember: (viewedMemberId) => setView({ viewedMemberId: viewedMemberId || null }),
      showWeek,
      linkProfile(memberId) {
        setView({ viewedMemberId: null });
        return save({ action: "link-admin-volunteer", memberId });
      },
      async logout() {
        draftsRef.current = { clash: null, quickAdd: null };
        setView({ viewedMemberId: null });
        try {
          await signOut();
        } catch (error) {
          showMessage(error.message, true);
        }
      },
      async signIn(credentials) {
        const generation = generationRef.current;
        await plannerApi("/login", credentials);
        const signedIn = await plannerApi("/session");
        void refreshTeamSession();
        if (!signedIn.actor)
          throw new Error(
            "Sign-in succeeded, but your browser did not retain the session. Open the private test site in its own browser tab and try again.",
          );
        if (generation === generationRef.current) await start();
      },
      async completeAccountLink({ password, confirmation }) {
        if (password !== confirmation) throw new Error("The passwords do not match.");
        const link = screen.name === "account-link" ? screen : null;
        if (!link) throw new Error("This password link is no longer active.");
        const generation = generationRef.current;
        const result = await plannerApi(link.verification ? "/verify-email" : "/email-reset", { token: link.token, password });
        if (generation !== generationRef.current) return;
        window.history.replaceState(null, "", "#/volunteers");
        setScreen({
          name: "account-link-done",
          verification: link.verification,
          message: result.message || "Your password has been updated. Sign in with your new password.",
        });
      },
      backToSignIn() {
        window.history.replaceState(null, "", "#/volunteers");
        return start();
      },
      async downloadAuditArchive() {
        try {
          const archive = await plannerApi("/audit-export");
          const url = URL.createObjectURL(new Blob([JSON.stringify(archive, null, 2)], { type: "application/json" }));
          const link = document.createElement("a");
          link.href = url;
          link.download = `lpc-audit-history-${today()}.json`;
          document.body.append(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showMessage("Audit archive downloaded. Keep it safely for your records.");
        } catch (error) {
          showMessage(error.message, true);
        }
      },
      isBusy: () => busyRef.current,
    }),
    [closeDialog, openClash, openDetail, openDialog, reload, request, save, screen, setData, setView, showMessage, showWeek, start],
  );

  const model = useMemo(() => {
    if (!data?.actor) return null;
    const resolved = resolveView({ tab: view.tab, kind: view.kind, actor: data.actor, usersPage });
    return createPlannerModel({
      state: data,
      ...view,
      tab: resolved.tab,
      kind: resolved.kind,
      branches: branchConfig ? plannerBranches(branchConfig, data) : ["Main Church"],
      colours: branchColourMap(branchConfig),
    });
  }, [branchConfig, data, usersPage, view]);

  return { screen, actor: data?.actor || null, model, busy, message, dialog, dialogError, emailEnabled, usersPage, actions };
}
