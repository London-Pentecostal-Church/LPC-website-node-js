import { useContext } from "react";
import { PlannerContext } from "../context/plannerContext.js";

/** { model, busy, actions } for components inside the weekly planner. */
export function usePlanner() {
  const value = useContext(PlannerContext);
  if (!value) throw new Error("usePlanner must be used inside the weekly planner.");
  return value;
}
