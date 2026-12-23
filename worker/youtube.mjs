// Finds a channel's live stream or newest service. Shared by the Node server
// (preview-server.mjs), the hosted worker (worker/index.js) and the Vercel
// function (api/youtube/latest.js).

// YouTube may refuse its channel pages to hosting companies. Its public feeds
// are the backup, and need the channel ID. Add new branch channels here.
const CHANNEL_IDS = {
  "/c/londonpentecostalchurch": "UC2ZJonwQox-ryB3UWEFFAfw",
  "/@londonpentecostalchurch": "UC2ZJonwQox-ryB3UWEFFAfw",
  "/@basildonpentecostalchurch": "UC5DMwp_ZnKcF9GcYt0MjWLQ",
  "/@chelmsfordpentecostalchurch": "UCFyZ9olmUHPDDBqv5E90hpQ",
  "/@southlondonpentecostalchurch": "UCzvm1g8YGDAgTOvnbOFVnWw",
};

function decodeXml(value) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  return value.replace(/&(?:#(\d+)|(amp|lt|gt|quot|apos));/g, (_, code, name) =>
    code ? String.fromCodePoint(Number(code)) : named[name]);
}

/** Newest stream from the public feeds, else the newest upload, else null. */
export async function latestFromFeed(baseUrl) {
  const path = new URL(baseUrl).pathname;
  const channelId = CHANNEL_IDS[path.toLowerCase()] || path.match(/^\/channel\/(UC[\w-]{22})$/)?.[1];
  if (!channelId) return null;
  // The "UULV" playlist holds only a channel's live streams.
  for (const query of [`playlist_id=UULV${channelId.slice(2)}`, `channel_id=${channelId}`]) {
    const response = await fetch(`https://www.youtube.com/feeds/videos.xml?${query}`, {
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (!response?.ok) continue;
    const entry = (await response.text()).match(/<entry>[\s\S]*?<\/entry>/)?.[0] || "";
    const id = entry.match(/<yt:videoId>([\w-]+)</)?.[1];
    if (!id) continue;
    return {
      id,
      title: decodeXml(entry.match(/<title>([^<]*)</)?.[1] || "") || "Watch on YouTube",
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }
  return null;
}

const latestYouTubeCache=new Map();
export async function resolveLatestYouTubeVideo(channelUrl, handle) {
  const baseUrl = normalizeChannelUrl(channelUrl, handle);
  const cached=latestYouTubeCache.get(baseUrl);if(cached&&cached.expires>Date.now())return cached.video;
  try {
  const live = await findFirstVideo(`${baseUrl}/streams`, true).catch(()=>null);
  if (live) {const video={ ...live, mode: "Live now", channelUrl: baseUrl };latestYouTubeCache.set(baseUrl,{video,expires:Date.now()+300000});return video;}

  const latest = await findFirstVideo(`${baseUrl}/streams?view=0&sort=dd&flow=grid`, false);
  if (!latest) throw new Error("No latest video found on channel live page");
  const video={ ...latest, mode: "Latest video", channelUrl: baseUrl };latestYouTubeCache.set(baseUrl,{video,expires:Date.now()+300000});return video;
  }catch(error){
    const recent = await latestFromFeed(baseUrl).catch(()=>null);
    if (recent) {const video={ ...recent, mode: "Latest video", channelUrl: baseUrl };latestYouTubeCache.set(baseUrl,{video,expires:Date.now()+300000});return video;}
    if(cached&&Date.now()-cached.expires<3600000)return cached.video;throw error;
  }
}

export function normalizeChannelUrl(channelUrl, handle) {
  if (channelUrl) {
    const url = new URL(channelUrl);
    if(url.protocol!=='https:'||!['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)||url.username||url.password||url.port)throw Error('Invalid YouTube channel URL');
    if(!/^\/(?:@|(?:c|channel|user)\/)?[^/@]+(?:\/(?:videos|streams|live|featured))?\/?$/.test(url.pathname))throw Error('Use a channel URL');
    url.hostname='www.youtube.com';
    url.search = "";
    url.hash = "";
    url.pathname = url.pathname.replace(/\/(videos|streams|live|featured)\/?$/, "").replace(/\/$/, "");
    return url.toString().replace(/\/$/, "");
  }

  if (!handle) throw new Error("Missing channel URL or handle");
  return `https://www.youtube.com/${handle.startsWith("@") ? handle : `@${handle}`}`;
}

async function findFirstVideo(url, requireLive) {
  const html = await fetchYouTubeHtml(url);
  const videos = videosFromPage(html);
  if (videos.length) {
    const video = pickVideo(videos, requireLive);
    return video ? withOembedMetadata({ id: video.id, title: video.title, thumbnail: video.thumbnail }) : null;
  }
  const fallbackId = firstVideoIdFromHtml(html, requireLive);
  return fallbackId ? withOembedMetadata({ id: fallbackId }) : null;
}

/** The stream that is live now, or the newest one that has already been shown. */
export const pickVideo = (videos, requireLive) =>
  videos.find((video) => (requireLive ? video.live : !video.upcoming)) || null;

/** Every video on a channel page, in YouTube's order and in either page layout. */
export function videosFromPage(html) {
  const videos = [];
  collectVideos(extractYtInitialData(html), videos);
  return videos.filter((video) => /^[\w-]{11}$/.test(video.id || ""));
}

async function fetchYouTubeHtml(url) {
  const response = await fetch(url, {
    signal:AbortSignal.timeout(10000),
    headers: {
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36",
      "accept-language": "en-GB,en;q=0.9",
    },
  });

  if (!response.ok) throw new Error(`YouTube request failed: ${response.status}`);
  return response.text();
}

function extractYtInitialData(html) {
  const marker = "var ytInitialData = ";
  const start = html.indexOf(marker);
  if (start === -1) throw new Error("YouTube initial data not found");

  const jsonStart = start + marker.length;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = jsonStart; i < html.length; i += 1) {
    const char = html[i];
    if (inString) {
      escaped = char === "\\" && !escaped;
      if (char === "\"" && !escaped) inString = false;
      if (char !== "\\") escaped = false;
      continue;
    }

    if (char === "\"") inString = true;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0 && char === "}") return JSON.parse(html.slice(jsonStart, i + 1));
  }

  throw new Error("YouTube initial data was incomplete");
}

function collectVideos(value, output) {
  if (!value || typeof value !== "object") return;
  if (value.videoRenderer) output.push(fromVideoRenderer(value.videoRenderer));
  if (value.lockupViewModel?.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") output.push(fromLockup(value.lockupViewModel));
  for (const child of Object.values(value)) collectVideos(child, output);
}

function fromVideoRenderer(renderer) {
  return {
    id: renderer.videoId,
    title: textFromRuns(renderer.title),
    thumbnail: bestThumbnail(renderer.thumbnail),
    live: isLiveRenderer(renderer),
    upcoming: Boolean(renderer.upcomingEventData),
  };
}

/** YouTube's newer layout: the badge on the picture says live or upcoming. */
function fromLockup(lockup) {
  const image = lockup.contentImage?.thumbnailViewModel;
  const badges = (image?.overlays || [])
    .flatMap((overlay) => overlay.thumbnailBottomOverlayViewModel?.badges || [])
    .map((badge) => badge.thumbnailBadgeViewModel || {});
  return {
    id: lockup.contentId,
    title: lockup.metadata?.lockupMetadataViewModel?.title?.content || "",
    thumbnail: image?.image?.sources?.at(-1)?.url || "",
    live: badges.some((badge) => /_LIVE$/.test(badge.badgeStyle || "") || JSON.stringify(badge.icon || "").includes('"LIVE"')),
    upcoming: badges.some((badge) => /^upcoming$/i.test(badge.text || "")),
  };
}

function isLiveRenderer(renderer) {
  const text = JSON.stringify(renderer.thumbnailOverlays || renderer.badges || renderer).toLowerCase();
  return text.includes('"style":"live"') || text.includes('"text":"live"') || text.includes("watching now");
}

function textFromRuns(value) {
  if (!value) return "";
  if (value.simpleText) return value.simpleText;
  if (Array.isArray(value.runs)) return value.runs.map((run) => run.text || "").join("");
  return "";
}

function bestThumbnail(value) {
  const thumbnails = value?.thumbnails || [];
  return thumbnails.at(-1)?.url || thumbnails[0]?.url || "";
}

function firstVideoIdFromHtml(html, requireLive) {
  const ids = [...html.matchAll(/"videoId":"([^"]+)"/g)];
  const seen = new Set();

  for (const match of ids) {
    const id = match[1];
    if (seen.has(id)) continue;
    seen.add(id);

    if (!requireLive) return id;

    const start = Math.max(0, match.index - 2500);
    const end = Math.min(html.length, match.index + 2500);
    if (html.slice(start, end).toLowerCase().includes('"style":"live"')) return id;
  }

  return null;
}

async function withOembedMetadata(video) {
  try {
    const response = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${video.id}&format=json`,
    );
    if (!response.ok) return withDefaultThumbnail(video);
    const data = await response.json();
    return {
      id: video.id,
      title: data.title || video.title || "Watch on YouTube",
      thumbnail: data.thumbnail_url || video.thumbnail || `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
    };
  } catch (error) {
    return withDefaultThumbnail(video);
  }
}

function withDefaultThumbnail(video) {
  return {
    id: video.id,
    title: video.title || "Watch on YouTube",
    thumbnail: video.thumbnail || `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
  };
}
