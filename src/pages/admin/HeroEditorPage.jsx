import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ASSET_PLACEHOLDERS, DEFAULT_HOME_HERO } from "../../config/site.js";
import { useSiteData } from "../../hooks/useSiteData.js";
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
    <Page>
      <section className="section section--tight section--admin-hero">
        <div className="container admin-panel">
          <div className="admin-panel__header">
            <div>
              <p className="section-label">Hero Editor</p>
              <h1 className="section-title">{title}</h1>
              <p className="section-copy">{copy}</p>
            </div>
            <Link className="btn btn--outline" to="/lpcadmin">
              Back to previews
            </Link>
          </div>
          <div className="admin-editor-layout">{children}</div>
        </div>
      </section>
    </Page>
  );
}

function useFormValues(initial) {
  const [values, setValues] = useState(initial);
  const setField = (field, value) => setValues((current) => ({ ...current, [field]: value }));
  return [values, setField];
}

function HomeHeroEditor() {
  const { homeHero, saveHomeHero, resetHomeHero } = useSiteData();
  const navigate = useNavigate();
  const [values, setField] = useFormValues(() => ({
    video: homeHero.video || "",
    poster: homeHero.poster || "",
    focal: focusPositionToNumber(homeHero.focal || DEFAULT_HOME_HERO.focal),
    mobileFocal: focusPositionToNumber(homeHero.mobileFocal || DEFAULT_HOME_HERO.mobileFocal),
    scale: scaleValueToNumber(homeHero.scale || DEFAULT_HOME_HERO.scale),
    mobileScale: scaleValueToNumber(homeHero.mobileScale || DEFAULT_HOME_HERO.mobileScale),
    fit: normalizeFitMode(homeHero.fit || DEFAULT_HOME_HERO.fit),
    mobileFit: normalizeFitMode(homeHero.mobileFit || DEFAULT_HOME_HERO.mobileFit),
    label: homeHero.label || "",
    title: homeHero.title || "",
  }));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (field) => (value) => setField(field, value);

  async function save(action) {
    setSaving(true);
    setMessage("");
    try {
      await action();
      navigate("/lpcadmin");
    } catch (error) {
      setMessage(error.message || "Could not save the home hero.");
      setSaving(false);
    }
  }

  return (
    <EditorShell
      copy="Use a controlled video for the main homepage hero, with poster and focal settings."
      title="Home page video hero"
    >
      <HomeHeroPreviewTile config={homeHeroFromForm(values)} large />
      <form
        className="admin-form"
        id="home-hero-form"
        onSubmit={(event) => {
          event.preventDefault();
          void save(() => saveHomeHero(values));
        }}
      >
        <label>
          Video URL
          <AssetPickerInput name="video" onChange={set("video")} placeholder={ASSET_PLACEHOLDERS.homeVideo} type="video" value={values.video} />
          <span>
            Use a local site path like ./assets/videos/baptism-hero.mp4 or a direct online .mp4/.webm URL. Leave blank to
            use the poster image.
          </span>
        </label>
        <label>
          Poster Image URL
          <AssetPickerInput name="poster" onChange={set("poster")} placeholder={ASSET_PLACEHOLDERS.homePoster} value={values.poster} />
        </label>
        <label>
          Desktop Focus
          <FocusSelector name="focal" onChange={set("focal")} value={values.focal} />
        </label>
        <label>
          Mobile Focus
          <FocusSelector name="mobileFocal" onChange={set("mobileFocal")} value={values.mobileFocal} />
        </label>
        <div className="admin-hero-card__grid">
          <label>
            Desktop Size
            <ScaleSelector name="scale" onChange={set("scale")} value={values.scale} />
          </label>
          <label>
            Mobile Size
            <ScaleSelector name="mobileScale" onChange={set("mobileScale")} value={values.mobileScale} />
          </label>
        </div>
        <div className="admin-hero-card__grid">
          <label>
            Desktop Frame Fit
            <FitSelector name="fit" onChange={set("fit")} value={values.fit} />
          </label>
          <label>
            Mobile Frame Fit
            <FitSelector name="mobileFit" onChange={set("mobileFit")} value={values.mobileFit} />
          </label>
        </div>
        <label>
          Small Label
          <input name="label" onChange={(event) => setField("label", event.currentTarget.value)} placeholder="Baptism Sunday" type="text" value={values.label} />
        </label>
        <label>
          Hero Media Title
          <input
            name="title"
            onChange={(event) => setField("title", event.currentTarget.value)}
            placeholder="Baptism, worship, prayer, and fellowship"
            type="text"
            value={values.title}
          />
        </label>
        <div className="admin-form__actions">
          <button className="btn btn--gold" disabled={saving} type="submit">
            Save Hero
          </button>
          <button className="btn btn--outline" disabled={saving} onClick={() => void save(resetHomeHero)} type="button">
            Reset
          </button>
          <Link className="btn btn--light" to="/home">
            View Home
          </Link>
        </div>
        {message && (
          <p className="admin-form__message" role="alert">
            {message}
          </p>
        )}
      </form>
    </EditorShell>
  );
}

function PageHeroEditor({ heroKey }) {
  const { heroDefaults, getHero, heroLabel, saveHeroImage } = useSiteData();
  const navigate = useNavigate();
  const defaults = heroDefaults[heroKey];
  const [values, setField] = useFormValues(() => {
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
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const returnTimer = useRef(0);
  useEffect(() => () => clearTimeout(returnTimer.current), []);
  const label = heroLabel(heroKey);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("Saving hero...");
    try {
      const savedLabel = await saveHeroImage(heroKey, values);
      setMessage(`${savedLabel} hero saved successfully. Returning to admin...`);
      returnTimer.current = setTimeout(() => navigate("/lpcadmin"), 900);
    } catch (error) {
      setMessage(`Save failed: ${error.message || "Please try again."}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <EditorShell copy="Update the video or image for this page. Leave video blank to use image mode." title={`${label} hero`}>
      <HeroPreviewTile config={heroImageFromForm(values, defaults)} heroKey={heroKey} label={label} large />
      <form className="admin-form" id="hero-image-editor-form" onSubmit={submit}>
        <HeroFrameFields heroKey={heroKey} onChange={setField} values={values} />
        <div className="admin-form__actions">
          <button className="btn btn--gold" disabled={saving} type="submit">
            Save Hero
          </button>
          <Link className="btn btn--light" to="/lpcadmin">
            Cancel
          </Link>
          <p aria-live="polite" className="admin-form__message" data-form-status role="status">
            {message}
          </p>
        </div>
      </form>
    </EditorShell>
  );
}

function HeroNotFound() {
  return (
    <Page>
      <section className="section section--tight section--admin-hero">
        <div className="container">
          <p className="section-label">Hero Editor</p>
          <h1 className="section-title">Hero component not found.</h1>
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
  return <PageHeroEditor heroKey={heroKey} />;
}
