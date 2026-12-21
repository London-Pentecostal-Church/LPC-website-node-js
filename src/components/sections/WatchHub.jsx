import { Link } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { collectionThemeStyle, getBranchMedia, youtubeVideoId } from "../../lib/branches.js";
import YouTubePreview from "../media/YouTubePreview.jsx";
import SocialIcon from "../common/SocialIcon.jsx";

/** A saved video link embeds directly; a channel link shows its latest service. */
function BranchPlayer({ label, source }) {
  const id = youtubeVideoId(source.videoUrl);
  if (id) {
    const autoplay = source.autoplay === "silent" ? "&autoplay=1&mute=1" : "";
    return (
      <div className="youtube-preview youtube-preview--compact">
        <iframe
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          loading="eager"
          referrerPolicy="strict-origin-when-cross-origin"
          src={`https://www.youtube.com/embed/${id}?playsinline=1&rel=0&controls=1${autoplay}`}
          title={`${label} video`}
        />
      </div>
    );
  }
  if (source.youtubeUrl)
    return (
      <YouTubePreview
        autoplay={source.autoplay || "silent"}
        channelUrl={source.youtubeUrl}
        handle={source.youtubeHandle || ""}
        title={label}
        variant="compact"
      >
        <p className="youtube-player__status">Loading latest service...</p>
      </YouTubePreview>
    );
  return (
    <div className="watch-collection__empty">
      <h3>Videos coming soon</h3>
      <p>Visit this branch for service times and contact details.</p>
    </div>
  );
}

function WatchRow({ branch, branchCards }) {
  const label = branch.churchName;
  const source = getBranchMedia(branch);
  const branchHref = `/branches/${branch.slug}`;
  return (
    <article className="watch-row" style={collectionThemeStyle(branch.slug, branchCards)}>
      <div className="watch-collection">
        <div className="watch-collection__meta">
          <p className="section-label">{label}</p>
          <h3>{source.watchTitle}</h3>
        </div>
        <BranchPlayer label={label} source={source} />
        <div className="watch-collection__actions">
          {source.youtubeUrl && (
            <a className="btn btn--gold" href={source.youtubeUrl} rel="noopener" target="_blank">
              Open YouTube channel
            </a>
          )}
          {source.videoUrl && (
            <a className="btn btn--outline" href={source.videoUrl} rel="noopener" target="_blank">
              Open video
            </a>
          )}
          <Link className="btn btn--outline" to={branchHref}>
            Branch Page
          </Link>
        </div>
      </div>
      <aside className="watch-row__follow">
        <h3>Follow {label}</h3>
        <div className="watch-follow-grid">
          {source.socials.map(([name, url, description]) => (
            <a className={`social-card social-card--${name.toLowerCase()}`} href={url} key={name} rel="noopener" target="_blank">
              <span className="social-card__icon">
                <SocialIcon name={name} />
              </span>
              <strong>{name}</strong>
              <span>{description}</span>
            </a>
          ))}
          {source.socials.length === 0 && (
            <>
              <p>Contact this branch for updates.</p>
              <Link to={branchHref}>View branch details</Link>
            </>
          )}
        </div>
      </aside>
    </article>
  );
}

/** One row per branch with its latest service and social links. */
export default function WatchHub() {
  const { branchCards } = useSiteData();
  return (
    <section className="section section--watch-hub">
      <div className="container watch-hub">
        <h2 className="section-title">Choose a branch to watch</h2>
        <div className="watch-hub__rows">
          {branchCards.map((branch) => (
            <WatchRow branch={branch} branchCards={branchCards} key={branch.slug} />
          ))}
        </div>
      </div>
    </section>
  );
}
