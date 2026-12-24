import { Link } from "react-router";
import PageImage from "../components/common/PageImage.jsx";
import { VisitJourneyEntry } from "../components/experience/VisitJourney.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";
import { useSiteData } from "../hooks/useSiteData.js";

const TIMES = [
  { day: "Sunday", name: "Worship", time: "10:30", half: "AM" },
  { day: "Wednesday", name: "Prayer", time: "7:30", half: "PM" },
  { day: "Friday", name: "Youth service", time: "7:00", half: "PM" },
];

const STEPS = [
  ["Choose your branch", "Pick the LPC location nearest to you and plan your route before Sunday."],
  [
    "Come a few minutes early",
    "Our welcome team can help with seating, children, and any questions about the service.",
  ],
  ["Worship with us", "Expect passionate worship, Bible teaching, and time for prayer and ministry."],
  [
    "Stay connected",
    "There is Sunday School and youth connection across our branches, and sermons online when you cannot attend in person.",
  ],
];

function BranchLinks() {
  const { branchCards } = useSiteData();
  if (branchCards.length === 0) return <p>Branch information will be available soon.</p>;
  return (
    <ul>
      {branchCards.map((branch) => (
        <li className="visit-reveal" key={branch.slug}>
          <Link to={`/branches/${branch.slug}`}>
            {branch.logo && <img alt="" src={branch.logo} />}
            <span>
              <strong>{branch.name}</strong>
              <span>{branch.subtitle}</span>
            </span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12h16M14 6l6 6-6 6" />
            </svg>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function PlanVisitPage() {
  return (
    <Page>
      <SubHero
        actions={[
          ["Find a Branch", "#/branches", "btn--gold"],
          ["Watch Online", "#/watch", "btn--outline"],
        ]}
        copy="Join us for prayer, worship, the Word, and church family across our branches. Whether this is your first Sunday or you are returning, we want your visit to feel clear, warm, and welcoming."
        image="./assets/images/derived/visit-family.jpg"
        label="Plan Your Visit"
        pageKey="plan-your-visit"
        title="Know what to expect when you visit LPC."
      />
      <div className="container visit-journey">
        <VisitJourneyEntry />
      </div>
      <div className="visit">
        <section className="section visit-times" aria-labelledby="visit-times-title">
          <div className="container">
            <h2 id="visit-times-title">
              When we <mark>meet</mark>
            </h2>
            <ul>
              {TIMES.map(({ day, name, time, half }) => (
                <li className="visit-reveal" key={day}>
                  <p>
                    <strong>{day}</strong>
                    {name}
                  </p>
                  <time>
                    {time} <small>{half}</small>
                  </time>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section visit-steps" aria-labelledby="visit-steps-title">
          <div className="container visit-steps__grid">
            <PageImage
              className="visit-steps__photo"
              src="./assets/images/derived/visit-hall.jpg"
              alt="Inside the hall at LPC, with church members gathered at the front"
            />
            <div>
              <h2 id="visit-steps-title">Your first Sunday, step by step</h2>
              <ol>
                {STEPS.map(([title, text]) => (
                  <li className="visit-reveal" key={title}>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="section visit-branches" aria-labelledby="visit-branches-title">
          <div className="container">
            <h2 id="visit-branches-title">Where will you join us?</h2>
            <BranchLinks />
          </div>
        </section>
      </div>
    </Page>
  );
}
