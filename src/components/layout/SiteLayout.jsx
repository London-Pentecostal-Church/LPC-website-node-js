import { useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { useImageFraming } from "../../hooks/useImageFraming.js";
import { useRouteTheme } from "../../hooks/useRouteTheme.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { findBranchForRoute } from "../../lib/branches.js";
import ReturnNavigation from "./ReturnNavigation.jsx";
import SiteHeader from "./SiteHeader.jsx";
import Topbar from "./Topbar.jsx";

const PLANNER_ROUTES = new Set(["/volunteers", "/lpcadmin/volunteers"]);

/** Shared shell around every route: top bar, header and page outlet. */
export default function SiteLayout() {
  const { branchCards, imageFraming, isAdmin } = useSiteData();
  const location = useLocation();
  const branch = findBranchForRoute(branchCards, location.pathname);
  // The planner draws its own return navigation.
  const isPlanner =
    PLANNER_ROUTES.has(location.pathname) || (location.pathname === "/lpcadmin/users" && isAdmin);

  useRouteTheme(branch, location.search);
  useImageFraming(imageFraming, location.key);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <div className="site-shell">
      <Topbar />
      <SiteHeader branch={branch} />
      <main id="app">
        {!isPlanner && <ReturnNavigation key={`${location.key}-${isAdmin}`} />}
        <Outlet key={location.pathname} />
      </main>
    </div>
  );
}
