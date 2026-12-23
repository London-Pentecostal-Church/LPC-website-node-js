import { Link } from "react-router";
import { SENIOR_PASTOR } from "../config/site.js";
import { useSiteData } from "../hooks/useSiteData.js";
import PageImage from "../components/common/PageImage.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

function Arrow() {
  return (
    <svg className="about-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FactsSection() {
  const { branchCards, pastors } = useSiteData();
  const facts = [
    ["2001", "The year our story began"],
    [branchCards.length, "Churches across London and Essex"],
    ["3", "Sunday languages: English, Hindi and Malayalam"],
    [pastors.length, "Pastors and ministers serving you"],
  ].filter(([value]) => value);
  return (
    <section className="about-facts" aria-label="LPC at a glance">
      <dl className="container about-facts__grid">
        {facts.map(([value, label]) => (
          <div className="about-fact about-reveal" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function WelcomeLetter() {
  return (
    <section className="section about-letter">
      <div className="container about-letter__grid">
        <figure className="about-portrait about-reveal">
          <img src={SENIOR_PASTOR.image} alt={SENIOR_PASTOR.name} />
          <figcaption>
            <strong>{SENIOR_PASTOR.name}</strong>
            <span>Pastor and Founder</span>
          </figcaption>
        </figure>
        <div className="about-letter__copy about-reveal">
          <p className="section-label">A welcome from our pastor</p>
          <h2 className="about-letter__title">
            Knowing Jesus Christ. <mark>Making Him known.</mark>
          </h2>
          <p className="about-letter__lead">
            Thank you for taking time to find out more about who we are. As a church we are all about knowing Jesus
            Christ and making Him known. Our desire is to spread the Word of God, so that we can transform our city,
            this nation and even the world.
          </p>
          <p>
            We are a community of people who are from all walks of life and who are at different stages in their
            relationships with God. LPC is a blend of new believers and established Christians. Most importantly we are
            a people hungry for more of God in our lives.
          </p>
          <p>
            If you are looking for a place to connect with God and to connect with His people, this is the place for
            you. We are looking forward to meeting you.
          </p>
          <p className="about-letter__sign">
            With love and thanks,
            <strong>Pr Sam John</strong>
          </p>
        </div>
      </div>
    </section>
  );
}

function PurposeSection() {
  return (
    <section className="section about-purpose">
      <div className="container">
        <div className="section-heading">
          <p className="section-label">What drives us</p>
          <h2 className="section-title">Our vision and mission</h2>
        </div>
        <div className="about-bento">
          <figure className="about-tile about-tile--photo about-tile--listening about-reveal">
            <PageImage src="./assets/images/derived/about-listening.jpg" alt="A full hall listening to the preaching at LPC" loading="lazy" />
            <figcaption>A people hungry for more of God</figcaption>
          </figure>
          <article className="about-tile about-tile--vision about-reveal">
            <h3>Our Vision</h3>
            <p className="about-tile__statement">Building a spiritual house for spiritual sacrifices.</p>
            <Link className="about-link" to="/pastors">
              Meet Our Team <Arrow />
            </Link>
          </article>
          <article className="about-tile about-tile--mission about-reveal">
            <h3>Our Mission</h3>
            <p>
              We are a community of people from all walks of life, growing together in relationship with God, welcoming
              new believers and established Christians, and seeking more of God in our lives.
            </p>
            <Link className="about-link" to="/contact">
              Contact Us <Arrow />
            </Link>
          </article>
          <figure className="about-tile about-tile--photo about-tile--gathering about-reveal">
            <PageImage src="./assets/images/derived/about-gathering.jpg" alt="Church members standing together during a service" loading="lazy" />
            <figcaption>Growing together as one family</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

function FindYourPlace() {
  const { branchCards } = useSiteData();
  return (
    <section className="section about-join">
      <div className="container">
        <div className="about-join__panel about-reveal">
          <div className="about-join__intro">
            <h2>This is the place for you.</h2>
            <p>Choose a church near you, or let us help you plan your first Sunday.</p>
            <Link className="btn btn--navy" to="/plan-your-visit">
              Plan Your Visit
            </Link>
          </div>
          {branchCards.length > 0 && (
            <ul className="about-join__branches">
              {branchCards.map((branch) => (
                <li key={branch.slug}>
                  <Link to={`/branches/${branch.slug}`}>
                    {branch.logo && <img src={branch.logo} alt="" loading="lazy" />}
                    <span>{branch.name}</span>
                    <Arrow />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <Page>
      <SubHero
        actions={[
          ["Plan Your Visit", "#/plan-your-visit", "btn--gold"],
          ["Meet Our Team", "#/pastors", "btn--light"],
        ]}
        copy="Building a spiritual house for spiritual sacrifices across London and Essex."
        image="./assets/images/derived/branches-hero.jpg"
        label="About Us"
        pageKey="about"
        title="Welcome to London Pentecostal Church."
      />
      <FactsSection />
      <WelcomeLetter />
      <PurposeSection />
      <FindYourPlace />
    </Page>
  );
}
