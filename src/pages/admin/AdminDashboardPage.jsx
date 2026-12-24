import { useState } from "react";
import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { filterAdminTools, publicationChecks } from "../../lib/admin.js";
import Page from "../../components/layout/Page.jsx";

function Readiness() {
  const { branchCards, pastorConfig, newsletter } = useSiteData();
  const checks = publicationChecks(branchCards, Object.values(pastorConfig.people), newsletter);
  const complete = checks.filter((check) => !check.missing.length).length;
  return (
    <section aria-labelledby="publication-readiness-title" className="publication-readiness">
      <div className="publication-readiness-heading">
        <div>
          <p className="section-label">Before visitors arrive</p>
          <h2 id="publication-readiness-title">Is your content ready?</h2>
        </div>
        <span>
          {complete} of {checks.length} checks complete
        </span>
      </div>
      <div className="publication-checks">
        {checks.map(({ title, to, missing, hint }) => (
          <Link className={`publication-check publication-check--${missing.length ? "attention" : "ready"}`} key={to} to={to}>
            <div>
              <span aria-hidden="true">{missing.length ? "!" : "✓"}</span>
              <strong>{title}</strong>
              <span aria-hidden="true">↗</span>
            </div>
            <p>{missing.length ? `${missing.length} ${to.endsWith("newsletter") ? "update needed" : "to complete"}` : "Ready"}</p>
            <small>
              {missing.length
                ? missing.slice(0, 2).join(" · ") + (missing.length > 2 ? ` + ${missing.length - 2} more` : "")
                : hint}
            </small>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Admin home: content checks and a searchable list of tools. */
export default function AdminDashboardPage() {
  const [query, setQuery] = useState("");
  const groups = filterAdminTools(query);
  return (
    <Page className="page-admin-workspace" footer={false}>
      <section className="container admin-workspace">
        <header className="admin-workspace__heading">
          <div>
            <p className="section-label">Website administrator</p>
            <h1>What would you like to do?</h1>
          </div>
        </header>
        <label className="admin-task-search">
          Find an admin tool
          <input
            aria-controls="admin-task-groups"
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try users, newsletter or service times"
            type="search"
            value={query}
          />
        </label>
        <nav aria-label="Admin tools" className="admin-maintenance-links" id="admin-task-groups">
          {groups.map(({ name, tools }) => (
            <section className="admin-task-group" key={name}>
              <h2>{name}</h2>
              <div className="admin-task-grid">
                {tools.map(([path, title, description]) => (
                  <Link className="admin-task" key={path} to={`/lpcadmin/${path}`}>
                    <div>
                      <strong>{title}</strong>
                      <small>{description}</small>
                    </div>
                    <span aria-hidden="true">↗</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </nav>
        <p className="admin-task-empty" role="status">
          {groups.length ? "" : "No matching tools. Try another word or clear the search."}
        </p>
        <Readiness />
      </section>
    </Page>
  );
}
