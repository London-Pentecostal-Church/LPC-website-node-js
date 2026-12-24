import { DEFAULT_THEME, MEDIA_SOURCES } from "../config/site.js";

// Church offices often paste "📍 Location:" or "🕊️ Service & Meeting Times:" as
// the first line. The page already has those headings, and map searches need
// the address alone.
const withoutHeading = (text, heading) => String(text || "").replace(heading, "").trim();
const ADDRESS_HEADING = /^[^\p{L}\p{N}]*(?:location|address)\s*:\s*/iu;
const SERVICES_HEADING = /^[^\p{L}\p{N}]*(?:service|meeting)[^\n:]*times\s*:\s*/iu;

/** Saved branch configuration as display cards, in saved order. */
export function toBranchCards(config) {
  return Object.entries(config?.branches || {}).map(([slug, branch]) => ({
    ...branch,
    address: withoutHeading(branch.address, ADDRESS_HEADING),
    services: withoutHeading(branch.services, SERVICES_HEADING),
    slug,
    wordmark: [branch.name, "Pentecostal", "Church"],
    accent: "#f4bd3e",
    soft: "#f4f6fa",
  }));
}

export function findBranchForRoute(branchCards, pathname) {
  if (!pathname.startsWith("/branches/")) return undefined;
  const slug = pathname.slice("/branches/".length);
  return branchCards.find((branch) => branch.slug === slug);
}

/** Header colours and logo for a branch page, or the main church theme. */
export function branchTheme(branch) {
  if (!branch) return DEFAULT_THEME;
  return {
    logo: branch.logo,
    primary: branch.color,
    mid: `color-mix(in srgb, ${branch.color} 80%, #000)`,
    dark: `color-mix(in srgb, ${branch.color} 45%, #000)`,
    accent: branch.accent,
    soft: branch.soft,
  };
}

export function youtubeVideoId(value) {
  try {
    const url = new URL(value);
    let id = "";
    if (url.hostname === "youtu.be") id = url.pathname.slice(1);
    else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname))
      id = url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)/)?.[1];
    return /^[a-zA-Z0-9_-]{11}$/.test(id || "") ? id : "";
  } catch {
    return "";
  }
}

/** Media links for a branch: saved values win, then the built-in channel list. */
export function getBranchMedia(branch) {
  const fallback = MEDIA_SOURCES[branch.slug === "chadwell-heath" ? "home" : branch.slug] || {};
  const field = (key, old) => (Object.hasOwn(branch, key) ? branch[key] : old || "");
  const youtubeUrl = field("youtubeUrl", fallback.youtubeUrl);
  const social = (name) =>
    field(`${name.toLowerCase()}Url`, fallback.socials?.find((item) => item[0] === name)?.[1]);
  return {
    title: branch.churchName,
    watchTitle: `Watch ${branch.name} online`,
    youtubeUrl,
    videoUrl: branch.videoUrl || "",
    autoplay: branch.autoplay || "silent",
    youtubeHandle: fallback.youtubeHandle || "",
    socials: [
      ["Facebook", social("Facebook"), "News and events"],
      ["Instagram", social("Instagram"), "Church life"],
      ["YouTube", youtubeUrl, "Services and sermons"],
    ].filter((item) => item[1]),
  };
}

/**
 * What the branch editor's two YouTube boxes make visitors see:
 * "fixed" one chosen video, "latest" the live or newest service, "none" the
 * coming-soon scene, or a link that is no single video ("channel" or "invalid").
 */
export function branchVideoChoice({ youtubeUrl, videoUrl }) {
  const link = (videoUrl || "").trim();
  if (!link) return (youtubeUrl || "").trim() ? "latest" : "none";
  if (youtubeVideoId(link)) return "fixed";
  return /youtube\.com\/(@|c\/|channel\/|user\/)/i.test(link) ? "channel" : "invalid";
}

/** True once a branch has a channel or a video of its own to show. */
export const hasBranchVideo = (source) => Boolean(source.youtubeUrl || youtubeVideoId(source.videoUrl));

