import { useEffect, useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router";
import TeamSessionProvider from "../../context/TeamSessionProvider.jsx";
import VisitorProvider from "../../context/VisitorProvider.jsx";
import { useImageFraming } from "../../hooks/useImageFraming.js";
import { useRouteTheme } from "../../hooks/useRouteTheme.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { findBranchForRoute } from "../../lib/branches.js";
import { pageTitle } from "../../lib/pageTitle.js";
import { isTeamRoute } from "../../lib/routes.js";
import ScrollChrome from "./ScrollChrome.jsx";
import SiteHeader from "./SiteHeader.jsx";
import TeamMenu from "./TeamMenu.jsx";
import Topbar from "./Topbar.jsx";

/** Shared shell around every route: top bar, header and page outlet. */
export default function SiteLayout() {
  const { branchCards, imageFraming, pastors } = useSiteData();
  const location = useLocation();
  const branch = findBranchForRoute(branchCards, location.pathname);

  useRouteTheme(branch, location.search);
  useImageFraming(imageFraming, location.key);
  useEffect(() => {
    document.title = pageTitle(location.pathname, { branchCards, pastors });
  }, [location.pathname, branchCards, pastors]);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <TeamSessionProvider>
      <VisitorProvider>
        <TeamMenu />
        <div className="site-shell">
          <Topbar />
          <SiteHeader branch={branch} />
          <main id="app">
            <Outlet key={location.pathname} />
          </main>
          {!isTeamRoute(location.pathname) && <ScrollChrome />}
        </div>
      </VisitorProvider>
    </TeamSessionProvider>
  );
}
