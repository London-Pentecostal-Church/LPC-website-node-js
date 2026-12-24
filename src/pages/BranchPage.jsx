import { Link, useParams } from "react-router";
import { useSiteData } from "../hooks/useSiteData.js";
import { mapsUrl } from "../lib/browser.js";
import { getBranchMedia, parseServiceLines } from "../lib/branches.js";
import { ContentCard } from "../components/common/Cards.jsx";
import Icon from "../components/common/Icon.jsx";
import Page from "../components/layout/Page.jsx";
import BranchPlayer from "../components/media/BranchPlayer.jsx";
import SocialSection from "../components/sections/SocialSection.jsx";
import SubHero from "../components/sections/SubHero.jsx";
import NotFoundPage from "./NotFoundPage.jsx";

const BRANCH_ACTIVITIES = ["Sunday Worship", "Sunday School", "Youth Church", "Women in Christ", "Men in Christ", "Cell Prayer Meetings"];

function BranchMedia({ branch, source }) {
  return (
    <BranchPlayer branch={branch} source={source} variant="hero">
      <div className="youtube-player__status">
        <span className="youtube-play-mark">
          <Icon name="play" />
        </span>
        <h3>Loading {branch.churchName} media</h3>
        <p>Finding the latest service.</p>
      </div>
    </BranchPlayer>
  );
}

function ServiceTimes({ services }) {
  return (
    <article className="content-card branch-times">
      <h3>Service times</h3>
      {services ? (
        <ul>
          {parseServiceLines(services).map(({ service, time }, index) => (
            <li className={service.endsWith(":") ? "is-heading" : undefined} key={index}>
              <span>{service}</span>
              {time && <strong>{time}</strong>}
            </li>
          ))}
        </ul>
      ) : (
        <p>
          Times are being confirmed. <Link to="/contact">Contact us</Link> and we will let you know.
        </p>
      )}
    </article>
  );
}

/** Landing page for one branch, themed in the branch colour by SiteLayout. */
export default function BranchPage() {
  const { slug } = useParams();
  const { branchCards } = useSiteData();
  const branch = branchCards.find((item) => item.slug === slug);
  if (!branch) return <NotFoundPage />;
  const source = getBranchMedia(branch);

  return (
    <Page>
      <SubHero
        actions={[
          ...(branch.address ? [["Get Directions", mapsUrl(branch.address), "btn--gold"]] : []),
          ["Plan Your Visit", "#/plan-your-visit", branch.address ? "btn--outline" : "btn--gold"],
          ["All Branches", "#/branches", "btn--outline"],
        ]}
        copy={branch.summary}
        image={branch.image}
        label={branch.churchName}
        pageKey={branch.slug}
        title={branch.churchName}
      />
      <section className="section section--tight section--swoosh">
        <div className="container branch-engagement">
          <article className="branch-engagement__media">
            <BranchMedia branch={branch} source={source} />
            <div className="branch-engagement__panel">
              <h3>We Are a Full Church Family</h3>
              <ul>
                {BRANCH_ACTIVITIES.map((activity) => (
                  <li key={activity}>{activity}</li>
                ))}
              </ul>
            </div>
          </article>
          <div className="branch-engagement__content">
            <article className="content-card content-card--feature">
              <p className="section-label">What To Expect</p>
              <h3>Warm welcome, worship, prayer, and branch family life.</h3>
              <p>{branch.summary}</p>
              <p style={{ marginTop: 14 }}>
                Every LPC branch carries the same worship culture, biblical teaching, and family heart while serving its
                local community faithfully.
              </p>
            </article>
            <div className="branch-engagement__cards">
              <ServiceTimes services={branch.services} />
              {branch.address && (
                <article className="content-card branch-where">
                  <h3>Where we meet</h3>
                  <address>{branch.address}</address>
                  <a href={mapsUrl(branch.address)} rel="noopener" target="_blank">
                    Open in Google Maps
                  </a>
                </article>
              )}
              {branch.contact && <ContentCard title="Contact">{branch.contact}</ContentCard>}
              <ContentCard title="Local Connection">
                A branch community for worship, friendship, pastoral care, and outreach.
              </ContentCard>
            </div>
          </div>
        </div>
      </section>
      <SocialSection label={branch.churchName} source={source} />
    </Page>
  );
}
