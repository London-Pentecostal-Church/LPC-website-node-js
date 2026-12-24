import Page from "../components/layout/Page.jsx";
import ChurchAtlas from "../components/experience/ChurchAtlas.jsx";
import BranchesSection from "../components/sections/BranchesSection.jsx";
import SubHero from "../components/sections/SubHero.jsx";

export default function BranchesPage() {
  return (
    <Page>
      <SubHero
        actions={[["Plan Your Visit", "#/plan-your-visit", "btn--gold"]]}
        copy="Every LPC branch shares the same worship heartbeat, biblical teaching, and family culture while serving its local community faithfully."
        image="./assets/images/derived/branches-hero.jpg"
        label="Branches"
        pageKey="branches"
        title="A church family across London and Essex."
      />
      <ChurchAtlas />
      <BranchesSection />
    </Page>
  );
}
