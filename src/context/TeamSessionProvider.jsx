import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useSiteData } from "../hooks/useSiteData.js";
import { fetchTeamSession } from "../services/api.js";
import { TeamSessionContext } from "./teamSessionContext.js";

/**
 * Asks the server who is signed in, again on every page change and whenever the
 * tab is returned to, so menus disappear once a session ends. Until the server
 * answers, or if it cannot be reached, the person counts as a visitor.
 */
export default function TeamSessionProvider({ children }) {
  const { isAdmin } = useSiteData();
  const { key } = useLocation();
  const [actor, setActor] = useState(null);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latest.current;
    const session = await fetchTeamSession().catch(() => null);
    if (request === latest.current) setActor(session?.actor || null);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, key, isAdmin]);

  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  const value = useMemo(() => ({ actor, refresh }), [actor, refresh]);
  return <TeamSessionContext.Provider value={value}>{children}</TeamSessionContext.Provider>;
}
