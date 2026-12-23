import { useState } from "react";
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

const hasVideo = (source) => Boolean(source.youtubeUrl || youtubeVideoId(source.videoUrl));

function BranchPicker({ branches, selected, onSelect }) {
  return (
    <ul className="watch-picker">
      {branches.map((branch) => (
        <li key={branch.slug}>
          <button aria-pressed={branch.slug === selected} onClick={() => onSelect(branch.slug)} type="button">
            <span className="watch-picker__logo">{branch.logo && <img src={branch.logo} alt="" />}</span>
            <span>
              <strong>{branch.name}</strong>
              <small>{hasVideo(getBranchMedia(branch)) ? "Latest service" : "Coming soon"}</small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function BranchDetails({ branch, source }) {
  return (
    <div className="watch-details">
      <h3>{branch.churchName}</h3>
      <div className="watch-details__actions">
        {source.youtubeUrl && (
          <a className="btn btn--gold" href={source.youtubeUrl} rel="noopener" target="_blank">
            Open YouTube channel
          </a>
        )}
        {source.videoUrl && (
          <a className="btn btn--light" href={source.videoUrl} rel="noopener" target="_blank">
            Open video
          </a>
        )}
        <Link className="btn btn--light" to={`/branches/${branch.slug}`}>
          Branch Page
        </Link>
      </div>
      {source.socials.length > 0 && (
        <ul className="watch-socials" aria-label={`Follow ${branch.churchName}`}>
          {source.socials.map(([name, url]) => (
            <li key={name}>
              <a href={url} rel="noopener" target="_blank">
                <SocialIcon name={name} />
                {name}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One player for every branch: pick a branch to see its latest service. */
export default function WatchHub() {
  const { branchCards } = useSiteData();
  const [selected, setSelected] = useState(null);
  const branch = branchCards.find((item) => item.slug === selected) || branchCards[0];
  if (!branch) return null;
  const source = getBranchMedia(branch);
  return (
    <section className="section watch-hub-section" aria-labelledby="watch-hub-title">
      <div className="container">
        <h2 className="watch-title watch-reveal" id="watch-hub-title">
          Choose a branch to <mark>watch</mark>
        </h2>
        <div className="watch-stage watch-reveal" style={collectionThemeStyle(branch.slug, branchCards)}>
          <BranchPicker branches={branchCards} onSelect={setSelected} selected={branch.slug} />
          <div className="watch-screen">
            <BranchPlayer key={branch.slug} label={branch.churchName} source={source} />
            <BranchDetails branch={branch} source={source} />
          </div>
        </div>
      </div>
    </section>
  );
}
