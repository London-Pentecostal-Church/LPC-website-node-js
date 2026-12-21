import { Link } from "react-router";
import Footer from "../components/layout/Footer.jsx";

export default function NotFoundPage() {
  return (
    <>
      <section className="page-not-found">
        <div className="container">
          <p className="eyebrow">Page Not Found</p>
          <h1 className="section-title">That route doesn't exist yet.</h1>
          <p className="section-copy">Use the navigation to return to the homepage or another page.</p>
          <p style={{ marginTop: 24 }}>
            <Link className="btn btn--gold" to="/home">
              Back Home
            </Link>
          </p>
        </div>
      </section>
      <Footer />
    </>
  );
}
