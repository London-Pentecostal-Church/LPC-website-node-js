import { findBranchForRoute } from "./branches.js";

export const SITE_NAME = "London Pentecostal Church";

const TITLES = {
  "/about": "About us",
  "/ministries": "Ministries",
  "/youth": "Youth",
  "/branches": "Our branches",
  "/pastors": "Our ministers",
  "/watch": "Watch online",
  "/contact": "Contact us",
  "/plan-your-visit": "Plan your visit",
  "/photo-credits": "Photo credits",
  "/volunteers": "Team planner",
};

/** Browser-tab title for a route, so tabs, bookmarks and history can be told apart. */
export function pageTitle(pathname, { branchCards = [], pastors = [] } = {}) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/" || path === "/home" || path === "/branches/chadwell-heath") return SITE_NAME;
  if (/^\/(?:lpcadmin|admin)(?:\/|$)/.test(path)) return `Website admin | ${SITE_NAME}`;
  const branch = findBranchForRoute(branchCards, path);
  if (branch) return branch.churchName || branch.name;
  const pastor = path.startsWith("/pastors/") && pastors.find(({ id }) => `/pastors/${encodeURIComponent(id)}` === path);
  const title = pastor ? pastor.name : TITLES[path];
  return `${title || "Page not found"} | ${SITE_NAME}`;
}
