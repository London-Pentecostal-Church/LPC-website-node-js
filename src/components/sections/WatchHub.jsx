import { Link, useSearchParams } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import { collectionThemeStyle, getBranchMedia, watchGroups, youtubeVideoId } from "../../lib/branches.js";
import { KeepWatchingButton } from "../experience/MiniPlayer.jsx";
import BranchPlayer from "../media/BranchPlayer.jsx";
import SocialIcon from "../common/SocialIcon.jsx";

const readyStatus = (branch) => (youtubeVideoId(branch.videoUrl) ? "Featured video" : "Latest service");

function PickerList({ branches, selected, onSelect, status }) {
  return (
    <ul className="watch-picker">
      {branches.map((branch) => (
        <li key={branch.slug}>
          <button aria-pressed={branch.slug === selected} onClick={() => onSelect(branch.slug)} type="button">
            <span className="watch-picker__logo">{branch.logo && <img src={branch.logo} alt="" />}</span>
            <span>
              <strong>{branch.name}</strong>
              <small>{status(branch)}</small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Branches with a video first; the others follow as growing towards one. */
function BranchPicker({ groups, selected, onSelect }) {
  return (
    <div className="watch-pickers">
      {groups.ready.length > 0 && (
        <PickerList branches={groups.ready} onSelect={onSelect} selected={selected} status={readyStatus} />
      )}
      {groups.growing.length > 0 && (
        <div aria-labelledby="watch-growing-title" className="watch-growing" role="group">
          <p id="watch-growing-title">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M12 22V11" />
              <path className="is-leaf" d="M12 14C7 14 4 11 4 6c5 0 8 3 8 8Z" />
              <path className="is-leaf" d="M12 11c0-5 3-8 8-8 0 5-3 8-8 8Z" />
            </svg>
            Growing towards live
          </p>
          <PickerList branches={groups.growing} onSelect={onSelect} selected={selected} status={() => "Coming soon"} />
        </div>
      )}
    </div>
  );
}

function BranchDetails({ branch, source }) {
  return (
    <div className="watch-details">
      <h3>{branch.churchName}</h3>
      <div className="watch-details__actions">
        <KeepWatchingButton />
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

/**
 * One player for every branch: pick a branch to see its latest service. The
 * choice is kept in the address (?church=), so the link can be shared.
 */
export default function WatchHub() {
  const { branchCards } = useSiteData();
  const [params, setParams] = useSearchParams();
  const select = (church) => setParams({ church }, { replace: true, preventScrollReset: true });
  const groups = watchGroups(branchCards);
  const ordered = [...groups.ready, ...groups.growing];
  const branch = ordered.find((item) => item.slug === params.get("church")) || ordered[0];
  if (!branch) return null;
  const source = getBranchMedia(branch);
  return (
    <section className="section watch-hub-section" aria-labelledby="watch-hub-title">
      <div className="container">
        <h2 className="watch-title watch-reveal" id="watch-hub-title">
          Choose a branch to <mark>watch</mark>
        </h2>
        <div className="watch-stage watch-reveal" style={collectionThemeStyle(branch.slug, branchCards)}>
          <BranchPicker groups={groups} onSelect={select} selected={branch.slug} />
          <div className="watch-screen">
            <BranchPlayer branch={branch} key={branch.slug} source={source} variant="compact">
              <p className="youtube-player__status">Loading latest service...</p>
            </BranchPlayer>
            <BranchDetails branch={branch} source={source} />
          </div>
        </div>
      </div>
    </section>
  );
}
