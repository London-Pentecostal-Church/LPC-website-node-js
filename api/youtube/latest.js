// Vercel function for GET /api/youtube/latest. The Node server
// (preview-server.mjs) answers the same address on other hosts.
import { resolveLatestYouTubeVideo } from "../../worker/youtube.mjs";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("allow", "GET");
    return response.status(405).json({ error: "Method not allowed" });
  }
  try {
    const { searchParams } = new URL(request.url, "http://localhost");
    const video = await resolveLatestYouTubeVideo(searchParams.get("channelUrl"), searchParams.get("handle"));
    response.setHeader("cache-control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
    return response.status(200).json(video);
  } catch (error) {
    console.error("YouTube lookup failed:", error.message);
    response.setHeader("cache-control", "no-store");
    return response.status(502).json({ error: "Latest video unavailable" });
  }
}
