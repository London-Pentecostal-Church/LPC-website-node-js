// Vercel function for GET /api/calendar/events. The Node server
// (preview-server.mjs) answers the same address on other hosts.
import { calendarEvents } from "../../worker/calendar.mjs";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("allow", "GET");
    return response.status(405).json({ error: "Method not allowed" });
  }
  try {
    const result = await calendarEvents(process.env.LPC_CALENDAR_ICS_URL || undefined);
    response.setHeader("cache-control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
    return response.status(200).json(result);
  } catch (error) {
    console.error("Calendar feed failed:", error.message);
    response.setHeader("cache-control", "no-store");
    return response.status(503).json({ error: "Calendar temporarily unavailable" });
  }
}
