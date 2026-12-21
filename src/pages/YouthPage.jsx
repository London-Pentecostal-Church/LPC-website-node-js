import { ContentCard, Lines } from "../components/common/Cards.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

export default function YouthPage() {
  return (
    <Page>
      <SubHero
        actions={[
          ["Join This Friday", "#/contact", "btn--gold"],
          ["Watch Sermons", "#/watch", "btn--outline"],
        ]}
        copy="LPC Youth creates space for teenagers and young adults to worship, learn Scripture, form friendships, and grow into bold disciples of Christ."
        image="./assets/images/derived/youth-hero.jpg"
        label="LPC Youth"
        pageKey="youth"
        title="A generation built in faith, truth, and purpose."
      />
      <section className="section section--tight section--swoosh">
        <div className="container grid-two">
          <div className="content-stack">
            <ContentCard title="Youth Service">
              <Lines lines={["Friday - 7:00 PM", "Worship, teaching, and prayer for young people"]} />
            </ContentCard>
            <ContentCard title="Discipleship Focus">Bible study, mentoring, fellowship, and leadership development</ContentCard>
          </div>
          <article className="cards-banner">
            <p className="section-label">What Happens</p>
            <h2 className="cards-banner__title">A ministry designed for real faith and real community.</h2>
            <p className="cards-banner__copy">
              Young people need more than events. They need belonging, truth, and leaders who will walk with them. LPC
              Youth is built to do exactly that.
            </p>
            <ul className="feature-list" style={{ marginTop: 20 }}>
              <li>Friday youth gatherings</li>
              <li>Worship and prayer culture</li>
              <li>Scripture-driven teaching</li>
              <li>Branch-wide connection and friendship</li>
            </ul>
          </article>
        </div>
      </section>
    </Page>
  );
}
