import { Link, useParams } from "react-router";
import { useSiteData } from "../hooks/useSiteData.js";
import Footer from "../components/layout/Footer.jsx";
import Page from "../components/layout/Page.jsx";

export default function PastorProfilePage() {
  const { pastorId } = useParams();
  const { pastors } = useSiteData();
  const pastor = pastors.find((person) => person.id === pastorId);

  if (!pastor)
    return (
      <>
        <section className="section">
          <div className="container">
            <h1>Pastor profile unavailable</h1>
            <Link to="/pastors">Back to pastors</Link>
          </div>
        </section>
        <Footer />
      </>
    );

  return (
    <Page>
      <section className="section">
        <div className="container pastor-profile">
          <Link to="/pastors">Back to pastors</Link>
          <h1 className="section-title">{pastor.name}</h1>
          <p>{pastor.role}</p>
          {pastor.image && <img className="pastor-profile__photo" src={pastor.image} alt={pastor.name} />}
          <p className="pastor-introduction">{pastor.intro || "An introduction will be added soon."}</p>
        </div>
      </section>
    </Page>
  );
}
