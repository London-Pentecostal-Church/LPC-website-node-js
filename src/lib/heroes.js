import {
  DEFAULT_HOME_HERO,
  HOME_HERO_STORAGE_KEY,
  PAGE_HERO_DEFAULTS,
  PASTORS_BANNER,
  heroDefault,
} from "../config/site.js";

export const FIT_OPTIONS = [
  ["cover", "Fill frame - crop edges"],
  ["contain", "Fit whole image - no crop"],
  ["fill", "Stretch to frame"],
];

export function videoType(url) {
  const cleanUrl = String(url).split("?")[0].toLowerCase();
  if (cleanUrl.endsWith(".webm")) return "video/webm";
  if (cleanUrl.endsWith(".mov")) return "video/quicktime";
  return "video/mp4";
}

export function focusNumberToPosition(value) {
  const number = Math.min(9, Math.max(1, Number(value) || 5));
  return `center ${Math.round(((number - 1) / 8) * 100)}%`;
}

export function focusPositionToNumber(value) {
  const text = String(value || "").toLowerCase().trim();
  if (!text || text === "center") return 5;
  if (text.includes("top")) return 1;
  if (text.includes("bottom")) return 9;
  const percentMatch = text.match(/(\d+(?:\.\d+)?)%/);
  if (!percentMatch) return 5;
  const percent = Math.min(100, Math.max(0, Number(percentMatch[1]) || 50));
  return Math.min(9, Math.max(1, Math.round(percent / 12.5) + 1));
}

export function scaleNumberToValue(value) {
  const number = Math.min(9, Math.max(1, Number(value) || 5));
  return String(Number((0.8 + ((number - 1) / 8) * 0.45).toFixed(3)));
}

export function scaleValueToNumber(value) {
  const scale = Math.min(1.25, Math.max(0.8, Number(value) || 1));
  return Math.min(9, Math.max(1, Math.round(((scale - 0.8) / 0.45) * 8) + 1));
}

export function normalizeFitMode(value) {
  return ["cover", "contain", "fill"].includes(value) ? value : "cover";
}

/** The pastors hero shows live portraits until a different picture or video is chosen. */
export function usesPastorPortraits(key, hero) {
  return key === "pastors" && !hero.video && !hero.mobileImage && hero.desktopImage === PASTORS_BANNER;
}

/** Page heroes followed by one hero per saved branch. */
export function getHeroDefaults(branchCards) {
  const defaults = { ...PAGE_HERO_DEFAULTS };
  for (const branch of branchCards) defaults[branch.slug] = heroDefault(branch.image || "");
  return defaults;
}

export function heroLabel(key, branches = {}) {
  if (branches[key]) return branches[key].name;
  return key
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Saved hero values layered over the page or branch defaults. */
export function resolveHeroImage(key, fallbackImage, heroDefaults, savedHeroes) {
  const defaults = heroDefaults[key] || { ...heroDefault(fallbackImage), video: undefined };
  const configured = savedHeroes[key] || {};
  return {
    video: configured.video || defaults.video || "",
    desktopImage: configured.desktopImage || defaults.desktopImage || fallbackImage,
    mobileImage: configured.mobileImage || defaults.mobileImage || "",
    desktopFocal: configured.desktopFocal || defaults.desktopFocal || "center",
    mobileFocal: configured.mobileFocal || defaults.mobileFocal || configured.desktopFocal || "center",
    desktopScale: configured.desktopScale || defaults.desktopScale || "1",
    mobileScale: configured.mobileScale || defaults.mobileScale || configured.desktopScale || "1",
    desktopFit: configured.desktopFit || defaults.desktopFit || "cover",
    mobileFit: configured.mobileFit || defaults.mobileFit || configured.desktopFit || "cover",
  };
}

/** Home hero configuration: an override, then saved, then the browser copy, then defaults. */
export function resolveHomeHero(saved) {
  const configured =
    globalThis.LPC_HOME_HERO_CONFIG ||
    saved ||
    globalThis.localStorage?.getItem(HOME_HERO_STORAGE_KEY);
  if (!configured) return { ...DEFAULT_HOME_HERO };
  try {
    const parsed = typeof configured === "string" ? JSON.parse(configured) : configured;
    return { ...DEFAULT_HOME_HERO, ...parsed };
  } catch {
    return { ...DEFAULT_HOME_HERO };
  }
}

const text = (value) => String(value || "").trim();

/** Converts home-hero form values (1–9 scales) into saved configuration. */
export function homeHeroFromForm(values) {
  return {
    video: text(values.video),
    poster: text(values.poster) || DEFAULT_HOME_HERO.poster,
    focal: focusNumberToPosition(values.focal),
    mobileFocal: focusNumberToPosition(values.mobileFocal),
    scale: scaleNumberToValue(values.scale),
    mobileScale: scaleNumberToValue(values.mobileScale),
    fit: normalizeFitMode(text(values.fit)),
    mobileFit: normalizeFitMode(text(values.mobileFit)),
    label: text(values.label) || DEFAULT_HOME_HERO.label,
    title: text(values.title) || DEFAULT_HOME_HERO.title,
  };
}

/** Converts page-hero form values (1–9 scales) into saved configuration. */
export function heroImageFromForm(values, defaults) {
  return {
    video: text(values.video),
    desktopImage: text(values.desktopImage) || defaults.desktopImage,
    mobileImage: text(values.mobileImage),
    desktopFocal: focusNumberToPosition(values.desktopFocal),
    mobileFocal: focusNumberToPosition(values.mobileFocal),
    desktopScale: scaleNumberToValue(values.desktopScale),
    mobileScale: scaleNumberToValue(values.mobileScale),
    desktopFit: normalizeFitMode(text(values.desktopFit)),
    mobileFit: normalizeFitMode(text(values.mobileFit)),
  };
}
