import { Link } from "react-router";
import Footer from "../components/layout/Footer.jsx";

export default function NotFoundPage() {
  return (
    <>
      <section className="page-not-found">
        <div className="container">
          <p className="section-label">Page not found</p>
          <h1 className="section-title">We can’t find that page.</h1>
          <p>The link may be old or mistyped. One of these may be what you are looking for.</p>
          <div className="page-not-found__links">
            <Link className="btn btn--gold" to="/home">
              Go to the home page
            </Link>
            <Link className="btn btn--outline" to="/branches">
              Find a church
            </Link>
            <Link className="btn btn--outline" to="/contact">
              Contact us
            </Link>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
