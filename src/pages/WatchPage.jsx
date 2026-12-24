import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";
import WatchHub from "../components/sections/WatchHub.jsx";

export default function WatchPage() {
  return (
    <Page>
      <SubHero
        actions={[
          ["Plan Your Visit", "#/plan-your-visit", "btn--gold"],
          ["Find Your Branch", "#/branches", "btn--outline"],
        ]}
        copy="Watch services and sermons from our branches online, then come and join us in person."
        image="./assets/images/derived/watch-camera.jpg"
        label="Watch"
        pageKey="watch"
        title="Worship with us, wherever you are."
      />
      <WatchHub />
    </Page>
  );
}
