import { ContentCard, Lines } from "../components/common/Cards.jsx";
import Page from "../components/layout/Page.jsx";
import BranchesSection from "../components/sections/BranchesSection.jsx";
import SubHero from "../components/sections/SubHero.jsx";

export default function PlanVisitPage() {
  return (
    <Page>
      <SubHero
        actions={[
          ["Find a Branch", "#/branches", "btn--gold"],
          ["Watch Online", "#/watch", "btn--outline"],
        ]}
        copy="Join us for prayer, worship, the Word, and church family across our branches. Whether this is your first Sunday or you are returning, we want your visit to feel clear, warm, and welcoming."
        image="./assets/images/derived/plan-visit-hero.jpg"
        label="Plan Your Visit"
        pageKey="plan-your-visit"
        title="Know what to expect when you visit LPC."
      />
      <section className="section section--tight section--swoosh">
        <div className="container grid-two">
          <article className="cards-banner">
            <p className="section-label">What To Expect</p>
            <h2 className="cards-banner__title">A Sunday centred on worship, prayer, and the Word.</h2>
            <p className="cards-banner__copy">
              Our Sunday services begin at 10:30 AM. Expect passionate worship, Bible teaching, family connection, and
              ministry for all ages.
            </p>
            <ul className="feature-list" style={{ marginTop: 20 }}>
              <li>Friendly welcome team and clear arrival guidance</li>
              <li>Prayer and ministry time during the service</li>
              <li>Sunday School and youth connection across branches</li>
              <li>Online sermon access if you cannot attend in person</li>
            </ul>
          </article>
          <div className="content-stack">
            <ContentCard title="Service Times">
              <Lines lines={["Sunday Worship - 10:30 AM", "Wednesday Prayer - 7:30 PM", "Youth Service - Friday 7:00 PM"]} />
            </ContentCard>
            <ContentCard title="Need directions?">
              Use the branch directory to choose the nearest LPC location and plan your route before Sunday.
            </ContentCard>
            <ContentCard title="First time at LPC">
              If it helps, come a few minutes early. Our team can help with seating, children, and any questions about
              the service.
            </ContentCard>
          </div>
        </div>
      </section>
      <BranchesSection />
    </Page>
  );
}
