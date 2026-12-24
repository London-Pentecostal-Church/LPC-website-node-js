import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import { CalendarEventDialog } from "../components/calendar/CalendarDialogs.jsx";
import AskPanel from "../components/experience/AskPanel.jsx";
import MiniPlayer from "../components/experience/MiniPlayer.jsx";
import VisitJourney from "../components/experience/VisitJourney.jsx";
import WelcomeTour from "../components/experience/WelcomeTour.jsx";
import { MEDIA_SOURCES } from "../config/site.js";
import { useSiteData } from "../hooks/useSiteData.js";
import { matchCalendarBranch } from "../lib/branches.js";
import { currentPosition } from "../lib/browser.js";
import { readDevice, readVisit, writeDevice } from "../lib/deviceStorage.js";
import { takeCarryOver } from "../lib/playback.js";
import { isTeamRoute } from "../lib/routes.js";
import { findChannelMedia } from "../services/youtube.js";
import { VisitorContext } from "./visitorContext.js";

/**
 * Visitor tools shared by the public pages: the remembered church, location,
 * visit plan, welcome tour, Ask LPC and mini player. The church and plan stay
 * in this browser; the location is only held in memory.
 */
export default function VisitorProvider({ children }) {
  const { branchCards, branchConfig } = useSiteData();
  const { pathname } = useLocation();
  const team = isTeamRoute(pathname);
  const [churchSlug, setChurchSlug] = useState(() => readDevice("church"));
  const [visit, setVisit] = useState(readVisit);
  const [here, setHere] = useState(null);
  const [panel, setPanel] = useState(null);
  const [asking, setAsking] = useState(false);
  const [event, setEvent] = useState(null);
  const [video, setVideo] = useState(null);

  useEffect(() => {
    document.body.classList.toggle("is-team-route", team);
    setPanel(null);
    if (team) setAsking(false);
    // A service being watched on the last page carries on in the corner.
    const playing = takeCarryOver();
    if (playing) setVideo((open) => open || playing);
  }, [pathname, team]);

  const matchBranch = useCallback(
    (location) => matchCalendarBranch(location, branchConfig.branches),
    [branchConfig.branches],
  );

  const actions = useMemo(
    () => ({
      setChurch(slug) {
        writeDevice("church", slug);
        setChurchSlug(slug);
      },
      saveVisit(plan) {
        writeDevice("visit", plan ? JSON.stringify(plan) : "");
        setVisit(plan);
      },
      async locate() {
        const position = await currentPosition();
        setHere(position);
        return position;
      },
      openJourney: (slug = "") => setPanel({ name: "journey", slug }),
      openTour: () => setPanel({ name: "tour" }),
      openAsk: () => setAsking(true),
      openEvent: setEvent,
      playVideo: setVideo,
      async playLatest() {
        const { youtubeHandle, youtubeUrl, title } = MEDIA_SOURCES.home;
        const media = await findChannelMedia(youtubeHandle, youtubeUrl);
        if (media?.kind !== "video") return false;
        setVideo({ id: media.video.id, title: media.video.title || title, start: 0 });
        return true;
      },
    }),
    [],
  );

  const value = useMemo(
    () => ({
      ...actions,
      here,
      visit,
      matchBranch,
      church: branchCards.find((branch) => branch.slug === churchSlug) || null,
    }),
    [actions, here, visit, matchBranch, branchCards, churchSlug],
  );
  const closePanel = () => setPanel(null);

  return (
    <VisitorContext.Provider value={value}>
      {children}
      {!team && <AskPanel onOpenChange={setAsking} open={asking} />}
      {panel?.name === "journey" && <VisitJourney onClose={closePanel} slug={panel.slug} />}
      {panel?.name === "tour" && <WelcomeTour onClose={closePanel} />}
      {event && <CalendarEventDialog event={event} onClose={() => setEvent(null)} />}
      {video && <MiniPlayer key={video.id} onClose={() => setVideo(null)} video={video} />}
    </VisitorContext.Provider>
  );
}
