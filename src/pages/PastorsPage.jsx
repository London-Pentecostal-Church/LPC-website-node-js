import { Link } from "react-router";
import { PASTORS_BANNER } from "../config/site.js";
import { useSiteData } from "../hooks/useSiteData.js";
import Icon from "../components/common/Icon.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

function Portrait({ person }) {
  return person.image ? (
    <img src={person.image} alt={person.name} />
  ) : (
    <div className="pastor-photo-empty">
      <Icon name="users" />
    </div>
  );
}

function SeniorPastor({ pastor }) {
  return (
    <section className="section pastors-lead" aria-labelledby="pastors-lead-name">
      <div className="container">
        <article className="pastors-lead__panel pastors-reveal">
          <div className="pastors-lead__copy">
            <h2 id="pastors-lead-name">{pastor.name}</h2>
            <p className="pastors-lead__role">{pastor.role}</p>
            <Link className="btn btn--navy" to="/about">
              Read the Welcome
            </Link>
          </div>
          <Portrait person={pastor} />
        </article>
      </div>
    </section>
  );
}

/** The profile link appears once an introduction has been written. */
function PastorCard({ pastor }) {
  return (
    <li className="pastors-card pastors-reveal">
      <div className="pastors-card__photo">
        <Portrait person={pastor} />
      </div>
      <h3>{pastor.name}</h3>
      <p>{pastor.role}</p>
      {pastor.intro?.trim() && (
        <Link aria-label={`Read about ${pastor.name}`} to={`/pastors/${encodeURIComponent(pastor.id)}`}>
          Read introduction
        </Link>
      )}
    </li>
  );
}

export default function PastorsPage() {
  const { pastors } = useSiteData();
  const [senior, ...associates] = pastors;
  return (
    <Page>
      <SubHero
        actions={[
          ["About LPC", "#/about", "btn--gold"],
          ["Contact Us", "#/contact", "btn--outline"],
        ]}
        copy="Meet the pastors and ministers serving the LPC family across every branch."
        image={PASTORS_BANNER}
        label="Meet Our Team"
        pageKey="pastors"
        title="Pastors and ministers serving LPC."
      />
      <div className="pastors">
        {senior && <SeniorPastor pastor={senior} />}
        {associates.length > 0 && (
          <section className="section pastors-team" aria-labelledby="pastors-team-title">
            <div className="container">
              <h2 className="pastors-team__title pastors-reveal" id="pastors-team-title">
                Serving <mark>together</mark> across every branch
              </h2>
              <ul className="pastors-team__grid">
                {associates.map((pastor) => (
                  <PastorCard key={pastor.id || pastor.name} pastor={pastor} />
                ))}
              </ul>
            </div>
          </section>
        )}
        <section className="section pastors-next">
          <div className="container">
            <aside className="ministries__cta pastors-reveal">
              <div>
                <h2>Would you like to talk or pray with someone?</h2>
                <p>Get in touch, or meet a pastor at your nearest branch.</p>
              </div>
              <div className="ministries__cta-actions">
                <Link className="btn btn--navy" to="/contact">
                  Contact Us
                </Link>
                <Link className="btn btn--light" to="/branches">
                  Find Your Branch
                </Link>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </Page>
  );
}
