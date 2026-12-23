import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_HOME_HERO,
  DEFAULT_PASTOR_THOUGHT,
  DEFAULT_SITE_SETTINGS,
  HOME_HERO_STORAGE_KEY,
  SEED_PASTOR_CONFIG,
} from "../config/site.js";
import { toBranchCards } from "../lib/branches.js";
import { signOut } from "../lib/teamAuth.js";
import {
  getHeroDefaults,
  heroImageFromForm,
  heroLabel,
  homeHeroFromForm,
  resolveHeroImage,
  resolveHomeHero,
} from "../lib/heroes.js";
import { pastorsFromConfig } from "../lib/pastors.js";
import * as api from "../services/api.js";
import { SiteDataContext } from "./siteDataContext.js";

const text = (value) => String(value || "").trim();

async function loadBranchState() {
  try {
    const { config, revision } = await api.fetchBranches();
    return { branchConfig: config, branchRevision: revision, branchLoadError: "" };
  } catch (error) {
    // Visitors still see the packaged branches. The error stays set and the
    // revision empty, so admins cannot save over newer details by mistake.
    const packaged = await api.fetchPackagedBranches().catch(() => null);
    return { branchConfig: packaged || { branches: {} }, branchRevision: "", branchLoadError: error.message };
  }
}

async function loadSiteData() {
  const [homeHero, heroImages, pastorThought, siteSettings, adminSession, pastorConfig, branches, pageImages, imageFraming] =
    await Promise.all([
      api.fetchConfiguration("home-hero"),
      api.fetchConfiguration("hero-images"),
      api.fetchConfiguration("pastor-thought"),
      api.fetchConfiguration("site-settings"),
      api.fetchAdminSession(),
      api.fetchConfiguration("pastors"),
      loadBranchState(),
      api.fetchPageImages(),
      api.fetchConfiguration("image-framing"),
    ]);
  if (homeHero) localStorage.setItem(HOME_HERO_STORAGE_KEY, JSON.stringify(homeHero));
  return {
    homeHero,
    heroImages: heroImages || {},
    pastorThought,
    siteSettings,
    adminSession,
    pastorConfig: pastorConfig || SEED_PASTOR_CONFIG,
    ...branches,
    pageImages,
    imageFraming: imageFraming || {},
  };
}

export default function SiteDataProvider({ children }) {
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    loadSiteData().then(
      (loaded) => {
        if (!active) return;
        setData(loaded);
        setStatus("ready");
      },
      (loadError) => {
        if (!active) return;
        setError(loadError.message || "Unable to load the website.");
        setStatus("error");
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const update = useCallback((changes) => setData((current) => ({ ...current, ...changes })), []);

  const derived = useMemo(() => {
    if (!data) return null;
    const branchCards = toBranchCards(data.branchConfig);
    const heroDefaults = getHeroDefaults(branchCards);
    return {
      branchCards,
      heroDefaults,
      pastors: pastorsFromConfig(data.pastorConfig),
      homeHero: resolveHomeHero(data.homeHero),
      pastorThought: { ...DEFAULT_PASTOR_THOUGHT, ...(data.pastorThought || {}) },
      siteSettings: { ...DEFAULT_SITE_SETTINGS, ...(data.siteSettings || {}) },
      isAdmin: Boolean(data.adminSession?.authenticated),
      getHero: (key, fallbackImage) => resolveHeroImage(key, fallbackImage, heroDefaults, data.heroImages),
      heroLabel: (key) => heroLabel(key, data.branchConfig.branches),
    };
  }, [data]);

  const actions = useMemo(
    () => ({
      async loginAdmin(credentials) {
        const adminSession = await api.loginAdmin(credentials);
        const heroImages = await api.fetchConfiguration("hero-images");
        update({ adminSession, ...(heroImages ? { heroImages } : {}) });
      },
      logoutAdmin: signOut,

      async saveHomeHero(values) {
        const homeHero = await api.saveHomeHero(homeHeroFromForm(values));
        localStorage.removeItem(HOME_HERO_STORAGE_KEY);
        update({ homeHero });
      },
      async resetHomeHero() {
        const homeHero = await api.saveHomeHero({ ...DEFAULT_HOME_HERO });
        localStorage.removeItem(HOME_HERO_STORAGE_KEY);
        update({ homeHero });
      },
      async saveHeroImage(key, values) {
        const defaults = derived?.heroDefaults[key];
        if (!defaults) throw new Error("This hero is not available.");
        const heroImages = await api.saveHeroImages({ [key]: heroImageFromForm(values, defaults) });
        update({ heroImages });
        return derived.heroLabel(key);
      },
      async savePageImages(updates) {
        const config = structuredClone(data.pageImages);
        for (const { page, original, image } of updates) {
          config[page] ||= {};
          config[page][original] = text(image);
        }
        update({ pageImages: await api.savePageImages(config) });
      },
      async savePastors(people) {
        update({ pastorConfig: await api.savePastors(people) });
      },
      async savePastorThought(values) {
        const field = (name) => text(values[name]) || DEFAULT_PASTOR_THOUGHT[name];
        const pastorThought = await api.savePastorThought({
          kicker: field("kicker"),
          title: field("title"),
          body: field("body"),
          author: field("author"),
          date: text(values.date),
          ctaText: field("ctaText"),
          ctaHref: field("ctaHref"),
        });
        update({ pastorThought });
      },
      async saveSiteSettings(values) {
        const siteSettings = await api.saveSiteSettings({
          topbarSlogan: text(values.topbarSlogan) || DEFAULT_SITE_SETTINGS.topbarSlogan,
        });
        update({ siteSettings });
      },
      async saveBranches(branches, baseRevision) {
        const result = await api.saveBranches(branches, baseRevision);
        update({ branchConfig: result.config, branchRevision: result.revision, branchLoadError: "" });
        return { config: structuredClone(result.config), revision: result.revision };
      },
      async recoverBranchDetails(recovery) {
        const result = await api.saveBranches(recovery.branches, recovery.baseRevision, "Could not recover branch details.");
        update({ branchConfig: result.config, branchRevision: result.revision, branchLoadError: "" });
        return { config: structuredClone(result.config), revision: result.revision };
      },
      async saveImageFraming(path, frame) {
        update({ imageFraming: await api.saveImageFraming(path, frame) });
      },
    }),
    [data, derived, update],
  );

  const value = useMemo(
    () => ({ status, error, ...(data || {}), ...(derived || {}), ...actions }),
    [status, error, data, derived, actions],
  );

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}
