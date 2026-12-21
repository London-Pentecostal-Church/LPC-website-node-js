import SocialIcon from "../common/SocialIcon.jsx";

export function SocialCard({ name, href, description }) {
  return (
    <a className={`social-card social-card--${name.toLowerCase()}`} href={href} rel="noopener" target="_blank">
      <span className="social-card__icon">
        <SocialIcon name={name} />
      </span>
      <strong>{name}</strong>
      <span>{description || "Stay connected with branch updates"}</span>
    </a>
  );
}

/** "Follow …" grid of social links for a media source. Renders nothing without links. */
export default function SocialSection({ source, label }) {
  if (!source?.socials?.length) return null;
  return (
    <section className="section section--tight section--social">
      <div className="container social-section">
        <div className="section-heading section-heading--left">
          <p className="section-label">Stay Connected</p>
          <h2 className="section-title">Follow {label}</h2>
        </div>
        <div className="social-grid">
          {source.socials.map(([name, href, description]) => (
            <SocialCard description={description} href={href} key={name} name={name} />
          ))}
        </div>
      </div>
    </section>
  );
}
