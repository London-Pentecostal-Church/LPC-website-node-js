import { useSiteData } from "../hooks/useSiteData.js";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";
import WatchHub from "../components/sections/WatchHub.jsx";

/** The weekly thought, edited from the admin dashboard. */
function PastorThought({ thought }) {
  const paragraphs = thought.body.split(/\n\s*\n/).filter((text) => text.trim());
  const meta = [thought.author, thought.date].filter(Boolean).join(" - ");
  // The saved button often points at this page, where it would do nothing.
  const showLink = thought.ctaText && thought.ctaHref && thought.ctaHref.replace(/^#/, "") !== "/watch";
  return (
    <section className="section watch-thought" aria-labelledby="watch-thought-title">
      <div className="container watch-thought__grid">
        <header className="watch-reveal">
          <p className="watch-thought__kicker">{thought.kicker}</p>
          <h2 id="watch-thought-title">{thought.title}</h2>
        </header>
        <div className="watch-thought__body watch-reveal">
          {paragraphs.map((text) => (
            <p key={text}>{text.trim()}</p>
          ))}
          {meta && <p className="watch-thought__meta">{meta}</p>}
          {showLink && (
            <a className="btn btn--navy" href={thought.ctaHref}>
              {thought.ctaText}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

export default function WatchPage() {
  const { pastorThought } = useSiteData();
  return (
    <Page>
      <SubHero
        actions={[
          ["Plan Your Visit", "#/plan-your-visit", "btn--gold"],
          ["Find Your Branch", "#/branches", "btn--outline"],
        ]}
        copy="Watch services and sermons from our branches online, then come and join us in person."
        image="./assets/images/derived/watch-camera.jpg"
        label="Watch"
        pageKey="watch"
        title="Worship with us, wherever you are."
      />
      <WatchHub />
      <PastorThought thought={pastorThought} />
    </Page>
  );
}
