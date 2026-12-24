import { useState } from "react";
import { Link, useParams } from "react-router";
import { ASSET_PLACEHOLDERS, DEFAULT_HOME_HERO } from "../../config/site.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { useUnsavedGuard } from "../../hooks/useUnsavedGuard.js";
import {
  focusPositionToNumber,
  heroImageFromForm,
  homeHeroFromForm,
  normalizeFitMode,
  scaleValueToNumber,
} from "../../lib/heroes.js";
import AssetPickerInput from "../../components/admin/AssetPickerInput.jsx";
import { FitSelector, FocusSelector, ScaleSelector } from "../../components/admin/FrameSelectors.jsx";
import HeroFrameFields from "../../components/admin/HeroFrameFields.jsx";
import { HeroPreviewTile, HomeHeroPreviewTile } from "../../components/admin/HeroPreviewTile.jsx";
import Page from "../../components/layout/Page.jsx";

function EditorShell({ title, copy, children }) {
  return (
    <Page footer={false}>
      <section className="section section--tight section--admin-hero">
        <div className="container admin-panel">
          <div className="admin-panel__header">
            <div>
              <h1 className="section-title">{title}</h1>
              <p className="section-copy">{copy}</p>
            </div>
            <Link className="btn btn--outline" to="/lpcadmin/appearance">
              ← All page banners
            </Link>
          </div>
          <div className="admin-editor-layout">{children}</div>
        </div>
      </section>
    </Page>
  );
}

/** Desktop and phone views of the hero being edited. `children` takes the device. */
function PreviewWorkspace({ children }) {
  const [device, setDevice] = useState("desktop");
  return (
    <section className="hero-preview-workspace" data-preview-device={device}>
      <div aria-label="Preview device" className="hero-preview-devices" role="group">
        {[["desktop", "Computer"], ["phone", "Phone"]].map(([value, label]) => (
          <button aria-pressed={device === value} key={value} onClick={() => setDevice(value)} type="button">
            {label}
          </button>
        ))}
      </div>
      <div className="hero-preview-stage">{children(device)}</div>
      <p>How it will look. Visitors see changes once you save.</p>
    </section>
  );
}

const signature = (values) => JSON.stringify(Object.values(values).map((value) => String(value).trim()));

/**
 * Form values with their saving state. Publishing keeps the editor open, and
 * edits made while it runs stay marked as unpublished.
 */
