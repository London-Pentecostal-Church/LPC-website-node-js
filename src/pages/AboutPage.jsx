import { Link } from "react-router";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

export default function AboutPage() {
  return (
    <Page>
      <SubHero
        actions={[["Meet Our Team", "#/pastors", "btn--gold"]]}
        copy="Building a spiritual house for spiritual sacrifices across London and Essex."
        image="./assets/images/derived/branches-hero.jpg"
        label="About Us"
        pageKey="about"
        title="Welcome to London Pentecostal Church."
      />
      <section className="section section--tight section--about">
        <div className="container about-layout">
          <div className="about-copy">
            <p className="section-label">About Us</p>
            <h2 className="section-title">Welcome to London Pentecostal Church</h2>
            <p>
              Thank you for taking time to find out more about who we are. As a church we are all about knowing Jesus
              Christ and making Him known. Our desire is to spread the Word of God, so that we can transform our city,
              this nation and even the world.
            </p>
            <p>
              We are a community of people who are from all walks of life and who are at different stages in their
              relationships with God. LPC is a blend of new believers and established Christians. Most importantly we
              are a people hungry for more of God in our lives.
            </p>
            <p>
              If you are looking for a place to connect with God and to connect with His people, this is the place for
              you. We are looking forward to meeting you.
            </p>
            <p>
              <strong>
                With love and thanks,
                <br />
                Pr Sam John
                <br />
                Pastor and Founder
              </strong>
            </p>
          </div>
        </div>
      </section>
      <section className="section section--tight">
        <div className="container vision-grid">
          <article className="vision-card vision-card--teal">
            <h3>Our Vision</h3>
            <p>Building a spiritual house for spiritual sacrifices.</p>
            <Link to="/pastors">Meet Our Team</Link>
          </article>
          <article className="vision-card vision-card--gold">
            <h3>Our Mission</h3>
            <p>
              We are a community of people from all walks of life, growing together in relationship with God,
              welcoming new believers and established Christians, and seeking more of God in our lives.
            </p>
            <Link to="/contact">Contact Us</Link>
          </article>
        </div>
      </section>
    </Page>
  );
}
