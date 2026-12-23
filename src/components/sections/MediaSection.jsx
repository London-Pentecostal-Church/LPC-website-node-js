import { MEDIA_SOURCES } from "../../config/site.js";
import Icon from "../common/Icon.jsx";
import { GoldGlitter } from "../common/Sweeps.jsx";
import SocialIcon from "../common/SocialIcon.jsx";
import { KeepWatchingButton } from "../experience/MiniPlayer.jsx";
import YouTubePreview from "../media/YouTubePreview.jsx";

/** Latest video from a church channel, with links to watch live. */
export default function MediaSection({ source }) {
  if (!source) return null;
  return (
    <section className="section section--tight section--media">
      <GoldGlitter shape="frame" />
      <div className="container media-section">
        <div className="media-section__header">
          <p className="section-label">Media</p>
          <h2 className="section-title">{source.title}</h2>
          <p className="section-copy">
            Make room for faith in your week. Join us online for worship and messages from our church family.
          </p>
        </div>
        <div className="media-section__body">
          {source.youtubeHandle ? (
            <YouTubePreview channelUrl={source.youtubeUrl} handle={source.youtubeHandle} title={source.title}>
              <div className="youtube-player__status">
                <span className="youtube-play-mark">
                  <Icon name="play" />
                </span>
                <h3>Loading latest media</h3>
                <p>Checking for a live stream first, then the latest video from {source.youtubeHandle}.</p>
              </div>
            </YouTubePreview>
          ) : (
            <article className="media-fallback">
              <h3>Branch media source</h3>
              <p>
                This branch does not have a YouTube channel listed yet. Use the social media link below for current
                branch updates.
              </p>
            </article>
          )}
          <aside className="media-socials">
            <p className="media-kicker">
              <span></span>Live on Sundays
            </p>
            <h3>{source.watchTitle || "Watch online"}</h3>
            <p>
              Join the service live when available, catch up on the latest message, or open the full channel
              collection.
            </p>
            <KeepWatchingButton />
            <div className="footer__socials">
              {MEDIA_SOURCES.home.socials
                .filter(([name]) => name !== "Instagram")
                .map(([name, href]) => (
                  <a aria-label={name} href={href} key={name} rel="noopener" target="_blank">
                    <SocialIcon name={name} />
                  </a>
                ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
