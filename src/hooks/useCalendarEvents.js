import { useEffect, useState } from "react";
import { fetchCalendarEvents } from "../services/api.js";

/** Upcoming church events; an unavailable calendar simply gives none. */
export function useCalendarEvents() {
  const [state, setState] = useState({ events: [], loaded: false });
  useEffect(() => {
    let active = true;
    fetchCalendarEvents()
      .catch(() => [])
      .then((events) => active && setState({ events, loaded: true }));
    return () => {
      active = false;
    };
  }, []);
  return state;
}
