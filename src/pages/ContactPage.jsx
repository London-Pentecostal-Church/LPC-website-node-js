import { Link } from "react-router";
import PageImage from "../components/common/PageImage.jsx";
import SocialIcon from "../components/common/SocialIcon.jsx";
import ContactForm from "../components/forms/ContactForm.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";
import { MEDIA_SOURCES } from "../config/site.js";

const DIRECTIONS = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent("Oasis Centre, Essex Rd, Romford RM6 4JA")}`;

export default function ContactPage() {
  return (
    <Page>
      <SubHero
        actions={[
          ["Call Us", "tel:+442086900701", "btn--gold"],
          ["Find Your Branch", "#/branches", "btn--outline"],
        ]}
        copy="Whether you have a question, prayer request, or you're planning your first visit, we'd be glad to hear from you."
        image="./assets/images/derived/contact-reach-out.jpg"
        label="Contact"
        pageKey="contact"
        title="Reach out to the LPC family."
      />
      <div className="contact">
        <section className="section contact-write" aria-labelledby="contact-write-title">
          <div className="container contact-write__grid">
            <div className="contact-direct contact-reveal">
              <h2 id="contact-write-title">
                Let’s <mark>talk</mark>
              </h2>
              <dl>
                <div>
                  <dt>Call us</dt>
                  <dd>
                    <a href="tel:+442086900701">020 8690 0701</a>
                  </dd>
                </div>
                <div>
                  <dt>Email us</dt>
                  <dd>
                    <a href="mailto:info@lpc.org.uk">info@lpc.org.uk</a>
                  </dd>
                </div>
              </dl>
              <ul className="contact-socials" aria-label="Follow LPC">
                {MEDIA_SOURCES.home.socials.map(([name, href]) => (
                  <li key={name}>
                    <a href={href} rel="noopener" target="_blank">
                      <SocialIcon name={name} />
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="contact-panel contact-reveal">
              <h3>Send a message</h3>
              <ContactForm />
            </div>
          </div>
        </section>

        <section className="section contact-visit" aria-labelledby="contact-visit-title">
          <div className="container">
            <div className="contact-visit__card contact-reveal">
              <PageImage
                src="./assets/images/derived/contact-building.jpg"
                alt="The entrance of the Oasis Centre, a brick building with a blue sign above the door"
              />
              <div className="contact-visit__copy">
                <h2 id="contact-visit-title">Come and find us</h2>
                <address>
                  Oasis Centre
                  <br />
                  Essex Rd, Romford
                  <br />
                  RM6 4JA
                </address>
                <div className="contact-visit__actions">
                  <a className="btn btn--navy" href={DIRECTIONS} rel="noopener" target="_blank">
                    Get Directions
                  </a>
                  <Link className="btn btn--light" to="/plan-your-visit">
                    Plan Your Visit
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Page>
  );
}
