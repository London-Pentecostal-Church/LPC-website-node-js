import { useSiteData } from "../../hooks/useSiteData.js";
import { HeroPreviewTile, HomeHeroPreviewTile } from "../../components/admin/HeroPreviewTile.jsx";
import NewsletterForm from "../../components/admin/NewsletterForm.jsx";
import SiteSettingsForm from "../../components/admin/SiteSettingsForm.jsx";
import Page from "../../components/layout/Page.jsx";

function EditorPage({ title, copy, children }) {
  return (
    <Page className="page-admin-workspace" footer={false}>
      <section className="container admin-workspace admin-workspace-editor">
        <header className="admin-workspace__heading">
          <div>
            <p className="section-label">Website editing</p>
            <h1>{title}</h1>
            <p>{copy}</p>
          </div>
        </header>
        {children}
      </section>
    </Page>
  );
}

export function NewsletterEditorPage() {
  return (
    <EditorPage copy="Share news and an optional image on the home page." title="Newsletter">
      <NewsletterForm />
    </EditorPage>
  );
}

export function HeaderMessagePage() {
  return (
    <EditorPage copy="Change the line of text at the very top of every page." title="Header message">
      <SiteSettingsForm />
    </EditorPage>
  );
}

export function AppearancePage() {
  const { homeHero, heroDefaults, getHero, heroLabel } = useSiteData();
  return (
    <EditorPage copy="Choose a page to change the big photo or video at the top of it." title="Page banners">
      <div className="admin-hero-tiles">
        <HomeHeroPreviewTile config={homeHero} />
        {Object.keys(heroDefaults).map((key) => (
          <HeroPreviewTile config={getHero(key, heroDefaults[key].desktopImage)} heroKey={key} key={key} label={heroLabel(key)} />
        ))}
      </div>
    </EditorPage>
  );
}
