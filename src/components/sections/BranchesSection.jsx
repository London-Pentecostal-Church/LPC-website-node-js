import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";

function BranchCard({ branch, image }) {
  return (
    <article className="branch-card" style={{ "--branch-color": branch.color }}>
      <div className="branch-card__photo">
        {image && (
          <img
            alt={`${branch.churchName} community`}
            loading="eager"
            referrerPolicy="strict-origin-when-cross-origin"
            src={image}
          />
        )}
      </div>
      <div className="branch-card__brand">
        {branch.logo && <img className="branch-card__logo" src={branch.logo} alt={`${branch.churchName} logo`} />}
      </div>
      <h3>{branch.name}</h3>
      <p>{branch.subtitle}</p>
      <Link className="btn" to={`/branches/${branch.slug}`}>
        Explore church
      </Link>
    </article>
  );
}

export default function BranchesSection() {
  const { branchCards, getHero } = useSiteData();
  return (
    <section className="section section--branches">
      <div className="container">
        <div className="section-heading">
          <p className="section-label">Our Branches</p>
          <h2 className="section-title">One family. Many places to belong.</h2>
          <p className="section-copy">Find a community near you for worship, friendship and a shared life of faith.</p>
        </div>
        <div className="branch-grid">
          {branchCards.map((branch) => (
            <BranchCard branch={branch} image={getHero(branch.slug, branch.image).desktopImage} key={branch.slug} />
          ))}
        </div>
        {branchCards.length === 0 && <p>Branch information will be available soon.</p>}
      </div>
    </section>
  );
}
