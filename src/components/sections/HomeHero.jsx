import { useCallback, useRef, useState } from "react";
import { Link } from "react-router";
import { DEFAULT_HOME_HERO } from "../../config/site.js";
import { useSiteData } from "../../hooks/useSiteData.js";
import { BackgroundVideo } from "../media/HeroMedia.jsx";
import NextGathering from "../experience/NextGathering.jsx";
import { TourLaunch } from "../experience/WelcomeTour.jsx";
import { HeroOrbit, HeroSweep } from "../common/Sweeps.jsx";

function HomeHeroMedia({ config, videoRef, onPlayingChange }) {
  const video = config.video?.trim();
  const poster = config.poster || DEFAULT_HOME_HERO.poster;
  const focal = config.focal || DEFAULT_HOME_HERO.focal;
  const scale = config.scale || DEFAULT_HOME_HERO.scale;
  const fit = config.fit || DEFAULT_HOME_HERO.fit;
  const label = config.label || DEFAULT_HOME_HERO.label;
  const title = config.title || DEFAULT_HOME_HERO.title;
  const style = {
    "--hero-focal": focal,
    "--hero-mobile-focal": config.mobileFocal || focal,
    "--hero-scale": scale,
    "--hero-mobile-scale": config.mobileScale || scale,
    "--hero-fit": fit,
    "--hero-mobile-fit": config.mobileFit || fit,
  };

  return (
    <div className="hero__media hero__media--video" style={style}>
      <div className="hero__video-frame">
        {video ? (
          <BackgroundVideo
            key={video}
            className="hero__video"
            label={title}
            onPlayingChange={onPlayingChange}
            poster={poster}
            src={video}
            videoRef={videoRef}
          />
        ) : (
          <img className="hero__video-poster" src={poster} alt={title} />
        )}
        <div className="hero__video-tag">
          <span>{label}</span>
          <strong>{title}</strong>
        </div>
      </div>
    </div>
  );
}

export default function HomeHero() {
  const { homeHero } = useSiteData();
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const onPlayingChange = useCallback((isPlaying) => setPlaying(isPlaying), []);
  const hasVideo = Boolean(homeHero.video?.trim());

  function toggleVideo() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => setPlaying(false));
    else video.pause();
  }

  return (
    <section className="hero">
      <div className="container hero__inner">
        <div className="hero__content">
          <p className="eyebrow">London &amp; Essex · A church for everyone</p>
          <h1 className="hero__title">
            Building a<br />
            spiritual <span className="accent">house</span>
          </h1>
          <p className="hero__quote">for spiritual sacrifices</p>
          <p className="hero__copy">
            We’re a multicultural church family growing in faith and doing life together. Wherever you are on your
            journey, you’re welcome here.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--gold" to="/plan-your-visit">
              Plan Your Visit
            </Link>
            <Link className="btn btn--hero-glass" to="/watch">
              <span className="play-mark" aria-hidden="true">
                ▶
              </span>{" "}
              Watch Sermons
            </Link>
          </div>
          <TourLaunch />
          <NextGathering />
        </div>
        <HomeHeroMedia config={homeHero} onPlayingChange={onPlayingChange} videoRef={videoRef} />
      </div>
      <div className="hero-caption">
        <span>Worship. Community. Purpose.</span>
        <Link className="explore-link" to="/branches">
          Find your community <span aria-hidden="true">↘</span>
        </Link>
        <button
          aria-label={playing ? "Pause background video" : "Play background video"}
          className="hero-motion"
          hidden={!hasVideo}
          onClick={toggleVideo}
          type="button"
        >
          {playing ? "Pause video" : "Play video"}
        </button>
      </div>
      <HeroSweep className="hero-sweep" />
      <HeroOrbit />
    </section>
  );
}
