import { useEffect } from "react";
import { branchTheme } from "../lib/branches.js";

/** Applies a branch's colours (or the main church theme) to the whole document. */
export function useRouteTheme(branch, search) {
  useEffect(() => {
    const theme = branchTheme(branch);
    const root = document.documentElement;
    root.style.setProperty("--theme-primary", theme.primary);
    root.style.setProperty("--theme-mid", theme.mid);
    root.style.setProperty("--theme-dark", theme.dark);
    root.style.setProperty("--theme-accent", theme.accent);
    root.style.setProperty("--theme-soft", theme.soft);
    document.body.classList.toggle("is-branch-page", Boolean(branch));
    document.body.classList.toggle(
      "is-red-header-sample",
      new URLSearchParams(window.location.search).get("header") === "lpc-red",
    );
  }, [branch, search]);
}
