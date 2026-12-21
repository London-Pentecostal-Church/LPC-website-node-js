import { Link } from "react-router";
import { useSiteData } from "../hooks/useSiteData.js";
import Icon from "../components/common/Icon.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

function PastorCard({ pastor }) {
  const profile = pastor.id ? `/pastors/${encodeURIComponent(pastor.id)}` : null;
  const photo = pastor.image ? (
    <img src={pastor.image} alt={pastor.name} />
  ) : (
    <div className="pastor-photo-empty">
      <Icon name="users" />
    </div>
  );
  return (
    <article className="team-card">
      {profile ? (
        <Link aria-label={`Read about ${pastor.name}`} to={profile}>
          {photo}
        </Link>
      ) : (
        photo
      )}
      <div>
        <h3>{profile ? <Link to={profile}>{pastor.name}</Link> : pastor.name}</h3>
        <p>{pastor.role}</p>
        {profile && <Link to={profile}>Read introduction</Link>}
      </div>
    </article>
  );
}

export default function PastorsPage() {
  const { pastors } = useSiteData();
  return (
    <Page>
      <SubHero
        actions={[
          ["About LPC", "#/about", "btn--gold"],
          ["Contact Us", "#/contact", "btn--outline"],
        ]}
        copy="Meet the pastors and ministers serving the LPC family across every branch."
        image="./assets/images/derived/pastors-hero.jpg"
        label="Meet Our Team"
        pageKey="pastors"
        title="Pastors and ministers serving LPC."
      />
      <section className="section section--tight section--team">
        <div className="container">
          <div className="section-heading">
            <p className="section-label">Our Leadership Team</p>
            <h2 className="section-title">Meet Our Team</h2>
          </div>
          <div className="team-grid">
            {pastors.map((pastor) => (
              <PastorCard key={pastor.id || pastor.name} pastor={pastor} />
            ))}
          </div>
        </div>
      </section>
    </Page>
  );
}
