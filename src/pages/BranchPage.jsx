import { useParams } from "react-router";
import { useSiteData } from "../hooks/useSiteData.js";
import { getBranchMedia } from "../lib/branches.js";
import { ContentCard } from "../components/common/Cards.jsx";
import Icon from "../components/common/Icon.jsx";
import SocialIcon from "../components/common/SocialIcon.jsx";
import Page from "../components/layout/Page.jsx";
import YouTubePreview from "../components/media/YouTubePreview.jsx";
import SocialSection from "../components/sections/SocialSection.jsx";
import SubHero from "../components/sections/SubHero.jsx";
import NotFoundPage from "./NotFoundPage.jsx";

const BRANCH_ACTIVITIES = ["Sunday Worship", "Sunday School", "Youth Church", "Women in Christ", "Men in Christ", "Cell Prayer Meetings"];

function BranchMedia({ branch, source }) {
  if (source.youtubeHandle)
    return (
      <YouTubePreview
        autoplay="silent"
        channelUrl={source.youtubeUrl}
        handle={source.youtubeHandle}
        title={source.title}
        variant="hero"
      >
        <div className="youtube-player__status">
          <span className="youtube-play-mark">
            <Icon name="play" />
          </span>
          <h3>Loading {branch.churchName} media</h3>
          <p>Preparing the latest Live tab video.</p>
        </div>
      </YouTubePreview>
    );
  return (
    <div className="branch-hero-social">
      <img src={branch.image} alt={`${branch.churchName} church family`} />
      <div>
        <span className="youtube-play-mark">
          <SocialIcon name="Facebook" />
        </span>
        <h3>{branch.churchName} video channel launching soon</h3>
        <p>Stay in touch through Facebook for service updates, photos, and branch announcements.</p>
      </div>
    </div>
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
          ["Back to Branches", "#/branches", "btn--gold"],
          ["Contact LPC", "#/contact", "btn--outline"],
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
              <ContentCard title="Service Life">{branch.services || "Contact this branch for service times."}</ContentCard>
              <ContentCard title="Local Connection">
                A branch community for worship, friendship, pastoral care, and outreach.
              </ContentCard>
            </div>
          </div>
        </div>
      </section>
      <section className="section section--tight">
        <div className="container branch-details">
          {branch.address && <ContentCard title="Address">{branch.address}</ContentCard>}
          {branch.services && <ContentCard title="Service times">{branch.services}</ContentCard>}
          {branch.contact && <ContentCard title="Contact">{branch.contact}</ContentCard>}
        </div>
      </section>
      <SocialSection label={branch.churchName} source={source} />
    </Page>
  );
}
