import { createContext, useContext } from "react";

/** Who is signed in to the admin or the planner (`actor`), or null for a visitor. */
export const TeamSessionContext = createContext({ actor: null, refresh() {} });
export const useTeamSession = () => useContext(TeamSessionContext);
