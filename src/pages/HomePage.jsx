import { Link } from "react-router";
import { MEDIA_SOURCES } from "../config/site.js";
import { useSiteData } from "../hooks/useSiteData.js";
import { QuickItem } from "../components/common/Cards.jsx";
import PageImage from "../components/common/PageImage.jsx";
import { GoldGlitter } from "../components/common/Sweeps.jsx";
import Page from "../components/layout/Page.jsx";
import ChurchAtlas from "../components/experience/ChurchAtlas.jsx";
import BranchesSection from "../components/sections/BranchesSection.jsx";
import CalendarSection from "../components/sections/CalendarSection.jsx";
import HomeHero from "../components/sections/HomeHero.jsx";
import MediaSection from "../components/sections/MediaSection.jsx";
import NewsletterSection from "../components/sections/NewsletterSection.jsx";
import SocialSection from "../components/sections/SocialSection.jsx";

function LeadershipSection() {
  const { pastors } = useSiteData();
  return (
    <section className="section section--tight section--leadership">
      <div className="container">
        <div className="team-ribbon">
          <GoldGlitter shape="frame" />
          <div className="team-ribbon__intro">
            <p className="section-label">Our people</p>
            <h3>
              Here to serve.
              <br />
              Here for you.
            </h3>
            <p>Leadership serving the LPC family across every branch.</p>
            <Link className="btn btn--outline" to="/pastors">
              Meet the Team
            </Link>
          </div>
          <div className="team-ribbon__people">
            {pastors.map(({ name, role, id }) => (
              <Link className="team-person" key={id || name} to={id ? `/pastors/${encodeURIComponent(id)}` : "/pastors"}>
                <strong>{name}</strong>
                <span>{role}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="welcome-banner">
          <GoldGlitter shape="frame" />
          <div className="welcome-banner__copy">
            <p className="section-label">Your next step</p>
            <h3>
              Come as you are.
              <br />
              Find your place.
            </h3>
            <p>
              Wherever you are on your journey, there's a place for you at LPC. Visit a branch, meet the family, and
              grow in faith with us.
            </p>
          </div>
          <div className="welcome-banner__actions">
            <Link className="btn btn--gold" to="/branches">
              Find Your Nearest Branch
            </Link>
            <Link className="btn btn--light" to="/plan-your-visit">
              Plan Your Visit
            </Link>
          </div>
          <div className="welcome-banner__media">
            <PageImage src="./assets/images/derived/welcome-congregation.jpg" alt="The LPC church family gathered together outdoors" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <Page>
      <HomeHero />
      <section className="quick-strip">
        <div className="container">
          <div className="quick-strip__grid">
            <QuickItem icon="calendar" text="Find service details" title="Join us this Sunday" to="/plan-your-visit" />
            <QuickItem icon="marker" text="Across London & Essex" title="Find your church" to="/branches" />
            <QuickItem icon="users" text="Discover LPC Youth" title="The next generation" to="/youth" />
            <QuickItem icon="play" text="Watch online" title="Church, wherever you are" to="/watch" />
          </div>
        </div>
      </section>
      <CalendarSection />
      <NewsletterSection />
      <ChurchAtlas />
      <BranchesSection />
      <MediaSection source={MEDIA_SOURCES.home} />
      <SocialSection label="LPC" source={MEDIA_SOURCES.home} />
      <LeadershipSection />
    </Page>
  );
}
