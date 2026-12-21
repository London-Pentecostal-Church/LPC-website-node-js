import { Link } from "react-router";
import AdminLoginForm from "../../components/admin/AdminLoginForm.jsx";
import Page from "../../components/layout/Page.jsx";

export default function AdminLoginPage() {
  return (
    <Page>
      <section className="section section--tight section--admin-hero">
        <div className="container admin-login">
          <div>
            <p className="section-label">Website administration</p>
            <h1 className="section-title">Website admin sign-in</h1>
            <p className="section-copy">
              Use the website administrator username and password. This is a separate account from volunteer sign-in.
            </p>
            <p className="section-copy">
              <Link to="/volunteers">Pastor, choir or media volunteer? Sign in to the weekly planner</Link>.
            </p>
            <details>
              <summary>Forgot the website admin login?</summary>
              <p>
                Email reset does not apply to this account. The site owner must replace the administrator username or
                password in hosting settings. Contact{" "}
                <a href="mailto:media@londonpentecostalchurch.org">media@londonpentecostalchurch.org</a> for help.
              </p>
            </details>
          </div>
          <AdminLoginForm />
        </div>
      </section>
    </Page>
  );
}
