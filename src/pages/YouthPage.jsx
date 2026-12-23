import { Link } from "react-router";
import PageImage from "../components/common/PageImage.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

const GATHERINGS = [
  {
    title: "Worship and prayer culture",
    kind: "worship",
    image: "./assets/images/youth/worship.svg",
    alt: "Illustration of two young people singing together",
  },
  {
    title: "Scripture-driven teaching",
    kind: "scripture",
    image: "./assets/images/youth/scripture.svg",
    alt: "Illustration of two young people reading the Bible at a table",
  },
  {
    title: "Branch-wide connection and friendship",
    kind: "friendship",
    image: "./assets/images/youth/friendship.svg",
    alt: "Illustration of four friends laughing together",
  },
];

const DISCIPLESHIP = ["Bible study", "Mentoring", "Fellowship", "Leadership development"];

export default function YouthPage() {
  return (
    <Page>
      <SubHero
        actions={[
          ["Join This Friday", "#/contact", "btn--gold"],
          ["Watch Sermons", "#/watch", "btn--outline"],
        ]}
        copy="LPC Youth creates space for teenagers and young adults to worship, learn Scripture, form friendships, and grow into bold disciples of Christ."
        image="./assets/images/youth/youth-banner.svg"
        label="LPC Youth"
        pageKey="youth"
        title="A generation built in faith, truth, and purpose."
      />
      <div className="youth">
        <section className="section youth-promise">
          <div className="container youth-reveal">
            <h2>
              Young people need more than events. They need <mark>belonging</mark>, <mark>truth</mark>, and{" "}
              <mark>leaders who will walk with them</mark>.
            </h2>
            <p>LPC Youth is built to do exactly that.</p>
          </div>
        </section>

        <section className="section youth-gather" aria-labelledby="youth-gather-title">
          <div className="container">
            <h2 className="youth-title youth-reveal" id="youth-gather-title">
              Real faith and real community
            </h2>
            <div className="youth-bento">
              <article className="youth-friday youth-reveal">
                <img src="./assets/images/youth/lights.svg" alt="" width="1200" height="125" />
                <h3>Youth Service</h3>
                <p className="youth-friday__time">
                  <span>Friday</span> <span>7:00 PM</span>
                </p>
                <div className="youth-friday__foot">
                  <p>Worship, teaching, and prayer for young people</p>
                  <Link className="btn btn--gold" to="/contact">
                    Join us
                  </Link>
                </div>
              </article>
              {GATHERINGS.map(({ title, kind, image, alt }) => (
                <article className={`youth-tile youth-tile--${kind} youth-reveal`} key={kind}>
                  <PageImage src={image} alt={alt} />
                  <h3>{title}</h3>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section youth-grow" aria-labelledby="youth-grow-title">
          <div className="container youth-grow__grid">
            <PageImage
              className="youth-reveal"
              src="./assets/images/youth/mentoring.svg"
              alt="Illustration of a youth leader and a teenager with an open Bible"
            />
            <div className="youth-reveal">
              <h2 className="youth-title" id="youth-grow-title">
                Discipleship focus
              </h2>
              <ul>
                {DISCIPLESHIP.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="section youth-next">
          <div className="container">
            <aside className="ministries__cta youth-reveal">
              <div>
                <h2>New here? Come as you are.</h2>
                <p>Bring a friend, or get in touch first if you have any questions.</p>
              </div>
              <div className="ministries__cta-actions">
                <Link className="btn btn--navy" to="/contact">
                  Talk to Us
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
