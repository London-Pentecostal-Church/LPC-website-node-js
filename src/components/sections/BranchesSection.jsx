import { Link } from "react-router";
import { BRANCH_CARD_PHOTOS } from "../../config/branchCardPhotos.js";
import { useSiteData } from "../../hooks/useSiteData.js";

/** A full-photo card, shaded in the branch's own colour. The whole card is the link. */
function BranchTile({ branch, heroImage }) {
  const photo = BRANCH_CARD_PHOTOS[branch.slug];
  const image = photo?.src || heroImage;
  return (
    <li className="branch-tile" style={{ "--branch-color": branch.color }}>
      <Link to={`/branches/${branch.slug}`}>
        {image && (
          <img
            alt={photo?.alt || `${branch.churchName} community`}
            className="branch-tile__photo"
            referrerPolicy="strict-origin-when-cross-origin"
            src={image}
          />
        )}
        {branch.logo && <img className="branch-tile__logo" src={branch.logo} alt="" />}
        <div className="branch-tile__text">
          <h3>{branch.name}</h3>
          <p>{branch.subtitle}</p>
        </div>
        <span className="branch-tile__go">
          <span>Explore church</span>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 12h16M14 6l6 6-6 6" />
          </svg>
        </span>
      </Link>
    </li>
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
        <ul className="branch-mosaic">
          {branchCards.map((branch) => (
            <BranchTile branch={branch} heroImage={getHero(branch.slug, branch.image).desktopImage} key={branch.slug} />
          ))}
        </ul>
        {branchCards.length === 0 && <p>Branch information will be available soon.</p>}
      </div>
    </section>
  );
}
