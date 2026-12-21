import { useContext } from "react";
import { SiteDataContext } from "../context/siteDataContext.js";

export function useSiteData() {
  const value = useContext(SiteDataContext);
  if (!value) throw new Error("useSiteData must be used inside <SiteDataProvider>.");
  return value;
}
