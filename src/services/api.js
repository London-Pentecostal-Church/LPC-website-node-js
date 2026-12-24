// All browser calls to the website API live here, so components never build
// requests themselves. Endpoints match preview-server.mjs and worker/index.js.

const JSON_HEADERS = { "content-type": "application/json" };

function isJson(response) {
  return response.headers.get("content-type")?.includes("application/json");
}

async function readJson(response, invalidMessage = "The server returned an invalid response.") {
  try {
    return await response.json();
  } catch {
    throw new Error(invalidMessage);
  }
}

function postJson(path, body) {
  return fetch(path, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) });
}

/** Saved configuration from the API, falling back to the packaged JSON file. */
async function loadConfiguration(name) {
  try {
    const response = await fetch(`/api/${name}?ts=${Date.now()}`, { cache: "no-store" });
    if (response.ok && isJson(response)) return response;
  } catch {
    /* The published site can use its static configuration. */
  }
  return fetch(`./assets/data/${name}.json`, { cache: "no-cache" });
}

/** Loads a configuration file, or returns null when it is unavailable. */
export async function fetchConfiguration(name) {
  try {
    const response = await loadConfiguration(name);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

async function saveConfiguration(name, config, failureMessage) {
  const response = await postJson(`/api/${name}`, config);
  if (!response.ok) throw new Error(failureMessage);
  return response.json();
}

export const saveHomeHero = (config) =>
  saveConfiguration("home-hero", config, "Could not save the homepage. Please sign in again and retry.");
export const saveHeroImages = (config) =>
  saveConfiguration("hero-images", config, "Could not save hero images");
/** The newsletter is kept in the former pastor's-thought record. */
export const saveNewsletter = (config) => saveConfiguration("pastor-thought", config, "Could not publish the newsletter. Please sign in again and retry.");
export const saveSiteSettings = (config) =>
  saveConfiguration("site-settings", config, "Could not save site settings");

export async function fetchPageImages() {
  try {
    const response = await fetch("/api/page-images", { cache: "no-store" });
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

export async function savePageImages(config) {
  const response = await postJson("/api/page-images", config);
  if (!isJson(response)) throw new Error("Page image service is unavailable.");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Save failed");
  return data;
}

export async function savePastors(people) {
  const response = await postJson("/api/pastors", { people });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Could not save. Please sign in again and retry.");
  return result;
}

export async function saveImageFraming(path, frame) {
  const response = await postJson("/api/image-framing", { [path]: frame });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Could not save framing");
  return result;
}

// Website administrator session

export async function fetchAdminSession() {
  try {
    const response = await fetch(`/api/admin/session?ts=${Date.now()}`, { cache: "no-store" });
    return response.ok ? await response.json() : { authenticated: false };
  } catch {
    return { authenticated: false };
  }
}

export async function loginAdmin(credentials) {
  const response = await postJson("/api/admin/login", credentials);
  if (!response.ok) {
    const failure = await response.json().catch(() => ({}));
    throw new Error(
      response.status === 401
        ? "Website admin username or password is incorrect. Use the separate website admin credentials. If forgotten, open the recovery guidance above."
        : failure.error || "Unable to sign in. Please try again.",
    );
  }
  return response.json();
}

/** The volunteer/admin actor shared with the weekly planner, or null. */
export async function fetchTeamSession() {
  const response = await fetch("/api/volunteers/session", { cache: "no-store" });
  return response.ok ? response.json() : null;
}

// Branches (saved with an optimistic-concurrency revision)

export async function fetchBranches() {
  const response = await fetch(`/api/branches?ts=${Date.now()}`, { cache: "no-store" });
  if (!response.ok || !isJson(response)) throw new Error("Saved branch data could not be loaded.");
  const config = await response.json();
  const revision = response.headers.get("x-config-revision");
  if (!revision) throw new Error("Please reload to use the latest admin version.");
  return { config, revision };
}

/** The branch details packaged with the site, for hosts without the website server. */
export async function fetchPackagedBranches() {
  const response = await fetch("./assets/data/branches.json", { cache: "no-cache" });
  if (!response.ok || !isJson(response)) throw new Error("Packaged branch data could not be loaded.");
  return response.json();
}

export async function saveBranches(branches, baseRevision, failureMessage = "Could not save branches") {
  const response = await postJson("/api/branches", { branches, baseRevision });
  const config = await response.json();
  if (!response.ok) throw new Error(config.error || failureMessage);
  const revision = response.headers.get("x-config-revision");
  if (!revision) throw new Error("Branches were saved without a revision. Reload before editing again.");
  return { config, revision };
}

export async function fetchBranchRecovery() {
  const response = await fetch("/api/admin/branches/recovery", { cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not read backups.");
  if (!Array.isArray(data.changes) || !data.branches || !data.baseRevision)
    throw new Error("Branch recovery data is incomplete.");
  return data;
}

// Media library

export async function fetchAssets() {
  const response = await fetch(`/api/assets?ts=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Asset list unavailable");
  return response.json();
}

export async function setAssetProtection(path, protectedValue) {
  if (!path) throw new Error("Choose an asset first.");
  const response = await postJson("/api/assets/protection", { path, protected: protectedValue });
  const payload = await readJson(response, "The asset service returned an invalid response.");
  if (!response.ok) throw new Error(payload.error || "Protection update failed.");
  return payload;
}

export async function deleteAsset(path) {
  if (!path) throw new Error("Choose an asset first.");
  const response = await postJson("/api/assets/delete", { path });
  const payload = await readJson(response, "The asset service returned an invalid response.");
  if (!response.ok) throw new Error(payload.error || "Delete failed.");
  return payload;
}

export async function uploadAsset(file, type) {
  const form = new FormData();
  form.append("file", file);
  form.append("type", type);
  const response = await fetch("/api/assets/upload", { method: "POST", body: form });
  const payload = await readJson(response, "The asset service returned an invalid response.");
  if (response.status === 401) throw new Error("Please sign in again before uploading.");
  if (!response.ok) throw new Error(payload.error || "Upload failed");
  if (!payload.path) throw new Error("The upload response did not include a file path.");
  return payload;
}

// Public features

async function requestCalendarEvents() {
  const response = await fetch("/api/calendar/events");
  if (!response.ok) throw new Error("Calendar unavailable");
  const data = await response.json();
  return Array.isArray(data.events) ? data.events : [];
}

let calendarFeed = null;

/**
 * Upcoming events. One request serves the calendar and the search; results are
 * reused for two minutes and a failed request is never kept.
 */
export function fetchCalendarEvents() {
  if (calendarFeed && Date.now() - calendarFeed.at < 120000) return calendarFeed.events;
  const feed = { at: Date.now(), events: requestCalendarEvents() };
  calendarFeed = feed;
  feed.events.catch(() => {
    if (calendarFeed === feed) calendarFeed = null;
  });
  return feed.events;
}

export async function fetchLatestYouTubeVideo(handle, channelUrl) {
  try {
    const url = new URL("/api/youtube/latest", window.location.origin);
    url.search = new URLSearchParams({ handle, channelUrl });
    const response = await fetch(url);
    if (!response.ok) return null;
    const video = await response.json();
    return video?.id ? video : null;
  } catch {
    return null;
  }
}

export async function sendContactMessage(values) {
  const response = await postJson("/api/contact", values);
  const data = await response.json();
  if (!response.ok || !data.sent) throw new Error(data.error || "Your message could not be sent.");
  return data;
}
