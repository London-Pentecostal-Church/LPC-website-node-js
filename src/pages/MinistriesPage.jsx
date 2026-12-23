import { useState } from "react";
import { Link } from "react-router";
import PageImage from "../components/common/PageImage.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

const MINISTRIES = [
  {
    title: "Food Bank",
    audience: "For our community",
    text: "Supporting our local community with nutritious meals and resources.",
    image: "./assets/images/ministries/food-bank-art.svg",
    alt: "Illustration of three volunteers packing boxes of fresh food",
    link: ["Ask about the Food Bank", "/contact"],
  },
  {
    title: "Sunday School",
    audience: "For children and families",
    text: "Biblical foundation for children and young families across our branches.",
    image: "./assets/images/ministries/sunday-school-art.svg",
    alt: "Illustration of a teacher and two children around an open Bible",
    link: ["Plan a family visit", "/plan-your-visit"],
  },
  {
    title: "Christ Envoys Youth Ministry",
    audience: "For young people",
    text: "A Christ-centred ministry shaping the next generation.",
    image: "./assets/images/ministries/youth-art.svg",
    alt: "Illustration of three smiling young friends",
    link: ["Explore Youth", "/youth"],
  },
  {
    title: "Women in Christ",
    audience: "For women",
    text: "LPC Women’s Group nurtures Christian growth, strengthens friendships, and builds a supportive community through faith, fellowship, laughter, and shared experiences.",
    image: "./assets/images/ministries/women-art.svg",
    alt: "Illustration of three women sharing coffee around an open Bible",
    link: ["Get in touch", "/contact"],
  },
];

/**
 * The open panel shows its description. Hover, tap or keyboard focus opens a
 * panel on wide screens; smaller screens show every description.
 */
function MinistryPanel({ ministry, open, onOpen }) {
  const [linkText, to] = ministry.link;
  return (
    <article className={`ministry-panel${open ? " is-open" : ""}`} onClick={onOpen} onFocus={onOpen} onMouseEnter={onOpen}>
      <PageImage src={ministry.image} alt={ministry.alt} />
      <div className="ministry-panel__content">
        <p className="ministry-panel__audience">{ministry.audience}</p>
        <h3>{ministry.title}</h3>
        <div className="ministry-panel__details">
          <div>
            <p>{ministry.text}</p>
            <Link to={to}>
              {linkText}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function MinistriesPage() {
  const [openIndex, setOpenIndex] = useState(0);
  return (
    <Page>
      <SubHero
        actions={[
          ["Get Involved", "#/contact", "btn--gold"],
          ["Explore Youth", "#/youth", "btn--light"],
        ]}
        copy="LPC is built around worship, discipleship, community life, youth development, and service. Our ministries are designed to help people belong, grow, and serve with confidence."
        image="./assets/images/ministries/ministries-banner.jpg"
        label="Ministries"
        pageKey="ministries"
        title="Helping every generation grow in faith."
      />
      <section className="section ministries">
        <div className="container">
          <header className="ministries__intro ministry-reveal">
            <h2>
              <span>A place for</span>{" "}
              <img src="./assets/images/ministries/every-age.svg" alt="" width="768" height="212" />{" "}
              <span className="ministries__mark">every age</span>
            </h2>
            <p>From children to grandparents, and for neighbours in need. Find the ministry that fits you.</p>
          </header>
          <div className="ministries__panels ministry-reveal">
            {MINISTRIES.map((ministry, index) => (
              <MinistryPanel
                key={ministry.title}
                ministry={ministry}
                onOpen={() => setOpenIndex(index)}
                open={index === openIndex}
              />
            ))}
          </div>
          <aside className="ministries__cta ministry-reveal">
            <div>
              <h2>Not sure where to start?</h2>
              <p>Get in touch and we will help you find your place.</p>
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
    </Page>
  );
}
