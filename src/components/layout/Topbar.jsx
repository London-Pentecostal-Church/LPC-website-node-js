import { useSiteData } from "../../hooks/useSiteData.js";

export default function Topbar() {
  const { siteSettings } = useSiteData();
  return (
    <header className="topbar">
      <div className="container topbar__inner">
        <p className="topbar__celebration">
          {siteSettings.topbarSlogan} <span className="anniversary-years">2001 — 2026</span>
        </p>
      </div>
    </header>
  );
}
