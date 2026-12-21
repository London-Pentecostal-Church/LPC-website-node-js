import { useSiteData } from "../hooks/useSiteData.js";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";
import WatchHub from "../components/sections/WatchHub.jsx";

/** The Watch hero carries the pastor's thought, edited from the admin dashboard. */
function PastorThoughtCopy({ thought }) {
  const meta = [thought.author, thought.date].filter(Boolean).join(" - ");
  return (
    <>
      <span className="pastor-thought__body">{thought.body}</span>
      {meta && <span className="pastor-thought__meta">{meta}</span>}
    </>
  );
}

export default function WatchPage() {
  const { pastorThought } = useSiteData();
  return (
    <Page>
      <SubHero
        actions={[
          [pastorThought.ctaText, pastorThought.ctaHref, "btn--gold"],
          ["Plan Your Visit", "#/plan-your-visit", "btn--outline"],
        ]}
        copy={<PastorThoughtCopy thought={pastorThought} />}
        image="./assets/images/derived/watch-hero.jpg"
        label={pastorThought.kicker}
        pageKey="watch"
        title={pastorThought.title}
      />
      <WatchHub />
    </Page>
  );
}
