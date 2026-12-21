import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { DEFAULT_THEME, DEFAULT_WORDMARK, NAVIGATION } from "../../config/site.js";
import Icon from "../common/Icon.jsx";

/**
 * Team planner entry. The "Test" tag and its tooltip mark this as a private
 * test site with demo volunteers; screen readers get the same note.
 */
function PlannerLink() {
  return (
    <Link aria-describedby="planner-note" aria-label="Team planner (test site)" className="header-planner" to="/volunteers">
      <Icon name="calendar" />
      <span>Team planner</span>
      <span className="header-planner__tag">Test</span>
      <span className="header-planner__tip" id="planner-note" role="tooltip">
        Private test site · Demo volunteers and example service times only
      </span>
    </Link>
  );
}

/** Main navigation. On a branch page the brand shows that branch's logo and name. */
export default function SiteHeader({ branch }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  const wordmark = branch?.wordmark || DEFAULT_WORDMARK;
  const churchName = branch?.churchName || "London Pentecostal Church";

  return (
    <header className={`site-header${menuOpen ? " is-open" : ""}`} id="site-header">
      <div className="container site-header__inner">
        <Link className="brand" to={branch ? `/branches/${branch.slug}` : "/home"} aria-label={`${churchName} home`}>
          <img className="brand__logo" src={branch?.logo || DEFAULT_THEME.logo} alt={`${churchName} logo`} />
          <span className="brand__wordmark">
            {wordmark.map((line, index) => (
              <span key={index}>{line}</span>
            ))}
          </span>
        </Link>

        <button
          className="menu-toggle"
          id="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="primary-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <nav className={`primary-nav${menuOpen ? " is-open" : ""}`} id="primary-nav" aria-label="Primary">
          {NAVIGATION.map(({ label, to }) => (
            <NavLink className={({ isActive }) => (isActive ? "is-active" : undefined)} end key={to} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <PlannerLink />
          <Link className="btn btn--gold" to="/plan-your-visit">
            Plan Your Visit
          </Link>
          <Link className="btn btn--outline header-watch" to="/watch">
            Watch Sermons
          </Link>
        </div>
      </div>
    </header>
  );
}