function useHeroDraft(initial) {
  const [values, setValues] = useState(initial);
  const [published, setPublished] = useState(() => signature(values));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function publish(action, submitted = values) {
    setSaving(true);
    setMessage("Saving banner…");
    try {
      setMessage(await action());
      setPublished(signature(submitted));
      return true;
    } catch (error) {
      setMessage(`Save failed: ${error.message || "Please try again."}`);
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    values,
    setValues,
    setField: (field, value) => setValues((current) => ({ ...current, [field]: value })),
    changed: signature(values) !== published,
    message,
    saving,
    publish,
  };
}

function SaveBar({ draft, children }) {
  useUnsavedGuard(draft.changed);
  return (
    <div className="admin-form__actions hero-editor-savebar">
      <strong>{draft.changed ? "Unsaved changes" : "All changes saved"}</strong>
      <button className="btn btn--gold" disabled={draft.saving} type="submit">
        Save banner
      </button>
      {children}
      <p aria-live="polite" className="admin-form__message" data-form-status="" role="status">
        {draft.message}
      </p>
    </div>
  );
}

const homeHeroValues = (hero) => ({
  video: hero.video || "",
  poster: hero.poster || "",
  focal: focusPositionToNumber(hero.focal || DEFAULT_HOME_HERO.focal),
  mobileFocal: focusPositionToNumber(hero.mobileFocal || DEFAULT_HOME_HERO.mobileFocal),
  scale: scaleValueToNumber(hero.scale || DEFAULT_HOME_HERO.scale),
  mobileScale: scaleValueToNumber(hero.mobileScale || DEFAULT_HOME_HERO.mobileScale),
  fit: normalizeFitMode(hero.fit || DEFAULT_HOME_HERO.fit),
  mobileFit: normalizeFitMode(hero.mobileFit || DEFAULT_HOME_HERO.mobileFit),
  label: hero.label || "",
  title: hero.title || "",
});

function HomeHeroEditor() {
  const { homeHero, saveHomeHero, resetHomeHero } = useSiteData();
  const draft = useHeroDraft(() => homeHeroValues(homeHero));
  const { values, setField } = draft;
  const set = (field) => (value) => setField(field, value);

  async function reset() {
    if (!window.confirm("Put back the original home page banner? This replaces the one visitors see now.")) return;
    const original = homeHeroValues(DEFAULT_HOME_HERO);
    if (await draft.publish(async () => (await resetHomeHero(), "Original home banner restored."), original)) draft.setValues(original);
  }

  return (
    <EditorShell
      copy="Choose the video or photo visitors see first."
      title="Home page banner"
    >
      <PreviewWorkspace>{(device) => <HomeHeroPreviewTile config={homeHeroFromForm(values)} device={device} large />}</PreviewWorkspace>
      <form
        className="admin-form"
        id="home-hero-form"
        onSubmit={(event) => {
          event.preventDefault();
          void draft.publish(async () => (await saveHomeHero(values), "Home banner saved."));
        }}
      >
        <div aria-label="Video" className="admin-choice-group" role="group">
          <strong>Video</strong>
          <AssetPickerInput name="video" onChange={set("video")} placeholder={ASSET_PLACEHOLDERS.homeVideo} type="video" value={values.video} />
          <span>Optional. Without a video, visitors see the photo.</span>
        </div>
        <div aria-label="Photo" className="admin-choice-group" role="group">
          <strong>Photo</strong>
          <AssetPickerInput name="poster" onChange={set("poster")} placeholder={ASSET_PLACEHOLDERS.homePoster} value={values.poster} />
          <span>Also shown while the video loads.</span>
        </div>
        <details className="banner-crop">
          <summary>Adjust how it is cropped</summary>
        <label>
          Computer: part to keep in view
          <FocusSelector name="focal" onChange={set("focal")} value={values.focal} />
        </label>
        <label>
          Phone: part to keep in view
          <FocusSelector name="mobileFocal" onChange={set("mobileFocal")} value={values.mobileFocal} />
        </label>
        <div className="admin-hero-card__grid">
          <label>
            Computer: zoom
            <ScaleSelector name="scale" onChange={set("scale")} value={values.scale} />
          </label>
          <label>
            Phone: zoom
            <ScaleSelector name="mobileScale" onChange={set("mobileScale")} value={values.mobileScale} />
          </label>
        </div>
        <div className="admin-hero-card__grid">
          <label>
            Computer: fit
            <FitSelector name="fit" onChange={set("fit")} value={values.fit} />
          </label>
          <label>
            Phone: fit
            <FitSelector name="mobileFit" onChange={set("mobileFit")} value={values.mobileFit} />
          </label>
        </div>
        </details>
        <label>
          Small label
          <input name="label" onChange={(event) => setField("label", event.currentTarget.value)} placeholder="Baptism Sunday" type="text" value={values.label} />
        </label>
        <label>
          Caption
          <input
            name="title"
            onChange={(event) => setField("title", event.currentTarget.value)}
            placeholder="Baptism, worship, prayer, and fellowship"
            type="text"
            value={values.title}
          />
        </label>
        <SaveBar draft={draft}>
          <button className="btn btn--outline" disabled={draft.saving} onClick={() => void reset()} type="button">
            Restore original
          </button>
          <Link className="btn btn--light" to="/home">
            View page
          </Link>
        </SaveBar>
      </form>
    </EditorShell>
  );
}

function PageHeroEditor({ heroKey }) {
  const { heroDefaults, getHero, heroLabel, saveHeroImage } = useSiteData();
  const defaults = heroDefaults[heroKey];
  const draft = useHeroDraft(() => {
    const config = getHero(heroKey, defaults.desktopImage);
    return {
      video: config.video || "",
      desktopImage: config.desktopImage || "",
      mobileImage: config.mobileImage || "",
      desktopFocal: focusPositionToNumber(config.desktopFocal),
      mobileFocal: focusPositionToNumber(config.mobileFocal),
      desktopScale: scaleValueToNumber(config.desktopScale),
      mobileScale: scaleValueToNumber(config.mobileScale),
      desktopFit: normalizeFitMode(config.desktopFit),
      mobileFit: normalizeFitMode(config.mobileFit),
    };
  });
  const { values, setField } = draft;
  const label = heroLabel(heroKey);

  function submit(event) {
    event.preventDefault();
    void draft.publish(async () => `${await saveHeroImage(heroKey, values)} banner saved.`);
  }

  return (
    <EditorShell copy={
        heroKey === "pastors"
          ? "This banner shows a portrait of everyone on the pastors list. Choose a video or photo to use that instead; clear both to return to the portraits."
          : "Choose the photo or video at the top of this page."
      } title={`${label} banner`}>
      <PreviewWorkspace>
        {(device) => <HeroPreviewTile config={heroImageFromForm(values, defaults)} device={device} heroKey={heroKey} label={label} large />}
      </PreviewWorkspace>
      <form className="admin-form" id="hero-image-editor-form" onSubmit={submit}>
        <HeroFrameFields heroKey={heroKey} onChange={setField} values={values} />
        <SaveBar draft={draft}>
          <Link className="btn btn--light" to={`/${heroKey}`}>
            View page
          </Link>
        </SaveBar>
      </form>
    </EditorShell>
  );
}

function HeroNotFound() {
  return (
    <Page>
      <section className="section section--tight section--admin-hero">
        <div className="container">
          <h1 className="section-title">That banner does not exist.</h1>
          <p style={{ marginTop: 24 }}>
            <Link className="btn btn--gold" to="/lpcadmin">
              Back to admin
            </Link>
          </p>
        </div>
      </section>
    </Page>
  );
}

export default function HeroEditorPage() {
  const { heroKey } = useParams();
  const { heroDefaults } = useSiteData();
  if (heroKey === "home") return <HomeHeroEditor />;
  if (!heroDefaults[heroKey]) return <HeroNotFound />;
  return <PageHeroEditor heroKey={heroKey} key={heroKey} />;
}
