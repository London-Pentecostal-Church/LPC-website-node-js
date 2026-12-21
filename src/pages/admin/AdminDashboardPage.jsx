import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { HeroPreviewTile, HomeHeroPreviewTile } from "../../components/admin/HeroPreviewTile.jsx";
import PastorThoughtForm from "../../components/admin/PastorThoughtForm.jsx";
import SignOutButton from "../../components/admin/SignOutButton.jsx";
import SiteSettingsForm from "../../components/admin/SiteSettingsForm.jsx";
import Page from "../../components/layout/Page.jsx";

const SHORTCUTS = [
  ["/lpcadmin/users", "01", "Users & access", "User profiles, accounts, serving roles and scheduler permissions", "Manage users →"],
  ["/lpcadmin/volunteers", "02", "Weekly planner", "Meetings, pastors and volunteer duties", "Open planner →"],
  ["/lpcadmin/pastors", "03", "Pastor profiles", "Photos, names and introductions", "Manage pastors →"],
  ["/lpcadmin/branches", "04", "Church branches", "Colours, service times and contact details", "Manage branches →"],
  ["/lpcadmin/assets", "05", "Photos & videos", "Find, upload and reuse website media", "Open media library →"],
];

export default function AdminDashboardPage() {
  const { homeHero, heroDefaults, getHero, heroLabel } = useSiteData();
  return (
    <Page>
      <section className="section section--tight section--admin-hero">
        <div className="container admin-panel">
          <div className="admin-panel__header">
            <div>
              <p className="section-label">Admin Control Panel</p>
              <h1 className="section-title">Manage your church website</h1>
              <p className="section-copy">Manage user access, weekly schedules, pastors, branches, and website content.</p>
            </div>
            <div>
              <SignOutButton />
            </div>
          </div>
          <nav className="admin-maintenance-links admin-shortcut-grid" aria-label="Website maintenance">
            {SHORTCUTS.map(([to, number, title, description, action]) => (
              <Link key={to} to={to}>
                <span className="admin-shortcut-icon" aria-hidden="true">
                  {number}
                </span>
                <strong>{title}</strong>
                <small>{description}</small>
                <span className="admin-shortcut-open">{action}</span>
              </Link>
            ))}
          </nav>
          <details className="admin-section-fold">
            <summary>
              <strong>Pastor’s thought</strong>
              <span>Edit the message on the Watch page</span>
            </summary>
            <PastorThoughtForm />
          </details>
          <details className="admin-section-fold">
            <summary>
              <strong>Website header message</strong>
              <span>Edit the announcement at the top of the website</span>
            </summary>
            <SiteSettingsForm />
          </details>
          <section className="admin-panel__section">
            <div className="admin-panel__section-heading">
              <h2>Page images and heroes</h2>
              <Link className="btn btn--gold" to="/lpcadmin/page-images">
                Edit images within pages
              </Link>
              <p>
                Open a tile to edit the active video/image, desktop crop, and mobile crop. After saving, you return here
                and the preview updates.
              </p>
            </div>
            <div className="admin-hero-tiles">
              <HomeHeroPreviewTile config={homeHero} />
              {Object.keys(heroDefaults).map((key) => (
                <HeroPreviewTile
                  config={getHero(key, heroDefaults[key].desktopImage)}
                  heroKey={key}
                  key={key}
                  label={heroLabel(key)}
                />
              ))}
            </div>
          </section>
        </div>
      </section>
    </Page>
  );
}
