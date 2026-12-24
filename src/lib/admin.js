const filled = (value) => Boolean(String(value || "").trim());
const missing = (record, fields) => fields.filter(([key]) => !filled(record[key])).map(([, label]) => label);

/** What a pastor profile still needs before it is ready for visitors. */
export const pastorProfileGaps = (person) =>
  missing(person, [["name", "Name"], ["role", "Role"], ["image", "Photo"], ["intro", "Introduction"]]);

/** What a branch still needs before someone can plan a visit. */
export const branchVisitGaps = (branch) => missing(branch, [["address", "Address"], ["services", "Service times"]]);

/** True when every word of the query appears somewhere in the values. */
export function matchesQuery(query, ...values) {
  const text = values.join(" ").toLowerCase();
  return String(query || "").toLowerCase().trim().split(/\s+/).every((term) => text.includes(term));
}

/** Content checks on the admin home page. */
export function publicationChecks(branches, people, newsletter) {
  return [
    {
      title: "Branch details",
      to: "/lpcadmin/branches",
      missing: branches.filter((branch) => branchVisitGaps(branch).length).map((branch) => branch.name),
      hint: "Address and service times",
    },
    {
      title: "Pastor profiles",
      to: "/lpcadmin/pastors",
      missing: people.filter((person) => !filled(person.image) || !filled(person.intro)).map((person) => person.name),
      hint: "Photo and introduction",
    },
    {
      title: "Home newsletter",
      to: "/lpcadmin/newsletter",
      missing: filled(newsletter.title) && filled(newsletter.body) ? [] : ["Add a heading and news"],
      hint: "Heading and news text",
    },
  ];
}

/** Admin tools as [path, title, description, extra search words]. */
export const ADMIN_TOOL_GROUPS = [
  {
    name: "People & schedules",
    tools: [
      ["users", "Users & access", "Profiles, accounts and permissions", "members roles login account"],
      ["volunteers", "Weekly planner", "Meetings and serving duties", "pastoral choir media schedule rota reports excel"],
      ["pastors", "Pastor profiles", "Photos and introductions", "pastors ministers biographies"],
      ["branches", "Church branches", "Locations, service times and contacts", "church address"],
    ],
  },
  {
    name: "Website & publishing",
    tools: [
      ["newsletter", "Newsletter", "Share news with the church family", "announcement home"],
      ["header", "Header message", "The line of text at the very top of every page", "slogan celebration top bar"],
      ["appearance", "Page banners", "The big photo or video at the top of each page", "hero appearance background crop desktop mobile images"],
      ["page-images", "Photos within pages", "Photos further down each page", "pictures images"],
      ["assets", "Media library", "Upload and reuse photos and videos", "assets"],
    ],
  },
];

/** The tool groups with only the tools that match the search. */
export function filterAdminTools(query) {
  return ADMIN_TOOL_GROUPS.map((group) => ({
    ...group,
    tools: group.tools.filter((tool) => matchesQuery(query, ...tool.slice(1))),
  })).filter((group) => group.tools.length);
}

/** Files matching the search and the chosen filter. */
export function filterMedia(files, query, filter = "all") {
  return files.filter(
    (file) =>
      matchesQuery(query, file.name) &&
      (filter !== "upload" || file.source === "upload") &&
      (filter !== "unprotected" || !file.protected) &&
      (filter !== "unused" || file.deletable),
  );
}

/** One page of a list; an out-of-range page number is brought back in range. */
export function pageWindow(items, page, size = 12) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const index = Math.max(0, Math.min(pages - 1, Math.floor(Number(page) || 0)));
  return { index, pages, start: index * size, items: items.slice(index * size, (index + 1) * size) };
}

export function formatFileSize(bytes) {
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.ceil((bytes || 0) / 1024)} KB`;
}

function normalizePath(value) {
  const path = String(value || "").replace(/^\.\//, "/").split(/[?#]/)[0];
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

/** The entries that use this file, each place listed once. */
export function matchingMediaReferences(path, entries) {
  const target = normalizePath(path);
  const found = new Map();
  for (const entry of entries)
    if (target && normalizePath(entry.path) === target) found.set(`${entry.label}|${entry.to}`, entry);
  return [...found.values()];
}

/** Everywhere the saved website settings use this file. */
export function savedMediaReferences(path, { homeHero, heroDefaults, getHero, heroLabel, branchCards, pastors, newsletter, pageImages }) {
  const entries = [];
  const add = (value, label, to) => value && entries.push({ path: value, label, to });
  for (const field of ["poster", "video"]) add(homeHero[field], `Home banner · ${field}`, "/lpcadmin/hero/home");
  for (const key of Object.keys(heroDefaults)) {
    const hero = getHero(key, heroDefaults[key].desktopImage);
    for (const [field, label] of [["desktopImage", "desktop image"], ["mobileImage", "mobile image"], ["video", "video"]])
      add(hero[field], `${heroLabel(key)} banner · ${label}`, `/lpcadmin/hero/${key}`);
  }
  for (const branch of branchCards)
    for (const [field, label] of [["image", "photo"], ["logo", "logo"]]) add(branch[field], `${branch.name} · ${label}`, "/lpcadmin/branches");
  for (const person of pastors)
    add(person.image, `${person.name} · profile photo`, person.id === "senior-pastor" ? "/pastors" : "/lpcadmin/pastors");
  add(newsletter.image, "Newsletter image", "/lpcadmin/newsletter");
  for (const [route, images] of Object.entries(pageImages))
    for (const value of Object.values(images)) add(value, `${heroLabel(route.slice(1))} · page content`, "/lpcadmin/page-images");
  return matchingMediaReferences(path, entries);
}
