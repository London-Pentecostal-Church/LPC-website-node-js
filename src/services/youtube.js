import { fetchLatestYouTubeVideo } from "./api.js";

const CHANNEL_FALLBACK = {
  kind: "channel",
  mode: "YouTube Channel",
  message: "Watch our services on YouTube",
  detail: "Explore worship, messages and recent services from our church family.",
};

function youtubeApiKey() {
  return (
    window.LPC_YOUTUBE_API_KEY ||
    localStorage.getItem("LPC_YOUTUBE_API_KEY") ||
    document.querySelector('meta[name="youtube-api-key"]')?.getAttribute("content")
  );
}

async function resolveChannelId(handle, apiKey) {
  const url = new URL("https://www.googleapis.com/youtube/v3/channels");
  url.search = new URLSearchParams({ part: "id", forHandle: handle.replace(/^@/, ""), key: apiKey });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Channel lookup failed");
  const channelId = (await response.json()).items?.[0]?.id;
  if (!channelId) throw new Error("Channel not found");
  return channelId;
}

async function findVideo(channelId, apiKey, mode) {
  const params = { part: "id,snippet", channelId, maxResults: "1", type: "video", key: apiKey };
  if (mode === "live") params.eventType = "live";
  else params.order = "date";
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.search = new URLSearchParams(params);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${mode} video lookup failed`);
  const item = (await response.json()).items?.[0];
  if (!item?.id?.videoId) return null;
  return {
    id: item.id.videoId,
    title: item.snippet?.title || "Watch on YouTube",
    thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url || "",
  };
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Finds what a channel preview should show: the server's cached latest video,
 * then (with a public API key) a live stream or the newest upload, else a
 * link to the channel. `isActive` stops work once the preview unmounts.
 */
export async function findChannelMedia(handle, channelUrl, isActive = () => true) {
  let video = await fetchLatestYouTubeVideo(handle, channelUrl);
  if (!video) {
    await wait(1200);
    if (!isActive()) return null;
    video = await fetchLatestYouTubeVideo(handle, channelUrl);
  }
  if (video) return { kind: "video", video, mode: video.mode || "Latest video" };

  const apiKey = youtubeApiKey();
  if (!apiKey) return CHANNEL_FALLBACK;
  try {
    const channelId = await resolveChannelId(handle, apiKey);
    const live = await findVideo(channelId, apiKey, "live");
    const latest = live || (await findVideo(channelId, apiKey, "latest"));
    if (!latest)
      return {
        ...CHANNEL_FALLBACK,
        message: "No public live stream or recent video was returned for this channel.",
        detail: "Open the branch channel to browse the full media collection.",
      };
    return { kind: "video", video: latest, mode: live ? "Live now" : "Latest video" };
  } catch {
    return {
      ...CHANNEL_FALLBACK,
      message: "Could not load dynamic YouTube media.",
      detail: "Open the branch channel to watch the latest public media.",
    };
  }
}

let playerApiPromise;
export function loadYouTubePlayerApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  playerApiPromise ||= new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.append(script);
  });
  return playerApiPromise;
}
