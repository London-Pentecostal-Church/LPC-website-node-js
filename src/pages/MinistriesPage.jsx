import { InfoCard } from "../components/common/Cards.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

const MINISTRIES = [
  ["Food Bank", "utensils", "Supporting our local community with nutritious meals and resources."],
  ["Sunday School", "book", "Biblical foundation for children and young families across our branches."],
  ["Christ Envoys Youth Ministry", "users", "A Christ-centred ministry shaping the next generation."],
  [
    "Women in Christ",
    "play",
    "LPC Women’s Group nurtures Christian growth, strengthens friendships, and builds a supportive community through faith, fellowship, laughter, and shared experiences.",
  ],
];

export default function MinistriesPage() {
  return (
    <Page>
      <SubHero
        actions={[["Explore Youth", "#/youth", "btn--gold"]]}
        copy="LPC is built around worship, discipleship, community life, youth development, and service. Our ministries are designed to help people belong, grow, and serve with confidence."
        image="./assets/images/derived/branches-hero.jpg"
        label="Ministries"
        pageKey="ministries"
        title="Helping every generation grow in faith."
      />
      <section className="section section--tight section--swoosh">
        <div className="container">
          <div className="cards-grid">
            {MINISTRIES.map(([title, icon, text]) => (
              <InfoCard icon={icon} key={title} title={title}>
                {text}
              </InfoCard>
            ))}
          </div>
        </div>
      </section>
    </Page>
  );
}