/**
 * Branches for the Watch page, each group in saved order. A branch moves from
 * "growing" to "ready" by itself once a channel or video is saved for it.
 */
export function watchGroups(branchCards) {
  const ready = branchCards.filter((branch) => hasBranchVideo(getBranchMedia(branch)));
  return { ready, growing: branchCards.filter((branch) => !ready.includes(branch)) };
}

/** Values shown in the branch editor, including inherited social links. */
export function getBranchEditorValues(slug, branch) {
  const media = getBranchMedia({ ...branch, slug });
  return {
    ...branch,
    ...media,
    facebookUrl: Object.hasOwn(branch, "facebookUrl")
      ? branch.facebookUrl
      : media.socials.find((item) => item[0] === "Facebook")?.[1] || "",
    instagramUrl: Object.hasOwn(branch, "instagramUrl")
      ? branch.instagramUrl
      : media.socials.find((item) => item[0] === "Instagram")?.[1] || "",
  };
}

export const BRANCH_TEXT_FIELDS = [
  "youtubeUrl", "videoUrl", "facebookUrl", "instagramUrl", "autoplay", "name",
  "churchName", "subtitle", "color", "logo", "image", "summary", "address",
  "services", "contact",
];

/** CSS custom properties that colour a Watch-page row for one branch. */
export function collectionThemeStyle(key, branchCards) {
  const branch = branchCards.find((item) => item.slug === (key === "home" ? "chadwell-heath" : key));
  const color = branch?.color || DEFAULT_THEME.primary;
  const palette = {
    color,
    mid: `color-mix(in srgb, ${color} 85%, #000)`,
    dark: `color-mix(in srgb, ${color} 55%, #000)`,
    accent: `color-mix(in srgb, ${color} 25%, #fff)`,
    soft: `color-mix(in srgb, ${color} 8%, #fff)`,
  };
  const style = {};
  for (const [name, value] of Object.entries(palette)) style[`--collection-${name}`] = value;
  style["--theme-primary"] = palette.color;
  style["--theme-mid"] = palette.mid;
  style["--theme-dark"] = palette.dark;
  style["--theme-accent"] = palette.accent;
  style["--theme-soft"] = palette.soft;
  return style;
}

/** Finds the branch a calendar event location most specifically names. */
export function matchCalendarBranch(location, branches) {
  const normalize = (value) =>
    String(value || "")
      .toLowerCase()
      .replace(/\b(lpc|pentecostal|church)\b/g, "")
      .replace(/[^a-z0-9]/g, "");
  const raw = String(location || "").toLowerCase();
  const normalized = normalize(location);
  return Object.entries(branches || {})
    .map(([slug, branch]) => ({
      branch: { ...branch, slug },
      score: Math.max(
        0,
        ...[branch.churchName, branch.name, branch.address].filter(Boolean).map((value) => {
          const town = normalize(value);
          if (raw.includes(value.toLowerCase())) return value.length + 100;
          return town.length >= 5 && normalized.includes(town) ? town.length : 0;
        }),
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .find((match) => match.score > 0)?.branch;
}

/** Tile colour and a readable text colour for it (WCAG relative luminance). */
export function calendarColors(branchColor) {
  const color = /^#[0-9a-f]{6}$/i.test(branchColor || "") ? branchColor : "#102539";
  const [r, g, b] = color
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const foreground = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#102539" : "#ffffff";
  return { color, foreground };
}

/**
 * Saved service lines as { service, time }. A line splits at its first spaced
 * dash, unless that dash sits inside a time range ("7:30 PM – 9:00 PM") or no
 * time follows it.
 */
export function parseServiceLines(services) {
  return String(services || "Service times to be confirmed.")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [, service, time] = line.match(/^(.*?)\s+[-–—]\s+(.*)$/) || [];
      return service && /\d/.test(time) && !/\d[:.]\d\d/.test(service) ? { service, time } : { service: line, time: "" };
    });
}
