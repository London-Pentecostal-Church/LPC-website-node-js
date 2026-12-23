import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { DEFAULT_THEME, DEFAULT_WORDMARK, NAVIGATION } from "../../config/site.js";
import SiteSearch from "./SiteSearch.jsx";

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
          <SiteSearch onOpen={() => setMenuOpen(false)} />
        </nav>

        <div className="header-actions">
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
